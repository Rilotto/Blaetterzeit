// Zentrale Festlegung von Schatten und Eckenrundung aller Bücher (REQ-157), außer in der 3D-Ansicht.
//
// Die Einstellung besteht aus zwei stufenlosen Reglern:
//  - schatten: 0 … 100. 0 = „Aus“, STANDARD_PUNKT = heutiger Cover-Schatten, 50 = B „Papier“, 100 = C „Schwebend“.
//    Zwischen den Stützpunkten wird linear überblendet (Aus → heute → B → C).
//  - ecken: 0 … 12 px, bezogen auf ein Cover von 112 px Breite; andere Breiten proportional.
//
// Die Bücher der App beziehen Schatten und Ecken nur über die CSS-Variablen `--bz-buchschatten` und
// `--bz-buch-ecken` (gesetzt vom DesignAnbieter an <html>), siehe `buchSchatten` und `buchEcken`.
// Die Werte der Stile sind Standardwerte auf Zuruf (kein Akzeptanzkriterium).

/** Eine Schattenschicht: Versatz nach unten, Weichzeichnung (px) und Deckkraft (0 … 1). */
interface Schicht {
  y: number;
  blur: number;
  deckkraft: number;
}

type Stufe = readonly [Schicht, Schicht];

const leer: Schicht = { y: 0, blur: 0, deckkraft: 0 };

/** Stützpunkte des Reglers „Schatten“ (Position 0 … 100) mit ihren Schatten. */
export const SCHATTEN_STUETZPUNKTE: readonly { name: string; position: number; schichten: Stufe }[] = [
  { name: 'Aus', position: 0, schichten: [leer, leer] },
  // Heutiger Cover-Schatten (bis 0.16.1): 0 2px 6px mit 25 % Deckkraft.
  { name: 'Standard', position: 25, schichten: [{ y: 2, blur: 6, deckkraft: 0.25 }, leer] },
  // B „Papier“: warm und weich nach unten.
  { name: 'Papier', position: 50, schichten: [{ y: 2, blur: 4, deckkraft: 0.2 }, { y: 6, blur: 14, deckkraft: 0.14 }] },
  // C „Schwebend“: groß und tief.
  { name: 'Schwebend', position: 100, schichten: [{ y: 3, blur: 6, deckkraft: 0.15 }, { y: 12, blur: 26, deckkraft: 0.28 }] },
];

/** Bezugsbreite der Eckenrundung in px (REQ-157). */
export const ECKEN_BEZUGSBREITE = 112;
/** Bereich des Reglers „Ecken“ in px (bei 112 px Coverbreite). */
export const ECKEN_MIN = 0;
export const ECKEN_MAX = 12;
/** Bereich des Reglers „Schatten“. */
export const SCHATTEN_MIN = 0;
export const SCHATTEN_MAX = 100;

/** Verstärkung der Deckkraft in dunklen Farbdesigns (schwarzer Schatten, etwas kräftiger; Standardwert auf Zuruf). */
export const DUNKEL_VERSTAERKUNG = 1.6;

export interface Buchschatten {
  /** Stellung des Reglers „Schatten“, 0 … 100. */
  schatten: number;
  /** Eckenrundung in px bei 112 px Coverbreite, 0 … 12. */
  ecken: number;
}

/** Standard = heutiges Aussehen: heutiger Cover-Schatten und 6 px Ecken bei 112 px Coverbreite (REQ-157). */
export const BUCHSCHATTEN_STANDARD: Buchschatten = { schatten: 25, ecken: 6 };

const begrenzen = (x: number, min: number, max: number): number => Math.min(max, Math.max(min, x));
const runden = (x: number, stellen = 2): number => Number(x.toFixed(stellen));

