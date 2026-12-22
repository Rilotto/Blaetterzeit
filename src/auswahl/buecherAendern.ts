import type { Buch } from '@/domain/buch';
import type { BookRepository } from '@/storage';

/**
 * Ändert alle betroffenen Bücher und führt danach `abschluss` aus (Speichern der Liste, REQ-173). Es gilt alles oder
 * nichts: Schlägt ein Schritt fehl, werden die schon geänderten Bücher auf ihren vorherigen Stand zurückgesetzt und der
 * Fehler weitergegeben. Die Liste kommt zuletzt, damit sich eine durch Beenden der App abgebrochene Änderung einfach
 * wiederholen lässt. `aendern` liefert für nicht betroffene Bücher dasselbe Objekt.
 */
export async function buecherAendern(repo: BookRepository, aendern: (b: Buch) => Buch, abschluss: () => Promise<void>): Promise<void> {
  const vorher: Buch[] = [];
  try {
    for (const alt of await repo.list()) {
      const neu = aendern(alt);
      if (neu === alt) continue;
      vorher.push(alt);
      await repo.save(neu);
    }
    await abschluss();
  } catch (fehler) {
    for (const alt of vorher.reverse()) {
      await repo.save(alt).catch((f: unknown) => console.warn('Buch konnte nicht zurückgesetzt werden:', f));
    }
    throw fehler;
  }
}
