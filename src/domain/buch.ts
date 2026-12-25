/**
 * Fachliches Kernmodell „Buch“ (REQ-008). Keine Abhängigkeit zu UI oder Speicher.
 * Begriffe siehe docs/glossary.md.
 */
import {
  istExemplarId,
  istFormatId,
  istMassMm,
  istSonderausgabeId,
  istUnterformatId,
  ALT_UNTERFORMAT_WEISS_NICHT,
  namenListeAusDaten,
  type ExemplarId,
  type FormatId,
  type SonderausgabeId,
  type UnterformatId,
} from './ausgabe';
import { autorAufteilen, autorBereinigt } from './autor';
import { bewertungenAusDaten, kriterienAuswahlAusDaten, type Bewertungen, type KriterienAuswahl } from './bewertung';
import { istBuchfarbe } from './buchfarbe';

/**
 * Zentrale, geordnete Definition der Lesestatus (REQ-008).
 * Einzige Stelle, an der Lesestatus und ihre Bezeichnungen festgelegt werden.
 * Bezeichnungen in der Schreibweise des CEO.
 */
export const LESESTATUS = [
  { id: 'ungelesen', bezeichnung: 'ungelesen' },
  { id: 'am_lesen', bezeichnung: 'am lesen' },
  { id: 'gelesen', bezeichnung: 'gelesen' },
  { id: 'abgebrochen', bezeichnung: 'abgebrochen' },
  { id: 'wunschliste', bezeichnung: 'Wunschliste' },
] as const;

export type LesestatusId = (typeof LESESTATUS)[number]['id'];

/** Lesestatus eines neu angelegten Buches (REQ-031, AK-6; REQ-021). */
export const STANDARD_LESESTATUS: LesestatusId = 'ungelesen';

/** Prüft, ob ein Wert eine gültige Lesestatus-ID ist. */
export function istLesestatusId(wert: unknown): wert is LesestatusId {
  return LESESTATUS.some((s) => s.id === wert);
}

/**
 * Ein Buch. Weitere Angaben (z. B. Saga, Bewertung) werden als
 * zusätzliche, optionale Felder ergänzt.
 */
