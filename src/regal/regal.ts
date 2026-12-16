// Regalbrett (REQ-124, REQ-125): Maße der Bücher auf dem Brett und gewählte Variante „Bücherziel“.
// Reine Logik ohne UI; Speicher nur über die Repository-Schnittstelle (ADR-0002).
import { STANDARD_MASSE_MM, vollstaendigeMasse } from '@/buchdetails/masse';
import type { Buch } from '@/domain/buch';
import type { EinstellungRepository } from '@/storage';

/** Varianten des Regalbretts „Bücherziel“ in der Reihenfolge des Fensters (REQ-125). */
/** „ohne“: Brett ohne Wandwinkel (REQ-153). */
export type RegalVariante = 'schlicht' | 'filigran' | 'ohne';
export const REGAL_VARIANTEN: readonly RegalVariante[] = ['schlicht', 'filigran', 'ohne'];
export const REGAL_VARIANTEN_NAMEN: Readonly<Record<RegalVariante, string>> = { schlicht: 'Schlicht', filigran: 'Filigran', ohne: 'Ohne Halterung' };
/** Ohne gespeicherte Wahl (REQ-125). */
export const STANDARD_REGAL_VARIANTE: RegalVariante = 'schlicht';
/** Schlüssel im Einstellungsspeicher. */
export const REGAL_SCHLUESSEL = 'regalBuecherziel' as const;

/** Gespeicherten Wert prüfen: unbekannt bzw. fehlend → „Schlicht“. */
export const gueltigeRegalVariante = (wert: string | undefined): RegalVariante =>
  REGAL_VARIANTEN.find((v) => v === wert) ?? STANDARD_REGAL_VARIANTE;

/** Gewählte Variante lesen; Lesefehler ergeben die Voreinstellung. */
export async function regalVarianteLaden(einstellungen: EinstellungRepository): Promise<RegalVariante> {
  try {
    return gueltigeRegalVariante(await einstellungen.lesen(REGAL_SCHLUESSEL));
  } catch {
    return STANDARD_REGAL_VARIANTE;
  }
}

/** Variante dauerhaft speichern (REQ-125, AK-5). */
export const regalVarianteSpeichern = (einstellungen: EinstellungRepository, v: RegalVariante): Promise<void> =>
  einstellungen.speichern(REGAL_SCHLUESSEL, v);

/**
 * Breite und Höhe eines Buches auf dem Brett in mm (REQ-124, AK-3): hinterlegte Maße, sonst Standardmaße seines
 * Formats (REQ-077). E-Books und Hörbücher stehen immer im Taschenbuchformat (**Auslegung**: auch mit hinterlegten
 * Maßen, weil sie kein gedrucktes Buch sind).
 */
export function regalMasseMm(buch: Pick<Buch, 'format' | 'unterformat' | 'seitenanzahl' | 'breiteMm' | 'hoeheMm' | 'dickeMm'>): {
  breite: number;
  hoehe: number;
} {
  if (buch.format === 'ebook' || buch.format === 'hoerbuch') {
    const t = STANDARD_MASSE_MM.taschenbuch;
    return { breite: t.breite, hoehe: t.hoehe };
  }
  const v = vollstaendigeMasse(buch);
  return { breite: v.breite, hoehe: v.hoehe };
}

/** Maßstab auf der Kachel: px je mm (ein Taschenbuch 120 × 190 mm wird 48 × 76 px). */
export const REGAL_PX_JE_MM = 0.4;
/** Größte Buchhöhe auf der Kachel in px; höhere Bücher verkleinern den gemeinsamen Maßstab. */
export const REGAL_MAX_HOEHE_PX = 104;

/** Gemeinsamer Maßstab (px je mm) für alle Bücher eines Bretts (REQ-124, AK-3). */
export function regalMassstab(hoehenMm: readonly number[], pxJeMm: number = REGAL_PX_JE_MM, maxHoehePx: number = REGAL_MAX_HOEHE_PX): number {
  const groesste = Math.max(0, ...hoehenMm);
  return groesste * pxJeMm > maxHoehePx ? maxHoehePx / groesste : pxJeMm;
}

/** Ein Buch auf dem Brett in px. */
export interface RegalBuch {
  id: string;
  titel: string;
  /** Frontcover; ohne Cover der Cover-Platzhalter (REQ-020). */
  cover?: string;
  breiteMm: number;
  hoeheMm: number;
  breitePx: number;
  hoehePx: number;
  /** Hörbuch: Antippen öffnet die Buchdetails statt der 3D-Ansicht (REQ-124, AK-8). */
  hoerbuch: boolean;
  /** Buchfarbe (REQ-163) für den Cover-Platzhalter; fehlend = „Standard“. */
  buchfarbe?: string;
}

/** Bücher in px mit gemeinsamem Maßstab; die Reihenfolge bestimmt der Aufrufer (`gelesenSortiert`). */
export function regalBuecher(
  buecher: readonly Buch[],
  cover: Readonly<Record<string, string>> = {},
  pxJeMm: number = REGAL_PX_JE_MM,
  maxHoehePx: number = REGAL_MAX_HOEHE_PX,
): RegalBuch[] {
  const masse = buecher.map((b) => regalMasseMm(b));
  const f = regalMassstab(
    masse.map((m) => m.hoehe),
    pxJeMm,
    maxHoehePx,
  );
  return buecher.map((b, i) => ({
    id: b.id,
    titel: b.titel,
    cover: cover[b.id] ?? b.cover,
    breiteMm: masse[i].breite,
    hoeheMm: masse[i].hoehe,
    breitePx: masse[i].breite * f,
    hoehePx: masse[i].hoehe * f,
    hoerbuch: b.format === 'hoerbuch',
    ...(b.buchfarbe ? { buchfarbe: b.buchfarbe } : {}),
  }));
}
