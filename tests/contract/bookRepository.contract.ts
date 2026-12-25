import { beforeEach, describe, expect, it } from 'vitest';
import { neuesBuch, type Buch } from '@/domain/buch';
import type { BookRepository } from '@/storage/BookRepository';

export interface BookRepositoryUmgebung {
  repo: BookRepository;
  /** Simuliert einen Neustart: neue Instanz auf demselben dauerhaften Speicher (falls vorhanden). */
  neustart?: () => Promise<BookRepository>;
}

type Fabrik = () => Promise<BookRepository | BookRepositoryUmgebung> | BookRepository | BookRepositoryUmgebung;

const istUmgebung = (x: BookRepository | BookRepositoryUmgebung): x is BookRepositoryUmgebung => 'repo' in x;

/**
 * Vertragstest für JEDE BookRepository-Implementierung.
 * Wird später für SQLite und HTTP wiederverwendet – so ist sichergestellt,
 * dass ein Wechsel des Speichers (lokal -> Web) kein Verhalten verändert.
 */
export function runBookRepositoryContract(name: string, factory: Fabrik) {
  describe(`BookRepository-Vertrag: ${name}`, () => {
    let repo: BookRepository;
    let neustart: (() => Promise<BookRepository>) | undefined;
    beforeEach(async () => {
      const ergebnis = await factory();
      repo = istUmgebung(ergebnis) ? ergebnis.repo : ergebnis;
      neustart = istUmgebung(ergebnis) ? ergebnis.neustart : undefined;
    });

    it('ist anfangs leer', async () => {
      expect(await repo.list()).toEqual([]);
    });

    it('speichert und liest ein Buch ohne Cover', async () => {
      const buch = neuesBuch({ titel: 'Momo', status: 'ungelesen' });
      await repo.save(buch);
      const geladen = await repo.get(buch.id);
      expect(geladen).toEqual(buch);
      expect(geladen?.cover).toBeUndefined();
      expect(await repo.list()).toHaveLength(1);
    });

    it('speichert und liest ein Buch mit Cover', async () => {
      const buch = neuesBuch({ titel: 'Momo', status: 'gelesen', cover: 'data:image/png;base64,AAAA' });
      await repo.save(buch);
      expect((await repo.get(buch.id))?.cover).toBe('data:image/png;base64,AAAA');
    });

    it('überschreibt bei gleicher id (Upsert)', async () => {
      const buch = neuesBuch({ titel: 'Momo', status: 'ungelesen' });
      await repo.save(buch);
      await repo.save({ ...buch, status: 'gelesen' });
      expect((await repo.get(buch.id))?.status).toBe('gelesen');
      expect(await repo.list()).toHaveLength(1);
    });

    it('hält Bücher mit gleichem Titel getrennt', async () => {
      const a = neuesBuch({ titel: 'Momo', status: 'ungelesen' });
      const b = neuesBuch({ titel: 'Momo', status: 'ungelesen' });
      await repo.save(a);
      await repo.save(b);
      expect(a.id).not.toBe(b.id);
      expect(await repo.list()).toHaveLength(2);
    });

    it('löscht ein Buch', async () => {
      const buch = neuesBuch({ titel: 'Momo', status: 'ungelesen' });
      await repo.save(buch);
      await repo.remove(buch.id);
      expect(await repo.get(buch.id)).toBeUndefined();
    });

    it('gibt Kopien zurück (keine geteilten Referenzen)', async () => {
      const buch = neuesBuch({ titel: 'Momo', status: 'ungelesen' });
      await repo.save(buch);
      const geladen = (await repo.get(buch.id))!;
      geladen.titel = 'verändert';
      expect((await repo.get(buch.id))?.titel).toBe('Momo');
    });

    it('speichert alle Angaben (Autor, Erscheinungsjahr, Erscheinungsdatum, Seitenanzahl) unverändert', async () => {
      const voll = neuesBuch({
        titel: 'Testbuch',
        status: 'ungelesen',
        vorname: 'Vorname', nachname: 'Nachname',
        erscheinungsjahr: 2019,
        erscheinungsdatum: '03.09.2019',
        seitenanzahl: 350,
      });
      const knapp = neuesBuch({ titel: 'Nur Titel', status: 'wunschliste' });
      await repo.save(voll);
      await repo.save(knapp);
      expect(await repo.get(voll.id)).toEqual(voll);
      const k = await repo.get(knapp.id);
      expect(k).toEqual(knapp);
      expect(Object.keys(k!).sort()).toEqual(['id', 'status', 'titel']);
    });

    it('speichert Lesefortschritt, Fortschrittsmodus und Sitzungen (REQ-024), auch nach einem Neustart', async () => {
      const buch = {
        ...neuesBuch({ titel: 'Fortschritt', status: 'am_lesen', seitenanzahl: 400 }),
        aktuelleSeite: 42,
        fortschrittsmodus: 'seite' as const,
        sitzungen: [{ zeitpunkt: '2026-11-11T21:59:00.000Z' }, { zeitpunkt: '2026-11-12T06:01:00.000Z' }],
      };
      const prozent = { ...neuesBuch({ titel: 'Kindle', status: 'ungelesen', seitenanzahl: 300 }), fortschrittProzent: 5, fortschrittsmodus: 'prozent' as const };
      await repo.save(buch);
      await repo.save(prozent);
      expect(await repo.get(buch.id)).toEqual(buch);
      expect(await repo.get(prozent.id)).toEqual(prozent);
      await repo.save({ ...buch, aktuelleSeite: 50, sitzungen: [...buch.sitzungen, { zeitpunkt: '2026-11-12T07:00:00.000Z' }] });
      const nachher = neustart ? await neustart() : repo;
      expect((await nachher.get(buch.id))?.aktuelleSeite).toBe(50);
      expect((await nachher.get(buch.id))?.sitzungen).toHaveLength(3);
      expect(await nachher.get(prozent.id)).toEqual(prozent);
    });

    it('speichert „Beendet am“ (REQ-085) und die Seite je Sitzung (REQ-084), auch nach einem Neustart', async () => {
      const buch = {
        ...neuesBuch({ titel: 'Beendet', status: 'gelesen', seitenanzahl: 300 }),
        beendetAm: '2019-03-14',
        sitzungen: [{ zeitpunkt: '2026-11-11T21:59:00.000Z' }, { zeitpunkt: '2026-11-12T06:01:00.000Z', seite: 42 }],
      };
      await repo.save(buch);
      expect(await repo.get(buch.id)).toEqual(buch);
      await repo.save({ ...buch, beendetAm: '2026-11-22' });
      const nachher = neustart ? await neustart() : repo;
      expect((await nachher.get(buch.id))?.beendetAm).toBe('2026-11-22');
      expect((await nachher.get(buch.id))?.sitzungen?.[1].seite).toBe(42);
      const { beendetAm: _weg, ...ohne } = buch;
      await nachher.save(ohne);
      expect((await nachher.get(buch.id))?.beendetAm).toBeUndefined();
    });

    it('speichert Bewertungen und Rezension (REQ-045, REQ-049), auch nach einem Neustart; Zurücksetzen entfernt sie', async () => {
      const lang = `${'Absatz eins. '.repeat(400)}\n\nAbsatz zwei.`;
      const buch = { ...neuesBuch({ titel: 'Bewertet', status: 'gelesen' }), bewertungen: { sterne: 4 as const, spice: 2 as const }, rezension: lang };
      const andere = neuesBuch({ titel: 'Ohne', status: 'gelesen' });
      await repo.save(buch);
      await repo.save(andere);
      expect(await repo.get(buch.id)).toEqual(buch);
      const nachher = neustart ? await neustart() : repo;
      expect(await nachher.get(buch.id)).toEqual(buch);
      expect(await nachher.get(andere.id)).toEqual(andere);
      const kopie = (await nachher.get(buch.id))!;
      kopie.bewertungen!.sterne = 1;
      expect((await nachher.get(buch.id))?.bewertungen?.sterne).toBe(4);
      await nachher.save({ id: buch.id, titel: 'Bewertet', status: 'gelesen' });
      expect(await nachher.get(buch.id)).toEqual({ id: buch.id, titel: 'Bewertet', status: 'gelesen' });
    });

    it('speichert Genres, Tropes, Inhaltswarnungen und Ausgabe (REQ-052–059), auch nach einem Neustart; Überschreiben entfernt sie', async () => {
      const buch = {
        ...neuesBuch({ titel: 'Ausgabe', status: 'gelesen' }),
        genres: ['Fantasy', 'Romance'],
        tropes: ['Found Family'],
        inhaltswarnungen: ['Gewalt', 'Tod'],
        format: 'print' as const,
        unterformat: 'hardcover' as const,
        sonderausgabe: 'erstausgabe' as const,
        exemplar: 'geliehen' as const,
        preisCent: 0,
        verlag: 'Carlsen',
        isbn: '080442957X',
      };
      const ebook = { ...neuesBuch({ titel: 'E', status: 'gelesen' }), format: 'ebook' as const, exemplar: 'meins' as const, preisCent: 1299 };
      await repo.save(buch);
      await repo.save(ebook);
      expect(await repo.get(buch.id)).toEqual(buch);
      const nachher = neustart ? await neustart() : repo;
      expect(await nachher.get(buch.id)).toEqual(buch);
      expect(await nachher.get(ebook.id)).toEqual(ebook);
      const kopie = (await nachher.get(buch.id))!;
      kopie.genres!.push('X');
      expect((await nachher.get(buch.id))?.genres).toEqual(['Fantasy', 'Romance']);
      await nachher.save({ id: buch.id, titel: 'Ausgabe', status: 'gelesen' });
      expect(await nachher.get(buch.id)).toEqual({ id: buch.id, titel: 'Ausgabe', status: 'gelesen' });
    });

    it('speichert die Maße einzeln optional (REQ-072), auch nach einem Neustart; Überschreiben entfernt sie', async () => {
      const voll = { ...neuesBuch({ titel: 'Maße', status: 'gelesen' }), breiteMm: 135, hoeheMm: 210, dickeMm: 32 };
      const teil = { ...neuesBuch({ titel: 'Teil', status: 'gelesen' }), hoeheMm: 210 };
      await repo.save(voll);
      await repo.save(teil);
      expect(await repo.get(voll.id)).toEqual(voll);
      const nachher = neustart ? await neustart() : repo;
      expect(await nachher.get(voll.id)).toEqual(voll);
      expect(await nachher.get(teil.id)).toEqual(teil);
      await nachher.save({ id: voll.id, titel: 'Maße', status: 'gelesen' });
      expect(await nachher.get(voll.id)).toEqual({ id: voll.id, titel: 'Maße', status: 'gelesen' });
    });

    it('speichert die Buchfarbe (REQ-163), auch nach einem Neustart; „Standard“ entfernt sie', async () => {
      const b = { ...neuesBuch({ titel: 'Farbe', status: 'ungelesen' }), buchfarbe: '#1A6B3C' };
      await repo.save(b);
      const nachher = neustart ? await neustart() : repo;
      expect(await nachher.get(b.id)).toEqual(b);
      await nachher.save({ id: b.id, titel: 'Farbe', status: 'ungelesen' });
      expect((await nachher.get(b.id))?.buchfarbe).toBeUndefined();
    });

    it('speichert die Kriterienauswahl je Buch (REQ-164), auch nach einem Neustart; Bewertungen bleiben unberührt', async () => {
      const reihenfolge = ['sterne', 'dialoge', 'tempo', 'weltenbau', 'spice', 'spannung', 'action', 'hauptfiguren', 'nebenfiguren', 'plotTwist', 'traenen', 'romantik', 'humor', 'grusel'] as const;
      const a = {
        ...neuesBuch({ titel: 'A', status: 'gelesen' }),
        bewertungen: { spice: 4 as const },
        kriterienAuswahl: { reihenfolge: [...reihenfolge], ausgeblendet: ['spice' as const] },
      };
      const b = neuesBuch({ titel: 'B', status: 'gelesen' });
      await repo.save(a);
      await repo.save(b);
      const nachher = neustart ? await neustart() : repo;
      expect(await nachher.get(a.id)).toEqual(a);
      expect((await nachher.get(b.id))?.kriterienAuswahl).toBeUndefined();
      const kopie = (await nachher.get(a.id))!;
      kopie.kriterienAuswahl!.ausgeblendet.push('tempo');
      expect((await nachher.get(a.id))?.kriterienAuswahl?.ausgeblendet).toEqual(['spice']);
      await nachher.save({ ...a, kriterienAuswahl: { reihenfolge: [...reihenfolge], ausgeblendet: [] } });
      expect(await nachher.get(a.id)).toEqual({ ...a, kriterienAuswahl: { reihenfolge: [...reihenfolge], ausgeblendet: [] } });
      const { kriterienAuswahl: _k, ...ohne } = a;
      void _k;
      await nachher.save(ohne);
      expect(await nachher.get(a.id)).toEqual(ohne);
    });

    it('liefert die Bücher in der Reihenfolge des Anlegens, auch nach dem Überschreiben', async () => {
      const a = neuesBuch({ titel: 'A', status: 'ungelesen' });
      const b = neuesBuch({ titel: 'B', status: 'ungelesen' });
      const c = neuesBuch({ titel: 'C', status: 'ungelesen' });
      for (const x of [a, b, c]) await repo.save(x);
      await repo.save({ ...a, titel: 'A2' });
      expect((await repo.list()).map((x) => x.titel)).toEqual(['A2', 'B', 'C']);
    });

    it('speichert das Eintragungsdatum (REQ-041), auch nach einem Neustart; Überschreiben behält es', async () => {
      const buch = neuesBuch({ titel: 'Datiert', status: 'ungelesen', eingetragenAm: '2026-11-12T09:30:00.000Z' });
      await repo.save(buch);
      expect(await repo.get(buch.id)).toEqual(buch);
      await repo.save({ ...buch, status: 'gelesen' });
      const nachher = neustart ? await neustart() : repo;
      expect((await nachher.get(buch.id))?.eingetragenAm).toBe('2026-11-12T09:30:00.000Z');
    });

    it('liest Bücher ohne Eintragungsdatum (ältere Datensätze) ohne Ersatzwert', async () => {
      const buch = neuesBuch({ titel: 'Alt', status: 'ungelesen' });
      await repo.save(buch);
      expect((await repo.get(buch.id))?.eingetragenAm).toBeUndefined();
    });

    it('speichert „Nichts, wovor zu warnen ist“ (REQ-174), aber nie zusammen mit Inhaltswarnungen', async () => {
      const buch: Buch = { ...neuesBuch({ titel: 'Harmlos', status: 'ungelesen' }), keineWarnungen: true };
      await repo.save(buch);
      expect(await (neustart ? await neustart() : repo).get(buch.id)).toEqual(buch);
      await repo.save({ ...buch, inhaltswarnungen: ['War'] });
      const { keineWarnungen: _weg, ...rest } = buch;
      void _weg;
      expect(await repo.get(buch.id)).toEqual({ ...rest, inhaltswarnungen: ['War'] });
      await repo.save(rest);
      expect(await repo.get(buch.id)).toEqual(rest);
    });

    it('speichert den Zeitpunkt auf der Wunschliste, nur mit diesem Lesestatus (REQ-179)', async () => {
      const buch: Buch = { ...neuesBuch({ titel: 'Wunsch', status: 'wunschliste' }), wunschlisteSeit: '2026-12-20T10:00:00.000Z' };
      await repo.save(buch);
      expect(await repo.get(buch.id)).toEqual(buch);
      await repo.save({ ...buch, titel: 'Neu' });
      expect((await repo.list())[0].wunschlisteSeit).toBe('2026-12-20T10:00:00.000Z');
      await repo.save({ ...buch, status: 'gelesen' });
      expect(await repo.get(buch.id)).not.toHaveProperty('wunschlisteSeit');
    });

    it('speichert „Worum geht es?“ und „Klappentext“ (REQ-176) vollständig, einzeln entfernbar', async () => {
      const buch: Buch = { ...neuesBuch({ titel: 'Texte', status: 'ungelesen' }), worumGehtEs: 'Absatz „eins“\n\nAbsatz zwei\nZeile', klappentext: 'x'.repeat(10_000) };
      await repo.save(buch);
      expect(await (neustart ? await neustart() : repo).get(buch.id)).toEqual(buch);
      const { klappentext: _weg, ...rest } = buch;
      void _weg;
      await repo.save(rest);
      expect(await repo.get(buch.id)).toEqual(rest);
    });

    it('entfernt beim Überschreiben weggefallene optionale Angaben', async () => {
      const buch = neuesBuch({ titel: 'X', status: 'ungelesen', nachname: 'Y', seitenanzahl: 10 });
      await repo.save(buch);
      await repo.save({ id: buch.id, titel: 'X', status: 'gelesen' });
      expect(await repo.get(buch.id)).toEqual({ id: buch.id, titel: 'X', status: 'gelesen' });
    });

    it('nach einem Neustart: Bücher mit allen Angaben, Änderungen und Löschungen bleiben erhalten (falls dauerhaft)', async () => {
      if (!neustart) return;
      const a = neuesBuch({ titel: 'A', status: 'ungelesen', nachname: 'Autorin', erscheinungsjahr: 2024, seitenanzahl: 496 });
      const b = neuesBuch({ titel: 'B', status: 'ungelesen', erscheinungsdatum: '01.02.2003' });
      const c = neuesBuch({ titel: 'C', status: 'ungelesen' });
      for (const x of [a, b, c]) await repo.save(x);
      await repo.save({ ...b, status: 'gelesen' });
      await repo.remove(c.id);
      const neu = await neustart();
      expect(await neu.list()).toEqual([a, { ...b, status: 'gelesen' }]);
      expect(await neu.get(c.id)).toBeUndefined();
    });
  });
}
