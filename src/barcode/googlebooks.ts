// Google Books als dritte Quelle (REQ-130) für Barcode-Scan (REQ-062), „Online suchen“ (REQ-116/117) und
// „Cover online suchen“ (REQ-118). Öffentliche Volumes-Schnittstelle ohne API-Schlüssel. Ohne Netz, damit einzeln
// testbar; der Netzzugriff läuft über ./http (in ./suche).
import type { Vorbelegung } from '@/buchanlegen/eingabe';
import { cmZuMm, type Masse } from '@/domain/ausgabe';
import { autorAufteilen } from '@/domain/autor';
import { buchtextAusHtml } from '@/domain/buchtext';
import { coverFormatAus, formatAus, formatZuordnen } from './formatzuordnung';
import { isbnNormalisieren } from './isbn';
import { sprachcodes, textBereinigen, type Treffer } from './treffer';

const BASIS = 'https://www.googleapis.com/books/v1/volumes';

/** Höchstzahl je Anfrage laut Google Books (maxResults ≤ 40). */
export const GOOGLE_MAX = 40;

/** Sprachcodes der App (MARC) → Sprachcode für „langRestrict“ (ISO 639-1). */
const LANG_RESTRICT: Record<string, string> = { ger: 'de', eng: 'en' };

/** ISO 639-1 (Google „language“) → MARC/ISO 639-2/B. Unbekannte Sprachen → „mis“ (gilt als andere Sprache). */
const ISO1_ZU_MARC: Record<string, string> = {
  de: 'ger', en: 'eng', fr: 'fre', es: 'spa', it: 'ita', nl: 'dut', pt: 'por', pl: 'pol', ru: 'rus', sv: 'swe',
  da: 'dan', no: 'nor', nb: 'nob', fi: 'fin', cs: 'cze', tr: 'tur', ja: 'jpn', zh: 'chi', ko: 'kor', hu: 'hun', el: 'gre',
};

/** Sprachangabe von Google Books („de“, „en-GB“) als MARC-Code; ohne Angabe bzw. „und“ undefined. */
export function googleSprache(w: unknown): string | undefined {
  if (typeof w !== 'string') return undefined;
  const k = w.trim().toLowerCase().split(/[-_]/)[0] ?? '';
  if (k === '' || k === 'und' || k === 'zxx' || k === 'mul') return undefined;
  if (/^[a-z]{3}$/.test(k)) return k;
  if (!/^[a-z]{2}$/.test(k)) return undefined;
  return ISO1_ZU_MARC[k] ?? 'mis';
}

/** „langRestrict“ nur bei genau einer gewählten Sprache (die Schnittstelle kennt nur eine); sonst wird lokal gefiltert. */
const sprachParameter = (sprachen: readonly string[]): string => {
  const codes = [...new Set(sprachen.map((s) => LANG_RESTRICT[s]).filter((s): s is string => !!s))];
  return codes.length === 1 && sprachen.length === 1 ? `&langRestrict=${codes[0]}` : '';
};

/** Barcode-Scan (REQ-062, REQ-130 AK-2): übertragen wird nur die ISBN, kein API-Schlüssel. */
export const googleBooksIsbnUrl = (isbn: string): string => `${BASIS}?q=${encodeURIComponent(`isbn:${isbn}`)}`;

/**
 * „Online suchen“/„Cover online suchen“ (REQ-130): Suchtext (ISBN als „isbn:<ISBN>“), Höchstzahl und Sprachauswahl
 * (REQ-119, AK-3 von REQ-130). Kein API-Schlüssel.
 */
export function googleBooksSucheUrl(text: string, max = 15, sprachen: readonly string[] = []): string {
  const isbn = isbnNormalisieren(text);
  const q = isbn ? `isbn:${isbn}` : text.trim().replace(/\s+/g, ' ');
  return `${BASIS}?q=${encodeURIComponent(q)}&maxResults=${Math.min(Math.max(1, max), GOOGLE_MAX)}&printType=books${sprachParameter(sprachen)}`;
}

const VOLUME_ID = /^[A-Za-z0-9_-]{4,40}$/;

/** Einzelnes Volume (für das größte angebotene Cover, REQ-130); übertragen wird nur die gelieferte Kennung. */
export const googleBooksVolumeUrl = (id: string): string | undefined => (VOLUME_ID.test(id) ? `${BASIS}/${id}` : undefined);

/** Bildgrößen von Google Books, größte zuerst. */
const BILD_SCHLUESSEL = ['extraLarge', 'large', 'medium', 'small', 'thumbnail', 'smallThumbnail'] as const;

