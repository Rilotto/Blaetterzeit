// Zentrale Festlegung der App-Schriften (REQ-003, REQ-065) und der wählbaren Schriften (REQ-069, REQ-158).
// Dies ist die EINZIGE Stelle im Code, an der Schriften festgelegt werden. Neue Schriften nur auf Zuruf des CEO.
//
// Seit Sprint 17 (REQ-158) gibt es zwei getrennt wählbare Schriften:
//  - Überschriften-Schrift (CSS-Variable `--bz-schrift-ueberschrift`): Seitentitel, Kacheltitel, Abschnittstitel,
//    Bibliotheksnamen. Elemente beziehen sie über `ueberschrift(stufe)` und tragen das Attribut `data-ueberschrift`.
//  - Text-Schrift (CSS-Variable `--bz-schrift`): alle übrigen Texte; vererbt sich von der App-Wurzel.
//
// Alle Schriften werden lokal ausgeliefert (npm-Pakete @fontsource-variable/fraunces, @fontsource/great-vibes,
// @fontsource-variable/work-sans, @fontsource-variable/eb-garamond, eingebunden in src/main.tsx; Lizenzen SIL OFL 1.1
// unter public/lizenzen/). Kein Laden aus dem Internet.

import type { CSSProperties } from 'react';
import { labelSperrung, schriftgroesse, textstufe, type Schriftstufe } from './typografie';

export type SchriftId = 'system' | 'fraunces' | 'greatvibes' | 'worksans' | 'ebgaramond' | 'imfell';

/** Bereich einer Schriftwahl (REQ-158). */
export type SchriftBereich = 'ueberschrift' | 'text';

export interface Schrift {
  /** Anzeigename in der Schriftliste. */
  name: string;
  /** Schriftfolge, endet mit einer generischen Ersatzschrift. */
  folge: string;
  /** Größenausgleich für Überschriften (1 = keiner); Great Vibes wirkt optisch kleiner (REQ-158, Standardwert auf Zuruf). */
  ueberschriftFaktor: number;
  /** Überschriften ohne Versalien und Sperrung (Schreibschrift, REQ-158): Schreibweise wie im Code hinterlegt. */
  ohneVersalien?: boolean;
}

