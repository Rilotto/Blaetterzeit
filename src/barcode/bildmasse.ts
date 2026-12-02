// Pixelmaße eines geladenen Coverbildes (Data-URL) für die Qualitätsordnung (REQ-130). Liest nur den Dateikopf
// (PNG, JPEG, GIF, WebP), damit es ohne DOM-Bilddekodierung funktioniert (Tests, Hintergrund).

export interface Pixelmasse {
  breite: number;
  hoehe: number;
}

/** Bytes einer base64-Data-URL; nicht lesbar → undefined. */
export function dataUrlBytes(dataUrl: string): Uint8Array | undefined {
  const m = /^data:[^,]*;base64,(.*)$/s.exec(dataUrl);
  if (!m) return undefined;
  try {
    const bin = atob(m[1].replace(/\s+/g, ''));
    const b = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
    return b;
  } catch {
    return undefined;
  }
}

const u16be = (b: Uint8Array, i: number) => (b[i] << 8) | b[i + 1];
const u16le = (b: Uint8Array, i: number) => b[i] | (b[i + 1] << 8);
const u24le = (b: Uint8Array, i: number) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16);
const u32be = (b: Uint8Array, i: number) => ((b[i] << 24) >>> 0) + ((b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]);
const ascii = (b: Uint8Array, i: number, n: number) => String.fromCharCode(...b.subarray(i, i + n));

/** Breite und Höhe aus dem Dateikopf; unbekanntes oder kaputtes Format → undefined. */
export function bildMasseAusBytes(b: Uint8Array): Pixelmasse | undefined {
  const gueltig = (breite: number, hoehe: number) => (breite > 0 && hoehe > 0 ? { breite, hoehe } : undefined);
  // PNG: Signatur, IHDR ab Byte 16
  if (b.length >= 24 && b[0] === 0x89 && ascii(b, 1, 3) === 'PNG') return gueltig(u32be(b, 16), u32be(b, 20));
  // GIF
  if (b.length >= 10 && ascii(b, 0, 3) === 'GIF') return gueltig(u16le(b, 6), u16le(b, 8));
  // WebP
  if (b.length >= 30 && ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WEBP') {
    const art = ascii(b, 12, 4);
    if (art === 'VP8X') return gueltig(u24le(b, 24) + 1, u24le(b, 27) + 1);
    if (art === 'VP8 ') return gueltig(u16le(b, 26) & 0x3fff, u16le(b, 28) & 0x3fff);
    if (art === 'VP8L') {
      const bits = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24);
      return gueltig((bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1);
    }
    return undefined;
  }
  // JPEG: Segmente bis zum SOF-Marker
  if (b.length >= 4 && b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) return undefined;
      const marker = b[i + 1];
      if (marker === 0xff) {
        i++;
        continue;
      }
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
        i += 2;
        continue;
      }
      const laenge = u16be(b, i + 2);
      const sof = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
      if (sof) return gueltig(u16be(b, i + 7), u16be(b, i + 5));
      if (laenge < 2) return undefined;
      i += 2 + laenge;
    }
  }
  return undefined;
}

/** Pixelmaße eines Bildes als Data-URL; nicht bestimmbar → undefined. */
export function bildMasse(dataUrl: string): Pixelmasse | undefined {
  const b = dataUrlBytes(dataUrl);
  return b ? bildMasseAusBytes(b) : undefined;
}

/** Bildfläche in Pixeln (REQ-130: Maß der Qualität); nicht bestimmbar → 0. */
export function bildFlaeche(dataUrl: string): number {
  const m = bildMasse(dataUrl);
  return m ? m.breite * m.hoehe : 0;
}
