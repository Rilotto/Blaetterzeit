import type { Regal as RegalTyp } from '@/domain/regal';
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
  return (await regaleOhneSammel(w))[0];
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
 * Akzeptanztests REQ-144 – Bretter komplett: einfügen, ↑ ↓, benennen, sperren/entsperren, „+ Brett hinzufügen“,
 * „− Leere entfernen“, gesperrte Bretter beim Ziehen, Bearbeiten und automatischen Platzieren.
 */
const T = { Alpha: [15, 22, 3], Beta: [15, 22, 3], Gamma: [15, 22, 4] } satisfies M;
const ctx = kontext(T);
const brettId = (nr: number) => q(`[data-brett-nr="${nr}"]`)!.dataset.brett!;
const bretterTool = () => tippe(q('[data-werkzeug="bretter"]'));
const bretterReihenfolge = () => alle('[data-brett]').map((e) => e.dataset.brett);
async function benenne(nr: number, name: string) {
  const id = brettId(nr);
  await tippe(q(`[data-brett-name="${id}"]`));
  const feld = q(`[data-brett-name-eingabe="${id}"]`) as HTMLInputElement;
  expect(feld).not.toBeNull();
  await act(async () => {
    fireEvent.change(feld, { target: { value: name } });
    fireEvent.keyDown(feld, { key: 'Enter' });
    await schlaf(20);
  });
}

/** Gespeicherte Regale ohne das der Sammelbibliothek (REQ-162, seit 0.17.2 immer vorhanden). */
async function regaleOhneSammel(w: { listen: { listen(): Promise<{ id: string; sammel?: true }[]> }; regale: { regale(): Promise<RegalTyp[]> } }): Promise<RegalTyp[]> {
  const sammel = new Set((await w.listen.listen()).filter((l) => l.sammel).map((l) => l.id));
  return (await w.regale.regale()).filter((r) => !sammel.has(r.listeId));
}

