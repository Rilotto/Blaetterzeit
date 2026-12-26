// Verbindung der reinen Bildfunktionen (entzerren.ts) mit Canvas/Browser.
import { begrenzungsfaktor, entzerren, zielgroesse, type Ecken } from './entzerren';
import { ausschnittNoetig, mittigerAusschnitt } from './mittigerAusschnitt';

/** Längste Bildseite in Pixeln, auf die Bilder vor der Verarbeitung begrenzt werden. */
export const MAX_KANTE = 2000;
const JPEG_QUALITAET = 0.9;

let verfuegbar: boolean | undefined;

/** Gibt es ein 2D-Canvas? (In der Testumgebung jsdom nicht.) */
export function canvasVerfuegbar(): boolean {
  if (verfuegbar === undefined) {
    try {
      verfuegbar =
        typeof document !== 'undefined' &&
        !/jsdom/i.test(typeof navigator === 'undefined' ? '' : navigator.userAgent) &&
        document.createElement('canvas').getContext('2d') !== null;
    } catch {
      verfuegbar = false;
    }
  }
  return verfuegbar;
}

export function bildLaden(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Bild lässt sich nicht laden'));
    img.src = src;
  });
}

function leinwand(breite: number, hoehe: number) {
  const c = document.createElement('canvas');
  c.width = breite;
  c.height = hoehe;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('Canvas nicht verfügbar');
  return { c, ctx };
}

/** Begrenzt ein Bild auf höchstens MAX_KANTE Pixel (längste Seite) und liefert eine JPEG-Data-URL. */
export async function bildBegrenzen(dataUrl: string, maxKante = MAX_KANTE): Promise<string> {
  if (!canvasVerfuegbar()) return dataUrl;
  const img = await bildLaden(dataUrl);
  const f = begrenzungsfaktor(img.naturalWidth, img.naturalHeight, maxKante);
  const { c, ctx } = leinwand(Math.round(img.naturalWidth * f), Math.round(img.naturalHeight * f));
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', JPEG_QUALITAET);
}

/**
 * Ausgangsbild eines Zuschnitts (REQ-169): höchstens MAX_KANTE Pixel. Kleinere Bilder bleiben unverändert (keine
 * erneute JPEG-Kompression), ebenso nicht ladbare.
 */
export async function ausgangsbild(dataUrl: string): Promise<string> {
  if (!canvasVerfuegbar()) return dataUrl;
  try {
    const img = await bildLaden(dataUrl);
    return begrenzungsfaktor(img.naturalWidth, img.naturalHeight, MAX_KANTE) < 1 ? await bildBegrenzen(dataUrl) : dataUrl;
  } catch {
    return dataUrl;
  }
}

/**
 * Zuschnitt bestätigen (REQ-017): Inhalt zwischen den vier Ecken (normiert 0…1) geradeziehen,
 * im Seitenverhältnis des Zielbereichs (Breite/Höhe). Ohne Canvas (Testumgebung) bleibt das Bild unverändert.
 */
export async function zuschneiden(dataUrl: string, eckenNormiert: Ecken, seitenverhaeltnis: number): Promise<string> {
  if (!canvasVerfuegbar()) return dataUrl;
  const img = await bildLaden(dataUrl);
  const f = begrenzungsfaktor(img.naturalWidth, img.naturalHeight, MAX_KANTE);
  const breite = Math.max(1, Math.round(img.naturalWidth * f));
  const hoehe = Math.max(1, Math.round(img.naturalHeight * f));
  const quelle = leinwand(breite, hoehe);
  quelle.ctx.drawImage(img, 0, 0, breite, hoehe);
  const pixel = quelle.ctx.getImageData(0, 0, breite, hoehe);
  const ecken = eckenNormiert.map((p) => ({ x: p.x * breite, y: p.y * hoehe })) as unknown as Ecken;
  const ziel = zielgroesse(ecken, seitenverhaeltnis, MAX_KANTE);
  const ergebnis = entzerren({ breite, hoehe, daten: pixel.data }, ecken, ziel);
  const aus = leinwand(ergebnis.breite, ergebnis.hoehe);
  const bild = aus.ctx.createImageData(ergebnis.breite, ergebnis.hoehe);
  bild.data.set(ergebnis.daten);
  aus.ctx.putImageData(bild, 0, 0);
  return aus.c.toDataURL('image/jpeg', JPEG_QUALITAET);
}

