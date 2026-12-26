// „Buch löschen“ (REQ-127): entfernt ein Buch vollständig, nur über die Repository-Schnittstellen (ADR-0002).
import { figurenRepositoryFuer, regalRepositoryFuer } from '@/buecher/buchQuelle';
import { figurenVorBuchLoeschen, karteLoeschen } from '@/figuren/figurenSpeicher';
import type { BookRepository, FigurenRepository, ImageStore, ListenRepository, RegalRepository, ZitatRepository } from '@/storage';
import { BILDBEREICHE } from '@/storage';
import { bildAenderungEinreihen } from './bildWarteschlange';

/** Rückfragetext (REQ-127, AK-2). */
export const loeschenRueckfrage = (titel: string): string => `‚${titel}‘ wirklich löschen? Das lässt sich nicht rückgängig machen.`;

export interface LoeschSpeicher {
  repository: BookRepository;
  bildspeicher: ImageStore;
  listenRepository: ListenRepository;
  zitatRepository: ZitatRepository;
  /** Regale der Bibliotheken (REQ-132); ohne Angabe der zum Listenspeicher gehörende. */
  regalRepository?: RegalRepository;
  /** Figuren und Orte (REQ-190); ohne Angabe der zum Listenspeicher gehörende. */
  figurenRepository?: FigurenRepository;
}

/**
 * Entfernt das Buch dauerhaft: Zitate (Notizbuch), Zugehörigkeiten zu Listen (Sagas, Sammlungen, Bibliotheken;
 * die Listen selbst bleiben), alle Bilder samt Ausgangsbildern (REQ-168, REQ-169) und zuletzt die Buchdaten selbst (mit Rezension,
 * Bewertung und Lesefortschritt, die zum Buch gehören). Die Buchdaten kommen zuletzt, damit nach einem Fehler in
 * einem früheren Schritt das Buch noch sichtbar ist und erneut gelöscht werden kann. Figuren und Orte einer Saga bleiben
 * (REQ-190); ihr Abgleich kommt zuerst, solange Titel, Band und Zugehörigkeit noch da sind.
 */
export async function buchLoeschen(buchId: string, s: LoeschSpeicher): Promise<void> {
  const figuren = s.figurenRepository ?? figurenRepositoryFuer(s.listenRepository);
  const nurDiesesBuch = await figurenVorBuchLoeschen(buchId, { figuren, listen: s.listenRepository, buecher: s.repository });
  const zitate = await s.zitatRepository.vonBuch(buchId);
  for (const z of zitate) await s.zitatRepository.entfernen(z.id);
  const zugehoerigkeiten = await s.listenRepository.zugehoerigkeiten();
  for (const z of zugehoerigkeiten) if (z.buchId === buchId) await s.listenRepository.herausnehmen(z.listeId, buchId);
  // Aus allen Regalen (REQ-132, AK-3).
  await (s.regalRepository ?? regalRepositoryFuer(s.listenRepository)).buchUeberallEntfernen(buchId);
  // Nach laufenden Bildänderungen (REQ-169); ein später eingereihter Neuzuschnitt findet kein Bild mehr vor.
  await bildAenderungEinreihen(s.bildspeicher, buchId, async () => {
    for (const bereich of BILDBEREICHE) await s.bildspeicher.remove(buchId, bereich);
  });
  for (const id of nurDiesesBuch) await karteLoeschen(id, figuren, s.zitatRepository);
  await s.repository.remove(buchId);
}