export interface Buch {
  /** UUID – nie fortlaufende Nummern, damit späterer Sync/Merge kollisionsfrei bleibt. */
  id: string;
  titel: string;
  /** Optionales Buchcover (Bild-URL bzw. Data-URL). */
  cover?: string;
  status: LesestatusId;
  /**
   * Optional genau ein Autor (REQ-008) aus Vor- und Nachname (REQ-156); jeder Teil optional, nie leer gespeichert.
   * Ein Buch hat einen Autor, wenn mindestens ein Teil vorhanden ist. Anzeige über `autorText` (src/domain/autor.ts).
   */
  vorname?: string;
  nachname?: string;
  /** Optionales Erscheinungsjahr, vierstellig (REQ-033). */
  erscheinungsjahr?: number;
  /** Optionales Erscheinungsdatum im Format TT.MM.JJJJ (REQ-033). */
  erscheinungsdatum?: string;
  /** Optionale Seitenanzahl (REQ-025, REQ-031). */
  seitenanzahl?: number;
  /** Aktuelle Seite im Fortschrittsmodus „Seite“ (REQ-024). */
  aktuelleSeite?: number;
  /** Fortschritt in ganzen Prozent im Fortschrittsmodus „%“ (REQ-024). */
  fortschrittProzent?: number;
  /** Zuletzt gesicherter Fortschrittsmodus; ohne Angabe gilt „seite“ (REQ-024). */
  fortschrittsmodus?: Fortschrittsmodus;
  /** Lesesitzungen: je Erhöhung des Fortschritts eine, Zeitpunkt als ISO-Zeichenkette (REQ-024, REQ-026, REQ-027). */
  sitzungen?: Sitzung[];
  /**
   * Eintragungsdatum: Zeitpunkt des Anlegens als ISO-Zeichenkette (REQ-041), änderbar (REQ-064) und leerbar (REQ-093).
   * Bücher ohne Datum stehen im Abschnitt „Alle Bücher“ oben, A–Z (REQ-093, AK-11/AK-12).
   */
  eingetragenAm?: string;
  /** Bewertungen je Kriterium, ganzzahlig 1–5; fehlender Eintrag = keine Bewertung (REQ-045). */
  bewertungen?: Bewertungen;
  /** Eigene Rezension, ungekürzt und ohne Längenbegrenzung (REQ-047, REQ-049). */
  rezension?: string;
  /** Text der Buchrückseite (REQ-176), mit Absätzen und ohne Längengrenze; fehlend = kein Text. */
  worumGehtEs?: string;
  /** Text aus dem Buchinneren (REQ-176), nur von Hand eingetragen; fehlend = kein Text. */
  klappentext?: string;
  /** Festgelegte Genres, Tropes, markierte Inhaltswarnungen (REQ-052, REQ-053); fehlend = keine. */
  genres?: string[];
  tropes?: string[];
  inhaltswarnungen?: string[];
  /** „Nichts, wovor zu warnen ist“ (REQ-174); nie zusammen mit `inhaltswarnungen`, fehlend = keine Angabe. */
  keineWarnungen?: true;
  /** Ausgabe (REQ-058): Format, Unterformat (nur Print), Sonderausgabe (nur Print), Exemplar; fehlend = nicht gewählt. */
  format?: FormatId;
  unterformat?: UnterformatId;
  sonderausgabe?: SonderausgabeId;
  exemplar?: ExemplarId;
  /** Bezahlter Preis in Euro-Cent, ganzzahlig ≥ 0 (REQ-059); fehlend = kein Preis gespeichert. */
  preisCent?: number;
  /** Verlag, nicht leer (REQ-063); fehlend = kein Verlag. */
  verlag?: string;
  /** ISBN-10 oder ISBN-13 ohne Trennzeichen, Prüfziffer gültig (REQ-063); fehlend = keine ISBN. */
  isbn?: string;
  /**
   * Maße in Millimetern, ganzzahlig > 0 (= Zentimeter mit einer Nachkommastelle, REQ-072); jeder Wert einzeln
   * optional, fehlend = kein Wert.
   */
  breiteMm?: number;
  hoeheMm?: number;
  dickeMm?: number;
  /**
   * „Beendet am“ (REQ-085): lokaler Kalendertag als „JJJJ-MM-TT“ (ohne Uhrzeit, damit der Tag in jeder
   * Zeitzone gleich bleibt); fehlend = kein Datum.
   */
  beendetAm?: string;
  /**
   * Bandnummer des Buches (REQ-112), ganze Zahl ≥ 1; fehlend = keine. Eine je Buch, in allen Sagas dieselbe.
   * Zeile „Band“ der Karte „Ausgabe“, Saga-Zeilen (REQ-099), Feld „Band“ (REQ-096, REQ-097) und Sortierung „nach
   * Bänden“ (REQ-098) lesen und schreiben nur diesen Wert. Kann aus dem Barcode-Scan stammen (REQ-099).
   */
  bandnummer?: number;
  /**
   * Buchfarbe (REQ-163) als „#RRGGBB“ für alle Flächen ohne Foto; fehlend = „Standard“ (Farbe des Farbdesigns an der
   * jeweiligen Stelle, folgt Designwechseln).
   */
  buchfarbe?: string;
  /**
   * Kriterienauswahl im Bereich „Bewertung“ (REQ-164): Reihenfolge und ausgeblendete Kriterien; fehlend = alle 14 in
   * der Standardreihenfolge (REQ-044).
   */
  kriterienAuswahl?: KriterienAuswahl;
  /**
   * Zeitpunkt (ISO), zu dem das Buch auf die Wunschliste kam (REQ-179); nur bei Lesestatus *Wunschliste*, fehlend =
   * unbekannt (Bestand vor 0.18.5). Gesetzt ausschließlich über `wunschZeitpunktSetzen`.
   */
  wunschlisteSeit?: string;
}

export type Fortschrittsmodus = 'seite' | 'prozent';

export interface Sitzung {
  /** Zeitpunkt des Sicherns (ISO 8601). */
  zeitpunkt: string;
  /**
   * Gesicherter Fortschritt als Seitenzahl (REQ-084); im Modus „%“ Prozent × Seitenanzahl / 100, kaufmännisch
   * gerundet. Fehlt bei Sitzungen, die vor REQ-084 entstanden sind.
   */
  seite?: number;
}

/** Kalendertag „JJJJ-MM-TT“ (REQ-085, „Beendet am“). */
export function istKalendertag(wert: unknown): wert is string {
  if (typeof wert !== 'string') return false;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(wert);
  if (!m) return false;
  const [j, mo, t] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const d = new Date(Date.UTC(j, mo - 1, t));
  return d.getUTCFullYear() === j && d.getUTCMonth() === mo - 1 && d.getUTCDate() === t;
}

/** Lokaler Kalendertag eines Zeitpunkts als „JJJJ-MM-TT“. */
export function kalendertag(zeitpunkt: Date): string {
  const zwei = (n: number) => String(n).padStart(2, '0');
  return `${zeitpunkt.getFullYear()}-${zwei(zeitpunkt.getMonth() + 1)}-${zwei(zeitpunkt.getDate())}`;
}

