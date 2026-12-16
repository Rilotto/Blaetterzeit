import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import type { Liste } from '@/domain/listen';
import { standardRegal, type Lage, type Regal } from '@/domain/regal';
import type { BookRepository, EinstellungRepository, ImageStore, ListenRepository, RegalRepository } from '@/storage';
import { brettbreiteCm } from '@/bibliothek/konstanten';
import * as L from '@/bibliothek/logik';

// ----------------------------------------------------------------------------- gemeinsamer Kopf Regal Teil B (REQ-140–144)
// Abgeleitet aus dem REQ-Text. UI über die data-Attribute des Entwicklers, Repositories der App über fake-indexeddb,
// „Neustart“ = Module neu laden; Bretter-Layout per getBoundingClientRect gemockt (wie REQ-131–139).
vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));
const zuschnitt = vi.hoisted(() => ({ aufrufe: [] as { alt: Record<string, unknown>; neu: Record<string, unknown> }[] }));
vi.mock('@/buchdetails/automatischerZuschnitt', async (orig) => {
  const echt = await orig<typeof import('@/buchdetails/automatischerZuschnitt')>();
  return {
    ...echt,
    bilderNeuZuschneiden: async (_s: unknown, _id: string, alt: Record<string, unknown>, neu: Record<string, unknown>) => {
      zuschnitt.aufrufe.push({ alt, neu });
      return {};
    },
  };
});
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
  zuschnitt.aufrufe = [];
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
/** [Buch, Brett-Nr (1 = oberstes), x in cm, Lage, liegt auf (Buch), fixiert] */
type Platz = [Buch, number, number, Lage?, Buch?, boolean?];
async function bibliothek(w: Welt, o: { bretter?: number; abstand?: number; plaetze?: Platz[]; nurListe?: Buch[]; gesperrt?: number[]; namen?: Record<number, string> } = {}) {
  const liste: Liste = { id: crypto.randomUUID(), art: 'bibliothek', name: 'Zuhause' };
  await w.listen.listeSpeichern(liste);
  const bretter = Array.from({ length: o.bretter ?? 2 }, (_, i) => ({ id: crypto.randomUUID(), name: o.namen?.[i + 1] ?? '', gesperrt: !!o.gesperrt?.includes(i + 1) }));
  const objId = new Map((o.plaetze ?? []).map(([b]) => [b.id, crypto.randomUUID()]));
  const regal: Regal = {
    listeId: liste.id,
    einstellungen: { brettabstandCm: o.abstand ?? 30, wand: 'helles-holz', brett: 'walnuss' },
    bretter,
    objekte: (o.plaetze ?? []).map(([b, nr, x, lage, auf, fix]) => ({
      id: objId.get(b.id)!,
      art: 'buch' as const,
      buchId: b.id,
      brettId: bretter[nr - 1].id,
      xCm: x,
      lage: lage ?? 'ruecken',
      liegtAuf: auf ? objId.get(auf.id)! : null,
      fixiert: !!fix,
    })),
  };
  for (const b of [...(o.plaetze ?? []).map((p) => p[0]), ...(o.nurListe ?? [])]) {
    if (!(await w.repo.get(b.id))) await w.repo.save(b);
    await w.listen.zuordnen({ listeId: liste.id, buchId: b.id });
  }
  await w.regale.regalSpeichern(regal);
  await w.einst.speichern('bibliothekZuletzt', liste.id);
  return { liste, regal, bretter };
}
async function zeige(w: Welt, props: Record<string, unknown> = {}) {
  const R = w.Regal;
  render(<R bildspeicher={bilder} {...props} />);
  await vi.waitFor(() => expect(norm(q('[data-regal-name]')?.textContent)).not.toBe(''), W);
  await vi.waitFor(() => expect(alle('[data-brett]').length).toBeGreaterThan(0), W);
  await warte(40);
}
async function neustart() {
  cleanup();
  const w = await welt();
  await zeige(w);
  return w;
}
/** Welt + Bibliothek + Anzeige + Editor-Modus. */
async function aufbau(o: Parameters<typeof bibliothek>[1], editorAn = true) {
  const w = await welt();
  const b = await bibliothek(w, o);
  await zeige(w);
  if (editorAn) await editor();
  return { w, ...b };
}
async function editor() {
  await tippe(q('[data-kopf-zauberstab]'));
  expect(q('[data-bibliothek-regal]')!.dataset.editor).toBe('an');
}
const buchEl = (b: Buch) => q(`[data-regal-buch="${b.id}"]`);
const brettVon = (b: Buch) => Number(buchEl(b)?.closest('[data-brett]')?.getAttribute('data-brett-nr') ?? NaN);
const px = (v: string | undefined) => parseFloat(v ?? 'NaN');
const r1 = (v: number) => Math.round(v * 10) / 10;
/** Sichtbare Lage eines Buches im Regal: waagerecht [links, rechts] und senkrecht [unten, oben] in cm. */
function pos(b: Buch) {
  const e = buchEl(b);
  if (!e) return null;
  const x = px(e.style.left) / S;
  const w = px(e.style.width) / S;
  const y = (px(e.style.bottom) - 9) / S;
  const h = px(e.style.height) / S;
  return { x: [r1(x), r1(x + w)], y: [r1(y), r1(y + h)] };
}
const hinweis = () => norm(q('[data-hinweis]')?.textContent);
const VERSATZ = 64;
/** Finger so, dass der Zielpunkt (64 dp darüber, REQ-135) bei `mitteCm` und `hoeheCm` über Brett `nr` liegt. */
const fingerY = (nr: number, hoeheCm?: number) =>
  OBEN + (nr - 1) * fachHoehe() + (hoeheCm === undefined ? (abstandCm() * S) / 2 : fachHoehe() - 9 - hoeheCm * S) + VERSATZ - (regalEl()?.scrollTop ?? 0);
