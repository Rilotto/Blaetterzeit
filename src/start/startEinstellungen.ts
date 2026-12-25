// Gespeicherte Anpassung der Startseite (REQ-178), Sortierung der Wunschliste (REQ-179) und Ansicht des Bingos (REQ-185)
// über die Repository-Schnittstelle (ADR-0002).
import { sichtbareStartbereiche, startbereicheOrdnen, type StartbereichId } from '@/domain/startbereiche';
import { istWunschSortierung, STANDARD_WUNSCH_SORTIERUNG, type WunschSortierung } from '@/domain/wunschliste';
import { idListeLesen, idListeSpeichern, type EinstellungRepository } from '@/storage';

export const BINGO_ANSICHTEN = [
  { id: 'kompakt', name: 'Kompakt' },
  { id: 'gross', name: 'Groß' },
] as const;
export type BingoAnsicht = (typeof BINGO_ANSICHTEN)[number]['id'];

export interface StartEinstellungen {
  /** Alle Bereiche, auch ausgeblendete, in der Reihenfolge des Nutzers. */
  reihenfolge: StartbereichId[];
  /** Ausgeblendete Bereiche (nie alle). */
  ausgeblendet: StartbereichId[];
  sortierung: WunschSortierung;
  bingoAnsicht: BingoAnsicht;
}

export const STANDARD_START_EINSTELLUNGEN: StartEinstellungen = {
  reihenfolge: startbereicheOrdnen(undefined),
  ausgeblendet: [],
  sortierung: STANDARD_WUNSCH_SORTIERUNG,
  bingoAnsicht: 'kompakt',
};

export async function wunschSortierungLaden(repo: EinstellungRepository): Promise<WunschSortierung> {
  const wert = await repo.lesen('wunschlisteSortierung').catch(() => undefined);
  return istWunschSortierung(wert) ? wert : STANDARD_WUNSCH_SORTIERUNG;
}

export const wunschSortierungSpeichern = (repo: EinstellungRepository, sortierung: WunschSortierung): Promise<void> =>
  repo.speichern('wunschlisteSortierung', sortierung);

/** Lädt alles gemeinsam, damit die Startseite erst mit vollständigem Stand zeichnet; schlägt nie fehl. */
export async function startEinstellungenLaden(repo: EinstellungRepository): Promise<StartEinstellungen> {
  const [gespeichert, ausgeblendet, sortierung, ansicht] = await Promise.all([
    idListeLesen(repo, 'startReihenfolge'),
    idListeLesen(repo, 'startAusgeblendet'),
    wunschSortierungLaden(repo),
    repo.lesen('startBingoAnsicht').catch(() => undefined),
  ]);
  const reihenfolge = startbereicheOrdnen(gespeichert);
  const sichtbar = sichtbareStartbereiche(reihenfolge, ausgeblendet ?? []);
  return { reihenfolge, ausgeblendet: reihenfolge.filter((id) => !sichtbar.includes(id)), sortierung, bingoAnsicht: ansicht === 'gross' ? 'gross' : 'kompakt' };
}

export async function startEinstellungenSpeichern(repo: EinstellungRepository, e: StartEinstellungen): Promise<void> {
  await Promise.all([
    idListeSpeichern(repo, 'startReihenfolge', e.reihenfolge),
    idListeSpeichern(repo, 'startAusgeblendet', e.ausgeblendet),
    wunschSortierungSpeichern(repo, e.sortierung),
    repo.speichern('startBingoAnsicht', e.bingoAnsicht),
  ]);
}
