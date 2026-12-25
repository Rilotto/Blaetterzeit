/**
 * Jede Migration ist nach einem Abbruch wiederholbar (REQ-189): Bricht sie vor oder nach einer beliebigen Anweisung ab,
 * ergibt der nächste Lauf dasselbe Schema und dieselben Daten wie ein ungestörter.
 */
import { describe, expect, it, vi } from 'vitest';
import { SqliteBookRepository, buchzeilenLesen } from '@/storage/SqliteBookRepository';
import { MIGRATIONEN, migrieren } from '@/storage/sqlite/migrationen';
import type { SqlVerbindung, SqlWert } from '@/storage/sqlite/SqlVerbindung';
import { nodeSqlite } from './nodeSqlite';

/** Benötigter Ausschnitt von node:fs (das Projekt bindet keine Node-Typen ein). */
interface Dateien {
  mkdtempSync(praefix: string): string;
  readFileSync(pfad: string): Uint8Array;
  writeFileSync(pfad: string, daten: Uint8Array): void;
  rmSync(pfad: string, o: { recursive: boolean; force: boolean }): void;
}

const T = '2026-01-01T00:00:00.000Z';
type Zeile = Record<string, SqlWert>;
/** Bestand mit allen Fällen, die Datenübernahmen verändern; Spalten, die es noch nicht gibt, entfallen. */
const BESTAND: Record<string, Zeile[]> = {
  buch: [
    { id: 'a', titel: 'A', status: 'gelesen', autor: 'Michael Ende', geaendert: T, bandnummer: 3, unterformat: 'weissNicht', format: 'hardcover', sitzungen: '[{"zeitpunkt":"x"}]' },
    { id: 'b', titel: 'B', status: 'ungelesen', autor: 'Homer', geaendert: T, bandnummer: null, unterformat: 'taschenbuch', format: 'print' },
    { id: 'c', titel: 'C', status: 'ungelesen', autor: null, geaendert: T, band_zehntel: 25, vorname: 'Eigener', nachname: 'Name' },
    { id: 'd', titel: 'D', status: 'ungelesen', autor: 'A, B; C', geaendert: T, bandnummer: 0 },
  ],
  buch_bild: ['cover', 'ruecken', 'schnitt'].map((bereich) => ({ buch_id: 'a', bereich, datei: `${bereich}.jpg`, kopf: 'k', base64: 1, geaendert: T })),
  liste: [
    { id: 's', art: 'saga', name: 'S', geaendert: T },
    { id: 'bib', art: 'bibliothek', name: 'Alle Bücher', geaendert: T },
  ],
  liste_buch: [
    { liste_id: 's', buch_id: 'a', band: 7, geaendert: T },
    { liste_id: 's', buch_id: 'b', band: 2, geaendert: T },
    { liste_id: 'bib', buch_id: 'b', band: 1, geaendert: T },
  ],
  zitat: [{ id: 'z', buch_id: 'a', text: 'Zitat', angelegt_am: T, geaendert: T }],
  profil: [{ schluessel: 'name', wert: 'N', geaendert: T }],
  jahresziel: [{ jahr: 2026, ziel: 12, geaendert: T }],
  regal: [{ liste_id: 'bib', brettabstand_cm: 30, wand: 'w', brett: 'b', geaendert: T }],
};

const bis = (version: number) => MIGRATIONEN.filter((m) => m.version <= version);

async function standVor(version: number): Promise<SqlVerbindung> {
  const db = await nodeSqlite();
  await migrieren(db, bis(version - 1));
  for (const [tabelle, zeilen] of Object.entries(BESTAND)) {
    const spalten = new Set((await db.abfragen<{ name: string }>(`PRAGMA table_info(${tabelle})`)).map((s) => s.name));
    if (spalten.size === 0) continue;
    for (const zeile of zeilen) {
      const paare = Object.entries(zeile).filter(([s]) => spalten.has(s));
      await db.ausfuehren(`INSERT INTO ${tabelle} (${paare.map(([s]) => s).join(', ')}) VALUES (${paare.map(() => '?').join(', ')})`, paare.map(([, w]) => w));
    }
  }
  return db;
}

/** Bricht vor bzw. nach dem n-ten Zugriff (lesend oder schreibend) ab. */
function mitAbbruch(db: SqlVerbindung, n: number, danach: boolean): SqlVerbindung {
  let zugriffe = 0;
  const zugriff = async <E>(f: () => Promise<E>): Promise<E> => {
    zugriffe += 1;
    if (zugriffe !== n) return f();
    if (danach) await f();
    throw new Error('Abbruch');
  };
  return { ausfuehren: (s, p) => zugriff(() => db.ausfuehren(s, p)), abfragen: (s, p) => zugriff(() => db.abfragen(s, p)) };
}

/** Schema und alle Zeilen aller Tabellen. */
async function inhalt(db: SqlVerbindung) {
  const schema = await db.abfragen<{ type: string; name: string; sql: string | null }>('SELECT type, name, sql FROM sqlite_master ORDER BY type, name');
  const daten: Record<string, unknown> = {};
  for (const t of schema) if (t.type === 'table') daten[t.name] = await db.abfragen(`SELECT * FROM ${t.name} ORDER BY rowid`);
  return { schema, daten };
}

