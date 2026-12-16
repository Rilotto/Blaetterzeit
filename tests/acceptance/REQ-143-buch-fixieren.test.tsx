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
 * Akzeptanztests REQ-143 – Buch fixieren: Eintrag im Reiter „Mehr“, Pin-Symbol nur im Editor, nicht greifbar,
 * weicht nicht aus, Wirkung im Stapel. Positionen in cm vom linken Brettende, Rücken vorn (Breite = Dicke).
 */
const T = { A: [15, 22, 3], F: [15, 22, 3], D: [15, 22, 4], B: [15, 20, 2], C: [12, 16, 2], Alpha: [15, 22, 3], X: [15, 22, 3] } satisfies M;
const ctx = kontext(T);

/** Gespeicherte Regale ohne das der Sammelbibliothek (REQ-162, seit 0.17.2 immer vorhanden). */
async function regaleOhneSammel(w: { listen: { listen(): Promise<{ id: string; sammel?: true }[]> }; regale: { regale(): Promise<RegalTyp[]> } }): Promise<RegalTyp[]> {
  const sammel = new Set((await w.listen.listen()).filter((l) => l.sammel).map((l) => l.id));
  return (await w.regale.regale()).filter((r) => !sammel.has(r.listeId));
}

describe('REQ-143 Fixieren – Logik', () => {
  it('[REQ-143/AK-1] fixierenUmschalten schaltet hin und zurück', () => {
    const r = L.fixierenUmschalten(lege(leer(), 'A', 0, 10, 'ruecken'), 'o-A');
    expect(r.objekte[0].fixiert).toBe(true);
    expect(L.fixierenUmschalten(r, 'o-A').objekte[0].fixiert).toBe(false);
  });

  it('[REQ-143/AK-2] fixiertes Buch nicht greifbar; gelöst greifbar', () => {
    const r = lege(leer(), 'A', 0, 10, 'ruecken', undefined, true);
    expect(L.greifenPruefen(r, 'o-A')).toBe('fixiert');
    expect(L.greifenPruefen(L.fixierenUmschalten(r, 'o-A'), 'o-A')).toBeNull();
  });

  it('[REQ-143/AK-3] fixiertes F weicht nicht aus → „platz“; nicht fixiert: D 8–12, A 12–15, F 15–18', () => {
    const b = lege(lege(leer(), 'A', 0, 10, 'ruecken'), 'F', 0, 13, 'ruecken', undefined, true);
    const z = { brettId: b.bretter[0].id, mitteCm: 10, hoeheCm: 20 };
    expect(L.zielPlanen(b, greifL('D', 'ruecken'), z, ctx).fehler).toBe('platz');
    const r = L.zielPlanen(L.fixierenUmschalten(b, 'o-F'), greifL('D', 'ruecken'), z, ctx).regal!;
    expect([lg(r, ctx, 'D')!.x, lg(r, ctx, 'A')!.x, lg(r, ctx, 'F')!.x]).toEqual([[8, 12], [12, 15], [15, 18]]);
  });

  it('[REQ-143/AK-3] Kette endet vor dem fixierten Buch: reicht der Platz bis dorthin, gelingt das Ablegen ohne es zu bewegen', () => {
    const b = lege(lege(leer(), 'A', 0, 10, 'ruecken'), 'F', 0, 20, 'ruecken', undefined, true);
    const r = L.zielPlanen(b, greifL('D', 'ruecken'), { brettId: b.bretter[0].id, mitteCm: 10, hoeheCm: 20 }, ctx);
    expect(r.fehler).toBeUndefined();
    expect(lg(r.regal!, ctx, 'F')!.x).toEqual([20, 23]);
    expect(lg(r.regal!, ctx, 'A')!.x).toEqual([12, 15]);
  });

  it('[REQ-143/AK-3] Stapel mit fixiertem Buch weicht nicht aus', () => {
    const b = lege(lege(leer(), 'A', 0, 10), 'B', 0, 11, 'liegend', 'A', true);
    // D (4) bei 7–11 überschneidet den Stapel (10–32); er müsste nach rechts ausweichen, darf aber nicht
    const z = { brettId: b.bretter[0].id, mitteCm: 9, hoeheCm: 20 };
    expect(L.zielPlanen(b, greifL('D', 'ruecken'), z, ctx).fehler).toBe('platz');
    const r = L.zielPlanen(L.fixierenUmschalten(b, 'o-B'), greifL('D', 'ruecken'), z, ctx);
    expect(lg(r.regal!, ctx, 'A')!.x).toEqual([11, 33]);
  });

  it('[REQ-143/AK-5] Buch unter fixiertem: nicht greifen, nicht umsortieren, nicht entfernen; Stapel nicht greifen; fixiertes oben darf entfernt werden', () => {
    const b = lege(lege(leer(), 'A', 0, 10), 'B', 0, 11, 'liegend', 'A', true);
    expect(L.greifenPruefen(b, 'o-A')).toBe('fixiert');
    expect(L.greifenPruefen(b, 'o-A', 'stapel')).toBe('fixiert');
    expect(L.greifenPruefen(b, 'o-B', 'stapel')).toBe('fixiert');
    expect(L.stapelUmsortieren(b, 'o-A', 'hoch', ctx).fehler).toBe('fixiert');
    expect(L.stapelUmsortieren(b, 'o-B', 'runter', ctx).fehler).toBe('fixiert');
    expect(L.ausRegalNehmen(b, 'o-A', 'buch', ctx).fehler).toBe('fixiert');
    expect(L.herausnehmen(b, 'o-A', ctx).fehler).toBe('fixiert');
    expect(L.ausRegalNehmen(b, 'o-B', 'buch', ctx).regal!.objekte.map((o) => o.buchId)).toEqual(['A']);
  });

  it('[REQ-143/AK-5] mittelbar: fixiertes C liegt auf B auf A → A nicht greifbar', () => {
    const b = lege(lege(lege(leer(), 'A', 0, 10), 'B', 0, 11, 'liegend', 'A'), 'C', 0, 14, 'liegend', 'B', true);
    expect(L.greifenPruefen(b, 'o-A')).toBe('fixiert');
    expect(L.greifenPruefen(b, 'o-B')).toBe('fixiert');
  });

  it('[REQ-143/AK-5] Auslegung: auf ein fixiertes Buch darf man etwas legen', () => {
    const b = lege(leer(), 'A', 0, 10, 'liegend', undefined, true);
    const r = L.zielPlanen(b, greifL('B'), { brettId: b.bretter[0].id, mitteCm: 21, hoeheCm: 5 }, ctx);
    expect(auf(r.regal!, 'B')).toBe('A');
  });

  it('[REQ-143/AK-6] Lage eines fixierten Buches: Cover vorn 10–25, weiterhin fixiert', () => {
    const r = L.lageWechseln(lege(leer(), 'Alpha', 0, 10, 'ruecken', undefined, true), 'o-Alpha', 'cover', ctx).regal!;
    expect(lg(r, ctx, 'Alpha')!.x).toEqual([10, 25]);
    expect(r.objekte[0].fixiert).toBe(true);
  });

  it('[REQ-143] Auslegung: „Brett entfernen“ und Brett-↑↓ wirken auch auf fixierte Bücher', () => {
    const r0 = lege(leer(3), 'A', 1, 10, 'ruecken', undefined, true);
    expect(L.brettEntfernen(r0, r0.bretter[1].id).objekte).toHaveLength(0);
    const h = L.brettVerschieben(r0, r0.bretter[1].id, 'hoch').regal!;
    expect(h.bretter[0].id).toBe(r0.bretter[1].id);
    expect(h.objekte[0].brettId).toBe(r0.bretter[1].id);
  });
});

