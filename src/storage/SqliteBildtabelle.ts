import { dataUrlZerlegen, dateiendung, type Dateiablage } from './GeraeteImageStore';
import type { SqlVerbindung } from './sqlite/SqlVerbindung';

/**
 * Bildablage auf dem Gerät für Bilder mit eigener Kennung (Bingo, Figuren und Orte): Dateien im Ordner, Zuordnung in der
 * Tabelle (id, datei, kopf, base64, geaendert). Die Zeile entsteht vor der Datei und verschwindet nach ihr: Nach einem
 * Abbruch gibt es nie eine Datei ohne Zeile, das Aufräumen findet also alles.
 */
export class SqliteBildtabelle {
  private readonly db: SqlVerbindung;
  private readonly dateien: Dateiablage;
  private readonly tabelle: string;
  private readonly ordner: string;

  constructor(db: SqlVerbindung, dateien: Dateiablage, tabelle: 'bingo_bild' | 'figuren_bild', ordner: string) {
    this.db = db;
    this.dateien = dateien;
    this.tabelle = tabelle;
    this.ordner = ordner;
  }

  async speichern(bild: string): Promise<string> {
    const { kopf, daten, base64 } = dataUrlZerlegen(bild);
    const id = crypto.randomUUID();
    const datei = `${this.ordner}/${id}.${dateiendung(kopf)}`;
    await this.db.ausfuehren(`INSERT INTO ${this.tabelle} (id, datei, kopf, base64, geaendert) VALUES (?, ?, ?, ?, ?)`, [
      id,
      datei,
      kopf,
      base64 ? 1 : 0,
      new Date().toISOString(),
    ]);
    try {
      await this.dateien.schreiben(datei, daten, base64);
    } catch (fehler) {
      // Auch eine angefangene Datei (z. B. Speicher voll) nicht liegen lassen.
      await this.loeschen(id).catch(() => undefined);
      throw fehler;
    }
    return id;
  }

  private async zeile(id: string) {
    return (await this.db.abfragen<{ datei: string; kopf: string; base64: number }>(`SELECT datei, kopf, base64 FROM ${this.tabelle} WHERE id = ?`, [id]))[0];
  }

  async laden(id: string): Promise<string | undefined> {
    const z = await this.zeile(id);
    if (!z) return undefined;
    try {
      return `${z.kopf},${await this.dateien.lesen(z.datei, Number(z.base64) === 1)}`;
    } catch {
      return undefined;
    }
  }

  async loeschen(id: string): Promise<void> {
    const z = await this.zeile(id);
    if (!z) return;
    // Scheitert auch, wenn es die Datei nicht mehr gibt.
    await this.dateien.loeschen(z.datei).catch(() => undefined);
    await this.db.ausfuehren(`DELETE FROM ${this.tabelle} WHERE id = ?`, [id]);
  }

  async liste(): Promise<string[]> {
    return (await this.db.abfragen<{ id: string }>(`SELECT id FROM ${this.tabelle} ORDER BY rowid`)).map((z) => String(z.id));
  }
}
