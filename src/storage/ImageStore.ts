import type { Ecken } from '../bild/entzerren';

/**
 * Speicher-Schnittstelle für die Bilder eines Buches (ADR-0002, REQ-019).
 * UI und Fachlogik sprechen NUR mit dieser Schnittstelle.
 *
 * Implementierungen:
 *  - InMemoryImageStore    (Tests, Rückfall)
 *  - IndexedDbImageStore   (Web/Prototyp)
 *  - GeraeteImageStore     (Android-APK: Bilddateien + SQLite-Zuordnung)
 *
 * Jede Implementierung MUSS tests/contract/imageStore.contract.ts bestehen.
 */

/** Die Bereiche der Buchdarstellung (REQ-014) samt Rückseite (REQ-168). */
export const BILDBEREICHE = ['ruecken', 'cover', 'schnitt', 'rueckseite'] as const;
export type Bildbereich = (typeof BILDBEREICHE)[number];

export function istBildbereich(wert: unknown): wert is Bildbereich {
  return BILDBEREICHE.includes(wert as Bildbereich);
}

/** Ausgangsbild eines hinterlegten Bildes (REQ-169), aus dem es nach einer Maßänderung neu entsteht. */
export interface Bildvorlage {
  /** Bild vor dem Zuschnitt (Data-URL). */
  bild: string;
  /** Im Zuschnitt gesetzte Eckpunkte (normiert 0…1); ohne Ecken wird mittig zugeschnitten (Online-Cover). */
  ecken?: Ecken;
}

export interface ImageStore {
  /** Bild (Data-URL) des Bereichs, `undefined`, wenn keins hinterlegt ist. */
  get(buchId: string, bereich: Bildbereich): Promise<string | undefined>;
  /**
   * Hinterlegt ein Bild; ein vorhandenes Bild des Bereichs wird ersetzt. `vorlage` ersetzt die bisherige Vorlage,
   * ohne Angabe wird eine vorhandene entfernt, `'behalten'` lässt sie stehen (REQ-169).
   */
  put(buchId: string, bereich: Bildbereich, dataUrl: string, vorlage?: Bildvorlage | 'behalten'): Promise<void>;
  /** Vorlage des Bereichs, `undefined`, wenn keine hinterlegt ist (z. B. Bilder von vor 0.18.2). */
  getVorlage(buchId: string, bereich: Bildbereich): Promise<Bildvorlage | undefined>;
  /** Entfernt Bild und Vorlage des Bereichs (ohne Fehler, wenn keins hinterlegt ist). */
  remove(buchId: string, bereich: Bildbereich): Promise<void>;
}
