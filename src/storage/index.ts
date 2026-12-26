import { Capacitor } from '@capacitor/core';
import type { BookRepository } from './BookRepository';
import { IndexedDbBookRepository } from './IndexedDbBookRepository';
import { InMemoryBookRepository } from './InMemoryBookRepository';
import type { ImageStore } from './ImageStore';
import { InMemoryImageStore } from './InMemoryImageStore';
import { IndexedDbImageStore } from './IndexedDbImageStore';
import { RueckfallBookRepository } from './RueckfallBookRepository';
import { RueckfallImageStore } from './RueckfallImageStore';
import type { AnsichtRepository } from './AnsichtRepository';
import { InMemoryAnsichtRepository } from './InMemoryAnsichtRepository';
import { RueckfallAnsichtRepository, WebAnsichtRepository } from './WebAnsichtRepository';
import type { EinstellungRepository } from './EinstellungRepository';
import type { ListenRepository } from './ListenRepository';
import { InMemoryListenRepository } from './InMemoryListenRepository';
import { IndexedDbListenRepository } from './IndexedDbListenRepository';
import { RueckfallListenRepository } from './RueckfallListenRepository';
import { InMemoryEinstellungRepository } from './InMemoryEinstellungRepository';
import { RueckfallEinstellungRepository, WebEinstellungRepository } from './WebEinstellungRepository';
import type { ZitatRepository } from './ZitatRepository';
import { InMemoryZitatRepository } from './InMemoryZitatRepository';
import { IndexedDbZitatRepository } from './IndexedDbZitatRepository';
import { RueckfallZitatRepository } from './RueckfallZitatRepository';
import type { ProfilRepository } from './ProfilRepository';
import { InMemoryProfilRepository } from './InMemoryProfilRepository';
import { IndexedDbProfilRepository } from './IndexedDbProfilRepository';
import { RueckfallProfilRepository } from './RueckfallProfilRepository';
import type { RegalRepository } from './RegalRepository';
import { InMemoryRegalRepository } from './InMemoryRegalRepository';
import { IndexedDbRegalRepository } from './IndexedDbRegalRepository';
import { RueckfallRegalRepository } from './RueckfallRegalRepository';
import type { BingoRepository } from './BingoRepository';
import { InMemoryBingoRepository } from './InMemoryBingoRepository';
import { IndexedDbBingoRepository } from './IndexedDbBingoRepository';
import { RueckfallBingoRepository } from './RueckfallBingoRepository';
import type { FigurenRepository } from './FigurenRepository';
import { InMemoryFigurenRepository } from './InMemoryFigurenRepository';
import { IndexedDbFigurenRepository } from './IndexedDbFigurenRepository';
import { RueckfallFigurenRepository } from './RueckfallFigurenRepository';

export type { BingoRepository, BookRepository, FigurenRepository, ImageStore, AnsichtRepository, EinstellungRepository, ListenRepository, ZitatRepository, ProfilRepository, RegalRepository };
export { idListeLesen, idListeSpeichern } from './idListe';
export { InMemoryBingoRepository } from './InMemoryBingoRepository';
export { InMemoryFigurenRepository } from './InMemoryFigurenRepository';
export { InMemoryRegalRepository } from './InMemoryRegalRepository';
export { InMemoryZitatRepository } from './InMemoryZitatRepository';
export { InMemoryProfilRepository } from './InMemoryProfilRepository';
export { InMemoryListenRepository } from './InMemoryListenRepository';
export type { EinstellungSchluessel } from './EinstellungRepository';
export { EINSTELLUNG_SCHLUESSEL } from './EinstellungRepository';
export { InMemoryEinstellungRepository } from './InMemoryEinstellungRepository';
export type { Uebersichtsansicht } from './AnsichtRepository';
export { InMemoryAnsichtRepository } from './InMemoryAnsichtRepository';
export type { Bildbereich, Bildvorlage } from './ImageStore';
export { BILDBEREICHE } from './ImageStore';

/** Ob die App erst nach dem Öffnen der Datenbank starten darf (Android-App, REQ-189). */
export const speicherOeffnenNoetig = (): boolean => Capacitor.isNativePlatform();

/**
 * Öffnet in der Android-App die Datenbank samt Migration (REQ-189); scheitert, wenn das nicht gelingt. Jeder Aufruf nach
 * einem Fehler ist ein neuer Versuch. Im Web nichts zu tun.
 */