describe('Migrationen nach einem Abbruch', () => {
  it.each(MIGRATIONEN.map((m) => m.version))('Version %i: vor und nach jeder Anweisung abgebrochen, auch zweimal → Ergebnis wie ungestört', async (version) => {
    const ungestoert = await standVor(version);
    await migrieren(ungestoert, bis(version));
    const soll = await inhalt(ungestoert);
    await migrieren(ungestoert);
    const sollEnde = await inhalt(ungestoert);
    let abbrueche = 0;
    for (const danach of [false, true]) {
      for (let n = 1; ; n++) {
        const db = await standVor(version);
        const gescheitert = await migrieren(mitAbbruch(db, n, danach), bis(version)).then(
          () => false,
          (f: Error) => f.message === 'Abbruch' || Promise.reject(f),
        );
        if (!gescheitert) break;
        abbrueche += 1;
        // Zweiter Abbruch an wechselnder Stelle, danach ungestört.
        await migrieren(mitAbbruch(db, (n % 7) + 1, danach), bis(version)).catch((f: Error) => expect(f.message).toBe('Abbruch'));
        await migrieren(db, bis(version));
        expect(await inhalt(db), `Abbruch ${danach ? 'nach' : 'vor'} Zugriff ${n}`).toEqual(soll);
        await migrieren(db);
        expect(await inhalt(db)).toEqual(sollEnde);
      }
    }
    // Mindestens: Versionstabelle, Version lesen, eine Anweisung, Version eintragen.
    expect(abbrueche).toBeGreaterThanOrEqual(8);
  });

  it('der Bestand prüft die Datenübernahmen: Band, Unterformat, Autor', async () => {
    const db = await standVor(12);
    await migrieren(db);
    expect(await db.abfragen('SELECT id, band_zehntel, format, unterformat, nachname FROM buch ORDER BY id')).toEqual([
      { id: 'a', band_zehntel: 30, format: 'print', unterformat: null, nachname: 'Ende' },
      { id: 'b', band_zehntel: 20, format: 'print', unterformat: 'taschenbuch', nachname: 'Homer' },
      { id: 'c', band_zehntel: null, format: null, unterformat: null, nachname: null },
      { id: 'd', band_zehntel: null, format: null, unterformat: null, nachname: expect.any(String) },
    ]);
  });

  it('ein anderer Fehler beim Anlegen einer Spalte wird nicht verschluckt', async () => {
    const db = await nodeSqlite();
    await expect(migrieren(db, [{ version: 1, beschreibung: '', anweisungen: ['ALTER TABLE fehlt ADD COLUMN x TEXT'] }])).rejects.toThrow('no such table');
  });
});

describe('Bücher beim Öffnen lesen', () => {
  it('beschädigte Tabelle scheitert, obwohl Schema und Version lesbar sind', async () => {
    const modul = 'node:fs';
    const fs = (await import(/* @vite-ignore */ modul)) as Dateien;
    const ordner = fs.mkdtempSync('/tmp/bz-');
    try {
      const pfad = `${ordner}/db`;
      const db = await nodeSqlite(pfad);
      await migrieren(db);
      const repo = new SqliteBookRepository(db);
      for (let i = 0; i < 40; i++) await repo.save({ id: `b${i}`, titel: `T${i}`, status: 'ungelesen', rezension: 'x'.repeat(3000) });
      expect(await buchzeilenLesen(db)).toHaveLength(40);
      const [{ page_size: seite }] = await db.abfragen<{ page_size: number }>('PRAGMA page_size');
      // Hinteres Drittel der Datei (nur Buchzeilen) überschreiben.
      const datei = fs.readFileSync(pfad);
      datei.fill(0xff, Math.floor(((datei.length / seite) * 2) / 3) * seite);
      fs.writeFileSync(pfad, datei);
      const neu = await nodeSqlite(pfad);
      expect(await migrieren(neu)).toBe(MIGRATIONEN.at(-1)!.version);
      await expect(buchzeilenLesen(neu)).rejects.toThrow(/malformed/);
    } finally {
      fs.rmSync(ordner, { recursive: true, force: true });
    }
  });

  it('inhaltlich ungültige Zeile: Lesen gelingt, die übrigen Bücher sind da, die Zeile bleibt gespeichert', async () => {
    const db = await nodeSqlite();
    await migrieren(db);
    await db.ausfuehren("INSERT INTO buch (id, titel, status, genres, geaendert) VALUES ('x', 'X', 'unbekannt', '{kaputt', 't')");
    const warnung = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const repo = new SqliteBookRepository(db);
    await repo.save({ id: 'm', titel: 'Momo', status: 'ungelesen' });
    expect((await repo.list()).map((b) => b.titel)).toEqual(['Momo']);
    expect(warnung).toHaveBeenCalledOnce();
    warnung.mockRestore();
    expect(await buchzeilenLesen(db)).toHaveLength(2);
  });
});
