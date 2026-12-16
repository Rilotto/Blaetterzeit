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
 * Akzeptanztests REQ-141 – Stapel in der Bearbeitungsleiste: Pille „Buch | Stapel“, ↑ ↓, Stapel verschieben,
 * Ausweichen als Einheit, Entfernen. Grundstapel S: „A“ 15 × 22 × 3 bei 10–32 (0–3), darauf „B“ 15 × 20 × 2 bei 11–31 (3–5).
 */
const T = { A: [15, 22, 3], B: [15, 20, 2], C: [12, 16, 2], G: [10, 14, 2], P: [12, 19, 3], D: [12, 19, 4], Q: [12, 19, 3] } satisfies M;
const ctx = kontext(T);
const S0 = (r = leer()) => lege(lege(r, 'A', 0, 10), 'B', 0, 11, 'liegend', 'A');

describe('REQ-141 Stapel in der Bearbeitungsleiste – Logik', () => {
  it('[REQ-141/AK-2] Stapel verschieben: waagerechte Ausdehnung mittig unter dem Zielpunkt 40 → A 29–51, B 30–50 auf A', () => {
    const r0 = S0();
    const stapel = L.stapelVon(r0, 'o-B').map((id) => r0.objekte.find((o) => o.id === id)!);
    const basis = { ...r0, objekte: r0.objekte.filter((o) => !stapel.includes(o)) };
    const r = L.zielPlanen(basis, { ...greifL('B'), stapel }, { brettId: r0.bretter[1].id, mitteCm: 40, hoeheCm: 3 }, ctx);
    expect(r.fehler).toBeUndefined();
    expect(lg(r.regal!, ctx, 'A')).toEqual({ x: [29, 51], y: [0, 3] });
    expect(lg(r.regal!, ctx, 'B')).toEqual({ x: [30, 50], y: [3, 5] });
    expect(auf(r.regal!, 'B')).toBe('A');
    expect(r.regal!.objekte.filter((o) => o.brettId === r0.bretter[0].id)).toHaveLength(0);
  });

  it('[REQ-141/AK-2] Stapel nie auf einen anderen Stapel: Zielpunkt über einem liegenden Buch → unten, Nachbarn weichen aus', () => {
    const r0 = lege(S0(), 'C', 1, 30, 'liegend'); // C liegt allein auf Brett 2 bei 30–46
    const stapel = L.stapelVon(r0, 'o-B').map((id) => r0.objekte.find((o) => o.id === id)!);
    const basis = { ...r0, objekte: r0.objekte.filter((o) => !stapel.includes(o)) };
    const r = L.zielPlanen(basis, { ...greifL('B'), stapel }, { brettId: r0.bretter[1].id, mitteCm: 38, hoeheCm: 5 }, ctx);
    if (r.regal) {
      expect(auf(r.regal, 'A')).toBeNull();
      expect(lg(r.regal, ctx, 'A')!.y).toEqual([0, 3]);
    }
  });

  it('[REQ-141/AK-2] Stapel über den Brettrand → „rand“', () => {
    const r0 = S0();
    const stapel = L.stapelVon(r0, 'o-B').map((id) => r0.objekte.find((o) => o.id === id)!);
    const basis = { ...r0, objekte: [] };
    expect(L.zielPlanen(basis, { ...greifL('B'), stapel }, { brettId: r0.bretter[1].id, mitteCm: 60, hoeheCm: 3 }, ctx).fehler).toBe('rand');
  });

  it('[REQ-141/AK-3] Stapel weicht als Einheit aus: Rahmen 7–11, A 11–33, B 12–32, P 33–36', () => {
    const b = lege(S0(), 'P', 0, 32, 'ruecken');
    const r = L.zielPlanen(b, greifL('D', 'ruecken'), { brettId: b.bretter[0].id, mitteCm: 9, hoeheCm: 20 }, ctx);
    expect(r.fehler).toBeUndefined();
    expect(lg(r.regal!, ctx, 'D')!.x).toEqual([7, 11]);
    expect(lg(r.regal!, ctx, 'A')).toEqual({ x: [11, 33], y: [0, 3] });
    expect(lg(r.regal!, ctx, 'B')).toEqual({ x: [12, 32], y: [3, 5] });
    expect(lg(r.regal!, ctx, 'P')!.x).toEqual([33, 36]);
    expect(auf(r.regal!, 'B')).toBe('A');
  });

  it('[REQ-141/AK-3] Ausweichrichtung nach der Mitte der Ausdehnung: Ziel rechts der Stapelmitte → Stapel weicht nach links', () => {
    const b = lege(S0(), 'Q', 0, 0, 'ruecken'); // Q 0–3 links
    // D 31,5–35,5: Zielpunkt rechts neben dem Stapel (nicht darüber), überschneidet A (10–32)
    const r = L.zielPlanen(b, greifL('D', 'ruecken'), { brettId: b.bretter[0].id, mitteCm: 33.5, hoeheCm: 20 }, ctx);
    expect(r.fehler).toBeUndefined();
    expect(lg(r.regal!, ctx, 'A')!.x).toEqual([9.5, 31.5]);
    expect(lg(r.regal!, ctx, 'B')!.x).toEqual([10.5, 30.5]);
    expect(lg(r.regal!, ctx, 'Q')!.x).toEqual([0, 3]);
  });

  it('[REQ-141/AK-4] ↑: C 14–30 (3–5) auf A, B 11–31 (5–7) auf C; ↓: B 0–2, A 2–5, C 5–7', () => {
    const b = lege(S0(), 'C', 0, 14, 'liegend', 'B');
    const h = L.stapelUmsortieren(b, 'o-B', 'hoch', ctx);
    expect(lg(h.regal!, ctx, 'C')).toEqual({ x: [14, 30], y: [3, 5] });
    expect(lg(h.regal!, ctx, 'B')).toEqual({ x: [11, 31], y: [5, 7] });
    expect([auf(h.regal!, 'C'), auf(h.regal!, 'B')]).toEqual(['A', 'C']);
    const r = L.stapelUmsortieren(b, 'o-B', 'runter', ctx);
    expect(lg(r.regal!, ctx, 'B')).toEqual({ x: [11, 31], y: [0, 2] });
    expect(lg(r.regal!, ctx, 'A')).toEqual({ x: [10, 32], y: [2, 5] });
    expect(lg(r.regal!, ctx, 'C')).toEqual({ x: [14, 30], y: [5, 7] });
    expect([auf(r.regal!, 'B'), auf(r.regal!, 'A'), auf(r.regal!, 'C')]).toEqual([null, 'B', 'A']);
  });

  it('[REQ-141/AK-4] Enden: oberstes ↑ und unterstes ↓ ändern nichts', () => {
    const b = lege(S0(), 'C', 0, 14, 'liegend', 'B');
    expect(L.stapelUmsortieren(b, 'o-C', 'hoch', ctx).regal).toBeUndefined();
    expect(L.stapelUmsortieren(b, 'o-A', 'runter', ctx).regal).toBeUndefined();
    expect(L.stapelPosition(b, 'o-C')).toEqual({ index: 2, anzahl: 3 });
  });

  it('[REQ-141/AK-5] G ↓ unter A: A läge zu wenig auf → „umsortieren“, Regal unverändert', () => {
    const b = lege(lege(leer(), 'A', 0, 10), 'G', 0, 14, 'liegend', 'A');
    const vorher = JSON.stringify(b);
    expect(L.stapelUmsortieren(b, 'o-G', 'runter', ctx).fehler).toBe('umsortieren');
    expect(JSON.stringify(b)).toBe(vorher);
  });

  it('[REQ-141/AK-6] Entfernen: „Stapel“ alle Bücher, „Buch“ nur B', () => {
    const s = L.ausRegalNehmen(S0(), 'o-B', 'stapel', ctx);
    expect([...(s.buchIds ?? [])].sort()).toEqual(['A', 'B']);
    expect(s.regal!.objekte).toHaveLength(0);
    const e = L.ausRegalNehmen(S0(), 'o-B', 'buch', ctx);
    expect(e.buchIds).toEqual(['B']);
    expect(e.regal!.objekte.map((o) => o.buchId)).toEqual(['A']);
  });
});

