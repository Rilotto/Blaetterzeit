import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it, vi } from 'vitest';
import { feldSetzen, neueKarte } from '@/domain/bingo';
import { IndexedDbBingoRepository } from '@/storage/IndexedDbBingoRepository';
import { IndexedDbBookRepository } from '@/storage/IndexedDbBookRepository';
import { InMemoryBingoRepository } from '@/storage/InMemoryBingoRepository';
import { RueckfallBingoRepository } from '@/storage/RueckfallBingoRepository';
import { SqliteBingoRepository } from '@/storage/SqliteBingoRepository';
import { SqliteBookRepository } from '@/storage/SqliteBookRepository';
import { STORE_BINGO_KARTEN, abgeschlossen, oeffnen } from '@/storage/indexedDb';
import { MIGRATIONEN, migrieren } from '@/storage/sqlite/migrationen';
import { runBingoRepositoryContract } from './bingoRepository.contract';
import { nodeSqlite } from './nodeSqlite';
import { speicherDateiablage } from './speicherDateiablage';

runBingoRepositoryContract('InMemory', () => ({ repo: new InMemoryBingoRepository() }));
runBingoRepositoryContract('IndexedDB', () => {
  const fabrik = new IDBFactory();
  return {
    repo: new IndexedDbBingoRepository(fabrik, 't'),
    neustart: async () => new IndexedDbBingoRepository(fabrik, 't'),
    beschaedigen: async (jahr) => {
      const db = await oeffnen(fabrik, 't');
      const tx = db.transaction(STORE_BINGO_KARTEN, 'readwrite');
      tx.objectStore(STORE_BINGO_KARTEN).put({ jahr, felder: 'kaputt' });
      await abgeschlossen(tx);
      db.close();
    },
  };
});
runBingoRepositoryContract('Gerät (SQLite + Dateien)', async () => {
  const db = await nodeSqlite();
  await migrieren(db);
  const ablage = speicherDateiablage();
  return {
    repo: new SqliteBingoRepository(db, ablage),
    neustart: async () => (await migrieren(db), new SqliteBingoRepository(db, ablage)),
    dateien: () => ablage.dateien.size,
    beschaedigen: (jahr) => db.ausfuehren("UPDATE bingo_karte SET felder = '[{' WHERE jahr = ?", [jahr]),
  };
});
runBingoRepositoryContract('Rückfall', () => ({
  repo: new RueckfallBingoRepository(async () => {
    throw new Error('nicht verfügbar');
  }),
}));

describe('Migrationen Jahresbingo (REQ-181)', () => {
  it('SQLite v24 → v25: Bücher bleiben, Wiederholung nach Abbruch gelingt', async () => {
    const db = await nodeSqlite();
    await migrieren(db, MIGRATIONEN.filter((m) => m.version <= 24));
    await db.ausfuehren("INSERT INTO buch (id, titel, status, geaendert) VALUES ('x', 'Alt', 'ungelesen', '2026-01-01T00:00:00.000Z')");
    await db.ausfuehren(MIGRATIONEN.find((m) => m.version === 25)!.anweisungen[0]);
    expect(await migrieren(db)).toBe(Math.max(...MIGRATIONEN.map((m) => m.version)));
    expect((await new SqliteBookRepository(db).get('x'))?.titel).toBe('Alt');
    const repo = new SqliteBingoRepository(db, speicherDateiablage());
    await repo.speichern(neueKarte(2027));
    expect(await repo.alle()).toEqual([neueKarte(2027)]);
  });

  it('IndexedDB v16 → v17: Bücher bleiben, neue Stores sind nutzbar', async () => {
    const fabrik = new IDBFactory();
    await new Promise<void>((resolve, reject) => {
      const req = fabrik.open('alt', 16);
      req.onupgradeneeded = () => void req.result.createObjectStore('buecher', { keyPath: 'buch.id' }).put({ buch: { id: 'a', titel: 'Alt', status: 'ungelesen' }, nr: 1 });
      req.onsuccess = () => (req.result.close(), resolve());
      req.onerror = () => reject(req.error);
    });
    const repo = new IndexedDbBingoRepository(fabrik, 'alt');
    await repo.speichern(neueKarte(2027, 3));
    expect(await repo.laden(2027)).toEqual(neueKarte(2027, 3));
    expect((await new IndexedDbBookRepository(fabrik, 'alt').get('a'))?.titel).toBe('Alt');
  });

  it('Gerät: schlägt das Schreiben fehl, bleibt keine Datei liegen', async () => {
    const db = await nodeSqlite();
    await migrieren(db);
    const ablage = speicherDateiablage();
    const voll = { ...ablage, schreiben: async (p: string, d: string, b: boolean) => (await ablage.schreiben(p, d, b), Promise.reject(new Error('Speicher voll'))) };
    const repo = new SqliteBingoRepository(db, voll);
    await expect(repo.bildSpeichern('data:image/png;base64,AAAA')).rejects.toThrow('Speicher voll');
    expect(ablage.dateien.size).toBe(0);
    expect(await repo.bildListe()).toEqual([]);
  });

  it('Gerät: scheitert nach dem Schreiben nur das Löschen eines alten Bildes, gilt die Karte als gespeichert', async () => {
    const db = await nodeSqlite();
    await migrieren(db);
    const repo = new SqliteBingoRepository(db, speicherDateiablage());
    const bildId = await repo.bildSpeichern('data:image/png;base64,AAAA');
    await repo.speichern(feldSetzen(neueKarte(2027), 0, { text: 'A', deko: { art: 'bild', bildId } }));
    const warnung = vi.spyOn(console, 'warn').mockImplementation(() => {});
    repo.bildLoeschen = () => Promise.reject(new Error('gesperrt'));
    await repo.speichern(neueKarte(2027));
    expect(await repo.laden(2027)).toEqual(neueKarte(2027));
    expect(warnung).toHaveBeenCalled();
    warnung.mockRestore();
  });
});
