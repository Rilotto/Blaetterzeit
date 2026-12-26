import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it, vi } from 'vitest';
import type { Figur } from '@/domain/figuren';
import { IndexedDbFigurenRepository } from '@/storage/IndexedDbFigurenRepository';
import { IndexedDbZitatRepository } from '@/storage/IndexedDbZitatRepository';
import { InMemoryFigurenRepository } from '@/storage/InMemoryFigurenRepository';
import { RueckfallFigurenRepository } from '@/storage/RueckfallFigurenRepository';
import { SqliteFigurenRepository } from '@/storage/SqliteFigurenRepository';
import { SqliteZitatRepository } from '@/storage/SqliteZitatRepository';
import { STORE_FIGUREN_BEZIEHUNGEN, STORE_FIGUREN_KARTEN, abgeschlossen, oeffnen } from '@/storage/indexedDb';
import { MIGRATIONEN, migrieren } from '@/storage/sqlite/migrationen';
import { runFigurenRepositoryContract } from './figurenRepository.contract';
import { nodeSqlite } from './nodeSqlite';
import { speicherDateiablage } from './speicherDateiablage';

const PNG = 'data:image/png;base64,AAAA';
const T = '2026-01-01T00:00:00.000Z';
const figur = (bilder: Figur['bilder'] = []): Figur => ({
  id: 'f', art: 'figur', buchId: 'x', angelegtAm: T, name: 'V', erstes: { buchId: 'x', titel: 'Alt' }, steckbrief: {}, eigene: [], status: [], eigenschaften: [], bilder,
});

runFigurenRepositoryContract('InMemory', () => ({ repo: new InMemoryFigurenRepository() }));
runFigurenRepositoryContract('IndexedDB', () => {
  const fabrik = new IDBFactory();
  return {
    repo: new IndexedDbFigurenRepository(fabrik, 't'),
    neustart: async () => new IndexedDbFigurenRepository(fabrik, 't'),
    beschaedigen: async (art, id) => {
      const store = art === 'karte' ? STORE_FIGUREN_KARTEN : STORE_FIGUREN_BEZIEHUNGEN;
      const db = await oeffnen(fabrik, 't');
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).put({ id, kaputt: true });
      await abgeschlossen(tx);
      db.close();
    },
  };
});
runFigurenRepositoryContract('Gerät (SQLite + Dateien)', async () => {
  const db = await nodeSqlite();
  await migrieren(db);
  const ablage = speicherDateiablage();
  return {
    repo: new SqliteFigurenRepository(db, ablage),
    neustart: async () => (await migrieren(db), new SqliteFigurenRepository(db, ablage)),
    dateien: () => ablage.dateien.size,
    beschaedigen: (art, id) => db.ausfuehren(`UPDATE figuren_${art} SET daten = '{"id' WHERE id = ?`, [id]),
  };
});
runFigurenRepositoryContract('Rückfall', () => ({
  repo: new RueckfallFigurenRepository(async () => {
    throw new Error('nicht verfügbar');
  }),
}));

describe('Migrationen Figuren und Orte (REQ-190, REQ-197)', () => {
  it('SQLite v25 → v26: Zitate bleiben und lassen sich verknüpfen', async () => {
    const db = await nodeSqlite();
    await migrieren(db, MIGRATIONEN.filter((m) => m.version <= 25));
    await db.ausfuehren('INSERT INTO zitat (id, buch_id, text, sprecher, angelegt_am, geaendert) VALUES (?, ?, ?, ?, ?, ?)', ['z', 'x', 'T', 'V', T, T]);
    await migrieren(db);
    const zitate = new SqliteZitatRepository(db);
    const alt = { id: 'z', buchId: 'x', text: 'T', sprecher: 'V', angelegtAm: T };
    expect(await zitate.alle()).toEqual([alt]);
    await zitate.speichern({ ...alt, figurId: 'f' });
    expect(await zitate.vonBuch('x')).toEqual([{ ...alt, figurId: 'f' }]);
  });

  it('IndexedDB v17 → v18: Zitate bleiben, neue Stores sind nutzbar', async () => {
    const fabrik = new IDBFactory();
    const alt = { id: 'z', buchId: 'x', text: 'T', angelegtAm: T };
    await new Promise<void>((resolve, reject) => {
      const req = fabrik.open('alt', 17);
      req.onupgradeneeded = () => void req.result.createObjectStore('zitate', { keyPath: 'id' }).put(alt);
      req.onsuccess = () => (req.result.close(), resolve());
      req.onerror = () => reject(req.error);
    });
    const repo = new IndexedDbFigurenRepository(fabrik, 'alt');
    await repo.speichernKarte(figur());
    expect(await repo.alleKarten()).toEqual([figur()]);
    expect(await new IndexedDbZitatRepository(fabrik, 'alt').alle()).toEqual([alt]);
  });
});

describe('Gerät: Bilddateien nach Fehlern', () => {
  it('schlägt das Schreiben fehl, bleiben weder Datei noch Eintrag', async () => {
    const db = await nodeSqlite();
    await migrieren(db);
    const ablage = speicherDateiablage();
    const voll = { ...ablage, schreiben: async (p: string, d: string, b: boolean) => (await ablage.schreiben(p, d, b), Promise.reject(new Error('Speicher voll'))) };
    const repo = new SqliteFigurenRepository(db, voll);
    await expect(repo.bildSpeichern(PNG)).rejects.toThrow('Speicher voll');
    expect(ablage.dateien.size).toBe(0);
    expect(await repo.bildListe()).toEqual([]);
  });

  it('scheitert nur das Löschen eines alten Bildes, gilt die Karte als gespeichert', async () => {
    const db = await nodeSqlite();
    await migrieren(db);
    const repo = new SqliteFigurenRepository(db, speicherDateiablage());
    await repo.speichernKarte(figur([{ id: await repo.bildSpeichern(PNG), ausschnittId: await repo.bildSpeichern(PNG) }]));
    const warnung = vi.spyOn(console, 'warn').mockImplementation(() => {});
    repo.bildLoeschen = () => Promise.reject(new Error('gesperrt'));
    await repo.speichernKarte(figur());
    expect(await repo.alleKarten()).toEqual([figur()]);
    expect(warnung).toHaveBeenCalled();
    warnung.mockRestore();
  });
});
