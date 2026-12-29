import type { CSSProperties } from 'react';

// Zentrale Typografie- und Maßdefinition der App (REQ-065), analog zu den Farbrubriken in farben.ts.
//
// Dies ist die EINZIGE Stelle im Code, an der Schriftgrößen, das Abstandsraster, der Bildschirmrand,
// die Höhe von Pillen/Schaltflächen, die Mindest-Tippfläche, der Zeilenabstand und die Größe der
// Navigations-Icons stehen. Die Werte sind Standardwerte auf Zuruf (kein Akzeptanzkriterium):
// Sagt der CEO z. B. „Stufe Text auf 16 px“, wird nur der Wert hier geändert.
//
// Elemente beziehen die Werte als CSS-Variablen (z. B. `var(--bz-schriftgroesse-text)`), die an der
// App-Wurzel und an <html> gesetzt werden (typografieVariablen).
//
// Rollen der Schriftgrößenstufen (REQ-065):
//  - seite:     Seitenüberschriften („Deine Bücher“)
//  - abschnitt: Abschnittsüberschriften („Noch zu lesen“, „Sagas“), Überschriften von Menüs und Blättern
//  - titel:     Buchtitel und Titel einzelner Einträge
//  - text:      Fließtext, Eingaben, Beschriftungen von Pillen und Schaltflächen
//  - meta:      Nebenangaben (Autor, Anzahlzeilen, Seitenangaben, Navigationsbeschriftungen)
//  - label:     kleine Kennzeichnungen über Feldern oder Gruppen (Großbuchstaben, gesperrt)

export type Schriftstufe = 'label' | 'meta' | 'text' | 'titel' | 'abschnitt' | 'seite';

/** Reihenfolge der Stufen von klein nach groß. */
export const schriftstufenReihenfolge: readonly Schriftstufe[] = ['label', 'meta', 'text', 'titel', 'abschnitt', 'seite'];

/** Schriftgrößenstufen mit Anzeigename und Standardwert in px. */
export const schriftstufen: Record<Schriftstufe, { name: string; px: number }> = {
  label: { name: 'Label', px: 12 },
  meta: { name: 'Meta', px: 14 },
  text: { name: 'Text', px: 15 },
  titel: { name: 'Titel', px: 17 },
  abschnitt: { name: 'Abschnitt', px: 20 },
  seite: { name: 'Seite', px: 24 },
};

/** Name der CSS-Variable einer Schriftgrößenstufe, z. B. `--bz-schriftgroesse-text`. */
export const schriftstufeVariable = (stufe: Schriftstufe): string => `--bz-schriftgroesse-${stufe}`;

/** CSS-Ausdruck der Schriftgröße einer Stufe, z. B. `var(--bz-schriftgroesse-text)`. */
export const schriftgroesse = (stufe: Schriftstufe): string => `var(${schriftstufeVariable(stufe)})`;

/**
 * Schriftgröße des Textes auf der Rückseite eines Buches (REQ-177): einzige Ausnahme von den Stufen, weil sie zur
 * Fläche passend berechnet wird (Grenzen in src/domain/rueckseitentext.ts).
 */
export const rueckseitenSchriftgroesse = (px: number): string => `${px}px`;

/**
 * Schriftgröße in einem Bingofeld (REQ-181): wie bei der Rückseite zur Feldgröße passend berechnet
 * (src/bingo/einpassen.ts). Emojis stehen im festen Verhältnis dazu und schrumpfen mit.
 */
export const bingoSchriftgroesse = (px: number): string => `${px}px`;
export const bingoStandardSchriftPx = 9.5;
export const bingoEmojiGroesse = (anzahl: number): string => (anzahl > 2 ? '1.45em' : anzahl === 2 ? '1.9em' : '2.1em');
export const bingoPlusGroesse = '2em';
/** Emoji im vergrößerten Feld (REQ-183). */
export const bingoEmojiGrossGroesse = '58px';
/** Stempel „BINGO!“ (REQ-184) im Verhältnis zur Kartenbreite (cqw), auf der Mini-Karte auch das Datum. */
export const bingoStempelGroesse = 'min(25cqw, 98px)';
export const bingoStempelDatumMiniGroesse = '6.6cqw';

/** Feste Schriftgrößen der Kartenstile (REQ-195); übrige Texte der Karten nutzen die Stufen. */
export const kartenGroessen = {
  tagebuchTitel: '31px',
  tagebuchBildtext: '21px',
  tagebuchSiegel: '36px',
  tagebuchText: '16px',
  sammelkarteFeld: '11px',
} as const;
/** Größte und kleinste Schrift des Namens je Kartenstil, mittlere Zeichenbreite in em und seitlicher Platz in px. */
const kartenNamen = {
  reisetagebuch: { max: 46, min: 28, zeichen: 0.42, rand: 40 },
  filmplakat: { max: 53, min: 26, zeichen: 0.56, rand: 48 },
  sammelkarte: { max: 26, min: 20, zeichen: 0.56, rand: 108 },
} as const;
/** Schriftgröße des Namens auf einer Karte: Das längste Wort passt nach Möglichkeit in eine Zeile, lange Namen werden kleiner. */
export const kartenNameGroesse = (stil: keyof typeof kartenNamen, name: string): string => {
  const { max, min, zeichen, rand } = kartenNamen[stil];
  const wort = Math.max(1, ...name.split(/[\s-]+/).map((w) => w.length));
  const oben = name.length > 32 ? Math.max(min, Math.round(max * 0.72)) : max;
  return `clamp(${min}px, calc((100vw - ${rand}px) / ${(wort * zeichen).toFixed(2)}), ${oben}px)`;
};

