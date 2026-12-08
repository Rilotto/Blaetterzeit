/**
 * Akzeptanztests REQ-124 – Startseite: Regalbrett auf der Jahresziel-Kachel mit den im Jahr beendeten Büchern.
 * Abgeleitet aus dem REQ-Text (Sprint 14, Paket C).
 * Schnittstellen laut Entwickler: Regal [data-regal][data-variante], [data-regal-scroller], [data-regal-ausblendung],
 * je Buch [data-regal-buch=id][data-titel], [data-regal-brett], [data-holz=…], [data-regal-winkel][data-eisen],
 * [data-regal-hinweis]. Maße in px stehen im Inline-Stil (width/height) jedes Buches.
 * Startseite mit In-Memory-Repositories und fester Uhr (30.11.2026).
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { STANDARD_MASSE_MM } from '@/buchdetails/masse';
import type { Buch } from '@/domain/buch';
import StartAnsicht from '@/start/StartAnsicht';
import {
  InMemoryAnsichtRepository,
  InMemoryEinstellungRepository,
  InMemoryListenRepository,
  InMemoryProfilRepository,
  InMemoryZitatRepository,
} from '@/storage';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import { InMemoryImageStore } from '@/storage/InMemoryImageStore';
import { holzFarben } from '@/theme/farben';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const W = { timeout: 3000 };
const norm = (t: string | null | undefined) => (t ?? '').replace(/[\s  ]+/g, ' ').trim();
const q = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const qa = (s: string, r: ParentNode = document) => [...r.querySelectorAll<HTMLElement>(s)];
async function warte(ms = 30) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}
async function tippe(el: Element | null | undefined) {
  expect(el).toBeTruthy();
  await act(async () => {
    fireEvent.click(el!);
    await new Promise((r) => setTimeout(r, 30));
  });
}
const buch = (titel: string, f: Partial<Buch> = {}): Buch => ({ id: crypto.randomUUID(), titel, nachname: 'Autorin', status: 'gelesen', ...f });
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

async function start(o: { buecher?: Buch[]; ziel?: number; variante?: string; cover?: Record<string, string> } = {}) {
  const repo = new InMemoryBookRepository();
  for (const b of o.buecher ?? []) await repo.save(b);
  const profil = new InMemoryProfilRepository();
  if (o.ziel !== undefined) await profil.jahreszielSpeichern(2026, o.ziel);
  const einstellungen = new InMemoryEinstellungRepository();
  if (o.variante) await einstellungen.speichern('regalBuecherziel', o.variante);
  const bilder = new InMemoryImageStore();
  for (const [id, url] of Object.entries(o.cover ?? {})) await bilder.put(id, 'cover', url);
  render(
    <StartAnsicht
      repository={repo}
      bildspeicher={bilder}
      listenRepository={new InMemoryListenRepository()}
      zitatRepository={new InMemoryZitatRepository()}
      profilRepository={profil}
      einstellungRepository={einstellungen}
      ansichtRepository={new InMemoryAnsichtRepository()}
      jetzt={() => new Date(2026, 10, 30, 14, 5)}
    />,
  );
  await vi.waitFor(() => expect(q('[data-jahresziel-text]')).not.toBeNull(), W);
  await warte(60);
  return { repo, profil, einstellungen };
}
const kachel = () => q('[data-start-jahresziel]')!;
const regal = () => q('[data-start-jahresziel] [data-regal]');
const regalTitel = () => qa('[data-start-jahresziel] [data-regal-buch]').map((b) => b.getAttribute('data-titel'));
const px = (v: string) => Number.parseFloat(v);
const groesse = (b: Buch) => {
  const el = q(`[data-regal-buch="${b.id}"]`)!;
  return { b: px(el.style.width), h: px(el.style.height) };
};

describe('REQ-124 Regalbrett auf der Jahresziel-Kachel', () => {
  describe('AK-1 Regal mit beendeten Büchern', () => {
    it('[REQ-124/AK-1] Ziel 20: unter Titel und Linie ein Brett mit genau A (Cover) und B (Platzhalter)', async () => {
      const A = buch('Buch A', { beendetAm: '2026-03-01' });
      const B = buch('Buch B', { beendetAm: '2026-07-01' });
      const C = buch('Buch C', { beendetAm: '2025-12-30' });
      const D = buch('Buch D', { status: 'am_lesen' });
      await start({ ziel: 20, buecher: [A, B, C, D], cover: { [A.id]: PNG } });
      const r = regal();
      expect(r, 'Regal').not.toBeNull();
      expect(kachel().contains(r)).toBe(true);
      const titel = q('[data-jahresziel-text]')!;
      const linie = q('[data-jahresziel-linie]')!;
      expect(titel.compareDocumentPosition(r!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(linie.compareDocumentPosition(r!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(q('[data-regal-brett]', r!)).not.toBeNull();
      expect([...regalTitel()].sort()).toEqual(['Buch A', 'Buch B']);
      expect(q<HTMLImageElement>(`[data-regal-buch="${A.id}"] img`)!.getAttribute('src')).toBe(PNG);
      expect(q(`[data-regal-buch="${B.id}"] [data-cover-platzhalter]`)).not.toBeNull();
      expect(q(`[data-regal-buch="${B.id}"] img`)).toBeNull();
    });
  });

  describe('AK-2 Reihenfolge', () => {
    it('[REQ-124/AK-2] von links nach rechts: Beta, Zeta, Alpha', async () => {
      await start({
        ziel: 20,
        buecher: [buch('Zeta', { beendetAm: '2026-06-05' }), buch('Beta', { beendetAm: '2026-06-05' }), buch('Alpha', { beendetAm: '2026-03-01' })],
      });
      expect(regalTitel()).toEqual(['Beta', 'Zeta', 'Alpha']);
    });

    it('[REQ-124/AK-2] zuletzt beendet ganz links, unabhängig von Titel und Eingabereihenfolge', async () => {
      await start({
        ziel: 20,
        buecher: [buch('Aaa', { beendetAm: '2026-01-02' }), buch('Zzz', { beendetAm: '2026-11-29' }), buch('Mmm', { beendetAm: '2026-10-10' }), buch('Kkk', { beendetAm: '2026-10-09' })],
      });
      expect(regalTitel()).toEqual(['Zzz', 'Mmm', 'Kkk', 'Aaa']);
    });
  });

  describe('AK-3 Proportionen und unten bündig', () => {
    const hc = buch('Hardcover', { beendetAm: '2026-05-01', format: 'print', unterformat: 'hardcover' });
    const eigen = buch('Eigene Maße', { beendetAm: '2026-05-02', format: 'print', unterformat: 'paperback', breiteMm: 100, hoeheMm: 150 });
    const eb = buch('E-Book', { beendetAm: '2026-05-03', format: 'ebook' });
    const hb = buch('Hörbuch', { beendetAm: '2026-05-04', format: 'hoerbuch' });
    const tb = STANDARD_MASSE_MM.taschenbuch;

    it('[REQ-124/AK-3] Breiten/Höhen wie 148×210 / 100×150 / Taschenbuch / Taschenbuch in einem gemeinsamen Maßstab', async () => {
      await start({ ziel: 20, buecher: [hc, eigen, eb, hb] });
      const soll: [Buch, number, number][] = [
        [hc, 148, 210],
        [eigen, 100, 150],
        [eb, tb.breite, tb.hoehe],
        [hb, tb.breite, tb.hoehe],
      ];
      const masse = soll.map(([b]) => groesse(b));
      for (const m of masse) expect(m.b > 0 && m.h > 0).toBe(true);
      const f = masse[0].h / 210;
      soll.forEach(([b, sb, sh], i) => {
        expect(masse[i].b, `${b.titel} Breite`).toBeCloseTo(sb * f, 1);
        expect(masse[i].h, `${b.titel} Höhe`).toBeCloseTo(sh * f, 1);
      });
      // Taschenbuch-Standardmaße nach REQ-077
      expect([tb.breite, tb.hoehe]).toEqual([120, 190]);
    });

    it('[REQ-124/AK-3] Standardmaße der übrigen Formate (Paperback, Kleinformat, Taschenbuch) im selben Maßstab', async () => {
      const pb = buch('PB', { beendetAm: '2026-04-01', format: 'print', unterformat: 'paperback' });
      const kf = buch('KF', { beendetAm: '2026-04-02', format: 'print', unterformat: 'kleinformat' });
      const t = buch('TB', { beendetAm: '2026-04-03', format: 'print', unterformat: 'taschenbuch' });
      await start({ ziel: 20, buecher: [hc, pb, kf, t] });
      const f = groesse(hc).h / 210;
      for (const [b, typ] of [
        [pb, 'paperback'],
        [kf, 'kleinformat'],
        [t, 'taschenbuch'],
      ] as const) {
        expect(groesse(b).b).toBeCloseTo(STANDARD_MASSE_MM[typ].breite * f, 1);
        expect(groesse(b).h).toBeCloseTo(STANDARD_MASSE_MM[typ].hoehe * f, 1);
      }
    });

    it('[REQ-124/AK-3] Auslegung: E-Book mit hinterlegten Maßen steht trotzdem im Taschenbuchformat', async () => {
      const ebMasse = buch('E-Book Maße', { beendetAm: '2026-05-05', format: 'ebook', breiteMm: 200, hoeheMm: 300 });
      await start({ ziel: 20, buecher: [hc, ebMasse] });
      const f = groesse(hc).h / 210;
      expect(groesse(ebMasse).b).toBeCloseTo(tb.breite * f, 1);
      expect(groesse(ebMasse).h).toBeCloseTo(tb.hoehe * f, 1);
    });

    it('[REQ-124/AK-3] unten bündig: alle Bücher in einer Reihe mit Ausrichtung am unteren Rand, ohne eigenen Versatz', async () => {
      await start({ ziel: 20, buecher: [hc, eigen, eb, hb] });
      const els = [hc, eigen, eb, hb].map((b) => q(`[data-regal-buch="${b.id}"]`)!);
      const reihe = els[0].parentElement!;
      for (const e of els) {
        expect(e.parentElement).toBe(reihe);
        expect(e.style.marginBottom || '0').toMatch(/^0(px)?$/);
        expect(e.style.alignSelf || '').not.toMatch(/start|center|baseline/);
      }
      expect(reihe.style.alignItems).toBe('flex-end');
      // Brett direkt unter der Bücherreihe
      const brett = q('[data-start-jahresziel] [data-regal-brett]')!;
      expect(reihe.compareDocumentPosition(brett) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });
  });

  describe('AK-4 Ohne Ziel: Regal nur mit beendetem Buch', () => {
    it('[REQ-124/AK-4] kein Ziel, ein Buch 2026 beendet: „Jahresziel festlegen“ und darunter das Regal mit dem Buch', async () => {
      await start({ buecher: [buch('Eins', { beendetAm: '2026-09-09' })] });
      expect(norm(q('[data-jahresziel-text]')!.textContent)).toBe('Jahresziel festlegen');
      expect(regal()).not.toBeNull();
      expect(q('[data-jahresziel-text]')!.compareDocumentPosition(regal()!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(regalTitel()).toEqual(['Eins']);
      expect(q('[data-regal-hinweis]')).toBeNull();
    });

    it('[REQ-124/AK-4] kein Ziel und kein im Jahr beendetes Buch (nur Vorjahr / am lesen): kein Regal', async () => {
      await start({ buecher: [buch('Alt', { beendetAm: '2025-09-09' }), buch('Offen', { status: 'am_lesen' })] });
      expect(norm(q('[data-jahresziel-text]')!.textContent)).toBe('Jahresziel festlegen');
      expect(regal()).toBeNull();
      expect(q('[data-start-jahresziel] [data-regal-brett]')).toBeNull();
    });
  });

  describe('AK-5 Leeres Jahr mit Ziel', () => {
    it('[REQ-124/AK-5] Ziel 20, kein Buch 2026 beendet: leeres Brett mit „Dein erstes Buch 2026 wartet“', async () => {
      await start({ ziel: 20, buecher: [buch('Alt', { beendetAm: '2025-12-31' })] });
      const r = regal();
      expect(r).not.toBeNull();
      expect(q('[data-regal-brett]', r!)).not.toBeNull();
      expect(qa('[data-regal-buch]', r!)).toHaveLength(0);
      expect(norm(q('[data-regal-hinweis]', r!)?.textContent)).toBe('Dein erstes Buch 2026 wartet');
    });
  });

  describe('AK-6 Nur das Regal scrollt waagerecht', () => {
    function layoutVortaeuschen(gesamt: number, sichtbar: number) {
      vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(function (this: HTMLElement) {
        return this.hasAttribute('data-regal-scroller') ? gesamt : 0;
      });
      vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
        return this.hasAttribute('data-regal-scroller') ? sichtbar : 0;
      });
    }
    const viele = () => Array.from({ length: 25 }, (_, i) => buch(`Buch ${String(i + 1).padStart(2, '0')}`, { beendetAm: `2026-${String((i % 11) + 1).padStart(2, '0')}-15` }));

    it('[REQ-124/AK-6] 25 Bücher: nur die Bücher liegen im waagerechten Scrollbereich, Brett und Wandwinkel nicht; Startseite scrollt nicht', async () => {
      await start({ ziel: 20, buecher: viele() });
      expect(qa('[data-start-jahresziel] [data-regal-buch]')).toHaveLength(25);
      const s = q('[data-start-jahresziel] [data-regal-scroller]')!;
      expect(['auto', 'scroll']).toContain(s.style.overflowX);
      // Bücher im Scrollbereich; Brett und Winkel bleiben an ihrer Stelle (außerhalb des Scrollbereichs, Nacharbeit 0.16.1)
      for (const b of qa('[data-start-jahresziel] [data-regal-buch]')) expect(s.contains(b)).toBe(true);
      const brett = q('[data-start-jahresziel] [data-regal-brett]')!;
      expect(brett).not.toBeNull();
      expect(s.contains(brett)).toBe(false);
      const winkel = qa('[data-start-jahresziel] [data-regal-winkel]');
      expect(winkel).toHaveLength(2);
      for (const w of winkel) expect(s.contains(w)).toBe(false);
      // übrige Startseite: kein waagerechtes Scrollen
      for (let n = s.parentElement; n; n = n.parentElement) expect(['auto', 'scroll'], n.tagName).not.toContain(n.style.overflowX);
    });

    it('[REQ-124/AK-6] rechts folgen weitere Bücher: Ausblendung sichtbar; am rechten Ende: keine Ausblendung', async () => {
      layoutVortaeuschen(2000, 300);
      await start({ ziel: 20, buecher: viele() });
      const s = q('[data-start-jahresziel] [data-regal-scroller]')!;
      await act(async () => {
        window.dispatchEvent(new Event('resize'));
      });
      await vi.waitFor(() => expect(q('[data-start-jahresziel] [data-regal-ausblendung]')).not.toBeNull(), W);
      Object.defineProperty(s, 'scrollLeft', { configurable: true, value: 1700 });
      await act(async () => {
        fireEvent.scroll(s);
      });
      await vi.waitFor(() => expect(q('[data-start-jahresziel] [data-regal-ausblendung]')).toBeNull(), W);
      Object.defineProperty(s, 'scrollLeft', { configurable: true, value: 800 });
      await act(async () => {
        fireEvent.scroll(s);
      });
      await vi.waitFor(() => expect(q('[data-start-jahresziel] [data-regal-ausblendung]')).not.toBeNull(), W);
    });

    it('[REQ-124/AK-6] alles passt in die Breite: keine Ausblendung', async () => {
      layoutVortaeuschen(300, 300);
      await start({ ziel: 20, buecher: viele().slice(0, 2) });
      await act(async () => {
        window.dispatchEvent(new Event('resize'));
      });
      await warte();
      expect(q('[data-start-jahresziel] [data-regal-ausblendung]')).toBeNull();
    });
  });

  describe('AK-12 Brettbreite und beide Wandwinkel sichtbar', () => {
    const viele = () => Array.from({ length: 25 }, (_, i) => buch(`Buch ${String(i + 1).padStart(2, '0')}`, { beendetAm: `2026-${String((i % 11) + 1).padStart(2, '0')}-15` }));
    /** Breite 360 px: Kachel/Regal/Unterbau 328 px, Scrollbereich 328 px sichtbar, 2000 px Inhalt. */
    function layout360() {
      vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(function (this: HTMLElement) {
        return this.hasAttribute('data-regal-scroller') ? 2000 : 0;
      });
      vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
        return this.hasAttribute('data-regal-scroller') ? 328 : 0;
      });
    }
    /** Abschnitt Brett/Winkel: Lage im Baum und Stilangaben, die die Breite festlegen. */
    function unterbauPruefen() {
      const k = kachel();
      const r = regal()!;
      const s = q('[data-regal-scroller]', r)!;
      const brett = q<SVGElement>('[data-regal-brett]', r)!;
      expect(brett, 'Brett').not.toBeNull();
      expect(k.contains(brett)).toBe(true);
      expect(s.contains(brett), 'Brett nicht im Scrollbereich').toBe(false);
      // Breite des Bretts: 100 % seines Behälters; der Behälter ist höchstens regalbreit und schneidet ab
      expect(brett.getAttribute('width')).toBe('100%');
      const unterbau = brett.closest<HTMLElement>('[data-regal-unterbau]');
      expect(unterbau, 'Brett liegt im Unterbau').not.toBeNull();
      expect(r.contains(unterbau)).toBe(true);
      expect(s.contains(unterbau!)).toBe(false);
      expect(unterbau!.contains(s)).toBe(false);
      expect(['100%', '']).toContain(unterbau!.style.width);
      expect(unterbau!.style.maxWidth).toBe('100%');
      expect(unterbau!.style.width).not.toMatch(/max-content|px$/);
      // keine Elternstufe zwischen Unterbau und Regal ist breiter gesetzt oder scrollbar
      for (let n = unterbau!.parentElement; n && n !== r.parentElement; n = n.parentElement) {
        expect(['auto', 'scroll']).not.toContain(n.style.overflowX);
        expect(n.style.width).not.toBe('max-content');
      }
      const winkel = qa('[data-regal-winkel]', r);
      expect(winkel).toHaveLength(2);
      for (const w of winkel) {
        expect(unterbau!.contains(w)).toBe(true);
        expect(s.contains(w)).toBe(false);
        expect(w.style.display).not.toBe('none');
        expect(w.style.visibility).not.toBe('hidden');
      }
      // ein Winkel am linken, einer am rechten Rand, jeweils mit Abstand ≥ 0 innerhalb des Unterbaus
      const links = winkel.find((w) => w.style.left !== '');
      const rechts = winkel.find((w) => w.style.right !== '');
      expect(links, 'linker Winkel').toBeDefined();
      expect(rechts, 'rechter Winkel').toBeDefined();
      expect(links).not.toBe(rechts);
      for (const v of [links!.style.left, rechts!.style.right]) expect(v.startsWith('-')).toBe(false);
      return { brett, unterbau: unterbau!, links: links!, rechts: rechts!, s };
    }

    it.each([
      ['Schlicht', undefined, 'schlicht'],
      ['Filigran', 'filigran', 'filigran'],
    ])('[REQ-124/AK-12] 25 Bücher, 360 px, „%s“: Brett höchstens kachelbreit, beide Winkel in der Kachel – vor und nach dem Scrollen bis ganz rechts', async (_n, variante, erwartet) => {
      layout360();
      await start({ ziel: 20, buecher: viele(), variante });
      expect(regal()!.getAttribute('data-variante')).toBe(erwartet);
      const vor = unterbauPruefen();
      const stile = { l: vor.links.style.left, r: vor.rechts.style.right, w: vor.unterbau.style.width };
      Object.defineProperty(vor.s, 'scrollLeft', { configurable: true, value: 2000 - 328 });
      await act(async () => {
        fireEvent.scroll(vor.s);
      });
      await warte();
      const nach = unterbauPruefen();
      // dieselben Elemente an derselben Stelle: Brett und Winkel bewegen sich beim Scrollen nicht
      expect(nach.brett).toBe(vor.brett);
      expect(nach.links).toBe(vor.links);
      expect(nach.rechts).toBe(vor.rechts);
      expect({ l: nach.links.style.left, r: nach.rechts.style.right, w: nach.unterbau.style.width }).toEqual(stile);
    });

    it('[REQ-124/AK-12] Grenzfall wenige Bücher (passen in die Breite): Brett und beide Winkel ebenso außerhalb des Scrollbereichs', async () => {
      await start({ ziel: 20, buecher: viele().slice(0, 2) });
      unterbauPruefen();
    });
  });

  describe('AK-11 Regal nicht breiter als der Bildschirm', () => {
    const viele = () => Array.from({ length: 25 }, (_, i) => buch(`Buch ${String(i + 1).padStart(2, '0')}`, { beendetAm: `2026-${String((i % 11) + 1).padStart(2, '0')}-15` }));

    it('[REQ-124/AK-11] 25 Bücher: Regal höchstens kachelbreit (Breite der Bücher verbreitert nichts), Kachel und Startseite höchstens bildschirmbreit; Bücher scrollen im Regal', async () => {
      await start({ ziel: 20, buecher: viele() });
      const regal = q('[data-start-jahresziel] [data-regal]')!;
      // Regal: höchstens so breit wie die Kachel; seine Inhaltsbreite fließt nicht in die Breite der Kachel ein.
      expect(regal.style.maxWidth).toBe('100%');
      expect(regal.style.contain).toContain('inline-size');
      const s = q('[data-start-jahresziel] [data-regal-scroller]')!;
      expect(s.style.maxWidth).toBe('100%');
      expect(['auto', 'scroll']).toContain(s.style.overflowX);
      for (const b of qa('[data-start-jahresziel] [data-regal-buch]')) expect(s.contains(b)).toBe(true);
      // Kachel höchstens so breit wie die Startseite, Startseite höchstens so breit wie der Bildschirm und ohne waagerechtes Scrollen.
      const kachel = q('[data-start-jahresziel]')!;
      expect(kachel.style.maxWidth).toBe('100%');
      expect(kachel.style.boxSizing).toBe('border-box');
      const seite = q('[data-startseite]')!;
      expect(seite.style.maxWidth).toBe('100%');
      expect(seite.style.boxSizing).toBe('border-box');
      expect(['hidden', 'clip']).toContain(seite.style.overflowX);
    });

    it('[REQ-124/AK-11] rechts leicht ausgeblendet, solange weitere Bücher folgen', async () => {
      vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(function (this: HTMLElement) {
        return this.hasAttribute('data-regal-scroller') ? 1400 : 0;
      });
      vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
        return this.hasAttribute('data-regal-scroller') ? 300 : 0;
      });
      await start({ ziel: 20, buecher: viele() });
      await act(async () => {
        window.dispatchEvent(new Event('resize'));
      });
      await vi.waitFor(() => expect(q('[data-start-jahresziel] [data-regal-ausblendung]')).not.toBeNull(), W);
    });
  });

  describe('AK-7 Antippen öffnet die 3D-Ansicht', () => {
    const alpha = () => buch('Alpha', { beendetAm: '2026-04-04', format: 'print', unterformat: 'taschenbuch', seitenanzahl: 200 });

    it('[REQ-124/AK-7] „Alpha“ antippen: direkt die 3D-Ansicht von „Alpha“ (kein Blatt, keine Übersicht); X führt zur Startseite', async () => {
      const a = alpha();
      await start({ ziel: 20, buecher: [a] });
      await tippe(q(`[data-regal-buch="${a.id}"]`));
      const d = await screen.findByRole('dialog', { name: '3D-Ansicht' }, W);
      expect(norm(q('[data-ansicht3d-titel]', d)?.textContent)).toBe('Alpha');
      expect(screen.getAllByRole('dialog')).toHaveLength(1);
      expect(q('[data-gelesen-uebersicht]')).toBeNull();
      expect(q('[data-blatt-feld="jahresziel"]')).toBeNull();
      await tippe(within(d).getByRole('button', { name: 'Schließen' }));
      await warte(40);
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(q('[data-startseite]')).not.toBeNull();
      expect(q('[data-gelesen-uebersicht]')).toBeNull();
    });

    it('[REQ-124/AK-7] „Bearbeiten“ öffnet die Buchdetails von „Alpha“ mit Reiter „Details“; deren Zurück führt zur Startseite', async () => {
      const a = alpha();
      await start({ ziel: 20, buecher: [a, buch('Beta', { beendetAm: '2026-05-05' })] });
      await tippe(q(`[data-regal-buch="${a.id}"]`));
      const d = await screen.findByRole('dialog', { name: '3D-Ansicht' }, W);
      await tippe(q('[data-ansicht3d-bearbeiten]', d));
      const det = await screen.findByRole('region', { name: 'Buchdetails' }, W);
      await vi.waitFor(() => expect(q('[data-reiter="details"]', det)?.getAttribute('data-aktiv')).toBe('true'), W);
      expect(norm(det.textContent)).toContain('Alpha');
      expect(screen.queryByRole('dialog', { name: '3D-Ansicht' })).toBeNull();
      await tippe(within(det).getAllByRole('button', { name: 'Zurück' })[0]);
      await warte(40);
      expect(q('[data-startseite]')).not.toBeNull();
      expect(q('[data-gelesen-uebersicht]')).toBeNull();
    });

    it('[REQ-124/AK-7] Antippen des Bretts bzw. der freien Regalfläche öffnet nichts (auch nicht die Übersicht)', async () => {
      await start({ ziel: 20, buecher: [alpha()] });
      await tippe(q('[data-start-jahresziel] [data-regal-brett]'));
      await tippe(q('[data-start-jahresziel] [data-regal]'));
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(q('[data-gelesen-uebersicht]')).toBeNull();
      expect(q('[data-startseite]')).not.toBeNull();
    });

    it('[REQ-124/AK-7] Hinweis auf dem leeren Brett antippen öffnet nichts', async () => {
      await start({ ziel: 20 });
      await tippe(q('[data-regal-hinweis]'));
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(q('[data-gelesen-uebersicht]')).toBeNull();
    });
  });

  describe('AK-8 Hörbuch im Regal', () => {
    it('[REQ-124/AK-8] Hörbuch antippen öffnet dessen Buchdetails, keine 3D-Ansicht', async () => {
      const h = buch('Hörspiel', { beendetAm: '2026-04-04', format: 'hoerbuch' });
      await start({ ziel: 20, buecher: [h, buch('Anderes', { beendetAm: '2026-05-05' })] });
      await tippe(q(`[data-regal-buch="${h.id}"]`));
      const det = await screen.findByRole('region', { name: 'Buchdetails' }, W);
      await vi.waitFor(() => expect(norm(det.textContent)).toContain('Hörspiel'), W);
      expect(screen.queryByRole('dialog', { name: '3D-Ansicht' })).toBeNull();
      expect(q('[data-ansicht3d]')).toBeNull();
    });
  });

  describe('AK-9 Holzfarben unabhängig vom Farbdesign', () => {
    it('[REQ-124/AK-9] Oberkante, Brett, Maserung, Eisen aus den Farbrollen „Holz Oberkante“, „Holz Brett“, „Holz Maserung“, „Eisen“ als feste Werte', async () => {
      await start({ ziel: 20, buecher: [buch('A', { beendetAm: '2026-01-05' })] });
      expect(holzFarben.oberkante.name).toBe('Holz Oberkante');
      expect(holzFarben.brett.name).toBe('Holz Brett');
      expect(holzFarben.maserung.name).toBe('Holz Maserung');
      expect(holzFarben.eisen.name).toBe('Eisen');
      const r = regal()!;
      const fuellung = (sel: string) => {
        const e = q(sel, r)!;
        expect(e, sel).not.toBeNull();
        return (e.getAttribute('fill') && e.getAttribute('fill') !== 'none' ? e.getAttribute('fill') : e.getAttribute('stroke'))!;
      };
      expect(fuellung('[data-holz="oberkante"]').toLowerCase()).toBe(holzFarben.oberkante.wert.toLowerCase());
      expect(fuellung('[data-holz="brett"]').toLowerCase()).toBe(holzFarben.brett.wert.toLowerCase());
      expect(fuellung('[data-holz="maserung"]').toLowerCase()).toBe(holzFarben.maserung.wert.toLowerCase());
      const eisen = qa('[data-eisen] [fill], [data-eisen] [stroke]', r)
        .map((e) => [e.getAttribute('fill'), e.getAttribute('stroke')])
        .flat()
        .filter((v): v is string => !!v && v !== 'none');
      expect(eisen.length).toBeGreaterThan(0);
      for (const v of eisen) expect(v.toLowerCase()).toBe(holzFarben.eisen.wert.toLowerCase());
      // keine CSS-Variable eines Farbdesigns → in hellen und dunklen Designs gleich
      for (const e of qa('[data-holz], [data-eisen] *', r)) {
        expect(e.getAttribute('fill') ?? '').not.toMatch(/var\(/);
        expect(e.getAttribute('stroke') ?? '').not.toMatch(/var\(/);
      }
    });
  });

  describe('AK-10 Variante folgt der Wahl', () => {
    it('[REQ-124/AK-10] „Filigran“ gewählt: Brett in „Filigran“; ohne Wahl „Schlicht“', async () => {
      await start({ ziel: 20, buecher: [buch('A', { beendetAm: '2026-01-05' })], variante: 'filigran' });
      await vi.waitFor(() => expect(regal()!.getAttribute('data-variante')).toBe('filigran'), W);
      expect(qa('[data-start-jahresziel] [data-regal-winkel]').every((w) => w.getAttribute('data-regal-winkel') === 'filigran')).toBe(true);
      cleanup();
      await start({ ziel: 20, buecher: [buch('A', { beendetAm: '2026-01-05' })] });
      expect(regal()!.getAttribute('data-variante')).toBe('schlicht');
      expect(qa('[data-start-jahresziel] [data-regal-winkel]').every((w) => w.getAttribute('data-regal-winkel') === 'schlicht')).toBe(true);
    });

    it('[REQ-124/AK-10] unbekannter gespeicherter Wert: „Schlicht“', async () => {
      await start({ ziel: 20, variante: 'barock' });
      expect(regal()!.getAttribute('data-variante')).toBe('schlicht');
    });
  });
});
