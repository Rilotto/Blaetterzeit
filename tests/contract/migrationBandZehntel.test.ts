/**
 * Migration Bandnummer mit Nachkommastelle (REQ-150) in allen dauerhaften Speichern (ADR-0002):
 * SQLite Migration 16 (Spalte band_zehntel), IndexedDB Version 13 (kein Umbau).
 */
import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { IndexedDbBookRepository } from '@/storage/IndexedDbBookRepository';
import { SqliteBookRepository } from '@/storage/SqliteBookRepository';
import { MIGRATIONEN, migrieren } from '@/storage/sqlite/migrationen';
import { nodeSqlite } from './nodeSqlite';

const A = '15000000-0000-4000-8000-00000000000a';
const B = '15000000-0000-4000-8000-00000000000b';

describe('Migration Bandnummer (REQ-150)', () => {
  it('SQLite 15 → 16: ganze Bandnummern bleiben, danach 2,5 exakt speicherbar, erneuter Start ändert nichts', async () => {
    const db = await nodeSqlite();
    await migrieren(db, MIGRATIONEN.filter((m) => m.version <= 15));
    const t = '2026-01-01T00:00:00.000Z';
    await db.ausfuehren('INSERT INTO buch (id, titel, status, geaendert, bandnummer) VALUES (?, ?, ?, ?, ?)', [A, 'A', 'ungelesen', t, 3]);
    await db.ausfuehren('INSERT INTO buch (id, titel, status, geaendert, bandnummer) VALUES (?, ?, ?, ?, ?)', [B, 'B', 'ungelesen', t, null]);
    await migrieren(db);
    const repo = new SqliteBookRepository(db);
    expect((await repo.get(A))?.bandnummer).toBe(3);
    expect((await repo.get(B))?.bandnummer).toBeUndefined();
    await repo.save({ ...(await repo.get(B))!, bandnummer: 2.5 });
    await migrieren(db);
    const neu = new SqliteBookRepository(db);
    expect((await neu.get(B))?.bandnummer).toBe(2.5);
    expect((await neu.get(A))?.bandnummer).toBe(3);
    const zeilen = await db.abfragen<{ band_zehntel: number | null }>('SELECT band_zehntel FROM buch WHERE id = ?', [B]);
    expect(zeilen[0].band_zehntel).toBe(25);
    await repo.save({ ...(await repo.get(B))!, bandnummer: 12.1 });
    expect((await repo.get(B))?.bandnummer).toBe(12.1);
  });

  it('IndexedDB: Bandnummer 3,5 bleibt nach Neustart erhalten, ganze bleiben', async () => {
    const fabrik = new IDBFactory();
    const repo = new IndexedDbBookRepository(fabrik);
    await repo.save({ id: A, titel: 'A', status: 'ungelesen', bandnummer: 3 });
    await repo.save({ id: B, titel: 'B', status: 'ungelesen', bandnummer: 3.5 });
    const neu = new IndexedDbBookRepository(fabrik);
    expect((await neu.get(A))?.bandnummer).toBe(3);
    expect((await neu.get(B))?.bandnummer).toBe(3.5);
  });
});
