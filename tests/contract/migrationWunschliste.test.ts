/** Migration 24 (REQ-179): Spalte `wunschliste_seit`, wiederholbar nach Abbruch, Bestand ohne Zeitpunkt. */
import { describe, expect, it } from 'vitest';
import { SqliteBookRepository } from '@/storage/SqliteBookRepository';
import { MIGRATIONEN, migrieren, schemaVersion } from '@/storage/sqlite/migrationen';
import { nodeSqlite } from './nodeSqlite';

const ID = '17900000-0000-4000-8000-000000000001';

describe('Migration 24 Wunschliste', () => {
  it.each([false, true])('von 23 aus, Spalte aus abgebrochenem Lauf schon vorhanden: %s', async (abgebrochen) => {
    const db = await nodeSqlite();
    await migrieren(db, MIGRATIONEN.filter((m) => m.version <= 23));
    await db.ausfuehren('INSERT INTO buch (id, titel, status, geaendert, klappentext) VALUES (?, ?, ?, ?, ?)', [ID, 'Alt', 'wunschliste', '2026-12-01T00:00:00.000Z', 'K']);
    if (abgebrochen) await db.ausfuehren('ALTER TABLE buch ADD COLUMN wunschliste_seit TEXT');
    await migrieren(db);
    expect(await schemaVersion(db)).toBe(Math.max(...MIGRATIONEN.map((m) => m.version)));
    const repo = new SqliteBookRepository(db);
    const alt = { id: ID, titel: 'Alt', status: 'wunschliste' as const, klappentext: 'K' };
    expect(await repo.get(ID)).toEqual(alt);
    await repo.save({ ...alt, wunschlisteSeit: '2026-12-25T10:00:00.000Z' });
    expect(await repo.get(ID)).toEqual({ ...alt, wunschlisteSeit: '2026-12-25T10:00:00.000Z' });
  });
});