const fingerX = (mitteCm: number) => LINKS + mitteCm * S;
let letzter = { clientX: 0, clientY: 0 };
/** Antippen (falls nötig) und halten. `erwartet` = ob das Greifen gelingen soll. */
async function greife(b: Buch, erwartet = true) {
  if (!buchEl(b)!.hasAttribute('data-ausgewaehlt')) await tippe(buchEl(b));
  const el = buchEl(b)!;
  letzter = { clientX: 200, clientY: 300 };
  await act(async () => {
    fireEvent.pointerDown(el, letzter);
    await schlaf(470);
  });
  if (erwartet) expect(q(`[data-gegriffen="${b.id}"]`), 'gegriffen').not.toBeNull();
}
async function zieheXY(x: number, y: number) {
  letzter = { clientX: x, clientY: y };
  await act(async () => {
    fireEvent.pointerMove(window, letzter);
  });
}
const ziehe = (nr: number, mitteCm: number, hoeheCm?: number) => zieheXY(fingerX(mitteCm), fingerY(nr, hoeheCm));
async function loslassen() {
  await act(async () => {
    fireEvent.pointerUp(window, letzter);
    await schlaf(30);
  });
}
const rahmen = () => q('[data-zielrahmen]');
function rahmenPos() {
  const e = rahmen();
  if (!e) return null;
  const x = px(e.style.left) / S;
  const w = px(e.style.width) / S;
  const y = (px(e.style.bottom) - 9) / S;
  const h = px(e.style.height) / S;
  return { brett: Number(e.closest('[data-brett]')?.getAttribute('data-brett-nr')), x: [r1(x), r1(x + w)], y: [r1(y), r1(y + h)] };
}
const linie = () => q('[data-einfuegelinie]');
const reiter = (id: string) => q(`[data-bearbeitungsleiste] [data-leiste-reiter="${id}"]`);
const lageKnopf = (l: string) => q(`[data-bearbeitungsleiste] [data-lage="${l}"]`);
async function gespeichert(w: Welt) {
  // Seit 0.17.2 gibt es zusätzlich das Regal der Sammelbibliothek (REQ-162): das Regal von „Zuhause“ nehmen.
  const ids = new Set((await w.listen.listen()).filter((l) => l.name === 'Zuhause').map((l) => l.id));
  return (await w.regale.regale()).find((r) => ids.has(r.listeId))!;
}
/** Objekt eines Buches im gespeicherten Regal und das Buch, auf dem es liegt. */
function objekt(r: Regal, b: Buch) {
  const o = r.objekte.find((x) => x.buchId === b.id);
  const auf = o?.liegtAuf ? r.objekte.find((x) => x.id === o.liegtAuf)?.buchId ?? '?' : null;
  return o ? { ...o, aufBuch: auf } : undefined;
}

// ---------- Logik-Hilfen (reine Fachfunktionen, ohne Oberfläche) ----------
const BB = brettbreiteCm(412); // 64,4 cm
type M = Record<string, [number, number, number]>;
function kontext(masse: M): L.RegalKontext {
  return {
    brettbreiteCm: BB,
    masse: (id) => {
      const m = masse[id];
      if (!m) throw new Error(`Maße fehlen: ${id}`);
      return { breite: m[0], hoehe: m[1], dicke: m[2] };
    },
  };
}
let lfd = 0;
function leer(bretter = 2, abstand = 30): Regal {
  const r = standardRegal(`lib${lfd}`, () => `brett${lfd++}`);
  r.einstellungen.brettabstandCm = abstand;
  while (r.bretter.length < bretter) r.bretter.push({ id: `brett${lfd++}`, name: '', gesperrt: false });
  r.bretter = r.bretter.slice(0, bretter);
  return r;
}
/** Legt Buch `id` auf Brett-Index `brett` (0 = oberstes) bei x; `auf` = Buch-ID darunter. */
function lege(r: Regal, id: string, brett: number, x: number, lage: Lage = 'liegend', auf?: string, fixiert = false): Regal {
  r.objekte.push({ id: `o-${id}`, art: 'buch', buchId: id, brettId: r.bretter[brett].id, xCm: x, lage, liegtAuf: auf ? `o-${auf}` : null, fixiert });
  return r;
}
function lg(r: Regal, ctx: L.RegalKontext, id: string) {
  const g = L.geometrie(r, ctx.masse).get(`o-${id}`);
  if (!g) return null;
  return { x: [r1(g.x), r1(g.x + g.w)], y: [r1(g.y), r1(g.y + g.h)] };
}
const auf = (r: Regal, id: string) => {
  const o = r.objekte.find((x) => x.buchId === id);
  return o?.liegtAuf ? o.liegtAuf.replace(/^o-/, '') : null;
};
const greifL = (id: string, lage: Lage = 'liegend'): L.Gegriffen => ({ objektId: `o-${id}`, buchId: id, lage });
/** Basis beim Ziehen eines Buches aus dem Regal: Regal ohne das Buch (Nachrutschen wie beim Greifen). */
function basisOhne(r: Regal, id: string, ctx: L.RegalKontext): Regal {
  if (!r.objekte.some((o) => o.buchId === id)) return r;
  const e = L.herausnehmen(r, `o-${id}`, ctx);
  expect(e.fehler).toBeUndefined();
  return e.regal!;
}
void [describe, it, brettVon, hinweis, ziehe, rahmenPos, linie, reiter, lageKnopf, gespeichert, objekt, neustart, aufbau, greife, loslassen, lg, auf, greifL, basisOhne, kontext, lege, leer, zuschnitt];
// ----------------------------------------------------------------------------- Ende Kopf

