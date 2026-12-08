import { beforeEach, describe, expect, it } from 'vitest';
import { standardRegal, type Regal } from '@/domain/regal';
import type { RegalRepository } from '@/storage/RegalRepository';

export interface RegalUmgebung {
  repo: RegalRepository;
  /** Neue Instanz auf demselben dauerhaften Speicher (falls vorhanden). */
  neustart?: () => Promise<RegalRepository>;
}

type Fabrik = () => Promise<RegalUmgebung> | RegalUmgebung;

const objekt = (buchId: string, brettId: string, xCm: number, lage: Regal['objekte'][number]['lage'] = 'ruecken') => ({
  id: crypto.randomUUID(),
  art: 'buch' as const,
  buchId,
  brettId,
  xCm,
  lage,
  liegtAuf: null,
  fixiert: false,
});

function beispiel(listeId = crypto.randomUUID()): Regal {
  const r = standardRegal(listeId);
  r.bretter.push({ id: crypto.randomUUID(), name: 'Fantasy', gesperrt: true });
  r.einstellungen.brettabstandCm = 35;
  r.objekte.push(objekt('alpha', r.bretter[1].id, 12, 'cover'), objekt('beta', r.bretter[0].id, 0.5, 'liegend'));
  r.objekte[1].fixiert = true;
  return r;
}

