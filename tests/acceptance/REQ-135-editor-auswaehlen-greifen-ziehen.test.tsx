/**
 * Akzeptanztests REQ-135 – Editor: Auswählen, Greifen, Ziehen, Zielrahmen, Ausweichen, Auto-Scroll.
 * Abgeleitet aus dem REQ-Text. Kopf wie REQ-131 (data-Attribute des Entwicklers, Repositories der App über
 * fake-indexeddb, „Neustart“ = Module neu laden; Bretter-Layout per getBoundingClientRect gemockt).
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

// ----------------------------------------------------------------------------- Editor und Ziehen
/** Zielpunkt-Versatz laut REQ-135 (Abschnitt „Zielpunkt, Zielplatz und Zielrahmen“, AK-3): 64 dp oberhalb des Fingers. */
const VERSATZ = 64;
/** Oberkante des Fachs von Brett `nr` (1 = oberstes) im Fenster. */
const fachOben = (nr: number) => OBEN + (nr - 1) * fachHoehe() - (regalEl()?.scrollTop ?? 0);
/** Zielpunkt mittig im Fach von Brett `nr` → Finger liegt VERSATZ darunter (Lesehinweis der AKs). */
const fingerY = (nr: number) => fachOben(nr) + (abstandCm() * S) / 2 + VERSATZ;
const fingerX = (mitteCm: number) => LINKS + mitteCm * S;
let letzter = { clientX: 0, clientY: 0 };
async function editor() {
  await tippe(q('[data-kopf-zauberstab]'));
  expect(q('[data-bibliothek-regal]')!.dataset.editor).toBe('an');
}
async function greife(b: Buch) {
  if (!buchEl(b)!.hasAttribute('data-ausgewaehlt')) await tippe(buchEl(b));
  const el = buchEl(b)!;
  letzter = { clientX: 200, clientY: 300 };
  await act(async () => {
    fireEvent.pointerDown(el, letzter);
    await schlaf(470);
  });
  expect(q(`[data-gegriffen="${b.id}"]`), 'gegriffen').not.toBeNull();
}
async function zieheXY(x: number, y: number) {
  letzter = { clientX: x, clientY: y };
  await act(async () => {
    fireEvent.pointerMove(window, letzter);
  });
}
const ziehe = (nr: number, mitteCm: number) => zieheXY(fingerX(mitteCm), fingerY(nr));
async function loslassen() {
  await act(async () => {
    fireEvent.pointerUp(window, letzter);
    await schlaf(30);
  });
}
const rahmen = () => q('[data-zielrahmen]');
const rahmenX = () => Number(rahmen()?.dataset.zielX);
const rahmenBrett = () => Number(rahmen()?.closest('[data-brett]')?.getAttribute('data-brett-nr') ?? NaN);
const rahmenBreiteCm = () => px(rahmen()?.style.width) / S;
const rueckfrage = () => q('[data-rueckfrage-fenster="verwerfen"]');
void [ziehe, zieheXY, loslassen, rahmenX, rahmenBrett, rahmenBreiteCm, rueckfrage, editor, greife];

/** Rechteck des Zielrahmens im Fenster (aus dem gemockten Brett-Rechteck und den Stilangaben). */
function rahmenRechteck() {
  const r = rahmen()!;
  const b = r.closest<HTMLElement>('[data-brett]')!.getBoundingClientRect();
  const h = px(r.style.height);
  const w = px(r.style.width);
  const top = b.bottom - px(r.style.bottom) - h;
  const left = b.left + px(r.style.left);
  return { top, bottom: top + h, left, right: left + w };
}
function gegriffenRechteck() {
  const g = q('[data-gegriffen]')!;
  const top = px(g.style.top);
  const left = px(g.style.left);
  return { top, bottom: top + px(g.style.height), left, right: left + px(g.style.width) };
}
const posVon = (...bs: Buch[]) => bs.map((b) => [brettVon(b), Number(xVon(b).toFixed(2))]);

