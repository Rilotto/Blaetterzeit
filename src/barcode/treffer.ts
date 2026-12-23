// Treffer der ISBN-Suche (REQ-062) und Parser der beiden Quellen. Ohne Netz, damit einzeln testbar.
import type { Vorbelegung } from '@/buchanlegen/eingabe';
import { autorAufteilen } from '@/domain/autor';
import { cmZuMm, type Masse } from '@/domain/ausgabe';
import { bandNormal, istBandnummer } from '@/domain/buch';
import { buchtextAusHtml } from '@/domain/buchtext';
import { coverFormatAus, formatAus, formatZuordnen, type QuellUnterformat } from './formatzuordnung';
import { isbn13, isbnNormalisieren } from './isbn';

export type QuelleId = 'dnb' | 'openlibrary' | 'google';

/** Wechselreihenfolge der Quellen (REQ-117, REQ-118, REQ-130). */
export const QUELLEN_REIHENFOLGE: readonly QuelleId[] = ['dnb', 'openlibrary', 'google'];

/** Anzeigename je Quelle im Auswahlfenster (REQ-062, AK-2). */
export const QUELLEN_NAME: Record<QuelleId, string> = {
  dnb: 'Deutsche Nationalbibliothek',
  openlibrary: 'Open Library',
  google: 'Google Books',
};

export interface Treffer {
  quelle: QuelleId;
  /** Angaben für das Blatt „Manueller Eintrag“; `cover` ist nach der Suche eine Data-URL (falls vorhanden). */
  angaben: Vorbelegung;
  /** Cover-Adresse der Quelle (enthält nur die ISBN bzw. eine Cover-ID der Quelle); vor dem Laden gesetzt. */
  coverUrl?: string;
  /**
   * Sprachen laut Quelle als Sprachcodes nach MARC/ISO 639-2/B (z. B. „ger“, „eng“); fehlt, wenn die Quelle keine
   * Sprache angibt (REQ-119, AK-8).
   */
  sprachen?: string[];
  /**
   * Kennung der Ausgabe bei der Quelle für das Entfernen von Duplikaten (REQ-118 AK-21): DNB-Datensatz (IDN aus 001),
   * Open Library Editions-Kennung (z. B. „OL123M“). Fehlt, wenn die Quelle keine liefert.
   */
  ausgabe?: string;
  /** Format laut Quelle für die Beschriftung „<Format> · <Quelle>“ (REQ-118 AK-23); fehlt, wenn nicht bestimmbar. */
  coverFormat?: QuellUnterformat;
  /** Open Library: Werk-Kennung („/works/OL123W“), zu dem alle Ausgaben nachgeladen werden (REQ-118 AK-19). */
  werk?: string;
  /** Format aus einer Angabe wie „kartoniert“ ohne Höhe: Eine ergänzte Höhe entscheidet neu (REQ-175 AK-8). */
  formatOhneHoehe?: true;
  /** Der Datensatz nennt keine ISBN, `angaben.isbn` ist nur die gesuchte: zählt beim Ergänzen nicht (REQ-175 AK-4). */
  isbnAngenommen?: true;
}

// ---------------------------------------------------------------------------
// Hilfen
// ---------------------------------------------------------------------------

/** Entfernt Nichtsortierzeichen (DNB: U+0098/U+009C), Mehrfach-Leerzeichen und ISBD-Satzzeichen am Ende. */
export function textBereinigen(wert: string | undefined | null): string | undefined {
  if (!wert) return undefined;
  const t = wert
    .replace(/[\u0098\u009C]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\s*[/:;,=]+$/, '')
    .trim();
  return t === '' ? undefined : t;
}

const jahrAus = (wert: string | undefined): number | undefined => {
  const m = wert?.match(/\b(1[5-9]\d\d|20\d\d)\b/);
  return m ? Number(m[1]) : undefined;
};

/**
 * Bandnummer aus einer Bandangabe der Reihe, z. B. DNB 490/830 $v „2“, „Bd. 2“, „Band 2“, „Vol. 2“ oder
 * Open Library „The Empyrean ; 2“, „#2“ (REQ-099). Zahl ≥ 1 mit höchstens einer Nachkommastelle, z. B. „3.5“
 * (REQ-150); „3.25“ oder römische Ziffern → undefined.
 */
export function bandAus(angabe: string | undefined): number | undefined {
  if (!angabe) return undefined;
  const t = angabe.trim();
  const zahl = '(\\d{1,4}(?:[.,]\\d+)?)(?!\\w)';
  const m = new RegExp(`^${zahl}`).exec(t) ?? new RegExp(`(?:Bd\\.?|Band|Vol\\.?|Volume|Teil|Book|Buch|#|;)\\s*${zahl}`, 'i').exec(t);
  if (!m || /[.,]\d{2,}$/.test(m[1])) return undefined;
  const n = Number(m[1].replace(',', '.'));
  return istBandnummer(n) ? bandNormal(n) : undefined;
}

/** Seitenzahl aus einer Umfangsangabe wie „XII, 345 Seiten“, „345 S.“ oder „345 p.“. */
export function seitenAus(umfang: string | undefined): number | undefined {
  const m = umfang?.match(/(\d+)\s*(?:Seiten|S\.|S\b|p\.|pages)/i);
  const n = m ? Number(m[1]) : NaN;
  return Number.isInteger(n) && n > 0 ? n : undefined;
}