/**
 * Lesestatus setzen (REQ-022). Lesestand, Sitzungen und „Beendet am“ bleiben unverändert (REQ-167); nach dem Datum
 * fragt die Oberfläche beim Wechsel auf *gelesen*. Gleicher Status ändert nichts. Der Zeitpunkt auf der Wunschliste
 * folgt dem Status (REQ-179).
 */
export function statusSetzen(buch: Buch, status: LesestatusId, jetzt: Date = new Date()): Buch {
  return buch.status === status ? buch : wunschZeitpunktSetzen(buch, { ...buch, status }, jetzt);
}

/**
 * Setzt den Zeitpunkt auf der Wunschliste (REQ-179): Kommt das Buch neu dorthin (Anlegen, `vorher` undefined, oder
 * Statuswechsel), gilt `jetzt`; bleibt es dort, der bisherige (auch „unbekannt“); sonst entfällt er. Einzige Stelle
 * dafür: jeder Weg, der einen Lesestatus setzt, läuft hierüber (`statusSetzen`, `buchAusEingaben`).
 */
export function wunschZeitpunktSetzen(vorher: Buch | undefined, neu: Buch, jetzt: Date): Buch {
  const seit = neu.status !== 'wunschliste' ? undefined : vorher?.status === 'wunschliste' ? vorher.wunschlisteSeit : jetzt.toISOString();
  if (neu.wunschlisteSeit === seit) return neu;
  const { wunschlisteSeit: _alt, ...rest } = neu;
  void _alt;
  return seit === undefined ? rest : { ...rest, wunschlisteSeit: seit };
}

/**
 * Prüft die Eingabe „Wann hast du es ungefähr beendet?“ (REQ-167): TT.MM.JJJJ, MM.JJJJ (= 01. des Monats), JJJJ
 * (= 01.01. des Jahres) oder leer (kein Datum). Ungültig, wenn das ergänzte Datum nicht existiert oder nach heute
 * (lokale Zeit) liegt. Liefert „JJJJ-MM-TT“.
 */
export function ungefaehresDatum(text: string, jetzt: Date): { ok: true; datum?: string } | { ok: false } {
  const eingabe = text.trim();
  if (eingabe === '') return { ok: true };
  const m = /^(?:(?:(\d{2})\.)?(\d{2})\.)?(\d{4})$/.exec(eingabe);
  if (!m) return { ok: false };
  const datum = `${m[3]}-${m[2] ?? '01'}-${m[1] ?? '01'}`;
  return istKalendertag(datum) && datum <= kalendertag(jetzt) ? { ok: true, datum } : { ok: false };
}

export const istFortschrittsmodus = (wert: unknown): wert is Fortschrittsmodus => wert === 'seite' || wert === 'prozent';

/** Die optionalen Angaben eines Buches (ohne Cover). */
export const OPTIONALE_BUCHFELDER = [
  'vorname',
  'nachname',
  'erscheinungsjahr',
  'erscheinungsdatum',
  'seitenanzahl',
  'aktuelleSeite',
  'fortschrittProzent',
  'fortschrittsmodus',
  'sitzungen',
  'eingetragenAm',
  'bewertungen',
  'rezension',
  'worumGehtEs',
  'klappentext',
  'genres',
  'tropes',
  'inhaltswarnungen',
  'keineWarnungen',
  'format',
  'unterformat',
  'sonderausgabe',
  'exemplar',
  'preisCent',
  'verlag',
  'isbn',
  'breiteMm',
  'hoeheMm',
  'dickeMm',
  'beendetAm',
  'bandnummer',
  'buchfarbe',
  'kriterienAuswahl',
  'wunschlisteSeit',
] as const;

export interface NeuesBuch {
  titel: string;
  status: LesestatusId;
  cover?: string;
  /** Autor (REQ-156): Vor- und Nachname, jeweils optional; leere Teile werden nicht gespeichert. */
  vorname?: string;
  nachname?: string;
  erscheinungsjahr?: number;
  erscheinungsdatum?: string;
  seitenanzahl?: number;
  /** Eintragungsdatum (ISO), REQ-041. */
  eingetragenAm?: string;
  /** Bandnummer (REQ-112), z. B. aus dem Barcode-Scan (REQ-099) oder dem Manuellen Eintrag. */
  bandnummer?: number;
}

