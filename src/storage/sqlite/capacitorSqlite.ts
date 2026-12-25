import { CapacitorSQLite, SQLiteConnection, type SQLiteDBConnection } from '@capacitor-community/sqlite';
import { buchzeilenLesen } from '../SqliteBookRepository';
import { migrieren } from './migrationen';
import type { SqlVerbindung, SqlWert } from './SqlVerbindung';

const DATENBANK = 'blaetterzeit';

/** SqlVerbindung über @capacitor-community/sqlite (nur Android-APK). */
class CapacitorSqlVerbindung implements SqlVerbindung {
  private readonly db: SQLiteDBConnection;

  constructor(db: SQLiteDBConnection) {
    this.db = db;
  }

  async ausfuehren(sql: string, parameter: SqlWert[] = []): Promise<void> {
    await this.db.run(sql, parameter, false);
  }

  async abfragen<T extends Record<string, unknown>>(sql: string, parameter: SqlWert[] = []): Promise<T[]> {
    const ergebnis = await this.db.query(sql, parameter);
    return (ergebnis.values ?? []) as T[];
  }
}

let verbindung: Promise<SqlVerbindung> | undefined;

async function neuOeffnen(): Promise<SqlVerbindung> {
  const sqlite = new SQLiteConnection(CapacitorSQLite);
  try {
    // Eine neue SQLiteConnection kennt noch keine Verbindung; das Plugin schließt dabei alle nativ noch offenen.
    const konsistent = (await sqlite.checkConnectionsConsistency()).result;
    const vorhanden = (await sqlite.isConnection(DATENBANK, false)).result;
    const db =
      konsistent && vorhanden
        ? await sqlite.retrieveConnection(DATENBANK, false)
        : await sqlite.createConnection(DATENBANK, false, 'no-encryption', 1, false);
    await db.open();
    const v = new CapacitorSqlVerbindung(db);
    await migrieren(v);
    // Offen heißt auch: Die Bücher sind lesbar. Sonst sähe die App leer aus, statt zu warnen.
    await buchzeilenLesen(v);
    return v;
  } catch (fehler) {
    // Halb geöffnete Verbindung schließen, damit der nächste Versuch von vorn beginnt. Die Datei bleibt unberührt.
    await sqlite.closeConnection(DATENBANK, false).catch(() => undefined);
    throw fehler;
  }
}

/**
 * Öffnet die lokale Datenbank einmalig und bringt das Schema per Migration auf den aktuellen Stand; die Bücher müssen
 * sich danach lesen lassen. Gleichzeitige Aufrufe
 * teilen sich einen Versuch; ein gescheiterter wird nicht gemerkt, der nächste Aufruf öffnet neu (REQ-189).
 */
export function sqliteOeffnen(): Promise<SqlVerbindung> {
  if (verbindung) return verbindung;
  const versuch = neuOeffnen();
  verbindung = versuch;
  versuch.catch(() => {
    if (verbindung === versuch) verbindung = undefined;
  });
  return versuch;
}
