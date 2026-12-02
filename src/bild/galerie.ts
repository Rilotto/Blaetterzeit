// REQ-129: Frontcover in die Galerie des Handys speichern.
// Android-App: natives Capacitor-Plugin „CoverGalerie“ (android/.../CoverGaleriePlugin.java) legt das Bild über
// MediaStore im Album „Blätterzeit“ ab (bis Android 9 mit Speicher-Berechtigung). Web-Build: Download der Bilddatei
// (Auslegung REQ-129).
import { Capacitor, registerPlugin } from '@capacitor/core';

/** Album in der Galerie (REQ-129, Auslegung). */
export const GALERIE_ALBUM = 'Blätterzeit';
export const GALERIE_GESPEICHERT = 'Cover in der Galerie gespeichert';
export const GALERIE_FEHLER = 'Cover konnte nicht gespeichert werden';

/** Schnittstelle zur Galerie; in Tests ersetzbar. */
export interface GalerieSpeicher {
  /** Speichert das Bild (Data-URL) unverändert als neue Datei; schlägt bei verweigertem Zugriff oder Fehler fehl. */
  speichern(bild: string, dateiname: string): Promise<void>;
}

/** Bestandteile einer base64-Data-URL; andere Angaben → undefined. */
export function dataUrlTeile(bild: string): { mime: string; daten: string } | undefined {
  const m = /^data:(image\/[a-z0-9.+-]+)(?:;[^,;]*)*;base64,(.+)$/is.exec(bild.trim());
  return m ? { mime: m[1].toLowerCase(), daten: m[2] } : undefined;
}

const ENDUNG: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };

/** Dateiname mit passender Endung, z. B. „blaetterzeit-cover-fourth-wing-20261130-142501.jpg“. */
export function coverDateiname(titel: string | undefined, mime: string, jetzt: Date = new Date()): string {
  const teil = (titel ?? '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ß/g, 'ss')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  const z = (n: number) => String(n).padStart(2, '0');
  const stempel = `${jetzt.getFullYear()}${z(jetzt.getMonth() + 1)}${z(jetzt.getDate())}-${z(jetzt.getHours())}${z(jetzt.getMinutes())}${z(jetzt.getSeconds())}`;
  return `blaetterzeit-cover${teil ? `-${teil}` : ''}-${stempel}.${ENDUNG[mime] ?? 'jpg'}`;
}

interface CoverGaleriePlugin {
  speichern(optionen: { daten: string; mime: string; dateiname: string; album: string }): Promise<void>;
}

/** Android-App: natives Plugin (MediaStore, Album „Blätterzeit“). */
export function nativerGalerieSpeicher(): GalerieSpeicher {
  const plugin = registerPlugin<CoverGaleriePlugin>('CoverGalerie');
  return {
    async speichern(bild, dateiname) {
      const teile = dataUrlTeile(bild);
      if (!teile) throw new Error('Kein Bild');
      await plugin.speichern({ ...teile, dateiname, album: GALERIE_ALBUM });
    },
  };
}

/** Web-Build: Bild als Datei herunterladen. */
export const webGalerieSpeicher: GalerieSpeicher = {
  async speichern(bild, dateiname) {
    if (!dataUrlTeile(bild)) throw new Error('Kein Bild');
    const a = document.createElement('a');
    a.href = bild;
    a.download = dateiname;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    try {
      a.click();
    } finally {
      a.remove();
    }
  },
};

let standard: GalerieSpeicher | undefined;
/** Galerie der laufenden Plattform. */
export function standardGalerieSpeicher(): GalerieSpeicher {
  standard ??= Capacitor.isNativePlatform() ? nativerGalerieSpeicher() : webGalerieSpeicher;
  return standard;
}

/**
 * Speichert das Frontcover (REQ-129): Ergebnis ist der kurz anzuzeigende Hinweis. Das Buch und sein Cover bleiben
 * unverändert; Fehler (z. B. verweigerter Zugriff) ergeben nur den Fehlerhinweis.
 */
export async function coverInGalerieSpeichern(
  galerie: GalerieSpeicher,
  cover: string | undefined,
  titel: string | undefined,
  jetzt: Date = new Date(),
): Promise<string> {
  const teile = cover ? dataUrlTeile(cover) : undefined;
  if (!cover || !teile) return GALERIE_FEHLER;
  try {
    await galerie.speichern(cover, coverDateiname(titel, teile.mime, jetzt));
    return GALERIE_GESPEICHERT;
  } catch (fehler) {
    console.warn('Cover nicht in der Galerie gespeichert:', fehler);
    return GALERIE_FEHLER;
  }
}