/** Bandnummer: Zahl ≥ 1 mit höchstens einer Nachkommastelle, z. B. 3 oder 3,5 (REQ-112, REQ-150). */
export const istBandnummer = (w: unknown): w is number =>
  typeof w === 'number' && Number.isFinite(w) && w >= 1 && Math.abs(Math.round(w * 10) - w * 10) < 1e-6;

/** Bandnummer auf genau eine Nachkommastelle gebracht (entfernt Rundungsreste wie 3.5000000001). */
export const bandNormal = (w: number): number => Math.round(w * 10) / 10;

/** Bandnummer in Zehnteln (3,5 → 35) für die exakte Speicherung (REQ-150, SQLite-Migration 16). */
export const bandInZehnteln = (w: number): number => Math.round(w * 10);

/** Anzeige mit Komma, ganze Zahlen ohne „,0“: 3,5 → „3,5“, 4 → „4“ (REQ-150). */
export const bandText = (w: number): string => String(bandNormal(w)).replace('.', ',');

/** Buch mit neuer Bandnummer (REQ-112); undefined bzw. ungültig entfernt sie. */
export function bandnummerSetzen(buch: Buch, band: number | undefined): Buch {
  const { bandnummer: _alt, ...rest } = buch;
  void _alt;
  return istBandnummer(band) ? { ...rest, bandnummer: bandNormal(band) } : rest;
}

/** Prüft, ob ein Wert ein gültiger ISO-Zeitpunkt ist (Eintragungsdatum, REQ-041). */
export const istZeitpunkt = (wert: unknown): wert is string => typeof wert === 'string' && !Number.isNaN(Date.parse(wert));

/** Legt ein Buch mit neuer UUID an. Nicht gesetzte optionale Angaben fehlen im Ergebnis. */
export function neuesBuch(eingabe: NeuesBuch): Buch {
  if (!eingabe.titel.trim()) throw new Error('Buchtitel darf nicht leer sein');
  const buch: Buch = { id: crypto.randomUUID(), titel: eingabe.titel, status: eingabe.status };
  if (eingabe.cover !== undefined) buch.cover = eingabe.cover;
  Object.assign(buch, autorBereinigt(eingabe));
  if (eingabe.erscheinungsjahr !== undefined) buch.erscheinungsjahr = eingabe.erscheinungsjahr;
  if (eingabe.erscheinungsdatum !== undefined) buch.erscheinungsdatum = eingabe.erscheinungsdatum;
  if (eingabe.seitenanzahl !== undefined) buch.seitenanzahl = eingabe.seitenanzahl;
  if (eingabe.eingetragenAm !== undefined) buch.eingetragenAm = eingabe.eingetragenAm;
  if (istBandnummer(eingabe.bandnummer)) buch.bandnummer = eingabe.bandnummer;
  return buch;
}

/** Prüft ein Erscheinungsdatum im Format TT.MM.JJJJ (gültiges Kalenderdatum). */
export function istErscheinungsdatum(wert: unknown): wert is string {
  if (typeof wert !== 'string') return false;
  const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(wert);
  if (!m) return false;
  const [t, mo, j] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const d = new Date(Date.UTC(j, mo - 1, t));
  return d.getUTCFullYear() === j && d.getUTCMonth() === mo - 1 && d.getUTCDate() === t;
}

/**
 * Baut aus einem gespeicherten Datensatz ein Buch (für Speicher-Implementierungen und Demodaten).
 * Fehlende bzw. leere optionale Angaben (undefined/null) fehlen im Ergebnis; ungültige Pflichtangaben werfen.
 */
