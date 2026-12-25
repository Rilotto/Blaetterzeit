/** Wunschliste (REQ-179): Bücher mit Lesestatus *Wunschliste* und ihre Sortierung. Reine Fachlogik. */
import { istZeitpunkt, LESESTATUS, type Buch } from './buch';
import { alphabetisch } from './uebersicht';

export { wunschZeitpunktSetzen } from './buch';

/** Name der Wunschliste (Startseite, Pille, Übersicht) = Bezeichnung des Lesestatus (REQ-008 AK-5). */
export const WUNSCHLISTE_NAME: string = LESESTATUS.find((s) => s.id === 'wunschliste')!.bezeichnung;

export type WunschSortierung = 'az' | 'neueste';

/** Wählbare Sortierungen in Anzeigereihenfolge. */
export const WUNSCH_SORTIERUNGEN: readonly { id: WunschSortierung; name: string }[] = [
  { id: 'az', name: 'A–Z' },
  { id: 'neueste', name: 'Neueste zuerst' },
];

export const STANDARD_WUNSCH_SORTIERUNG: WunschSortierung = 'neueste';

export const istWunschSortierung = (wert: unknown): wert is WunschSortierung => WUNSCH_SORTIERUNGEN.some((s) => s.id === wert);

export const wunschSortierungName = (s: WunschSortierung): string => WUNSCH_SORTIERUNGEN.find((x) => x.id === s)?.name ?? '';

/** Hinweis der leeren Wunschliste (Startseite und Übersicht). */
export const WUNSCHLISTE_LEER = 'Du hast aktuell keine Bücher auf deiner Wunschliste';

/** Alle Bücher der Wunschliste in unveränderter Reihenfolge, ohne Begrenzung der Anzahl. */
export const wunschbuecher = (buecher: readonly Buch[]): Buch[] => buecher.filter((b) => b.status === 'wunschliste');

/**
 * Sortiert Wunschbücher; Eingabe in Anlagereihenfolge. „Neueste zuerst“: nach Zeitpunkt absteigend, gleicher Zeitpunkt
 * A–Z; dahinter Bücher ohne Zeitpunkt, das zuletzt angelegte zuerst (REQ-179, AK-6).
 */
export function wunschlisteSortiert(buecher: readonly Buch[], sortierung: WunschSortierung): Buch[] {
  if (sortierung === 'az') return alphabetisch(buecher);
  const zeit = (b: Buch) => Date.parse(b.wunschlisteSeit ?? '');
  const mit = alphabetisch(buecher.filter((b) => istZeitpunkt(b.wunschlisteSeit))).sort((a, b) => zeit(b) - zeit(a));
  return [...mit, ...buecher.filter((b) => !istZeitpunkt(b.wunschlisteSeit)).reverse()];
}