export async function speicherOeffnen(): Promise<void> {
  if (!speicherOeffnenNoetig()) return;
  const { sqliteOeffnen } = await import('./sqlite/capacitorSqlite');
  await sqliteOeffnen();
}

/**
 * Einzige Stelle, an der entschieden wird, welche Speicher-Implementierung läuft.
 * Bücher (REQ-034):
 *  - Android-APK: SQLite (Tabelle `buch`, Migrationen 2 und 3)
 *  - Web/Prototyp: IndexedDB
 *  - ohne IndexedDB (Testumgebung): Arbeitsspeicher
 * Lässt sich der dauerhafte Speicher nicht einrichten, wird nur im Web im Arbeitsspeicher weitergearbeitet; in der
 * Android-App scheitern die Zugriffe (REQ-189).
 */
export function createBookRepository(): BookRepository {
  const beiFehler = (fehler: unknown) => console.warn('Buchspeicher nicht dauerhaft verfügbar:', fehler);
  if (Capacitor.isNativePlatform()) {
    return new RueckfallBookRepository(async () => {
      const [{ sqliteOeffnen }, { SqliteBookRepository }] = await Promise.all([
        import('./sqlite/capacitorSqlite'),
        import('./SqliteBookRepository'),
      ]);
      return new SqliteBookRepository(await sqliteOeffnen());
    }, { beiFehler, nurDauerhaft: true });
  }
  if (typeof indexedDB === 'undefined') return new InMemoryBookRepository();
  return new RueckfallBookRepository(async () => {
    const repo = new IndexedDbBookRepository(indexedDB);
    await repo.bereit();
    return repo;
  }, { beiFehler });
}

/**
 * Bilder (REQ-019):
 *  - Android-APK: Bilddateien (@capacitor/filesystem) + Zuordnung in SQLite (mit Migrationen)
 *  - Web/Prototyp: IndexedDB
 * Lässt sich der dauerhafte Speicher nicht einrichten, wird nur im Web im Arbeitsspeicher weitergearbeitet; in der
 * Android-App scheitern die Zugriffe (REQ-189).
 */
export function createImageStore(): ImageStore {
  const beiFehler = (fehler: unknown) => console.warn('Bildspeicher nicht dauerhaft verfügbar:', fehler);
  if (Capacitor.isNativePlatform()) {
    return new RueckfallImageStore(async () => {
      const [{ sqliteOeffnen }, { capacitorDateiablage }, { GeraeteImageStore }] = await Promise.all([
        import('./sqlite/capacitorSqlite'),
        import('./capacitorDateiablage'),
        import('./GeraeteImageStore'),
      ]);
      return new GeraeteImageStore(await sqliteOeffnen(), capacitorDateiablage);
    }, { beiFehler, nurDauerhaft: true });
  }
  // Ohne IndexedDB (z. B. Testumgebung): Arbeitsspeicher.
  if (typeof indexedDB === 'undefined') return new InMemoryImageStore();
  return new RueckfallImageStore(async () => {
    const store = new IndexedDbImageStore(indexedDB);
    await store.bereit();
    return store;
  }, { beiFehler });
}

/**
 * Gemerkte Ansicht je Liste (REQ-037): dauerhaft im Schlüssel-Wert-Speicher der WebView bzw. des Browsers
 * (bleibt im Web-Prototyp und in der APK über Neustarts erhalten). Ohne nutzbaren Speicher: Arbeitsspeicher, auch in
 * der Android-App, weil dort nur Darstellung verloren gehen kann (REQ-189).
 */
export function createAnsichtRepository(): AnsichtRepository {
  let dauerhaft: AnsichtRepository | undefined;
  try {
    if (typeof localStorage !== 'undefined') dauerhaft = new WebAnsichtRepository(localStorage);
  } catch (fehler) {
    console.warn('Ansichtsspeicher nicht dauerhaft verfügbar:', fehler);
  }
  return new RueckfallAnsichtRepository(dauerhaft, new InMemoryAnsichtRepository());
}

