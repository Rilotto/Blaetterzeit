/**
 * Vorherrschende Farbe eines Buchrückens für „Nach Farbe“ (REQ-145). Die Auswertung der Pixel ist reine Logik;
 * das Lesen der Pixel braucht ein Canvas (in der Testumgebung jsdom nicht vorhanden → keine Farbe).
 */
import { bildLaden, canvasVerfuegbar } from '@/bild/bildverarbeitung';

/** Kantenlänge, auf die das Bild vor der Auswertung verkleinert wird. */
const PROBE_KANTE = 32;
/** Bits je Farbkanal für die Häufigkeitszählung (4 → 16 Stufen je Kanal). */
const STUFEN_BITS = 4;

const hex2 = (n: number): string => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, '0');
export const rgbZuHex = (r: number, g: number, b: number): string => `#${hex2(r)}${hex2(g)}${hex2(b)}`;

/**
 * Vorherrschende Farbe aus RGBA-Pixeln: die häufigste Farbstufe (fast durchsichtige Pixel zählen nicht), als
 * Mittelwert der Pixel dieser Stufe. Keine Pixel → undefined.
 */
export function vorherrschendeFarbe(rgba: ArrayLike<number>): string | undefined {
  const schiebe = 8 - STUFEN_BITS;
  const eimer = new Map<number, { n: number; r: number; g: number; b: number }>();
  for (let i = 0; i + 3 < rgba.length; i += 4) {
    if (rgba[i + 3] < 128) continue;
    const r = rgba[i];
    const g = rgba[i + 1];
    const b = rgba[i + 2];
    const k = ((r >> schiebe) << (2 * STUFEN_BITS)) | ((g >> schiebe) << STUFEN_BITS) | (b >> schiebe);
    const e = eimer.get(k) ?? { n: 0, r: 0, g: 0, b: 0 };
    e.n++;
    e.r += r;
    e.g += g;
    e.b += b;
    eimer.set(k, e);
  }
  let best: { n: number; r: number; g: number; b: number } | undefined;
  for (const e of eimer.values()) if (!best || e.n > best.n) best = e;
  return best ? rgbZuHex(best.r / best.n, best.g / best.n, best.b / best.n) : undefined;
}

/** CSS-Farbe (Hex-Kurzform, Hex-Langform, rgb-Funktion) → Hex-Langform in Kleinbuchstaben; sonst undefined. */
export function cssFarbeZuHex(wert: string | undefined): string | undefined {
  const w = (wert ?? '').trim();
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(w)) return w.length === 4 ? `#${[...w.slice(1)].map((c) => c + c).join('')}`.toLowerCase() : w.toLowerCase();
  const m = /^rgba?\(\s*(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)/i.exec(w);
  return m ? rgbZuHex(Number(m[1]), Number(m[2]), Number(m[3])) : undefined;
}

/** Wert einer Farbrolle im Dokument auflösen (z. B. `var(--bz-farbe-primaer)` → „#rrggbb“). */
export function farbrolleAufloesen(ausdruck: string): string | undefined {
  const m = /^var\((--[^,)]+)/.exec(ausdruck.trim());
  if (!m) return cssFarbeZuHex(ausdruck);
  if (typeof document === 'undefined' || typeof getComputedStyle === 'undefined') return undefined;
  return cssFarbeZuHex(getComputedStyle(document.documentElement).getPropertyValue(m[1]));
}

/** Vorherrschende Farbe eines Bildes (Data-URL bzw. URL); ohne Canvas oder bei Fehlern undefined. */
export async function farbeAusBild(url: string): Promise<string | undefined> {
  if (!canvasVerfuegbar()) return undefined;
  try {
    const img = await bildLaden(url);
    const c = document.createElement('canvas');
    c.width = PROBE_KANTE;
    c.height = PROBE_KANTE;
    const ctx = c.getContext('2d');
    if (!ctx) return undefined;
    ctx.drawImage(img, 0, 0, PROBE_KANTE, PROBE_KANTE);
    return vorherrschendeFarbe(ctx.getImageData(0, 0, PROBE_KANTE, PROBE_KANTE).data);
  } catch {
    return undefined;
  }
}
