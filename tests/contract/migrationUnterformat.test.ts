/**
 * Migration „Weiß ich nicht“ → „Print“ ohne Unterformat (REQ-058, AK-11) in allen dauerhaften Speichern (ADR-0002):
 * SQLite Migration 13, IndexedDB Version 11, dazu buchAusDaten (Demodaten, Import).
 */
import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { buchAusDaten } from '@/domain/buch';
import { UNTERFORMATE } from '@/domain/ausgabe';
import { IndexedDbBookRepository } from '@/storage/IndexedDbBookRepository';
import { SqliteBookRepository } from '@/storage/SqliteBookRepository';
import { MIGRATIONEN, migrieren } from '@/storage/sqlite/migrationen';
import { nodeSqlite } from './nodeSqlite';

const ID_ALT = '05800000-0000-4000-8000-000000000001';
const ID_HC = '05800000-0000-4000-8000-000000000002';
const ID_OHNE = '05800000-0000-4000-8000-000000000003';

describe('Unterformate (REQ-058, AK-10)', () => {
  it('genau Hardcover, Paperback, Taschenbuch, Kleinformat in dieser Reihenfolge, ohne „Weiß ich nicht“', () => {
    expect(UNTERFORMATE.map((u) => u.name)).toEqual(['Hardcover', 'Paperback', 'Taschenbuch', 'Kleinformat']);
  });
});

describe('Migration „Weiß ich nicht“ (REQ-058, AK-11)', () => {
  it('buchAusDaten: „weissNicht“ → Print ohne Unterformat, übrige Angaben bleiben', () => {
    const b = buchAusDaten({ id: ID_ALT, titel: 'Alt', status: 'ungelesen', format: 'print', unterformat: 'weissNicht', sonderausgabe: 'farbschnitt', exemplar: 'meins' });
    expect(b).toEqual({ id: ID_ALT, titel: 'Alt', status: 'ungelesen', format: 'print', sonderausgabe: 'farbschnitt', exemplar: 'meins' });
  });

  it('SQLite 12 → 13: dauerhaft umgestellt, andere Bücher unverändert, erneuter Start ändert nichts', async () => {
    const db = await nodeSqlite();
    await migrieren(db, MIGRATIONEN.filter((m) => m.version <= 12));
    const t = '2026-01-01T00:00:00.000Z';
    const einfuegen = (id: string, format: string | null, unter: string | null) =>
      db.ausfuehren('INSERT INTO buch (id, titel, status, geaendert, format, unterformat, sonderausgabe, exemplar, hoehe_mm) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [
        id,
        id,
        'ungelesen',
        t,
        format,
        unter,
        'farbschnitt',
        'meins',
        210,
      ]);
    await einfuegen(ID_ALT, 'print', 'weissNicht');
    await einfuegen(ID_HC, 'print', 'hardcover');
    await einfuegen(ID_OHNE, null, null);
    expect(await migrieren(db)).toBe(MIGRATIONEN[MIGRATIONEN.length - 1].version);
    const zeilen = await db.abfragen<{ id: string; format: string | null; unterformat: string | null }>('SELECT id, format, unterformat FROM buch ORDER BY id');
    expect(zeilen).toEqual([
      { id: ID_ALT, format: 'print', unterformat: null },
      { id: ID_HC, format: 'print', unterformat: 'hardcover' },
      { id: ID_OHNE, format: null, unterformat: null },
    ]);
    const repo = new SqliteBookRepository(db);
    expect(await repo.get(ID_ALT)).toMatchObject({ format: 'print', sonderausgabe: 'farbschnitt', exemplar: 'meins', hoeheMm: 210 });
    expect((await repo.get(ID_ALT))?.unterformat).toBeUndefined();
    expect(await migrieren(db)).toBe(MIGRATIONEN[MIGRATIONEN.length - 1].version);
    expect((await repo.get(ID_HC))?.unterformat).toBe('hardcover');
  });

  it('IndexedDB 10 → 11: dauerhaft umgestellt, andere Bücher unverändert', async () => {
    const fabrik = new IDBFactory();
    await new Promise<void>((resolve, reject) => {
      const req = fabrik.open('v10', 10);
      req.onupgradeneeded = () => {
        const db = req.result;
        db.createObjectStore('bilder');
        db.createObjectStore('buecher', { keyPath: 'buch.id' });
        db.createObjectStore('listen', { keyPath: 'id' });
        db.createObjectStore('listenBuecher', { keyPath: ['listeId', 'buchId'] });
        db.createObjectStore('zitate', { keyPath: 'id' });
        db.createObjectStore('profil');
        db.createObjectStore('jahresziele', { keyPath: 'jahr' });
      };
      req.onsuccess = () => {
        const tx = req.result.transaction('buecher', 'readwrite');
        const b = tx.objectStore('buecher');
        b.put({ buch: { id: ID_ALT, titel: 'A', status: 'ungelesen', format: 'print', unterformat: 'weissNicht', sonderausgabe: 'farbschnitt', exemplar: 'meins' }, nr: 1 });
        b.put({ buch: { id: ID_HC, titel: 'B', status: 'ungelesen', format: 'print', unterformat: 'hardcover' }, nr: 2 });
        tx.oncomplete = () => {
          req.result.close();
          resolve();
        };
      };
      req.onerror = () => reject(req.error);
    });
    const repo = new IndexedDbBookRepository(fabrik, 'v10');
    expect(await repo.get(ID_ALT)).toEqual({ id: ID_ALT, titel: 'A', status: 'ungelesen', format: 'print', sonderausgabe: 'farbschnitt', exemplar: 'meins' });
    expect((await repo.get(ID_HC))?.unterformat).toBe('hardcover');
    // Roh-Datensatz ist dauerhaft geändert (nicht nur beim Lesen bereinigt).
    const roh = await new Promise<unknown>((resolve, reject) => {
      const req = fabrik.open('v10');
      req.onsuccess = () => {
        const g = req.result.transaction('buecher', 'readonly').objectStore('buecher').get(ID_ALT);
        g.onsuccess = () => {
          req.result.close();
          resolve(g.result);
        };
      };
      req.onerror = () => reject(req.error);
    });
    expect((roh as { buch: Record<string, unknown> }).buch.unterformat).toBeUndefined();
  });
});