describe('REQ-141 Stapel in der Bearbeitungsleiste – Oberfläche', () => {
  const grund = async (extra: Platz[] = []) => {
    const a = buch('A', [15, 22, 3]);
    const b = buch('B', [15, 20, 2]);
    const r = await aufbau({ plaetze: [[a, 1, 10, 'liegend'], [b, 1, 11, 'liegend', a], ...extra] });
    return { ...r, a, b };
  };

  it('[REQ-141/AK-1] Pille „Buch | Stapel“ bei B mit aktivem „Buch“; bei P (allein) keine Pille', async () => {
    const p = buch('P', [12, 19, 3]);
    const { b } = await grund([[p, 2, 5]]);
    await tippe(buchEl(b));
    expect(q('[data-stapel-zeile]')).not.toBeNull();
    expect(norm(q('[data-stapel-modus="buch"]')?.textContent)).toBe('Buch');
    expect(norm(q('[data-stapel-modus="stapel"]')?.textContent)).toBe('Stapel');
    expect(q('[data-stapel-modus="buch"]')).toHaveAttribute('aria-pressed', 'true');
    expect(q('[data-stapel-modus="stapel"]')).toHaveAttribute('aria-pressed', 'false');
    await tippe(buchEl(p));
    expect(q('[data-stapel-zeile]')).toBeNull();
    expect(q('[data-stapel-modus]')).toBeNull();
  });

  it('[REQ-141/AK-2] „Stapel“: A und B hervorgehoben; Stapel nach Brett 2 bei 40: A 29–51, B 30–50, Brett 1 leer; nach „Fertig“ gespeichert', async () => {
    const { w, a, b } = await grund();
    await tippe(buchEl(b));
    await tippe(q('[data-stapel-modus="stapel"]'));
    expect(buchEl(a)).toHaveAttribute('data-ausgewaehlt');
    expect(buchEl(b)).toHaveAttribute('data-ausgewaehlt');
    await greife(b, false);
    expect(q('[data-gegriffen]'), 'Stapel gegriffen').not.toBeNull();
    expect(Number(q('[data-gegriffen]')?.dataset.gegriffenStapel)).toBe(2);
    await ziehe(2, 40);
    expect(rahmen()).not.toBeNull();
    await loslassen();
    expect([brettVon(a), brettVon(b)]).toEqual([2, 2]);
    expect(pos(a)).toEqual({ x: [29, 51], y: [0, 3] });
    expect(pos(b)).toEqual({ x: [30, 50], y: [3, 5] });
    expect(alle('[data-brett-nr="1"] [data-regal-buch]')).toHaveLength(0);
    await tippe(q('[data-editor-fertig]'));
    await warte(80);
    const r = await gespeichert(w);
    expect(objekt(r, b)?.aufBuch).toBe(a.id);
    expect(objekt(r, a)?.xCm).toBeCloseTo(29, 2);
  });

  it('[REQ-141/AK-2] bei „Buch“ nimmt Greifen nur das Einzelbuch', async () => {
    const { a, b } = await grund();
    await greife(b);
    expect(q('[data-gegriffen]')?.dataset.gegriffenStapel).toBeUndefined();
    await ziehe(2, 40);
    await loslassen();
    expect(brettVon(b)).toBe(2);
    expect(brettVon(a)).toBe(1);
  });

  it('[REQ-141/AK-3] D vor dem Stapel: Rahmen 7–11, A 11–33, B 12–32, P 33–36; bleibt nach dem Loslassen', async () => {
    const p = buch('P', [12, 19, 3]);
    const d = buch('D', [12, 19, 4]);
    const { a, b } = await grund([[p, 1, 32], [d, 2, 40]]);
    await greife(d);
    await ziehe(1, 9);
    expect(rahmenPos()?.x).toEqual([7, 11]);
    expect(pos(a)!.x).toEqual([11, 33]);
    expect(pos(b)!.x).toEqual([12, 32]);
    expect(pos(p)!.x).toEqual([33, 36]);
    await loslassen();
    expect(pos(d)!.x).toEqual([7, 11]);
    expect(pos(a)).toEqual({ x: [11, 33], y: [0, 3] });
    expect(pos(b)).toEqual({ x: [12, 32], y: [3, 5] });
    expect(pos(p)!.x).toEqual([33, 36]);
  });

  it('[REQ-141/AK-4] ↑ und ↓ bei B; oberstes: ↑ gesperrt, unterstes: ↓ gesperrt', async () => {
    const a = buch('A', [15, 22, 3]);
    const b = buch('B', [15, 20, 2]);
    const c = buch('C', [12, 16, 2]);
    await aufbau({ plaetze: [[a, 1, 10, 'liegend'], [b, 1, 11, 'liegend', a], [c, 1, 14, 'liegend', b]] });
    await tippe(buchEl(b));
    expect(q('[data-stapel-hoch]')).not.toBeDisabled();
    expect(q('[data-stapel-runter]')).not.toBeDisabled();
    await tippe(q('[data-stapel-hoch]'));
    expect(pos(c)).toEqual({ x: [14, 30], y: [3, 5] });
    expect(pos(b)).toEqual({ x: [11, 31], y: [5, 7] });
    expect(q('[data-stapel-hoch]')).toBeDisabled(); // B ist jetzt oben
    await tippe(q('[data-auswahl-verwerfen]')); // „✕“ setzt zurück
    expect(pos(b)).toEqual({ x: [11, 31], y: [3, 5] });
    expect(pos(c)).toEqual({ x: [14, 30], y: [5, 7] });
    await tippe(buchEl(b));
    await tippe(q('[data-stapel-runter]'));
    expect(pos(b)).toEqual({ x: [11, 31], y: [0, 2] });
    expect(pos(a)).toEqual({ x: [10, 32], y: [2, 5] });
    expect(pos(c)).toEqual({ x: [14, 30], y: [5, 7] });
    expect(q('[data-stapel-runter]')).toBeDisabled();
    await tippe(buchEl(c));
    expect(q('[data-stapel-hoch]')).toBeDisabled();
    expect(q('[data-stapel-runter]')).not.toBeDisabled();
  });

  it('[REQ-141/AK-5] G ↓: Hinweis „So lässt sich der Stapel nicht umsortieren“, A und G unverändert', async () => {
    const a = buch('A', [15, 22, 3]);
    const g = buch('G', [10, 14, 2]);
    await aufbau({ plaetze: [[a, 1, 10, 'liegend'], [g, 1, 14, 'liegend', a]] });
    await tippe(buchEl(g));
    await tippe(q('[data-stapel-runter]'));
    expect(hinweis()).toBe('So lässt sich der Stapel nicht umsortieren');
    expect(pos(a)).toEqual({ x: [10, 32], y: [0, 3] });
    expect(pos(g)).toEqual({ x: [14, 28], y: [3, 5] });
  });

  it('[REQ-141/AK-6] „Stapel“ + „Aus der Bibliothek entfernen“: A und B weder im Regal noch in der Liste (nach „Fertig“)', async () => {
    const { w, a, b, liste } = await grund();
    await tippe(buchEl(b));
    await tippe(q('[data-stapel-modus="stapel"]'));
    await tippe(reiter('mehr'));
    await tippe(q('[data-auswahl-entfernen]'));
    expect(buchEl(a)).toBeNull();
    expect(buchEl(b)).toBeNull();
    expect(norm(q('[data-regal-anzahl]')?.textContent)).toBe('0 Bücher');
    await tippe(q('[data-editor-fertig]'));
    await warte(80);
    const zug = (await w.listen.zugehoerigkeiten()).filter((z) => z.listeId === liste.id).map((z) => z.buchId);
    expect(zug).not.toContain(a.id);
    expect(zug).not.toContain(b.id);
  });

  it('[REQ-141/AK-6] bei „Buch“ wird nur B entfernt, A bleibt liegen', async () => {
    const { a, b } = await grund();
    await tippe(buchEl(b));
    await tippe(reiter('mehr'));
    await tippe(q('[data-auswahl-entfernen]'));
    expect(buchEl(b)).toBeNull();
    expect(pos(a)).toEqual({ x: [10, 32], y: [0, 3] });
    expect(norm(q('[data-regal-anzahl]')?.textContent)).toBe('1 Buch');
  });
});
