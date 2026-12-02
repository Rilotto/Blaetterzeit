// Maße eines Buches im Regal in cm (REQ-131): hinterlegte Maße (REQ-072), sonst Standardmaße seines Formats
// (REQ-077). E-Books und Hörbücher stehen im Taschenbuchformat (Auslegung, wie REQ-124).
import { vollstaendigeMasse } from '@/buchdetails/masse';
import type { Buch } from '@/domain/buch';
import type { BuchMasseCm, MassFeld, MasseVon } from './logik';

export function regalBuchMasseCm(buch: Pick<Buch, 'format' | 'unterformat' | 'seitenanzahl' | 'breiteMm' | 'hoeheMm' | 'dickeMm'>): BuchMasseCm {
  const quelle =
    buch.format === 'ebook' || buch.format === 'hoerbuch' ? { format: buch.format, seitenanzahl: buch.seitenanzahl } : buch;
  const m = vollstaendigeMasse(quelle);
  return { breite: m.breite / 10, hoehe: m.hoehe / 10, dicke: Math.max(0.1, m.dicke / 10) };
}

/** Maßfunktion für die Regal-Logik aus einer Buchliste; unbekannte Bücher erhalten Taschenbuchmaße. */
export function masseAusBuechern(buecher: readonly Buch[]): MasseVon {
  const cache = new Map<string, BuchMasseCm>();
  for (const b of buecher) cache.set(b.id, regalBuchMasseCm(b));
  const rueckfall = regalBuchMasseCm({});
  return (id) => cache.get(id) ?? rueckfall;
}

const FELD_MM = { breite: 'breiteMm', hoehe: 'hoeheMm', dicke: 'dickeMm' } as const;

/** Buch mit genau einem geänderten Maß in cm (REQ-142: nur das geänderte Maß wird hinterlegt, in mm). */
export function buchMitMass(buch: Buch, feld: MassFeld, cm: number): Buch {
  return { ...buch, [FELD_MM[feld]]: Math.round(cm * 10) };
}

/** Hinterlegte Maße wie in `vorher` (nicht hinterlegt bleibt nicht hinterlegt, REQ-142 „✕“). */
export function masseWieVorher(buch: Buch, vorher: Pick<Buch, 'breiteMm' | 'hoeheMm' | 'dickeMm'>): Buch {
  const neu: Buch = { ...buch };
  for (const k of ['breiteMm', 'hoeheMm', 'dickeMm'] as const) {
    if (vorher[k] === undefined) delete neu[k];
    else neu[k] = vorher[k];
  }
  return neu;
}

/** Gleiche hinterlegte Maße? */
export const masseGleich = (a: Pick<Buch, 'breiteMm' | 'hoeheMm' | 'dickeMm'>, b: Pick<Buch, 'breiteMm' | 'hoeheMm' | 'dickeMm'>): boolean =>
  a.breiteMm === b.breiteMm && a.hoeheMm === b.hoeheMm && a.dickeMm === b.dickeMm;