/**
 * Akzeptanztests REQ-140 – Stapel: aufeinander ablegen, 75-%-Auflage, Einfügen, Nachrutschen, Überragen.
 * Brettbreite 64,4 cm, Brettabstand 30 cm (Höhengrenze 27,0 cm). Maße B × H × D in cm; liegend: sichtbare Breite = Höhe.
 */
const T = { A: [15, 22, 3], B: [15, 20, 2], C: [12, 16, 2], D: [14, 20, 2], D3: [13, 18, 2], D2: [10, 14, 2], E: [12, 20, 3], F: [12, 25, 3], K: [10, 15, 3], G: [14, 22, 2], H: [13, 20, 2], H2: [13, 20.1, 2], N: [10, 12, 2], N4: [10, 12, 4], Z: [10, 14, 1], N17: [10, 17, 2], B24: [15, 24, 2] } satisfies M;
const ctx = kontext(T);
const nurA = () => lege(leer(), 'A', 0, 10);
const stapelAB = () => lege(lege(leer(), 'A', 0, 10), 'B', 0, 11, 'liegend', 'A');
const ziel = (r: Regal, mitteCm: number, hoeheCm: number, brett = 0): L.Ziel => ({ brettId: r.bretter[brett].id, mitteCm, hoeheCm });

describe('REQ-140 Stapel – Logik (Fachfunktionen)', () => {
  it('[REQ-140/AK-1] oben drauf: D auf A, mittig unter dem Zielpunkt, lückenlos 11,0–31,0 / 3,0–5,0, liegt auf A', () => {
    const a = nurA();
    const r = L.zielPlanen(a, greifL('D'), ziel(a, 21, 5), ctx);
    expect(r.fehler).toBeUndefined();
    expect(lg(r.regal!, ctx, 'D')).toEqual({ x: [11, 31], y: [3, 5] });
    expect(auf(r.regal!, 'D')).toBe('A');
    expect(lg(r.regal!, ctx, 'A')).toEqual({ x: [10, 32], y: [0, 3] });
  });

  it('[REQ-140/AK-1] Grenzfall: Zielpunkt genau auf Höhe der Oberkante (3,0) ist „oben drauf“, darunter (2,9) Einfügen statt oben drauf', () => {
    const a = nurA();
    const r = L.zielPlanen(a, greifL('D'), ziel(a, 21, 3), ctx);
    expect(auf(r.regal!, 'D')).toBe('A');
    const e = L.zielPlanen(a, greifL('D'), ziel(a, 21, 2.9), ctx);
    // 2,9 liegt unterhalb der Oberkante: Fall 2 (Einfügen an der Fuge 3,0 bzw. 0,0) – jedenfalls nicht „auf A“ ohne Einfügen
    if (!e.fehler) expect(e.einfuegen).toBeDefined();
  });

  it('[REQ-140/AK-2] stehendes Buch obenauf: E (Rücken vorn) bei 19,5–22,5 / 3,0–23,0 auf A', () => {
    const a = nurA();
    const r = L.zielPlanen(a, greifL('E', 'ruecken'), ziel(a, 21, 10), ctx);
    expect(lg(r.regal!, ctx, 'E')).toEqual({ x: [19.5, 22.5], y: [3, 23] });
    expect(auf(r.regal!, 'E')).toBe('A');
  });

  it('[REQ-140/AK-2] Höhengrenze für den Stapel: F (25 hoch) auf A → Oberkante 28 > 27 → „hoehe“; Grenzwert 24,0 hoch passt genau', () => {
    const a = nurA();
    expect(L.zielPlanen(a, greifL('F', 'ruecken'), ziel(a, 21, 10), ctx).fehler).toBe('hoehe');
    const c2 = kontext({ ...T, F: [12, 24, 3] });
    expect(L.zielPlanen(a, greifL('F', 'ruecken'), ziel(a, 21, 10), c2).fehler).toBeUndefined();
    const c3 = kontext({ ...T, F: [12, 24.1, 3] });
    expect(L.zielPlanen(a, greifL('F', 'ruecken'), ziel(a, 21, 10), c3).fehler).toBe('hoehe');
  });

  it('[REQ-140/AK-3] Auflage: G (68 %) nicht, H (genau 75 %) ja bei 7,5–27,5; H2 (74,6 %) nicht', () => {
    const k = lege(leer(), 'K', 0, 10);
    expect(L.zielPlanen(k, greifL('G'), ziel(k, 17.5, 5), ctx).fehler).toBe('auflage');
    const h = L.zielPlanen(k, greifL('H'), ziel(k, 17.5, 5), ctx);
    expect(lg(h.regal!, ctx, 'H')).toEqual({ x: [7.5, 27.5], y: [3, 5] });
    expect(auf(h.regal!, 'H')).toBe('K');
    expect(L.zielPlanen(k, greifL('H2'), ziel(k, 17.5, 5), ctx).fehler).toBe('auflage');
  });

  it('[REQ-140/AK-3] Auflage-Anteil: zentral 75 %, größeres Buch darf auf kleinerem liegen', () => {
    expect(L.auflageAnteil({ x: 7.5, y: 3, w: 20, h: 2 }, { x: 10, y: 0, w: 15, h: 3 })).toBeCloseTo(0.75, 6);
    expect(L.auflageAnteil({ x: 6.5, y: 3, w: 22, h: 2 }, { x: 10, y: 0, w: 15, h: 3 })).toBeCloseTo(15 / 22, 6);
  });

  it('[REQ-140/AK-4] Einfügen an der Fuge A/B mit Einfügelinie, B rückt hoch und liegt auf D, kein Ausweichen', () => {
    const b = stapelAB();
    const r = L.zielPlanen(b, greifL('D3'), ziel(b, 21, 3.2), ctx);
    expect(r.fehler).toBeUndefined();
    expect(r.einfuegen).toMatchObject({ yCm: 3 });
    expect(lg(r.regal!, ctx, 'D3')).toEqual({ x: [12, 30], y: [3, 5] });
    expect(lg(r.regal!, ctx, 'B')).toEqual({ x: [11, 31], y: [5, 7] });
    expect(lg(r.regal!, ctx, 'A')).toEqual({ x: [10, 32], y: [0, 3] });
    expect(auf(r.regal!, 'B')).toBe('D3');
    expect(auf(r.regal!, 'D3')).toBe('A');
  });

  it('[REQ-140/AK-4] Einfügen an der untersten Fuge (Zielpunkt 1,0 cm): D auf dem Brett 0–2, A 2–5, B 5–7', () => {
    const b = stapelAB();
    const r = L.zielPlanen(b, greifL('D3'), ziel(b, 21, 1), ctx);
    expect(r.einfuegen).toMatchObject({ yCm: 0 });
    expect(lg(r.regal!, ctx, 'D3')).toEqual({ x: [12, 30], y: [0, 2] });
    expect(lg(r.regal!, ctx, 'A')).toEqual({ x: [10, 32], y: [2, 5] });
    expect(lg(r.regal!, ctx, 'B')).toEqual({ x: [11, 31], y: [5, 7] });
    expect(auf(r.regal!, 'D3')).toBeNull();
    expect(auf(r.regal!, 'A')).toBe('D3');
  });

  it('[REQ-140/AK-4] Einfügen: Nachbar daneben weicht nicht aus', () => {
    const b = lege(stapelAB(), 'N', 0, 32);
    const r = L.zielPlanen(b, greifL('D3'), ziel(b, 21, 3.2), ctx);
    expect(lg(r.regal!, ctx, 'N')).toEqual({ x: [32, 44], y: [0, 2] });
  });

  it('[REQ-140/AK-5] Einfügen nicht möglich (B läge zu 70 % auf D2): „auflage“, Eingabe unverändert', () => {
    const b = stapelAB();
    const vorher = JSON.stringify(b);
    const r = L.zielPlanen(b, greifL('D2'), ziel(b, 21, 3.2), ctx);
    expect(r.fehler).toBe('auflage');
    expect(r.einfuegen).toBeUndefined();
    expect(JSON.stringify(b)).toBe(vorher);
  });

  it('[REQ-140/AK-6] Nachrutschen beim Herausnehmen: C auf K, seitlich auf genau 75 % (13,0–29,0 / 3,0–5,0)', () => {
    const b = lege(lege(lege(leer(), 'K', 0, 10), 'B', 0, 10, 'liegend', 'K'), 'C', 0, 14, 'liegend', 'B');
    const r = L.herausnehmen(b, 'o-B', ctx);
    expect(r.fehler).toBeUndefined();
    expect(lg(r.regal!, ctx, 'C')).toEqual({ x: [13, 29], y: [3, 5] });
    expect(auf(r.regal!, 'C')).toBe('K');
    expect(r.regal!.objekte.some((o) => o.buchId === 'B')).toBe(false);
    expect(L.auflageAnteil(L.geometrie(r.regal!, ctx.masse).get('o-C')!, L.geometrie(r.regal!, ctx.masse).get('o-K')!)).toBeCloseTo(0.75, 6);
  });

  it('[REQ-140/AK-6] Nachrutschen: Bücher auf dem rutschenden Buch rutschen mit (gleiche Strecke)', () => {
    const b = lege(lege(lege(lege(leer(), 'K', 0, 10), 'B', 0, 10, 'liegend', 'K'), 'C', 0, 14, 'liegend', 'B'), 'Z', 0, 15, 'liegend', 'C');
    const r = L.herausnehmen(b, 'o-B', ctx);
    expect(lg(r.regal!, ctx, 'C')).toEqual({ x: [13, 29], y: [3, 5] });
    expect(lg(r.regal!, ctx, 'Z')).toEqual({ x: [14, 28], y: [5, 6] });
    expect(auf(r.regal!, 'Z')).toBe('C');
  });

  it('[REQ-140/AK-6] Nachrutschen ohne seitliches Rutschen, wenn die Auflage reicht; Herausnehmen des untersten → aufs Brett', () => {
    const b = lege(lege(lege(leer(), 'A', 0, 10), 'B', 0, 11, 'liegend', 'A'), 'C', 0, 14, 'liegend', 'B');
    const r = L.herausnehmen(b, 'o-A', ctx);
    expect(lg(r.regal!, ctx, 'B')).toEqual({ x: [11, 31], y: [0, 2] });
    expect(auf(r.regal!, 'B')).toBeNull();
    expect(lg(r.regal!, ctx, 'C')).toEqual({ x: [14, 30], y: [2, 4] });
  });

  it('[REQ-140/AK-6] Nachrutschen nicht möglich (Unterlage schmaler als 75 %): „auflage“, nichts verändert', () => {
    const b = lege(lege(lege(leer(), 'N17', 0, 10), 'A', 0, 10, 'liegend', 'N17'), 'B24', 0, 10, 'liegend', 'A');
    expect(L.regalBereinigen(b, ctx)).toBe(b); // gültiger Ausgangsstand
    const vorher = JSON.stringify(b);
    expect(L.herausnehmen(b, 'o-A', ctx).fehler).toBe('auflage');
    expect(JSON.stringify(b)).toBe(vorher);
  });

  it('[REQ-140/AK-7] Überragen: B 17,0–37,0 auf A ragt über N, N bleibt; N 4 cm dick → „platz“', () => {
    const b = lege(nurA(), 'N', 0, 32);
    const r = L.zielPlanen(b, greifL('B'), ziel(b, 27, 5), ctx);
    expect(lg(r.regal!, ctx, 'B')).toEqual({ x: [17, 37], y: [3, 5] });
    expect(lg(r.regal!, ctx, 'N')).toEqual({ x: [32, 44], y: [0, 2] });
    const d = lege(nurA(), 'N4', 0, 32);
    expect(L.zielPlanen(d, greifL('B'), ziel(d, 27, 5), ctx).fehler).toBe('platz');
  });

  it('[REQ-140/AK-7] aufliegendes Buch darf nicht über den Brettrand ragen → „rand“', () => {
    const b = lege(leer(), 'A', 0, 42.4); // A 42,4–64,4
    expect(L.zielPlanen(b, greifL('B'), ziel(b, 60, 5), ctx).fehler).toBe('rand'); // B 50–70
  });

  it('[REQ-140/AK-8] Lagewechsel „Cover vorn“ unter B: A 10–25 / 0–22, B rutscht auf 75 %: 10–30 / 22–24', () => {
    const r = L.lageWechseln(stapelAB(), 'o-A', 'cover', ctx);
    expect(lg(r.regal!, ctx, 'A')).toEqual({ x: [10, 25], y: [0, 22] });
    expect(lg(r.regal!, ctx, 'B')).toEqual({ x: [10, 30], y: [22, 24] });
    expect(auf(r.regal!, 'B')).toBe('A');
  });

  it('[REQ-140/AK-8] „Rücken vorn“ unter B: „auflage“, A bleibt liegend', () => {
    const b = stapelAB();
    const r = L.lageWechseln(b, 'o-A', 'ruecken', ctx);
    expect(r.fehler).toBe('auflage');
    expect(b.objekte.find((o) => o.id === 'o-A')!.lage).toBe('liegend');
  });

  it('[REQ-140/AK-9] Mindestwert des Brettabstands richtet sich nach der Oberkante 24,0 → 27,0 cm', () => {
    const r = L.lageWechseln(stapelAB(), 'o-A', 'cover', ctx).regal!;
    expect(L.mindestBrettabstand(r, ctx.masse)).toBe(27);
    expect(L.brettabstandSetzen(r, 15, ctx.masse)).toMatchObject({ begrenzt: true, regal: { einstellungen: { brettabstandCm: 27 } } });
  });

  it('[REQ-140] Hinweisreihenfolge: Rand vor Höhe vor Auflage vor Platz', () => {
    expect(L.FEHLER_REIHENFOLGE.filter((f) => ['rand', 'hoehe', 'auflage', 'platz'].includes(f))).toEqual(['rand', 'hoehe', 'auflage', 'platz']);
  });
});