export function buchAusDaten(daten: unknown): Buch {
  const e = (daten ?? {}) as Record<string, unknown>;
  if (typeof e.id !== 'string' || typeof e.titel !== 'string' || !istLesestatusId(e.status)) {
    throw new Error('Kein gültiges Buch { id, titel, status }');
  }
  const buch: Buch = { id: e.id, titel: e.titel, status: e.status };
  if (typeof e.cover === 'string') buch.cover = e.cover;
  // Autor (REQ-156): Vor- und Nachname. Ältere Datensätze (Demodaten, Import, nicht migrierte Speicher) mit dem
  // früheren einzelnen Feld „autor“ werden nach den Regeln der Migration aufgeteilt.
  const autor = autorBereinigt(e);
  Object.assign(buch, e.vorname === undefined && e.nachname === undefined && typeof e.autor === 'string' ? autorAufteilen(e.autor) : autor);
  if (typeof e.erscheinungsjahr === 'number' && Number.isInteger(e.erscheinungsjahr)) buch.erscheinungsjahr = e.erscheinungsjahr;
  if (typeof e.erscheinungsdatum === 'string') buch.erscheinungsdatum = e.erscheinungsdatum;
  if (typeof e.seitenanzahl === 'number' && Number.isInteger(e.seitenanzahl)) buch.seitenanzahl = e.seitenanzahl;
  if (typeof e.aktuelleSeite === 'number' && Number.isInteger(e.aktuelleSeite)) buch.aktuelleSeite = e.aktuelleSeite;
  if (typeof e.fortschrittProzent === 'number' && Number.isInteger(e.fortschrittProzent)) {
    buch.fortschrittProzent = e.fortschrittProzent;
  }
  if (istFortschrittsmodus(e.fortschrittsmodus)) buch.fortschrittsmodus = e.fortschrittsmodus;
  if (Array.isArray(e.sitzungen)) {
    buch.sitzungen = e.sitzungen
      .filter((s): s is { zeitpunkt: string; seite?: unknown } => typeof (s as { zeitpunkt?: unknown })?.zeitpunkt === 'string')
      .map((s) => {
        const sitzung: Sitzung = { zeitpunkt: s.zeitpunkt };
        // Seitenzahl nur als ganze Zahl ab 0 (REQ-084); ältere Sitzungen haben keine.
        if (typeof s.seite === 'number' && Number.isInteger(s.seite) && s.seite >= 0) sitzung.seite = s.seite;
        return sitzung;
      });
  }
  // Fehlt das Eintragungsdatum oder ist es ungültig, fehlt es im Ergebnis (robust für ältere Datensätze, REQ-041).
  if (istZeitpunkt(e.eingetragenAm)) buch.eingetragenAm = e.eingetragenAm;
  const bewertungen = bewertungenAusDaten(e.bewertungen);
  if (bewertungen) buch.bewertungen = bewertungen;
  // Rezension: nur nicht leerer Text (REQ-049, AK-8).
  if (typeof e.rezension === 'string' && e.rezension.trim() !== '') buch.rezension = e.rezension;
  if (typeof e.worumGehtEs === 'string' && e.worumGehtEs.trim() !== '') buch.worumGehtEs = e.worumGehtEs;
  if (typeof e.klappentext === 'string' && e.klappentext.trim() !== '') buch.klappentext = e.klappentext;
  const genres = namenListeAusDaten(e.genres);
  if (genres) buch.genres = genres;
  const tropes = namenListeAusDaten(e.tropes);
  if (tropes) buch.tropes = tropes;
  const warnungen = namenListeAusDaten(e.inhaltswarnungen);
  if (warnungen) buch.inhaltswarnungen = warnungen;
  else if (e.keineWarnungen === true) buch.keineWarnungen = true;
  if (istFormatId(e.format)) buch.format = e.format;
  if (istUnterformatId(e.unterformat)) buch.unterformat = e.unterformat;
  // Entfallenes Unterformat „Weiß ich nicht“ → „Print“ ohne Unterformat (REQ-058, AK-11); dauerhaft über die
  // Migrationen der Speicher (SQLite 13, IndexedDB 11), hier zusätzlich für Demodaten und Import.
  if (e.unterformat === ALT_UNTERFORMAT_WEISS_NICHT) buch.format = 'print';
  if (istSonderausgabeId(e.sonderausgabe)) buch.sonderausgabe = e.sonderausgabe;
  if (istExemplarId(e.exemplar)) buch.exemplar = e.exemplar;
  if (typeof e.preisCent === 'number' && Number.isInteger(e.preisCent) && e.preisCent >= 0) buch.preisCent = e.preisCent;
  if (typeof e.verlag === 'string' && e.verlag.trim() !== '') buch.verlag = e.verlag;
  if (typeof e.isbn === 'string' && e.isbn !== '') buch.isbn = e.isbn;
  if (istMassMm(e.breiteMm)) buch.breiteMm = e.breiteMm;
  if (istMassMm(e.hoeheMm)) buch.hoeheMm = e.hoeheMm;
  if (istMassMm(e.dickeMm)) buch.dickeMm = e.dickeMm;
  if (istKalendertag(e.beendetAm)) buch.beendetAm = e.beendetAm;
  if (istBandnummer(e.bandnummer)) buch.bandnummer = bandNormal(e.bandnummer);
  if (istBuchfarbe(e.buchfarbe)) buch.buchfarbe = e.buchfarbe;
  const auswahl = kriterienAuswahlAusDaten(e.kriterienAuswahl);
  if (auswahl) buch.kriterienAuswahl = auswahl;
  if (buch.status === 'wunschliste' && istZeitpunkt(e.wunschlisteSeit)) buch.wunschlisteSeit = e.wunschlisteSeit;
  return buch;
}
