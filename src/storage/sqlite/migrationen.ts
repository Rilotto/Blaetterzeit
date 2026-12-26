import { autorAufteilen } from '../../domain/autor';
import type { SqlVerbindung } from './SqlVerbindung';

/**
 * Versionierte Schemaänderungen der lokalen SQLite-Datenbank (ADR-0002).
 * Regeln: Einträge werden nur angehängt, nie geändert oder entfernt. Jede Migration läuft ohne Transaktion und muss nach
 * einem Abbruch an jeder Stelle wiederholbar sein: `CREATE … IF NOT EXISTS`, `ALTER TABLE … ADD COLUMN` (vorhandene
 * Spalten überspringt `migrieren`), Datenübernahmen mit gleichem Ergebnis bei Wiederholung.
 */
export interface Migration {
  version: number;
  beschreibung: string;
  anweisungen: string[];
  /** Optionaler Datenschritt nach den Anweisungen, wenn sich Daten nicht in reinem SQL umbauen lassen (z. B. REQ-156). */
  daten?: (db: SqlVerbindung) => Promise<void>;
}

export const MIGRATIONEN: readonly Migration[] = [
  {
    version: 1,
    beschreibung: 'Zuordnung der Bilder zu Buch und Bereich (REQ-019)',
    anweisungen: [
      `CREATE TABLE IF NOT EXISTS buch_bild (
        buch_id TEXT NOT NULL,
        bereich TEXT NOT NULL CHECK (bereich IN ('ruecken', 'cover', 'schnitt')),
        datei TEXT NOT NULL,
        kopf TEXT NOT NULL,
        base64 INTEGER NOT NULL,
        geaendert TEXT NOT NULL,
        PRIMARY KEY (buch_id, bereich)
      )`,
    ],
  },
  {
    version: 2,
    beschreibung: 'Bücher mit allen Angaben (REQ-034, REQ-008, REQ-033)',
    anweisungen: [
      `CREATE TABLE IF NOT EXISTS buch (
        id TEXT NOT NULL PRIMARY KEY,
        titel TEXT NOT NULL,
        status TEXT NOT NULL,
        autor TEXT,
        erscheinungsjahr INTEGER,
        erscheinungsdatum TEXT,
        seitenanzahl INTEGER,
        cover TEXT,
        geaendert TEXT NOT NULL
      )`,
    ],
  },
  {
    version: 3,
    beschreibung: 'Lesefortschritt, Fortschrittsmodus und Sitzungen (REQ-024, REQ-026, REQ-027)',
    anweisungen: [
      'ALTER TABLE buch ADD COLUMN aktuelle_seite INTEGER',
      'ALTER TABLE buch ADD COLUMN fortschritt_prozent INTEGER',
      'ALTER TABLE buch ADD COLUMN fortschrittsmodus TEXT',
      // Sitzungen als JSON-Liste [{ "zeitpunkt": "<ISO>" }]; NULL = keine.
      'ALTER TABLE buch ADD COLUMN sitzungen TEXT',
    ],
  },
  {
    version: 4,
    beschreibung: 'Eintragungsdatum (REQ-041)',
    anweisungen: [
      // ISO-Zeitpunkt des Anlegens; NULL bei vorhandenen Büchern (gelten als älter, Reihenfolge des Anlegens).
      'ALTER TABLE buch ADD COLUMN eingetragen_am TEXT',
    ],
  },
  {
    version: 5,
    beschreibung: 'Bewertungen je Kriterium und eigene Rezension (REQ-045, REQ-049)',
    anweisungen: [
      // JSON-Objekt { "<kriterium>": 1..5 }; NULL = keine Bewertung.
      'ALTER TABLE buch ADD COLUMN bewertungen TEXT',
      // Volltext ohne Längenbegrenzung; NULL = keine Rezension.
      'ALTER TABLE buch ADD COLUMN rezension TEXT',
    ],
  },
  {
    version: 6,
    beschreibung: 'Genres, Tropes, Inhaltswarnungen und Ausgabe: Format, Exemplar, Sonderausgabe, Preis (REQ-052, REQ-053, REQ-058, REQ-059)',
    anweisungen: [
      // JSON-Listen von Namen; NULL = keine.
      'ALTER TABLE buch ADD COLUMN genres TEXT',
      'ALTER TABLE buch ADD COLUMN tropes TEXT',
      'ALTER TABLE buch ADD COLUMN inhaltswarnungen TEXT',
      // IDs aus src/domain/ausgabe.ts; NULL = nicht gewählt.
      'ALTER TABLE buch ADD COLUMN format TEXT',
      'ALTER TABLE buch ADD COLUMN unterformat TEXT',
      'ALTER TABLE buch ADD COLUMN sonderausgabe TEXT',
      'ALTER TABLE buch ADD COLUMN exemplar TEXT',
      // Euro-Cent, ganzzahlig; NULL = kein Preis.
      'ALTER TABLE buch ADD COLUMN preis_cent INTEGER',
    ],
  },
  {
    version: 7,
    beschreibung: 'Ausgabe: Verlag und ISBN (REQ-060, REQ-063)',
    anweisungen: [
      // Freitext; NULL = kein Verlag.
      'ALTER TABLE buch ADD COLUMN verlag TEXT',
      // ISBN-10/-13 ohne Trennzeichen; NULL = keine ISBN.
      'ALTER TABLE buch ADD COLUMN isbn TEXT',
    ],
  },
  {
    version: 8,
    beschreibung: 'Ausgabe: Maße Breite, Höhe, Dicke (REQ-072)',
    anweisungen: [
      // Ganze Millimeter (= cm mit einer Nachkommastelle); NULL = kein Wert.
      'ALTER TABLE buch ADD COLUMN breite_mm INTEGER',
      'ALTER TABLE buch ADD COLUMN hoehe_mm INTEGER',
      'ALTER TABLE buch ADD COLUMN dicke_mm INTEGER',
    ],
  },
  {
    version: 9,
    beschreibung: 'Beendet am; Sitzungen mit Seitenzahl (REQ-085, REQ-084)',
    anweisungen: [
      // Lokaler Kalendertag „JJJJ-MM-TT“; NULL = kein Datum. Sitzungen erhalten „seite“ im vorhandenen
      // JSON der Spalte `sitzungen` (ältere Einträge ohne Seite bleiben gültig), kein Spaltenumbau nötig.
      'ALTER TABLE buch ADD COLUMN beendet_am TEXT',
    ],
  },
  {
    version: 10,
    beschreibung: 'Listen (Sagas, Sammlungen, Bibliotheken), Zugehörigkeit mit Band; Bandnummer aus dem Scan (REQ-095, REQ-096, REQ-099)',
    anweisungen: [
      `CREATE TABLE IF NOT EXISTS liste (
        id TEXT NOT NULL PRIMARY KEY,
        art TEXT NOT NULL CHECK (art IN ('saga', 'sammlung', 'bibliothek')),
        name TEXT NOT NULL,
        geaendert TEXT NOT NULL
      )`,
      // Band: ganze Zahl ≥ 1; NULL = kein Band.
      `CREATE TABLE IF NOT EXISTS liste_buch (
        liste_id TEXT NOT NULL,
        buch_id TEXT NOT NULL,
        band INTEGER,
        geaendert TEXT NOT NULL,
        PRIMARY KEY (liste_id, buch_id)
      )`,
      // Bandnummer aus dem Barcode-Scan; NULL = keine.
      'ALTER TABLE buch ADD COLUMN bandnummer INTEGER',
    ],
  },
  {
    version: 11,
    beschreibung: 'Zitate je Buch, Name im Profil, Jahresziel je Jahr (REQ-105, REQ-107, REQ-104)',
    anweisungen: [
      // Seite: ganze Zahl ≥ 1; NULL = keine. Sprecher („Wer sagt es?“): NULL = keiner. angelegt_am: ISO-Zeitpunkt.
      `CREATE TABLE IF NOT EXISTS zitat (
        id TEXT NOT NULL PRIMARY KEY,
        buch_id TEXT NOT NULL,
        text TEXT NOT NULL,
        sprecher TEXT,
        seite INTEGER,
        angelegt_am TEXT NOT NULL,
        geaendert TEXT NOT NULL
      )`,
      'CREATE INDEX IF NOT EXISTS zitat_buch ON zitat (buch_id)',
      // Angaben zur Person als Schlüssel-Wert-Paare; vorerst nur „name“.
      `CREATE TABLE IF NOT EXISTS profil (
        schluessel TEXT NOT NULL PRIMARY KEY,
        wert TEXT NOT NULL,
        geaendert TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS jahresziel (
        jahr INTEGER NOT NULL PRIMARY KEY,
        ziel INTEGER NOT NULL CHECK (ziel >= 1),
        geaendert TEXT NOT NULL
      )`,
    ],
  },
  {
    version: 12,
    beschreibung: 'Bandnummer gehört zum Buch: Übernahme aus liste_buch.band (REQ-112, AK-10)',
    anweisungen: [
      // Bücher ohne eigene Bandnummer erhalten die kleinste gültige Bandnummer ihrer Saga-Zugehörigkeiten.
      // Eigene Bandnummern (aus dem Scan) bleiben. Zugehörigkeiten bleiben unverändert; die Spalte
      // liste_buch.band wird nicht mehr gelesen oder geschrieben (bleibt als Altbestand erhalten).
      `UPDATE buch SET bandnummer = (
        SELECT MIN(lb.band) FROM liste_buch lb JOIN liste l ON l.id = lb.liste_id
        WHERE lb.buch_id = buch.id AND l.art = 'saga' AND lb.band IS NOT NULL AND lb.band >= 1 AND lb.band = CAST(lb.band AS INTEGER)
      )
      WHERE (bandnummer IS NULL OR bandnummer < 1) AND EXISTS (
        SELECT 1 FROM liste_buch lb JOIN liste l ON l.id = lb.liste_id
        WHERE lb.buch_id = buch.id AND l.art = 'saga' AND lb.band IS NOT NULL AND lb.band >= 1 AND lb.band = CAST(lb.band AS INTEGER)
      )`,
    ],
  },
  {
    version: 13,
    beschreibung: 'Unterformat „Weiß ich nicht“ entfällt: solche Bücher werden „Print“ ohne Unterformat (REQ-058, AK-11)',
    anweisungen: [
      // Alle übrigen Angaben (Sonderausgabe, Exemplar, Maße …) bleiben unverändert.
      "UPDATE buch SET format = 'print', unterformat = NULL WHERE unterformat = 'weissNicht'",
    ],
  },
  {
    version: 14,
    beschreibung: 'Ausstellungsregal je Bibliothek: Einstellungen, Bretter, Objekte (REQ-131, REQ-132)',
    anweisungen: [
      // Ein Regal je Liste der Art „Bibliothek“. Fehlt der Eintrag, gilt das Standardregal (zwei Bretter, 30 cm):
      // bestehende Bibliotheken bleiben erhalten, ihre Bücher sind „nicht ausgestellt“ (abgeleitet, nicht gespeichert).
      `CREATE TABLE IF NOT EXISTS regal (
        liste_id TEXT NOT NULL PRIMARY KEY,
        brettabstand_cm REAL NOT NULL,
        wand TEXT NOT NULL,
        brett TEXT NOT NULL,
        geaendert TEXT NOT NULL
      )`,
      // Reihenfolge über `position` (0 = oberstes Brett unter dem Header-Brett). Name und gesperrt: Teil B.
      `CREATE TABLE IF NOT EXISTS regal_brett (
        id TEXT NOT NULL PRIMARY KEY,
        liste_id TEXT NOT NULL,
        position INTEGER NOT NULL,
        name TEXT NOT NULL DEFAULT '',
        gesperrt INTEGER NOT NULL DEFAULT 0
      )`,
      'CREATE INDEX IF NOT EXISTS regal_brett_liste ON regal_brett (liste_id)',
      // x_cm: linke Kante vom linken Brettende. liegt_auf (Stapel) und fixiert: Teil B; art: Teil A nur „buch“.
      `CREATE TABLE IF NOT EXISTS regal_objekt (
        id TEXT NOT NULL PRIMARY KEY,
        liste_id TEXT NOT NULL,
        art TEXT NOT NULL DEFAULT 'buch',
        buch_id TEXT NOT NULL,
        brett_id TEXT NOT NULL,
        x_cm REAL NOT NULL,
        lage TEXT NOT NULL CHECK (lage IN ('ruecken', 'cover', 'schnitt', 'liegend')),
        liegt_auf TEXT,
        fixiert INTEGER NOT NULL DEFAULT 0
      )`,
      'CREATE INDEX IF NOT EXISTS regal_objekt_liste ON regal_objekt (liste_id)',
      'CREATE INDEX IF NOT EXISTS regal_objekt_buch ON regal_objekt (buch_id)',
    ],
  },
  {
    version: 15,
    beschreibung: 'Eigenes Bild als Wand je Bibliothek (REQ-147)',
    anweisungen: [
      // UUID des Bildes im Bildspeicher; NULL = noch kein eigenes Bild. Wand und Brett bleiben Texte (Katalog-IDs).
      'ALTER TABLE regal ADD COLUMN wand_bild TEXT',
    ],
  },
  {
    version: 16,
    beschreibung: 'Bandnummer mit einer Nachkommastelle, exakt in Zehnteln (REQ-150)',
    anweisungen: [
      // Die Spalte bandnummer ist ganzzahlig angelegt. Neu: band_zehntel (3 → 30, 3,5 → 35) als ganze Zahl, damit die
      // Nachkommastelle exakt bleibt. Vorhandene ganzzahlige Bandnummern werden übernommen; die alte Spalte wird
      // danach weder gelesen noch geschrieben (bleibt als Altbestand erhalten).
      'ALTER TABLE buch ADD COLUMN band_zehntel INTEGER',
      'UPDATE buch SET band_zehntel = CAST(ROUND(bandnummer * 10) AS INTEGER) WHERE bandnummer IS NOT NULL AND bandnummer >= 1',
    ],
  },
  {
    version: 17,
    beschreibung: 'Kopfschrift „hell“/„dunkel“ je Bibliothek (REQ-151)',
    anweisungen: [
      // NULL = „dunkel“ (Standard, auch für bestehende Bibliotheken); gespeichert wird nur „hell“.
      'ALTER TABLE regal ADD COLUMN kopfschrift TEXT',
    ],
  },
  {
    version: 18,
    beschreibung: 'Autor als Vor- und Nachname (REQ-156)',
    // Wiederholbar (Migration läuft ohne Transaktion): Die Spalten werden im Datenschritt nur angelegt, wenn sie
    // fehlen; aufgeteilt werden nur Bücher, die noch keinen Vor- oder Nachnamen haben. Bricht der Schritt ab,
    // setzt der nächste Start ohne Fehler und ohne Doppelarbeit fort.
    anweisungen: [],
    // Bisherigen Autor nach den Regeln aus REQ-156 aufteilen (unklarer Fall: ganzer Text in „nachname“). Die alte
    // Spalte autor wird danach weder gelesen noch geschrieben (bleibt als Altbestand erhalten, wie Migration 16).
    daten: async (db) => {
      const spalten = new Set(
        (await db.abfragen<{ name: string }>('PRAGMA table_info(buch)')).map((s) => String(s.name)),
      );
      for (const sp of ['vorname', 'nachname']) {
        if (!spalten.has(sp)) await db.ausfuehren(`ALTER TABLE buch ADD COLUMN ${sp} TEXT`);
      }
      const zeilen = await db.abfragen<{ id: string; autor: string | null }>(
        'SELECT id, autor FROM buch WHERE autor IS NOT NULL AND vorname IS NULL AND nachname IS NULL',
      );
      for (const z of zeilen) {
        const { vorname, nachname } = autorAufteilen(z.autor ?? '');
        if (!vorname && !nachname) continue;
        await db.ausfuehren('UPDATE buch SET vorname = ?, nachname = ? WHERE id = ? AND vorname IS NULL AND nachname IS NULL', [
          vorname ?? null,
          nachname ?? null,
          z.id,
        ]);
      }
    },
  },
  {
    version: 19,
    beschreibung: 'Buchfarbe je Buch (REQ-163) und Kennzeichnung der Sammelbibliothek (REQ-162)',
    // Wiederholbar wie Migration 18 (ohne Transaktion): Spalten werden nur angelegt, wenn sie fehlen.
    anweisungen: [],
    daten: async (db) => {
      const spalten = async (tabelle: string) =>
        new Set((await db.abfragen<{ name: string }>(`PRAGMA table_info(${tabelle})`)).map((s) => String(s.name)));
      // „#RRGGBB“; NULL = Buchfarbe „Standard“ (alle bestehenden Bücher).
      if (!(await spalten('buch')).has('buchfarbe')) await db.ausfuehren('ALTER TABLE buch ADD COLUMN buchfarbe TEXT');
      // 1 = Sammelbibliothek (interne Kennzeichnung, nicht der Name); NULL = normale Liste. Angelegt bzw. übernommen
      // wird die Sammelbibliothek beim ersten Start über die Repository-Schnittstellen (src/bibliothek/sammelbibliothek.ts).
      if (!(await spalten('liste')).has('sammel')) await db.ausfuehren('ALTER TABLE liste ADD COLUMN sammel INTEGER');
    },
  },
  {
    version: 20,
    beschreibung: 'Kriterienauswahl im Bereich „Bewertung“ je Buch (REQ-164)',
    // Wiederholbar wie Migration 19: Spalte nur anlegen, wenn sie fehlt. JSON { reihenfolge, ausgeblendet };
    // NULL = keine eigene Auswahl (alle 14 Kriterien in Standardreihenfolge). Bewertungswerte bleiben unberührt.
    anweisungen: [],
    daten: async (db) => {
      const spalten = new Set((await db.abfragen<{ name: string }>('PRAGMA table_info(buch)')).map((s) => String(s.name)));
      if (!spalten.has('kriterien_auswahl')) await db.ausfuehren('ALTER TABLE buch ADD COLUMN kriterien_auswahl TEXT');
    },
  },
  {
    version: 21,
    beschreibung: 'Rückseite als Bildbereich (REQ-168) und Ausgangsbilder mit Eckpunkten (REQ-169)',
    anweisungen: [],
    daten: async (db) => {
      await rueckseiteZulassen(db);
      // Ohne CHECK auf bereich, damit ein weiterer Bereich hier keinen Umbau braucht. ecken: JSON-Liste mit vier
      // Punkten { x, y } (0…1); NULL = mittiger Zuschnitt.
      await db.ausfuehren(`CREATE TABLE IF NOT EXISTS buch_bild_vorlage (
        buch_id TEXT NOT NULL,
        bereich TEXT NOT NULL,
        datei TEXT NOT NULL,
        kopf TEXT NOT NULL,
        base64 INTEGER NOT NULL,
        ecken TEXT,
        geaendert TEXT NOT NULL,
        PRIMARY KEY (buch_id, bereich)
      )`);
    },
  },
  {
    version: 22,
    beschreibung: 'Angabe „Nichts, wovor zu warnen ist“ je Buch (REQ-174)',
    // Wiederholbar wie Migration 20: Spalte nur anlegen, wenn sie fehlt. 1 = keine Warnungen; NULL = keine Angabe
    // (alle bestehenden Bücher).
    anweisungen: [],
    daten: async (db) => {
      const spalten = new Set((await db.abfragen<{ name: string }>('PRAGMA table_info(buch)')).map((s) => String(s.name)));
      if (!spalten.has('keine_warnungen')) await db.ausfuehren('ALTER TABLE buch ADD COLUMN keine_warnungen INTEGER');
    },
  },
  {
    version: 23,
    beschreibung: 'Buchtexte „Worum geht es?“ und „Klappentext“ je Buch (REQ-176)',
    // Wiederholbar wie Migration 20: Spalten nur anlegen, wenn sie fehlen. NULL = kein Text (alle bestehenden Bücher).
    anweisungen: [],
    daten: async (db) => {
      const spalten = new Set((await db.abfragen<{ name: string }>('PRAGMA table_info(buch)')).map((s) => String(s.name)));
      for (const spalte of ['worum_geht_es', 'klappentext']) {
        if (!spalten.has(spalte)) await db.ausfuehren(`ALTER TABLE buch ADD COLUMN ${spalte} TEXT`);
      }
    },
  },
  {
    version: 24,
    beschreibung: 'Zeitpunkt, zu dem ein Buch auf die Wunschliste kam (REQ-179)',
    // Wiederholbar wie Migration 20. ISO-Zeitpunkt; NULL = unbekannt (alle bestehenden Bücher).
    anweisungen: [],
    daten: async (db) => {
      const spalten = new Set((await db.abfragen<{ name: string }>('PRAGMA table_info(buch)')).map((s) => String(s.name)));
      if (!spalten.has('wunschliste_seit')) await db.ausfuehren('ALTER TABLE buch ADD COLUMN wunschliste_seit TEXT');
    },
  },
  {
    version: 25,
    beschreibung: 'Jahresbingo: eine Karte je Jahr und eigene Bilder (REQ-181, REQ-182)',
    // `felder`: JSON-Liste der Felder in Lesereihenfolge (src/domain/bingo.ts); Bilddateien im Ordner „bingo“.
    anweisungen: [
      `CREATE TABLE IF NOT EXISTS bingo_karte (
        jahr INTEGER PRIMARY KEY,
        groesse INTEGER NOT NULL,
        gestartet INTEGER NOT NULL,
        felder TEXT NOT NULL,
        geaendert TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS bingo_bild (
        id TEXT PRIMARY KEY NOT NULL,
        datei TEXT NOT NULL,
        kopf TEXT NOT NULL,
        base64 INTEGER NOT NULL,
        geaendert TEXT NOT NULL
      )`,
    ],
  },
  {
    version: 26,
    beschreibung: 'Figuren, Orte, Beziehungen und ihre Bilder (REQ-190 bis REQ-194), Zitat mit Figur bzw. nur als Text (REQ-197)',
    // `daten`: Karte bzw. Beziehung als JSON (src/domain/figuren.ts); Bilddateien im Ordner „figuren“.
    anweisungen: [
      `CREATE TABLE IF NOT EXISTS figuren_karte (
        id TEXT PRIMARY KEY NOT NULL,
        daten TEXT NOT NULL,
        geaendert TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS figuren_beziehung (
        id TEXT PRIMARY KEY NOT NULL,
        daten TEXT NOT NULL,
        geaendert TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS figuren_bild (
        id TEXT PRIMARY KEY NOT NULL,
        datei TEXT NOT NULL,
        kopf TEXT NOT NULL,
        base64 INTEGER NOT NULL,
        geaendert TEXT NOT NULL
      )`,
      'ALTER TABLE zitat ADD COLUMN figur_id TEXT',
      'ALTER TABLE zitat ADD COLUMN nur_text INTEGER',
    ],
  },
];