describe('REQ-140 Stapel – Oberfläche', () => {
  it('[REQ-140/AK-1] Zielrahmen 11,0–31,0 / 3,0–5,0 auf A; nach Loslassen, „Fertig“ und Neustart liegt D auf A', async () => {
    const a = buch('A', [15, 22, 3]);
    const d = buch('D', [14, 20, 2]);
    const { w } = await aufbau({ plaetze: [[a, 1, 10, 'liegend'], [d, 2, 30, 'liegend']] });
    await greife(d);
    await ziehe(1, 21, 5);
    expect(rahmenPos()).toEqual({ brett: 1, x: [11, 31], y: [3, 5] });
    expect(linie()).toBeNull();
    await loslassen();
    expect(pos(d)).toEqual({ x: [11, 31], y: [3, 5] });
    expect(brettVon(d)).toBe(1);
    await tippe(q('[data-editor-fertig]'));
    await warte(80);
    expect(objekt(await gespeichert(w), d)?.aufBuch).toBe(a.id);
    await neustart();
    expect(pos(d)).toEqual({ x: [11, 31], y: [3, 5] });
  });

  it('[REQ-140/AK-2] E steht auf A (19,5–22,5 / 3,0–23,0); F bekommt keinen Rahmen, Hinweis „Regalabstand für dieses Buch zu gering“, F kehrt zurück', async () => {
    const a = buch('A', [15, 22, 3]);
    const e = buch('E', [12, 20, 3]);
    const f = buch('F', [12, 25, 3]);
    await aufbau({ plaetze: [[a, 1, 10, 'liegend'], [e, 2, 30], [f, 2, 50]] });
    await greife(e);
    await ziehe(1, 21, 10);
    expect(rahmenPos()).toEqual({ brett: 1, x: [19.5, 22.5], y: [3, 23] });
    await loslassen();
    expect(pos(e)).toEqual({ x: [19.5, 22.5], y: [3, 23] });
    // F auf A: Ziel hinter E vorbei – E zuerst wieder weg, damit A oben frei ist
    await tippe(q('[data-auswahl-verwerfen]'));
    await greife(f);
    await ziehe(1, 21, 10);
    expect(rahmen()).toBeNull();
    await loslassen();
    expect(hinweis()).toBe('Regalabstand für dieses Buch zu gering');
    expect(brettVon(f)).toBe(2);
    expect(pos(f)!.x).toEqual([50, 53]);
  });

  it('[REQ-140/AK-3] G (68 %) ohne Rahmen, Hinweis „Das Buch liegt hier nicht sicher auf“, kehrt zurück; H (75 %) bei 7,5–27,5 auf K', async () => {
    const k = buch('K', [10, 15, 3]);
    const g = buch('G', [14, 22, 2]);
    const h = buch('H', [13, 20, 2]);
    await aufbau({ plaetze: [[k, 1, 10, 'liegend'], [g, 2, 0, 'liegend'], [h, 2, 30, 'liegend']] });
    await greife(g);
    await ziehe(1, 17.5, 5);
    expect(rahmen()).toBeNull();
    await loslassen();
    expect(hinweis()).toBe('Das Buch liegt hier nicht sicher auf');
    expect(brettVon(g)).toBe(2);
    expect(pos(g)!.x).toEqual([0, 22]);
    await greife(h);
    await ziehe(1, 17.5, 5);
    expect(rahmenPos()).toEqual({ brett: 1, x: [7.5, 27.5], y: [3, 5] });
    await loslassen();
    expect(pos(h)).toEqual({ x: [7.5, 27.5], y: [3, 5] });
  });

  it('[REQ-140/AK-4] Einfügelinie an der Fuge A/B, kein Rahmen, nichts weicht aus; danach D 12–30 / 3–5, B 5–7 auf D', async () => {
    const a = buch('A', [15, 22, 3]);
    const b = buch('B', [15, 20, 2]);
    const d = buch('D', [13, 18, 2]);
    const n = buch('N', [10, 12, 3]);
    const { w } = await aufbau({ plaetze: [[a, 1, 10, 'liegend'], [b, 1, 11, 'liegend', a], [n, 1, 32], [d, 2, 30, 'liegend']] });
    await greife(d);
    await ziehe(1, 21, 3.2);
    expect(linie()).not.toBeNull();
    expect(Number(linie()!.dataset.fugeCm)).toBeCloseTo(3, 2);
    expect(Number(linie()!.dataset.zielX)).toBeCloseTo(12, 2);
    expect(rahmen()).toBeNull();
    expect(pos(a)).toEqual({ x: [10, 32], y: [0, 3] });
    expect(pos(b)).toEqual({ x: [11, 31], y: [3, 5] });
    expect(pos(n)!.x).toEqual([32, 35]);
    await loslassen();
    expect(pos(d)).toEqual({ x: [12, 30], y: [3, 5] });
    expect(pos(b)).toEqual({ x: [11, 31], y: [5, 7] });
    expect(pos(n)!.x).toEqual([32, 35]);
    await tippe(q('[data-editor-fertig]'));
    await warte(80);
    const r = await gespeichert(w);
    expect(objekt(r, b)?.aufBuch).toBe(d.id);
    expect(objekt(r, d)?.aufBuch).toBe(a.id);
  });

  it('[REQ-140/AK-4] Zielpunkt 1,0 cm über Brett 1: D auf dem Brett 0–2, A 2–5, B 5–7', async () => {
    const a = buch('A', [15, 22, 3]);
    const b = buch('B', [15, 20, 2]);
    const d = buch('D', [13, 18, 2]);
    await aufbau({ plaetze: [[a, 1, 10, 'liegend'], [b, 1, 11, 'liegend', a], [d, 2, 30, 'liegend']] });
    await greife(d);
    await ziehe(1, 21, 1);
    expect(Number(linie()?.dataset.fugeCm)).toBeCloseTo(0, 2);
    await loslassen();
    expect(pos(d)).toEqual({ x: [12, 30], y: [0, 2] });
    expect(pos(a)).toEqual({ x: [10, 32], y: [2, 5] });
    expect(pos(b)).toEqual({ x: [11, 31], y: [5, 7] });
  });

  it('[REQ-140/AK-5] D2: keine Einfügelinie, Hinweis „Das Buch liegt hier nicht sicher auf“, D2 zurück, A und B unverändert', async () => {
    const a = buch('A', [15, 22, 3]);
    const b = buch('B', [15, 20, 2]);
    const d2 = buch('D2', [10, 14, 2]);
    await aufbau({ plaetze: [[a, 1, 10, 'liegend'], [b, 1, 11, 'liegend', a], [d2, 2, 30, 'liegend']] });
    await greife(d2);
    await ziehe(1, 21, 3.2);
    expect(linie()).toBeNull();
    expect(rahmen()).toBeNull();
    await loslassen();
    expect(hinweis()).toBe('Das Buch liegt hier nicht sicher auf');
    expect(brettVon(d2)).toBe(2);
    expect(pos(a)).toEqual({ x: [10, 32], y: [0, 3] });
    expect(pos(b)).toEqual({ x: [11, 31], y: [3, 5] });
  });

  it('[REQ-140/AK-6] C rutscht schon während des Ziehens auf K (13–29 / 3–5) und bleibt nach dem Loslassen auf Brett 2 dort', async () => {
    const k = buch('K', [10, 15, 3]);
    const b = buch('B', [15, 20, 2]);
    const c = buch('C', [12, 16, 2]);
    const { w } = await aufbau({ plaetze: [[k, 1, 10, 'liegend'], [b, 1, 10, 'liegend', k], [c, 1, 14, 'liegend', b]] });
    await greife(b);
    await ziehe(2, 40);
    expect(pos(c)).toEqual({ x: [13, 29], y: [3, 5] });
    expect(rahmenPos()?.brett).toBe(2);
    await loslassen();
    expect(brettVon(b)).toBe(2);
    expect(pos(c)).toEqual({ x: [13, 29], y: [3, 5] });
    await tippe(q('[data-editor-fertig]'));
    await warte(80);
    expect(objekt(await gespeichert(w), c)?.aufBuch).toBe(k.id);
  });

  it('[REQ-140/AK-6] ohne Rahmen losgelassen: B und C wieder wie vorher', async () => {
    const k = buch('K', [10, 15, 3]);
    const b = buch('B', [15, 20, 2]);
    const c = buch('C', [12, 16, 2]);
    await aufbau({ plaetze: [[k, 1, 10, 'liegend'], [b, 1, 10, 'liegend', k], [c, 1, 14, 'liegend', b]] });
    await greife(b);
    await ziehe(2, 40);
    await zieheXY(200, OBEN + 10); // Zielpunkt oberhalb des Regalbereichs: kein Zielplatz
    expect(rahmen()).toBeNull();
    await loslassen();
    expect(pos(b)).toEqual({ x: [10, 30], y: [3, 5] });
    expect(pos(c)).toEqual({ x: [14, 30], y: [5, 7] });
  });

  it('[REQ-140/AK-6] Nachrutschen unmöglich: Greifen gelingt nicht, Hinweis „Das Buch liegt hier nicht sicher auf“', async () => {
    const n = buch('N', [10, 17, 2]);
    const a = buch('A', [15, 22, 3]);
    const b = buch('B', [15, 24, 2]);
    await aufbau({ plaetze: [[n, 1, 10, 'liegend'], [a, 1, 10, 'liegend', n], [b, 1, 10, 'liegend', a]] });
    expect(pos(b)).toEqual({ x: [10, 34], y: [5, 7] });
    await greife(a, false);
    expect(q('[data-gegriffen]')).toBeNull();
    expect(hinweis()).toBe('Das Buch liegt hier nicht sicher auf');
    await loslassen();
    expect(pos(b)).toEqual({ x: [10, 34], y: [5, 7] });
  });

  it('[REQ-140/AK-6] Nachrutschen bei „Aus der Bibliothek entfernen“: C liegt danach auf K bei 13–29', async () => {
    const k = buch('K', [10, 15, 3]);
    const b = buch('B', [15, 20, 2]);
    const c = buch('C', [12, 16, 2]);
    await aufbau({ plaetze: [[k, 1, 10, 'liegend'], [b, 1, 10, 'liegend', k], [c, 1, 14, 'liegend', b]] });
    await tippe(buchEl(b));
    await tippe(reiter('mehr'));
    await tippe(q('[data-auswahl-entfernen]'));
    expect(buchEl(b)).toBeNull();
    expect(pos(c)).toEqual({ x: [13, 29], y: [3, 5] });
  });

  it('[REQ-140/AK-7] B überragt N (17–37), N weicht nicht aus; N 4 cm dick: kein Rahmen, „Auf diesem Brett ist nicht genug Platz“', async () => {
    const a = buch('A', [15, 22, 3]);
    const n = buch('N', [10, 12, 2]);
    const n4 = buch('N4', [10, 12, 4]);
    const b = buch('B', [15, 20, 2]);
    await aufbau({ plaetze: [[a, 1, 10, 'liegend'], [n, 1, 32, 'liegend'], [b, 2, 30, 'liegend']] });
    await greife(b);
    await ziehe(1, 27, 5);
    expect(rahmenPos()).toEqual({ brett: 1, x: [17, 37], y: [3, 5] });
    await loslassen();
    expect(pos(b)).toEqual({ x: [17, 37], y: [3, 5] });
    expect(pos(n)).toEqual({ x: [32, 44], y: [0, 2] });
    cleanup();
    await aufbau({ plaetze: [[a, 1, 10, 'liegend'], [n4, 1, 32, 'liegend'], [b, 2, 30, 'liegend']] });
    await greife(b);
    await ziehe(1, 27, 5);
    expect(rahmen()).toBeNull();
    await loslassen();
    expect(hinweis()).toBe('Auf diesem Brett ist nicht genug Platz');
    expect(brettVon(b)).toBe(2);
  });

  it('[REQ-140/AK-8] „Cover vorn“ bei A: A 10–25 / 0–22, B 10–30 / 22–24; „Rücken vorn“: Hinweis, A bleibt liegend', async () => {
    const a = buch('A', [15, 22, 3]);
    const b = buch('B', [15, 20, 2]);
    await aufbau({ plaetze: [[a, 1, 10, 'liegend'], [b, 1, 11, 'liegend', a]] });
    await tippe(buchEl(a));
    await tippe(lageKnopf('cover'));
    expect(pos(a)).toEqual({ x: [10, 25], y: [0, 22] });
    expect(pos(b)).toEqual({ x: [10, 30], y: [22, 24] });
    await tippe(q('[data-auswahl-verwerfen]'));
    expect(pos(a)).toEqual({ x: [10, 32], y: [0, 3] });
    await tippe(buchEl(a));
    await tippe(lageKnopf('ruecken'));
    expect(hinweis()).toBe('Das Buch liegt hier nicht sicher auf');
    expect(buchEl(a)!.dataset.lage).toBe('liegend');
    expect(pos(b)).toEqual({ x: [11, 31], y: [3, 5] });
  });

  it('[REQ-140/AK-9] Stapel mit Oberkante 24,0: Regler stoppt bei 27,0 cm mit „Kleiner geht nicht – das höchste Buch braucht den Platz“', async () => {
    const a = buch('A', [15, 22, 3]);
    const b = buch('B', [15, 20, 2]);
    await aufbau({ plaetze: [[a, 1, 10, 'cover'], [b, 1, 10, 'liegend', a]] });
    await tippe(q('[data-werkzeug="bretter"]'));
    await act(async () => {
      fireEvent.change(q('[data-brettabstand-regler]')!, { target: { value: '15' } });
      await schlaf(10);
    });
    expect(norm(q('[data-brettabstand-wert]')?.textContent)).toBe('27,0 cm');
    expect(hinweis()).toBe('Kleiner geht nicht – das höchste Buch braucht den Platz');
  });
});

