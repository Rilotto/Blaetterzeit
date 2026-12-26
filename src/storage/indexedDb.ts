/**
 * Gemeinsame IndexedDB des Web-Prototyps (ADR-0002). Bilder (REQ-019) und Bücher (REQ-034)
 * liegen in derselben Datenbank; Schemaänderungen nur als versionierte Migration.
 * Regeln: Einträge werden nur angehängt, nie geändert oder entfernt.
 */
import { autorAufteilen } from '../domain/autor';
import { bandnummernAusAltenZugehoerigkeiten } from '../domain/listen';

export const DB_NAME = 'blaetterzeit';
export const STORE_BILDER = 'bilder';
export const STORE_BUECHER = 'buecher';
export const STORE_LISTEN = 'listen';
export const STORE_LISTEN_BUECHER = 'listenBuecher';
export const STORE_ZITATE = 'zitate';
export const STORE_PROFIL = 'profil';
export const STORE_JAHRESZIELE = 'jahresziele';
export const STORE_REGALE = 'regale';
export const STORE_BINGO_KARTEN = 'bingoKarten';
export const STORE_BINGO_BILDER = 'bingoBilder';
export const STORE_FIGUREN_KARTEN = 'figurenKarten';
export const STORE_FIGUREN_BEZIEHUNGEN = 'figurenBeziehungen';
export const STORE_FIGUREN_BILDER = 'figurenBilder';

