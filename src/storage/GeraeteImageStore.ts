import type { Ecken } from '../bild/entzerren';
import type { Bildbereich, Bildvorlage, ImageStore } from './ImageStore';
import type { SqlVerbindung } from './sqlite/SqlVerbindung';

/** Ablage der Bilddateien (auf dem Gerät: @capacitor/filesystem, Verzeichnis „Data“). */
export interface Dateiablage {
  schreiben(pfad: string, daten: string, base64: boolean): Promise<void>;
  lesen(pfad: string, base64: boolean): Promise<string>;
  loeschen(pfad: string): Promise<void>;
}

interface Zeile extends Record<string, unknown> {
  datei: string;
  kopf: string;
  base64: number;
}

interface VorlagenZeile extends Zeile {
  ecken: string | null;
}

const ORDNER = 'bilder';

/** Zerlegt eine Data-URL in Kopf („data:image/jpeg;base64“) und Nutzdaten. */
export function dataUrlZerlegen(dataUrl: string): { kopf: string; daten: string; base64: boolean } {
  const komma = dataUrl.indexOf(',');
  if (!dataUrl.startsWith('data:') || komma < 0) throw new Error('Keine gültige Data-URL');
  const kopf = dataUrl.slice(0, komma);
  return { kopf, daten: dataUrl.slice(komma + 1), base64: /;base64$/i.test(kopf) };
}

/** Dateiendung zum Kopf einer Data-URL. */
export function dateiendung(kopf: string): string {
  const m = /^data:image\/([a-z0-9+.-]+)/i.exec(kopf);
  const typ = m?.[1]?.toLowerCase();
  if (typ === 'jpeg' || typ === 'jpg') return 'jpg';
  if (typ === 'png' || typ === 'webp' || typ === 'gif') return typ;
  return 'bin';
}

/** Gespeicherte Eckpunkte (JSON) lesen; `null` = unbrauchbar. */
function eckenLesen(text: string): Ecken | null {
  try {
    const w: unknown = JSON.parse(text);
    const punkt = (p: unknown) => Number.isFinite((p as { x?: unknown } | null)?.x) && Number.isFinite((p as { y?: unknown } | null)?.y);
    return Array.isArray(w) && w.length === 4 && w.every(punkt) ? (w as unknown as Ecken) : null;
  } catch {
    return null;
  }
}

/**
 * Bilder auf dem Gerät (REQ-019): jedes Bild als eigene Datei, die Zuordnung
 * Buch + Bereich → Datei in der SQLite-Tabelle `buch_bild` (Migration 1).
 * Ausgangsbilder (REQ-169) liegen ebenso als Datei, Zuordnung und Eckpunkte in `buch_bild_vorlage` (Migration 21).
 * Dateinamen sind UUIDs, damit ein Ersetzen nie eine noch gelesene Datei überschreibt.
 */
export class GeraeteImageStore implements ImageStore {
  private readonly db: SqlVerbindung;
  private readonly dateien: Dateiablage;

  constructor(db: SqlVerbindung, dateien: Dateiablage) {
    this.db = db;
    this.dateien = dateien;
  }

  private async zeile(buchId: string, bereich: Bildbereich): Promise<Zeile | undefined> {
    const z = await this.db.abfragen<Zeile>(
      'SELECT datei, kopf, base64 FROM buch_bild WHERE buch_id = ? AND bereich = ?',
      [buchId, bereich],
    );
    return z[0];
  }

  async get(buchId: string, bereich: Bildbereich): Promise<string | undefined> {
    const z = await this.zeile(buchId, bereich);
    if (!z) return undefined;
    try {
      return `${z.kopf},${await this.dateien.lesen(z.datei, Number(z.base64) === 1)}`;
    } catch {
      // Datei fehlt (z. B. extern gelöscht): Bereich gilt als ohne Bild.
      return undefined;
    }
  }

  private async vorlagenZeile(buchId: string, bereich: Bildbereich): Promise<VorlagenZeile | undefined> {
    const z = await this.db.abfragen<VorlagenZeile>(
      'SELECT datei, kopf, base64, ecken FROM buch_bild_vorlage WHERE buch_id = ? AND bereich = ?',
      [buchId, bereich],
    );
    return z[0];
  }

