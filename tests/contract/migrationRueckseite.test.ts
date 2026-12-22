/**
 * SQLite-Migration 21 (REQ-168, REQ-169): `buch_bild` lässt die Rückseite zu, neue Tabelle `buch_bild_vorlage`. Sie läuft
 * auf dem Gerät ohne Transaktion: Nach einem Abbruch vor oder nach jeder einzelnen Anweisung muss der nächste Start sie
 * ohne Datenverlust beenden.
 */
import { describe, expect, it } from 'vitest';
import { MIGRATIONEN, migrieren, schemaVersion } from '@/storage/sqlite/migrationen';
import type { SqlVerbindung } from '@/storage/sqlite/SqlVerbindung';
import { nodeSqlite } from './nodeSqlite';

const T = '2026-01-01T00:00:00.000Z';
const ZEILEN = ['a', 'b', 'c'].flatMap((buch) =>
  ['cover', 'ruecken', 'schnitt'].map((bereich, i) => ({
    buch_id: buch,
    bereich,
    datei: `bilder/${buch}-${bereich}.jpg`,
    kopf: 'data:image/jpeg;base64',
    base64: i === 2 ? 0 : 1,
    geaendert: T,
  })),
);
const BIS_21 = MIGRATIONEN.filter((m) => m.version <= 21);
const alleZeilen = (db: SqlVerbindung) => db.abfragen('SELECT * FROM buch_bild ORDER BY buch_id, bereich');

async function stand20(): Promise<SqlVerbindung> {
  const db = await nodeSqlite();
  await migrieren(db, MIGRATIONEN.filter((m) => m.version <= 20));
  for (const z of ZEILEN) {
    await db.ausfuehren('INSERT INTO buch_bild (buch_id, bereich, datei, kopf, base64, geaendert) VALUES (?, ?, ?, ?, ?, ?)', [
      z.buch_id,
      z.bereich,
      z.datei,
      z.kopf,
      z.base64,
      z.geaendert,
    ]);
  }
  return db;
}

/** Bricht vor bzw. nach der n-ten schreibenden Anweisung ab. */
function mitAbbruch(db: SqlVerbindung, n: number, danach: boolean): SqlVerbindung & { protokoll: string[] } {
  const protokoll: string[] = [];
  return {
    protokoll,
    async ausfuehren(sql, p) {
      const treffer = protokoll.length + 1 === n;
      if (treffer && !danach) throw new Error('Abbruch');
      await db.ausfuehren(sql, p);
      protokoll.push(sql);
      if (treffer) throw new Error('Abbruch');
    },
    abfragen: (sql, p) => db.abfragen(sql, p),
  };
}

async function pruefeFertig(db: SqlVerbindung) {
  expect(await schemaVersion(db)).toBe(21);
  expect(await alleZeilen(db)).toEqual(ZEILEN);
  expect(await db.abfragen("SELECT name FROM sqlite_master WHERE name = 'buch_bild_neu'")).toEqual([]);
  await db.ausfuehren("INSERT INTO buch_bild VALUES ('a', 'rueckseite', 'd', 'k', 1, 't')");
  await expect(db.ausfuehren("INSERT INTO buch_bild VALUES ('a', 'klappentext', 'd', 'k', 1, 't')")).rejects.toThrow();
  // Primärschlüssel bleibt erhalten.
  await expect(db.ausfuehren("INSERT INTO buch_bild VALUES ('a', 'cover', 'd', 'k', 1, 't')")).rejects.toThrow();
  await db.ausfuehren("INSERT INTO buch_bild_vorlage VALUES ('a', 'rueckseite', 'd', 'k', 1, NULL, 't')");
}

describe('Migration 21', () => {
  it('ohne Abbruch: alle Zeilen erhalten, Rückseite zugelassen', async () => {
    const db = await stand20();
    expect(await migrieren(db, BIS_21)).toBe(21);
    await pruefeFertig(db);
  });

  it('Abbruch vor und nach jeder Anweisung: der nächste Lauf beendet sie ohne Datenverlust', async () => {
    const abgebrochenNach = new Set<string>();
    for (const danach of [false, true]) {
      for (let n = 1; ; n++) {
        const db = await stand20();
        const v = mitAbbruch(db, n, danach);
        const durchgelaufen = await migrieren(v, BIS_21).then(
          () => true,
          () => false,
        );
        if (durchgelaufen) {
          // CREATE schema_version, 6 Schritte Umbau und Vorlagentabelle, Version eintragen.
          expect(n).toBeGreaterThan(7);
          break;
        }
        if (danach) abgebrochenNach.add(v.protokoll.at(-1)!.trim().split(/\s+/).slice(0, 2).join(' '));
        await migrieren(db, BIS_21);
        await pruefeFertig(db);
      }
    }
    // Das Fenster zwischen DROP und RENAME ist dabei.
    expect(abgebrochenNach).toContain('DROP TABLE');
    expect(abgebrochenNach).toContain('ALTER TABLE');
  });

  it('zwei Abbrüche hintereinander an beliebigen Stellen verlieren nichts', async () => {
    for (let a = 1; a <= 8; a++) {
      for (let b = 1; b <= 8; b++) {
        const db = await stand20();
        await migrieren(mitAbbruch(db, a, true), BIS_21).catch(() => undefined);
        await migrieren(mitAbbruch(db, b, true), BIS_21).catch(() => undefined);
        await migrieren(db, BIS_21);
        await pruefeFertig(db);
      }
    }
  });
});