/**
 * Baut `buch_bild` mit erweitertem CHECK neu auf (SQLite kann ihn nicht ändern), Teil von Migration 21. Läuft ohne
 * Transaktion und ist nach einem Abbruch an jeder Stelle wiederholbar:
 *  - `buch_bild` vorhanden, alte Fassung: maßgeblich; eine angefangene Kopie wird verworfen und neu erstellt.
 *  - `buch_bild` fehlt, `buch_bild_neu` vorhanden: Abbruch zwischen DROP und RENAME. Die Kopie ist vollständig
 *    (vor dem DROP geprüft) und wird nur noch umbenannt.
 *  - `buch_bild` in neuer Fassung: fertig.
 */
async function rueckseiteZulassen(db: SqlVerbindung): Promise<void> {
  const tabellen = new Map(
    (
      await db.abfragen<{ name: string; sql: string }>(
        "SELECT name, sql FROM sqlite_master WHERE type = 'table' AND name IN ('buch_bild', 'buch_bild_neu')",
      )
    ).map((t) => [String(t.name), String(t.sql)]),
  );
  const alt = tabellen.get('buch_bild');
  if (alt?.includes("'rueckseite'")) return;
  if (alt !== undefined || !tabellen.has('buch_bild_neu')) {
    await db.ausfuehren('DROP TABLE IF EXISTS buch_bild_neu');
    await db.ausfuehren(`CREATE TABLE buch_bild_neu (
      buch_id TEXT NOT NULL,
      bereich TEXT NOT NULL CHECK (bereich IN ('ruecken', 'cover', 'schnitt', 'rueckseite')),
      datei TEXT NOT NULL,
      kopf TEXT NOT NULL,
      base64 INTEGER NOT NULL,
      geaendert TEXT NOT NULL,
      PRIMARY KEY (buch_id, bereich)
    )`);
  }
  if (alt !== undefined) {
    await db.ausfuehren(
      'INSERT INTO buch_bild_neu (buch_id, bereich, datei, kopf, base64, geaendert) SELECT buch_id, bereich, datei, kopf, base64, geaendert FROM buch_bild',
    );
    const anzahl = async (tabelle: string) => Number((await db.abfragen<{ n: number }>(`SELECT COUNT(*) AS n FROM ${tabelle}`))[0]?.n);
    if ((await anzahl('buch_bild')) !== (await anzahl('buch_bild_neu'))) throw new Error('Migration 21: Bilder unvollständig kopiert');
    await db.ausfuehren('DROP TABLE buch_bild');
  }
  await db.ausfuehren('ALTER TABLE buch_bild_neu RENAME TO buch_bild');
}