  private async dateiSchreiben(dataUrl: string): Promise<Zeile> {
    const { kopf, daten, base64 } = dataUrlZerlegen(dataUrl);
    const datei = `${ORDNER}/${crypto.randomUUID()}.${dateiendung(kopf)}`;
    try {
      await this.dateien.schreiben(datei, daten, base64);
    } catch (fehler) {
      // Auch eine angefangene Datei (z. B. Speicher voll) nicht liegen lassen.
      await this.dateiLoeschen(datei);
      throw fehler;
    }
    return { datei, kopf, base64: base64 ? 1 : 0 };
  }

  private async dateiLoeschen(datei: string | undefined): Promise<void> {
    if (datei !== undefined) await this.dateien.loeschen(datei).catch(() => undefined);
  }

  /**
   * Reihenfolge ohne Transaktion: erst alle neuen Dateien, dann die Zeilen, zuletzt die alten Dateien löschen. Die alte
   * Vorlagenzeile verschwindet vor dem neuen Bild: Nach einem Abbruch fehlt höchstens die Vorlage (dann mittiger
   * Zuschnitt), nie gehört sie zu einem anderen Bild.
   */
  async put(buchId: string, bereich: Bildbereich, dataUrl: string, vorlage?: Bildvorlage | 'behalten'): Promise<void> {
    const alt = await this.zeile(buchId, bereich);
    const altVorlage = vorlage === 'behalten' ? undefined : await this.vorlagenZeile(buchId, bereich);
    const jetzt = new Date().toISOString();
    const neu = await this.dateiSchreiben(dataUrl);
    let neuVorlage: Zeile | undefined;
    let bildGespeichert = false;
    let vorlageGespeichert = false;
    let altVorlageEntfernt = false;
    try {
      if (vorlage !== undefined && vorlage !== 'behalten') neuVorlage = await this.dateiSchreiben(vorlage.bild);
      if (altVorlage) {
        await this.db.ausfuehren('DELETE FROM buch_bild_vorlage WHERE buch_id = ? AND bereich = ?', [buchId, bereich]);
        altVorlageEntfernt = true;
      }
      await this.db.ausfuehren(
        'INSERT OR REPLACE INTO buch_bild (buch_id, bereich, datei, kopf, base64, geaendert) VALUES (?, ?, ?, ?, ?, ?)',
        [buchId, bereich, neu.datei, neu.kopf, neu.base64, jetzt],
      );
      bildGespeichert = true;
      if (neuVorlage && vorlage !== undefined && vorlage !== 'behalten') {
        await this.db.ausfuehren(
          'INSERT OR REPLACE INTO buch_bild_vorlage (buch_id, bereich, datei, kopf, base64, ecken, geaendert) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [buchId, bereich, neuVorlage.datei, neuVorlage.kopf, neuVorlage.base64, vorlage.ecken ? JSON.stringify(vorlage.ecken) : null, jetzt],
        );
        vorlageGespeichert = true;
      }
    } finally {
      // Auch nach einem Fehler bleibt keine Datei ohne Zeile zurück.
      await this.dateiLoeschen(bildGespeichert ? alt?.datei : neu.datei);
      if (altVorlageEntfernt) await this.dateiLoeschen(altVorlage?.datei);
      if (!vorlageGespeichert) await this.dateiLoeschen(neuVorlage?.datei);
    }
  }

  async getVorlage(buchId: string, bereich: Bildbereich): Promise<Bildvorlage | undefined> {
    const z = await this.vorlagenZeile(buchId, bereich);
    if (!z) return undefined;
    const ecken = z.ecken === null ? undefined : eckenLesen(z.ecken);
    if (ecken === null) return undefined;
    try {
      const bild = `${z.kopf},${await this.dateien.lesen(z.datei, Number(z.base64) === 1)}`;
      return ecken ? { bild, ecken } : { bild };
    } catch {
      return undefined;
    }
  }

  async remove(buchId: string, bereich: Bildbereich): Promise<void> {
    const vorlage = await this.vorlagenZeile(buchId, bereich);
    if (vorlage) {
      await this.db.ausfuehren('DELETE FROM buch_bild_vorlage WHERE buch_id = ? AND bereich = ?', [buchId, bereich]);
      await this.dateiLoeschen(vorlage.datei);
    }
    const alt = await this.zeile(buchId, bereich);
    if (!alt) return;
    await this.db.ausfuehren('DELETE FROM buch_bild WHERE buch_id = ? AND bereich = ?', [buchId, bereich]);
    await this.dateiLoeschen(alt.datei);
  }
}
