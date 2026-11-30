/**
 * Startseite (REQ-101 bis REQ-104, REQ-123, REQ-124) und Name im Profil (REQ-107): reine Fachlogik ohne UI und Speicher.
 * Alle Zeiten sind lokale Gerätezeit; `jetzt` kommt immer von außen (injizierbare Uhr, src/plattform/uhr.tsx).
 */
import type { Buch } from './buch';
import { istBeendet, kennzahlen, zeitraumFuer } from './statistik';
import { alphabetisch } from './uebersicht';

export type Tageszeit = 'morgen' | 'tag' | 'abend' | 'nacht';

/** Gruß und Icon je Tageszeit (REQ-101). */
export const TAGESZEITEN: Record<Tageszeit, { gruss: string; icon: 'sonnenaufgang' | 'sonne' | 'sonnenuntergang' | 'mond'; name: string }> = {
  morgen: { gruss: 'Guten Morgen', icon: 'sonnenaufgang', name: 'Sonnenaufgang' },
  tag: { gruss: 'Hallo', icon: 'sonne', name: 'Sonne' },
  abend: { gruss: 'Guten Abend', icon: 'sonnenuntergang', name: 'Sonnenuntergang' },
  nacht: { gruss: 'Gute Nacht', icon: 'mond', name: 'Mond' },
};

/**
 * Tageszeit ab der vollen Stunde (REQ-101, AK-3/AK-4): 05:00–09:59 Morgen, 10:00–16:59 Tag,
 * 17:00–20:59 Abend, 21:00–04:59 Nacht.
 */
export function tageszeit(jetzt: Date): Tageszeit {
  const h = jetzt.getHours();
  if (h >= 5 && h < 10) return 'morgen';
  if (h >= 10 && h < 17) return 'tag';
  if (h >= 17 && h < 21) return 'abend';
  return 'nacht';
}

/** „Guten Morgen, Christine“ bzw. ohne Namen nur „Guten Morgen“ (REQ-101, AK-6). */
export function grussText(jetzt: Date, name?: string): string {
  const gruss = TAGESZEITEN[tageszeit(jetzt)].gruss;
  const n = name?.trim();
  return n ? `${gruss}, ${n}` : gruss;
}

const WOCHENTAGE = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'] as const;
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'] as const;

/** „Montag, 24. November“ (REQ-101, AK-2). */
export const datumKopfText = (jetzt: Date): string => `${WOCHENTAGE[jetzt.getDay()]}, ${jetzt.getDate()}. ${MONATE[jetzt.getMonth()]}`;

/** „14:05“, 24-Stunden-Format (REQ-101, AK-2). */
export const uhrzeitText = (jetzt: Date): string =>
  `${String(jetzt.getHours()).padStart(2, '0')}:${String(jetzt.getMinutes()).padStart(2, '0')}`;

/** Bücher im Status *am lesen*, A–Z nach Titel (REQ-102). */
export function geradeAmLesen(buecher: readonly Buch[]): Buch[] {
  return alphabetisch(buecher.filter((b) => b.status === 'am_lesen'));
}

/** Kalendertag „JJJJ-MM-TT“ im Jahr `jahr`? (wie der Jahreszeitraum der Statistik, REQ-081) */
const imJahr = (tag: string, jahr: number): boolean => tag >= `${jahr}-01-01` && tag <= `${jahr}-12-31`;

/**
 * Die im Jahr `jahr` beendeten Bücher (REQ-104, REQ-123, REQ-124): Status *gelesen* und „Beendet am“ im Jahr,
 * auch nachgetragene (REQ-085) – dieselben Bücher, die „Bücher“ der Statistik für das Jahr zählt (REQ-081).
 * Reihenfolge wie die Eingabe; sortiert wird mit `gelesenSortiert`.
 */
export function beendeteBuecherImJahr(buecher: readonly Buch[], jahr: number): Buch[] {
  return buecher.filter((b) => istBeendet(b) && imJahr(b.beendetAm!, jahr));
}

/** Im Jahr `jahr` beendete Bücher, gezählt wie „Bücher“ der Statistik für das Jahr (REQ-104, AK-3; REQ-081). */
export function beendeteImJahr(buecher: readonly Buch[], jahr: number): number {
  return kennzahlen(buecher, zeitraumFuer('jahr', new Date(jahr, 6, 1, 12))).buecher;
}

