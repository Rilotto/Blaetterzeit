// Maße eines Buches im Regal in cm (REQ-131): hinterlegte Maße (REQ-072), sonst Standardmaße seines Formats
// (REQ-077). E-Books und Hörbücher stehen im Taschenbuchformat (Auslegung, wie REQ-124).
import { vollstaendigeMasse } from '@/buchdetails/masse';
import type { Buch } from '@/domain/buch';
import type { BuchMasseCm, MasseVon } from './logik';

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