describe('REQ-144 Bretter komplett – Logik', () => {
  it('[REQ-144/AK-1] brettEinfuegen: neues leeres Brett direkt darunter, Bücher wandern mit ihrem Brett', () => {
    const r0 = lege(leer(3), 'Gamma', 2, 5, 'ruecken');
    const r = L.brettEinfuegen(r0, r0.bretter[1].id, 'neu');
    expect(r.bretter.map((b) => b.id)).toEqual([r0.bretter[0].id, r0.bretter[1].id, 'neu', r0.bretter[2].id]);
    expect(r.objekte[0]).toMatchObject({ brettId: r0.bretter[2].id, xCm: 5 });
    expect(r.bretter[2]).toMatchObject({ name: '', gesperrt: false });
  });

  it('[REQ-144/AK-2] brettVerschieben tauscht, Bücher behalten ihre Positionen; Ränder ändern nichts', () => {
    const r0 = lege(lege(leer(3), 'Beta', 0, 5, 'ruecken'), 'Alpha', 1, 20, 'ruecken');
    const r = L.brettVerschieben(r0, r0.bretter[1].id, 'hoch').regal!;
    expect(r.bretter.map((b) => b.id)).toEqual([r0.bretter[1].id, r0.bretter[0].id, r0.bretter[2].id]);
    expect(r.objekte.find((o) => o.buchId === 'Alpha')).toMatchObject({ brettId: r0.bretter[1].id, xCm: 20 });
    expect(L.brettVerschieben(r0, r0.bretter[0].id, 'hoch').regal!.bretter.map((b) => b.id)).toEqual(r0.bretter.map((b) => b.id));
    expect(L.brettVerschieben(r0, r0.bretter[2].id, 'runter').regal!.bretter.map((b) => b.id)).toEqual(r0.bretter.map((b) => b.id));
  });

  it('[REQ-144/AK-3] brettBenennen; leerer Name entfernt', () => {
    const r0 = leer();
    const r = L.brettBenennen(r0, r0.bretter[0].id, 'Fantasy');
    expect(r.bretter[0].name).toBe('Fantasy');
    expect(L.brettBenennen(r, r0.bretter[0].id, '').bretter[0].name).toBe('');
  });

  it('[REQ-144/AK-4] Ziel auf gesperrtem Brett → „gesperrt“, Vorrang vor anderen Hinweisen (auch zu hoch/Rand)', () => {
    const r = leer();
    const g = L.brettSperren(r, r.bretter[0].id, true);
    expect(L.zielPlanen(g, greifL('Alpha', 'ruecken'), { brettId: g.bretter[0].id, mitteCm: 40, hoeheCm: 5 }, ctx).fehler).toBe('gesperrt');
    const zuHoch = kontext({ ...T, Alpha: [15, 40, 3] });
    expect(L.zielPlanen(g, greifL('Alpha', 'ruecken'), { brettId: g.bretter[0].id, mitteCm: 63, hoeheCm: 5 }, zuHoch).fehler).toBe('gesperrt');
  });

  it('[REQ-144/AK-5] gesperrtes Brett: nicht greifen, Lage, Maße, Umsortieren, Entfernen → „gesperrt“; kein „Brett entfernen“', () => {
    const r0 = lege(leer(), 'Beta', 0, 10, 'ruecken');
    const r = L.brettSperren(r0, r0.bretter[0].id, true);
    expect(L.greifenPruefen(r, 'o-Beta')).toBe('gesperrt');
    expect(L.lageWechseln(r, 'o-Beta', 'cover', ctx).fehler).toBe('gesperrt');
    expect(L.massePruefenOhneVerschieben(r, 'o-Beta', ctx)).toBe('gesperrt');
    expect(L.ausRegalNehmen(r, 'o-Beta', 'buch', ctx).fehler).toBe('gesperrt');
    expect(L.ausRegalNehmen(r, 'o-Beta', 'stapel', ctx).fehler).toBe('gesperrt');
    expect(L.brettEntfernbar(r, r.bretter[0].id)).toBe(false);
    expect(L.brettEntfernen(r, r.bretter[0].id).bretter).toHaveLength(2);
  });

  it('[REQ-144/AK-6] gesperrtes Brett weicht nicht aus: Tausch mit ihm → „gesperrt“; Einfügen/Entfernen an anderen verschiebt es mit', () => {
    const r0 = leer(3);
    const r = L.brettSperren(r0, r0.bretter[0].id, true);
    expect(L.brettVerschieben(r, r.bretter[1].id, 'hoch').fehler).toBe('gesperrt');
    const r3 = L.brettSperren(r, r.bretter[2].id, true);
    expect(L.brettVerschieben(r3, r3.bretter[1].id, 'runter').fehler).toBe('gesperrt');
    const mitte = L.brettSperren(r0, r0.bretter[1].id, true);
    const e = L.brettEinfuegen(mitte, mitte.bretter[0].id, 'neu');
    expect(e.bretter.map((b) => b.id)).toEqual([mitte.bretter[0].id, 'neu', mitte.bretter[1].id, mitte.bretter[2].id]);
    expect(e.bretter[2].gesperrt).toBe(true);
  });

  it('[REQ-144/AK-7] entsperren: wieder ablegen und greifen', () => {
    const r0 = lege(leer(), 'Beta', 0, 10, 'ruecken');
    const r = L.brettSperren(L.brettSperren(r0, r0.bretter[0].id, true), r0.bretter[0].id, false);
    expect(L.greifenPruefen(r, 'o-Beta')).toBeNull();
    expect(L.zielPlanen(r, greifL('Alpha', 'ruecken'), { brettId: r.bretter[0].id, mitteCm: 40, hoeheCm: 5 }, ctx).fehler).toBeUndefined();
  });

  it('[REQ-144/AK-8] automatisch platzieren: Brett 2 gesperrt → Gamma 60,4–64,4 auf Brett 1; alle gesperrt → neues drittes Brett', () => {
    const r0 = leer(2);
    const p = L.automatischPlatzieren(L.brettSperren(r0, r0.bretter[1].id, true), ['Gamma'], ctx, () => 'neu');
    expect(p.regal.objekte[0]).toMatchObject({ brettId: r0.bretter[0].id, lage: 'ruecken' });
    expect(p.regal.objekte[0].xCm).toBeCloseTo(60.4, 1);
    const beide = L.brettSperren(L.brettSperren(r0, r0.bretter[0].id, true), r0.bretter[1].id, true);
    let n = 0;
    const p2 = L.automatischPlatzieren(beide, ['Gamma'], ctx, () => `neu${n++}`);
    expect(p2.regal.bretter).toHaveLength(3);
    expect(p2.regal.bretter[2].gesperrt).toBe(false);
    expect(p2.regal.objekte[0].brettId).toBe(p2.regal.bretter[2].id);
    expect(p2.regal.objekte[0].xCm).toBeCloseTo(60.4, 1);
  });

  it('[REQ-144/AK-8] unterstes nicht gesperrtes Brett voll → neues Brett unter dem untersten (nicht gesperrt)', () => {
    let r0 = leer(2);
    r0 = L.brettSperren(r0, r0.bretter[1].id, true);
    for (let i = 0; i < 16; i++) lege(r0, `V${i}`, 0, i * 4, 'ruecken');
    const c = kontext({ ...T, ...Object.fromEntries(Array.from({ length: 16 }, (_, i) => [`V${i}`, [15, 22, 4]])) });
    const p = L.automatischPlatzieren(r0, ['Gamma'], c, () => 'neu');
    expect(p.regal.bretter.map((b) => b.id)).toEqual([r0.bretter[0].id, r0.bretter[1].id, 'neu']);
    expect(p.regal.objekte.find((o) => o.buchId === 'Gamma')!.brettId).toBe('neu');
  });

  it('[REQ-144/AK-9] „− Leere entfernen“: vier Bretter, 2 und 4 leer, 4 gesperrt → drei, gesperrtes bleibt; alle leer → eins; nichts zu tun → nicht bedienbar', () => {
    const r0 = lege(lege(leer(4), 'Alpha', 0, 5, 'ruecken'), 'Beta', 2, 5, 'ruecken');
    const r1 = L.brettSperren(r0, r0.bretter[3].id, true);
    expect(L.leereEntfernbar(r1)).toBe(true);
    const r = L.leereEntfernen(r1);
    expect(r.bretter.map((b) => b.id)).toEqual([r0.bretter[0].id, r0.bretter[2].id, r0.bretter[3].id]);
    expect(L.leereEntfernbar(r)).toBe(false);
    const h = L.brettHinzufuegen(r, 'neu');
    expect(h.bretter.map((b) => b.id).at(-1)).toBe('neu');
    const drei = leer(3);
    const e = L.leereEntfernen(drei);
    expect(e.bretter.map((b) => b.id)).toEqual([drei.bretter[0].id]);
    expect(L.leereEntfernbar(e)).toBe(false);
  });
});

