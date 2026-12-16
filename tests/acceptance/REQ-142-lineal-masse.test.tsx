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
 * Akzeptanztests REQ-142 – Reiter „Maße“ mit Lineal, Speichern sofort über BookRepository.
 * „Alpha“ 15 × 22 × 3 (B × H × D), alle Maße hinterlegt, Brettabstand 30 cm, Brettbreite 64,4 cm.
 */
async function skala(dxPx: number) {
  const s = q('[data-lineal-skala]')!;
  await act(async () => {
    fireEvent.pointerDown(s, { clientX: 200, pointerId: 1 });
    fireEvent.pointerMove(s, { clientX: 200 + dxPx, pointerId: 1 });
    fireEvent.pointerUp(s, { clientX: 200 + dxPx, pointerId: 1 });
    await schlaf(30);
  });
}
async function taste(key: 'ArrowLeft' | 'ArrowRight', n = 1) {
  for (let i = 0; i < n; i++)
    await act(async () => {
      fireEvent.keyDown(q('[data-lineal-skala]')!, { key });
      await schlaf(5);
    });
  await warte(30);
}
/** Lineal auf `zielCm` stellen (Skala nach links = größer, 110 px je cm). */
async function stelle(vonCm: number, zielCm: number) {
  await skala(-(zielCm - vonCm) * 110);
  expect(norm(q('[data-lineal-wert]')?.textContent)).toBe(`${zielCm.toFixed(1).replace('.', ',')} cm`);
}
const wertText = () => norm(q('[data-lineal-wert]')?.textContent);
async function alphaMit(lage: Lage = 'ruecken', extra: Platz[] = [], f: Partial<Buch> = {}) {
  const alpha = buch('Alpha', [15, 22, 3], f);
  const r = await aufbau({ plaetze: [[alpha, 1, 10, lage], ...extra] });
  await tippe(buchEl(alpha));
  await tippe(reiter('masse'));
  return { ...r, alpha };
}

/** Gespeicherte Regale ohne das der Sammelbibliothek (REQ-162, seit 0.17.2 immer vorhanden). */
async function regaleOhneSammel(w: { listen: { listen(): Promise<{ id: string; sammel?: true }[]> }; regale: { regale(): Promise<RegalTyp[]> } }): Promise<RegalTyp[]> {
  const sammel = new Set((await w.listen.listen()).filter((l) => l.sammel).map((l) => l.id));
  return (await w.regale.regale()).filter((r) => !sammel.has(r.listeId));
}

describe('REQ-142 Lineal – Logik', () => {
  it('[REQ-142/AK-1] je Lage das sichtbare Maß (↕/↔)', () => {
    expect(['ruecken', 'schnitt', 'cover', 'liegend'].map((l) => [L.linealFeld(l as Lage, 'hoehe'), L.linealFeld(l as Lage, 'breite')])).toEqual([
      ['hoehe', 'dicke'],
      ['hoehe', 'dicke'],
      ['hoehe', 'breite'],
      ['dicke', 'hoehe'],
    ]);
  });

  it('[REQ-142/AK-2] Schritte 0,1 cm, Bereich 0,1–60,0', () => {
    expect(L.linealWert(22, -44)).toBe(22.4);
    expect(L.linealWert(22, -4)).toBe(22);
    expect(L.linealWert(22, -6)).toBe(22.1);
    expect(L.linealWert(1, 100000)).toBe(0.1);
    expect(L.linealWert(59, -100000)).toBe(60);
  });

  it('[REQ-142/AK-5] Auslegung SM: Prüfung verschiebt nie andere Objekte; Überschneidung → „masse“, passend → null', () => {
    const r = lege(lege(leer(), 'Alpha', 0, 10, 'ruecken'), 'Beta', 0, 13, 'ruecken');
    const vorher = JSON.stringify(r);
    const breiter = kontext({ Alpha: [15, 22, 3.5], Beta: [15, 22, 3] });
    expect(L.massePruefenOhneVerschieben(r, 'o-Alpha', breiter)).toBe('masse');
    expect(JSON.stringify(r)).toBe(vorher);
    const r2 = lege(lege(leer(), 'Alpha', 0, 10, 'ruecken'), 'Beta', 0, 14, 'ruecken');
    expect(L.massePruefenOhneVerschieben(r2, 'o-Alpha', breiter)).toBeNull();
    expect(L.massePruefenOhneVerschieben(r2, 'o-Alpha', kontext({ Alpha: [15, 27.1, 3], Beta: [15, 22, 3] }))).toBe('masse');
    expect(L.massePruefenOhneVerschieben(r2, 'o-Alpha', kontext({ Alpha: [15, 27, 3], Beta: [15, 22, 3] }))).toBeNull();
  });
});