describe('REQ-143 Fixieren – Oberfläche', () => {
  it('[REQ-143/AK-1] „An seinem Platz fixieren“ → Pin, „Fixierung lösen“; nach „Fertig“ und Neustart fixiert, normale Ansicht ohne Pin', async () => {
    const alpha = buch('Alpha');
    const beta = buch('Beta');
    const { w } = await aufbau({ plaetze: [[alpha, 1, 10], [beta, 1, 30]] });
    await tippe(buchEl(alpha));
    await tippe(reiter('mehr'));
    const knoepfe = alle('[data-bearbeitungsleiste] button').map((b) => norm(b.textContent));
    expect(knoepfe.indexOf('An seinem Platz fixieren')).toBeGreaterThanOrEqual(0);
    expect(knoepfe.indexOf('An seinem Platz fixieren')).toBeLessThan(knoepfe.findIndex((t) => t.includes('Aus der Bibliothek entfernen')));
    await tippe(q('[data-fixieren]'));
    expect(buchEl(alpha)).toHaveAttribute('data-fixiert');
    expect(q('[data-pin]', buchEl(alpha)!)).not.toBeNull();
    expect(norm(q('[data-fixieren]')?.textContent)).toBe('Fixierung lösen');
    expect(q('[data-pin]', buchEl(beta)!)).toBeNull();
    await tippe(q('[data-auswahl-sichern]'));
    await tippe(q('[data-editor-fertig]'));
    await warte(80);
    expect(q('[data-pin]')).toBeNull();
    expect(objekt(await gespeichert(w), alpha)?.fixiert).toBe(true);
    await neustart();
    expect(q('[data-pin]')).toBeNull();
    await editor();
    expect(q('[data-pin]', buchEl(alpha)!)).not.toBeNull();
  });

  it('[REQ-143/AK-1] „✕“ der Bearbeitungsleiste setzt das Fixieren zurück', async () => {
    const alpha = buch('Alpha');
    await aufbau({ plaetze: [[alpha, 1, 10]] });
    await tippe(buchEl(alpha));
    await tippe(reiter('mehr'));
    await tippe(q('[data-fixieren]'));
    await tippe(q('[data-auswahl-verwerfen]'));
    expect(buchEl(alpha)).not.toHaveAttribute('data-fixiert');
  });

  it('[REQ-143/AK-2] fixiertes Alpha: Greifen zeigt „Dieses Buch ist fixiert“, Alpha bleibt', async () => {
    const alpha = buch('Alpha');
    await aufbau({ plaetze: [[alpha, 1, 10, 'ruecken', undefined, true]] });
    await greife(alpha, false);
    await zieheXY(250, 400);
    expect(q('[data-gegriffen]')).toBeNull();
    expect(hinweis()).toBe('Dieses Buch ist fixiert');
    await loslassen();
    expect(Number(buchEl(alpha)!.dataset.xCm)).toBeCloseTo(10, 2);
    expect(brettVon(alpha)).toBe(1);
  });

  it('[REQ-143/AK-3] fixiertes F: kein Rahmen, „Auf diesem Brett ist nicht genug Platz“, A und F unverändert', async () => {
    const a = buch('A');
    const f = buch('F');
    const d = buch('D', [15, 22, 4]);
    await aufbau({ plaetze: [[a, 1, 10], [f, 1, 13, 'ruecken', undefined, true], [d, 2, 40]] });
    await greife(d);
    await ziehe(1, 10);
    expect(rahmen()).toBeNull();
    expect(Number(buchEl(a)!.dataset.xCm)).toBeCloseTo(10, 2);
    await loslassen();
    expect(hinweis()).toBe('Auf diesem Brett ist nicht genug Platz');
    expect(Number(buchEl(a)!.dataset.xCm)).toBeCloseTo(10, 2);
    expect(Number(buchEl(f)!.dataset.xCm)).toBeCloseTo(13, 2);
    expect(brettVon(d)).toBe(2);
  });

  it('[REQ-143/AK-3] F nicht fixiert: D 8–12, A 12–15, F 15–18', async () => {
    const a = buch('A');
    const f = buch('F');
    const d = buch('D', [15, 22, 4]);
    await aufbau({ plaetze: [[a, 1, 10], [f, 1, 13], [d, 2, 40]] });
    await greife(d);
    await ziehe(1, 10);
    await loslassen();
    expect([pos(d)!.x, pos(a)!.x, pos(f)!.x]).toEqual([[8, 12], [12, 15], [15, 18]]);
  });

  it('[REQ-143/AK-4] „Fixierung lösen“: Pin weg, Alpha lässt sich greifen und verschieben', async () => {
    const alpha = buch('Alpha');
    await aufbau({ plaetze: [[alpha, 1, 10, 'ruecken', undefined, true]] });
    await tippe(buchEl(alpha));
    await tippe(reiter('mehr'));
    expect(norm(q('[data-fixieren]')?.textContent)).toBe('Fixierung lösen');
    await tippe(q('[data-fixieren]'));
    expect(q('[data-pin]')).toBeNull();
    expect(buchEl(alpha)).not.toHaveAttribute('data-fixiert');
    await greife(alpha);
    await ziehe(2, 30);
    await loslassen();
    expect(brettVon(alpha)).toBe(2);
  });

  it('[REQ-143/AK-5] fixiertes B auf A: A greifen, ↑, Entfernen → „Dieses Buch ist fixiert“, nichts ändert sich; „Stapel“ nicht greifbar', async () => {
    const a = buch('A', [15, 22, 3]);
    const b = buch('B', [15, 20, 2]);
    await aufbau({ plaetze: [[a, 1, 10, 'liegend'], [b, 1, 11, 'liegend', a, true]] });
    await greife(a, false);
    expect(q('[data-gegriffen]')).toBeNull();
    expect(hinweis()).toBe('Dieses Buch ist fixiert');
    await loslassen();
    expect(pos(b)).toEqual({ x: [11, 31], y: [3, 5] });
    await tippe(q('[data-stapel-hoch]'));
    expect(hinweis()).toBe('Dieses Buch ist fixiert');
    expect(pos(a)).toEqual({ x: [10, 32], y: [0, 3] });
    expect(pos(b)).toEqual({ x: [11, 31], y: [3, 5] });
    await tippe(reiter('mehr'));
    await tippe(q('[data-auswahl-entfernen]'));
    expect(hinweis()).toBe('Dieses Buch ist fixiert');
    expect(buchEl(a)).not.toBeNull();
    expect(pos(b)).toEqual({ x: [11, 31], y: [3, 5] });
    await tippe(q('[data-stapel-modus="stapel"]'));
    await greife(a, false);
    expect(q('[data-gegriffen]')).toBeNull();
    expect(hinweis()).toBe('Dieses Buch ist fixiert');
    await loslassen();
  });

  it('[REQ-143/AK-6] fixiertes Alpha „Cover vorn“: 10–25, weiterhin fixiert', async () => {
    const alpha = buch('Alpha');
    await aufbau({ plaetze: [[alpha, 1, 10, 'ruecken', undefined, true]] });
    await tippe(buchEl(alpha));
    await tippe(lageKnopf('cover'));
    expect(pos(alpha)!.x).toEqual([10, 25]);
    expect(buchEl(alpha)).toHaveAttribute('data-fixiert');
  });
});