/** Wählbare Schriften (REQ-158). */
export const schriften: Record<SchriftId, Schrift> = {
  system: { name: 'Systemschrift', folge: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif", ueberschriftFaktor: 1 },
  fraunces: { name: 'Fraunces', folge: "'Fraunces Variable', Fraunces, Georgia, serif", ueberschriftFaktor: 1 },
  greatvibes: { name: 'Great Vibes', folge: "'Great Vibes', cursive", ueberschriftFaktor: 1.7, ohneVersalien: true },
  worksans: { name: 'Work Sans', folge: "'Work Sans Variable', 'Work Sans', sans-serif", ueberschriftFaktor: 1 },
  ebgaramond: { name: 'EB Garamond', folge: "'EB Garamond Variable', 'EB Garamond', Garamond, serif", ueberschriftFaktor: 1 },
  // Überschriften des Stils „Elixier“ (REQ-204); nur dort in der Liste.
  imfell: { name: 'IM Fell English', folge: "'IM Fell English SC', 'EB Garamond Variable', Garamond, serif", ueberschriftFaktor: 1.12, ohneVersalien: true },
};

/** Alle Schriften in Listenreihenfolge (REQ-158). */
export const schriftReihenfolge: readonly SchriftId[] = ['system', 'fraunces', 'greatvibes', 'worksans', 'ebgaramond'];

/** Überschriften-Schrift des Stils „Elixier“ (REQ-204). */
export const ELIXIER_UEBERSCHRIFT: SchriftId = 'imfell';

/** Schriftliste im Fenster „Design“: im Stil „Elixier“ oder nach seiner Wahl kommt dessen Schrift dazu (REQ-204). */
export const schriftenZurWahl = (bereich: SchriftBereich, elixier: boolean, aktiv: SchriftId): readonly SchriftId[] =>
  bereich === 'ueberschrift' && (elixier || aktiv === ELIXIER_UEBERSCHRIFT) ? [ELIXIER_UEBERSCHRIFT, ...schriftenJeBereich.ueberschrift] : schriftenJeBereich[bereich];

/** Wählbare Schriften je Bereich in Listenreihenfolge (REQ-158 AK-1); Great Vibes nur für Überschriften. */
export const schriftenJeBereich: Record<SchriftBereich, readonly SchriftId[]> = {
  ueberschrift: ['system', 'fraunces', 'greatvibes', 'worksans', 'ebgaramond'],
  text: ['system', 'fraunces', 'worksans', 'ebgaramond'],
};

/** Bereiche der Leiste „Überschriften | Text“ (REQ-159). */
export const schriftBereiche: readonly { id: SchriftBereich; name: string }[] = [
  { id: 'ueberschrift', name: 'Überschriften' },
  { id: 'text', name: 'Text' },
];

/** Schrift ohne Nutzerwahl, für beide Bereiche (REQ-158 AK-2). */
export const standardSchrift: SchriftId = 'system';

export const istSchriftId = (wert: unknown): wert is SchriftId =>
  typeof wert === 'string' && Object.hasOwn(schriften, wert);

/** Ist `wert` eine im Bereich wählbare Schrift? */
export const istSchriftFuer = (bereich: SchriftBereich, wert: unknown): wert is SchriftId =>
  istSchriftId(wert) && (schriftenJeBereich[bereich].includes(wert) || (bereich === 'ueberschrift' && wert === ELIXIER_UEBERSCHRIFT));

/**
 * Migration der Schriftwahl aus 0.16.x (eine Schrift für alles, Einstellung „schrift“) beim Update (REQ-158 AK-3):
 * Nur wer ausdrücklich „Fraunces“ gewählt hatte, behält Fraunces für beide Bereiche, sonst Systemschrift.
 */
export const schriftAusAlterWahl = (alt: unknown): SchriftId => (alt === 'fraunces' ? 'fraunces' : standardSchrift);

/** Beispielsatz der Schriftliste (REQ-069). */
export const schriftBeispiel = 'Deine Bücher warten auf dich …';

/** Name der CSS-Variable mit der Text-Schrift. */
export const schriftVariable = '--bz-schrift';
/** Name der CSS-Variable mit der Überschriften-Schrift (REQ-158). */
export const ueberschriftVariable = '--bz-schrift-ueberschrift';
/** Name der CSS-Variable mit dem Größenausgleich der Überschriften (REQ-158, Great Vibes). */
export const ueberschriftFaktorVariable = '--bz-ueberschrift-faktor';
/** Name der CSS-Variable der Groß-/Kleinschreibung von Label-Überschriften (REQ-158, Great Vibes: „none“). */
export const ueberschriftVersalienVariable = '--bz-ueberschrift-versalien';
/** Name der CSS-Variable der Zeichensperrung von Label-Überschriften (REQ-158, Great Vibes: „normal“). */
export const ueberschriftSperrungVariable = '--bz-ueberschrift-sperrung';
/** Name der CSS-Variable der hervorgehobenen Zahl „72 %“ der Startseite (REQ-102, REQ-158). */
export const zahlSchriftVariable = '--bz-schrift-zahl';

/** Text-Schrift ohne Nutzerwahl (Systemschrift) mit generischer Ersatzschrift am Ende. */
export const appSchrift = schriften[standardSchrift].folge;

/** CSS-Ausdruck, der die Text-Schrift liefert. */
export const schrift = `var(${schriftVariable})`;
/** CSS-Ausdruck, der die Überschriften-Schrift liefert. */
export const ueberschriftSchrift = `var(${ueberschriftVariable})`;

/**
 * Schrift der hervorgehobenen Zahl „72 %“ (REQ-102): folgt der Überschriften-Schrift; bei Great Vibes Fraunces
 * (Lesbarkeit von Zahlen, REQ-158 AK-8).
 */
export const zahlSchrift = `var(${zahlSchriftVariable})`;

/** Ersatz für Schriften, deren Ziffern schlecht lesbar sind. */
const ZAHLEN_ERSATZ: Partial<Record<SchriftId, SchriftId>> = { greatvibes: 'fraunces', imfell: 'ebgaramond' };

/** Schreibschrift für Gruß und Seitentitel im Stil „Elixier“ (REQ-204); mit eigener Schriftwahl gilt diese. */
const schreibschriftVariable = '--bz-schreibschrift';
export const schreibschrift = `var(${schreibschriftVariable})`;
export const schreibschriftVariablen = (ueberschrift: SchriftId): Record<string, string> => ({
  [schreibschriftVariable]: ueberschrift === ELIXIER_UEBERSCHRIFT ? "'Pinyon Script', cursive" : schriften[ueberschrift].folge,
  '--bz-schreibschrift-faktor': ueberschrift === ELIXIER_UEBERSCHRIFT ? '1.62' : String(1.2 * schriften[ueberschrift].ueberschriftFaktor),
});

/** CSS-Variablen der Schriften für die App-Wurzel bzw. <html>. */
export function schriftVariablen(text: SchriftId = standardSchrift, ueberschrift: SchriftId = text): Record<string, string> {
  return {
    [schriftVariable]: schriften[text].folge,
    [ueberschriftVariable]: schriften[ueberschrift].folge,
    [ueberschriftFaktorVariable]: String(schriften[ueberschrift].ueberschriftFaktor),
    [zahlSchriftVariable]: schriften[ZAHLEN_ERSATZ[ueberschrift] ?? ueberschrift].folge,
    [ueberschriftVersalienVariable]: schriften[ueberschrift].ohneVersalien ? 'none' : 'uppercase',
    [ueberschriftSperrungVariable]: schriften[ueberschrift].ohneVersalien ? 'normal' : labelSperrung,
  };
}

/** Attribut jeder Überschrift (REQ-158): Seitentitel, Kacheltitel, Abschnittstitel, Bibliotheksnamen. */
export const ueberschriftAttr = { 'data-ueberschrift': '' } as const;

/**
 * Textformat einer Überschrift: Stufe (REQ-065) in der Überschriften-Schrift, mit Größenausgleich (Great Vibes größer).
 * Label-Überschriften (Versalien, gesperrt) folgen der Schrift: bei Great Vibes ohne Versalien und Sperrung (REQ-158).
 * Zusammen mit `ueberschriftAttr` verwenden.
 */
export const ueberschrift = (stufe: Schriftstufe): CSSProperties => ({
  ...textstufe(stufe),
  ...(stufe === 'label'
    ? {
        textTransform: `var(${ueberschriftVersalienVariable}, uppercase)` as CSSProperties['textTransform'],
        letterSpacing: `var(${ueberschriftSperrungVariable}, ${labelSperrung})`,
      }
    : {}),
  fontFamily: ueberschriftSchrift,
  fontSize: `calc(${schriftgroesse(stufe)} * var(${ueberschriftFaktorVariable}))`,
});

/** Serifenschrift Fraunces, unabhängig von der Wahl (fest in Fraunces gesetzte Zahlen). */
export const serifSchrift = schriften.fraunces.folge;

/** Schrift in der Zeile „Design“ (REQ-158 AK-9): ein Name bei gleicher Wahl, sonst „<Überschriften> / <Text>“. */
export const schriftAnzeige = (ueberschrift: SchriftId, text: SchriftId): string =>
  ueberschrift === text ? schriften[ueberschrift].name : `${schriften[ueberschrift].name} / ${schriften[text].name}`;
