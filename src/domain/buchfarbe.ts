/**
 * Buchfarbe (REQ-163): Farbe eines Buches für alle Flächen ohne Foto. Fehlt sie am Buch, gilt „Standard“ (Farbe des
 * Farbdesigns an der jeweiligen Stelle). Reine Logik ohne UI und Speicher: Prüfung, Hex-Eingabe, Umrechnung
 * Farbton/Sättigung/Helligkeit ↔ Hex, Kontrastfarbe und Lieblingsplätze.
 */

/** Gespeicherte Form: „#RRGGBB“ in Großbuchstaben. */
export const istBuchfarbe = (w: unknown): w is string => typeof w === 'string' && /^#[0-9A-F]{6}$/.test(w);

/**
 * Hex-Eingabe (REQ-163, Auslegung): sechs Hex-Ziffern mit oder ohne „#“, Groß-/Kleinschreibung egal, Leerzeichen am
 * Rand werden ignoriert. Liefert „#RRGGBB“ oder null (ungültig).
 */
export function hexEingabePruefen(eingabe: string): string | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(eingabe.trim());
  return m ? `#${m[1].toUpperCase()}` : null;
}

/** Beliebige Hex-Farbe (#rgb oder #rrggbb) → „#RRGGBB“; sonst undefined. */
export function hexNormal(wert: string | undefined): string | undefined {
  const w = (wert ?? '').trim();
  if (/^#[0-9a-f]{3}$/i.test(w)) return `#${[...w.slice(1)].map((c) => c + c).join('')}`.toUpperCase();
  if (/^#[0-9a-f]{6}$/i.test(w)) return w.toUpperCase();
  return undefined;
}

/** Farbton 0–360 (°), Sättigung 0–1, Helligkeit 0–1. */
export interface Hsv {
  h: number;
  s: number;
  v: number;
}

const kanal = (n: number): string => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, '0').toUpperCase();

/** HSV → „#RRGGBB“. */
export function hsvZuHex({ h, s, v }: Hsv): string {
  const hh = (((h % 360) + 360) % 360) / 60;
  const c = v * s;
  const x = c * (1 - Math.abs((hh % 2) - 1));
  const m = v - c;
  const [r, g, b] =
    hh < 1 ? [c, x, 0] : hh < 2 ? [x, c, 0] : hh < 3 ? [0, c, x] : hh < 4 ? [0, x, c] : hh < 5 ? [x, 0, c] : [c, 0, x];
  return `#${kanal((r + m) * 255)}${kanal((g + m) * 255)}${kanal((b + m) * 255)}`;
}

/** „#RRGGBB“ → HSV; ungültig → Schwarz. Unbunte Farben haben den Farbton 0. */
export function hexZuHsv(hex: string): Hsv {
  const n = hexNormal(hex);
  if (!n) return { h: 0, s: 0, v: 0 };
  const r = parseInt(n.slice(1, 3), 16) / 255;
  const g = parseInt(n.slice(3, 5), 16) / 255;
  const b = parseInt(n.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d > 0) {
    if (max === r) h = 60 * (((g - b) / d) % 6);
    else if (max === g) h = 60 * ((b - r) / d + 2);
    else h = 60 * ((r - g) / d + 4);
  }
  return { h: (h + 360) % 360, s: max === 0 ? 0 : d / max, v: max };
}

/** Relative Leuchtdichte nach WCAG (0 = schwarz, 1 = weiß). */
export function leuchtdichte(hex: string): number {
  const n = hexNormal(hex);
  if (!n) return 0;
  const lin = (i: number) => {
    const c = parseInt(n.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(1) + 0.7152 * lin(3) + 0.0722 * lin(5);
}

/** Kontrastart auf der Buchfarbe (REQ-163, Auslegung): „dunkel“ auf heller, „hell“ auf dunkler Farbe. */
export const kontrastArt = (hex: string, grenze: number): 'hell' | 'dunkel' => (leuchtdichte(hex) > grenze ? 'dunkel' : 'hell');

/** Buchfarbe setzen bzw. mit `undefined` auf „Standard“ zurücksetzen. */
export function buchfarbeSetzen<T extends { buchfarbe?: string }>(buch: T, farbe: string | undefined): T {
  const { buchfarbe: _alt, ...rest } = buch;
  void _alt;
  return (istBuchfarbe(farbe) ? { ...rest, buchfarbe: farbe } : rest) as T;
}

// ---------- Lieblingsplätze ----------

/** Anzahl der Lieblingsplätze (REQ-163). */
export const LIEBLINGSPLAETZE = 4;
export type Lieblingsplaetze = (string | null)[];

/** Vier leere Plätze. */
export const leereLieblingsplaetze = (): Lieblingsplaetze => Array.from({ length: LIEBLINGSPLAETZE }, () => null);

/** Gespeicherter Wert (JSON-Liste) → genau vier Plätze; Ungültiges wird leer. */
export function lieblingsplaetzeAusText(text: string | undefined): Lieblingsplaetze {
  const plaetze = leereLieblingsplaetze();
  try {
    const d: unknown = text ? JSON.parse(text) : [];
    if (Array.isArray(d)) for (let i = 0; i < LIEBLINGSPLAETZE; i++) plaetze[i] = istBuchfarbe(d[i]) ? d[i] : null;
  } catch {
    // ungültig → leer
  }
  return plaetze;
}

/** Plätze → gespeicherter Wert. */
export const lieblingsplaetzeAlsText = (p: Lieblingsplaetze): string => JSON.stringify(p.slice(0, LIEBLINGSPLAETZE).map((f) => (istBuchfarbe(f) ? f : null)));

/** Platz `i` mit `farbe` belegen (Antippen eines leeren Platzes bzw. Gedrückthalten). */
export function lieblingsplatzSetzen(p: Lieblingsplaetze, i: number, farbe: string): Lieblingsplaetze {
  const neu = [...p];
  if (i >= 0 && i < LIEBLINGSPLAETZE && istBuchfarbe(farbe)) neu[i] = farbe;
  return neu;
}