/**
 * Achsenparalleler Ausschnitt zwischen den Ecken (normiert 0…1), längste Seite höchstens `maxKante` Pixel (REQ-191).
 * Durchsichtige Bereiche bleiben. Ohne Canvas (Testumgebung) bleibt das Bild unverändert.
 */
export async function ausschneiden(dataUrl: string, [links, , rechts]: Ecken, seitenverhaeltnis: number, maxKante: number): Promise<string> {
  if (!canvasVerfuegbar()) return dataUrl;
  const img = await bildLaden(dataUrl);
  const b = Math.max(1, (rechts.x - links.x) * img.naturalWidth);
  const h = Math.max(1, (rechts.y - links.y) * img.naturalHeight);
  const hoehe = h * begrenzungsfaktor(h * seitenverhaeltnis, h, maxKante);
  const { c, ctx } = leinwand(Math.max(1, Math.round(hoehe * seitenverhaeltnis)), Math.max(1, Math.round(hoehe)));
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, links.x * img.naturalWidth, links.y * img.naturalHeight, b, h, 0, 0, c.width, c.height);
  return c.toDataURL('image/webp', JPEG_QUALITAET);
}

/**
 * Mittiger Zuschnitt auf ein Seitenverhältnis (REQ-115): größtmöglicher mittiger Ausschnitt, unverzerrt,
 * ohne Ränder. Passt das Bild bereits, kommt es unverändert zurück (AK-2). Ohne Canvas (Testumgebung)
 * bleibt das Bild unverändert.
 */
export async function mittigZuschneiden(dataUrl: string, seitenverhaeltnis: number): Promise<string> {
  if (!canvasVerfuegbar()) return dataUrl;
  const img = await bildLaden(dataUrl);
  const a = mittigerAusschnitt(img.naturalWidth, img.naturalHeight, seitenverhaeltnis);
  if (!ausschnittNoetig(a, img.naturalWidth, img.naturalHeight)) return dataUrl;
  const f = begrenzungsfaktor(a.breite, a.hoehe, MAX_KANTE);
  const { c, ctx } = leinwand(Math.max(1, Math.round(a.breite * f)), Math.max(1, Math.round(a.hoehe * f)));
  ctx.drawImage(img, a.x, a.y, a.breite, a.hoehe, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', JPEG_QUALITAET);
}

/**
 * Verkleinert ein Bild auf höchstens `maxKante` Pixel (längste Seite), auf Wunsch mittig quadratisch zugeschnitten
 * (REQ-182). Durchsichtige Bereiche bleiben: Ausgabe als WebP (ohne Unterstützung liefert der Browser PNG). Passende
 * PNG- und WebP-Bilder kommen unverändert zurück. Ohne Canvas (Testumgebung) bleibt das Bild unverändert.
 */
export async function bildVerkleinern(dataUrl: string, maxKante: number, quadratisch = false): Promise<string> {
  if (!canvasVerfuegbar()) return dataUrl;
  const img = await bildLaden(dataUrl);
  const [b, h] = [img.naturalWidth, img.naturalHeight];
  if (!(b > 0 && h > 0)) throw new Error('Bild ohne Größe');
  const a = quadratisch ? mittigerAusschnitt(b, h, 1) : { x: 0, y: 0, breite: b, hoehe: h };
  const f = begrenzungsfaktor(a.breite, a.hoehe, maxKante);
  if (f === 1 && /^data:image\/(png|webp)[;,]/i.test(dataUrl) && !(quadratisch && ausschnittNoetig(a, b, h))) return dataUrl;
  const { c, ctx } = leinwand(Math.max(1, Math.round(a.breite * f)), Math.max(1, Math.round(a.hoehe * f)));
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, a.x, a.y, a.breite, a.hoehe, 0, 0, c.width, c.height);
  return c.toDataURL('image/webp', JPEG_QUALITAET);
}
