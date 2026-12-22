// Gemeinsame Warteschlange für Bildänderungen je Bildspeicher und Buch (REQ-169, AK-6), unabhängig von der Ansicht.
import type { ImageStore } from '@/storage/ImageStore';

const ketten = new WeakMap<ImageStore, Map<string, Promise<void>>>();

/**
 * Führt `aufgabe` aus, sobald alle früher eingereihten Bildänderungen des Buches fertig sind, und liefert ihr Ergebnis.
 * Neuzuschnitt, Ersetzen, Entfernen und Löschen laufen hier durch, damit keine ältere Änderung eine neuere überschreibt;
 * gespeicherte Bilder deshalb erst in der Aufgabe lesen. Ein Fehler geht an den Aufrufer, die Kette läuft weiter.
 * Innerhalb einer Aufgabe nie auf eine weitere für dasselbe Buch warten (Selbstverklemmung).
 */
export function bildAenderungEinreihen<T>(speicher: ImageStore, buchId: string, aufgabe: () => Promise<T>): Promise<T> {
  let jeBuch = ketten.get(speicher);
  if (!jeBuch) ketten.set(speicher, (jeBuch = new Map()));
  const map = jeBuch;
  const lauf = (map.get(buchId) ?? Promise.resolve()).then(aufgabe);
  const ende: Promise<void> = lauf
    .then(
      () => undefined,
      () => undefined,
    )
    .then(() => {
      if (map.get(buchId) === ende) map.delete(buchId);
    });
  map.set(buchId, ende);
  return lauf;
}

/** Anzahl der Bücher mit laufenden Bildänderungen (für Tests). */
export const wartendeBuecher = (speicher: ImageStore): number => ketten.get(speicher)?.size ?? 0;
