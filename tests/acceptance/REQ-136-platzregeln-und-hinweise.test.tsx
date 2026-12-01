/**
 * Akzeptanztests REQ-136 – Platzregeln (Rand, Höhengrenze, Überschneidung), Hinweise, zentrale Werte.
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
/** Finger mittig im Fach von Brett `nr` (1 = oberstes) bzw. waagerecht bei `mitteCm` vom linken Brettende. */
/** Zielpunkt-Versatz (REQ-135): Zielpunkt 64 dp oberhalb des Fingers. Zielpunkt mittig im Fach von Brett `nr` → Finger VERSATZ darunter. */
const VERSATZ = 64;
const fingerY = (nr: number) => OBEN + (nr - 1) * fachHoehe() + (abstandCm() * S) / 2 + VERSATZ - (regalEl()?.scrollTop ?? 0);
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

/** Buch `b` (steht auf Brett 2) greifen, auf Brett 1 bei `mitte` ziehen; liefert, ob ein Rahmen zu sehen war. */
async function versuche(b: Buch, mitte: number, nr = 1) {
  await greife(b);
  await ziehe(nr, mitte);
  const mitRahmen = rahmen() !== null;
  const x = mitRahmen ? rahmenX() : NaN;
  await loslassen();
  return { mitRahmen, x };
}

