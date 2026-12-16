/**
 * Darstellung der Buchfarbe (REQ-163) für alle Flächen ohne Foto: gesetzte Buchfarbe samt Kontrastfarbe für Schrift
 * und Herz-Icon; ohne gesetzte Farbe `undefined` (dann gilt an jeder Stelle die bisherige Farbe des Farbdesigns).
 */
import { istBuchfarbe, kontrastArt } from '@/domain/buchfarbe';
import { BUCHFARBE_KONTRAST_GRENZE, buchfarbeKontrastFarben } from '@/theme';

export interface BuchfarbeAnzeige {
  /** Fläche in der Buchfarbe „#RRGGBB“. */
  flaeche: string;
  /** Kontrastfarbe für Titel und Herz-Icon (hell auf dunkler, dunkel auf heller Buchfarbe). */
  kontrast: string;
}

export function buchfarbeAnzeige(buchfarbe: string | undefined): BuchfarbeAnzeige | undefined {
  if (!istBuchfarbe(buchfarbe)) return undefined;
  return { flaeche: buchfarbe, kontrast: buchfarbeKontrastFarben[kontrastArt(buchfarbe, BUCHFARBE_KONTRAST_GRENZE)].wert };
}

/** Data-Attribute für Tests: `data-buchfarbe="#RRGGBB"` bzw. nichts bei „Standard“. */
export const buchfarbeAttr = (buchfarbe: string | undefined): Record<string, string> =>
  istBuchfarbe(buchfarbe) ? { 'data-buchfarbe': buchfarbe } : {};