/**
 * App-Einstellungen (REQ-068 Farbdesign, REQ-069 Schrift): dauerhaft im Schlüssel-Wert-Speicher der WebView
 * bzw. des Browsers (wie REQ-037). Ohne nutzbaren Speicher: Arbeitsspeicher, auch in der Android-App (REQ-189).
 */
export function createEinstellungRepository(): EinstellungRepository {
  let dauerhaft: EinstellungRepository | undefined;
  try {
    if (typeof localStorage !== 'undefined') dauerhaft = new WebEinstellungRepository(localStorage);
  } catch (fehler) {
    console.warn('Einstellungsspeicher nicht dauerhaft verfügbar:', fehler);
  }
  return new RueckfallEinstellungRepository(dauerhaft, new InMemoryEinstellungRepository());
}

/**
 * Listen und Zugehörigkeiten (REQ-095 bis REQ-099):
 *  - Android-APK: SQLite (Tabellen `liste`, `liste_buch`, Migration 10)
 *  - Web/Prototyp: IndexedDB (Stores `listen`, `listenBuecher`, Migration 8)
 *  - ohne IndexedDB (Testumgebung): Arbeitsspeicher
 */
export function createListenRepository(): ListenRepository {
  const beiFehler = (fehler: unknown) => console.warn('Listenspeicher nicht dauerhaft verfügbar:', fehler);
  if (Capacitor.isNativePlatform()) {
    return new RueckfallListenRepository(async () => {
      const [{ sqliteOeffnen }, { SqliteListenRepository }] = await Promise.all([
        import('./sqlite/capacitorSqlite'),
        import('./SqliteListenRepository'),
      ]);
      return new SqliteListenRepository(await sqliteOeffnen());
    }, { beiFehler, nurDauerhaft: true });
  }
  if (typeof indexedDB === 'undefined') return new InMemoryListenRepository();
  return new RueckfallListenRepository(async () => {
    const repo = new IndexedDbListenRepository(indexedDB);
    await repo.bereit();
    return repo;
  }, { beiFehler });
}

/**
 * Zitate (REQ-105, REQ-106):
 *  - Android-APK: SQLite (Tabelle `zitat`, Migration 11)
 *  - Web/Prototyp: IndexedDB (Store `zitate`, Migration 9)
 *  - ohne IndexedDB (Testumgebung): Arbeitsspeicher
 */
export function createZitatRepository(): ZitatRepository {
  const beiFehler = (fehler: unknown) => console.warn('Zitatspeicher nicht dauerhaft verfügbar:', fehler);
  if (Capacitor.isNativePlatform()) {
    return new RueckfallZitatRepository(async () => {
      const [{ sqliteOeffnen }, { SqliteZitatRepository }] = await Promise.all([
        import('./sqlite/capacitorSqlite'),
        import('./SqliteZitatRepository'),
      ]);
      return new SqliteZitatRepository(await sqliteOeffnen());
    }, { beiFehler, nurDauerhaft: true });
  }
  if (typeof indexedDB === 'undefined') return new InMemoryZitatRepository();
  return new RueckfallZitatRepository(async () => {
    const repo = new IndexedDbZitatRepository(indexedDB);
    await repo.bereit();
    return repo;
  }, { beiFehler });
}

/**
 * Name im Profil (REQ-107) und Jahresziel je Jahr (REQ-104):
 *  - Android-APK: SQLite (Tabellen `profil`, `jahresziel`, Migration 11)
 *  - Web/Prototyp: IndexedDB (Stores `profil`, `jahresziele`, Migration 9)
 *  - ohne IndexedDB (Testumgebung): Arbeitsspeicher
 */
export function createProfilRepository(): ProfilRepository {
  const beiFehler = (fehler: unknown) => console.warn('Profilspeicher nicht dauerhaft verfügbar:', fehler);
  if (Capacitor.isNativePlatform()) {
    return new RueckfallProfilRepository(async () => {
      const [{ sqliteOeffnen }, { SqliteProfilRepository }] = await Promise.all([
        import('./sqlite/capacitorSqlite'),
        import('./SqliteProfilRepository'),
      ]);
      return new SqliteProfilRepository(await sqliteOeffnen());
    }, { beiFehler, nurDauerhaft: true });
  }
  if (typeof indexedDB === 'undefined') return new InMemoryProfilRepository();
  return new RueckfallProfilRepository(async () => {
    const repo = new IndexedDbProfilRepository(indexedDB);
    await repo.bereit();
    return repo;
  }, { beiFehler });
}

