// ISBN-Suche (REQ-062): DNB, Open Library und Google Books (REQ-130) gleichzeitig, Cover als Data-URL. Hinter einer Schnittstelle,
// damit Tests sie durch einen Fake ersetzen können. An die Dienste geht ausschließlich die ISBN (ADR-0003).
import { ERGAENZEN_FRIST_MS, ergaenzenAus, trefferErgaenzen, vollstaendig } from './ergaenzen';
import { bildFlaeche } from './bildmasse';
import { googleBooksIsbnUrl, googleBooksSucheUrl, googleBooksTrefferLesen, googleBooksVolumeUrl, googleEinzelabrufLesen, googleVolumeBild, GOOGLE_MAX } from './googlebooks';
import { standardHttpClient, type HttpClient } from './http';
import { isbn13, isbnNormalisieren } from './isbn';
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
  nachQualitaet,
  QUELLEN_REIHENFOLGE,
  quellenMischen,
  suchwoerter,
  type QuelleId,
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
export { ERGAENZEN_FRIST_MS };
/** Etwas früher enden als das Suchfenster, damit bis dahin eingetroffene Angaben noch zählen. */
const ERGAENZEN_RESERVE_MS = 100;
/** So viele Google-Volumes ruft der Barcode-Scan höchstens einzeln ab, passende zuerst (Kontingent ohne Schlüssel). */
const EINZELABRUFE_MAX = 3;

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

type Ergebnis = PromiseSettledResult<Treffer[]>;

/**
 * „Keine Quelle erreichbar“: DNB und Open Library sind nicht erreichbar und Google Books ebenfalls nicht. Antwortet
 * Google Books ohne Treffer, gilt das als „keine Treffer“ (nicht als fehlende Verbindung). Fehler oder
 * Ausfall von Google Books allein wird still übergangen (REQ-130 AK-6).
 */
const keineQuelle = (dnb: Ergebnis, ol: Ergebnis, google: Ergebnis): boolean =>
  dnb.status === 'rejected' && ol.status === 'rejected' && google.status === 'rejected';

const werte = (e: Ergebnis): Treffer[] => (e.status === 'fulfilled' ? e.value : []);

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

/** Angaben aus dem Einzelabruf des eigenen Volumes ergänzen (REQ-175); bei Fehlern bleibt der Treffer, wie er ist. */
async function mitEinzelabruf(http: HttpClient, t: Treffer, frist: number): Promise<Treffer> {
  const url = t.quelle === 'google' && t.ausgabe ? googleBooksVolumeUrl(t.ausgabe) : undefined;
  if (!url) return t;
  try {
    const antwort = await mitFrist(http.text(url), frist);
    const einzeln = antwort.status >= 200 && antwort.status < 300 ? googleEinzelabrufLesen(antwort.text, t) : undefined;
    return einzeln ? trefferErgaenzen(t, [einzeln]) : t;
  } catch {
    return t;
  }
}

/** Google-Treffer zu einer ISBN mit den Angaben der Einzelabrufe, in der Reihenfolge der Liste. */
async function mitEinzelabrufen(http: HttpClient, treffer: Treffer[], isbn: string, frist: number): Promise<Treffer[]> {
  const passt = (t: Treffer) => !t.isbnAngenommen && isbn13(t.angaben.isbn) === isbn13(isbn);
  const abrufen = new Set([...treffer.filter(passt), ...treffer.filter((t) => !passt(t))].slice(0, EINZELABRUFE_MAX));
  return Promise.all(treffer.map((t) => (abrufen.has(t) ? mitEinzelabruf(http, t, frist) : t)));
}

