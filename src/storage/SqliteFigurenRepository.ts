import { beziehungAusDaten, karteAusDaten, kartenBildIds, type Beziehung, type Karte } from '../domain/figuren';
import { unlesbarFehler, type FigurenRepository } from './FigurenRepository';
import type { Dateiablage } from './GeraeteImageStore';
import { SqliteBildtabelle } from './SqliteBildtabelle';
import type { SqlVerbindung } from './sqlite/SqlVerbindung';

type Tabelle = 'figuren_karte' | 'figuren_beziehung';

function jsonLesen(json: unknown): unknown {
  try {
    return JSON.parse(String(json));
  } catch {
    return undefined;
  }
}

/**
 * Figuren und Orte auf dem Gerät (Tabellen `figuren_karte`, `figuren_beziehung`, `figuren_bild`, Migration 26, REQ-190).
 * Bilder liegen als Dateien im Ordner „figuren“. Erst wird die Karte geschrieben, dann werden nicht mehr benutzte Bilder
 * gelöscht: Nach einem Abbruch fehlt nie ein Bild, das die Karte noch braucht.
 */
export class SqliteFigurenRepository implements FigurenRepository {
  private readonly db: SqlVerbindung;
  private readonly bilder: SqliteBildtabelle;

  constructor(db: SqlVerbindung, dateien: Dateiablage) {
    this.db = db;
    this.bilder = new SqliteBildtabelle(db, dateien, 'figuren_bild', 'figuren');
  }

  private async alle<T>(tabelle: Tabelle, lesen: (daten: unknown) => T | undefined): Promise<{ id: string; satz: T | undefined }[]> {
    const zeilen = await this.db.abfragen<{ id: string; daten: string }>(`SELECT id, daten FROM ${tabelle} ORDER BY rowid`);
    return zeilen.map((z) => ({ id: String(z.id), satz: lesen(jsonLesen(z.daten)) }));
  }

  /** Bisheriger Satz; scheitert, wenn er unlesbar ist. */
  private async bisher<T>(tabelle: Tabelle, id: string, lesen: (daten: unknown) => T | undefined): Promise<T | undefined> {
    const zeile = (await this.db.abfragen<{ daten: string }>(`SELECT daten FROM ${tabelle} WHERE id = ?`, [id]))[0];
    const satz = zeile && lesen(jsonLesen(zeile.daten));
    if (zeile && !satz) throw unlesbarFehler(id);
    return satz;
  }

  private schreiben(tabelle: Tabelle, satz: Karte | Beziehung): Promise<void> {
    return this.db.ausfuehren(`INSERT OR REPLACE INTO ${tabelle} (id, daten, geaendert) VALUES (?, ?, ?)`, [satz.id, JSON.stringify(satz), new Date().toISOString()]);
  }

  /** Die Karte ist schon geschrieben: Ein Fehler hier darf sie nicht als gescheitert melden; das Aufräumen beim Start holt es nach. */
  private async bilderEntfernen(ids: readonly string[]): Promise<void> {
    for (const id of ids) await this.bildLoeschen(id).catch((f: unknown) => console.warn('Bild einer Karte konnte nicht gelöscht werden:', f));
  }

  async alleKarten(): Promise<Karte[]> {
    return (await this.alle('figuren_karte', karteAusDaten)).flatMap((z) => z.satz ?? []);
  }

  async unlesbareKarten(): Promise<string[]> {
    return (await this.alle('figuren_karte', karteAusDaten)).filter((z) => !z.satz).map((z) => z.id);
  }

  async speichernKarte(karte: Karte): Promise<void> {
    const neu = karteAusDaten(karte);
    if (!neu) throw new Error('Keine gültige Karte');
    const alt = await this.bisher('figuren_karte', neu.id, karteAusDaten);
    await this.schreiben('figuren_karte', neu);
    const bleiben = kartenBildIds(neu);
    await this.bilderEntfernen(kartenBildIds(alt).filter((id) => !bleiben.includes(id)));
  }

  async loeschenKarte(id: string): Promise<void> {
    const alt = await this.bisher('figuren_karte', id, karteAusDaten);
    await this.db.ausfuehren('DELETE FROM figuren_karte WHERE id = ?', [id]);
    await this.bilderEntfernen(kartenBildIds(alt));
  }

  async alleBeziehungen(): Promise<Beziehung[]> {
    return (await this.alle('figuren_beziehung', beziehungAusDaten)).flatMap((z) => z.satz ?? []);
  }

  async speichernBeziehung(beziehung: Beziehung): Promise<void> {
    const neu = beziehungAusDaten(beziehung);
    if (!neu) throw new Error('Keine gültige Beziehung');
    await this.bisher('figuren_beziehung', neu.id, beziehungAusDaten);
    await this.schreiben('figuren_beziehung', neu);
  }

  async loeschenBeziehung(id: string): Promise<void> {
    await this.bisher('figuren_beziehung', id, beziehungAusDaten);
    await this.db.ausfuehren('DELETE FROM figuren_beziehung WHERE id = ?', [id]);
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