/** Zeichensperrung der Stufe „Label“. */
export const labelSperrung = '0.08em';

/**
 * Vollständiges Textformat einer Stufe (Schriftgröße; bei „Label“ zusätzlich Großbuchstaben und
 * erhöhte Zeichensperrung, REQ-065 AK-7). Jedes Element bezieht seine Schriftgröße hierüber.
 */
export const textstufe = (stufe: Schriftstufe): CSSProperties =>
  stufe === 'label'
    ? { fontSize: schriftgroesse('label'), textTransform: 'uppercase', letterSpacing: labelSperrung }
    : { fontSize: schriftgroesse(stufe) };

/** Abstandsraster in px. */
export type Abstand = 'xs' | 's' | 'm' | 'l' | 'xl';
export const abstandsraster: Record<Abstand, number> = { xs: 4, s: 8, m: 12, l: 16, xl: 24 };

/** Name der CSS-Variable eines Rasterabstands, z. B. `--bz-abstand-m`. */
export const abstandVariable = (a: Abstand): string => `--bz-abstand-${a}`;

/** CSS-Ausdruck eines Rasterabstands, z. B. `var(--bz-abstand-m)`. */
export const abstand = (a: Abstand): string => `var(${abstandVariable(a)})`;

/** Bildschirmrand in px (links und rechts jeder Seite). */
/** Oberer sicherer Bereich (Statusleiste). */
export const STATUSLEISTE = 'var(--safe-area-inset-top, env(safe-area-inset-top, 0px))';

export const bildschirmrandPx = 20;
/** CSS-Ausdruck des Bildschirmrands. */
export const bildschirmrand = 'var(--bz-rand)';

/** Sichtbare Standardhöhe von Pillen und Schaltflächen in px. */
export const pillenhoehePx = 36;
/** CSS-Ausdruck der Pillenhöhe. */
export const pillenhoehe = 'var(--bz-pillenhoehe)';

/** Mindestgröße der antippbaren Fläche in px (REQ-065 AK-9). */
export const tippflaechePx = 44;
/** CSS-Ausdruck der Mindest-Tippfläche. */
export const tippflaeche = 'var(--bz-tippflaeche)';

/** Zeilenabstand für Fließtext (Faktor der Schriftgröße). */
export const zeilenabstandWert = 1.5;
/** CSS-Ausdruck des Zeilenabstands für Fließtext. */
export const zeilenabstand = 'var(--bz-zeilenabstand)';

/** Größe der Icons der Hauptnavigation in px (bisher 24). */
export const navIconPx = 20;
/** CSS-Ausdruck der Größe der Navigations-Icons. */
export const navIconGroesse = 'var(--bz-nav-icon)';

/** Bewertungssymbole im Bereich „Bewertung“ (REQ-044): Symbolgröße in px. */
export const bewertungSymbolPx = 22;
/** Abstand zwischen zwei benachbarten Bewertungssymbolen in Version 0.16.0 (Tippfläche − Symbol = 22 px). */
export const bewertungSymbolAbstand0160Px = tippflaechePx - bewertungSymbolPx;
/** Abstand zwischen zwei benachbarten Bewertungssymbolen: 2/3 des Werts von 0.16.0 (REQ-044, AK-5). */
export const bewertungSymbolAbstandPx = (bewertungSymbolAbstand0160Px * 2) / 3;

/**
 * Monatsansicht „Gelesen am“ (REQ-149): Durchmesser der Tageskreise (heute umrandet, gewählter Tag gefüllt) und des
 * Sitzungspunkts in px. Breite und Höhe sind immer gleich, damit alle Markierungen exakt kreisrund sind.
 */
export const kalenderKreisPx = 28;
export const kalenderPunktPx = 4;
/** Breite der Monatsansicht als Anteil der Inhaltsbreite des Menüs (höchstens 85 %, rechtsbündig) und Obergrenze in px. */
export const kalenderBreiteProzent = 80;
export const kalenderMaxBreitePx = 300;

/**
 * Mindest-Tippfläche (REQ-065 AK-9): index.css legt über jedes <button> und jedes Element mit
 * `data-tippflaeche` ein unsichtbares ::before, das die antippbare Fläche auf mindestens 44 × 44 px
 * erweitert, auch wenn die sichtbare Fläche kleiner ist (z. B. 36 px). Antippbare Elemente, die kein
 * <button> sind, erhalten das Attribut: `<div {...tippflaecheAttr} …>`.
 */
export const tippflaecheAttr = { 'data-tippflaeche': '' } as const;

/** Alle Typografie- und Maß-Variablen für App-Wurzel und <html>. */
export function typografieVariablen(): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const stufe of schriftstufenReihenfolge) vars[schriftstufeVariable(stufe)] = `${schriftstufen[stufe].px}px`;
  for (const [a, px] of Object.entries(abstandsraster) as [Abstand, number][]) vars[abstandVariable(a)] = `${px}px`;
  vars['--bz-rand'] = `${bildschirmrandPx}px`;
  vars['--bz-pillenhoehe'] = `${pillenhoehePx}px`;
  vars['--bz-tippflaeche'] = `${tippflaechePx}px`;
  vars['--bz-zeilenabstand'] = String(zeilenabstandWert);
  vars['--bz-nav-icon'] = `${navIconPx}px`;
  return vars;
}