describe('REQ-136 Platzregeln und Hinweise', () => {
  describe('AK-1 Über den Rand', () => {
    it('[REQ-136/AK-1] Mitte über 1,0 cm: kein Rahmen, „Das Buch passt hier nicht aufs Brett“, zurück; Mitte über 2,0 cm: abgelegt bei 0,0–4,0', async () => {
      const w = await welt();
      const alpha = buch('Alpha', [15, 22, 4]);
      await bibliothek(w, 'Zuhause', { plaetze: [[alpha, 2, 20]], zuletzt: true });
      await zeige(w);
      await editor();
      const r1 = await versuche(alpha, 1.0);
      expect(r1.mitRahmen).toBe(false);
      expect(hinweis()).toBe('Das Buch passt hier nicht aufs Brett');
      expect([brettVon(alpha), xVon(alpha)]).toEqual([2, 20]);
      const r2 = await versuche(alpha, 2.0);
      expect(r2.mitRahmen).toBe(true);
      expect(r2.x).toBeCloseTo(0, 2);
      expect(brettVon(alpha)).toBe(2 - 1);
      expect(xVon(alpha)).toBeCloseTo(0, 2);
    });

    it('[REQ-136/AK-1] Grenzfall rechter Rand (Brettbreite 64,4 cm): bündig am Ende möglich, 0,1 cm darüber nicht', async () => {
      const w = await welt();
      const alpha = buch('Alpha', [15, 22, 4]);
      await bibliothek(w, 'Zuhause', { plaetze: [[alpha, 2, 20]], zuletzt: true });
      await zeige(w);
      await editor();
      const breite = Number(regalEl()!.dataset.brettbreiteCm);
      const zuWeit = await versuche(alpha, breite - 2 + 0.1);
      expect(zuWeit.mitRahmen).toBe(false);
      expect(hinweis()).toBe('Das Buch passt hier nicht aufs Brett');
      const buendig = await versuche(alpha, breite - 2.005);
      expect(buendig.mitRahmen).toBe(true);
      expect(brettVon(alpha)).toBe(1);
    });
  });

  describe('AK-2 Höhengrenze bei 30 cm Brettabstand', () => {
    it('[REQ-136/AK-2] „Hoch“ 27,5 cm: „Regalabstand für dieses Buch zu gering“, zurück; „Genau“ 27,0 cm: abgelegt', async () => {
      const w = await welt();
      const hoch = buch('Hoch', [15, 27.5, 3]);
      const genau = buch('Genau', [15, 27.0, 3]);
      await bibliothek(w, 'Zuhause', { plaetze: [[hoch, 2, 0], [genau, 2, 10]], zuletzt: true });
      await zeige(w);
      await editor();
      const r1 = await versuche(hoch, 30);
      expect(r1.mitRahmen).toBe(false);
      expect(hinweis()).toBe('Regalabstand für dieses Buch zu gering');
      expect([brettVon(hoch), xVon(hoch)]).toEqual([2, 0]);
      await tippe(q('[data-auswahl-sichern]'));
      const r2 = await versuche(genau, 30);
      expect(r2.mitRahmen).toBe(true);
      expect(brettVon(genau)).toBe(1);
    });
  });

  describe('AK-3 Luftspalt mindestens 1,5 cm', () => {
    it('[REQ-136/AK-3] Brettabstand 12 cm: „Klein“ 10,5 cm abgelegt, „Kleinplus“ 10,6 cm: „Regalabstand für dieses Buch zu gering“', async () => {
      const w = await welt();
      const klein = buch('Klein', [8, 10.5, 2]);
      const plus = buch('Kleinplus', [8, 10.6, 2]);
      await bibliothek(w, 'Zuhause', { abstand: 12, plaetze: [[klein, 2, 0], [plus, 2, 10]], zuletzt: true });
      await zeige(w);
      await editor();
      expect(abstandCm()).toBe(12);
      const r1 = await versuche(klein, 30);
      expect(r1.mitRahmen).toBe(true);
      expect(brettVon(klein)).toBe(1);
      await tippe(q('[data-auswahl-sichern]'));
      const r2 = await versuche(plus, 40);
      expect(r2.mitRahmen).toBe(false);
      expect(hinweis()).toBe('Regalabstand für dieses Buch zu gering');
      expect(brettVon(plus)).toBe(2);
    });
  });

  describe('AK-4 Keine Überschneidung, Berühren erlaubt', () => {
    async function lueckenstand(dicke: number) {
      const w = await welt();
      const a = buch('A', [15, 22, 30]);
      const b = buch('B', [15, 22, 30]);
      const c = buch('C', [15, 22, dicke]);
      await bibliothek(w, 'Zuhause', { plaetze: [[a, 1, 0], [b, 1, 34.4], [c, 2, 0]], zuletzt: true });
      await zeige(w);
      await editor();
      return { a, b, c };
    }
    it('[REQ-136/AK-4] C (4,0 cm) mit Mitte über 32,2: steht bei 30,2–34,2, A und B unverändert', async () => {
      const { a, b, c } = await lueckenstand(4.0);
      const r = await versuche(c, 32.2);
      expect(r.mitRahmen).toBe(true);
      expect(brettVon(c)).toBe(1);
      expect(xVon(c)).toBeCloseTo(30.2, 2);
      expect([xVon(a), xVon(b)]).toEqual([0, 34.4]);
    });
    it('[REQ-136/AK-4] Grenzfall 4,4 cm passt genau in 30,0–34,4 (Berühren erlaubt)', async () => {
      const { a, b, c } = await lueckenstand(4.4);
      const r = await versuche(c, 32.2);
      expect(r.mitRahmen).toBe(true);
      expect(xVon(c)).toBeCloseTo(30.0, 2);
      expect([xVon(a), xVon(b)]).toEqual([0, 34.4]);
    });
    it('[REQ-136/AK-4] Negativfall 4,5 cm: kein Rahmen, beim Loslassen „Auf diesem Brett ist nicht genug Platz“', async () => {
      const { a, b, c } = await lueckenstand(4.5);
      const r = await versuche(c, 32.2);
      expect(r.mitRahmen).toBe(false);
      expect(hinweis()).toBe('Auf diesem Brett ist nicht genug Platz');
      expect(brettVon(c)).toBe(2);
      expect([xVon(a), xVon(b)]).toEqual([0, 34.4]);
    });
    it('[REQ-136/AK-4] Logik: pruefen – Berühren erlaubt, 0,1 cm Überschneidung nicht, nur auf demselben Brett', async () => {
      const { pruefen } = await import('@/bibliothek/logik');
      const ctx = { brettbreiteCm: 64.4, masse: () => ({ breite: 15, hoehe: 22, dicke: 3 }) };
      const r = (xs: [string, string, number][]): Regal => ({
        listeId: 'l',
        einstellungen: { brettabstandCm: 30, wand: 'helles-holz', brett: 'walnuss' },
        bretter: [{ id: 'b1', name: '', gesperrt: false }, { id: 'b2', name: '', gesperrt: false }],
        objekte: xs.map(([id, brett, x]) => ({ id, art: 'buch', buchId: id, brettId: brett, xCm: x, lage: 'ruecken', liegtAuf: null, fixiert: false })),
      });
      expect(pruefen(r([['a', 'b1', 0], ['b', 'b1', 3]]), ctx)).toBeNull();
      expect(pruefen(r([['a', 'b1', 0], ['b', 'b1', 2.9]]), ctx)).toBe('platz');
      expect(pruefen(r([['a', 'b1', 0], ['b', 'b2', 1]]), ctx)).toBeNull();
    });
  });

  describe('AK-5 Reihenfolge der Hinweise', () => {
    it('[REQ-136/AK-5] „Riese“ 28,0 cm ragt links über das Brett: nur „Das Buch passt hier nicht aufs Brett“', async () => {
      const w = await welt();
      const riese = buch('Riese', [15, 28, 4]);
      await bibliothek(w, 'Zuhause', { plaetze: [[riese, 2, 20]], zuletzt: true });
      await zeige(w);
      await editor();
      const r = await versuche(riese, 0.5);
      expect(r.mitRahmen).toBe(false);
      expect(alle('[data-hinweis]')).toHaveLength(1);
      expect(hinweis()).toBe('Das Buch passt hier nicht aufs Brett');
    });

    it('[REQ-136/AK-5] Logik: Rand vor Höhe vor Platz', async () => {
      const { pruefen, zielPlanen } = await import('@/bibliothek/logik');
      const ctx = { brettbreiteCm: 64.4, masse: (id: string) => ({ breite: 15, hoehe: id === 'riese' ? 28 : 22, dicke: 4 }) };
      const basis: Regal = {
        listeId: 'l',
        einstellungen: { brettabstandCm: 30, wand: 'helles-holz', brett: 'walnuss' },
        bretter: [{ id: 'b1', name: '', gesperrt: false }],
        objekte: [{ id: 'n', art: 'buch', buchId: 'n', brettId: 'b1', xCm: 0, lage: 'ruecken', liegtAuf: null, fixiert: false }],
      };
      const g = { objektId: 'riese', buchId: 'riese', lage: 'ruecken' as const };
      expect(zielPlanen(basis, g, { brettId: 'b1', mitteCm: 1 }, ctx).fehler).toBe('rand');
      expect(zielPlanen(basis, g, { brettId: 'b1', mitteCm: 3 }, ctx).fehler).toBe('hoehe');
      const regal = { ...basis, objekte: [...basis.objekte, { ...basis.objekte[0], id: 'riese', buchId: 'riese', xCm: -1 }] };
      expect(pruefen(regal, ctx)).toBe('rand');
    });
  });

  describe('AK-6 Zentrale Werte', () => {
    it('[REQ-136/AK-6] Maßstab 5,9, Standard-Brettabstand 30, Luftspalt 10 %, mindestens 1,5 cm; Höhengrenze 30/20/15/12 → 27,0/18,0/13,5/10,5', async () => {
      const k = await import('@/bibliothek/konstanten');
      expect(k.MASSSTAB_DP_JE_CM).toBe(5.9);
      expect(k.STANDARD_BRETTABSTAND_CM).toBe(30);
      expect(k.LUFTSPALT_ANTEIL).toBe(0.1);
      expect(k.MIN_LUFTSPALT_CM).toBe(1.5);
      expect([30, 20, 15, 12].map((a) => Number(k.hoehengrenzeCm(a).toFixed(4)))).toEqual([27, 18, 13.5, 10.5]);
      // Übergang: ab 15 cm greift der Mindest-Luftspalt
      expect(k.hoehengrenzeCm(14)).toBeCloseTo(12.5, 6);
      expect(k.hoehengrenzeCm(16)).toBeCloseTo(14.4, 6);
    });
  });
});
