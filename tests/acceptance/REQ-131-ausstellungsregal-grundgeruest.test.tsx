/**
 * Akzeptanztests REQ-131 – Reiter „Bibliothek“: Ausstellungsregal, Maßstab, Bretter, Header-Brett, Wand, vier Lagen.
 * Abgeleitet aus dem REQ-Text. Schnittstellen laut Entwickler (data-Attribute), Speicher über die Repositories
 * (fake-indexeddb). „Neustart“ = Module neu laden und Ansicht neu aufbauen. Layout in jsdom: getBoundingClientRect
 * der Bretter gemockt (oben 100 px, links 16 px, je Fach Brettabstand × 5,9 dp + Brett).
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import type { Liste } from '@/domain/listen';
import type { Lage, Regal } from '@/domain/regal';
import type { BookRepository, EinstellungRepository, ImageStore, ListenRepository, RegalRepository } from '@/storage';
import { APP_VERSION } from '@/plattform/version';

// ----------------------------------------------------------------------------- gemeinsamer Kopf Regal (REQ-131–139)
vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));
const S = 5.9;
const LINKS = 16;
const OBEN = 100;
const UNTEN = 800;
const W = { timeout: 4000 };
const original = Element.prototype.getBoundingClientRect;
const originalScroll = Element.prototype.scrollIntoView;
const regalEl = () => document.querySelector<HTMLElement>('[data-regal]');
const abstandCm = () => Number(regalEl()?.dataset.brettabstandCm ?? 30);
const fachHoehe = () => abstandCm() * S + 9;
beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('IDBKeyRange', IDBKeyRange);
  vi.stubGlobal('innerWidth', 412);
  Element.prototype.scrollIntoView = vi.fn();
  Element.prototype.getBoundingClientRect = function (this: Element) {
    const el = this as HTMLElement;
    const nr = Number(el.dataset?.brettNr);
    const breite = window.innerWidth - 2 * LINKS;
    if (nr) {
      const h = fachHoehe();
      const top = OBEN + (nr - 1) * h - (regalEl()?.scrollTop ?? 0);
      return { top, bottom: top + h, left: LINKS, right: LINKS + breite, width: breite, height: h, x: LINKS, y: top, toJSON() {} } as DOMRect;
    }
    if (el.dataset?.regal !== undefined) return { top: OBEN, bottom: UNTEN, left: 0, right: window.innerWidth, width: window.innerWidth, height: UNTEN - OBEN, x: 0, y: OBEN, toJSON() {} } as DOMRect;
    return original.call(this);
  };
});
/** Laufende Version gilt als gesehen: sonst läge das Update-Fenster (REQ-165, dort geprüft) über der App. */
beforeEach(() => localStorage.setItem('blaetterzeit.einstellung.zuletztGeseheneVersion', APP_VERSION));
afterEach(() => {
  cleanup();
  Element.prototype.getBoundingClientRect = original;
  Element.prototype.scrollIntoView = originalScroll;
  vi.unstubAllGlobals();
});
type Komp = ComponentType<Record<string, unknown>>;
type Welt = { repo: BookRepository; listen: ListenRepository; regale: RegalRepository; einst: EinstellungRepository; Regal: Komp };
const bilder = { get: async () => undefined, put: async () => {}, remove: async () => {} } as unknown as ImageStore;
async function welt(): Promise<Welt> {
  vi.resetModules();
  const st = (await import('@/storage')) as typeof import('@/storage');
  const Regal = (await import('@/bibliothek/BibliothekRegal')).default as unknown as Komp;
  return { repo: st.createBookRepository(), listen: st.createListenRepository(), regale: st.createRegalRepository(), einst: st.createEinstellungRepository(), Regal };
}
const q = (s: string, r: ParentNode = document) => r.querySelector<HTMLElement>(s);
const alle = (s: string, r: ParentNode = document) => [...r.querySelectorAll<HTMLElement>(s)];
const norm = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim();
const schlaf = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function warte(ms = 30) {
  await act(async () => {
    await schlaf(ms);
  });
}
async function tippe(el: Element | null) {
  expect(el).not.toBeNull();
  await act(async () => {
    fireEvent.click(el!);
    await schlaf(20);
  });
}
/** Buch mit Maßen in cm (Breite × Höhe × Dicke). */
const buch = (titel: string, cm: [number, number, number] = [15, 22, 3], f: Partial<Buch> = {}): Buch => ({
  id: crypto.randomUUID(),
  titel,
  status: 'ungelesen',
  breiteMm: Math.round(cm[0] * 10),
  hoeheMm: Math.round(cm[1] * 10),
  dickeMm: Math.round(cm[2] * 10),
  ...f,
});
type Platz = [Buch, number, number, Lage?];
/** Bibliothek mit Regal: `plaetze` = [Buch, Brett-Nr (1 = oberstes), x in cm, Lage]; `nurListe` = nicht ausgestellt. */
async function bibliothek(w: Welt, name: string, o: { bretter?: number; abstand?: number; plaetze?: Platz[]; nurListe?: Buch[]; zuletzt?: boolean } = {}) {
  const liste: Liste = { id: crypto.randomUUID(), art: 'bibliothek', name };
  await w.listen.listeSpeichern(liste);
  const bretter = Array.from({ length: o.bretter ?? 2 }, () => ({ id: crypto.randomUUID(), name: '', gesperrt: false }));
  const regal: Regal = {
    listeId: liste.id,
    einstellungen: { brettabstandCm: o.abstand ?? 30, wand: 'helles-holz', brett: 'walnuss' },
    bretter,
    objekte: (o.plaetze ?? []).map(([b, nr, x, lage]) => ({ id: crypto.randomUUID(), art: 'buch' as const, buchId: b.id, brettId: bretter[nr - 1].id, xCm: x, lage: lage ?? 'ruecken', liegtAuf: null, fixiert: false })),
  };
  for (const b of [...(o.plaetze ?? []).map((p) => p[0]), ...(o.nurListe ?? [])]) {
    if (!(await w.repo.get(b.id))) await w.repo.save(b);
    await w.listen.zuordnen({ listeId: liste.id, buchId: b.id });
  }
  await w.regale.regalSpeichern(regal);
  if (o.zuletzt) await w.einst.speichern('bibliothekZuletzt', liste.id);
  return { liste, regal };
}
async function speichern(w: Welt, ...bs: Buch[]) {
  for (const b of bs) await w.repo.save(b);
}
/** Reiter „Bibliothek“ allein anzeigen (Repositories der App) und warten, bis das Regal steht. */
async function zeige(w: Welt, props: Record<string, unknown> = {}) {
  const R = w.Regal;
  render(<R bildspeicher={bilder} {...props} />);
  await bereit();
}
async function bereit() {
  await vi.waitFor(() => expect(norm(q('[data-regal-name]')?.textContent)).not.toBe(''), W);
  await vi.waitFor(() => expect(alle('[data-brett]').length).toBeGreaterThan(0), W);
  await warte(40);
}
async function neustart(props: Record<string, unknown> = {}) {
  cleanup();
  const w = await welt();
  await zeige(w, props);
  return w;
}
const buchEl = (b: Buch) => q(`[data-regal-buch="${b.id}"]`);
const brettVon = (b: Buch) => Number(buchEl(b)?.closest('[data-brett]')?.getAttribute('data-brett-nr') ?? NaN);
const xVon = (b: Buch) => Number(buchEl(b)?.dataset.xCm);
const px = (v: string | undefined) => parseFloat(v ?? 'NaN');
const hinweis = () => norm(q('[data-hinweis]')?.textContent);
void [screen, within, speichern, neustart, brettVon, xVon, hinweis, tippe, px];
// ----------------------------------------------------------------------------- Ende Kopf