/** Bildadresse vereinheitlicht: https, ohne Eselsohr-Effekt („edge=curl“); nur Google-Bildserver. */
export function googleBildUrl(w: unknown): string | undefined {
  if (typeof w !== 'string') return undefined;
  const u = w.trim().replace(/^http:\/\//, 'https://').replace(/([?&])edge=curl(&|$)/, (_, a: string, b: string) => (b ? a : ''));
  return /^https:\/\/(books\.google\.[a-z.]+|books\.googleusercontent\.com|[a-z0-9-]+\.googleusercontent\.com)\//.test(u) ? u : undefined;
}

/** Größtes angebotenes Bild aus „imageLinks“ (REQ-130, Auslegung). */
export function groesstesBild(links: unknown): string | undefined {
  if (!links || typeof links !== 'object') return undefined;
  for (const k of BILD_SCHLUESSEL) {
    const u = googleBildUrl((links as Record<string, unknown>)[k]);
    if (u) return u;
  }
  return undefined;
}

interface GoogleVolumeInfo {
  title?: unknown;
  subtitle?: unknown;
  authors?: unknown;
  publisher?: unknown;
  publishedDate?: unknown;
  pageCount?: unknown;
  industryIdentifiers?: unknown;
  imageLinks?: unknown;
  language?: unknown;
  /** In der Trefferliste ohne Auszeichnung, im Einzelabruf als HTML (REQ-175). */
  description?: unknown;
  dimensions?: { height?: unknown; width?: unknown; thickness?: unknown };
}
interface GoogleVolume {
  id?: unknown;
  volumeInfo?: GoogleVolumeInfo;
  saleInfo?: { listPrice?: { amount?: unknown; currencyCode?: unknown } };
}

const zeichen = (w: unknown): string | undefined => (typeof w === 'string' ? w : undefined);

/** „21.00 cm“ → Millimeter. */
const cmAngabe = (w: unknown): number | undefined => {
  const m = zeichen(w)?.trim().match(/^(\d+(?:[.,]\d+)?)\s*cm$/i);
  return m ? cmZuMm(Number(m[1].replace(',', '.'))) : undefined;
};

/** Maße aus „dimensions“ (nur bei einzelnen Volumes geliefert), nur eindeutige Werte (REQ-072). */
export function googleMasseAus(d: GoogleVolumeInfo['dimensions']): Masse {
  if (!d || typeof d !== 'object') return {};
  const hoeheMm = cmAngabe(d.height);
  const breiteMm = cmAngabe(d.width);
  const dickeMm = cmAngabe(d.thickness);
  return { ...(breiteMm ? { breiteMm } : {}), ...(hoeheMm ? { hoeheMm } : {}), ...(dickeMm ? { dickeMm } : {}) };
}

/**
 * Formatangabe von Google Books (REQ-130, Auslegung): Die Schnittstelle hat kein Feld für den Einband; zugeordnet
 * wird nur eine Angabe im Untertitel oder in Klammern am Titel, z. B. „Hardcover“ bzw. „Onyx Storm (Paperback)“.
 */
export function googleFormatText(info: GoogleVolumeInfo): string | undefined {
  const teile = [zeichen(info.subtitle), ...[...(zeichen(info.title) ?? '').matchAll(/\(([^)]*)\)/g)].map((m) => m[1])];
  const t = teile.filter((x): x is string => !!x?.trim()).join(' ');
  return t === '' ? undefined : t;
}

const jahrAus = (w: unknown): number | undefined => {
  const m = zeichen(w)?.match(/^(1[5-9]\d\d|20\d\d)/);
  return m ? Number(m[1]) : undefined;
};

const ganzeZahl = (w: unknown): number | undefined => (typeof w === 'number' && Number.isInteger(w) && w > 0 ? w : undefined);

/** Erste ISBN des Volumes, bevorzugt die gesuchte; ohne eigene ISBN undefined. */
function isbnAus(ids: unknown, gesuchteIsbn: string | null | undefined): string | undefined {
  if (!Array.isArray(ids)) return undefined;
  const liste = (typ: string) =>
    ids
      .filter((x) => (x as { type?: unknown })?.type === typ)
      .map((x) => isbnNormalisieren(zeichen((x as { identifier?: unknown }).identifier) ?? ''))
      .filter((x): x is string => x !== null);
  const alle = [...liste('ISBN_13'), ...liste('ISBN_10')];
  if (gesuchteIsbn && alle.includes(gesuchteIsbn)) return gesuchteIsbn;
  return alle[0];
}

const ohneLeere = (v: Vorbelegung): Vorbelegung =>
  Object.fromEntries(Object.entries(v).filter(([, w]) => w !== undefined && w !== '')) as Vorbelegung;