describe('REQ-144 Bretter komplett – Oberfläche', () => {
  it('[REQ-144/AK-1] „Brett einfügen“ bei Brett 2: vier Bretter, Brett 3 leer, Gamma auf Brett 4 an seiner Position', async () => {
    const gamma = buch('Gamma', [15, 22, 4]);
    await aufbau({ bretter: 3, plaetze: [[gamma, 3, 25]] });
    await bretterTool();
    await tippe(q(`[data-brett-einfuegen="${brettId(2)}"]`));
    expect(alle('[data-brett]')).toHaveLength(4);
    expect(alle('[data-brett-nr="3"] [data-regal-buch]')).toHaveLength(0);
    expect(brettVon(gamma)).toBe(4);
    expect(Number(buchEl(gamma)!.dataset.xCm)).toBeCloseTo(25, 2);
  });

  it('[REQ-144/AK-2] ↑ bei Brett 2 + „Fertig“: Alpha 20,0 auf Brett 1, Beta 5,0 auf Brett 2, auch nach Neustart; Ränder nicht bedienbar', async () => {
    const alpha = buch('Alpha');
    const beta = buch('Beta');
    await aufbau({ bretter: 3, plaetze: [[beta, 1, 5], [alpha, 2, 20]] });
    await bretterTool();
    expect(q(`[data-brett-hoch="${brettId(1)}"]`)).toBeDisabled();
    expect(q(`[data-brett-runter="${brettId(3)}"]`)).toBeDisabled();
    expect(q(`[data-brett-hoch="${brettId(2)}"]`)).not.toBeDisabled();
    await tippe(q(`[data-brett-hoch="${brettId(2)}"]`));
    expect([brettVon(alpha), brettVon(beta)]).toEqual([1, 2]);
    await tippe(q('[data-editor-fertig]'));
    await warte(80);
    await neustart();
    expect([brettVon(alpha), brettVon(beta)]).toEqual([1, 2]);
    expect(Number(buchEl(alpha)!.dataset.xCm)).toBeCloseTo(20, 2);
    expect(Number(buchEl(beta)!.dataset.xCm)).toBeCloseTo(5, 2);
  });

  it('[REQ-144/AK-3] „Fantasy“ + Enter + „Fertig“: Name am Brett 1 in normaler Ansicht und nach Neustart; leer → kein Name', async () => {
    const { w } = await aufbau({ bretter: 2 });
    await bretterTool();
    await benenne(1, 'Fantasy');
    expect(norm(q(`[data-brett-namensschild="${brettId(1)}"]`)?.textContent)).toBe('Fantasy');
    await tippe(q('[data-editor-fertig]'));
    await warte(80);
    expect(norm(q(`[data-brett-namensschild="${brettId(1)}"]`)?.textContent)).toBe('Fantasy');
    await neustart();
    expect(norm(q(`[data-brett-namensschild="${brettId(1)}"]`)?.textContent)).toBe('Fantasy');
    await editor();
    await bretterTool();
    await benenne(1, '');
    expect(q(`[data-brett-namensschild="${brettId(1)}"]`)).toBeNull();
    await tippe(q('[data-editor-fertig]'));
    await warte(80);
    expect((await regaleOhneSammel(w))[0].bretter[0].name).toBe('');
  });

  it('[REQ-144/AK-3] Tipp daneben (blur) übernimmt den Namen', async () => {
    await aufbau({ bretter: 2 });
    await bretterTool();
    const id = brettId(2);
    await tippe(q(`[data-brett-name="${id}"]`));
    const feld = q(`[data-brett-name-eingabe="${id}"]`)!;
    await act(async () => {
      fireEvent.change(feld, { target: { value: 'Krimi' } });
      fireEvent.blur(feld);
      await schlaf(20);
    });
    expect(norm(q(`[data-brett-namensschild="${id}"]`)?.textContent)).toBe('Krimi');
  });

  it('[REQ-144/AK-4] gesperrtes Brett 1: kein Rahmen, „Dieses Brett ist gesperrt“, Alpha zurück auf Brett 2; Brett 1 gekennzeichnet', async () => {
    const alpha = buch('Alpha');
    await aufbau({ bretter: 2, gesperrt: [1], plaetze: [[alpha, 2, 10]] });
    expect(q('[data-brett-nr="1"]')).toHaveAttribute('data-brett-gesperrt');
    expect(q('[data-brett-schloss]', q('[data-brett-nr="1"]')!)).not.toBeNull();
    expect(q('[data-brett-schloss]', q('[data-brett-nr="2"]')!)).toBeNull();
    await greife(alpha);
    await ziehe(1, 40);
    expect(rahmen()).toBeNull();
    await loslassen();
    expect(hinweis()).toBe('Dieses Brett ist gesperrt');
    expect(brettVon(alpha)).toBe(2);
    expect(Number(buchEl(alpha)!.dataset.xCm)).toBeCloseTo(10, 2);
  });

  it('[REQ-144/AK-4] in der normalen Ansicht keine sichtbare Sperre', async () => {
    await aufbau({ bretter: 2, gesperrt: [1] }, false);
    expect(q('[data-brett-schloss]')).toBeNull();
  });

  it('[REQ-144/AK-5] Beta auf gesperrtem Brett: Greifen, „Cover vorn“, Lineal, Entfernen → „Dieses Brett ist gesperrt“, nichts ändert sich; keine Brett-Knöpfe', async () => {
    const beta = buch('Beta');
    const { w } = await aufbau({ bretter: 3, gesperrt: [1], plaetze: [[beta, 1, 10]] });
    await greife(beta, false);
    expect(q('[data-gegriffen]')).toBeNull();
    expect(hinweis()).toBe('Dieses Brett ist gesperrt');
    await loslassen();
    expect(Number(buchEl(beta)!.dataset.xCm)).toBeCloseTo(10, 2);
    await tippe(lageKnopf('cover'));
    expect(hinweis()).toBe('Dieses Brett ist gesperrt');
    expect(buchEl(beta)!.dataset.lage).toBe('ruecken');
    await tippe(reiter('masse'));
    if (q('[data-lineal-skala]')) {
      await act(async () => {
        fireEvent.keyDown(q('[data-lineal-skala]')!, { key: 'ArrowRight' });
        await schlaf(30);
      });
      await warte(30);
      expect((await w.repo.get(beta.id))?.hoeheMm).toBe(220);
      expect(hinweis()).toBe('Dieses Brett ist gesperrt');
    }
    await tippe(reiter('mehr'));
    await tippe(q('[data-auswahl-entfernen]'));
    expect(hinweis()).toBe('Dieses Brett ist gesperrt');
    expect(buchEl(beta)).not.toBeNull();
    await tippe(q('[data-auswahl-verwerfen]'));
    await bretterTool();
    const id = brettId(1);
    expect(q(`[data-brett-entfernen="${id}"]`)).toBeNull();
    expect(q(`[data-brett-hoch="${id}"]`)).toBeNull();
    expect(q(`[data-brett-runter="${id}"]`)).toBeNull();
    expect(q(`[data-brett-sperren="${id}"]`)).toHaveAccessibleName('Entsperren');
    expect(q(`[data-brett-entfernen="${brettId(2)}"]`)).not.toBeNull();
  });

  it('[REQ-144/AK-6] ↑ bei Brett 2 unter gesperrtem Brett 1: „Dieses Brett ist gesperrt“, Reihenfolge bleibt', async () => {
    await aufbau({ bretter: 3, gesperrt: [1] });
    await bretterTool();
    const vorher = bretterReihenfolge();
    await tippe(q(`[data-brett-hoch="${brettId(2)}"]`));
    expect(hinweis()).toBe('Dieses Brett ist gesperrt');
    expect(bretterReihenfolge()).toEqual(vorher);
  });

  it('[REQ-144/AK-7] „Entsperren“: Kennzeichnung weg, ablegen auf und greifen von Brett 1 möglich', async () => {
    const alpha = buch('Alpha');
    const beta = buch('Beta');
    await aufbau({ bretter: 2, gesperrt: [1], plaetze: [[beta, 1, 10], [alpha, 2, 10]] });
    await bretterTool();
    expect(q(`[data-brett-sperren="${brettId(1)}"]`)).toHaveAccessibleName('Entsperren');
    await tippe(q(`[data-brett-sperren="${brettId(1)}"]`));
    expect(q(`[data-brett-sperren="${brettId(1)}"]`)).toHaveAccessibleName('Sperren');
    expect(q('[data-brett-nr="1"]')).not.toHaveAttribute('data-brett-gesperrt');
    await tippe(q('[data-werkzeug="hand"]') ?? q('[data-werkzeug]:not([data-werkzeug="bretter"])'));
    expect(q('[data-brett-schloss]')).toBeNull();
    await greife(alpha);
    await ziehe(1, 40);
    expect(rahmen()).not.toBeNull();
    await loslassen();
    expect(brettVon(alpha)).toBe(1);
    await greife(beta);
    await ziehe(2, 40);
    await loslassen();
    expect(brettVon(beta)).toBe(2);
  });

  it('[REQ-144/AK-8] Bücherauswahl: Brett 2 gesperrt, Gamma kommt mit Rücken vorn bei 60,4–64,4 auf Brett 1', async () => {
    const gamma = buch('Gamma', [15, 22, 4]);
    const w = await welt();
    await w.repo.save(gamma);
    await bibliothek(w, { bretter: 2, gesperrt: [2] });
    await zeige(w);
    await tippe(q('[data-kopf-plus]'));
    await vi.waitFor(() => expect(alle('[data-buecherauswahl-buch]').length).toBeGreaterThan(0), W);
    await tippe(q(`[data-buecherauswahl-buch="${gamma.id}"]`));
    await tippe(q('[data-buecherauswahl-hinzufuegen]'));
    expect(brettVon(gamma)).toBe(1);
    expect(buchEl(gamma)!.dataset.lage).toBe('ruecken');
    expect(pos(gamma)!.x).toEqual([60.4, 64.4]);
  });

  it('[REQ-144/AK-8] Bücherauswahl: beide Bretter gesperrt → drittes, nicht gesperrtes Brett mit Gamma ganz rechts', async () => {
    const gamma = buch('Gamma', [15, 22, 4]);
    const w = await welt();
    await w.repo.save(gamma);
    await bibliothek(w, { bretter: 2, gesperrt: [1, 2] });
    await zeige(w);
    await tippe(q('[data-kopf-plus]'));
    await vi.waitFor(() => expect(alle('[data-buecherauswahl-buch]').length).toBeGreaterThan(0), W);
    await tippe(q(`[data-buecherauswahl-buch="${gamma.id}"]`));
    await tippe(q('[data-buecherauswahl-hinzufuegen]'));
    expect(alle('[data-brett]')).toHaveLength(3);
    expect(brettVon(gamma)).toBe(3);
    expect(q('[data-brett-nr="3"]')).not.toHaveAttribute('data-brett-gesperrt');
    expect(pos(gamma)!.x).toEqual([60.4, 64.4]);
  });

  it('[REQ-144/AK-9] „− Leere entfernen“ lässt das leere gesperrte Brett stehen; „+ Brett hinzufügen“ hängt ein leeres an', async () => {
    const alpha = buch('Alpha');
    const beta = buch('Beta');
    await aufbau({ bretter: 4, gesperrt: [4], plaetze: [[alpha, 1, 5], [beta, 3, 5]] });
    await bretterTool();
    const gesperrt = brettId(4);
    expect(norm(q('[data-leere-entfernen]')?.textContent)).toContain('Leere entfernen');
    expect(norm(q('[data-bretter-hinzufuegen]')?.textContent)).toContain('Brett hinzufügen');
    expect(q('[data-brettabstand-regler]')).not.toBeNull();
    await tippe(q('[data-leere-entfernen]'));
    expect(alle('[data-brett]')).toHaveLength(3);
    expect(bretterReihenfolge()).toContain(gesperrt);
    expect([brettVon(alpha), brettVon(beta)]).toEqual([1, 2]);
    expect(q('[data-leere-entfernen]')).toBeDisabled();
    await tippe(q('[data-bretter-hinzufuegen]'));
    expect(alle('[data-brett]')).toHaveLength(4);
    expect(alle('[data-brett-nr="4"] [data-regal-buch]')).toHaveLength(0);
    expect(q('[data-brett-nr="4"]')).not.toHaveAttribute('data-brett-gesperrt');
  });

  it('[REQ-144/AK-9] drei leere, nicht gesperrte Bretter → genau ein Brett', async () => {
    await aufbau({ bretter: 3 });
    await bretterTool();
    await tippe(q('[data-leere-entfernen]'));
    expect(alle('[data-brett]')).toHaveLength(1);
  });

  it('[REQ-144] Bretteränderungen sind Entwurf: Editor-„✕“ + „Verwerfen“ stellt Name, Sperre und Reihenfolge wieder her', async () => {
    const { w } = await aufbau({ bretter: 3 });
    await bretterTool();
    const vorher = bretterReihenfolge();
    await benenne(1, 'X');
    await tippe(q(`[data-brett-sperren="${brettId(3)}"]`));
    await tippe(q(`[data-brett-runter="${brettId(1)}"]`));
    await tippe(q('[data-editor-abbrechen]'));
    await tippe(q('[data-verwerfen]'));
    await warte(50);
    expect(bretterReihenfolge()).toEqual(vorher);
    const r = (await regaleOhneSammel(w))[0];
    expect(r.bretter.map((b) => [b.name, b.gesperrt])).toEqual([['', false], ['', false], ['', false]]);
  });
});
