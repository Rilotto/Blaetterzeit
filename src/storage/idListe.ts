import type { EinstellungRepository, EinstellungSchluessel } from './EinstellungRepository';

/** Liest eine als JSON gespeicherte Liste von Kennungen; fehlend, beschädigt oder nicht lesbar: undefined. */
export async function idListeLesen(repo: EinstellungRepository, schluessel: EinstellungSchluessel): Promise<string[] | undefined> {
  try {
    const wert = await repo.lesen(schluessel);
    if (wert === undefined) return undefined;
    const daten: unknown = JSON.parse(wert);
    return Array.isArray(daten) ? daten.filter((x): x is string => typeof x === 'string') : undefined;
  } catch {
    return undefined;
  }
}

/** Speichert eine Liste von Kennungen dauerhaft als JSON (ADR-0002). */
export function idListeSpeichern(repo: EinstellungRepository, schluessel: EinstellungSchluessel, ids: readonly string[]): Promise<void> {
  return repo.speichern(schluessel, JSON.stringify([...ids]));
}