describe('REQ-142 Lineal – Oberfläche', () => {
  it('[REQ-142/AK-1] Rücken vorn: ↕ aktiv „22,0 cm“, ↔ „3,0 cm“', async () => {
    await alphaMit('ruecken');
    expect(q('[data-lineal]')).not.toBeNull();
    expect(q('[data-lineal-achse="hoehe"]')).toHaveAttribute('aria-pressed', 'true');
    expect(wertText()).toBe('22,0 cm');
    await tippe(q('[data-lineal-achse="breite"]'));
    expect(q('[data-lineal-achse="breite"]')).toHaveAttribute('aria-pressed', 'true');
    expect(wertText()).toBe('3,0 cm');
  });

  it('[REQ-142/AK-1] Cover vorn ↔ „15,0 cm“, Schnitt vorn ↔ „3,0 cm“, liegend ↕ „3,0 cm“ / ↔ „22,0 cm“', async () => {
    for (const [lage, h, b] of [['cover', '22,0 cm', '15,0 cm'], ['schnitt', '22,0 cm', '3,0 cm'], ['liegend', '3,0 cm', '22,0 cm']] as const) {
      cleanup();
      await alphaMit(lage);
      expect(q('[data-lineal-achse="hoehe"]')).toHaveAttribute('aria-pressed', 'true');
      expect(wertText()).toBe(h);
      await tippe(q('[data-lineal-achse="breite"]'));
      expect(wertText()).toBe(b);
    }
  });

  it('[REQ-142/AK-2] Skala um 0,4 cm: „22,4 cm“, Alpha 132,2 dp hoch (± 1); kleinster Wert „0,1 cm“; Pfeiltasten ± 0,1', async () => {
    const { alpha } = await alphaMit();
    await skala(-44);
    expect(wertText()).toBe('22,4 cm');
    expect(Math.abs(px(buchEl(alpha)!.style.height) - 132.2)).toBeLessThanOrEqual(1);
    await taste('ArrowRight');
    expect(wertText()).toBe('22,5 cm');
    await taste('ArrowLeft', 2);
    expect(wertText()).toBe('22,3 cm');
    await skala(100000);
    expect(wertText()).toBe('0,1 cm');
    await taste('ArrowLeft');
    expect(wertText()).toBe('0,1 cm');
    expect(wertText()).toMatch(/^\d+,\d cm$/);
  });

  it('[REQ-142/AK-3] sofort gespeichert: Editor-„✕“ ohne Rückfrage, Höhe 22,4 cm auch nach Neustart', async () => {
    const { w, alpha } = await alphaMit();
    await stelle(22, 22.4);
    await warte(50);
    expect((await w.repo.get(alpha.id))?.hoeheMm).toBe(224);
    expect((await w.repo.get(alpha.id))?.breiteMm).toBe(150);
    expect((await w.repo.get(alpha.id))?.dickeMm).toBe(30);
    await tippe(q('[data-editor-abbrechen]'));
    expect(q('[data-rueckfrage-fenster="verwerfen"]')).toBeNull();
    expect(q('[data-bibliothek-regal]')!.dataset.editor).not.toBe('an');
    const w2 = await neustart();
    expect((await w2.repo.get(alpha.id))?.hoeheMm).toBe(224);
    expect(Math.abs(px(buchEl(alpha)!.style.height) - 22.4 * S)).toBeLessThanOrEqual(1);
  });

  it('[REQ-142/AK-3] anderes Buch verschoben und „Verwerfen“: die Höhe 22,4 cm bleibt', async () => {
    const gamma = buch('Gamma', [15, 20, 3]);
    const { w, alpha } = await alphaMit('ruecken', [[gamma, 2, 5]]);
    await stelle(22, 22.4);
    await tippe(q('[data-auswahl-sichern]'));
    await greife(gamma);
    await ziehe(2, 40);
    await loslassen();
    await tippe(q('[data-editor-abbrechen]'));
    expect(q('[data-rueckfrage-fenster="verwerfen"]')).not.toBeNull();
    await tippe(q('[data-verwerfen]'));
    await warte(50);
    expect((await w.repo.get(alpha.id))?.hoeheMm).toBe(224);
    expect(Number(buchEl(gamma)!.dataset.xCm)).toBeCloseTo(5, 2);
  });

  it('[REQ-142/AK-4] „✕“ der Bearbeitungsleiste setzt 22,4 → 22,0 zurück, gespeichert, auch nach Neustart', async () => {
    const { w, alpha } = await alphaMit();
    await stelle(22, 22.4);
    await warte(30);
    await tippe(q('[data-auswahl-verwerfen]'));
    await warte(50);
    expect((await w.repo.get(alpha.id))?.hoeheMm).toBe(220);
    expect(Math.abs(px(buchEl(alpha)!.style.height) - 22 * S)).toBeLessThanOrEqual(1);
    const w2 = await neustart();
    expect((await w2.repo.get(alpha.id))?.hoeheMm).toBe(220);
  });

  it('[REQ-142/AK-4] Taschenbuch ohne hinterlegte Maße: Höhe ändern, „✕“ → wieder keine Maße hinterlegt; ohne „✕“ nur die Höhe hinterlegt', async () => {
    const tb: Buch = { id: crypto.randomUUID(), titel: 'Taschenbuch', status: 'ungelesen' };
    const { w } = await aufbau({ plaetze: [[tb, 1, 10]] });
    await tippe(buchEl(tb));
    await tippe(reiter('masse'));
    const start = parseFloat(wertText().replace(',', '.'));
    await skala(-55);
    await warte(50);
    const geaendert = await w.repo.get(tb.id);
    expect(geaendert?.hoeheMm).toBe(Math.round((start + 0.5) * 10));
    expect(geaendert?.breiteMm).toBeUndefined();
    expect(geaendert?.dickeMm).toBeUndefined();
    await tippe(q('[data-auswahl-verwerfen]'));
    await warte(50);
    const zurueck = await w.repo.get(tb.id);
    expect(zurueck?.hoeheMm).toBeUndefined();
    expect(zurueck?.breiteMm).toBeUndefined();
    expect(zurueck?.dickeMm).toBeUndefined();
  });

  it('[REQ-142/AK-5] ↔ 3,0 → 3,5 bei Beta 13–16: Alpha 10,0–13,5, Beta unverändert, Hinweis, „Sichern“ gesperrt, 3,5 gespeichert', async () => {
    const beta = buch('Beta', [15, 22, 3]);
    const { w, alpha } = await alphaMit('ruecken', [[beta, 1, 13]]);
    await tippe(q('[data-lineal-achse="breite"]'));
    await stelle(3, 3.5);
    expect(pos(alpha)!.x).toEqual([10, 13.5]);
    expect(pos(beta)!.x).toEqual([13, 16]);
    expect(norm(q('[data-lineal-hinweis]')?.textContent)).toBe('Mit diesen Maßen passt das Buch hier nicht');
    expect(q('[data-auswahl-sichern]')).toBeDisabled();
    await warte(50);
    expect((await w.repo.get(alpha.id))?.dickeMm).toBe(35);
  });

  it('[REQ-142/AK-5] Beta bei 14–17: 3,5 passt, kein Hinweis, „Sichern“ bedienbar, Beta bleibt', async () => {
    const beta = buch('Beta', [15, 22, 3]);
    const { alpha } = await alphaMit('ruecken', [[beta, 1, 14]]);
    await tippe(q('[data-lineal-achse="breite"]'));
    await stelle(3, 3.5);
    expect(pos(alpha)!.x).toEqual([10, 13.5]);
    expect(pos(beta)!.x).toEqual([14, 17]);
    expect(q('[data-lineal-hinweis]')).toBeNull();
    expect(q('[data-auswahl-sichern]')).not.toBeDisabled();
    await tippe(q('[data-auswahl-sichern]'));
    expect(pos(beta)!.x).toEqual([14, 17]);
  });

  it('[REQ-142] Auslegung: aufliegende Bücher bleiben lückenlos auf der neuen Oberkante (liegend ↕ 3,0 → 4,0)', async () => {
    const b = buch('B', [15, 20, 2]);
    const alpha = buch('Alpha', [15, 22, 3]);
    await aufbau({ plaetze: [[alpha, 1, 10, 'liegend'], [b, 1, 11, 'liegend', alpha]] });
    await tippe(buchEl(alpha));
    await tippe(reiter('masse'));
    await stelle(3, 4);
    expect(pos(alpha)).toEqual({ x: [10, 32], y: [0, 4] });
    expect(pos(b)).toEqual({ x: [11, 31], y: [4, 6] });
  });

  it('[REQ-142/AK-6] ↕ 27,1: Hinweis, „Sichern“ und „Fertig“ gesperrt, 27,1 gespeichert; Auswahl anderer Bücher wirkungslos; 27,0 → wieder bedienbar', async () => {
    const gamma = buch('Gamma', [15, 20, 3]);
    const { w, alpha } = await alphaMit('ruecken', [[gamma, 2, 5]]);
    await stelle(22, 27.1);
    expect(norm(q('[data-lineal-hinweis]')?.textContent)).toBe('Mit diesen Maßen passt das Buch hier nicht');
    expect(q('[data-auswahl-sichern]')).toBeDisabled();
    expect(q('[data-editor-fertig]')).toBeDisabled();
    await warte(50);
    expect((await w.repo.get(alpha.id))?.hoeheMm).toBe(271);
    await tippe(buchEl(gamma));
    expect(buchEl(alpha)).toHaveAttribute('data-ausgewaehlt');
    expect(buchEl(gamma)).not.toHaveAttribute('data-ausgewaehlt');
    await taste('ArrowLeft');
    expect(wertText()).toBe('27,0 cm');
    expect(q('[data-auswahl-sichern]')).not.toBeDisabled();
    expect(q('[data-lineal-hinweis]')).toBeNull();
  });

  it('[REQ-142/AK-7] ↔ 3,0 → 3,4 → 3,6 und „✕“: kein Zuschnitt; 3,6 und „Sichern“: genau ein Zuschnitt mit 3,6 : 22,0', async () => {
    const { alpha } = await alphaMit();
    await tippe(q('[data-lineal-achse="breite"]'));
    await stelle(3, 3.4);
    await stelle(3.4, 3.6);
    await tippe(q('[data-auswahl-verwerfen]'));
    await warte(80);
    expect(zuschnitt.aufrufe).toHaveLength(0);
    await tippe(buchEl(alpha));
    await tippe(reiter('masse'));
    await tippe(q('[data-lineal-achse="breite"]'));
    await stelle(3, 3.4);
    await stelle(3.4, 3.6);
    await tippe(q('[data-auswahl-sichern]'));
    await warte(80);
    expect(zuschnitt.aufrufe).toHaveLength(1);
    expect(zuschnitt.aufrufe[0].neu).toMatchObject({ dickeMm: 36, hoeheMm: 220 });
    expect(zuschnitt.aufrufe[0].alt).toMatchObject({ dickeMm: 30 });
  });
});
