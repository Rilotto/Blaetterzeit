/**
 * Migration Autor → Vor- und Nachname (REQ-156) in allen dauerhaften Speichern (ADR-0002):
 * SQLite Migration 18 (Spalten vorname, nachname), IndexedDB Version 14 (Feld autor aufgeteilt und entfernt).
 */
import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { IndexedDbBookRepository } from '@/storage/IndexedDbBookRepository';
import { SqliteBookRepository } from '@/storage/SqliteBookRepository';
import { MIGRATIONEN, migrieren } from '@/storage/sqlite/migrationen';
import { nodeSqlite } from './nodeSqlite';

const id = (n: number) => `15600000-0000-4000-8000-${String(n).padStart(12, '0')}`;

/** Alter Autor → erwartete [Vorname, Nachname] (AK-6, AK-7). */
const FAELLE: [string | null, string | undefined, string | undefined][] = [
  ['Rebecca Yarros', 'Rebecca', 'Yarros'],
  ['Yarros, Rebecca', 'Rebecca', 'Yarros'],
  ['J. R. R. Tolkien', 'J. R. R.', 'Tolkien'],
  ['Homer', undefined, 'Homer'],
  [null, undefined, undefined],
  ['Neil Gaiman, Terry Pratchett', undefined, 'Neil Gaiman, Terry Pratchett'],
  ['Ilona Andrews & Gordon Andrews', undefined, 'Ilona Andrews & Gordon Andrews'],
  ['Le Guin, Ursula K.', undefined, 'Le Guin, Ursula K.'],
  ['Grimm (Hrsg.)', undefined, 'Grimm (Hrsg.)'],
];

describe('Migration Autor (REQ-156)', () => {
  it('SQLite 17 → 18: Autoren aufgeteilt, ohne Autor bleibt ohne; erneuter Start ändert nichts; Speichern nutzt die neuen Spalten', async () => {
    const db = await nodeSqlite();
    await migrieren(db, MIGRATIONEN.filter((m) => m.version <= 17));
    const t = '2026-01-01T00:00:00.000Z';
    for (const [i, [autor]] of FAELLE.entries()) {
      await db.ausfuehren('INSERT INTO buch (id, titel, status, geaendert, autor) VALUES (?, ?, ?, ?, ?)', [id(i), `T${i}`, 'ungelesen', t, autor]);
    }
    expect(await migrieren(db)).toBe(18);
    const repo = new SqliteBookRepository(db);
    for (const [i, [, vorname, nachname]] of FAELLE.entries()) {
      const b = await repo.get(id(i));
      expect([b?.vorname, b?.nachname], FAELLE[i][0] ?? 'ohne').toEqual([vorname, nachname]);
      expect(b).not.toHaveProperty('autor');
    }
    expect(await migrieren(db)).toBe(18);
    await repo.save({ ...(await repo.get(id(0)))!, vorname: 'Anne' });
    expect(await new SqliteBookRepository(db).get(id(0))).toMatchObject({ vorname: 'Anne', nachname: 'Yarros' });
  });

  it('IndexedDB 13 → 14: Autoren aufgeteilt und dauerhaft umgestellt, Feld „autor“ entfällt', async () => {
    const fabrik = new IDBFactory();
    await new Promise<void>((resolve, reject) => {
      const req = fabrik.open('v13', 13);
      req.onupgradeneeded = () => {
        const db = req.result;
        for (const s of ['bilder', 'profil']) db.createObjectStore(s);
        db.createObjectStore('buecher', { keyPath: 'buch.id' });
        db.createObjectStore('listen', { keyPath: 'id' });
        db.createObjectStore('listenBuecher', { keyPath: ['listeId', 'buchId'] });
        db.createObjectStore('zitate', { keyPath: 'id' });
        db.createObjectStore('jahresziele', { keyPath: 'jahr' });
        db.createObjectStore('regale', { keyPath: 'listeId' });
      };
      req.onsuccess = () => {
        const tx = req.result.transaction('buecher', 'readwrite');
        const s = tx.objectStore('buecher');
        FAELLE.forEach(([autor], i) => s.put({ buch: { id: id(i), titel: `T${i}`, status: 'ungelesen', ...(autor !== null ? { autor } : {}) }, nr: i }));
        tx.oncomplete = () => {
          req.result.close();
          resolve();
        };
      };
      req.onerror = () => reject(req.error);
    });
    const repo = new IndexedDbBookRepository(fabrik, 'v13');
    for (const [i, [, vorname, nachname]] of FAELLE.entries()) {
      const b = await repo.get(id(i));
      expect([b?.vorname, b?.nachname]).toEqual([vorname, nachname]);
    }
    const roh = await new Promise<Record<string, unknown>>((resolve, reject) => {
      const req = fabrik.open('v13');
      req.onsuccess = () => {
        const g = req.result.transaction('buecher', 'readonly').objectStore('buecher').get(id(1));
        g.onsuccess = () => {
          req.result.close();
          resolve((g.result as { buch: Record<string, unknown> }).buch);
        };
      };
      req.onerror = () => reject(req.error);
    });
    expect(roh).toMatchObject({ vorname: 'Rebecca', nachname: 'Yarros' });
    expect(roh).not.toHaveProperty('autor');
  });
});