/**
 * Preis in Cent aus einer Preisangabe der Quelle, bevorzugt Euro für Deutschland
 * (DNB 020 $c z. B. „kart. : EUR 12.00 (DE), EUR 12.40 (AT)“, „Gb. : 22,00 EUR“). Ohne Euro-Preis: undefined.
 */
export function preisCentAus(angabe: string | undefined): number | undefined {
  if (!angabe) return undefined;
  const preise: { cent: number; de: boolean }[] = [];
  const muster = /(?:EUR|€)\s*(\d{1,4})(?:[.,](\d{1,2}))?\s*(\([A-Z]{1,2}\))?|(\d{1,4})(?:[.,](\d{1,2}))?\s*(?:EUR|€)\s*(\([A-Z]{1,2}\))?/g;
  for (const m of angabe.matchAll(muster)) {
    const euro = m[1] ?? m[4];
    const cent = m[2] ?? m[5] ?? '0';
    const land = m[3] ?? m[6];
    if (euro === undefined) continue;
    preise.push({ cent: Number(euro) * 100 + Number(cent.padEnd(2, '0')), de: !land || land === '(DE)' });
  }
  return (preise.find((p) => p.de) ?? preise[0])?.cent;
}

// Formatzuordnung zentral in ./formatzuordnung (REQ-062 AK-10, REQ-118 AK-23); hier für bestehende Importe.
export { FORMATANGABEN, formatAus } from './formatzuordnung';

const zahlAus = (w: string): number => Number(w.replace(',', '.'));

/**
 * Höhe aus der Maßangabe der DNB (MARC 300 $c), z. B. „21 cm“, „21,5 cm“ oder „210 mm“ (REQ-072, AK-8).
 * Nur eine eindeutige Angabe mit genau einem Wert gilt; „24 x 17 cm“, Formatangaben wie „8°“ oder mehrere Werte
 * ergeben nichts.
 */
export function dnbMasseAus(angabe: string | undefined): Masse {
  if (!angabe) return {};
  if (/\d\s*(?:cm|mm)?\s*[x×]\s*\d/i.test(angabe)) return {};
  const werte = [...angabe.matchAll(/(\d+(?:[.,]\d+)?)\s*(cm|mm)\b/gi)];
  if (werte.length !== 1) return {};
  const [, zahl, einheit] = werte[0];
  const cm = einheit.toLowerCase() === 'mm' ? zahlAus(zahl) / 10 : zahlAus(zahl);
  const hoeheMm = cmZuMm(cm);
  return hoeheMm ? { hoeheMm } : {};
}

const EINHEIT_IN_CM: Record<string, number> = { cm: 1, centimeter: 1, centimeters: 1, centimetre: 1, centimetres: 1, mm: 0.1, millimeter: 0.1, millimeters: 0.1, in: 2.54, inch: 2.54, inches: 2.54 };

/**
 * Maße aus „physical_dimensions“ von Open Library, z. B. „20 x 13 x 2 centimeters“ oder „7.8 x 5.1 x 1.2 inches“
 * (REQ-072, AK-8). Eindeutig nur mit genau drei Werten und bekannter Einheit: Bei einem Buch ist der größte Wert die
 * Höhe, der mittlere die Breite und der kleinste die Dicke (die Reihenfolge der Quelle ist nicht verlässlich).
 * Andere Angaben ergeben nichts.
 */
export function openLibraryMasseAus(angabe: string | undefined): Masse {
  const m = angabe?.trim().match(/^(\d+(?:[.,]\d+)?)\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*([a-zA-Z]+)\.?$/);
  if (!m) return {};
  const faktor = EINHEIT_IN_CM[m[4].toLowerCase()];
  if (!faktor) return {};
  const [dicke, breite, hoehe] = [m[1], m[2], m[3]].map((w) => cmZuMm(zahlAus(w) * faktor)).sort((a, b) => (a ?? 0) - (b ?? 0));
  if (!dicke || !breite || !hoehe) return {};
  return { breiteMm: breite, hoeheMm: hoehe, dickeMm: dicke };
}

const ohneLeere = (v: Vorbelegung): Vorbelegung =>
  Object.fromEntries(Object.entries(v).filter(([, w]) => w !== undefined && w !== '')) as Vorbelegung;

/**
 * Sprachcodes einer Quelle vereinheitlicht: drei Kleinbuchstaben (MARC/ISO 639-2/B), ohne Dubletten. Leere Angaben,
 * „und“ (unbestimmt), „mul“ (mehrsprachig), „zxx“ (ohne Sprache) und Füllzeichen gelten als keine Angabe (REQ-119, AK-8).
 */
