import type { Buch } from './buch';
import type { Zugehoerigkeit } from './listen';

/** Bücher einer Liste in der Reihenfolge ihrer Bandnummer; ohne Nummer am Ende. */
function buecherVon(listeId: string, zug: readonly Zugehoerigkeit[], buecher: readonly Buch[]): Buch[] {
  const ids = new Set(zug.filter((z) => z.listeId === listeId).map((z) => z.buchId));
  return buecher.filter((b) => ids.has(b.id)).sort((a, b) => (a.bandnummer ?? Infinity) - (b.bandnummer ?? Infinity) || a.titel.localeCompare(b.titel, 'de'));
}

/** Gelesene und alle Bücher einer Saga bzw. Sammlung (REQ-206). */
export function sagaStand(listeId: string, zug: readonly Zugehoerigkeit[], buecher: readonly Buch[]): { gelesen: number; gesamt: number } {
  const eigene = buecherVon(listeId, zug, buecher);
  return { gelesen: eigene.filter((b) => b.status === 'gelesen').length, gesamt: eigene.length };
}

/** Cover des ersten Bandes einer Saga; `undefined`, wenn er keines hat (REQ-206). */
export function titelbildDerSaga(listeId: string, zug: readonly Zugehoerigkeit[], buecher: readonly Buch[], frontcover: Record<string, string>): string | undefined {
  const [erster] = buecherVon(listeId, zug, buecher);
  return erster && (frontcover[erster.id] ?? erster.cover);
}
