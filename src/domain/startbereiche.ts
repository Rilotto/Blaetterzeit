/**
 * Bereiche der Startseite unter dem Kopf (REQ-178). Einzige Stelle, an der sie festgelegt werden: Reihenfolge der
 * Liste = Standardreihenfolge. Ein neuer Bereich braucht nur einen Eintrag hier und seine Darstellung in
 * src/start/StartAnsicht.tsx (`darstellungen`, vom Typ erzwungen); das Blatt „Deine Startseite“ folgt der Liste.
 * „Gerade am Lesen“ heißt wie der passende Filter; dessen Name steht nur in der Filterkonfiguration (REQ-007 AK-7).
 */
import { geradeAmLesenTitel } from '@/buecher/filterKonfiguration';
import { WUNSCHLISTE_NAME } from './wunschliste';

const BEREICHE = [
  { id: 'lesen', name: geradeAmLesenTitel },
  { id: 'wunschliste', name: WUNSCHLISTE_NAME },
  { id: 'woche', name: 'Diese Woche' },
  { id: 'jahresziel', name: 'Jahresziel' },
  { id: 'bingo', name: 'Bingo' },
  { id: 'zitat', name: 'Zitat des Tages' },
] as const;

export type StartbereichId = (typeof BEREICHE)[number]['id'];

export interface Startbereich {
  /** Stabile technische ID (Schlüssel der gespeicherten Auswahl und Reihenfolge, = data-start-abschnitt). */
  id: StartbereichId;
  name: string;
}

export const STARTBEREICHE: readonly Startbereich[] = BEREICHE;

/**
 * IDs aller Bereiche in der gespeicherten Reihenfolge. Unbekannte und doppelte Kennungen fallen weg; ein Bereich ohne
 * gespeicherten Platz steht hinter seinem Vorgänger der Standardreihenfolge (REQ-178, AK-8).
 */
export function startbereicheOrdnen(gespeichert: readonly string[] | undefined): StartbereichId[] {
  const standard = STARTBEREICHE.map((b) => b.id);
  const ergebnis = [...new Set(gespeichert ?? [])].filter((id): id is StartbereichId => (standard as string[]).includes(id));
  standard.forEach((id, i) => {
    if (!ergebnis.includes(id)) ergebnis.splice(i === 0 ? 0 : ergebnis.indexOf(standard[i - 1]) + 1, 0, id);
  });
  return ergebnis;
}

/** Sichtbare Bereiche in ihrer Reihenfolge; wären alle ausgeblendet, gelten alle als sichtbar (mindestens einer). */
export function sichtbareStartbereiche(reihenfolge: readonly StartbereichId[], ausgeblendet: readonly string[]): StartbereichId[] {
  const sichtbar = reihenfolge.filter((id) => !ausgeblendet.includes(id));
  return sichtbar.length > 0 ? sichtbar : [...reihenfolge];
}
