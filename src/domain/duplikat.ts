/**
 * Duplikatsprüfung beim Anlegen eines Buches (REQ-126). Reine Fachlogik ohne UI und Speicher.
 *
 * - Beide Bücher mit ISBN: Duplikat genau bei gleicher ISBN. ISBN-10 und zugehörige ISBN-13 gelten als gleich;
 *   Bindestriche, Leerzeichen und Groß-/Kleinschreibung von „X“ zählen nicht.
 * - Sonst: Titel und Autor nach Angleichung gleich (ohne Groß-/Kleinschreibung, Leerzeichen, Satzzeichen; Umlaute
 *   und Akzente bleiben unterschieden). Fehlt bei beiden der Autor, entscheidet der Titel; fehlt er nur bei einem,
 *   ist es kein Duplikat. Der Autor wird als „Vorname Nachname“ verglichen (REQ-156), „Rebecca | Yarros“ gleich
 *   „ | Rebecca Yarros“.
 * - Format, Lesestatus und alle übrigen Angaben spielen keine Rolle.
 */
import { autorVergleichstext } from './autor';
import type { Buch } from './buch';

type Vergleichsangaben = Pick<Buch, 'titel' | 'vorname' | 'nachname' | 'isbn'>;

/** ISBN-10 → ISBN-13 (Präfix 978, neue Prüfziffer). */
function isbn10Zu13(isbn10: string): string {
  const kern = `978${isbn10.slice(0, 9)}`;
  let summe = 0;
  for (let i = 0; i < 12; i++) summe += (i % 2 === 0 ? 1 : 3) * Number(kern[i]);
  return `${kern}${(10 - (summe % 10)) % 10}`;
}

/**
 * Vergleichsschlüssel einer ISBN: ohne Trennzeichen, „x“ → „X“, ISBN-10 als ISBN-13. Leer bzw. ohne Ziffern →
 * `undefined` (= keine ISBN). Andere Werte werden unverändert (bereinigt) verglichen.
 */
export function isbnSchluessel(isbn: string | undefined): string | undefined {
  if (isbn === undefined) return undefined;
  const s = isbn.replace(/[\s \-‐-―]/g, '').toUpperCase();
  if (!/\d/.test(s)) return undefined;
  return /^\d{9}[\dX]$/.test(s) ? isbn10Zu13(s) : s;
}

/** Angleichung von Titel und Autor: klein, ohne Leerzeichen und Satzzeichen; Umlaute und Akzente bleiben. */
export function angleichen(text: string | undefined): string {
  return (text ?? '')
    .normalize('NFC')
    .toLocaleLowerCase('de')
    .replace(/[^\p{L}\p{N}\p{M}]/gu, '');
}

/** Ist `vorhanden` ein Duplikat des neuen Buches `neu` (REQ-126)? */
export function istDuplikat(neu: Vergleichsangaben, vorhanden: Vergleichsangaben): boolean {
  const a = isbnSchluessel(neu.isbn);
  const b = isbnSchluessel(vorhanden.isbn);
  if (a !== undefined && b !== undefined) return a === b;
  if (angleichen(neu.titel) !== angleichen(vorhanden.titel)) return false;
  const autorA = angleichen(autorVergleichstext(neu));
  const autorB = angleichen(autorVergleichstext(vorhanden));
  if (autorA === '' && autorB === '') return true;
  if (autorA === '' || autorB === '') return false;
  return autorA === autorB;
}

/** Zeitpunkt des Eintragens in ms; ohne bzw. mit ungültigem Datum ganz früh. */
const eingetragen = (b: Buch): number => {
  const t = b.eingetragenAm ? Date.parse(b.eingetragenAm) : NaN;
  return Number.isNaN(t) ? Number.NEGATIVE_INFINITY : t;
};

/**
 * Das anzuzeigende Duplikat unter den vorhandenen Büchern, sonst `undefined`. Bei mehreren das zuletzt
 * eingetragene (REQ-041); bei gleichem Zeitpunkt das zuerst gefundene.
 */
export function findeDuplikat(neu: Vergleichsangaben, alle: readonly Buch[]): Buch | undefined {
  let treffer: Buch | undefined;
  for (const b of alle) {
    if (!istDuplikat(neu, b)) continue;
    if (treffer === undefined || eingetragen(b) > eingetragen(treffer)) treffer = b;
  }
  return treffer;
}
