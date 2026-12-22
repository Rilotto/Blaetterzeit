/**
 * Update-Test (Sprint 11, technische Aufgabe): Daten anlegen bzw. nach dem Update prüfen.
 *
 * Läuft NICHT in der normalen Testsuite, sondern nur über scripts/update-test/vitest.config.mts, gesteuert über
 * Umgebungsvariablen:
 *  - UPDATE_TEST_MODUS = "anlegen" | "pruefen"
 *  - UPDATE_TEST_DB    = Pfad der vom Gerät geholten SQLite-Datei (blaetterzeitSQLite.db)
 *  - UPDATE_TEST_DATEIEN = Ordner, der dem Verzeichnis „Data“ (files/) der App entspricht, mit bilder/…
 *      anlegen: wird gefüllt und danach aufs Gerät kopiert; pruefen: nach dem Update vom Gerät geholt
 *  - UPDATE_TEST_ERWARTUNG = Ordner für den beim Anlegen festgehaltenen Stand (Bilddateien und Zeilen)
 *  - UPDATE_TEST_SRC   = src-Ordner, aus dem '@/…' aufgelöst wird
 *      anlegen: src der BASISVERSION (Daten so schreiben, wie die alte Version sie schreibt)
 *      pruefen: src der AKTUELLEN Version (Daten so lesen, wie die neue Version sie liest)
 *
 * Datenzugriff ausschließlich über die Repository-Schnittstellen (ADR-0002) auf einer SqlVerbindung über node:sqlite.
 * Beim Prüfen wird bewusst NICHT migriert: Die Schemaversion muss die neue App selbst hochgezogen haben.
 */
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { crc32, deflateSync } from 'node:zlib';
import { expect, it } from 'vitest';
import type { SqlVerbindung, SqlWert } from '@/storage/sqlite/SqlVerbindung';
import { MIGRATIONEN, migrieren, schemaVersion } from '@/storage/sqlite/migrationen';
import { GeraeteImageStore, type Dateiablage } from '@/storage/GeraeteImageStore';
import { SqliteBookRepository } from '@/storage/SqliteBookRepository';
import { SqliteListenRepository } from '@/storage/SqliteListenRepository';
import { SqliteRegalRepository } from '@/storage/SqliteRegalRepository';
import { SqliteZitatRepository } from '@/storage/SqliteZitatRepository';

const BUCH_ID = '7d3c2a1e-5b4f-4c6d-8e9f-0a1b2c3d4e5f';
const LISTE_ID = '1f2e3d4c-5b6a-4978-8877-665544332211';
const ZITAT_ID = 'a0b1c2d3-e4f5-4a6b-9c8d-7e6f5a4b3c2d';
const SITZUNG = '2026-11-20T18:00:00.000Z';
const BIBLIOTHEK_ID = '3c4d5e6f-7081-4b92-8ca3-b4c5d6e7f809';
const BRETT_ID = '5e6f7081-92a3-4cb4-9dc5-e6f708192a3b';
const BEWERTUNGEN = { sterne: 4, spice: 2 } as const;
const REZENSION = 'Updatetest-Rezension\nmit Umbruch, Ümläuten und „Anführung“.';
/** Bilder des Testbuchs: Bereich, Größe in px und Grundfarbe. Die Rückseite gibt es erst ab 0.18.2. */
const BILDER = [
  { bereich: 'ruecken', breite: 60, hoehe: 480, farbe: [150, 60, 40] },
  { bereich: 'cover', breite: 320, hoehe: 480, farbe: [40, 90, 150] },
  { bereich: 'schnitt', breite: 60, hoehe: 480, farbe: [225, 205, 160] },
] as const;
/** Regal mit dem Testbuch auf einem festen Platz (REQ-131, REQ-132). */
const REGAL = {
  listeId: BIBLIOTHEK_ID,
  einstellungen: { brettabstandCm: 33, wand: 'helles-holz', brett: 'schlicht' },
  bretter: [
    { id: '4d5e6f70-8192-4ba3-9cb4-d5e6f708192a', name: '', gesperrt: false },
    { id: BRETT_ID, name: 'Updatetest-Brett', gesperrt: false },
  ],
  objekte: [
    { id: '6f708192-a3b4-4dc5-8ed6-f708192a3b4c', art: 'buch' as const, buchId: BUCH_ID, brettId: BRETT_ID, xCm: 7.5, lage: 'cover' as const, liegtAuf: null, fixiert: false },
  ],
};

