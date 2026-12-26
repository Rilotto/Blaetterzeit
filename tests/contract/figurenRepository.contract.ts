import { beforeEach, describe, expect, it } from 'vitest';
import type { Beziehung, Figur, Karte, KartenBild, Ort } from '@/domain/figuren';
import type { FigurenRepository } from '@/storage/FigurenRepository';

export interface FigurenKontext {
  repo: FigurenRepository;
  /** Neue Instanz auf demselben dauerhaften Speicher (falls vorhanden). */
  neustart?: () => Promise<FigurenRepository>;
  /** Anzahl der Bilddateien (nur mit Dateiablage). */
  dateien?: () => number;
  /** Macht die gespeicherte Karte bzw. Beziehung unlesbar (nur dauerhafte Speicher). */
  beschaedigen?: (art: 'karte' | 'beziehung', id: string) => Promise<void>;
}

type Fabrik = () => Promise<FigurenKontext> | FigurenKontext;

const PNG = 'data:image/png;base64,iVBORw0KGgo=';
const WEBP = 'data:image/webp;base64,UklGRg==';
const T = '2026-12-26T10:00:00.000Z';
const REF = { buchId: 'b1', band: 1.5, titel: 'Band "eins"' };

const figur = (id: string, bilder: KartenBild[] = []): Figur => ({
  id,
  art: 'figur',
  sagaId: 's',
  buchId: 'b1',
  angelegtAm: T,
  name: `Figur ${id}`,
  beinamen: 'Vi',
  rolle: 'Hauptfigur',
  liebling: true,
  erstes: REF,
  steckbrief: { alter: '20', spezies: 'Mensch' },
  eigene: [{ name: 'Waffe', wert: "Dolch 'x'" }],
  status: [{ ab: REF, wert: 'lebt' }, { ab: { buchId: 'b2', titel: 'Zwei' }, wert: null }],
  eigenschaften: ['klug', 'stur'],
  eindruck: 'Zeile 1\nZeile 2',
  wunschbesetzung: 'Niemand',
  bilder,
});
const ort = (id: string, bilder: KartenBild[] = [], szenenBilder: KartenBild[] = []): Ort => ({
  id,
  art: 'ort',
  buchId: 'b1',
  angelegtAm: T,
  name: 'Rabenturm',
  ortsart: 'Turm',
  erstes: REF,
  beschreibung: 'Kalt.',
  figurIds: ['f'],
  bilder,
  szenen: [{ id: 'sz', titel: 'Der Steg', text: 'Regen', buch: REF, seite: 12, figurIds: ['f'], bilder: szenenBilder }],
});
const beziehung = (id: string): Beziehung => ({ id, vonId: 'f', zuId: 'g', gegenseitig: false, staende: [{ ab: REF, art: 'Feinde', notiz: 'noch' }, { ab: REF, art: 'Liebe' }] });
const nachId = <E extends { id: string }>(l: E[]): E[] => [...l].sort((a, b) => a.id.localeCompare(b.id));

