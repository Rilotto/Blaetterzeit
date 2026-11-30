// ISBN-Suche (REQ-062): DNB und Open Library gleichzeitig, Cover als Data-URL. Hinter einer Schnittstelle,
// damit Tests sie durch einen Fake ersetzen können. An die Dienste geht ausschließlich die ISBN (ADR-0003).
import { standardHttpClient, type HttpClient } from './http';
import { isbnNormalisieren } from './isbn';
import {
  coverReihenfolge,
  dnbSucheUrl,
  dnbTrefferLesen,
  duplikateEntfernen,
  duplikatSchluessel,
  openLibraryAusgabenLesen,
  openLibraryAusgabenUrl,
  dnbUrl,
  nachSpracheFiltern,
  ONLINE_SUCHE_MAX,
  openLibrarySucheLesen,
  openLibrarySucheUrl,
  openLibraryTrefferLesen,
  openLibraryUrl,
  suchwoerter,
  trefferMischen,
  type Treffer,
} from './treffer';

export interface IsbnSuche {
  /**
   * Alle Treffer beider Quellen (DNB zuerst). Leere Liste = nichts gefunden.
   * Schlägt fehl, wenn keine Quelle erreichbar war (z. B. keine Internetverbindung).
   */
  suchen(isbn: string): Promise<Treffer[]>;
}

/** Ohne Antwort einer Quelle nach dieser Zeit gilt sie als nicht erreichbar. */
export const SUCHE_FRIST_MS = 15000;

const mitFrist = <T,>(p: Promise<T>, ms: number): Promise<T> =>
  new Promise<T>((ok, fehler) => {
    const t = setTimeout(() => fehler(new Error('Zeitüberschreitung')), ms);
    p.then(
      (w) => {
        clearTimeout(t);
        ok(w);
      },
      (e: unknown) => {
        clearTimeout(t);
        fehler(e);
      },
    );
  });

async function abfragen(http: HttpClient, url: string, lesen: (text: string) => Treffer[]): Promise<Treffer[]> {
  const antwort = await http.text(url);
  // 404 = nichts gefunden; andere Fehlerstatus gelten als nicht erreichbar.
  if (antwort.status === 404) return [];
  if (antwort.status < 200 || antwort.status >= 300) throw new Error(`HTTP ${antwort.status}`);
  return lesen(antwort.text);
}

/** Lädt die Cover der Treffer (je Adresse einmal); ein fehlendes Cover lässt das Feld leer. */
async function coverLaden(http: HttpClient, treffer: Treffer[], frist: number): Promise<Treffer[]> {
  const cache = new Map<string, Promise<string | null>>();
  const laden = (url: string) => {
    let p = cache.get(url);
    if (!p) {
      p = mitFrist(http.bild(url), frist).catch(() => null);
      cache.set(url, p);
    }
    return p;
  };
  return Promise.all(
    treffer.map(async (t) => {
      const { coverUrl, ...rest } = t;
      const cover = coverUrl ? await laden(coverUrl) : null;
      return cover ? { ...rest, angaben: { ...rest.angaben, cover } } : { ...rest };
    }),
  );
}

/** Suche über DNB (SRU) und Open Library mit dem übergebenen HTTP-Client. */
export function isbnSucheMit(http: HttpClient, frist = SUCHE_FRIST_MS): IsbnSuche {
  return {
    async suchen(isbn) {
      const [dnb, ol] = await Promise.allSettled([
        mitFrist(abfragen(http, dnbUrl(isbn), (t) => dnbTrefferLesen(t, isbn)), frist),
        mitFrist(abfragen(http, openLibraryUrl(isbn), (t) => openLibraryTrefferLesen(t, isbn)), frist),
      ]);
      if (dnb.status === 'rejected' && ol.status === 'rejected') throw new Error('Keine Quelle erreichbar');
      const alle = [...(dnb.status === 'fulfilled' ? dnb.value : []), ...(ol.status === 'fulfilled' ? ol.value : [])];
      return coverLaden(http, alle, frist);
    },
  };
}

export const standardIsbnSuche = (): IsbnSuche => isbnSucheMit(standardHttpClient());