type BildZeile = Record<'buch_id' | 'bereich' | 'datei' | 'kopf' | 'geaendert', string> & { base64: number };
interface Erwartung {
  zeilen: BildZeile[];
  dataUrls: Record<string, string>;
}
const BILDZEILEN = 'SELECT buch_id, bereich, datei, kopf, base64, geaendert FROM buch_bild WHERE buch_id = ? ORDER BY bereich';

/** Echtes PNG mit Streifen und hellem Rahmen, damit es auf den Bildschirmfotos als Testbild erkennbar ist. */
function testbild(breite: number, hoehe: number, farbe: readonly number[]): string {
  const roh = Buffer.alloc(hoehe * (1 + breite * 3));
  for (let y = 0; y < hoehe; y++) {
    for (let x = 0; x < breite; x++) {
      const rand = Math.min(x, y, breite - 1 - x, hoehe - 1 - y) < 8;
      const streifen = Math.floor((x + y) / 24) % 2 === 0 ? 0 : 25;
      const i = y * (1 + breite * 3) + 1 + x * 3;
      for (let k = 0; k < 3; k++) roh[i + k] = rand ? 245 : farbe[k] + streifen;
    }
  }
  const teil = (typ: string, daten: Buffer): Buffer => {
    const inhalt = Buffer.concat([Buffer.from(typ, 'latin1'), daten]);
    const laenge = Buffer.alloc(4);
    laenge.writeUInt32BE(daten.length);
    const pruefsumme = Buffer.alloc(4);
    pruefsumme.writeUInt32BE(crc32(inhalt));
    return Buffer.concat([laenge, inhalt, pruefsumme]);
  };
  const kopf = Buffer.alloc(13);
  kopf.writeUInt32BE(breite, 0);
  kopf.writeUInt32BE(hoehe, 4);
  kopf.set([8, 2, 0, 0, 0], 8); // 8 Bit je Kanal, RGB
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), teil('IHDR', kopf), teil('IDAT', deflateSync(roh)), teil('IEND', Buffer.alloc(0))]);
  return `data:image/png;base64,${png.toString('base64')}`;
}

/**
 * Dateiablage im Ordner `wurzel` mit demselben Dateiinhalt wie capacitorDateiablage (Verzeichnis „Data“): Base64-Daten
 * stehen entschlüsselt in der Datei, andere als UTF-8-Text.
 */
const ordnerAblage = (wurzel: string): Dateiablage => ({
  async schreiben(datei, daten, base64) {
    mkdirSync(dirname(join(wurzel, datei)), { recursive: true });
    writeFileSync(join(wurzel, datei), daten, base64 ? 'base64' : 'utf8');
  },
  async lesen(datei, base64) {
    return readFileSync(join(wurzel, datei), base64 ? 'base64' : 'utf8');
  },
  async loeschen(datei) {
    rmSync(join(wurzel, datei));
  },
});

interface Anweisung {
  run(...p: SqlWert[]): unknown;
  all(...p: SqlWert[]): Record<string, unknown>[];
}
interface DatabaseSync {
  prepare(sql: string): Anweisung;
  exec(sql: string): void;
  close(): void;
}

async function oeffnen(pfad: string): Promise<{ db: DatabaseSync; v: SqlVerbindung }> {
  const modul = 'node:sqlite';
  const { DatabaseSync } = (await import(/* @vite-ignore */ modul)) as { DatabaseSync: new (pfad: string) => DatabaseSync };
  const db = new DatabaseSync(pfad);
  const v: SqlVerbindung = {
    async ausfuehren(sql, parameter = []) {
      db.prepare(sql).run(...parameter);
    },
    async abfragen<T extends Record<string, unknown>>(sql: string, parameter: SqlWert[] = []) {
      return db.prepare(sql).all(...parameter).map((z) => ({ ...z }) as T);
    },
  };
  return { db, v };
}

