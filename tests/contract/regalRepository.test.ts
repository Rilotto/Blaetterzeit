import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { IndexedDbListenRepository } from '@/storage/IndexedDbListenRepository';
import { IndexedDbRegalRepository } from '@/storage/IndexedDbRegalRepository';
import { InMemoryRegalRepository } from '@/storage/InMemoryRegalRepository';
import { RueckfallRegalRepository } from '@/storage/RueckfallRegalRepository';
import { SqliteListenRepository } from '@/storage/SqliteListenRepository';
import { SqliteRegalRepository } from '@/storage/SqliteRegalRepository';
import { MIGRATIONEN, migrieren } from '@/storage/sqlite/migrationen';
import { kopfschriftVon } from '@/domain/regal';
import { runRegalRepositoryContract } from './regalRepository.contract';
import { nodeSqlite } from './nodeSqlite';

runRegalRepositoryContract('InMemory', () => ({ repo: new InMemoryRegalRepository() }));

runRegalRepositoryContract('IndexedDB', () => {
  const fabrik = new IDBFactory();
  return { repo: new IndexedDbRegalRepository(fabrik, 't'), neustart: async () => new IndexedDbRegalRepository(fabrik, 't') };
});

runRegalRepositoryContract('Gerät (SQLite)', async () => {
  const db = await nodeSqlite();
  await migrieren(db);
  return {
    repo: new SqliteRegalRepository(db),
    neustart: async () => {
      await migrieren(db);
      return new SqliteRegalRepository(db);
    },
  };
});

runRegalRepositoryContract('Rückfall', () => ({
  repo: new RueckfallRegalRepository(async () => {
    throw new Error('nicht verfügbar');
  }),
}));

describe('Migration Ausstellungsregal (REQ-132, Qualitätsanforderung)', () => {
  it('SQLite v13 → v14: bestehende Bibliotheken und Zugehörigkeiten bleiben, noch kein Regal gespeichert', async () => {
    const db = await nodeSqlite();
    await migrieren(db, MIGRATIONEN.filter((m) => m.version <= 13));
    // Altbestand direkt im Schema v13 (das aktuelle Repository kennt schon spätere Spalten, z. B. `sammel`).
    await db.ausfuehren("INSERT INTO liste (id, art, name, geaendert) VALUES ('b1', 'bibliothek', 'Zuhause', '2026-01-01T00:00:00.000Z')");
    await db.ausfuehren("INSERT INTO liste_buch (liste_id, buch_id, geaendert) VALUES ('b1', 'x', '2026-01-01T00:00:00.000Z')");
    expect(await migrieren(db)).toBe(MIGRATIONEN[MIGRATIONEN.length - 1].version);
    const listen = new SqliteListenRepository(db);
    expect(await listen.listen()).toEqual([{ id: 'b1', art: 'bibliothek', name: 'Zuhause' }]);
    expect(await listen.zugehoerigkeiten()).toEqual([{ listeId: 'b1', buchId: 'x' }]);
    expect(await new SqliteRegalRepository(db).regal('b1')).toBeUndefined();
  });

  it('SQLite v14 → v15: gespeicherte Regale bleiben, eigenes Wandbild fehlt noch (REQ-147)', async () => {
    const db = await nodeSqlite();
    await migrieren(db, MIGRATIONEN.filter((m) => m.version <= 14));
    await db.ausfuehren("INSERT INTO regal (liste_id, brettabstand_cm, wand, brett, geaendert) VALUES ('b1', 30, 'helles-holz', 'walnuss', 'x')");
    expect(await migrieren(db)).toBe(MIGRATIONEN[MIGRATIONEN.length - 1].version);
    const r = await new SqliteRegalRepository(db).regal('b1');
    expect(r?.einstellungen).toEqual({ brettabstandCm: 30, wand: 'helles-holz', brett: 'walnuss' });
  });

  it('SQLite v15 → v17: gespeicherte Regale bleiben, Kopfschrift ist „dunkel“; Bücherziel und Bretter unverändert (REQ-151, REQ-153)', async () => {
    const db = await nodeSqlite();
    await migrieren(db, MIGRATIONEN.filter((m) => m.version <= 15));
    await db.ausfuehren("INSERT INTO regal (liste_id, brettabstand_cm, wand, brett, wand_bild, geaendert) VALUES ('b1', 30, 'helles-holz', 'filigran', NULL, 'x')");
    expect(await migrieren(db)).toBe(MIGRATIONEN[MIGRATIONEN.length - 1].version);
    const r = await new SqliteRegalRepository(db).regal('b1');
    expect(r?.einstellungen).toEqual({ brettabstandCm: 30, wand: 'helles-holz', brett: 'filigran' });
    expect(kopfschriftVon(r?.einstellungen)).toBe('dunkel');
  });

  it('IndexedDB v11 → v12: Listen bleiben, Regal-Store ist nutzbar', async () => {
    const fabrik = new IDBFactory();
    const alt = new IndexedDbListenRepository(fabrik, 'm');
    await alt.listeSpeichern({ id: 'b1', art: 'bibliothek', name: 'Zuhause' });
    const regale = new IndexedDbRegalRepository(fabrik, 'm');
    expect(await regale.regale()).toEqual([]);
    expect((await new IndexedDbListenRepository(fabrik, 'm').listen()).map((l) => l.name)).toEqual(['Zuhause']);
  });
});
