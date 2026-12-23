/** Migration 23 (REQ-176): Spalten `worum_geht_es` und `klappentext`, wiederholbar nach Abbruch, Bücher bleiben unverändert. */
import { describe, expect, it } from 'vitest';
import { SqliteBookRepository } from '@/storage/SqliteBookRepository';
import { MIGRATIONEN, migrieren, schemaVersion } from '@/storage/sqlite/migrationen';
import { nodeSqlite } from './nodeSqlite';

const ID = '17600000-0000-4000-8000-000000000001';

describe('Migration 23 Buchtexte', () => {
  it.each([false, true])('von 22 aus, erste Spalte aus abgebrochenem Lauf schon vorhanden: %s', async (abgebrochen) => {
    const db = await nodeSqlite();
    await migrieren(db, MIGRATIONEN.filter((m) => m.version <= 22));
    await db.ausfuehren('INSERT INTO buch (id, titel, status, geaendert, rezension, keine_warnungen) VALUES (?, ?, ?, ?, ?, ?)', [
      ID, 'Alt', 'gelesen', '2026-12-01T00:00:00.000Z', 'Gut', 1,
    ]);
    if (abgebrochen) await db.ausfuehren('ALTER TABLE buch ADD COLUMN worum_geht_es TEXT');
    await migrieren(db);
    expect(await schemaVersion(db)).toBe(Math.max(...MIGRATIONEN.map((m) => m.version)));
    const repo = new SqliteBookRepository(db);
    const alt = { id: ID, titel: 'Alt', status: 'gelesen' as const, rezension: 'Gut', keineWarnungen: true as const };
    expect(await repo.get(ID)).toEqual(alt);
    await repo.save({ ...alt, worumGehtEs: 'A', klappentext: 'B' });
    expect(await repo.get(ID)).toEqual({ ...alt, worumGehtEs: 'A', klappentext: 'B' });
  });
});