const modus = process.env.UPDATE_TEST_MODUS;
const pfad = process.env.UPDATE_TEST_DB ?? '';
const dateienOrdner = process.env.UPDATE_TEST_DATEIEN ?? '';
const erwartungOrdner = process.env.UPDATE_TEST_ERWARTUNG ?? '';
// Schemaversion der Basis nach dem Anlegen; liegt neben der DB, aber nicht als bz.db* (holen() löscht diese).
const basisVersionDatei = () => join(dirname(pfad), 'basis-schemaversion.txt');

/** Version der Migration „Bandnummer aus liste_buch.band übernehmen“ (REQ-112, AK-10), undefined wenn nicht vorhanden. */
function ak10Version(): number | undefined {
  return MIGRATIONEN.find((m) => m.beschreibung.includes('REQ-112, AK-10'))?.version;
}

/** Neue Bereiche (Rückseite, Vorlage) auf einer Kopie der aktualisierten Daten speichern; der Bestand bleibt unberührt. */
async function neueBereicheInKopie(erwartung: Erwartung): Promise<void> {
  const kopie = mkdtempSync(join(tmpdir(), 'bz-kopie-'));
  copyFileSync(pfad, join(kopie, 'bz.db'));
  cpSync(dateienOrdner, join(kopie, 'files'), { recursive: true });
  const { db, v } = await oeffnen(join(kopie, 'bz.db'));
  try {
    const store = new GeraeteImageStore(v, ordnerAblage(join(kopie, 'files')));
    const rueckseite = testbild(320, 480, [60, 130, 80]);
    const vorlage = {
      bild: testbild(400, 600, [120, 60, 130]),
      ecken: [{ x: 0.1, y: 0.1 }, { x: 0.9, y: 0.1 }, { x: 0.9, y: 0.9 }, { x: 0.1, y: 0.9 }],
    } as Parameters<typeof store.put>[3];
    expect(await store.get(BUCH_ID, 'rueckseite'), 'Rückseite nach dem Update noch leer').toBeUndefined();
    await store.put(BUCH_ID, 'rueckseite', rueckseite, vorlage);
    expect(await store.get(BUCH_ID, 'rueckseite'), 'Rückseite gespeichert').toBe(rueckseite);
    expect(await store.getVorlage(BUCH_ID, 'rueckseite'), 'Vorlage gespeichert').toEqual(vorlage);
    for (const [bereich, url] of Object.entries(erwartung.dataUrls)) {
      expect(await store.get(BUCH_ID, bereich as Parameters<typeof store.get>[1]), `Bild „${bereich}“ neben der neuen Rückseite`).toBe(url);
    }
  } finally {
    db.close();
    rmSync(kopie, { recursive: true, force: true });
  }
}