/** Bereinigt eine (z. B. gespeicherte) Einstellung auf gültige Werte; Ungültiges → Standard. */
export function buchschattenBereinigen(wert: Partial<Buchschatten> | undefined): Buchschatten {
  const s = Number(wert?.schatten);
  const e = Number(wert?.ecken);
  return {
    schatten: Number.isFinite(s) ? begrenzen(s, SCHATTEN_MIN, SCHATTEN_MAX) : BUCHSCHATTEN_STANDARD.schatten,
    ecken: Number.isFinite(e) ? begrenzen(e, ECKEN_MIN, ECKEN_MAX) : BUCHSCHATTEN_STANDARD.ecken,
  };
}

/** Schattenschichten an einer Reglerstellung (lineare Überblendung zwischen den Stützpunkten). */
export function schattenSchichten(position: number): Stufe {
  const p = begrenzen(position, SCHATTEN_MIN, SCHATTEN_MAX);
  const punkte = SCHATTEN_STUETZPUNKTE;
  let i = 0;
  while (i < punkte.length - 2 && p > punkte[i + 1].position) i++;
  const a = punkte[i];
  const b = punkte[i + 1];
  const t = b.position === a.position ? 0 : (p - a.position) / (b.position - a.position);
  const misch = (x: Schicht, y: Schicht): Schicht => ({
    y: x.y + (y.y - x.y) * t,
    blur: x.blur + (y.blur - x.blur) * t,
    deckkraft: x.deckkraft + (y.deckkraft - x.deckkraft) * t,
  });
  return [misch(a.schichten[0], b.schichten[0]), misch(a.schichten[1], b.schichten[1])];
}

/**
 * CSS-Wert `box-shadow` der Bücher an einer Reglerstellung. Helle Designs: Farbe der Rubrik „Dunkelbraun“;
 * dunkle Designs: schwarz und um DUNKEL_VERSTAERKUNG kräftiger (REQ-157, AK-9). „Aus“ ergibt `none`.
 */
export function buchschattenCss(position: number, dunkel: boolean): string {
  const farbe = dunkel ? '#000000' : 'var(--bz-farbe-dunkelbraun)';
  const teile = schattenSchichten(position)
    .filter((s) => s.deckkraft > 0)
    .map((s) => {
      const prozent = runden(Math.min(1, s.deckkraft * (dunkel ? DUNKEL_VERSTAERKUNG : 1)) * 100, 1);
      return `0 ${runden(s.y)}px ${runden(s.blur)}px color-mix(in srgb, ${farbe} ${prozent}%, transparent)`;
    });
  return teile.length ? teile.join(', ') : 'none';
}

/** CSS-Variable mit dem Buchschatten (box-shadow). */
export const buchschattenVariable = '--bz-buchschatten';
/** CSS-Variable mit der Eckenrundung als Faktor je px Coverbreite (Ecken / 112, ohne Einheit). */
export const buchEckenVariable = '--bz-buch-ecken';

/** Schatten aller Bücher (Standard als Rückfall, falls die Variable fehlt, z. B. in Tests ohne DesignAnbieter). */
export const buchSchatten = `var(${buchschattenVariable}, ${buchschattenCss(BUCHSCHATTEN_STANDARD.schatten, false)})`;

/** Eckenrundung eines Buches der Breite `breitePx` (proportional zu 112 px, REQ-157). */
export const buchEcken = (breitePx: number): string =>
  `calc(var(${buchEckenVariable}, ${runden(BUCHSCHATTEN_STANDARD.ecken / ECKEN_BEZUGSBREITE, 6)}) * ${runden(breitePx, 2)}px)`;

/** Eckenrundung in px bei gegebener Einstellung und Breite (für Rechnungen und Tests). */
export const buchEckenPx = (ecken: number, breitePx: number): number => (ecken * breitePx) / ECKEN_BEZUGSBREITE;

/** CSS-Variablen des Buchschattens für <html> bzw. eine Vorschau. */
export function buchschattenVariablen(wert: Buchschatten, dunkel: boolean): Record<string, string> {
  return {
    [buchschattenVariable]: buchschattenCss(wert.schatten, dunkel),
    [buchEckenVariable]: String(runden(wert.ecken / ECKEN_BEZUGSBREITE, 6)),
  };
}