/** Suche über DNB (SRU), Open Library und Google Books mit dem übergebenen HTTP-Client. */
export function isbnSucheMit(http: HttpClient, frist = SUCHE_FRIST_MS): IsbnSuche {
  return {
    async suchen(isbn) {
      // An Google Books geht nur die ISBN, ohne API-Schlüssel (REQ-130 AK-2); kein Sprachfilter beim Scan.
      const googleListe = mitFrist(abfragen(http, googleBooksIsbnUrl(isbn), (t) => googleBooksTrefferLesen(t, isbn)), frist);
      const [dnb, ol, google] = await Promise.allSettled([
        mitFrist(abfragen(http, dnbUrl(isbn), (t) => dnbTrefferLesen(t, isbn)), frist),
        mitFrist(abfragen(http, openLibraryUrl(isbn), (t) => openLibraryTrefferLesen(t, isbn)), frist),
        googleListe.then((liste) => mitEinzelabrufen(http, liste, isbn, Math.min(frist, ERGAENZEN_FRIST_MS))),
      ]);
      if (keineQuelle(dnb, ol, google)) throw new Error('Keine Quelle erreichbar');
      const alle = [...werte(dnb), ...werte(ol), ...werte(google)];
      // Fehlende Angaben noch in der Suchphase ergänzen (REQ-175 AK-1).
      return coverLaden(http, alle.map((t) => trefferErgaenzen(t, alle)), frist);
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
   * Höchstens 15 Treffer, abwechselnd DNB/Open Library/Google Books (REQ-117, REQ-130), Cover als Data-URL. Leere Liste = nichts gefunden.
   * `sprachen` (Sprachcodes „ger“/„eng“, REQ-119): Anfrage und Ergebnis auf diese Sprachen beschränkt, Treffer ohne
   * Sprachangabe entfallen; ohne Angabe ungefiltert.
   * Schlägt fehl, wenn keine Quelle erreichbar war (z. B. keine Internetverbindung).
   */
  suchen(text: string, sprachen?: readonly string[]): Promise<Treffer[]>;
  /**
   * Ergänzt dem angetippten Treffer fehlende Angaben zu Format, Maßen und Beschreibung (REQ-175). Schlägt nie fehl:
   * Was bis kurz vor {@link ERGAENZEN_FRIST_MS} nicht eintrifft, fehlt. Optional, damit einfache Fakes genügen.
   */
  ergaenzen?(t: Treffer): Promise<Treffer>;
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

/** Alle drei Quellen gleichzeitig abfragen; nach Sprache gefiltert. Wirft, wenn keine Quelle erreichbar war. */
async function quellenAbfragen(
  http: HttpClient,
  text: string,
  sprachen: readonly string[] | undefined,
  max: number,
  frist: number,
): Promise<[Treffer[], Treffer[], Treffer[]]> {
  const isbn = isbnNormalisieren(text);
  const spr = sprachen ?? [];
  const [dnb, ol, google] = await Promise.allSettled([
    mitFrist(abfragen(http, dnbSucheUrl(text, max, spr), (t) => dnbTrefferLesen(t, isbn ?? undefined)), frist),
    mitFrist(abfragen(http, openLibrarySucheUrl(text, max, spr), (t) => openLibrarySucheLesen(t, isbn)), frist),
    mitFrist(abfragen(http, googleBooksSucheUrl(text, Math.min(max, GOOGLE_MAX), spr), (t) => googleBooksTrefferLesen(t, isbn)), frist),
  ]);
  if (keineQuelle(dnb, ol, google)) throw new Error('Keine Quelle erreichbar');
  const filtern = (t: Treffer[]) => (sprachen ? nachSpracheFiltern(t, sprachen) : t);
  return [filtern(werte(dnb)), filtern(werte(ol)), filtern(werte(google))];
}

/**
 * Freitextsuche über DNB (SRU), Open Library (search.json) und Google Books (REQ-130), abwechselnd gemischt.
 * An die Dienste gehen nur Suchtext und Sprachauswahl.
 */
export function onlineSucheMit(http: HttpClient, frist = SUCHE_FRIST_MS): OnlineSuche {
  return {
    async suchen(text, sprachen) {
      if (suchwoerter(text).length === 0) return [];
      const listen = await quellenAbfragen(http, text, sprachen, ONLINE_SUCHE_MAX, frist);
      return coverLaden(http, quellenMischen(listen, ONLINE_SUCHE_MAX), frist);
    },
    async ergaenzen(t) {
      const ende = Date.now() + ERGAENZEN_FRIST_MS - ERGAENZEN_RESERVE_MS;
      const rest = () => Math.max(0, ende - Date.now());
      const isbn = t.isbnAngenommen ? null : isbnNormalisieren(t.angaben.isbn ?? '');
      // Ohne ISBN nur das eigene Volume eines Google-Treffers (AK-5).
      if (!isbn) return mitEinzelabruf(http, t, rest());
      if (t.quelle !== 'google' && vollstaendig(t)) return t;
      const abrufen = (url: string, lesen: (text: string) => Treffer[]) => mitFrist(abfragen(http, url, lesen), rest()).catch((): Treffer[] => []);
      const [eigen, dnb, ol, google] = await Promise.all([
        mitEinzelabruf(http, t, rest()),
        t.quelle === 'dnb' ? [] : abrufen(dnbUrl(isbn), (x) => dnbTrefferLesen(x, isbn)),
        abrufen(openLibraryUrl(isbn), (x) => openLibraryTrefferLesen(x, isbn)),
        t.quelle === 'google'
          ? []
          : abrufen(googleBooksIsbnUrl(isbn), (x) => googleBooksTrefferLesen(x, isbn)).then((l) => mitEinzelabrufen(http, l.filter((x) => !x.isbnAngenommen && isbn13(x.angaben.isbn) === isbn13(isbn)), isbn, rest())),
      ]);
      // Die Freitextsuche von Open Library kennt weder Format noch Maße. Der Datensatz der Ausgabe mit dieser ISBN
      // zählt deshalb auch für einen Open-Library-Treffer.
      const selbe = [...dnb, ...ol, ...google].filter((x) => !x.isbnAngenommen && isbn13(x.angaben.isbn) === isbn13(isbn));
      return ergaenzenAus(eigen, selbe);
    },
  };
}

export const standardOnlineSuche = (): OnlineSuche => onlineSucheMit(standardHttpClient());

/** So viele Seiten editions.json je Werk höchstens (Schutz gegen endloses Blättern). */
const OL_AUSGABEN_SEITEN_MAX = 50;

/**
 * Vorrat der Qualitätsordnung (REQ-130): Für jede Seite werden so viele Cover über die Seitengröße hinaus geladen und
 * gemeinsam mit den Seiten-Covern nach Qualität geordnet; Übriggebliebene bleiben für die nächste Seite im Vorrat.
 */
export const COVER_VORRAT = COVER_SEITE;

type Klasse = 'passt' | 'ohne';
type Quelle = QuelleId;

/** Geladener, noch nicht angezeigter Kandidat mit Bildfläche. */
interface Vorratscover {
  treffer: Treffer;
  cover: string;
  flaeche: number;
}

/**
 * Cover-Suche über DNB, Open Library und Google Books (REQ-118, REQ-130): ISBN- und Titel-Suche, bei Open Library
 * alle Ausgaben der gefundenen Werke (editions.json, mit offset nachgeblättert, erst bei Bedarf), Duplikate entfernt
 * (Bild-URL, Ausgabe/Volume-Kennung, byteidentische Bilddatei).
 *
 * Grundreihenfolge: zuerst passende Sprache abwechselnd DNB, Open Library, Google Books, dann ohne Sprachangabe
 * ebenso; ist eine Quelle erschöpft, füllen die übrigen auf. Nicht ladbare Cover entfallen ohne Lücke.
 * Qualität (REQ-130): Jede Seite zieht Kandidaten in Grundreihenfolge, bis Seite + {@link COVER_VORRAT} Cover geladen
 * sind, ordnet diese nach Bildfläche (Pixel, größere zuerst; Gleichstand: Grundreihenfolge; ohne Sprachangabe hinten)
 * und gibt die besten aus. Angezeigte Cover bleiben an ihrem Platz, die nächste Seite wird dahinter angehängt.
 * Von Google Books wird je Volume das größte angebotene Bild angefordert (Einzelabfrage mit der Volume-Kennung,
 * bei Fehler das Bild aus der Suche).
 * An die Dienste gehen nur Suchtext, Titel/Autor, Sprachauswahl und gelieferte Kennungen.
 */
/** Höchstzahl der Google-Books-Detailabfragen (/volumes/<id>) je Seite bzw. Ladevorgang der Cover-Suche. */
export const GOOGLE_DETAIL_MAX = 10;

export function coverSucheMit(http: HttpClient, frist = SUCHE_FRIST_MS): CoverSuche & { starten: NonNullable<CoverSuche['starten']> } {
  const starten = (text: string, sprachen?: readonly string[], zusatz?: CoverZusatz): CoverSuchlauf => {
    const texte = coverSuchtexte(text, zusatz);
    const spr = sprachen ?? [];
    const leer = <T,>(f: () => T): Record<Quelle, T> => ({ dnb: f(), openlibrary: f(), google: f() });
    // Warteschlangen je Quelle und Sprachklasse; sie wachsen nur am Ende (Open Library beim Nachladen).
    const schlange = leer<Record<Klasse, Treffer[]>>(() => ({ passt: [], ohne: [] }));
    const zeiger = leer<Record<Klasse, number>>(() => ({ passt: 0, ohne: 0 }));
    const schluessel = leer(() => new Set<string>());
    const gezeigteUrls = new Set<string>();
    const gezeigteBilder = new Set<string>();
    const bilder = new Map<string, Promise<string | null>>();
    const googleBilder = new Map<string, Promise<string>>();
    // Detailabfragen je Ladevorgang begrenzt (Kontingent ohne API-Schlüssel); darüber hinaus Bild aus der Suche.
    let detailBudget = GOOGLE_DETAIL_MAX;
    const vorrat: Vorratscover[] = [];
    // Werke von Open Library in Reihenfolge (ISBN-Suche vor Titel-Suche); strikt nacheinander nachgeladen.
    const werke: { vertreter: Treffer; offset: number; fertig: boolean; cover: number }[] = [];
    let werkNr = 0;
    let klasse: Klasse = 'passt';
    let dran = 0; // Index in QUELLEN_REIHENFOLGE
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
            mitFrist(abfragen(http, googleBooksSucheUrl(t, GOOGLE_MAX, spr), (x) => googleBooksTrefferLesen(x, isbn)), frist),
          ]);
        }),
      );
      if (ergebnisse.length > 0 && ergebnisse.every(([d, o, g]) => keineQuelle(d, o, g))) {
        throw new Error('Keine Quelle erreichbar');
      }
      // Innerhalb einer Quelle zuerst die ISBN-Suche, dann die Titel-Suche (REQ-118, Auslegung).
      for (const [d] of ergebnisse) werte(d).forEach(einreihen);
      for (const [, , g] of ergebnisse) werte(g).forEach(einreihen);
      const gesehen = new Set<string>();
      for (const [, o] of ergebnisse) {
        for (const t of werte(o)) {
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
    const erschoepft = (q: Quelle) => q !== 'openlibrary' || olErschoepft();

    /** Bildadresse: bei Google Books das größte angebotene Bild des Volumes (REQ-130), sonst die Adresse der Quelle. */
    const bildAdresse = (t: Treffer): Promise<string> => {
      const url = t.coverUrl!;
      const volume = t.quelle === 'google' && t.ausgabe ? googleBooksVolumeUrl(t.ausgabe) : undefined;
      if (!volume) return Promise.resolve(url);
      let p = googleBilder.get(volume);
      if (!p) {
        if (detailBudget <= 0) return Promise.resolve(url);
        detailBudget--;
        p = mitFrist(http.text(volume), frist)
          .then((a) => (a.status >= 200 && a.status < 300 ? (googleVolumeBild(a.text) ?? url) : url))
          .catch(() => url);
        googleBilder.set(volume, p);
      }
      return p;
    };
    const bild = (t: Treffer) =>
      bildAdresse(t).then((url) => {
        let p = bilder.get(url);
        if (!p) {
          p = mitFrist(http.bild(url), frist).catch(() => null);
          bilder.set(url, p);
        }
        return p;
      });
    /** Bilder der nächsten Kandidaten vorab parallel anfordern. */
    const vorladen = (anzahl: number) => {
      for (const q of QUELLEN_REIHENFOLGE)
        for (const k of ['passt', 'ohne'] as const) schlange[q][k].slice(zeiger[q][k], zeiger[q][k] + anzahl).forEach((t) => void bild(t));
    };

    /** Nächster Treffer der Grundreihenfolge (ohne Bildprüfung); undefined = keine weiteren. */
    const naechsterKandidat = async (): Promise<Treffer | undefined> => {
      for (;;) {
        let nachgeladen = false;
        for (let n = 0; n < QUELLEN_REIHENFOLGE.length; n++) {
          const q = QUELLEN_REIHENFOLGE[(dran + n) % QUELLEN_REIHENFOLGE.length];
          if (rest(q, klasse) > 0) return schlange[q][klasse][zeiger[q][klasse]++];
          if (!erschoepft(q)) {
            await olNachladen();
            nachgeladen = true;
            break;
          }
        }
        if (nachgeladen) continue;
        if (klasse === 'passt') {
          klasse = 'ohne';
          dran = 0;
          continue;
        }
        return undefined;
      }
    };

    /** Nächsten ladbaren, nicht doppelten Kandidaten in den Vorrat legen; false = keine weiteren. */
    const vorratFuellen = async (): Promise<boolean> => {
      for (;;) {
        const t = await naechsterKandidat();
        if (!t) return false;
        const url = t.coverUrl!;
        if (gezeigteUrls.has(url)) continue; // gleiche Bild-URL aus einer anderen Quelle
        const cover = await bild(t);
        if (!cover) continue; // nicht ladbar: entfällt, die Abwechslung bleibt erhalten
        if (gezeigteBilder.has(cover)) continue; // byteidentische Bilddatei (REQ-130 AK-5)
        gezeigteUrls.add(url);
        gezeigteBilder.add(cover);
        // Abwechseln nur, solange eine andere Quelle in dieser Klasse noch etwas liefern kann.
        dran = (QUELLEN_REIHENFOLGE.indexOf(t.quelle) + 1) % QUELLEN_REIHENFOLGE.length;
        const { coverUrl: _u, ...ohneUrl } = t;
        void _u;
        vorrat.push({ treffer: { ...ohneUrl, angaben: { ...ohneUrl.angaben, cover } }, cover, flaeche: bildFlaeche(cover) });
        return true;
      }
    };

    const naechste = async (anzahl = COVER_SEITE): Promise<CoverSeite> => {
      start ??= anfangen();
      await start;
      detailBudget = GOOGLE_DETAIL_MAX;
      const ziel = anzahl + COVER_VORRAT;
      vorladen(ziel - vorrat.length);
      let mehr = true;
      while (vorrat.length < ziel && mehr) {
        mehr = await vorratFuellen();
        if (mehr && vorrat.length < ziel && vorrat.length % 5 === 0) vorladen(ziel - vorrat.length);
      }
      const geordnet = nachQualitaet(vorrat, sprachen);
      const seite = geordnet.slice(0, anzahl);
      vorrat.splice(0, vorrat.length, ...geordnet.slice(anzahl));
      const offen = QUELLEN_REIHENFOLGE.some((q) => rest(q, 'passt') + rest(q, 'ohne') > 0);
      return { treffer: seite.map((x) => x.treffer), weitere: vorrat.length > 0 || offen || !olErschoepft() };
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