it(`Update-Test: ${modus ?? '(kein Modus)'}`, async () => {
  expect(['anlegen', 'pruefen']).toContain(modus);
  expect(pfad, 'UPDATE_TEST_DB fehlt').not.toBe('');
  expect(dateienOrdner, 'UPDATE_TEST_DATEIEN fehlt').not.toBe('');
  expect(erwartungOrdner, 'UPDATE_TEST_ERWARTUNG fehlt').not.toBe('');
  const { db, v } = await oeffnen(pfad);
  try {
    const buecher = new SqliteBookRepository(v);
    const listen = new SqliteListenRepository(v);
    const zitate = new SqliteZitatRepository(v);
    const regale = new SqliteRegalRepository(v);
    const bilder = new GeraeteImageStore(v, ordnerAblage(dateienOrdner));

    if (modus === 'anlegen') {
      // Die Basis-App hat die Datei beim ersten Start angelegt; Migrieren ist hier nur eine Absicherung (idempotent).
      await migrieren(v);
      const basisHatAk10 = ak10Version() !== undefined;
      await buecher.save({
        id: BUCH_ID,
        titel: 'Updatetest Fourth Wing',
        // Basis vor REQ-156 speichert „autor“; ab REQ-156 gelten Vor- und Nachname (das jeweils andere wird ignoriert).
        autor: 'Rebecca Yarros',
        vorname: 'Rebecca',
        nachname: 'Yarros',
        status: 'am_lesen',
        seitenanzahl: 400,
        aktuelleSeite: 42,
        sitzungen: [{ zeitpunkt: SITZUNG, seite: 42 }],
        bewertungen: BEWERTUNGEN,
        rezension: REZENSION,
        // Enthält schon die Basis die AK-10-Migration, kennt sie die Bandnummer am Buch: dann direkt setzen,
        // damit das Update sie erhalten muss. Sonst bleibt sie leer und muss aus der Zugehörigkeit entstehen.
        ...(basisHatAk10 ? { bandnummer: 1 } : {}),
      } as Parameters<typeof buecher.save>[0]);
      await listen.listeSpeichern({ id: LISTE_ID, art: 'saga', name: 'Updatetest Empyrean' });
      // Basisversion: Band 1 an der Zugehörigkeit (vor REQ-112). Das Buch selbst hat keine Bandnummer.
      // Cast, weil die aktuelle Zugehoerigkeit kein „band“ mehr kennt; die Basisversion speichert es.
      await listen.zuordnen({ listeId: LISTE_ID, buchId: BUCH_ID, band: 1 } as Parameters<typeof listen.zuordnen>[0]);
      await zitate.speichern({ id: ZITAT_ID, buchId: BUCH_ID, text: 'Ich bin nicht das Feuer.', sprecher: 'Violet', seite: 312, angelegtAm: SITZUNG });
      await listen.listeSpeichern({ id: BIBLIOTHEK_ID, art: 'bibliothek', name: 'Updatetest Bibliothek' });
      await listen.zuordnen({ listeId: BIBLIOTHEK_ID, buchId: BUCH_ID });
      await regale.regalSpeichern(REGAL);

      const dataUrls: Record<string, string> = {};
      for (const b of BILDER) {
        dataUrls[b.bereich] = testbild(b.breite, b.hoehe, b.farbe);
        await bilder.put(BUCH_ID, b.bereich, dataUrls[b.bereich]);
      }
      const zeilen = await v.abfragen<BildZeile>(BILDZEILEN, [BUCH_ID]);
      expect(zeilen, 'Bildzeilen angelegt').toHaveLength(BILDER.length);
      cpSync(dateienOrdner, join(erwartungOrdner, 'files'), { recursive: true });
      writeFileSync(join(erwartungOrdner, 'bilder.json'), JSON.stringify({ zeilen, dataUrls } satisfies Erwartung));

      const basisVersion = await schemaVersion(v);
      writeFileSync(basisVersionDatei(), String(basisVersion));
      console.log(`Basis: Schemaversion ${basisVersion}, Bandnummer am Buch ${basisHatAk10 ? 'gesetzt' : 'leer'}, Testdaten angelegt`);
    } else {
      // Beweis, dass die neue App die Datei tatsächlich geöffnet und migriert hat (sonst liefe sie ggf. im
      // Arbeitsspeicher-Rückfall und die Datei bliebe unberührt).
      const ziel = Math.max(...MIGRATIONEN.map((m) => m.version));
      const zeilen = await v.abfragen<{ version: number | null }>('SELECT MAX(version) AS version FROM schema_version');
      expect(zeilen[0]?.version, 'Schemaversion nach dem Update (von der neuen App migriert)').toBe(ziel);

      const buch = await buecher.get(BUCH_ID);
      expect(buch, 'Buch nach dem Update vorhanden').toBeDefined();
      // REQ-156: der bisherige Autor „Rebecca Yarros“ ist in Vor- und Nachname aufgeteilt (Migration 18).
      expect(buch).toMatchObject({ titel: 'Updatetest Fourth Wing', vorname: 'Rebecca', nachname: 'Yarros', status: 'am_lesen', seitenanzahl: 400, aktuelleSeite: 42 });
      expect(buch!.sitzungen?.map((s) => s.zeitpunkt), 'Sitzung nach dem Update vorhanden').toEqual([SITZUNG]);

      expect(await listen.listen()).toContainEqual(expect.objectContaining({ id: LISTE_ID, art: 'saga', name: 'Updatetest Empyrean' }));
      // REQ-112 AK-10: Lag die Basis vor der Migration, ist Band 1 der Zugehörigkeit zur Bandnummer des Buches
      // geworden. Enthielt die Basis sie schon, wurde die Bandnummer direkt am Buch gesetzt und muss erhalten sein.
      // In beiden Fällen 1 – fehlt sie, ist das ein Datenverlust. Die Zugehörigkeit besteht weiter.
      const basisVersion = Number(readFileSync(basisVersionDatei(), 'utf8'));
      const ak10 = ak10Version();
      expect(Number.isInteger(basisVersion), 'Basis-Schemaversion aus dem Anlegen-Schritt').toBe(true);
      const meldung =
        ak10 !== undefined && basisVersion < ak10
          ? `Bandnummer aus der Saga-Zugehörigkeit übernommen (REQ-112, AK-10; Basis v${basisVersion} < v${ak10})`
          : `In der Basis gesetzte Bandnummer erhalten (Basis v${basisVersion}, schon mit AK-10-Migration)`;
      expect(buch!.bandnummer, meldung).toBe(1);
      expect(await listen.zugehoerigkeiten()).toContainEqual(expect.objectContaining({ listeId: LISTE_ID, buchId: BUCH_ID }));

      expect(await zitate.alle()).toContainEqual(
        expect.objectContaining({ id: ZITAT_ID, buchId: BUCH_ID, text: 'Ich bin nicht das Feuer.', sprecher: 'Violet', seite: 312 }),
      );

      expect(buch!.bewertungen, 'Bewertungen erhalten').toEqual(BEWERTUNGEN);
      expect(buch!.rezension, 'Rezension erhalten').toBe(REZENSION);
      expect(await listen.listen()).toContainEqual(expect.objectContaining({ id: BIBLIOTHEK_ID, art: 'bibliothek', name: 'Updatetest Bibliothek' }));
      expect(await listen.zugehoerigkeiten()).toContainEqual(expect.objectContaining({ listeId: BIBLIOTHEK_ID, buchId: BUCH_ID }));
      expect(await regale.regal(BIBLIOTHEK_ID), 'Regal samt Platz des Buches erhalten').toMatchObject(REGAL);

      // Bilder (REQ-019): Zeilen unverändert, Dateien bytegleich, und die neue Fassung liest dieselben Data-URLs.
      const erwartung = JSON.parse(readFileSync(join(erwartungOrdner, 'bilder.json'), 'utf8')) as Erwartung;
      expect(erwartung.zeilen).toHaveLength(BILDER.length);
      expect(await v.abfragen<BildZeile>(BILDZEILEN, [BUCH_ID]), 'Zeilen in buch_bild unverändert').toEqual(erwartung.zeilen);
      for (const z of erwartung.zeilen) {
        const vorher = readFileSync(join(erwartungOrdner, 'files', z.datei));
        const nachher = readFileSync(join(dateienOrdner, z.datei));
        expect(nachher.equals(vorher), `Bilddatei „${z.bereich}“ (${z.datei}) bytegleich, vorher ${vorher.length}, nachher ${nachher.length} Bytes`).toBe(true);
        expect(await bilder.get(BUCH_ID, z.bereich as Parameters<typeof bilder.get>[1]), `Bild „${z.bereich}“ lesbar`).toBe(erwartung.dataUrls[z.bereich]);
      }
      // Die Kopie braucht den vollständigen Stand in der Hauptdatei.
      db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
      await neueBereicheInKopie(erwartung);
      console.log(`Neu: Schemaversion ${ziel}; Buch, Sitzung, Listen, Bandnummer, Zitat, Bewertung, Rezension, Regalplatz und ${erwartung.zeilen.length} Bilder erhalten, Rückseite mit Vorlage speicherbar`);
    }
  } finally {
    // WAL in die Hauptdatei schreiben, damit nur diese eine Datei zurück aufs Gerät muss.
    db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
    db.close();
  }
});
