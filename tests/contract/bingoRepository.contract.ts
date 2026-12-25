import { beforeEach, describe, expect, it } from 'vitest';
import { feldSetzen, geschafftSetzen, neueKarte, starten, type BingoKarte } from '@/domain/bingo';
import type { BingoRepository } from '@/storage/BingoRepository';

export interface BingoUmgebung {
  repo: BingoRepository;
  /** Neue Instanz auf demselben dauerhaften Speicher (falls vorhanden). */
  neustart?: () => Promise<BingoRepository>;
  /** Anzahl der Bilddateien (nur mit Dateiablage). */
  dateien?: () => number;
  /** Macht die gespeicherte Karte des Jahres unlesbar (nur dauerhafte Speicher). */
  beschaedigen?: (jahr: number) => Promise<void>;
}

type Fabrik = () => Promise<BingoUmgebung> | BingoUmgebung;

const PNG = 'data:image/png;base64,iVBORw0KGgo=';
const WEBP = 'data:image/webp;base64,UklGRg==';
const mitBild = (karte: BingoKarte, index: number, bildId: string, art: 'bild' | 'galerieSticker' = 'bild') => feldSetzen(karte, index, { text: `Feld ${index}`, deko: { art, bildId } });

/** Vertragstest für JEDE BingoRepository-Implementierung (ADR-0002, REQ-181, REQ-182). */
export function runBingoRepositoryContract(name: string, fabrik: Fabrik) {
  describe(`BingoRepository-Vertrag: ${name}`, () => {
    let u: BingoUmgebung;
    beforeEach(async () => {
      u = await fabrik();
    });

    it('ist anfangs leer', async () => {
      expect(await u.repo.alle()).toEqual([]);
      expect(await u.repo.laden(2027)).toBeUndefined();
      expect(await u.repo.bildListe()).toEqual([]);
      expect(await u.repo.bildLaden('gibt-es-nicht')).toBeUndefined();
    });

    it('speichert Größe, Texte, Gestaltung, Anordnung und Geschafftes, eine Karte je Jahr, nach Jahr geordnet', async () => {
      let entwurf = feldSetzen(neueKarte(2028, 4), 3, { text: 'Drachen 🐉', deko: { art: 'emoji', wert: '⚔️❤️🏴‍☠️' } });
      entwurf = feldSetzen(entwurf, 15, { text: "Mit 'Hochkomma' und \"Zitat\"", deko: { art: 'sticker', wert: 'mond' } });
      let laufend = neueKarte(2027, 3);
      for (let i = 0; i < 9; i++) laufend = feldSetzen(laufend, i, { text: `Aufgabe ${i}` });
      laufend = geschafftSetzen(starten(laufend), 4, { buchId: 'b', titel: 'Der Hafen', datum: '2027-03-20' });
      await u.repo.speichern(entwurf);
      await u.repo.speichern(laufend);
      expect(await u.repo.alle()).toEqual([laufend, entwurf]);
      expect(await u.repo.laden(2028)).toEqual(entwurf);
      const kleiner = neueKarte(2028, 3);
      await u.repo.speichern(kleiner);
      expect(await u.repo.alle()).toEqual([laufend, kleiner]);
      if (u.neustart) expect(await (await u.neustart()).alle()).toEqual([laufend, kleiner]);
    });

    it('gibt Kopien heraus und weist ungültige Karten ab', async () => {
      await u.repo.speichern(feldSetzen(neueKarte(2027, 3), 0, { text: 'A' }));
      (await u.repo.laden(2027))!.felder[0].text = 'geändert';
      expect((await u.repo.laden(2027))!.felder[0].text).toBe('A');
      await expect(u.repo.speichern({ ...neueKarte(2027), groesse: 6 } as unknown as BingoKarte)).rejects.toThrow();
    });

    it('ein Entwurf ersetzt keine gestartete Karte; danach bleiben Karte und Bild, und Speichern geht weiter', async () => {
      const bild = await u.repo.bildSpeichern(PNG);
      let entwurf = mitBild(neueKarte(2027, 3), 0, bild);
      await u.repo.speichern(entwurf);
      for (let i = 1; i < 9; i++) entwurf = feldSetzen(entwurf, i, { text: `Aufgabe ${i}` });
      const laufend = starten(entwurf);
      await u.repo.speichern(laufend);
      await expect(u.repo.speichern(neueKarte(2027))).rejects.toThrow('gestartet');
      expect(await u.repo.laden(2027)).toEqual(laufend);
      expect(await u.repo.bildListe()).toEqual([bild]);
      const weiter = geschafftSetzen(laufend, 1, { buchId: 'b', titel: 'T', datum: '2027-01-02' });
      await u.repo.speichern(weiter);
      expect(await u.repo.laden(2027)).toEqual(weiter);
      await u.repo.loeschen(2027);
      await u.repo.speichern(neueKarte(2027));
      expect(await u.repo.alle()).toEqual([neueKarte(2027)]);
    });

    it('meldet unlesbare Karten und überschreibt sie nicht', async () => {
      await u.repo.speichern(neueKarte(2026));
      await u.repo.speichern(neueKarte(2027));
      expect(await u.repo.unlesbareJahre()).toEqual([]);
      if (!u.beschaedigen) return;
      await u.beschaedigen(2027);
      expect(await u.repo.unlesbareJahre()).toEqual([2027]);
      expect(await u.repo.alle()).toEqual([neueKarte(2026)]);
      await expect(u.repo.speichern(neueKarte(2027))).rejects.toThrow('unlesbar');
      expect(await u.repo.unlesbareJahre()).toEqual([2027]);
    });

    it('speichert Bilder unverändert, auch über einen Neustart', async () => {
      const [a, b] = [await u.repo.bildSpeichern(PNG), await u.repo.bildSpeichern(WEBP)];
      expect(a).not.toBe(b);
      expect(await u.repo.bildLaden(a)).toBe(PNG);
      const repo = u.neustart ? await u.neustart() : u.repo;
      expect(await repo.bildLaden(b)).toBe(WEBP);
      expect((await repo.bildListe()).sort()).toEqual([a, b].sort());
      await repo.bildLoeschen(a);
      await repo.bildLoeschen('gibt-es-nicht');
      expect(await repo.bildListe()).toEqual([b]);
    });

    it('löscht nicht mehr benutzte Bilder beim Speichern und alle beim Löschen; andere Karten bleiben', async () => {
      const [a, b, c, d] = [await u.repo.bildSpeichern(PNG), await u.repo.bildSpeichern(PNG), await u.repo.bildSpeichern(WEBP), await u.repo.bildSpeichern(PNG)];
      const karte = mitBild(mitBild(neueKarte(2027, 3), 0, a), 1, b, 'galerieSticker');
      await u.repo.speichern(karte);
      await u.repo.speichern(mitBild(neueKarte(2028, 3), 0, d));
      // Ersetzt: a → c; b bleibt.
      await u.repo.speichern(mitBild(karte, 0, c));
      expect((await u.repo.bildListe()).sort()).toEqual([b, c, d].sort());
      // Geleert: b.
      await u.repo.speichern(feldSetzen(mitBild(karte, 0, c), 1, { text: '' }));
      expect((await u.repo.bildListe()).sort()).toEqual([c, d].sort());
      if (u.dateien) expect(u.dateien()).toBe(2);
      await u.repo.loeschen(2027);
      await u.repo.loeschen(1999);
      expect(await u.repo.laden(2027)).toBeUndefined();
      expect(await u.repo.bildListe()).toEqual([d]);
      if (u.dateien) expect(u.dateien()).toBe(1);
    });
  });
}
