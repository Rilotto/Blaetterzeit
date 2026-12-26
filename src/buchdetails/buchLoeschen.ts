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
 * Entfernt das Buch dauerhaft: Zitate (Notizbuch), Plätze in Regalen, alle Bilder samt Ausgangsbildern (REQ-168, REQ-169),
 * dann die Buchdaten selbst (mit Rezension, Bewertung und Lesefortschritt, die zum Buch gehören) und zuletzt die
 * Zugehörigkeiten zu Listen (Sagas, Sammlungen, Bibliotheken; die Listen selbst bleiben). Nach einem Fehler vor dem
 * Entfernen der Buchdaten ist das Buch noch sichtbar und kann erneut gelöscht werden.
 *
 * Figuren und Orte einer Saga bleiben (REQ-190); ihr Abgleich kommt zuerst, solange Titel, Band und Zugehörigkeit noch da
 * sind. Die Zugehörigkeiten dürfen erst nach dem Buch weg: Sonst hielte ein Abgleich nach einem Abbruch die Saga für leer
 * und gäbe ihre Karten dem Buch, und das erneute Löschen nähme sie mit. Bleiben welche übrig, entfernt sie der nächste Start.
 */
export async function buchLoeschen(buchId: string, s: LoeschSpeicher): Promise<void> {
  const figuren = s.figurenRepository ?? figurenRepositoryFuer(s.listenRepository);
  const nurDiesesBuch = await figurenVorBuchLoeschen(buchId, { figuren, listen: s.listenRepository, buecher: s.repository });
  const zitate = await s.zitatRepository.vonBuch(buchId);
  for (const z of zitate) await s.zitatRepository.entfernen(z.id);
  // Aus allen Regalen (REQ-132, AK-3).
  await (s.regalRepository ?? regalRepositoryFuer(s.listenRepository)).buchUeberallEntfernen(buchId);
  // Nach laufenden Bildänderungen (REQ-169); ein später eingereihter Neuzuschnitt findet kein Bild mehr vor.
  await bildAenderungEinreihen(s.bildspeicher, buchId, async () => {
    for (const bereich of BILDBEREICHE) await s.bildspeicher.remove(buchId, bereich);
  });
  for (const id of nurDiesesBuch) await karteLoeschen(id, figuren, s.zitatRepository);
  await s.repository.remove(buchId);
  // Ab hier ist das Buch gelöscht; ein Fehler darf es nicht mehr als vorhanden erscheinen lassen.
  try {
    for (const z of await s.listenRepository.zugehoerigkeiten()) if (z.buchId === buchId) await s.listenRepository.herausnehmen(z.listeId, buchId);
  } catch (f) {
    console.warn('Zugehörigkeiten des gelöschten Buches bleiben bis zum nächsten Start:', f);
  }
}

/**
 * Entfernt Zugehörigkeiten von Büchern, die es nicht mehr gibt (Abbruch am Ende von `buchLoeschen`); beim Start. Scheitert
 * nie. Im Zweifel bleibt alles: wenn sich ein Buch nicht lesen lässt oder keines der Bücher vorhanden ist (leerer
 * Ersatzspeicher im Web).
 */
export async function verwaisteZugehoerigkeitenEntfernen(listen: ListenRepository, buecher: BookRepository): Promise<void> {
  try {
    // Zuerst die Zugehörigkeiten: Ein gleichzeitig neu angelegtes Buch wird vor seiner Zugehörigkeit gespeichert.
    const zugehoerigkeiten = await listen.zugehoerigkeiten();
    const bekannt = new Set((await buecher.list()).map((b) => b.id));
    const fraglich = zugehoerigkeiten.filter((z) => !bekannt.has(z.buchId));
    if (fraglich.length === zugehoerigkeiten.length) return;
    for (const z of fraglich) {
      // Ungültige Bücher fehlen in `list`, sind aber gespeichert: `get` scheitert dann.
      const fehlt = await buecher.get(z.buchId).then((b) => b === undefined, () => false);
      if (fehlt) await listen.herausnehmen(z.listeId, z.buchId);
    }
  } catch (f) {
    console.warn('Verwaiste Zugehörigkeiten konnten nicht entfernt werden:', f);
  }
}