/** Vertragstest für JEDE RegalRepository-Implementierung (ADR-0002, REQ-131, REQ-132). */
export function runRegalRepositoryContract(name: string, fabrik: Fabrik) {
  describe(`RegalRepository-Vertrag: ${name}`, () => {
    let u: RegalUmgebung;
    beforeEach(async () => {
      u = await fabrik();
    });

    it('ist anfangs leer', async () => {
      expect(await u.repo.regale()).toEqual([]);
      expect(await u.repo.regal('x')).toBeUndefined();
    });

    it('speichert Einstellungen, Bretter in Reihenfolge (Name, gesperrt) und Objekte mit allen Feldern', async () => {
      const r = beispiel();
      await u.repo.regalSpeichern(r);
      expect(await u.repo.regal(r.listeId)).toEqual(r);
      if (u.neustart) expect(await (await u.neustart()).regal(r.listeId)).toEqual(r);
    });

    it('Speichern ersetzt den ganzen Stand; Regale verschiedener Bibliotheken bleiben getrennt', async () => {
      const a = beispiel();
      const b = beispiel();
      await u.repo.regalSpeichern(a);
      await u.repo.regalSpeichern(b);
      const neu: Regal = { ...a, bretter: [a.bretter[2], a.bretter[0]], objekte: [objekt('gamma', a.bretter[2].id, 3)] };
      await u.repo.regalSpeichern(neu);
      expect(await u.repo.regal(a.listeId)).toEqual(neu);
      expect(await u.repo.regal(b.listeId)).toEqual(b);
      expect(await u.repo.regale()).toHaveLength(2);
    });

    it('speichert Wand, Regalbrett und eigenes Wandbild je Bibliothek; ohne Bild bleibt das Feld leer (REQ-147)', async () => {
      const a = beispiel();
      a.einstellungen = { ...a.einstellungen, wand: 'eigenes-bild', brett: 'filigran', wandBild: crypto.randomUUID() };
      const b = beispiel();
      await u.repo.regalSpeichern(a);
      await u.repo.regalSpeichern(b);
      expect((await u.repo.regal(a.listeId))!.einstellungen).toEqual(a.einstellungen);
      expect((await u.repo.regal(b.listeId))!.einstellungen.wandBild).toBeUndefined();
      if (u.neustart) expect((await (await u.neustart()).regal(a.listeId))!.einstellungen).toEqual(a.einstellungen);
      const ohne = { ...a, einstellungen: { ...a.einstellungen, wand: 'helles-holz' } };
      await u.repo.regalSpeichern(ohne);
      expect((await u.repo.regal(a.listeId))!.einstellungen.wandBild).toBe(a.einstellungen.wandBild);
    });

    it('speichert die Kopfschrift je Bibliothek; ohne Wahl gilt „dunkel“ (REQ-151)', async () => {
      const a = beispiel();
      a.einstellungen = { ...a.einstellungen, brett: 'ohne', kopfschrift: 'hell' };
      const b = beispiel();
      await u.repo.regalSpeichern(a);
      await u.repo.regalSpeichern(b);
      expect((await u.repo.regal(a.listeId))!.einstellungen).toEqual(a.einstellungen);
      expect((await u.repo.regal(b.listeId))!.einstellungen.kopfschrift).toBeUndefined();
      if (u.neustart) expect((await (await u.neustart()).regal(a.listeId))!.einstellungen.kopfschrift).toBe('hell');
      await u.repo.regalSpeichern({ ...a, einstellungen: { ...a.einstellungen, kopfschrift: 'dunkel' } });
      expect((await u.repo.regal(a.listeId))!.einstellungen.kopfschrift).toBeUndefined();
    });

    it('Positionen in cm mit Nachkommastellen bleiben genau erhalten', async () => {
      const r = standardRegal(crypto.randomUUID());
      r.objekte.push(objekt('a', r.bretter[0].id, 58.40000000000001));
      await u.repo.regalSpeichern(r);
      expect((await u.repo.regal(r.listeId))!.objekte[0].xCm).toBe(58.40000000000001);
    });

    it('buchEntfernen nimmt das Buch nur aus diesem Regal, übrige Objekte bleiben am Platz', async () => {
      const a = beispiel();
      const b = beispiel();
      await u.repo.regalSpeichern(a);
      await u.repo.regalSpeichern(b);
      await u.repo.buchEntfernen(a.listeId, 'alpha');
      expect((await u.repo.regal(a.listeId))!.objekte).toEqual([a.objekte[1]]);
      expect((await u.repo.regal(b.listeId))!.objekte).toHaveLength(2);
    });

    it('buchEntfernen/buchUeberallEntfernen: was darauf lag, liegt danach auf der Unterlage (REQ-140)', async () => {
      const r = standardRegal(crypto.randomUUID());
      const unten = objekt('unten', r.bretter[0].id, 10, 'liegend');
      const mitte = { ...objekt('mitte', r.bretter[0].id, 10, 'liegend'), liegtAuf: unten.id };
      const oben = { ...objekt('oben', r.bretter[0].id, 11, 'liegend'), liegtAuf: mitte.id };
      r.objekte.push(unten, mitte, oben);
      await u.repo.regalSpeichern(r);
      await u.repo.buchEntfernen(r.listeId, 'mitte');
      expect((await u.repo.regal(r.listeId))!.objekte.find((o) => o.buchId === 'oben')!.liegtAuf).toBe(unten.id);
      await u.repo.buchUeberallEntfernen('unten');
      expect((await u.repo.regal(r.listeId))!.objekte.find((o) => o.buchId === 'oben')!.liegtAuf).toBeNull();
    });

    it('buchUeberallEntfernen nimmt das Buch aus allen Regalen', async () => {
      const a = beispiel();
      const b = beispiel();
      await u.repo.regalSpeichern(a);
      await u.repo.regalSpeichern(b);
      await u.repo.buchUeberallEntfernen('alpha');
      expect((await u.repo.regal(a.listeId))!.objekte.map((o) => o.buchId)).toEqual(['beta']);
      expect((await u.repo.regal(b.listeId))!.objekte.map((o) => o.buchId)).toEqual(['beta']);
      if (u.neustart) expect((await (await u.neustart()).regal(a.listeId))!.objekte.map((o) => o.buchId)).toEqual(['beta']);
    });

    it('regalEntfernen löscht Regal, Bretter und Einstellungen; danach gilt wieder das Standardregal', async () => {
      const a = beispiel();
      await u.repo.regalSpeichern(a);
      await u.repo.regalEntfernen(a.listeId);
      expect(await u.repo.regal(a.listeId)).toBeUndefined();
      expect(await u.repo.regale()).toEqual([]);
      const s = standardRegal(a.listeId);
      expect(s.bretter).toHaveLength(2);
      expect(s.einstellungen.brettabstandCm).toBe(30);
    });

    it('jedes Buch höchstens einmal je Regal (REQ-132)', async () => {
      const r = standardRegal(crypto.randomUUID());
      r.objekte.push(objekt('a', r.bretter[0].id, 0), objekt('a', r.bretter[1].id, 5));
      await u.repo.regalSpeichern(r);
      expect((await u.repo.regal(r.listeId))!.objekte).toHaveLength(1);
    });
  });
}
