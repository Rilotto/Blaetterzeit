import { bildIds, karteAusDaten, type BingoKarte } from '../domain/bingo';
import { ersetzenVerboten, type BingoRepository } from './BingoRepository';
import type { Dateiablage } from './GeraeteImageStore';
import { SqliteBildtabelle } from './SqliteBildtabelle';
import type { SqlVerbindung } from './sqlite/SqlVerbindung';

function ausZeile(z: Record<string, unknown> | undefined): BingoKarte | undefined {
  if (!z) return undefined;
  try {
    return karteAusDaten({ jahr: Number(z.jahr), groesse: Number(z.groesse), gestartet: Number(z.gestartet) === 1, felder: JSON.parse(String(z.felder)) as unknown });
  } catch {
    return undefined;
  }
}

/**
 * Bingokarten auf dem Gerät (Tabellen `bingo_karte` und `bingo_bild`, Migration 25, REQ-181). Bilder liegen als Dateien im
 * Ordner „bingo“. Erst wird die Karte geschrieben, dann werden nicht mehr benutzte Bilder gelöscht: Nach einem Abbruch
 * fehlt nie ein Bild, das die Karte noch braucht.
 */
export class SqliteBingoRepository implements BingoRepository {
  private readonly db: SqlVerbindung;
  private readonly bilder: SqliteBildtabelle;

  constructor(db: SqlVerbindung, dateien: Dateiablage) {
    this.db = db;
    this.bilder = new SqliteBildtabelle(db, dateien, 'bingo_bild', 'bingo');
  }

  async alle(): Promise<BingoKarte[]> {
    const zeilen = await this.db.abfragen('SELECT jahr, groesse, gestartet, felder FROM bingo_karte ORDER BY jahr');
    return zeilen.map(ausZeile).filter((k): k is BingoKarte => k !== undefined);
  }

  async unlesbareJahre(): Promise<number[]> {
    const zeilen = await this.db.abfragen('SELECT jahr, groesse, gestartet, felder FROM bingo_karte ORDER BY jahr');
    return zeilen.filter((z) => !ausZeile(z)).map((z) => Number(z.jahr));
  }

  private async zeile(jahr: number): Promise<Record<string, unknown> | undefined> {
    return (await this.db.abfragen('SELECT jahr, groesse, gestartet, felder FROM bingo_karte WHERE jahr = ?', [jahr]))[0];
  }

  /** Die Karte ist schon geschrieben: Ein Fehler hier darf sie nicht als gescheitert melden; das Aufräumen beim Start holt es nach. */
  private async bilderEntfernen(ids: readonly string[]): Promise<void> {
    for (const id of ids) await this.bildLoeschen(id).catch((f: unknown) => console.warn('Bingobild konnte nicht gelöscht werden:', f));
  }

  async laden(jahr: number): Promise<BingoKarte | undefined> {
    return ausZeile(await this.zeile(jahr));
  }

  async speichern(karte: BingoKarte): Promise<void> {
    const neu = karteAusDaten(karte);
    if (!neu) throw new Error('Keine gültige Bingokarte');
    const zeile = await this.zeile(neu.jahr);
    const alt = ausZeile(zeile);
    const verbot = ersetzenVerboten(zeile !== undefined, alt, neu);
    if (verbot) throw verbot;
    await this.db.ausfuehren('INSERT OR REPLACE INTO bingo_karte (jahr, groesse, gestartet, felder, geaendert) VALUES (?, ?, ?, ?, ?)', [
      neu.jahr,
      neu.groesse,
      neu.gestartet ? 1 : 0,
      JSON.stringify(neu.felder),
      new Date().toISOString(),
    ]);
    const bleiben = bildIds(neu);
    await this.bilderEntfernen(bildIds(alt).filter((id) => !bleiben.includes(id)));
  }

  async loeschen(jahr: number): Promise<void> {
    const alt = await this.laden(jahr);
    await this.db.ausfuehren('DELETE FROM bingo_karte WHERE jahr = ?', [jahr]);
    await this.bilderEntfernen(bildIds(alt));
  }

  bildSpeichern(bild: string): Promise<string> {
    return this.bilder.speichern(bild);
  }

  bildLaden(id: string): Promise<string | undefined> {
    return this.bilder.laden(id);
  }

  bildLoeschen(id: string): Promise<void> {
    return this.bilder.loeschen(id);
  }

  bildListe(): Promise<string[]> {
    return this.bilder.liste();
  }
}