/**
 * Ausstellungsregale der Bibliotheken (REQ-131, REQ-132):
 *  - Android-APK: SQLite (Tabellen `regal`, `regal_brett`, `regal_objekt`, Migration 14)
 *  - Web/Prototyp: IndexedDB (Store `regale`, Migration 12)
 *  - ohne IndexedDB (Testumgebung): Arbeitsspeicher
 */
export function createRegalRepository(): RegalRepository {
  const beiFehler = (fehler: unknown) => console.warn('Regalspeicher nicht dauerhaft verfügbar:', fehler);
  if (Capacitor.isNativePlatform()) {
    return new RueckfallRegalRepository(async () => {
      const [{ sqliteOeffnen }, { SqliteRegalRepository }] = await Promise.all([
        import('./sqlite/capacitorSqlite'),
        import('./SqliteRegalRepository'),
      ]);
      return new SqliteRegalRepository(await sqliteOeffnen());
    }, { beiFehler, nurDauerhaft: true });
  }
  if (typeof indexedDB === 'undefined') return new InMemoryRegalRepository();
  return new RueckfallRegalRepository(async () => {
    const repo = new IndexedDbRegalRepository(indexedDB);
    await repo.bereit();
    return repo;
  }, { beiFehler });
}

/**
 * Jahresbingo (REQ-181 bis REQ-186):
 *  - Android-APK: SQLite (Tabellen `bingo_karte`, `bingo_bild`, Migration 25) und Bilddateien im Ordner „bingo“
 *  - Web/Prototyp: IndexedDB (Stores `bingoKarten`, `bingoBilder`, Version 17)
 *  - ohne IndexedDB (Testumgebung): Arbeitsspeicher
 */
export function createBingoRepository(): BingoRepository {
  const beiFehler = (fehler: unknown) => console.warn('Bingospeicher nicht dauerhaft verfügbar:', fehler);
  if (Capacitor.isNativePlatform()) {
    return new RueckfallBingoRepository(async () => {
      const [{ sqliteOeffnen }, { capacitorDateiablage }, { SqliteBingoRepository }] = await Promise.all([
        import('./sqlite/capacitorSqlite'),
        import('./capacitorDateiablage'),
        import('./SqliteBingoRepository'),
      ]);
      return new SqliteBingoRepository(await sqliteOeffnen(), capacitorDateiablage);
    }, { beiFehler, nurDauerhaft: true });
  }
  if (typeof indexedDB === 'undefined') return new InMemoryBingoRepository();
  return new RueckfallBingoRepository(async () => {
    const repo = new IndexedDbBingoRepository(indexedDB);
    await repo.bereit();
    return repo;
  }, { beiFehler });
}

/**
 * Figuren, Orte und Beziehungen (REQ-190 bis REQ-194):
 *  - Android-APK: SQLite (Tabellen `figuren_karte`, `figuren_beziehung`, `figuren_bild`, Migration 26) und Bilddateien im
 *    Ordner „figuren“
 *  - Web/Prototyp: IndexedDB (Stores `figurenKarten`, `figurenBeziehungen`, `figurenBilder`, Version 18)
 *  - ohne IndexedDB (Testumgebung): Arbeitsspeicher
 */
export function createFigurenRepository(): FigurenRepository {
  const beiFehler = (fehler: unknown) => console.warn('Figurenspeicher nicht dauerhaft verfügbar:', fehler);
  if (Capacitor.isNativePlatform()) {
    return new RueckfallFigurenRepository(async () => {
      const [{ sqliteOeffnen }, { capacitorDateiablage }, { SqliteFigurenRepository }] = await Promise.all([
        import('./sqlite/capacitorSqlite'),
        import('./capacitorDateiablage'),
        import('./SqliteFigurenRepository'),
      ]);
      return new SqliteFigurenRepository(await sqliteOeffnen(), capacitorDateiablage);
    }, { beiFehler, nurDauerhaft: true });
  }
  if (typeof indexedDB === 'undefined') return new InMemoryFigurenRepository();
  return new RueckfallFigurenRepository(async () => {
    const repo = new IndexedDbFigurenRepository(indexedDB);
    await repo.bereit();
    return repo;
  }, { beiFehler });
}