// ---------------------------------------------------------------------------
// „Online suchen“ (REQ-116, REQ-117) und „Cover online suchen“ (REQ-118): Freitext (Titel, Autor, ISBN) bei DNB und
// Open Library gleichzeitig, beschränkt auf die gewählten Sprachen (REQ-119)
// ---------------------------------------------------------------------------

export interface OnlineSuche {
  /**
   * Höchstens 15 Treffer, abwechselnd DNB/Open Library (REQ-117), Cover als Data-URL. Leere Liste = nichts gefunden.
   * `sprachen` (Sprachcodes „ger“/„eng“, REQ-119): Anfrage und Ergebnis auf diese Sprachen beschränkt, Treffer ohne
   * Sprachangabe entfallen; ohne Angabe ungefiltert.
   * Schlägt fehl, wenn keine Quelle erreichbar war (z. B. keine Internetverbindung).
   */
  suchen(text: string, sprachen?: readonly string[]): Promise<Treffer[]>;
}

/** Angaben des Buches bzw. des Manuellen Eintrags für die Zusatzsuche nach Titel/Autor (REQ-118 AK-18). */
export interface CoverZusatz {
  titel?: string;
  autor?: string;
}

/** Eine Seite der Cover-Suche: höchstens `anzahl` neue Cover; `weitere` = es könnte noch mehr geben. */
export interface CoverSeite {
  treffer: Treffer[];
  weitere: boolean;
}

/** Laufende Cover-Suche: liefert Seite für Seite die nächsten Cover in fester Reihenfolge (REQ-118 AK-22). */
export interface CoverSuchlauf {
  /** Nächste bis zu `anzahl` Cover; schlägt beim ersten Aufruf fehl, wenn keine Quelle erreichbar war. */
  naechste(anzahl?: number): Promise<CoverSeite>;
}

export interface CoverSuche {
  /**
   * „Cover online suchen“ (REQ-118): erste Seite mit höchstens 15 Covern (`angaben.cover` als Data-URL).
   * `zusatz` nur bei ISBN-Suchtext: zusätzliche Suche nach Titel und Autor (AK-18). Sprachfilter wie
   * {@link OnlineSuche}, Treffer ohne Sprachangabe hinten (REQ-119 AK-8). Leere Liste = kein Cover gefunden.
   * Schlägt fehl, wenn keine Quelle erreichbar war.
   */
  suchen(text: string, sprachen?: readonly string[], zusatz?: CoverZusatz): Promise<Treffer[]>;
  /** Wie `suchen`, aber mit Nachladen („Mehr laden“, AK-22). Optional, damit einfache Fakes genügen. */
  starten?(text: string, sprachen?: readonly string[], zusatz?: CoverZusatz): CoverSuchlauf;
}

/** So viele Treffer fragt die Cover-Suche je Anfrage an. */
export const COVER_SUCHE_ANFRAGE = 50;
/** Seitengröße der Cover-Suche (REQ-118 AK-5, AK-22). */
export const COVER_SEITE = ONLINE_SUCHE_MAX;
/** So viele Werke lädt die Cover-Suche gleichzeitig mit allen Ausgaben nach. */
const WERKE_JE_SCHRITT = 4;

/**
 * Suchtexte der Cover-Suche (REQ-118 AK-18): Ist der Text eine ISBN, die ISBN und zusätzlich „Titel Autor“
 * (ohne Autor nur der Titel), sofern ein Titel vorhanden ist; sonst nur der Text.
 */
export function coverSuchtexte(text: string, zusatz?: CoverZusatz): string[] {
  const isbn = isbnNormalisieren(text);
  if (!isbn) return suchwoerter(text).length ? [text.trim()] : [];
  const titel = zusatz?.titel?.trim();
  if (!titel) return [isbn];
  const autor = zusatz?.autor?.trim();
  return [isbn, autor ? `${titel} ${autor}` : titel];
}

