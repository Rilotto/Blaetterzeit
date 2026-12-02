import type { Regal } from '../domain/regal';

/**
 * Speicher-Schnittstelle für die Ausstellungsregale der Bibliotheken (REQ-131, REQ-132, ADR-0002).
 * Je Bibliothek (Liste der Art „Bibliothek“) ein Regal: Einstellungen (Brettabstand, Wand, Brett), Bretter
 * (Reihenfolge, Name, gesperrt) und Objekte (Art, Buch, Brett, x in cm, Lage, liegt auf, fixiert).
 * „Nicht ausgestellt“ wird nicht gespeichert, sondern aus Liste und Regal abgeleitet.
 *
 * Implementierungen: InMemoryRegalRepository (Tests, Rückfall), IndexedDbRegalRepository (Web, Migration 12),
 * SqliteRegalRepository (Android, Migration 14). Jede muss tests/contract/regalRepository.contract.ts bestehen.
 */
export interface RegalRepository {
  /** Gespeichertes Regal der Bibliothek; `undefined`, wenn noch keines gespeichert wurde. */
  regal(listeId: string): Promise<Regal | undefined>;
  /** Alle gespeicherten Regale (Reihenfolge ohne Bedeutung). */
  regale(): Promise<Regal[]>;
  /** Speichert den ganzen Stand des Regals (ersetzt Einstellungen, Bretter und Objekte). */
  regalSpeichern(regal: Regal): Promise<void>;
  /** Entfernt das Regal samt Brettern, Objekten und Einstellungen (Bibliothek gelöscht, REQ-132). */
  regalEntfernen(listeId: string): Promise<void>;
  /** Nimmt ein Buch aus dem Regal einer Bibliothek (aus der Liste genommen, REQ-132); übrige Objekte bleiben am Platz. */
  buchEntfernen(listeId: string, buchId: string): Promise<void>;
  /** Nimmt ein Buch aus allen Regalen (Buch gelöscht, REQ-127/REQ-132). */
  buchUeberallEntfernen(buchId: string): Promise<void>;
}
