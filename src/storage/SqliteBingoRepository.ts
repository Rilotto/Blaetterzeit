import { bildIds, karteAusDaten, type BingoKarte } from '../domain/bingo';
import { ersetzenVerboten, type BingoRepository } from './BingoRepository';
import { dataUrlZerlegen, dateiendung, type Dateiablage } from './GeraeteImageStore';
import type { SqlVerbindung } from './sqlite/SqlVerbindung';

const ORDNER = 'bingo';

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
  private readonly dateien: Dateiablage;

  constructor(db: SqlVerbindung, dateien: Dateiablage) {
    this.db = db;
    this.dateien = dateien;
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

  async bildSpeichern(bild: string): Promise<string> {
    const { kopf, daten, base64 } = dataUrlZerlegen(bild);
    const id = crypto.randomUUID();
    const datei = `${ORDNER}/${id}.${dateiendung(kopf)}`;
    try {
      await this.dateien.schreiben(datei, daten, base64);
      await this.db.ausfuehren('INSERT INTO bingo_bild (id, datei, kopf, base64, geaendert) VALUES (?, ?, ?, ?, ?)', [
        id,
        datei,
        kopf,
        base64 ? 1 : 0,
        new Date().toISOString(),
      ]);
    } catch (fehler) {
      // Auch eine angefangene Datei (z. B. Speicher voll) nicht liegen lassen.
      await this.dateien.loeschen(datei).catch(() => undefined);
      throw fehler;
    }
    return id;
  }

  private async bildZeile(id: string) {
    return (await this.db.abfragen<{ datei: string; kopf: string; base64: number }>('SELECT datei, kopf, base64 FROM bingo_bild WHERE id = ?', [id]))[0];
  }

  async bildLaden(id: string): Promise<string | undefined> {
    const z = await this.bildZeile(id);
    if (!z) return undefined;
    try {
      return `${z.kopf},${await this.dateien.lesen(z.datei, Number(z.base64) === 1)}`;
    } catch {
      return undefined;
    }
  }

  async bildLoeschen(id: string): Promise<void> {
    const z = await this.bildZeile(id);
    if (!z) return;
    await this.db.ausfuehren('DELETE FROM bingo_bild WHERE id = ?', [id]);
    await this.dateien.loeschen(z.datei).catch(() => undefined);
  }

  async bildListe(): Promise<string[]> {
    return (await this.db.abfragen<{ id: string }>('SELECT id FROM bingo_bild ORDER BY rowid')).map((z) => String(z.id));
  }
}
