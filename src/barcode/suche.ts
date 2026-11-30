// ISBN-Suche (REQ-062): DNB und Open Library gleichzeitig, Cover als Data-URL. Hinter einer Schnittstelle,
// damit Tests sie durch einen Fake ersetzen können. An die Dienste geht ausschließlich die ISBN (ADR-0003).
import { standardHttpClient, type HttpClient } from './http';
import { isbnNormalisieren } from './isbn';
import {
  dnbSucheUrl,
  dnbTrefferLesen,
  duplikatSchluessel,
  openLibraryAusgabenLesen,
  openLibraryAusgabenUmfang,
  openLibraryAusgabenUrl,
  OL_AUSGABEN_MAX,
  sprachklasse,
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

/** So viele Seiten editions.json je Werk höchstens (Schutz gegen endloses Blättern). */
const OL_AUSGABEN_SEITEN_MAX = 50;

type Klasse = 'passt' | 'ohne';
type Quelle = Treffer['quelle'];

/**
 * Cover-Suche über DNB und Open Library (REQ-118): ISBN- und Titel-Suche, bei Open Library alle Ausgaben der
 * gefundenen Werke (editions.json, mit offset nachgeblättert, erst bei Bedarf), Duplikate entfernt.
 * Die Reihenfolge ist eine einzige fortlaufende Liste (REQ-118, REQ-119 AK-8): zuerst passende Sprache abwechselnd
 * DNB, Open Library, …, dann ohne Sprachangabe ebenso; ist eine Quelle erschöpft, füllt die andere auf. Seiten
 * schneiden diese Liste nur in Stücke zu 15 (AK-22). Nicht ladbare Cover entfallen ohne Lücke in der Abwechslung.
 * An die Dienste gehen nur Suchtext, Titel/Autor, Sprachauswahl und Werk-Kennungen.
 */
export function coverSucheMit(http: HttpClient, frist = SUCHE_FRIST_MS): CoverSuche & { starten: NonNullable<CoverSuche['starten']> } {
  const starten = (text: string, sprachen?: readonly string[], zusatz?: CoverZusatz): CoverSuchlauf => {
    const texte = coverSuchtexte(text, zusatz);
    const spr = sprachen ?? [];
    // Warteschlangen je Quelle und Sprachklasse; sie wachsen nur am Ende (Open Library beim Nachladen).
    const schlange: Record<Quelle, Record<Klasse, Treffer[]>> = { dnb: { passt: [], ohne: [] }, openlibrary: { passt: [], ohne: [] } };
    const zeiger: Record<Quelle, Record<Klasse, number>> = { dnb: { passt: 0, ohne: 0 }, openlibrary: { passt: 0, ohne: 0 } };
    const schluessel: Record<Quelle, Set<string>> = { dnb: new Set(), openlibrary: new Set() };
    const gezeigteUrls = new Set<string>();
    const bilder = new Map<string, Promise<string | null>>();
    // Werke von Open Library in Reihenfolge (ISBN-Suche vor Titel-Suche); strikt nacheinander nachgeladen.
    const werke: { vertreter: Treffer; offset: number; fertig: boolean; cover: number }[] = [];
    let werkNr = 0;
    let klasse: Klasse = 'passt';
    let dran: Quelle = 'dnb';
    let start: Promise<void> | undefined;

    const einreihen = (t: Treffer) => {
      if (!t.coverUrl) return;
      const k = sprachklasse(t, sprachen);
      if (k === 'andere') return;
      const ks = duplikatSchluessel(t);
      if (ks.some((x) => schluessel[t.quelle].has(x))) return;
      ks.forEach((x) => schluessel[t.quelle].add(x));
      schlange[t.quelle][k].push(t);
    };

    const anfangen = async () => {
      const ergebnisse = await Promise.all(
        texte.map((t) => {
          const isbn = isbnNormalisieren(t);
          return Promise.allSettled([
            mitFrist(abfragen(http, dnbSucheUrl(t, COVER_SUCHE_ANFRAGE, spr), (x) => dnbTrefferLesen(x, isbn ?? undefined)), frist),
            mitFrist(abfragen(http, openLibrarySucheUrl(t, COVER_SUCHE_ANFRAGE, spr), (x) => openLibrarySucheLesen(x, isbn)), frist),
          ]);
        }),
      );
      if (ergebnisse.length > 0 && ergebnisse.every(([d, o]) => d.status === 'rejected' && o.status === 'rejected')) {
        throw new Error('Keine Quelle erreichbar');
      }
      // Innerhalb einer Quelle zuerst die ISBN-Suche, dann die Titel-Suche (REQ-118, Auslegung).
      for (const [d] of ergebnisse) for (const t of d.status === 'fulfilled' ? d.value : []) einreihen(t);
      const gesehen = new Set<string>();
      for (const [, o] of ergebnisse) {
        for (const t of o.status === 'fulfilled' ? o.value : []) {
          if (t.werk && gesehen.has(t.werk)) continue;
          if (t.werk) gesehen.add(t.werk);
          werke.push({ vertreter: t, offset: 0, fertig: false, cover: 0 });
        }
      }
    };

    const olErschoepft = () => werkNr >= werke.length;

    /** Nächste Seite Ausgaben des aktuellen Werks laden (bzw. Werk ohne Kennung übernehmen). */
    const olNachladen = async () => {
      const w = werke[werkNr];
      const url = w.vertreter.werk ? openLibraryAusgabenUrl(w.vertreter.werk, w.offset) : undefined;
      if (url) {
        try {
          const antwort = await mitFrist(http.text(url), frist);
          if (antwort.status < 200 || antwort.status >= 300) throw new Error(`HTTP ${antwort.status}`);
          const ausgaben = openLibraryAusgabenLesen(antwort.text, w.vertreter.werk);
          ausgaben.forEach(einreihen);
          w.cover += ausgaben.length;
          const umfang = openLibraryAusgabenUmfang(antwort.text);
          w.offset += umfang.eintraege;
          const seiten = w.offset / OL_AUSGABEN_MAX;
          w.fertig =
            umfang.eintraege < OL_AUSGABEN_MAX || (umfang.gesamt !== undefined && w.offset >= umfang.gesamt) || seiten >= OL_AUSGABEN_SEITEN_MAX;
        } catch {
          w.fertig = true; // Werk bleibt mit seinem Vertreter (REQ-118 AK-19)
        }
      } else {
        w.fertig = true;
      }
      if (w.fertig) {
        // Vertreter aus der Suche nur, wenn das Werk keine Ausgabe mit Cover geliefert hat.
        if (w.cover === 0) einreihen(w.vertreter);
        werkNr++;
      }
    };

    const rest = (q: Quelle, k: Klasse) => schlange[q][k].length - zeiger[q][k];
    const erschoepft = (q: Quelle) => q === 'dnb' || olErschoepft();
    const andere = (q: Quelle): Quelle => (q === 'dnb' ? 'openlibrary' : 'dnb');

    const bild = (url: string) => {
      let p = bilder.get(url);
      if (!p) {
        p = mitFrist(http.bild(url), frist).catch(() => null);
        bilder.set(url, p);
      }
      return p;
    };
    /** Bilder der nächsten Kandidaten vorab parallel anfordern. */
    const vorladen = (anzahl: number) => {
      for (const q of ['dnb', 'openlibrary'] as const)
        for (const k of ['passt', 'ohne'] as const)
          schlange[q][k].slice(zeiger[q][k], zeiger[q][k] + anzahl).forEach((t) => void bild(t.coverUrl!));
    };

    /** Nächster Treffer der Gesamtreihenfolge (ohne Bildprüfung); undefined = keine weiteren. */
    const naechsterKandidat = async (): Promise<Treffer | undefined> => {
      for (;;) {
        if (rest(dran, klasse) > 0) return schlange[dran][klasse][zeiger[dran][klasse]++];
        if (!erschoepft(dran)) {
          await olNachladen();
          continue;
        }
        const o = andere(dran);
        if (rest(o, klasse) > 0) return schlange[o][klasse][zeiger[o][klasse]++];
        if (!erschoepft(o)) {
          await olNachladen();
          continue;
        }
        if (klasse === 'passt') {
          klasse = 'ohne';
          dran = 'dnb';
          continue;
        }
        return undefined;
      }
    };

    const naechste = async (anzahl = COVER_SEITE): Promise<CoverSeite> => {
      start ??= anfangen();
      await start;
      const treffer: Treffer[] = [];
      vorladen(anzahl);
      while (treffer.length < anzahl) {
        const t = await naechsterKandidat();
        if (!t) break;
        const url = t.coverUrl!;
        if (gezeigteUrls.has(url)) continue; // gleiche Bild-URL aus der anderen Quelle
        const cover = await bild(url);
        if (!cover) continue; // nicht ladbar: entfällt, die Abwechslung bleibt erhalten
        gezeigteUrls.add(url);
        // Abwechseln nur, solange die andere Quelle in dieser Klasse noch etwas liefern kann.
        dran = andere(t.quelle);
        const { coverUrl: _u, ...rest2 } = t;
        void _u;
        treffer.push({ ...rest2, angaben: { ...rest2.angaben, cover } });
        if (treffer.length < anzahl && treffer.length % 5 === 0) vorladen(anzahl);
      }
      const weitere =
        rest('dnb', 'passt') + rest('dnb', 'ohne') + rest('openlibrary', 'passt') + rest('openlibrary', 'ohne') > 0 || !olErschoepft();
      return { treffer, weitere };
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