describe('REQ-140 Nachrutschen beim Entfernen aus der Liste außerhalb des Editors (Auslegung SM, REQ-132)', () => {
  it('[REQ-140/AK-6] Auslegung SM: RegalRepository.buchEntfernen legt C auf die Unterlage K; beim Öffnen rutscht C auf 13–29, ohne Hinweis', async () => {
    const k = buch('K', [10, 15, 3]);
    const b = buch('B', [15, 20, 2]);
    const c = buch('C', [12, 16, 2]);
    const w = await welt();
    const { liste } = await bibliothek(w, { plaetze: [[k, 1, 10, 'liegend'], [b, 1, 10, 'liegend', k], [c, 1, 14, 'liegend', b]] });
    await w.listen.herausnehmen(liste.id, b.id);
    await w.regale.buchEntfernen(liste.id, b.id);
    const sofort = (await w.regale.regal(liste.id))!;
    expect(objekt(sofort, c)?.aufBuch).toBe(k.id);
    await zeige(w);
    expect(buchEl(b)).toBeNull();
    expect(pos(c)).toEqual({ x: [13, 29], y: [3, 5] });
    expect(hinweis()).toBe('');
    await warte(50);
    expect(objekt((await w.regale.regal(liste.id))!, c)?.xCm).toBeCloseTo(13, 2);
  });

  it('[REQ-140/AK-6] Auslegung SM: Nachrutschen unmöglich → das Buch und alles darüber „nicht ausgestellt“ (bleiben in der Liste), ohne Hinweis', async () => {
    const n = buch('N', [10, 17, 2]);
    const a = buch('A', [15, 22, 3]);
    const b = buch('B', [15, 24, 2]);
    const z = buch('Z', [10, 14, 1]);
    const w = await welt();
    const { liste } = await bibliothek(w, { plaetze: [[n, 1, 10, 'liegend'], [a, 1, 10, 'liegend', n], [b, 1, 10, 'liegend', a], [z, 1, 13, 'liegend', b]] });
    await w.listen.herausnehmen(liste.id, a.id);
    await w.regale.buchEntfernen(liste.id, a.id);
    await zeige(w);
    expect(buchEl(b)).toBeNull();
    expect(buchEl(z)).toBeNull();
    expect(pos(n)).toEqual({ x: [10, 27], y: [0, 2] });
    expect(hinweis()).toBe('');
    const inListe = (await w.listen.zugehoerigkeiten()).filter((x) => x.listeId === liste.id).map((x) => x.buchId);
    expect(inListe).toEqual(expect.arrayContaining([b.id, z.id]));
    expect(inListe).not.toContain(a.id);
  });

  it('[REQ-140/AK-6] Auslegung SM (Logik): regalBereinigen – genug Auflage: unverändert; zu wenig: seitlich auf 75 %; unmöglich: entfernt', () => {
    const ok = lege(lege(leer(), 'A', 0, 10), 'B', 0, 11, 'liegend', 'A');
    expect(L.regalBereinigen(ok, ctx)).toBe(ok);
    const rutsch = lege(lege(leer(), 'K', 0, 10), 'C', 0, 14, 'liegend', 'K');
    expect(lg(L.regalBereinigen(rutsch, ctx), ctx, 'C')).toEqual({ x: [13, 29], y: [3, 5] });
    const weg = lege(lege(lege(leer(), 'N', 0, 10), 'B', 0, 10, 'liegend', 'N'), 'Z', 0, 13, 'liegend', 'B');
    const r = L.regalBereinigen(weg, ctx);
    expect(r.objekte.map((o) => o.buchId)).toEqual(['N']);
  });
});