/** Sortierung der Übersicht „Gelesen <Jahr>“ (REQ-123): „Zuletzt beendet“ (Voreinstellung) bzw. „A–Z“. */
export type GelesenSortierung = 'zuletzt' | 'az';
export const STANDARD_GELESEN_SORTIERUNG: GelesenSortierung = 'zuletzt';
export const gelesenSortierText = (s: GelesenSortierung): string => (s === 'az' ? 'A–Z' : 'Zuletzt beendet');
export const gelesenSortierungUmschalten = (s: GelesenSortierung): GelesenSortierung => (s === 'az' ? 'zuletzt' : 'az');

/**
 * Reihenfolge der beendeten Bücher (REQ-123, REQ-124): „Zuletzt beendet“ = neuestes „Beendet am“ zuerst, bei
 * gleichem Datum A–Z nach Titel; „A–Z“ nur nach Titel. Bücher ohne „Beendet am“ stehen bei „Zuletzt beendet“ am Ende.
 */
export function gelesenSortiert(buecher: readonly Buch[], sortierung: GelesenSortierung = STANDARD_GELESEN_SORTIERUNG): Buch[] {
  const az = alphabetisch(buecher);
  if (sortierung === 'az') return az;
  const rang = new Map(az.map((b, i) => [b, i]));
  return [...buecher].sort((a, b) => {
    const da = a.beendetAm ?? '';
    const db = b.beendetAm ?? '';
    if (da !== db) return da < db ? 1 : -1;
    return rang.get(a)! - rang.get(b)!;
  });
}

/** Überschrift der Übersicht (REQ-123): „Gelesen 2026“. */
export const gelesenTitel = (jahr: number): string => `Gelesen ${jahr}`;

/** Kacheltext Jahresziel (REQ-104): „7 von 20 Büchern in 2026“ bzw. ohne Ziel „Jahresziel festlegen“. */
export function jahreszielText(gelesen: number, ziel: number | undefined, jahr: number): string {
  return ziel === undefined ? 'Jahresziel festlegen' : `${gelesen} von ${ziel} Büchern in ${jahr}`;
}

/** Gefüllter Anteil der Fortschrittslinie (REQ-104, AK-6): X/Y zwischen 0 und 1, höchstens voll. */
export function jahreszielAnteil(gelesen: number, ziel: number): number {
  if (!(ziel > 0) || !(gelesen > 0)) return 0;
  return Math.min(1, gelesen / ziel);
}

/** Wert der Zeile „Jahresziel <Jahr>“ im Profil (REQ-121, AK-7): „20 Bücher“, „1 Buch“ bzw. „Nicht festgelegt“. */
export function jahreszielWertText(ziel: number | undefined): string {
  if (ziel === undefined) return 'Nicht festgelegt';
  return ziel === 1 ? '1 Buch' : `${ziel} Bücher`;
}

/** Bezeichnung der Profilzeile (REQ-121): „Jahresziel 2026“. */
export const jahreszielZeileText = (jahr: number): string => `Jahresziel ${jahr}`;

/** Regal auf der Kachel (REQ-124): mit Ziel oder mit mindestens einem im Jahr beendeten Buch. */
export const regalSichtbar = (ziel: number | undefined, beendet: number): boolean => ziel !== undefined || beendet > 0;

/** Hinweis auf dem leeren Brett (REQ-124, AK-5): „Dein erstes Buch 2026 wartet“. */
export const regalLeerHinweis = (jahr: number): string => `Dein erstes Buch ${jahr} wartet`;

export const istJahresziel = (w: unknown): w is number => typeof w === 'number' && Number.isInteger(w) && w >= 1;

/**
 * Eingabe im Blatt „Jahresziel“ (REQ-104): leer bzw. nur Leerzeichen → '' (Ziel entfernen), ganze Zahl ≥ 1 → Zahl
 * als Text, sonst `null` (Feld hervorheben, nichts speichern).
 */
export function jahreszielPruefen(eingabe: string): string | null {
  const t = eingabe.trim();
  if (t === '') return '';
  if (!/^\d+$/.test(t)) return null;
  const n = Number(t);
  return istJahresziel(n) ? String(n) : null;
}

/** Name im Profil (REQ-107): Ränder bereinigt; leer bzw. nur Leerzeichen → `undefined` (kein Name). */
export function nameBereinigt(eingabe: string | undefined): string | undefined {
  const t = eingabe?.trim();
  return t ? t : undefined;
}