/** Versionierte Schemaänderungen (Index = Zielversion - 1). */
const MIGRATIONEN: ((db: IDBDatabase, tx: IDBTransaction) => void)[] = [
  // Version 1: Bilder je Buch und Bereich (REQ-019).
  (db) => {
    db.createObjectStore(STORE_BILDER);
  },
  // Version 2: Bücher mit allen Angaben, Schlüssel = Buch-ID (REQ-034).
  (db) => {
    db.createObjectStore(STORE_BUECHER, { keyPath: 'buch.id' });
  },
  // Version 3: Eintragungsdatum (REQ-041). Vorhandene Bücher ohne Datum erhalten den Zeitpunkt ihrer
  // ersten Speicherung (Feld `nr` = Millisekunden * 1000 + Zähler); Bücher mit Datum bleiben unverändert.
  (_db, tx) => {
    const req = tx.objectStore(STORE_BUECHER).openCursor();
    req.onsuccess = () => {
      const cursor = req.result;
      if (!cursor) return;
      const satz = cursor.value as { buch: Record<string, unknown>; nr?: unknown };
      if (satz.buch.eingetragenAm === undefined && typeof satz.nr === 'number') {
        const ms = Math.floor(satz.nr / 1000);
        if (Number.isFinite(ms) && ms > 0) cursor.update({ ...satz, buch: { ...satz.buch, eingetragenAm: new Date(ms).toISOString() } });
      }
      cursor.continue();
    };
  },
  // Version 4: Bewertungen und Rezension (REQ-045, REQ-049). Bücher liegen als ganzes Objekt im Store;
  // die neuen Felder sind optional, vorhandene Datensätze bleiben unverändert gültig. Kein Umbau nötig,
  // die Version markiert den Schemastand.
  () => {},
  // Version 5: Genres, Tropes, Inhaltswarnungen, Format, Unterformat, Sonderausgabe, Exemplar, Preis
  // (REQ-052, REQ-053, REQ-058, REQ-059). Optionale Felder im Buchobjekt, kein Umbau nötig.
  () => {},
  // Version 6: Verlag, ISBN (REQ-063) und Maße breiteMm, hoeheMm, dickeMm (REQ-072). Optionale Felder im
  // Buchobjekt, vorhandene Datensätze bleiben gültig; kein Umbau nötig.
  () => {},
  // Version 7: „Beendet am“ (REQ-085) und Seitenzahl je Sitzung (REQ-084). Optionale Felder im Buchobjekt bzw.
  // in den Sitzungen; ältere Sitzungen ohne Seite bleiben gültig (zählen als Lesetag mit 0 Seiten). Kein Umbau.
  () => {},
  // Version 8: Listen (Sagas, Sammlungen, Bibliotheken) und Zugehörigkeit mit Bandnummer (REQ-095, REQ-096);
  // Bandnummer aus dem Barcode-Scan als optionales Feld im Buchobjekt (REQ-099). Vorhandene Daten bleiben unverändert.
  (db) => {
    db.createObjectStore(STORE_LISTEN, { keyPath: 'id' });
    db.createObjectStore(STORE_LISTEN_BUECHER, { keyPath: ['listeId', 'buchId'] });
  },
  // Version 9: Zitate je Buch (REQ-105), Name im Profil (REQ-107, Schlüssel „name“) und Jahresziel je Jahr (REQ-104).
  // Neue Stores, vorhandene Daten bleiben unverändert.
  (db) => {
    db.createObjectStore(STORE_ZITATE, { keyPath: 'id' });
    db.createObjectStore(STORE_PROFIL);
    db.createObjectStore(STORE_JAHRESZIELE, { keyPath: 'jahr' });
  },
  // Version 10: Bandnummer gehört zum Buch (REQ-112, AK-10). Bücher ohne eigene Bandnummer erhalten die kleinste
  // gültige Bandnummer ihrer Saga-Zugehörigkeiten; eigene Bandnummern (Scan) bleiben. Zugehörigkeiten bleiben
  // unverändert, ihr altes Feld `band` wird nicht mehr gelesen.
  (_db, tx) => {
    const listenReq = tx.objectStore(STORE_LISTEN).getAll();
    listenReq.onsuccess = () => {
      const sagaIds = new Set(
        (listenReq.result as { id?: unknown; art?: unknown }[]).filter((l) => l.art === 'saga' && typeof l.id === 'string').map((l) => l.id as string),
      );
      const zugReq = tx.objectStore(STORE_LISTEN_BUECHER).getAll();
      zugReq.onsuccess = () => {
        const alte = zugReq.result as { listeId?: unknown; buchId?: unknown; band?: unknown }[];
        const req = tx.objectStore(STORE_BUECHER).openCursor();
        req.onsuccess = () => {
          const cursor = req.result;
          if (!cursor) return;
          const satz = cursor.value as { buch: { id: string; bandnummer?: unknown } };
          const band = bandnummernAusAltenZugehoerigkeiten([satz.buch], sagaIds, alte).get(satz.buch.id);
          if (band !== undefined) cursor.update({ ...satz, buch: { ...satz.buch, bandnummer: band } });
          cursor.continue();
        };
      };
    };
  },
  // Version 11: Unterformat „Weiß ich nicht“ entfällt (REQ-058, AK-11). Solche Bücher werden dauerhaft „Print“ ohne
  // Unterformat; alle übrigen Angaben bleiben unverändert.
  (_db, tx) => {
    const req = tx.objectStore(STORE_BUECHER).openCursor();
    req.onsuccess = () => {
      const cursor = req.result;
      if (!cursor) return;
      const satz = cursor.value as { buch: Record<string, unknown> };
      if (satz.buch.unterformat === 'weissNicht') {
        const { unterformat: _alt, ...buch } = satz.buch;
        void _alt;
        cursor.update({ ...satz, buch: { ...buch, format: 'print' } });
      }
      cursor.continue();
    };
  },
  // Version 12: Ausstellungsregal je Bibliothek (REQ-131, REQ-132), ein Datensatz je Liste mit Einstellungen, Brettern
  // und Objekten. Neuer Store; bestehende Bibliotheken bleiben, ihre Bücher sind „nicht ausgestellt“ (abgeleitet).
  (db) => {
    db.createObjectStore(STORE_REGALE, { keyPath: 'listeId' });
  },
  // Version 13: Bandnummer mit einer Nachkommastelle (REQ-150). Bücher liegen als ganzes Objekt im Store, die Zahl
  // 3,5 bleibt als 3.5 exakt erhalten; vorhandene ganzzahlige Bandnummern bleiben unverändert. Kein Umbau nötig,
  // die Version markiert den Schemastand.
  () => {},
  // Version 14: Autor als Vor- und Nachname (REQ-156). Das bisherige Feld `autor` wird nach den Regeln des REQ
  // aufgeteilt (unklarer Fall: ganzer Text in `nachname`) und entfällt; Bücher ohne Autor bleiben unverändert.
  (_db, tx) => {
    const req = tx.objectStore(STORE_BUECHER).openCursor();
    req.onsuccess = () => {
      const cursor = req.result;
      if (!cursor) return;
      const satz = cursor.value as { buch: Record<string, unknown> };
      if ('autor' in satz.buch) {
        const { autor, ...buch } = satz.buch;
        const neu = buch.vorname === undefined && buch.nachname === undefined && typeof autor === 'string' ? autorAufteilen(autor) : {};
        cursor.update({ ...satz, buch: { ...buch, ...neu } });
      }
      cursor.continue();
    };
  },
  // Version 15: Buchfarbe als optionales Feld im Buchobjekt (REQ-163) und Kennzeichnung `sammel` der Sammelbibliothek
  // als optionales Feld der Liste (REQ-162). Vorhandene Datensätze bleiben gültig (Buchfarbe „Standard“, keine
  // Sammelbibliothek); angelegt bzw. übernommen wird sie beim ersten Start über die Repository-Schnittstellen.
  () => {},
  // Version 16: Kriterienauswahl im Bereich „Bewertung“ (REQ-164) als optionales Feld `kriterienAuswahl` im
  // Buchobjekt. Vorhandene Bücher bleiben gültig (keine eigene Auswahl = Standard); kein Umbau nötig.
  () => {},
  // Version 17: Jahresbingo (REQ-181, REQ-182), eine Karte je Jahr und eigene Bildablage (Schlüssel = Bild-UUID).
  // Neue Stores, vorhandene Daten bleiben unverändert.
  (db) => {
    db.createObjectStore(STORE_BINGO_KARTEN, { keyPath: 'jahr' });
    db.createObjectStore(STORE_BINGO_BILDER);
  },
  // Version 18: Figuren und Orte, Beziehungen und ihre Bildablage (REQ-190 bis REQ-194); Zitate erhalten die optionalen
  // Felder `figurId` und `nurText` (REQ-197). Neue Stores, vorhandene Daten bleiben unverändert.
  (db) => {
    db.createObjectStore(STORE_FIGUREN_KARTEN, { keyPath: 'id' });
    db.createObjectStore(STORE_FIGUREN_BEZIEHUNGEN, { keyPath: 'id' });
    db.createObjectStore(STORE_FIGUREN_BILDER);
  },
];

export const SCHEMA_VERSION = MIGRATIONEN.length;

export function anfrage<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB-Fehler'));
  });
}

/** Wartet, bis eine Schreib-Transaktion vollständig abgeschlossen ist. */
export function abgeschlossen(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB-Fehler'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB-Transaktion abgebrochen'));
  });
}

/** Öffnet die Datenbank und bringt sie per Migration auf den aktuellen Stand. */
export function oeffnen(fabrik: IDBFactory, name: string = DB_NAME): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = fabrik.open(name, SCHEMA_VERSION);
    req.onupgradeneeded = (e) => {
      const tx = req.transaction!;
      for (let v = e.oldVersion; v < MIGRATIONEN.length; v++) MIGRATIONEN[v](req.result, tx);
    };
    req.onsuccess = () => {
      const db = req.result;
      // Will eine neuere Version (z. B. anderer Tab) migrieren, gibt diese Verbindung den Weg frei.
      db.onversionchange = () => db.close();
      resolve(db);
    };
    req.onerror = () => reject(req.error ?? new Error('IndexedDB lässt sich nicht öffnen'));
    req.onblocked = () => reject(new Error('IndexedDB ist blockiert'));
  });
}