/** Beide Quellen gleichzeitig abfragen; nach Sprache gefiltert. Wirft, wenn keine Quelle erreichbar war. */
async function quellenAbfragen(
  http: HttpClient,
  text: string,
  sprachen: readonly string[] | undefined,
  max: number,
  frist: number,
): Promise<[Treffer[], Treffer[]]> {
  const isbn = isbnNormalisieren(text);
  const spr = sprachen ?? [];
  const [dnb, ol] = await Promise.allSettled([
    mitFrist(abfragen(http, dnbSucheUrl(text, max, spr), (t) => dnbTrefferLesen(t, isbn ?? undefined)), frist),
    mitFrist(abfragen(http, openLibrarySucheUrl(text, max, spr), (t) => openLibrarySucheLesen(t, isbn)), frist),
  ]);
  if (dnb.status === 'rejected' && ol.status === 'rejected') throw new Error('Keine Quelle erreichbar');
  const filtern = (t: Treffer[]) => (sprachen ? nachSpracheFiltern(t, sprachen) : t);
  return [filtern(dnb.status === 'fulfilled' ? dnb.value : []), filtern(ol.status === 'fulfilled' ? ol.value : [])];
}

/** Freitextsuche über DNB (SRU) und Open Library (search.json). An die Dienste gehen nur Suchtext und Sprachauswahl. */
export function onlineSucheMit(http: HttpClient, frist = SUCHE_FRIST_MS): OnlineSuche {
  return {
    async suchen(text, sprachen) {
      if (suchwoerter(text).length === 0) return [];
      const [dnb, ol] = await quellenAbfragen(http, text, sprachen, ONLINE_SUCHE_MAX, frist);
      return coverLaden(http, trefferMischen(dnb, ol), frist);
    },
  };
}

export const standardOnlineSuche = (): OnlineSuche => onlineSucheMit(standardHttpClient());

interface Werk {
  /** Treffer des Suchergebnisses (Cover des Werks); gilt, solange die Ausgaben nicht geladen sind oder keine Cover haben. */
  vertreter: Treffer;
  ausgaben?: Treffer[];
}

/**
 * Cover-Suche über DNB und Open Library (REQ-118): ISBN- und Titel-Suche, bei Open Library alle Ausgaben der
 * gefundenen Werke (nach und nach), Duplikate entfernt, Reihenfolge nach {@link coverReihenfolge}, Seiten zu 15.
 * Nur Treffer mit ladbarem Cover. An die Dienste gehen nur Suchtext, Titel/Autor, Sprachauswahl und Werk-Kennungen.
 */
