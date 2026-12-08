import { regalAusDaten, type Regal } from '../domain/regal';
import type { RegalRepository } from './RegalRepository';
import type { SqlVerbindung } from './sqlite/SqlVerbindung';

/**
 * Regale auf dem Gerät (Tabellen `regal`, `regal_brett`, `regal_objekt`, Migration 14; eigenes Wandbild Migration 15, REQ-132, REQ-147; Kopfschrift Migration 17, REQ-151).
 * Speichern ersetzt den ganzen Stand einer Bibliothek.
 */
export class SqliteRegalRepository implements RegalRepository {
  private readonly db: SqlVerbindung;

  constructor(db: SqlVerbindung) {
    this.db = db;
  }

  private async laden(listeId: string): Promise<Regal | undefined> {
    const kopf = await this.db.abfragen<Record<string, unknown>>('SELECT liste_id, brettabstand_cm, wand, brett, wand_bild, kopfschrift FROM regal WHERE liste_id = ?', [listeId]);
    if (kopf.length === 0) return undefined;
    const k = kopf[0];
    const bretter = await this.db.abfragen<Record<string, unknown>>(
      'SELECT id, name, gesperrt FROM regal_brett WHERE liste_id = ? ORDER BY position, rowid',
      [listeId],
    );
    const objekte = await this.db.abfragen<Record<string, unknown>>(
      'SELECT id, art, buch_id, brett_id, x_cm, lage, liegt_auf, fixiert FROM regal_objekt WHERE liste_id = ? ORDER BY rowid',
      [listeId],
    );
    return regalAusDaten({
      listeId: k.liste_id,
      einstellungen: { brettabstandCm: Number(k.brettabstand_cm), wand: k.wand, brett: k.brett, wandBild: k.wand_bild ?? undefined, kopfschrift: k.kopfschrift ?? undefined },
      bretter: bretter.map((b) => ({ id: b.id, name: b.name ?? '', gesperrt: Number(b.gesperrt) === 1 })),
      objekte: objekte.map((o) => ({
        id: o.id,
        art: o.art,
        buchId: o.buch_id,
        brettId: o.brett_id,
        xCm: Number(o.x_cm),
        lage: o.lage,
        liegtAuf: o.liegt_auf ?? null,
        fixiert: Number(o.fixiert) === 1,
      })),
    });
  }

  async regal(listeId: string): Promise<Regal | undefined> {
    return this.laden(listeId);
  }

  async regale(): Promise<Regal[]> {
    const ids = await this.db.abfragen<{ liste_id: string }>('SELECT liste_id FROM regal ORDER BY rowid');
    const alle = await Promise.all(ids.map((z) => this.laden(z.liste_id)));
    return alle.filter((r): r is Regal => r !== undefined);
  }

  async regalSpeichern(regal: Regal): Promise<void> {
    const r = regalAusDaten(regal);
    if (!r) throw new Error('Kein gültiges Regal');
    const jetzt = new Date().toISOString();
    await this.regalEntfernen(r.listeId);
    await this.db.ausfuehren('INSERT INTO regal (liste_id, brettabstand_cm, wand, brett, wand_bild, kopfschrift, geaendert) VALUES (?, ?, ?, ?, ?, ?, ?)', [
      r.listeId,
      r.einstellungen.brettabstandCm,
      r.einstellungen.wand,
      r.einstellungen.brett,
      r.einstellungen.wandBild ?? null,
      r.einstellungen.kopfschrift ?? null,
      jetzt,
    ]);
    for (const [i, b] of r.bretter.entries()) {
      await this.db.ausfuehren('INSERT INTO regal_brett (id, liste_id, position, name, gesperrt) VALUES (?, ?, ?, ?, ?)', [
        b.id,
        r.listeId,
        i,
        b.name,
        b.gesperrt ? 1 : 0,
      ]);
    }
    for (const o of r.objekte) {
      await this.db.ausfuehren(
        'INSERT INTO regal_objekt (id, liste_id, art, buch_id, brett_id, x_cm, lage, liegt_auf, fixiert) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [o.id, r.listeId, o.art, o.buchId, o.brettId, o.xCm, o.lage, o.liegtAuf, o.fixiert ? 1 : 0],
      );
    }
  }

  async regalEntfernen(listeId: string): Promise<void> {
    await this.db.ausfuehren('DELETE FROM regal_objekt WHERE liste_id = ?', [listeId]);
    await this.db.ausfuehren('DELETE FROM regal_brett WHERE liste_id = ?', [listeId]);
    await this.db.ausfuehren('DELETE FROM regal WHERE liste_id = ?', [listeId]);
  }

  async buchEntfernen(listeId: string, buchId: string): Promise<void> {
    await this.ohneBuch(buchId, listeId);
  }

  async buchUeberallEntfernen(buchId: string): Promise<void> {
    await this.ohneBuch(buchId);
  }

  /** Entfernt die Objekte des Buches; was darauf lag, liegt danach auf dessen Unterlage bzw. dem Brett (REQ-140). */
  private async ohneBuch(buchId: string, listeId?: string): Promise<void> {
    const filter = listeId === undefined ? '' : ' AND liste_id = ?';
    const p = listeId === undefined ? [buchId] : [buchId, listeId];
    await this.db.ausfuehren(
      `UPDATE regal_objekt SET liegt_auf = (SELECT u.liegt_auf FROM regal_objekt u WHERE u.id = regal_objekt.liegt_auf) WHERE liegt_auf IN (SELECT id FROM regal_objekt WHERE buch_id = ?${filter})`,
      p,
    );
    await this.db.ausfuehren(`DELETE FROM regal_objekt WHERE buch_id = ?${filter}`, p);
  }
}
