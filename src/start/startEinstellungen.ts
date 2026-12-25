// Gespeicherte Anpassung der Startseite (REQ-178) und Sortierung der Wunschliste (REQ-179) über die
// Repository-Schnittstelle (ADR-0002).
import { sichtbareStartbereiche, startbereicheOrdnen, type StartbereichId } from '@/domain/startbereiche';
import { istWunschSortierung, STANDARD_WUNSCH_SORTIERUNG, type WunschSortierung } from '@/domain/wunschliste';
import { idListeLesen, idListeSpeichern, type EinstellungRepository } from '@/storage';

export interface StartEinstellungen {
  /** Alle Bereiche, auch ausgeblendete, in der Reihenfolge des Nutzers. */
  reihenfolge: StartbereichId[];
  /** Ausgeblendete Bereiche (nie alle). */
  ausgeblendet: StartbereichId[];
  sortierung: WunschSortierung;
}

export const STANDARD_START_EINSTELLUNGEN: StartEinstellungen = {
  reihenfolge: startbereicheOrdnen(undefined),
  ausgeblendet: [],
  sortierung: STANDARD_WUNSCH_SORTIERUNG,
};

export async function wunschSortierungLaden(repo: EinstellungRepository): Promise<WunschSortierung> {
  const wert = await repo.lesen('wunschlisteSortierung').catch(() => undefined);
  return istWunschSortierung(wert) ? wert : STANDARD_WUNSCH_SORTIERUNG;
}

export const wunschSortierungSpeichern = (repo: EinstellungRepository, sortierung: WunschSortierung): Promise<void> =>
  repo.speichern('wunschlisteSortierung', sortierung);

/** Lädt alles gemeinsam, damit die Startseite erst mit vollständigem Stand zeichnet; schlägt nie fehl. */
export async function startEinstellungenLaden(repo: EinstellungRepository): Promise<StartEinstellungen> {
  const [gespeichert, ausgeblendet, sortierung] = await Promise.all([
    idListeLesen(repo, 'startReihenfolge'),
    idListeLesen(repo, 'startAusgeblendet'),
    wunschSortierungLaden(repo),
  ]);
  const reihenfolge = startbereicheOrdnen(gespeichert);
  const sichtbar = sichtbareStartbereiche(reihenfolge, ausgeblendet ?? []);
  return { reihenfolge, ausgeblendet: reihenfolge.filter((id) => !sichtbar.includes(id)), sortierung };
}

export async function startEinstellungenSpeichern(repo: EinstellungRepository, e: StartEinstellungen): Promise<void> {
  await Promise.all([
    idListeSpeichern(repo, 'startReihenfolge', e.reihenfolge),
    idListeSpeichern(repo, 'startAusgeblendet', e.ausgeblendet),
    wunschSortierungSpeichern(repo, e.sortierung),
  ]);
}