export function coverSucheMit(http: HttpClient, frist = SUCHE_FRIST_MS): CoverSuche & { starten: NonNullable<CoverSuche['starten']> } {
  const starten = (text: string, sprachen?: readonly string[], zusatz?: CoverZusatz): CoverSuchlauf => {
    const texte = coverSuchtexte(text, zusatz);
    const spr = sprachen ?? [];
    let dnb: Treffer[] = [];
    const werke: Werk[] = [];
    let offen = 0; // Index des nächsten Werks ohne geladene Ausgaben
    const bekannt = new Set<string>(); // angezeigte bzw. verworfene Treffer
    let start: Promise<void> | undefined;

    const anfangen = async () => {
      const anfragen = texte.map((t) => {
        const isbn = isbnNormalisieren(t);
        return Promise.allSettled([
          mitFrist(abfragen(http, dnbSucheUrl(t, COVER_SUCHE_ANFRAGE, spr), (x) => dnbTrefferLesen(x, isbn ?? undefined)), frist),
          mitFrist(abfragen(http, openLibrarySucheUrl(t, COVER_SUCHE_ANFRAGE, spr), (x) => openLibrarySucheLesen(x, isbn)), frist),
        ]);
      });
      const ergebnisse = await Promise.all(anfragen);
      if (ergebnisse.length > 0 && ergebnisse.every(([d, o]) => d.status === 'rejected' && o.status === 'rejected')) {
        throw new Error('Keine Quelle erreichbar');
      }
      // Innerhalb einer Quelle zuerst die ISBN-Suche, dann die Titel-Suche (REQ-118, Auslegung).
      dnb = ergebnisse.flatMap(([d]) => (d.status === 'fulfilled' ? d.value : []));
      const gesehen = new Set<string>();
      for (const [, o] of ergebnisse) {
        for (const t of o.status === 'fulfilled' ? o.value : []) {
          if (t.werk && gesehen.has(t.werk)) continue;
          if (t.werk) gesehen.add(t.werk);
          werke.push({ vertreter: t, ...(t.werk ? {} : { ausgaben: [] }) });
        }
      }
    };

    /** Open-Library-Treffer der Werke, deren Ausgaben schon geladen sind (in Werk-Reihenfolge). */
    const olTreffer = (): Treffer[] =>
      werke.slice(0, offen).flatMap((w) => (w.ausgaben && w.ausgaben.length > 0 ? w.ausgaben : [w.vertreter]));

    /** Geladene Cover je Adresse; null = nicht ladbar (Treffer entfällt, REQ-118 AK-5). */
    const bilder = new Map<string, string | null>();

    /** Verbleibende Kandidaten in Anzeigereihenfolge (ohne Duplikate, Angezeigtes und nicht ladbare Cover). */
    const kandidaten = (): Treffer[] => {
      const k = new Set(bekannt);
      const ohneDup = (liste: Treffer[]) =>
        duplikateEntfernen(liste.filter((t) => t.coverUrl && bilder.get(t.coverUrl) !== null), k);
      // Je Quelle in Lieferreihenfolge entdoppeln, dann mischen, dann quellübergreifend (gleiche Bild-URL).
      const d = ohneDup(dnb);
      const o = ohneDup(olTreffer());
      return duplikateEntfernen(coverReihenfolge(d, o, sprachen));
    };

    const olRest = () => kandidaten().filter((t) => t.quelle === 'openlibrary').length;

    /** Lädt die Ausgaben der nächsten Werke, bis genug Open-Library-Kandidaten da sind (REQ-118 AK-19). */
    const werkeNachladen = async (bedarf: number) => {
      while (offen < werke.length && olRest() < bedarf) {
        const schritt = werke.slice(offen, offen + WERKE_JE_SCHRITT);
        await Promise.all(
          schritt.map(async (w) => {
            if (w.ausgaben || !w.vertreter.werk) return;
            const url = openLibraryAusgabenUrl(w.vertreter.werk);
            if (!url) return;
            try {
              w.ausgaben = await mitFrist(abfragen(http, url, (x) => openLibraryAusgabenLesen(x, w.vertreter.werk)), frist);
            } catch {
              w.ausgaben = []; // Werk bleibt mit seinem Vertreter
            }
          }),
        );
        offen += schritt.length;
      }
    };

    const naechste = async (anzahl = COVER_SEITE): Promise<CoverSeite> => {
      start ??= anfangen();
      await start;
      let seite: Treffer[] = [];
      for (;;) {
        // Open Library braucht bei abwechselnder Anordnung etwa die Hälfte, liefert die DNB zu wenig, mehr.
        const dnbRest = kandidaten().filter((t) => t.quelle === 'dnb').length;
        await werkeNachladen(anzahl - Math.min(dnbRest, Math.floor(anzahl / 2)));
        seite = kandidaten().slice(0, anzahl);
        const ungeladen = seite.filter((t) => !bilder.has(t.coverUrl!));
        if (ungeladen.length === 0) break;
        // Erst laden, dann anordnen: nicht ladbare Cover hinterlassen keine Lücke in der Abwechslung.
        await Promise.all(
          [...new Set(ungeladen.map((t) => t.coverUrl!))].map(async (url) => {
            bilder.set(url, await mitFrist(http.bild(url), frist).catch(() => null));
          }),
        );
      }
      const treffer = seite.map((t) => {
        duplikatSchluessel(t).forEach((x) => bekannt.add(x));
        const { coverUrl, ...rest } = t;
        return { ...rest, angaben: { ...rest.angaben, cover: bilder.get(coverUrl!)! } };
      });
      return { treffer, weitere: kandidaten().length > 0 || offen < werke.length };
    };

    return { naechste };
  };

  return {
    starten,
    async suchen(text, sprachen, zusatz) {
      return (await starten(text, sprachen, zusatz).naechste(COVER_SEITE)).treffer;
    },
  };
}

export const standardCoverSuche = (): CoverSuche => coverSucheMit(standardHttpClient());