/** Vertragstest für JEDE FigurenRepository-Implementierung (ADR-0002, REQ-190 bis REQ-194). */
export function runFigurenRepositoryContract(name: string, fabrik: Fabrik) {
  describe(`FigurenRepository-Vertrag: ${name}`, () => {
    let u: FigurenKontext;
    beforeEach(async () => {
      u = await fabrik();
    });
    const bild = async (): Promise<KartenBild> => ({ id: await u.repo.bildSpeichern(PNG), ausschnittId: await u.repo.bildSpeichern(WEBP) });
    const abgelegt = async () => (await u.repo.bildListe()).sort();
    const kennungen = (...b: KartenBild[]) => b.flatMap((x) => [x.id, x.ausschnittId]).sort();

    it('ist anfangs leer; Unbekanntes laden und löschen ist kein Fehler', async () => {
      expect(await u.repo.alleKarten()).toEqual([]);
      expect(await u.repo.unlesbareKarten()).toEqual([]);
      expect(await u.repo.alleBeziehungen()).toEqual([]);
      expect(await u.repo.bildListe()).toEqual([]);
      expect(await u.repo.bildLaden('x')).toBeUndefined();
      await u.repo.loeschenKarte('x');
      await u.repo.loeschenBeziehung('x');
      await u.repo.bildLoeschen('x');
    });

    it('speichert Figuren, Orte mit Szenen und Beziehungen vollständig, auch über einen Neustart; Upsert nach id', async () => {
      await u.repo.speichernKarte(figur('a'));
      await u.repo.speichernKarte(ort('b'));
      await u.repo.speichernKarte({ ...figur('a'), name: 'Neu' });
      await u.repo.speichernBeziehung({ ...beziehung('z'), gegenseitig: true });
      await u.repo.speichernBeziehung(beziehung('z'));
      const repo = u.neustart ? await u.neustart() : u.repo;
      expect(nachId(await repo.alleKarten())).toEqual([{ ...figur('a'), name: 'Neu' }, ort('b')]);
      expect(await repo.alleBeziehungen()).toEqual([beziehung('z')]);
      await repo.loeschenKarte('a');
      await repo.loeschenBeziehung('z');
      expect(await repo.alleKarten()).toEqual([ort('b')]);
      expect(await repo.alleBeziehungen()).toEqual([]);
    });

    it('gibt Kopien heraus und weist Ungültiges ab, ohne etwas zu ändern', async () => {
      await u.repo.speichernKarte(ort('b'));
      ((await u.repo.alleKarten())[0] as Ort).szenen[0].titel = 'geändert';
      expect(await u.repo.alleKarten()).toEqual([ort('b')]);
      await expect(u.repo.speichernKarte({ ...ort('b'), name: ' ' })).rejects.toThrow();
      await expect(u.repo.speichernKarte({ ...ort('b'), szenen: [{}] } as unknown as Karte)).rejects.toThrow();
      await expect(u.repo.speichernBeziehung({ ...beziehung('z'), staende: [] })).rejects.toThrow();
      expect(await u.repo.alleKarten()).toEqual([ort('b')]);
    });

    it('speichert Bilder unverändert, auch über einen Neustart', async () => {
      const b = await bild();
      const repo = u.neustart ? await u.neustart() : u.repo;
      expect([await repo.bildLaden(b.id), await repo.bildLaden(b.ausschnittId)]).toEqual([PNG, WEBP]);
      await repo.bildLoeschen(b.id);
      expect(await repo.bildListe()).toEqual([b.ausschnittId]);
    });

    it('löscht nicht mehr benutzte Bilder (ganzes Bild und Ausschnitt, auch von Szenen); andere Karten bleiben', async () => {
      const [a, b, c, d] = [await bild(), await bild(), await bild(), await bild()];
      await u.repo.speichernKarte(figur('f', [d]));
      await u.repo.speichernKarte(ort('o', [a, b], [c]));
      expect(await abgelegt()).toEqual(kennungen(a, b, c, d));
      // Neuer Ausschnitt desselben Bildes; b entfernt.
      const a2 = { id: a.id, ausschnittId: await u.repo.bildSpeichern(PNG) };
      await u.repo.speichernKarte(ort('o', [a2], [c]));
      expect(await abgelegt()).toEqual(kennungen(a2, c, d));
      await u.repo.speichernKarte({ ...ort('o', [a2]), szenen: [] });
      expect(await abgelegt()).toEqual(kennungen(a2, d));
      await u.repo.loeschenKarte('o');
      expect(await abgelegt()).toEqual(kennungen(d));
      if (u.dateien) expect(u.dateien()).toBe(2);
    });

    it('meldet Unlesbares, überschreibt und löscht es nicht; seine Bilder bleiben', async () => {
      if (!u.beschaedigen) return;
      const b = await bild();
      await u.repo.speichernKarte(figur('a', [b]));
      await u.repo.speichernKarte(ort('b'));
      await u.repo.speichernBeziehung(beziehung('z'));
      await u.beschaedigen('karte', 'a');
      await u.beschaedigen('beziehung', 'z');
      expect(await u.repo.unlesbareKarten()).toEqual(['a']);
      expect(await u.repo.alleKarten()).toEqual([ort('b')]);
      expect(await u.repo.alleBeziehungen()).toEqual([]);
      await expect(u.repo.speichernKarte(figur('a'))).rejects.toThrow('unlesbar');
      await expect(u.repo.loeschenKarte('a')).rejects.toThrow('unlesbar');
      await expect(u.repo.speichernBeziehung(beziehung('z'))).rejects.toThrow('unlesbar');
      await expect(u.repo.loeschenBeziehung('z')).rejects.toThrow('unlesbar');
      expect(await u.repo.unlesbareKarten()).toEqual(['a']);
      expect(await abgelegt()).toEqual(kennungen(b));
    });
  });
}