/** Aktuelle Schemaversion der Datenbank (0 = leer). */
export async function schemaVersion(db: SqlVerbindung): Promise<number> {
  await db.ausfuehren('CREATE TABLE IF NOT EXISTS schema_version (version INTEGER NOT NULL)');
  const zeilen = await db.abfragen<{ version: number | null }>('SELECT MAX(version) AS version FROM schema_version');
  return Number(zeilen[0]?.version ?? 0);
}

const SPALTE_ANLEGEN = /^\s*ALTER\s+TABLE\s+(\w+)\s+ADD\s+COLUMN\s+(\w+)/i;

/** Ob die Anweisung eine Spalte anlegt, die es seit einem abgebrochenen Lauf schon gibt. */
async function spalteSchonAngelegt(db: SqlVerbindung, sql: string): Promise<boolean> {
  const [, tabelle, spalte] = SPALTE_ANLEGEN.exec(sql) ?? [];
  if (!tabelle) return false;
  const spalten = await db.abfragen<{ name: string }>(`PRAGMA table_info(${tabelle})`);
  return spalten.some((s) => String(s.name).toLowerCase() === spalte.toLowerCase());
}

/**
 * Wendet alle noch fehlenden Migrationen in aufsteigender Reihenfolge an. Liefert die neue Version. Die Version wird erst
 * nach der letzten Anweisung eingetragen: Eine abgebrochene Migration läuft beim nächsten Mal vollständig noch einmal.
 */
export async function migrieren(
  db: SqlVerbindung,
  migrationen: readonly Migration[] = MIGRATIONEN,
): Promise<number> {
  let aktuell = await schemaVersion(db);
  const offen = [...migrationen].filter((m) => m.version > aktuell).sort((a, b) => a.version - b.version);
  for (const m of offen) {
    for (const sql of m.anweisungen) if (!(await spalteSchonAngelegt(db, sql))) await db.ausfuehren(sql);
    if (m.daten) await m.daten(db);
    await db.ausfuehren('INSERT INTO schema_version (version) VALUES (?)', [m.version]);
    aktuell = m.version;
  }
  return aktuell;
}