/** Ein Volume als Treffer; ohne Titel undefined. */
export function googleVolumeLesen(v: GoogleVolume, gesuchteIsbn?: string | null): Treffer | undefined {
  if (!v || typeof v !== 'object' || !v.volumeInfo || typeof v.volumeInfo !== 'object') return undefined;
  const info = v.volumeInfo;
  const titel = textBereinigen(zeichen(info.title));
  if (!titel) return undefined;
  const autoren = (Array.isArray(info.authors) ? info.authors : []).map((a) => textBereinigen(zeichen(a))).filter((a): a is string => !!a);
  const masse = googleMasseAus(info.dimensions);
  const formatText = googleFormatText(info);
  const preis = v.saleInfo?.listPrice;
  const preisCent =
    preis && preis.currencyCode === 'EUR' && typeof preis.amount === 'number' && preis.amount > 0 ? Math.round(preis.amount * 100) : undefined;
  const sprache = googleSprache(info.language);
  const sprachen = sprache ? sprachcodes([sprache]) : [];
  const coverUrl = groesstesBild(info.imageLinks);
  const coverFormat = coverFormatAus(formatText, masse.hoeheMm);
  const id = zeichen(v.id);
  const eigeneIsbn = isbnAus(info.industryIdentifiers, gesuchteIsbn);
  return {
    quelle: 'google',
    angaben: ohneLeere({
      titel,
      // Nur der erste Autor, aufgeteilt nach den Regeln der Migration (REQ-156).
      ...autorAufteilen(autoren[0]),
      verlag: textBereinigen(zeichen(info.publisher)),
      erscheinungsjahr: jahrAus(info.publishedDate),
      seitenanzahl: ganzeZahl(info.pageCount),
      isbn: eigeneIsbn ?? gesuchteIsbn ?? undefined,
      // Format nur bei zuordenbarer Angabe (REQ-130, Auslegung), sonst leer.
      ...formatAus(formatText, masse.hoeheMm),
      preisCent,
      ...masse,
      worumGehtEs: buchtextAusHtml(zeichen(info.description)),
    }),
    ...(coverUrl ? { coverUrl } : {}),
    ...(sprachen.length ? { sprachen } : {}),
    ...(id && VOLUME_ID.test(id) ? { ausgabe: id } : {}),
    ...(coverFormat ? { coverFormat } : {}),
    ...(formatZuordnen(formatText, masse.hoeheMm)?.ohneHoehe ? { formatOhneHoehe: true as const } : {}),
    ...(!eigeneIsbn && gesuchteIsbn ? { isbnAngenommen: true as const } : {}),
  };
}

/**
 * Antwort des Einzelabrufs ({@link googleBooksVolumeUrl}) zu einem Treffer der Liste (REQ-175): Maße und formatierte
 * Beschreibung liefert Google nur hier. Titel, ISBN und Kennung gelten wie in der Liste. Unlesbar → undefined.
 */
export function googleEinzelabrufLesen(json: string, liste: Treffer): Treffer | undefined {
  let v: GoogleVolume | null;
  try {
    v = JSON.parse(json) as GoogleVolume | null;
  } catch {
    return undefined;
  }
  if (!v || typeof v !== 'object' || !v.volumeInfo || typeof v.volumeInfo !== 'object') return undefined;
  const t = googleVolumeLesen({ ...v, id: liste.ausgabe, volumeInfo: { ...v.volumeInfo, title: zeichen(v.volumeInfo.title) || liste.angaben.titel } });
  if (!t) return undefined;
  const { isbn: _isbn, ...angaben } = t.angaben;
  void _isbn;
  return { ...t, angaben: { ...angaben, ...(liste.angaben.isbn ? { isbn: liste.angaben.isbn } : {}) }, ...(liste.isbnAngenommen ? { isbnAngenommen: true as const } : {}) };
}

/** Liest eine Volumes-Antwort (Liste „items“). Unlesbar oder ohne Treffer → leere Liste. */
export function googleBooksTrefferLesen(json: string, gesuchteIsbn?: string | null): Treffer[] {
  let daten: unknown;
  try {
    daten = JSON.parse(json);
  } catch {
    return [];
  }
  const items = (daten as { items?: unknown } | null)?.items;
  if (!Array.isArray(items)) return [];
  return items.map((v) => googleVolumeLesen(v as GoogleVolume, gesuchteIsbn)).filter((t): t is Treffer => !!t);
}

/** Größtes Bild aus der Antwort eines einzelnen Volumes ({@link googleBooksVolumeUrl}); unlesbar → undefined. */
export function googleVolumeBild(json: string): string | undefined {
  try {
    return groesstesBild((JSON.parse(json) as GoogleVolume | null)?.volumeInfo?.imageLinks);
  } catch {
    return undefined;
  }
}