export function sprachcodes(werte: readonly unknown[]): string[] {
  const codes = werte
    .filter((w): w is string => typeof w === 'string')
    // Open Library liefert teils Schlüssel wie „/languages/ger“.
    .map((w) => w.trim().toLowerCase().replace(/^\/languages\//, ''))
    .filter((w) => /^[a-z]{3}$/.test(w) && !['und', 'mul', 'zxx'].includes(w));
  return [...new Set(codes)];
}

/** Ein Treffer ist nur brauchbar, wenn er mindestens einen Titel hat. */
const brauchbar = (t: Treffer): boolean => !!t.angaben.titel;

// ---------------------------------------------------------------------------
// Deutsche Nationalbibliothek: SRU-Antwort mit MARC21-xml
// ---------------------------------------------------------------------------

const MARC_NS = 'http://www.loc.gov/MARC21/slim';

/** SRU-Abfrage der DNB. Übertragen wird nur die ISBN. */
export const dnbUrl = (isbn: string): string =>
  `https://services.dnb.de/sru/dnb?version=1.1&operation=searchRetrieve&query=${encodeURIComponent(`num=${isbn}`)}&recordSchema=MARC21-xml&maximumRecords=10`;

/** Cover-Dienst der DNB (MVB-Cover); nur die ISBN wird übertragen. */
export const dnbCoverUrl = (isbn: string): string => `https://portal.dnb.de/opac/mvb/cover?isbn=${isbn}`;

type Feld = { tag: string; ind2: string; unterfelder: [string, string][] };

function felder(record: Element): Feld[] {
  return Array.from(record.getElementsByTagNameNS(MARC_NS, 'datafield')).map((df) => ({
    tag: df.getAttribute('tag') ?? '',
    ind2: df.getAttribute('ind2') ?? ' ',
    unterfelder: Array.from(df.getElementsByTagNameNS(MARC_NS, 'subfield')).map(
      (sf) => [sf.getAttribute('code') ?? '', sf.textContent ?? ''] as [string, string],
    ),
  }));
}

const unterfeld = (f: Feld | undefined, code: string): string | undefined => f?.unterfelder.find(([c]) => c === code)?.[1];

/**
 * Liest alle Titeldatensätze einer DNB-SRU-Antwort (MARC21-xml). Gesuchte ISBN als Rückfall für das Feld ISBN.
 * Unlesbare Antworten ergeben keine Treffer.
 */
export function dnbTrefferLesen(xml: string, gesuchteIsbn?: string): Treffer[] {
  let doc: Document;
  try {
    doc = new DOMParser().parseFromString(xml, 'application/xml');
  } catch {
    return [];
  }
  if (doc.getElementsByTagName('parsererror').length > 0) return [];
  const records = Array.from(doc.getElementsByTagNameNS(MARC_NS, 'record'));
  const ergebnis: Treffer[] = [];
  for (const rec of records) {
    const f = felder(rec);
    const erstes = (tag: string, bed: (x: Feld) => boolean = () => true) => f.find((x) => x.tag === tag && bed(x));
    const titel = textBereinigen(unterfeld(erstes('245'), 'a'));
    const autorFeld =
      erstes('100') ?? erstes('700', (x) => x.unterfelder.some(([c, w]) => (c === '4' && w.includes('aut')) || (c === 'e' && /verfasser/i.test(w))));
    // Nur der erste Autor, aufgeteilt nach den Regeln der Migration (REQ-156); DNB liefert „Nachname, Vorname“.
    const autor = autorAufteilen(textBereinigen(unterfeld(autorFeld, 'a')));
    const veroeff = erstes('264', (x) => x.ind2 === '1') ?? erstes('264') ?? erstes('260');
    const verlag = textBereinigen(unterfeld(veroeff, 'b'))?.replace(/^\[|\]$/g, '');
    const kontroll = Array.from(rec.getElementsByTagNameNS(MARC_NS, 'controlfield')).find((c) => c.getAttribute('tag') === '008');
    const jahr = jahrAus(unterfeld(veroeff, 'c')) ?? jahrAus(kontroll?.textContent?.slice(7, 11));
    const seiten = seitenAus(unterfeld(erstes('300'), 'a'));
    const isbns = f.filter((x) => x.tag === '020').flatMap((x) => x.unterfelder.filter(([c]) => c === 'a' || c === '9').map(([, w]) => w));
    const gueltige = isbns.map((w) => isbnNormalisieren(w.split(/\s/)[0] ?? '')).filter((w): w is string => w !== null);
    // Nennt der Datensatz mehrere Ausgaben, gilt die gesuchte (REQ-175: ergänzt wird nur bei derselben ISBN).
    const gesucht13 = isbn13(gesuchteIsbn);
    const isbn = gueltige.find((w) => isbn13(w) === gesucht13) ?? gueltige[0] ?? gesuchteIsbn;
    // Cover über die gesuchte ISBN (Barcode, REQ-062), bei der Freitextsuche (REQ-116) über die ISBN des Datensatzes.
    const coverIsbn = gesuchteIsbn ?? isbn;
    // Preis und Einbandart (REQ-062 AK-9): 020 $c (Bezugsbedingungen) bzw. 020 $q; Medientyp aus 337/338.
    const bezug = f.filter((x) => x.tag === '020').flatMap((x) => x.unterfelder.filter(([c]) => c === 'c' || c === 'q').map(([, w]) => w)).join(' ');
    const medium = f.filter((x) => x.tag === '337' || x.tag === '338' || x.tag === '250').map((x) => unterfeld(x, 'a') ?? '').join(' ');
    const preisCent = preisCentAus(bezug);
    // Maße (REQ-072, AK-8): Höhe aus 300 $c; sie entscheidet bei „kart.“/„Broschur“ Paperback oder Taschenbuch.
    const masse = dnbMasseAus(unterfeld(erstes('300'), 'c'));
    const formatAngabe = formatAus(bezug).format ? bezug : medium;
    const fmt = formatAus(formatAngabe, masse.hoeheMm);
    const coverFormat = coverFormatAus(bezug, masse.hoeheMm) ?? (formatAus(bezug).format ? undefined : coverFormatAus(medium, masse.hoeheMm));
    const idn = textBereinigen(Array.from(rec.getElementsByTagNameNS(MARC_NS, 'controlfield')).find((c) => c.getAttribute('tag') === '001')?.textContent);
    // Reihe und Band (REQ-099): 490 (Gesamttitelangabe) bzw. 830 (Nebeneintragung Gesamttitel), $a Name, $v Band.
    const reiheFeld = erstes('490') ?? erstes('830');
    const reihe = textBereinigen(unterfeld(reiheFeld, 'a'));
    const bandnummer = bandAus(unterfeld(reiheFeld, 'v'));
    // Sprache (REQ-119): 041 $a (Sprachcode), sonst Position 35–37 des Kontrollfelds 008.
    const sprachen = sprachcodes([
      ...f.filter((x) => x.tag === '041').flatMap((x) => x.unterfelder.filter(([c]) => c === 'a').map(([, w]) => w)),
      ...(kontroll?.textContent && kontroll.textContent.length >= 38 ? [kontroll.textContent.slice(35, 38)] : []),
    ]);
    const t: Treffer = {
      quelle: 'dnb',
      // Maße (REQ-072, AK-8): Höhe aus 300 $c.
      angaben: ohneLeere({ titel, ...autor, verlag, erscheinungsjahr: jahr, seitenanzahl: seiten, isbn, ...fmt, preisCent, ...masse, reihe, bandnummer }),
      ...(coverIsbn ? { coverUrl: dnbCoverUrl(coverIsbn) } : {}),
      ...(sprachen.length ? { sprachen } : {}),
      ...(idn ? { ausgabe: idn } : {}),
      ...(coverFormat ? { coverFormat } : {}),
      ...(formatZuordnen(formatAngabe, masse.hoeheMm)?.ohneHoehe ? { formatOhneHoehe: true as const } : {}),
    };
    if (brauchbar(t)) ergebnis.push(t);
  }
  return ergebnis;
}

// ---------------------------------------------------------------------------
// Open Library: Books API (jscmd=details)
// ---------------------------------------------------------------------------

/**
 * Books API von Open Library. Übertragen wird nur die ISBN.
 * jscmd=details (statt „data“): Nur der Ausgabe-Datensatz unter „details“ enthält „physical_format“,
 * „physical_dimensions“ und „series“ (REQ-062 AK-10, REQ-072 AK-8, REQ-099); „data“ liefert diese Felder nicht.
 */
export const openLibraryUrl = (isbn: string): string =>
  `https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=details`;

interface OlEintrag {
  title?: unknown;
  authors?: unknown;
  number_of_pages?: unknown;
  publishers?: unknown;
  publish_date?: unknown;
  physical_format?: unknown;
  price?: unknown;
  /** Reihe, z. B. ["The Empyrean ; 2"] (nicht immer vorhanden). */
  series?: unknown;
  physical_dimensions?: unknown;
  /** Beschreibung der Ausgabe: Text oder { type, value } (REQ-175). */
  description?: unknown;
  /** Bei jscmd=details liegt der Ausgabe-Datensatz unter „details“. */
  details?: OlEintrag;
  identifiers?: { isbn_13?: unknown; isbn_10?: unknown };
  /** Ausgabe-Datensatz (jscmd=details): ISBN-Listen direkt im Datensatz. */
  isbn_13?: unknown;
  isbn_10?: unknown;
  /** Verfasserangabe, Rückfall ohne Autorennamen. */
  by_statement?: unknown;
  cover?: { large?: unknown; medium?: unknown; small?: unknown };
  /** Ausgabe-Datensatz: Cover-IDs; Antwort jscmd=details: kleines Vorschaubild. */
  covers?: unknown;
  thumbnail_url?: unknown;
}

/** Führt die Antwort von jscmd=details (Datensatz unter „details“) und jscmd=data zu einem Eintrag zusammen. */
const olEintragFlach = (e: OlEintrag): OlEintrag => (e.details && typeof e.details === 'object' ? { ...e.details, ...e, details: undefined } : e);

/** Cover-Adresse von Open Library: Cover der Antwort, sonst Cover-ID des Datensatzes, sonst großes Vorschaubild. */
function olCover(e: OlEintrag): string | undefined {
  const direkt = zeichen(e.cover?.large) ?? zeichen(e.cover?.medium) ?? zeichen(e.cover?.small);
  if (direkt) return direkt;
  const id = Array.isArray(e.covers) ? e.covers.find((c) => typeof c === 'number' && Number.isInteger(c) && c > 0) : undefined;
  if (typeof id === 'number') return `https://covers.openlibrary.org/b/id/${id}-L.jpg`;
  return zeichen(e.thumbnail_url)?.replace(/-S\.jpg$/, '-L.jpg');
}

const namen = (liste: unknown): string[] =>
  Array.isArray(liste)
    ? liste
        .map((x) => (typeof x === 'string' ? x : typeof (x as { name?: unknown })?.name === 'string' ? (x as { name: string }).name : ''))
        .map((n) => textBereinigen(n))
        .filter((n): n is string => !!n)
    : [];

const zeichen = (w: unknown): string | undefined => (typeof w === 'string' ? w : undefined);

/** Reihe und Band aus Open-Library-„series“ (Zeichenkette oder Liste), z. B. „The Empyrean ; 2“ (REQ-099). */
function reiheAusOl(series: unknown): { reihe?: string; bandnummer?: number } {
  const erste = Array.isArray(series) ? series.find((x) => typeof x === 'string') : series;
  if (typeof erste !== 'string') return {};
  // Ein Komma zwischen zwei Ziffern ist Dezimaltrenner („3,5“, REQ-150), kein Trenner der Reihenangabe.
  const [name, ...rest] = erste.split(/\s*(?:[;#]|(?<!\d),|,(?!\d))\s*/);
  const bandnummer = bandAus(rest.join(' ')) ?? bandAus(/#\s*\d+(?:[.,]\d+)?/.exec(erste)?.[0]);
  return { reihe: textBereinigen(name), ...(bandnummer !== undefined ? { bandnummer } : {}) };
}

/** Liest die Antwort der Open-Library-Books-API. Unlesbare Antworten ergeben keine Treffer. */
export function openLibraryTrefferLesen(json: string, gesuchteIsbn: string): Treffer[] {
  let daten: unknown;
  try {
    daten = JSON.parse(json);
  } catch {
    return [];
  }
  if (!daten || typeof daten !== 'object') return [];
  const ergebnis: Treffer[] = [];
  for (const roh of Object.values(daten as Record<string, OlEintrag>)) {
    if (!roh || typeof roh !== 'object') continue;
    const eintrag = olEintragFlach(roh);
    const autoren = namen(eintrag.authors);
    const verfasser = autoren.length ? undefined : textBereinigen(zeichen(eintrag.by_statement)?.replace(/^by\s+/i, '').replace(/\.$/, ''));
    const verlage = namen(eintrag.publishers);
    const seiten = typeof eintrag.number_of_pages === 'number' && Number.isInteger(eintrag.number_of_pages) && eintrag.number_of_pages > 0
      ? eintrag.number_of_pages
      : undefined;
    const liste = (w: unknown): unknown[] => (Array.isArray(w) ? w : []);
    const kandidaten = [
      ...liste(eintrag.identifiers?.isbn_13),
      ...liste(eintrag.isbn_13),
      ...liste(eintrag.identifiers?.isbn_10),
      ...liste(eintrag.isbn_10),
    ].filter((x): x is string => typeof x === 'string');
    const isbn = kandidaten.includes(gesuchteIsbn)
      ? gesuchteIsbn
      : (kandidaten.map(isbnNormalisieren).find((x) => x !== null) ?? gesuchteIsbn);
    const cover = olCover(eintrag);
    const formatAngabe = zeichen(eintrag.physical_format);
    const masse = openLibraryMasseAus(zeichen(eintrag.physical_dimensions));
    const beschreibung = zeichen(eintrag.description) ?? zeichen((eintrag.description as { value?: unknown } | null | undefined)?.value);
    const t: Treffer = {
      quelle: 'openlibrary',
      angaben: ohneLeere({
        titel: textBereinigen(zeichen(eintrag.title)),
        // Nur der erste Autor (REQ-156); ohne Autorennamen die Verfasserangabe.
        ...autorAufteilen(autoren[0] ?? verfasser),
        verlag: verlage[0],
        erscheinungsjahr: jahrAus(zeichen(eintrag.publish_date)),
        seitenanzahl: seiten,
        isbn,
        // Preis und Format (REQ-062 AK-9), nur falls die Quelle sie liefert.
        ...formatAus(formatAngabe, masse.hoeheMm),
        preisCent: preisCentAus(zeichen(eintrag.price)),
        // Reihe und Band (REQ-099), nur falls die Quelle sie liefert.
        ...reiheAusOl(eintrag.series),
        // Maße (REQ-072, AK-8), nur falls eindeutig.
        ...masse,
        // Beschreibung der Ausgabe, nicht des Werks (REQ-175).
        worumGehtEs: buchtextAusHtml(beschreibung),
      }),
      ...(formatZuordnen(formatAngabe, masse.hoeheMm)?.ohneHoehe ? { formatOhneHoehe: true as const } : {}),
      ...(cover && /^https:\/\/covers\.openlibrary\.org\//.test(cover) ? { coverUrl: cover } : {}),
    };
    if (brauchbar(t)) ergebnis.push(t);
  }
  return ergebnis;
}

// ---------------------------------------------------------------------------
// Freitextsuche „Online suchen“ (REQ-116, REQ-117): Titel, Autor oder ISBN, auch kombiniert
// ---------------------------------------------------------------------------

/** Höchstzahl der Treffer insgesamt und je Quelle (REQ-117, AK-1; Cover: REQ-118, AK-5). */
export const ONLINE_SUCHE_MAX = 15;

/** Wörter des Suchtexts für die CQL-Abfrage der DNB; Anführungszeichen und Backslash werden entfernt. */
export const suchwoerter = (text: string): string[] =>
  text
    .split(/\s+/)
    .map((w) => w.replace(/["\\]/g, ''))
    .filter((w) => w !== '');

/**
 * SRU-Abfrage der DNB zum Suchtext. Ist der Suchtext eine ISBN, wird nach der ISBN gesucht (Index „num“),
 * sonst müssen alle Wörter vorkommen (Index „woe“, verknüpft mit „and“). Übertragen wird nur der Suchtext.
 */
export function dnbSucheUrl(text: string, max = ONLINE_SUCHE_MAX, sprachen: readonly string[] = []): string {
  const isbn = isbnNormalisieren(text);
  const suche = isbn ? `num=${isbn}` : suchwoerter(text).map((w) => `woe="${w}"`).join(' and ');
  // Sprachfilter (REQ-119): Index „spr“ der DNB mit Sprachcode (ger, eng); mehrere mit „or“.
  const spr = sprachen.map((c) => `spr=${c}`);
  const query = spr.length === 0 ? suche : `${suche} and ${spr.length === 1 ? spr[0] : `(${spr.join(' or ')})`}`;
  return `https://services.dnb.de/sru/dnb?version=1.1&operation=searchRetrieve&query=${encodeURIComponent(query)}&recordSchema=MARC21-xml&maximumRecords=${max}`;
}

const OL_FELDER = 'key,cover_edition_key,title,author_name,publisher,first_publish_year,number_of_pages_median,isbn,cover_i,language';

/**
 * Such-API von Open Library zum Suchtext (ISBN normalisiert). Übertragen werden nur der Suchtext und die
 * Sprachauswahl (REQ-119) als Feldsuche im Parameter q: „language:ger“ bzw. „language:(ger OR eng)“.
 */
export function openLibrarySucheUrl(text: string, max = ONLINE_SUCHE_MAX, sprachen: readonly string[] = []): string {
  const suche = isbnNormalisieren(text) ?? text.trim().replace(/\s+/g, ' ');
  const q = sprachen.length === 0 ? suche : `${suche} language:${sprachen.length === 1 ? sprachen[0] : `(${sprachen.join(' OR ')})`}`;
  return `https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=${max}&fields=${OL_FELDER}`;
}

/** Cover-Adresse von Open Library zu einer Cover-ID. */
export const openLibraryCoverIdUrl = (id: number): string => `https://covers.openlibrary.org/b/id/${id}-L.jpg`;

interface OlSuchDokument {
  title?: unknown;
  author_name?: unknown;
  publisher?: unknown;
  first_publish_year?: unknown;
  number_of_pages_median?: unknown;
  isbn?: unknown;
  cover_i?: unknown;
  /** Werk-Kennung, z. B. „/works/OL123W“. */
  key?: unknown;
  /** Ausgabe, deren Cover das Werk zeigt, z. B. „OL456M“. */
  cover_edition_key?: unknown;
  /** Sprachcodes aller Ausgaben des Werks, z. B. ["ger", "eng"]. */
  language?: unknown;
}

/** Gültige Werk-Kennung von Open Library (nur solche werden für das Nachladen der Ausgaben verwendet). */
const OL_WERK = /^\/works\/OL\d+W$/;

/** Editions-Kennung „OL123M“ aus „OL123M“ oder „/books/OL123M“; sonst undefined. */
const olAusgabeKennung = (w: unknown): string | undefined => {
  const m = typeof w === 'string' ? /^(?:\/books\/)?(OL\d+M)$/.exec(w) : null;
  return m ? m[1] : undefined;
};

const ganzeZahl = (w: unknown): number | undefined => (typeof w === 'number' && Number.isInteger(w) && w > 0 ? w : undefined);

/**
 * Liest die Antwort der Open-Library-Such-API (search.json). Ein Werk umfasst mehrere Ausgaben: Die ISBN wird nur
 * übernommen, wenn sie eindeutig ist (gesuchte ISBN enthalten oder genau eine ISBN). Unlesbare Antworten ergeben
 * keine Treffer.
 */
export function openLibrarySucheLesen(json: string, gesuchteIsbn?: string | null): Treffer[] {
  let daten: unknown;
  try {
    daten = JSON.parse(json);
  } catch {
    return [];
  }
  const docs = (daten as { docs?: unknown } | null)?.docs;
  if (!Array.isArray(docs)) return [];
  const ergebnis: Treffer[] = [];
  for (const d of docs as OlSuchDokument[]) {
    if (!d || typeof d !== 'object') continue;
    const autoren = namen(d.author_name);
    const isbns = [
      ...new Set(
        (Array.isArray(d.isbn) ? d.isbn : [])
          .filter((x): x is string => typeof x === 'string')
          .map(isbnNormalisieren)
          .filter((x): x is string => x !== null),
      ),
    ];
    const isbn = gesuchteIsbn && isbns.includes(gesuchteIsbn) ? gesuchteIsbn : isbns.length === 1 ? isbns[0] : undefined;
    const coverId = ganzeZahl(d.cover_i);
    const sprachen = sprachcodes(Array.isArray(d.language) ? d.language : []);
    const t: Treffer = {
      quelle: 'openlibrary',
      angaben: ohneLeere({
        titel: textBereinigen(zeichen(d.title)),
        ...autorAufteilen(autoren[0]),
        verlag: namen(d.publisher)[0],
        erscheinungsjahr: ganzeZahl(d.first_publish_year),
        seitenanzahl: ganzeZahl(d.number_of_pages_median),
        isbn,
      }),
      ...(coverId !== undefined ? { coverUrl: openLibraryCoverIdUrl(coverId) } : {}),
      ...(sprachen.length ? { sprachen } : {}),
      ...(olAusgabeKennung(d.cover_edition_key) ? { ausgabe: olAusgabeKennung(d.cover_edition_key) } : {}),
      ...(typeof d.key === 'string' && OL_WERK.test(d.key) ? { werk: d.key } : {}),
    };
    if (brauchbar(t)) ergebnis.push(t);
  }
  return ergebnis;
}

/**
 * Ordnet die Treffer mehrerer Quellen abwechselnd an (DNB, Open Library, Google Books, DNB, …), je in der Reihenfolge
 * der Quelle; liefert eine Quelle weniger, füllen die übrigen in der Wechselreihenfolge auf. Höchstens `max` Treffer
 * (REQ-117, REQ-130 AK-1). Keine Zusammenführung.
 */
export function quellenMischen(listen: readonly (readonly Treffer[])[], max = ONLINE_SUCHE_MAX): Treffer[] {
  const ergebnis: Treffer[] = [];
  const zeiger = listen.map(() => 0);
  while (ergebnis.length < max && listen.some((l, i) => zeiger[i] < l.length)) {
    for (let i = 0; i < listen.length && ergebnis.length < max; i++) {
      if (zeiger[i] < listen[i].length) ergebnis.push(listen[i][zeiger[i]++]);
    }
  }
  return ergebnis;
}

/** Zwei bzw. drei Quellen abwechselnd (DNB, Open Library[, Google Books]); siehe {@link quellenMischen}. */
export function trefferMischen(dnb: readonly Treffer[], ol: readonly Treffer[], max = ONLINE_SUCHE_MAX, google: readonly Treffer[] = []): Treffer[] {
  return quellenMischen([dnb, ol, google], max);
}

/**
 * Sprachfilter (REQ-119, AK-2 bis AK-4, AK-8): nur Treffer, deren Sprachangabe mindestens eine der gewählten
 * Sprachen enthält. Treffer ohne Sprachangabe entfallen.
 */
export function nachSpracheFiltern(treffer: readonly Treffer[], sprachen: readonly string[]): Treffer[] {
  return treffer.filter((t) => t.sprachen?.some((s) => sprachen.includes(s)) ?? false);
}

// ---------------------------------------------------------------------------
// „Cover online suchen“ (REQ-118): alle Ausgaben eines Werks, Reihenfolge, Duplikate
// ---------------------------------------------------------------------------

/** Kurzname der Quelle in der Beschriftung „<Format> · <Quelle>“ (REQ-118 AK-7/AK-23). */
export const COVER_QUELLEN_NAME: Record<QuelleId, string> = { dnb: 'DNB', openlibrary: 'Open Library', google: 'Google Books' };

/** So viele Ausgaben eines Werks fragt das System bei Open Library höchstens an. */
export const OL_AUSGABEN_MAX = 100;

/**
 * Ausgaben eines Werks ab `offset` (REQ-118 AK-19), seitenweise zu `max`. Übertragen wird nur die von Open Library
 * gelieferte Werk-Kennung.
 */
export function openLibraryAusgabenUrl(werk: string, offset = 0, max = OL_AUSGABEN_MAX): string | undefined {
  if (!OL_WERK.test(werk)) return undefined;
  return `https://openlibrary.org${werk}/editions.json?limit=${max}${offset > 0 ? `&offset=${offset}` : ''}`;
}

/** Anzahl der Einträge einer editions.json-Antwort und gemeldete Gesamtzahl („size“), für das Nachblättern. */
export function openLibraryAusgabenUmfang(json: string): { eintraege: number; gesamt?: number } {
  try {
    const d = JSON.parse(json) as { entries?: unknown; size?: unknown };
    return { eintraege: Array.isArray(d.entries) ? d.entries.length : 0, ...(typeof d.size === 'number' ? { gesamt: d.size } : {}) };
  } catch {
    return { eintraege: 0 };
  }
}

interface OlAusgabe {
  key?: unknown;
  title?: unknown;
  covers?: unknown;
  languages?: unknown;
  physical_format?: unknown;
  physical_dimensions?: unknown;
}

/**
 * Liest die Ausgaben eines Werks (editions.json): je Ausgabe mit Cover ein Treffer mit Editions-Kennung, Sprache
 * und Format für die Beschriftung (REQ-118 AK-19/AK-21/AK-23). Ausgaben ohne Cover entfallen. Unlesbar → keine.
 */
export function openLibraryAusgabenLesen(json: string, werk?: string): Treffer[] {
  let daten: unknown;
  try {
    daten = JSON.parse(json);
  } catch {
    return [];
  }
  const eintraege = (daten as { entries?: unknown } | null)?.entries;
  if (!Array.isArray(eintraege)) return [];
  const ergebnis: Treffer[] = [];
  for (const e of eintraege as OlAusgabe[]) {
    if (!e || typeof e !== 'object') continue;
    const coverId = Array.isArray(e.covers) ? e.covers.find((c): c is number => typeof c === 'number' && Number.isInteger(c) && c > 0) : undefined;
    if (coverId === undefined) continue;
    const sprachen = sprachcodes(Array.isArray(e.languages) ? e.languages.map((l) => (l as { key?: unknown })?.key) : []);
    const ausgabe = olAusgabeKennung(e.key);
    const hoeheMm = openLibraryMasseAus(zeichen(e.physical_dimensions)).hoeheMm;
    const coverFormat = coverFormatAus(zeichen(e.physical_format), hoeheMm);
    const titel = textBereinigen(zeichen(e.title));
    ergebnis.push({
      quelle: 'openlibrary',
      angaben: titel ? { titel } : {},
      coverUrl: openLibraryCoverIdUrl(coverId),
      ...(sprachen.length ? { sprachen } : {}),
      ...(ausgabe ? { ausgabe } : {}),
      ...(coverFormat ? { coverFormat } : {}),
      ...(werk ? { werk } : {}),
    });
  }
  return ergebnis;
}

/** Schlüssel, unter denen ein Treffer als Duplikat gilt: Bild-URL und Ausgabe der Quelle (REQ-118 AK-21). */
export function duplikatSchluessel(t: Treffer): string[] {
  const s: string[] = [];
  if (t.coverUrl) s.push(`url:${t.coverUrl}`);
  if (t.ausgabe) s.push(`ausgabe:${t.quelle}:${t.ausgabe}`);
  return s;
}

/**
 * Entfernt Duplikate (REQ-118 AK-21): gleiche Bild-URL oder gleiche Ausgabe derselben Quelle; es bleibt der zuerst
 * eingeordnete. `bekannt` enthält Schlüssel bereits angezeigter Treffer und wird ergänzt.
 */
export function duplikateEntfernen(treffer: readonly Treffer[], bekannt: Set<string> = new Set()): Treffer[] {
  const ergebnis: Treffer[] = [];
  for (const t of treffer) {
    const k = duplikatSchluessel(t);
    if (k.some((x) => bekannt.has(x))) continue;
    k.forEach((x) => bekannt.add(x));
    ergebnis.push(t);
  }
  return ergebnis;
}

/** Sprachklasse eines Treffers (REQ-119 AK-8): passende Sprache, ohne Sprachangabe, andere Sprache. */
export function sprachklasse(t: Treffer, sprachen: readonly string[] | undefined): 'passt' | 'ohne' | 'andere' {
  if (!sprachen) return 'passt';
  if (!t.sprachen?.length) return 'ohne';
  return t.sprachen.some((s) => sprachen.includes(s)) ? 'passt' : 'andere';
}

/**
 * Grundreihenfolge der Cover ohne Bildgrößen (REQ-118, REQ-119 AK-8): zuerst die Treffer mit passender Sprache
 * abwechselnd DNB, Open Library, Google Books, dann die ohne Sprachangabe nach derselben Regel; andere Sprachen
 * entfallen. Ohne Höchstzahl. Die Qualitätsordnung (REQ-130) setzt darauf auf, siehe {@link nachQualitaet}.
 */
export function coverReihenfolge(dnb: readonly Treffer[], ol: readonly Treffer[], sprachen?: readonly string[], google: readonly Treffer[] = []): Treffer[] {
  const klasse = (liste: readonly Treffer[], k: 'passt' | 'ohne') => liste.filter((t) => sprachklasse(t, sprachen) === k);
  return [
    ...trefferMischen(klasse(dnb, 'passt'), klasse(ol, 'passt'), Infinity, klasse(google, 'passt')),
    ...trefferMischen(klasse(dnb, 'ohne'), klasse(ol, 'ohne'), Infinity, klasse(google, 'ohne')),
  ];
}

/** Cover mit Bildfläche (Breite × Höhe in Pixeln, 0 = unbekannt) für die Qualitätsordnung (REQ-130). */
export interface CoverMitFlaeche {
  treffer: Treffer;
  flaeche: number;
}

/**
 * Qualitätsordnung (REQ-130, REQ-118): Treffer mit passender Sprache vor solchen ohne Sprachangabe, innerhalb der
 * Klasse größere Bildfläche zuerst, quellenübergreifend; bei gleicher Fläche bleibt die Reihenfolge der Eingabe
 * (= Grundreihenfolge, {@link coverReihenfolge}). Stabil, verändert die Eingabe nicht.
 */
export function nachQualitaet<T extends CoverMitFlaeche>(liste: readonly T[], sprachen?: readonly string[]): T[] {
  const rang = (x: T) => (sprachklasse(x.treffer, sprachen) === 'ohne' ? 1 : 0);
  return liste
    .map((x, i) => ({ x, i }))
    .sort((a, b) => rang(a.x) - rang(b.x) || b.x.flaeche - a.x.flaeche || a.i - b.i)
    .map(({ x }) => x);
}