describe('REQ-135 Editor – Auswählen, Greifen, Ziehen', () => {
  describe('AK-1 Auswählen und Auswahl aufheben', () => {
    it('[REQ-135/AK-1] „Alpha“ antippen: hervorgehoben, Leiste offen; „Beta“ antippen: nur „Beta“; freie Stelle: keines', async () => {
      const w = await welt();
      const [alpha, beta] = [buch('Alpha'), buch('Beta')];
      await bibliothek(w, 'Zuhause', { plaetze: [[alpha, 1, 0], [beta, 1, 20]], zuletzt: true });
      await zeige(w);
      await editor();
      await tippe(buchEl(alpha));
      expect(buchEl(alpha)).toHaveAttribute('data-ausgewaehlt');
      expect(q('[data-bearbeitungsleiste]')).not.toBeNull();
      await tippe(buchEl(beta));
      expect(buchEl(beta)).toHaveAttribute('data-ausgewaehlt');
      expect(buchEl(alpha)).not.toHaveAttribute('data-ausgewaehlt');
      expect(alle('[data-ausgewaehlt]')).toHaveLength(1);
      await tippe(regalEl());
      expect(alle('[data-ausgewaehlt]')).toHaveLength(0);
      expect(q('[data-bearbeitungsleiste]')).toBeNull();
    });
  });

  describe('AK-2 Nur ein ausgewähltes Buch lässt sich greifen', () => {
    it('[REQ-135/AK-2] nicht ausgewählt: Gedrückthalten und Bewegen greift nicht, „Alpha“ bleibt', async () => {
      const w = await welt();
      const alpha = buch('Alpha');
      await bibliothek(w, 'Zuhause', { plaetze: [[alpha, 1, 10]], zuletzt: true });
      await zeige(w);
      await editor();
      await act(async () => {
        fireEvent.pointerDown(buchEl(alpha)!, { clientX: 90, clientY: 250 });
        await schlaf(480);
      });
      expect(q('[data-gegriffen]')).toBeNull();
      await zieheXY(300, 400);
      await loslassen();
      expect(q('[data-gegriffen]')).toBeNull();
      expect(posVon(alpha)).toEqual([[1, 10]]);
    });

    it('[REQ-135/AK-2] ausgewählt, erneut drücken und halten: „Alpha“ liegt unter dem Finger und folgt ihm', async () => {
      const w = await welt();
      const alpha = buch('Alpha');
      await bibliothek(w, 'Zuhause', { plaetze: [[alpha, 1, 10]], zuletzt: true });
      await zeige(w);
      await editor();
      await greife(alpha);
      for (const [x, y] of [
        [150, 260],
        [250, 420],
      ]) {
        await zieheXY(x, y);
        const g = gegriffenRechteck();
        // mittig unter dem Finger (REQ-135 „Greifen“)
        expect(Math.abs((g.left + g.right) / 2 - x)).toBeLessThanOrEqual(1);
        expect(Math.abs((g.top + g.bottom) / 2 - y)).toBeLessThanOrEqual(1);
      }
      expect(q('[data-gegriffen]')!.dataset.lage).toBe('ruecken');
    });

    it('[REQ-135/AK-2] Grenzfall: kurzes Antippen (unter der Haltedauer) greift nicht', async () => {
      const w = await welt();
      const alpha = buch('Alpha');
      await bibliothek(w, 'Zuhause', { plaetze: [[alpha, 1, 10]], zuletzt: true });
      await zeige(w);
      await editor();
      await tippe(buchEl(alpha));
      await act(async () => {
        fireEvent.pointerDown(buchEl(alpha)!, { clientX: 90, clientY: 250 });
        await schlaf(150);
        fireEvent.pointerUp(window, { clientX: 90, clientY: 250 });
        await schlaf(400);
      });
      expect(q('[data-gegriffen]')).toBeNull();
    });
  });

  describe('AK-3 Zielrahmen am Zielpunkt oberhalb des Fingers, freie Position', () => {
    /** Brett 1 und 2 leer, „Alpha“ (3,0 cm) auf Brett 3, gegriffen. */
    async function aufbau() {
      const w = await welt();
      const alpha = buch('Alpha', [15, 22, 3]);
      await bibliothek(w, 'Zuhause', { bretter: 3, plaetze: [[alpha, 3, 0]], zuletzt: true });
      await zeige(w);
      await editor();
      await greife(alpha);
      return alpha;
    }
    const mitteGegriffen = () => {
      const g = gegriffenRechteck();
      return { x: (g.left + g.right) / 2, y: (g.top + g.bottom) / 2 };
    };

    it('[REQ-135/AK-3] Finger bei 20,0 cm im Fach von Brett 2, Zielpunkt im Fach von Brett 1: „Alpha“ mittig unter dem Finger, Rahmen 18,5–21,5 cm auf Brett 1', async () => {
      await aufbau();
      const fx = fingerX(20);
      const fy = fachOben(2) + 20; // Zielpunkt 44 dp oberhalb von Fach 2 → Fach 1
      await zieheXY(fx, fy);
      const m = mitteGegriffen();
      expect(Math.abs(m.x - fx)).toBeLessThanOrEqual(1);
      expect(Math.abs(m.y - fy)).toBeLessThanOrEqual(1);
      expect(rahmen()).not.toBeNull();
      expect(rahmenBrett()).toBe(1);
      expect(rahmenX()).toBeCloseTo(18.5, 2);
      expect(rahmenBreiteCm()).toBeCloseTo(3, 2);
    });

    it('[REQ-135/AK-3] Finger gesenkt, Zielpunkt im Fach von Brett 2: Rahmen 18,5–21,5 cm auf Brett 2; nach dem Loslassen „Alpha“ dort unten bündig, links Lücke, ausgewählt', async () => {
      const alpha = await aufbau();
      await zieheXY(fingerX(20), fachOben(2) + 20);
      expect(rahmenBrett()).toBe(1);
      await zieheXY(fingerX(20), fachOben(2) + VERSATZ + 30);
      expect(rahmen()).not.toBeNull();
      expect(rahmenBrett()).toBe(2);
      expect(rahmenX()).toBeCloseTo(18.5, 2);
      expect(rahmenBreiteCm()).toBeCloseTo(3, 2);
      await loslassen();
      expect(posVon(alpha)).toEqual([[2, 18.5]]);
      const el = buchEl(alpha)!;
      expect(px(el.style.bottom)).toBeCloseTo(px(el.closest<HTMLElement>('[data-brett]')!.style.height) - 30 * S, 1);
      expect(buchEl(alpha)).toHaveAttribute('data-ausgewaehlt');
    });

    it('[REQ-135/AK-3] Grenzwert 64 dp: Finger knapp unter (+60) bzw. knapp über (+68) der Fachgrenze 1/2 plus Versatz → Brett 1 bzw. Brett 2', async () => {
      await aufbau();
      await zieheXY(fingerX(20), fachOben(2) + VERSATZ - 4);
      expect(rahmenBrett()).toBe(1);
      await zieheXY(fingerX(20), fachOben(2) + VERSATZ + 4);
      expect(rahmenBrett()).toBe(2);
    });

    // Hinweis: Der Anforderungssatz sagt zusätzlich „wird vom gegriffenen Buch nicht verdeckt“. Mit Buch mittig unter
    // dem Finger und 64 dp Versatz ist das bei üblichen Buchhöhen (22 cm ≈ 130 dp) geometrisch nicht erfüllbar
    // (Widerspruch im REQ, gemeldet im Testbericht Sprint 16). Geprüft wird hier, was AK-3 fordert: Rahmen nach oben
    // versetzt, er ragt oben über das gegriffene Buch hinaus und ist damit sichtbar.
    it('[REQ-135/AK-3] Zielpunkt im Fach über dem Finger: der Rahmen ragt oben über das gegriffene Buch hinaus', async () => {
      await aufbau();
      for (const fy of [fachOben(2) + 5, fachOben(2) + 20, fachOben(2) + VERSATZ - 10]) {
        await zieheXY(fingerX(20), fy);
        expect(rahmen()).not.toBeNull();
        const r = rahmenRechteck();
        const g = gegriffenRechteck();
        expect(r.top, `Rahmen ${JSON.stringify(r)}, Buch ${JSON.stringify(g)}`).toBeLessThan(g.top - 1);
      }
    });

    it('[REQ-135/AK-3] Konstante: Zielpunkt-Versatz zentral in @/bibliothek/konstanten mit Standardwert 64', async () => {
      const k = (await import('@/bibliothek/konstanten')) as Record<string, unknown>;
      const treffer = Object.entries(k).filter(([n, v]) => /ZIELPUNKT/i.test(n) && typeof v === 'number');
      expect(treffer.map(([n]) => n), 'Zielpunkt-Konstante').toHaveLength(1);
      expect(treffer[0][1]).toBe(64);
    });
  });

  describe('AK-4 Nachbarn weichen als Kette aus', () => {
    async function kette() {
      const w = await welt();
      const [a, b, c] = [buch('A'), buch('B'), buch('C')];
      const d = buch('D', [15, 22, 4]);
      await bibliothek(w, 'Zuhause', { plaetze: [[a, 1, 10], [b, 1, 13], [c, 1, 16], [d, 2, 30]], zuletzt: true });
      await zeige(w);
      await editor();
      await greife(d);
      await ziehe(1, 16);
      return { a, b, c, d };
    }
    it('[REQ-135/AK-4] D (4,0 cm) mit Mitte über 16,0: während des Ziehens A 8–11, B 11–14, Rahmen 14–18, C 18–21; nach dem Loslassen genau dort', async () => {
      const { a, b, c, d } = await kette();
      expect(posVon(a, b, c)).toEqual([
        [1, 8],
        [1, 11],
        [1, 18],
      ]);
      expect(rahmenBrett()).toBe(1);
      expect(rahmenX()).toBeCloseTo(14, 2);
      expect(rahmenBreiteCm()).toBeCloseTo(4, 2);
      await loslassen();
      expect(posVon(a, b, d, c)).toEqual([
        [1, 8],
        [1, 11],
        [1, 14],
        [1, 18],
      ]);
    });

    it('[REQ-135/AK-4] Logik: Kette bis zum Brettende, reicht der Platz nicht, kein Ausweichen', async () => {
      const { zielPlanen } = await import('@/bibliothek/logik');
      const masse = (id: string) => ({ breite: 15, hoehe: 22, dicke: id === 'D' ? 4 : 3 });
      const ctx = { brettbreiteCm: 20, masse };
      const regal = (xs: [string, number][]): Regal => ({
        listeId: 'l',
        einstellungen: { brettabstandCm: 30, wand: 'helles-holz', brett: 'walnuss' },
        bretter: [{ id: 'b1', name: '', gesperrt: false }],
        objekte: xs.map(([id, x]) => ({ id, art: 'buch', buchId: id, brettId: 'b1', xCm: x, lage: 'ruecken', liegtAuf: null, fixiert: false })),
      });
      // rechts: C 15–18 rückt auf 16–19, E 18–20? → E stößt ans Ende: 17 frei nötig
      const ok = zielPlanen(regal([['C', 12], ['E', 15]]), { objektId: 'D', buchId: 'D', lage: 'ruecken' }, { brettId: 'b1', mitteCm: 12 }, ctx);
      expect(ok.fehler).toBeUndefined();
      const pos = Object.fromEntries(ok.regal!.objekte.map((o) => [o.id, o.xCm]));
      expect(pos.D).toBeCloseTo(10, 5);
      expect(pos.C).toBeCloseTo(14, 5);
      expect(pos.E).toBeCloseTo(17, 5); // bündig am Brettende 17–20
      // ein Zentimeter mehr nach rechts: E müsste über das Brettende → nicht möglich
      const zuViel = zielPlanen(regal([['C', 12], ['E', 15]]), { objektId: 'D', buchId: 'D', lage: 'ruecken' }, { brettId: 'b1', mitteCm: 13.5 }, ctx);
      expect(zuViel.fehler).toBe('platz');
      // Grenzfall: Mitte des Nachbarn genau gleich der Zielmitte → rückt nach rechts
      const gleich = zielPlanen(regal([['C', 8.5]]), { objektId: 'D', buchId: 'D', lage: 'ruecken' }, { brettId: 'b1', mitteCm: 10 }, ctx);
      expect(gleich.regal!.objekte.find((o) => o.id === 'C')!.xCm).toBeCloseTo(12, 5);
    });
  });

  describe('AK-5 Nachbarn kehren zurück, wenn der Zielplatz wechselt', () => {
    it('[REQ-135/AK-5] von 16,0 weiter auf freie Stelle bei 40,0: A, B, C wieder bei 10–13, 13–16, 16–19', async () => {
      const w = await welt();
      const [a, b, c] = [buch('A'), buch('B'), buch('C')];
      const d = buch('D', [15, 22, 4]);
      await bibliothek(w, 'Zuhause', { plaetze: [[a, 1, 10], [b, 1, 13], [c, 1, 16], [d, 2, 30]], zuletzt: true });
      await zeige(w);
      await editor();
      await greife(d);
      await ziehe(1, 16);
      expect(posVon(a)).toEqual([[1, 8]]);
      await ziehe(1, 40);
      expect(posVon(a, b, c)).toEqual([
        [1, 10],
        [1, 13],
        [1, 16],
      ]);
      expect(rahmenX()).toBeCloseTo(38, 2);
      await loslassen();
      expect(posVon(a, b, c, d)).toEqual([
        [1, 10],
        [1, 13],
        [1, 16],
        [1, 38],
      ]);
    });
  });

  describe('AK-6 Kein Platz: kein Rahmen, Hinweis, Rückkehr', () => {
    it('[REQ-135/AK-6] Brett 1 hat nur 2,0 cm frei, D (4,0 cm) über der Mitte: kein Rahmen, nichts bewegt; Hinweis „Auf diesem Brett ist nicht genug Platz“, D zurück auf Brett 2', async () => {
      const w = await welt();
      const dicke = [10, 10, 10, 10, 10, 10, 2.4];
      const voll = dicke.map((d, i) => buch(`V${i}`, [15, 22, d]));
      let x = 0;
      const plaetze: Platz[] = voll.map((b, i) => {
        const p: Platz = [b, 1, x];
        x += dicke[i];
        return p;
      });
      const d = buch('D', [15, 22, 4]);
      await bibliothek(w, 'Zuhause', { plaetze: [...plaetze, [d, 2, 5]], zuletzt: true });
      await zeige(w);
      await editor();
      const vorher = posVon(...voll);
      await greife(d);
      await ziehe(1, 32.2);
      expect(rahmen()).toBeNull();
      expect(posVon(...voll)).toEqual(vorher);
      expect(q('[data-gegriffen]')).toHaveAttribute('data-ohne-ziel');
      await loslassen();
      expect(hinweis()).toBe('Auf diesem Brett ist nicht genug Platz');
      expect(posVon(d)).toEqual([[2, 5]]);
      expect(posVon(...voll)).toEqual(vorher);
    });
  });

  describe('AK-7 Brettwechsel und Auto-Scroll', () => {
    it('[REQ-135/AK-7] sechs Bretter, Finger am unteren Rand: Regal scrollt bis Brett 6; „Alpha“ dort abgelegt und nach „Fertig“ dauerhaft', async () => {
      const w = await welt();
      const alpha = buch('Alpha');
      await bibliothek(w, 'Zuhause', { bretter: 6, plaetze: [[alpha, 1, 10]], zuletzt: true });
      await zeige(w);
      await editor();
      const sc = regalEl()!;
      Object.defineProperty(sc, 'clientHeight', { configurable: true, get: () => UNTEN - OBEN });
      Object.defineProperty(sc, 'scrollHeight', { configurable: true, get: () => 6 * fachHoehe() + 120 });
      expect(sc.scrollTop).toBe(0);
      // Brett 6 ist anfangs nicht sichtbar
      expect(q('[data-brett-nr="6"]')!.getBoundingClientRect().top).toBeGreaterThan(UNTEN);
      await greife(alpha);
      await zieheXY(200, UNTEN - 10);
      await vi.waitFor(() => expect(q('[data-brett-nr="6"]')!.getBoundingClientRect().bottom).toBeLessThanOrEqual(UNTEN), { timeout: 4000 });
      expect(sc.scrollTop).toBeGreaterThan(0);
      await ziehe(6, 30);
      expect(rahmenBrett()).toBe(6);
      await loslassen();
      expect(brettVon(alpha)).toBe(6);
      await tippe(q('[data-editor-fertig]'));
      await warte(80);
      await neustart();
      expect(brettVon(alpha)).toBe(6);
      expect(xVon(alpha)).toBeCloseTo(28.5, 2);
    });

    it('[REQ-135/AK-7] Negativfall: Finger in der Mitte des Regalbereichs scrollt nicht', async () => {
      const w = await welt();
      const alpha = buch('Alpha');
      await bibliothek(w, 'Zuhause', { bretter: 6, plaetze: [[alpha, 1, 10]], zuletzt: true });
      await zeige(w);
      await editor();
      const sc = regalEl()!;
      Object.defineProperty(sc, 'clientHeight', { configurable: true, get: () => UNTEN - OBEN });
      Object.defineProperty(sc, 'scrollHeight', { configurable: true, get: () => 6 * fachHoehe() + 120 });
      await greife(alpha);
      await zieheXY(200, (OBEN + UNTEN) / 2);
      await warte(300);
      expect(sc.scrollTop).toBe(0);
      await loslassen();
    });
  });

  describe('AK-8 Loslassen ohne Zielplatz', () => {
    it('[REQ-135/AK-8] Finger im Fach von Brett 1, Zielpunkt über dem Header-Brett: kein Rahmen; losgelassen wieder am Ausgangsplatz, kein Hinweis', async () => {
      const w = await welt();
      const alpha = buch('Alpha');
      await bibliothek(w, 'Zuhause', { plaetze: [[alpha, 1, 10]], zuletzt: true });
      await zeige(w);
      await editor();
      await greife(alpha);
      const fy = OBEN + VERSATZ - 20; // Finger noch im Fach von Brett 1, Zielpunkt 20 dp oberhalb von Brett 1
      expect(fy).toBeGreaterThan(OBEN);
      await zieheXY(fingerX(30), fy);
      expect(rahmen()).toBeNull();
      await loslassen();
      expect(posVon(alpha)).toEqual([[1, 10]]);
      expect(q('[data-hinweis]')).toBeNull();
      expect(q('[data-gegriffen]')).toBeNull();
    });

    it('[REQ-135/AK-8] Gegenstück: Zielpunkt knapp unterhalb der Oberkante von Brett 1 ergibt einen Rahmen auf Brett 1', async () => {
      const w = await welt();
      const alpha = buch('Alpha');
      await bibliothek(w, 'Zuhause', { plaetze: [[alpha, 2, 10]], zuletzt: true });
      await zeige(w);
      await editor();
      await greife(alpha);
      await zieheXY(fingerX(30), OBEN + VERSATZ + 20);
      expect(rahmenBrett()).toBe(1);
    });

    it('[REQ-135/AK-8] Zielpunkt über dem „+“-Brett losgelassen: zurück, kein Hinweis, kein neues Brett', async () => {
      const w = await welt();
      const alpha = buch('Alpha');
      await bibliothek(w, 'Zuhause', { plaetze: [[alpha, 1, 10]], zuletzt: true });
      await zeige(w);
      await editor();
      await greife(alpha);
      await zieheXY(200, OBEN + 2 * fachHoehe() + 40 + VERSATZ); // Zielpunkt unter Brett 2 = „+“-Brett
      expect(rahmen()).toBeNull();
      await loslassen();
      expect(posVon(alpha)).toEqual([[1, 10]]);
      expect(q('[data-hinweis]')).toBeNull();
      expect(alle('[data-brett]')).toHaveLength(2);
    });
  });

  describe('AK-9 Lage bleibt beim Verschieben', () => {
    it('[REQ-135/AK-9] „Alpha“ mit Cover vorn von Brett 1 auf Brett 2: weiterhin Cover vorn (auch beim Ziehen)', async () => {
      const w = await welt();
      const alpha = buch('Alpha', [15, 22, 3]);
      await bibliothek(w, 'Zuhause', { plaetze: [[alpha, 1, 10, 'cover']], zuletzt: true });
      await zeige(w);
      await editor();
      await greife(alpha);
      expect(q('[data-gegriffen]')!.dataset.lage).toBe('cover');
      await ziehe(2, 30);
      expect(rahmenBreiteCm()).toBeCloseTo(15, 2);
      await loslassen();
      expect(brettVon(alpha)).toBe(2);
      expect(buchEl(alpha)!.dataset.lage).toBe('cover');
      expect(xVon(alpha)).toBeCloseTo(22.5, 2);
    });
  });
});
