/** Migration 22 (REQ-174): Spalte `keine_warnungen`, wiederholbar nach Abbruch, Bücher bleiben unverändert. */
import { describe, expect, it } from 'vitest';
import type { Buch } from '@/domain/buch';
import { SqliteBookRepository } from '@/storage/SqliteBookRepository';
import { MIGRATIONEN, migrieren, schemaVersion } from '@/storage/sqlite/migrationen';
import { nodeSqlite } from './nodeSqlite';

const ID = '17400000-0000-4000-8000-000000000001';

describe('Migration 22 „Nichts, wovor zu warnen ist“', () => {
  it.each([false, true])('von 21 aus, Spalte aus abgebrochenem Lauf schon vorhanden: %s', async (abgebrochen) => {
    const db = await nodeSqlite();
    await migrieren(db, MIGRATIONEN.filter((m) => m.version <= 21));
    await db.ausfuehren('INSERT INTO buch (id, titel, status, geaendert, genres, tropes, inhaltswarnungen) VALUES (?, ?, ?, ?, ?, ?, ?)', [
      ID,
      'Alt',
      'gelesen',
      '2026-12-01T00:00:00.000Z',
      '["Krimi"]',
      '["War"]',
      '["War","Murder"]',
    ]);
    if (abgebrochen) await db.ausfuehren('ALTER TABLE buch ADD COLUMN keine_warnungen INTEGER');
    expect(await schemaVersion(db)).toBe(21);
    await migrieren(db);
    expect(await schemaVersion(db)).toBe(Math.max(...MIGRATIONEN.map((m) => m.version)));
    const alt: Buch = { id: ID, titel: 'Alt', status: 'gelesen', genres: ['Krimi'], tropes: ['War'], inhaltswarnungen: ['War', 'Murder'] };
    const repo = new SqliteBookRepository(db);
    expect(await repo.get(ID)).toEqual(alt);
  });
});
