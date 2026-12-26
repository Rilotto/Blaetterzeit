import type { Karte } from '@/domain/figuren';

/** Zeitpunkt einer neuen Karte: jetzt, mindestens aber nach der jüngsten vorhandenen, damit die Reihenfolge eindeutig ist. */
export function naechsterZeitpunkt(karten: readonly Karte[], jetzt: Date): string {
  return new Date(karten.reduce((ms, k) => Math.max(ms, Date.parse(k.angelegtAm) + 1), jetzt.getTime())).toISOString();
}