describe('REQ-131 Ausstellungsregal – Grundgerüst', () => {
  describe('AK-1 Menüpunkt „Bibliothek“ zeigt das Regal', () => {
    it('[REQ-131/AK-1] Menüpunkt „Bibliothek“ zeigt das Regal von „Zuhause“ mit Header-Brett, weder Listenübersicht noch „under construction :)“', async () => {
      const w = await welt();
      await bibliothek(w, 'Zuhause', { zuletzt: true });
      const App = (await import('@/App')).default;
      render(<App bildspeicher={bilder} />);
      const nav = await screen.findByRole('navigation', { name: 'Hauptnavigation' }, W);
      await tippe(within(nav).getByRole('button', { name: 'Bibliothek' }));
      await bereit();
      const main = screen.getByRole('main');
      expect(q('[data-bibliothek-regal]', main)).not.toBeNull();
      expect(norm(q('[data-regal-name]', main)?.textContent)).toBe('Zuhause');
      expect(q('[data-header-brett]', main)).not.toBeNull();
      expect(main.textContent).not.toMatch(/under construction/);
      expect(within(main).queryAllByRole('heading', { name: 'Bibliotheken' })).toHaveLength(0);
      expect(within(main).queryAllByRole('checkbox')).toHaveLength(0);
    });
  });

  // Seit 0.17.2: erste Bibliothek ist die Sammelbibliothek „Alle Bücher“ (REQ-162), „Meine Bibliothek“ entfällt.
  describe('AK-2 Erste Bibliothek ist die Sammelbibliothek', () => {
    it('[REQ-131/AK-2] Neuinstallation ohne Bücher: genau eine Bibliothek „Alle Bücher“ mit Header-Brett und zwei leeren Brettern', async () => {
      const w = await welt();
      await zeige(w);
      const bibs = (await w.listen.listen()).filter((l) => l.art === 'bibliothek');
      expect(bibs.map((l) => l.name)).toEqual(['Alle Bücher']);
      expect(norm(q('[data-regal-name]')?.textContent)).toBe('Alle Bücher');
      expect(q('[data-header-brett]')).not.toBeNull();
      expect(alle('[data-brett]')).toHaveLength(2);
      expect(alle('[data-regal-buch]')).toHaveLength(0);
    });

    it('[REQ-131/AK-2] „Alle Bücher“ erscheint in der Listenübersicht „Bibliotheken“ der Buchdetails; kein zweites Anlegen beim erneuten Öffnen', async () => {
      const w = await welt();
      await zeige(w);
      // erneut öffnen (Neustart): es bleibt bei genau einer Bibliothek
      const w2 = await neustart();
      expect((await w2.listen.listen()).filter((l) => l.art === 'bibliothek').map((l) => l.name)).toEqual(['Alle Bücher']);
      cleanup();
      const BIB = (await import('@/views/BibliothekAnsicht')).default as unknown as Komp;
      render(<BIB bildspeicher={bilder} />);
      await vi.waitFor(() => expect(screen.getAllByText(/Alle Bücher/).length).toBeGreaterThan(0), W);
    });
  });

  describe('AK-3 Zuletzt gewählte Bibliothek', () => {
    it('[REQ-131/AK-3] „Zuhause“ und „Büro“, zuletzt „Büro“ gewählt (über das Menü): nach Neustart wird „Büro“ angezeigt', async () => {
      const w = await welt();
      await bibliothek(w, 'Zuhause', { zuletzt: true });
      const { liste: buero } = await bibliothek(w, 'Büro');
      await zeige(w);
      expect(norm(q('[data-regal-name]')?.textContent)).toBe('Zuhause');
      await tippe(q('[data-regal-titel]'));
      await tippe(q(`[data-bibliothek-eintrag="${buero.id}"]`));
      await vi.waitFor(() => expect(norm(q('[data-regal-name]')?.textContent)).toBe('Büro'), W);
      await neustart();
      expect(norm(q('[data-regal-name]')?.textContent)).toBe('Büro');
    });
  });

  describe('AK-4 Maßstab', () => {
    it('[REQ-131/AK-4] 14,2 × 22,7 × 2,6 cm: Cover vorn 83,8 × 133,9 dp, Rücken vorn 15,3 × 133,9 dp (± 1 dp)', async () => {
      const w = await welt();
      const a = buch('Cover', [14.2, 22.7, 2.6]);
      const b = buch('Ruecken', [14.2, 22.7, 2.6]);
      await bibliothek(w, 'Zuhause', { plaetze: [[a, 1, 0, 'cover'], [b, 1, 30, 'ruecken']], zuletzt: true });
      await zeige(w);
      expect(px(buchEl(a)!.style.width)).toBeCloseTo(83.8, 0);
      expect(Math.abs(px(buchEl(a)!.style.width) - 83.8)).toBeLessThanOrEqual(1);
      expect(Math.abs(px(buchEl(a)!.style.height) - 133.9)).toBeLessThanOrEqual(1);
      expect(Math.abs(px(buchEl(b)!.style.width) - 15.3)).toBeLessThanOrEqual(1);
      expect(Math.abs(px(buchEl(b)!.style.height) - 133.9)).toBeLessThanOrEqual(1);
    });

    it('[REQ-131/AK-4] Maßstab ist zentral 5,9 dp/cm', async () => {
      const k = await import('@/bibliothek/konstanten');
      expect(k.MASSSTAB_DP_JE_CM).toBe(5.9);
    });
  });

  describe('AK-5 Brettbreite und Brettabstand', () => {
    it.each([
      [412, 380, 64.4],
      [360, 328, 55.6],
    ])('[REQ-131/AK-5] Bildschirmbreite %i dp: Bretter %i dp (%f cm) breit, 177 dp Brettabstand, genau zwei Bretter', async (bildschirm, dpBreite, cm) => {
      vi.stubGlobal('innerWidth', bildschirm);
      const w = await welt();
      await zeige(w);
      const bretter = alle('[data-brett]');
      expect(bretter).toHaveLength(2);
      for (const b of bretter) expect(Math.abs(px(b.style.width) - dpBreite)).toBeLessThanOrEqual(1);
      expect(Math.abs(Number(regalEl()!.dataset.brettbreiteCm) - cm)).toBeLessThanOrEqual(1 / S);
      expect(abstandCm()).toBe(30);
      // Fach = Brettelement abzüglich Brettdicke (= Abstand der Buchunterkante vom Brettelement, hier 9 dp)
      for (const b of bretter) expect(Math.abs(px(b.style.height) - 9 - 177)).toBeLessThanOrEqual(1);
    });
  });

  describe('AK-6 Header-Brett und Wand stehen beim Scrollen still', () => {
    it('[REQ-131/AK-6] sechs Bretter: Bretter und Bücher liegen im Scrollbereich, Header-Brett und Wand „Helles Holz“ außerhalb', async () => {
      const w = await welt();
      const a = buch('Alpha');
      await bibliothek(w, 'Zuhause', { bretter: 6, plaetze: [[a, 6, 10]], zuletzt: true });
      await zeige(w);
      const sc = regalEl()!;
      expect(alle('[data-brett]', sc)).toHaveLength(6);
      expect(sc.contains(buchEl(a))).toBe(true);
      const header = q('[data-header-brett]')!;
      const wand = q('[data-wand="helles-holz"]')!;
      expect(sc.contains(header)).toBe(false);
      expect(sc.contains(wand)).toBe(false);
      expect(['auto', 'scroll']).toContain(sc.style.overflowY);
      // Header-Brett steht über dem Regal (Kopfbereich), die Wand füllt den ganzen Reiter
      expect(header.compareDocumentPosition(sc) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(wand.style.position).toBe('absolute');
      expect(wand.style.inset === '0' || wand.style.inset === '0px').toBe(true);
      expect(wand.style.backgroundImage).toMatch(/url\(/);
      await act(async () => {
        sc.scrollTop = 300;
        fireEvent.scroll(sc);
      });
      expect(sc.contains(header)).toBe(false);
    });

    it('[REQ-131/AK-6] mit aktivem Hintergrundbild (REQ-128): im Reiter „Bibliothek“ liegt die Wand flächig darüber', async () => {
      const w = await welt();
      await bibliothek(w, 'Zuhause', { zuletzt: true });
      await w.einst.speichern('hintergrundBilder', JSON.stringify(['bild-a']));
      await w.einst.speichern('hintergrundBild', 'bild-a');
      const bildspeicher = { get: async () => 'data:image/png;base64,AAAA', put: async () => {}, remove: async () => {} } as unknown as ImageStore;
      const App = (await import('@/App')).default;
      render(<App bildspeicher={bildspeicher} />);
      const nav = await screen.findByRole('navigation', { name: 'Hauptnavigation' }, W);
      await tippe(within(nav).getByRole('button', { name: 'Bibliothek' }));
      await bereit();
      const wurzel = q('[data-bibliothek-regal]')!;
      const wand = q('[data-wand]', wurzel)!;
      expect(wand).not.toBeNull();
      // Die Wand deckt den gesamten Reiter ab (absolute, inset 0) und der Reiter füllt den Inhaltsbereich.
      expect(wand.style.position).toBe('absolute');
      expect(wurzel.style.height).toBe('100%');
      // Das app-weite Bild darf nicht im Reiter selbst liegen.
      expect(q('[data-hintergrundbild]', wurzel)).toBeNull();
    });
  });

  describe('AK-7 Vier Lagen mit sichtbaren Maßen', () => {
    it('[REQ-131/AK-7] 15,0 × 22,0 × 3,0 cm: Rücken 3×22, Cover 15×22, Schnitt 3×22, liegend 22×3 cm, jeweils unten bündig', async () => {
      const w = await welt();
      const r = buch('R');
      const c = buch('C');
      const s = buch('S');
      const l = buch('L');
      await bibliothek(w, 'Zuhause', { plaetze: [[r, 1, 0, 'ruecken'], [c, 1, 5, 'cover'], [s, 1, 25, 'schnitt'], [l, 1, 30, 'liegend']], zuletzt: true });
      await zeige(w);
      const erwartet: [Buch, number, number, Lage][] = [
        [r, 3, 22, 'ruecken'],
        [c, 15, 22, 'cover'],
        [s, 3, 22, 'schnitt'],
        [l, 22, 3, 'liegend'],
      ];
      for (const [b, bw, bh, lage] of erwartet) {
        const el = buchEl(b)!;
        expect(el.dataset.lage).toBe(lage);
        expect(px(el.style.width)).toBeCloseTo(bw * S, 0);
        expect(px(el.style.height)).toBeCloseTo(bh * S, 0);
        const brett = el.closest<HTMLElement>('[data-brett]')!;
        // unten bündig: Unterkante = Oberseite des Bretts (Brettelement − Fach)
        expect(px(el.style.bottom)).toBeCloseTo(px(brett.style.height) - 30 * S, 1);
      }
    });

    it('[REQ-131/AK-7] Logik: sichtbareMasse liefert die Tabelle aus REQ-131', async () => {
      const { sichtbareMasse } = await import('@/bibliothek/logik');
      const m = { breite: 15, hoehe: 22, dicke: 3 };
      expect(sichtbareMasse(m, 'ruecken')).toEqual({ w: 3, h: 22 });
      expect(sichtbareMasse(m, 'cover')).toEqual({ w: 15, h: 22 });
      expect(sichtbareMasse(m, 'schnitt')).toEqual({ w: 3, h: 22 });
      expect(sichtbareMasse(m, 'liegend')).toEqual({ w: 22, h: 3 });
    });
  });

  describe('AK-8 Darstellung mit und ohne Foto', () => {
    it.each(['ruecken', 'cover', 'schnitt'] as const)('[REQ-131/AK-8] Lage „%s“: Buch A mit Fotos zeigt das passende Foto, Buch B ohne Fotos die Fläche wie im 3D-Modell', async (lage) => {
      const w = await welt();
      const a = buch('Mit Foto');
      const b = buch('Ohne Foto');
      const fotos: Record<string, string> = { ruecken: 'data:image/png;base64,UlU=', cover: 'data:image/png;base64,Q08=', schnitt: 'data:image/png;base64,U0M=' };
      const speicher = { get: async (id: string, bereich: string) => (id === a.id ? fotos[bereich] : undefined), put: async () => {}, remove: async () => {} } as unknown as ImageStore;
      {
        await bibliothek(w, 'Zuhause', { plaetze: [[a, 1, 0, lage], [b, 1, 20, lage]], zuletzt: true });
        await zeige(w, { bildspeicher: speicher });
        await vi.waitFor(() => expect(q(`[data-flaeche="${lage}"][data-mit-foto]`, buchEl(a)!)).not.toBeNull(), W);
        const fa = q(`[data-flaeche="${lage}"]`, buchEl(a)!)!;
        const src = fa.getAttribute('src') ?? fa.querySelector('img')?.getAttribute('src') ?? fa.style.backgroundImage;
        expect(src).toContain(fotos[lage]);
        const fb = q(`[data-flaeche="${lage}"]`, buchEl(b)!)!;
        expect(fb).not.toBeNull();
        expect(fb.hasAttribute('data-mit-foto')).toBe(false);
      }
    });
  });

  describe('AK-9 Maße fehlen', () => {
    it('[REQ-131/AK-9] Hardcover ohne Maße: Standardmaße Hardcover; Hörbuch ohne Maße: Standardmaße Taschenbuch (REQ-077), 5,9 dp/cm', async () => {
      const w = await welt();
      const { vollstaendigeMasse } = await import('@/buchdetails/masse');
      const hc: Buch = { id: crypto.randomUUID(), titel: 'HC', status: 'ungelesen', format: 'print', unterformat: 'hardcover' } as Buch;
      const hb: Buch = { id: crypto.randomUUID(), titel: 'HB', status: 'ungelesen', format: 'hoerbuch' } as Buch;
      await bibliothek(w, 'Zuhause', { plaetze: [[hc, 1, 0, 'cover'], [hb, 1, 30, 'cover']], zuletzt: true });
      await zeige(w);
      const mhc = vollstaendigeMasse({ format: 'print', unterformat: 'hardcover' } as Buch);
      const mtb = vollstaendigeMasse({ format: 'print', unterformat: 'taschenbuch' } as Buch);
      expect(px(buchEl(hc)!.style.width)).toBeCloseTo((mhc.breite / 10) * S, 0);
      expect(px(buchEl(hc)!.style.height)).toBeCloseTo((mhc.hoehe / 10) * S, 0);
      expect(px(buchEl(hb)!.style.width)).toBeCloseTo((mtb.breite / 10) * S, 0);
      expect(px(buchEl(hb)!.style.height)).toBeCloseTo((mtb.hoehe / 10) * S, 0);
      expect(mhc.hoehe).not.toBe(mtb.hoehe);
    });
  });
});
