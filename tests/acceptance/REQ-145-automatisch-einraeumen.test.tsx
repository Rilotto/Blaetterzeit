/**
 * Akzeptanztests REQ-145 – Werkzeug „Funkeln“: Bücher automatisch einräumen. Abgeleitet aus dem REQ-Text (Sprint 16 Teil C).
 * Logik über die Fachfunktionen `sortieren`/`einraeumen`/`einraeumenHinweis` (@/bibliothek/einraeumen), Oberfläche über
 * BibliothekRegal mit den Repositories der App (fake-indexeddb, „Neustart“ = Module neu laden). data-Attribute des
 * Entwicklers: [data-einraeumen], [data-einraeumen-bereich], [data-einraeumen-sortierung], [data-einraeumen-zweites],
 * [data-einraeumen-gewaehlt], [data-editor-tipp], [data-hinweis]. Testhilfen: Props `zufall` und `farbanalyse`.
 * Bildschirmbreite 412 dp → Brettbreite 64,4 cm, Brettabstand 30 cm → Höhengrenze 27,0 cm.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { einraeumen, einraeumenHinweis, sortieren, type SortierDaten } from '@/bibliothek/einraeumen';
import type { RegalKontext } from '@/bibliothek/logik';
import type { Buch } from '@/domain/buch';
import type { Liste } from '@/domain/listen';
import type { Lage, Regal, RegalObjekt } from '@/domain/regal';
import type { BookRepository, EinstellungRepository, ImageStore, ListenRepository, RegalRepository } from '@/storage';
import { InMemoryImageStore } from '@/storage/InMemoryImageStore';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));

// ============================================================================ Logik
const BREITE = 64.4;
type M = [number, number, number];
/** Regal mit `n` Brettern b1…bn; `masse` je Buch-ID Breite × Höhe × Dicke (cm). */
function logikWelt(masse: Record<string, M>, n = 1, abstand = 30) {
  const r: Regal = {
    listeId: 'l',
    einstellungen: { brettabstandCm: abstand, wand: 'helles-holz', brett: 'schlicht' },
    bretter: Array.from({ length: n }, (_, i) => ({ id: `b${i + 1}`, name: '', gesperrt: false })),
    objekte: [],
  };
  const ctx: RegalKontext = {
    brettbreiteCm: BREITE,
    masse: (id) => {
      const [breite, hoehe, dicke] = masse[id];
      return { breite, hoehe, dicke };
    },
  };
  const stelle = (buchId: string, brett: number, x: number, lage: Lage = 'ruecken', o: { auf?: string; fix?: boolean } = {}): void => {
    const obj: RegalObjekt = { id: `o-${buchId}`, art: 'buch', buchId, brettId: `b${brett}`, xCm: x, lage, liegtAuf: o.auf ? `o-${o.auf}` : null, fixiert: !!o.fix };
    r.objekte.push(obj);
  };
  return { r, ctx, stelle };
}
const pos = (r: Regal, buchId: string) => {
  const o = r.objekte.find((q) => q.buchId === buchId);
  return o ? { brett: o.brettId, x: Number(o.xCm.toFixed(2)), lage: o.lage, auf: o.liegtAuf } : undefined;
};
const daten = (d: Record<string, Partial<SortierDaten>>) => (id: string): SortierDaten => ({ titel: id, hoehe: 20, ...d[id] });
/** „Nach Höhe“ mit „Dann nach … Titel“ über die echten Sortierdaten (Höhe aus den Maßen). */
const nachHoehe = (ctx: RegalKontext) => (ids: string[]) => sortieren(ids, 'hoehe', 'titel', (id) => ({ titel: id, hoehe: ctx.masse(id).hoehe }));
const nachTitel = (ids: string[]) => sortieren(ids, 'autor', 'titel', (id) => ({ titel: id, hoehe: 20 }));
function ok(e: ReturnType<typeof einraeumen>) {
  expect(e.fehler).toBeUndefined();
  return e as { regal: Regal; nichtAusgestellt: string[] };
}

// ============================================================================ Oberfläche (Kopf wie REQ-134)
const S = 5.9;
const LINKS = 16;
const OBEN = 100;
const UNTEN = 800;
const W = { timeout: 4000 };
const original = Element.prototype.getBoundingClientRect;
const originalScroll = Element.prototype.scrollIntoView;
const regalEl = () => document.querySelector<HTMLElement>('[data-regal]');
beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('IDBKeyRange', IDBKeyRange);
  vi.stubGlobal('innerWidth', 412);
  Element.prototype.scrollIntoView = vi.fn();
  Element.prototype.getBoundingClientRect = function (this: Element) {
    const el = this as HTMLElement;
    const nr = Number(el.dataset?.brettNr);
    const breite = window.innerWidth - 2 * LINKS;
    if (nr) {
      const h = 30 * S + 9;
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
  localStorage.clear();
});
type Komp = ComponentType<Record<string, unknown>>;
type Welt = { repo: BookRepository; listen: ListenRepository; regale: RegalRepository; einst: EinstellungRepository; Regal: Komp };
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
const buch = (titel: string, cm: M = [15, 22, 3], f: Partial<Buch> = {}): Buch => ({
  id: crypto.randomUUID(),
  titel,
  status: 'ungelesen',
  breiteMm: Math.round(cm[0] * 10),
  hoeheMm: Math.round(cm[1] * 10),
  dickeMm: Math.round(cm[2] * 10),
  ...f,
});
/** [Buch, Brett-Nr, x, Lage, liegt auf (Buch), fixiert] */
type Platz = [Buch, number, number, Lage?, Buch?, boolean?];
async function bibliothek(w: Welt, o: { bretter?: number; gesperrt?: number[]; plaetze?: Platz[]; nurListe?: Buch[] } = {}) {
  const liste: Liste = { id: crypto.randomUUID(), art: 'bibliothek', name: 'Zuhause' };
  await w.listen.listeSpeichern(liste);
  const bretter = Array.from({ length: o.bretter ?? 2 }, (_, i) => ({ id: crypto.randomUUID(), name: '', gesperrt: !!o.gesperrt?.includes(i + 1) }));
  const ids = new Map<string, string>();
  for (const [b] of o.plaetze ?? []) ids.set(b.id, crypto.randomUUID());
  const regal: Regal = {
    listeId: liste.id,
    einstellungen: { brettabstandCm: 30, wand: 'helles-holz', brett: 'walnuss' },
    bretter,
    objekte: (o.plaetze ?? []).map(([b, nr, x, lage, auf, fix]) => ({
      id: ids.get(b.id)!,
      art: 'buch' as const,
      buchId: b.id,
      brettId: bretter[nr - 1].id,
      xCm: x,
      lage: lage ?? 'ruecken',
      liegtAuf: auf ? ids.get(auf.id)! : null,
      fixiert: !!fix,
    })),
  };
  for (const b of [...(o.plaetze ?? []).map((p) => p[0]), ...(o.nurListe ?? [])]) {
    if (!(await w.repo.get(b.id))) await w.repo.save(b);
    await w.listen.zuordnen({ listeId: liste.id, buchId: b.id });
  }
  await w.regale.regalSpeichern(regal);
  await w.einst.speichern('bibliothekZuletzt', liste.id);
  return { liste, bretter };
}
let bildspeicher: ImageStore = new InMemoryImageStore();
async function zeige(w: Welt, props: Record<string, unknown> = {}) {
  const R = w.Regal;
  render(<R bildspeicher={bildspeicher} zufall={() => 0} {...props} />);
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
const lageVon = (b: Buch) => buchEl(b)?.dataset.lage;
const hinweis = () => norm(q('[data-hinweis]')?.textContent);
/** Titel der ausgestellten Bücher eines Bretts von links nach rechts. */
const reihe = (nr: number, buecher: Buch[]) =>
  buecher
    .filter((b) => buchEl(b) && brettVon(b) === nr)
    .sort((a, b) => xVon(a) - xVon(b))
    .map((b) => b.titel);
async function funkeln() {
  await tippe(q('[data-kopf-zauberstab]'));
  expect(q('[data-bibliothek-regal]')!.dataset.editor).toBe('an');
  await tippe(q('[data-werkzeug="funkeln"]'));
  expect(q('[data-einraeumen]')).not.toBeNull();
}
async function sortiere(id: string) {
  await tippe(q(`[data-einraeumen-sortierung="${id}"]`));
  await warte(30);
}

beforeEach(() => {
  bildspeicher = new InMemoryImageStore();
});

describe('REQ-145 Automatisch einräumen', () => {
  describe('AK-1 Einräumen-Leiste', () => {
    it('[REQ-145/AK-1] Hinweispille, Bereich „Ganze Bibliothek“ gewählt, „Dann nach … Titel“ gewählt, acht Sortierungen in Reihenfolge', async () => {
      const w = await welt();
      await bibliothek(w, { plaetze: [[buch('A'), 1, 0]] });
      await zeige(w);
      await funkeln();
      expect(norm(q('[data-editor-tipp]')?.textContent)).toBe('Ein Tippen, und die Bücher finden ihren Platz');
      expect(alle('[data-einraeumen-bereich]').map((e) => norm(e.textContent))).toEqual(['Ganze Bibliothek', 'Ein Brett']);
      expect(q('[data-einraeumen-bereich="alle"]')).toHaveAttribute('aria-pressed', 'true');
      expect(q('[data-einraeumen-bereich="brett"]')).toHaveAttribute('aria-pressed', 'false');
      expect(norm(q('[data-einraeumen]')?.textContent)).toContain('Dann nach …');
      expect(alle('[data-einraeumen-zweites]').map((e) => norm(e.textContent))).toEqual(['Titel', 'Saga-Reihenfolge', 'Höhe']);
      expect(q('[data-einraeumen-zweites="titel"]')).toHaveAttribute('aria-pressed', 'true');
      expect(alle('[data-einraeumen-sortierung]').map((e) => norm(e.textContent))).toEqual([
        'Nach Farbe',
        'Nach Höhe',
        'Nach Genre',
        'Nach Autor',
        'Vorname',
        'Nach Saga',
        'Saga umgekehrt',
        'Überrasch mich',
      ]);
      for (const e of alle('[data-einraeumen-sortierung]')) expect(e).toBeEnabled();
    });

    it('[REQ-145/AK-1] Leiste bleibt nach dem Einräumen offen, erneutes Einräumen möglich', async () => {
      const w = await welt();
      const a = buch('A', [15, 18, 2]);
      const b = buch('B', [15, 25, 3]);
      await bibliothek(w, { plaetze: [[a, 1, 0], [b, 1, 10]] });
      await zeige(w);
      await funkeln();
      await sortiere('hoehe');
      expect(q('[data-einraeumen]')).not.toBeNull();
      expect(reihe(1, [a, b])).toEqual(['B', 'A']);
      await sortiere('autor'); // ohne Autor → Titel
      expect(reihe(1, [a, b])).toEqual(['A', 'B']);
    });
  });

  describe('AK-2 Ganze Bibliothek nach Höhe, Rücken vorn, lückenlos', () => {
    it('[REQ-145/AK-2] Logik: B 0–4, A 4–7, C 7–9 auf Brett 1 mit Rücken vorn, Brett 2 leer, nichts übrig', () => {
      const { r, ctx, stelle } = logikWelt({ A: [15, 20, 3], B: [15, 25, 4], C: [12, 18, 2] }, 2);
      stelle('A', 1, 10, 'cover');
      stelle('B', 2, 30);
      stelle('C', 2, 40, 'liegend');
      const e = ok(einraeumen(r, null, nachHoehe(ctx), ctx));
      expect(['B', 'A', 'C'].map((id) => pos(e.regal, id))).toEqual([
        { brett: 'b1', x: 0, lage: 'ruecken', auf: null },
        { brett: 'b1', x: 4, lage: 'ruecken', auf: null },
        { brett: 'b1', x: 7, lage: 'ruecken', auf: null },
      ]);
      expect(e.regal.objekte.filter((o) => o.brettId === 'b2')).toHaveLength(0);
      expect(e.nichtAusgestellt).toEqual([]);
      expect(e.regal.bretter).toHaveLength(2);
    });

    it('[REQ-145/AK-2] Oberfläche: Tipp auf „Nach Höhe“ räumt sofort ein, kein Hinweis', async () => {
      const w = await welt();
      const A = buch('A', [15, 20, 3]);
      const B = buch('B', [15, 25, 4]);
      const C = buch('C', [12, 18, 2]);
      await bibliothek(w, { plaetze: [[A, 1, 10, 'cover'], [B, 2, 30], [C, 2, 40, 'liegend']] });
      await zeige(w);
      await funkeln();
      await sortiere('hoehe');
      expect([A, B, C].map((b) => [brettVon(b), xVon(b), lageVon(b)])).toEqual([
        [1, 4, 'ruecken'],
        [1, 0, 'ruecken'],
        [1, 7, 'ruecken'],
      ]);
      expect(reihe(2, [A, B, C])).toEqual([]);
      expect(hinweis()).toBe('');
    });
  });

  describe('AK-3 Sortierschlüssel Autor, Vorname, Genre', () => {
    it('[REQ-145/AK-3] Oberfläche: Autor → Zwei, Eins, Drei; Vorname → Eins, Zwei, Drei; Genre → Eins, Zwei, Drei', async () => {
      const w = await welt();
      const eins = buch('Eins', [15, 20, 2], { vorname: 'Anna', nachname: 'Zeller', genres: ['Fantasy'] });
      const zwei = buch('Zwei', [15, 20, 2], { vorname: 'Bernd', nachname: 'Adler', genres: ['Krimi'] });
      const drei = buch('Drei', [15, 20, 2]);
      const alleB = [eins, zwei, drei];
      await bibliothek(w, { plaetze: [[drei, 1, 0], [eins, 1, 10], [zwei, 1, 20]] });
      await zeige(w);
      await funkeln();
      await sortiere('autor');
      expect(reihe(1, alleB)).toEqual(['Zwei', 'Eins', 'Drei']);
      await sortiere('vorname');
      expect(reihe(1, alleB)).toEqual(['Eins', 'Zwei', 'Drei']);
      await sortiere('genre');
      expect(reihe(1, alleB)).toEqual(['Eins', 'Zwei', 'Drei']);
    });

    it('[REQ-145/AK-3] Grenzfälle: Nachname = letztes Wort, Groß-/Kleinschreibung egal, leerer Autor zählt als fehlend, erstes Genre zählt', () => {
      const q2 = daten({
        a: { vorname: 'Zora van der', nachname: 'berg' }, // Nachname „berg“
        b: { vorname: 'Anton', nachname: 'Brandt' }, // „Brandt“
        c: { vorname: '', nachname: ' ' }, // leer → zuletzt
        d: { vorname: 'Xaver', nachname: 'Adam' }, // „Adam“
      });
      expect(sortieren(['c', 'a', 'b', 'd'], 'autor', 'titel', q2)).toEqual(['d', 'a', 'b', 'c']);
      expect(sortieren(['c', 'a', 'b', 'd'], 'vorname', 'titel', q2)).toEqual(['b', 'd', 'a', 'c']);
      const g = daten({ x: { genre: 'krimi' }, y: { genre: 'Fantasy' }, z: {} });
      expect(sortieren(['z', 'x', 'y'], 'genre', 'titel', g)).toEqual(['y', 'x', 'z']);
    });

    it('[REQ-145/AK-3] Oberfläche: bei mehreren Genres zählt das erste', async () => {
      const w = await welt();
      const p = buch('P', [15, 20, 2], { genres: ['Thriller', 'Abenteuer'] });
      const o = buch('O', [15, 20, 2], { genres: ['Krimi'] });
      await bibliothek(w, { plaetze: [[p, 1, 0], [o, 1, 10]] });
      await zeige(w);
      await funkeln();
      await sortiere('genre');
      expect(reihe(1, [p, o])).toEqual(['O', 'P']);
    });
  });

  describe('AK-4 Saga und Saga umgekehrt', () => {
    it('[REQ-145/AK-4] Oberfläche: S1, S2, S3, Solo; umgekehrt S3, S2, S1, Solo', async () => {
      const w = await welt();
      const s1 = buch('S1', [15, 20, 2], { bandnummer: 1 });
      const s2 = buch('S2', [15, 20, 2], { bandnummer: 2 });
      const s3 = buch('S3', [15, 20, 2], { bandnummer: 3 });
      const solo = buch('Solo', [15, 20, 2]);
      await bibliothek(w, { plaetze: [[s2, 1, 0], [solo, 1, 5], [s3, 1, 10], [s1, 1, 15]] });
      const saga: Liste = { id: crypto.randomUUID(), art: 'saga', name: 'The Empyrean' };
      await w.listen.listeSpeichern(saga);
      for (const b of [s1, s2, s3]) await w.listen.zuordnen({ listeId: saga.id, buchId: b.id });
      await zeige(w);
      await funkeln();
      const bs = [s1, s2, s3, solo];
      await sortiere('saga');
      expect(reihe(1, bs)).toEqual(['S1', 'S2', 'S3', 'Solo']);
      await sortiere('saga-umgekehrt');
      expect(reihe(1, bs)).toEqual(['S3', 'S2', 'S1', 'Solo']);
    });

    it('[REQ-145/AK-4] Grenzfälle: Sagas A–Z, Bände ohne Nummer danach (auch umgekehrt), ohne Saga zuletzt', () => {
      const d = daten({
        z1: { saga: 'Zauber', band: 1 },
        a2: { saga: 'alpha', band: 2 },
        a1: { saga: 'Alpha', band: 1 },
        aX: { saga: 'Alpha' },
        solo: {},
      });
      expect(sortieren(['solo', 'aX', 'z1', 'a2', 'a1'], 'saga', 'titel', d)).toEqual(['a1', 'a2', 'aX', 'z1', 'solo']);
      expect(sortieren(['solo', 'aX', 'z1', 'a1', 'a2'], 'saga-umgekehrt', 'titel', d)).toEqual(['a2', 'a1', 'aX', 'z1', 'solo']);
    });

    it('[REQ-145/AK-4] Buch in mehreren Sagas: die erste nach A–Z zählt', async () => {
      const w = await welt();
      const x = buch('X', [15, 20, 2], { bandnummer: 1 });
      const y = buch('Y', [15, 20, 2], { bandnummer: 1 });
      await bibliothek(w, { plaetze: [[x, 1, 0], [y, 1, 10]] });
      const m: Liste = { id: crypto.randomUUID(), art: 'saga', name: 'Mitte' };
      const z: Liste = { id: crypto.randomUUID(), art: 'saga', name: 'Zett' };
      const a: Liste = { id: crypto.randomUUID(), art: 'saga', name: 'Anfang' };
      for (const l of [m, z, a]) await w.listen.listeSpeichern(l);
      await w.listen.zuordnen({ listeId: z.id, buchId: x.id });
      await w.listen.zuordnen({ listeId: a.id, buchId: x.id }); // X: „Anfang“
      await w.listen.zuordnen({ listeId: m.id, buchId: y.id }); // Y: „Mitte“
      await zeige(w);
      await funkeln();
      await sortiere('saga');
      expect(reihe(1, [x, y])).toEqual(['X', 'Y']);
    });
  });

  describe('AK-5 Nach Farbe', () => {
    it('[REQ-145/AK-5] Oberfläche: Rot, Gelb, Blau, Grau (Farbe aus dem Rückenfoto)', async () => {
      const w = await welt();
      const farben: Record<string, string> = { blau: '#2040c0', grau: '#808080', rot: '#c02020', gelb: '#e0c020' };
      const bs = ['Blau', 'Grau', 'Rot', 'Gelb'].map((t) => buch(t, [15, 20, 2]));
      for (const b of bs) await bildspeicher.put(b.id, 'ruecken', `data:${b.titel.toLowerCase()}`);
      await bibliothek(w, { plaetze: bs.map((b, i) => [b, 1, i * 5] as Platz) });
      await zeige(w, { farbanalyse: async (u: string) => farben[u.slice(5)] });
      await funkeln();
      await sortiere('farbe');
      expect(reihe(1, bs)).toEqual(['Rot', 'Gelb', 'Blau', 'Grau']);
    });

    it('[REQ-145/AK-5] Farbquelle: Rückenfoto vor Frontcover, sonst Frontcover', async () => {
      const w = await welt();
      const beide = buch('Beide', [15, 20, 2]); // Rücken blau, Cover rot → blau
      const cover = buch('Cover', [15, 20, 2]); // nur Cover gelb
      const rot = buch('Rot', [15, 20, 2]); // Rücken rot
      await bildspeicher.put(beide.id, 'ruecken', 'data:blau');
      await bildspeicher.put(beide.id, 'cover', 'data:rot');
      await bildspeicher.put(cover.id, 'cover', 'data:gelb');
      await bildspeicher.put(rot.id, 'ruecken', 'data:rot');
      const farben: Record<string, string> = { blau: '#2040c0', rot: '#c02020', gelb: '#e0c020' };
      await bibliothek(w, { plaetze: [[beide, 1, 0], [cover, 1, 10], [rot, 1, 20]] });
      await zeige(w, { farbanalyse: async (u: string) => farben[u.slice(5)] });
      await funkeln();
      await sortiere('farbe');
      expect(reihe(1, [beide, cover, rot])).toEqual(['Rot', 'Cover', 'Beide']);
    });

    it('[REQ-145/AK-5] Logik: Farbkreis Rot → Gelb → Grün → Blau → Violett, unbunt danach von hell nach dunkel', () => {
      const d = daten({
        violett: { farbe: '#7a1fd0' },
        schwarz: { farbe: '#111111' },
        gruen: { farbe: '#1fa040' },
        weiss: { farbe: '#fafafa' },
        rot: { farbe: '#d01f1f' },
        grau: { farbe: '#888888' },
        gelb: { farbe: '#e8d020' },
        blau: { farbe: '#1f40d0' },
      });
      expect(sortieren(['violett', 'schwarz', 'gruen', 'weiss', 'rot', 'grau', 'gelb', 'blau'], 'farbe', 'titel', d)).toEqual([
        'rot',
        'gelb',
        'gruen',
        'blau',
        'violett',
        'weiss',
        'grau',
        'schwarz',
      ]);
    });
  });

  describe('AK-6 „Dann nach …“', () => {
    it('[REQ-145/AK-6] Oberfläche: Genre + Titel → Alpha, Zeta; Genre + Höhe → Zeta, Alpha', async () => {
      const w = await welt();
      const zeta = buch('Zeta', [15, 24, 2], { genres: ['Fantasy'] });
      const alpha = buch('Alpha', [15, 20, 2], { genres: ['Fantasy'] });
      await bibliothek(w, { plaetze: [[zeta, 1, 0], [alpha, 1, 10]] });
      await zeige(w);
      await funkeln();
      await sortiere('genre');
      expect(reihe(1, [zeta, alpha])).toEqual(['Alpha', 'Zeta']);
      await tippe(q('[data-einraeumen-zweites="hoehe"]'));
      expect(q('[data-einraeumen-zweites="hoehe"]')).toHaveAttribute('aria-pressed', 'true');
      expect(q('[data-einraeumen-zweites="titel"]')).toHaveAttribute('aria-pressed', 'false');
      await sortiere('genre');
      expect(reihe(1, [zeta, alpha])).toEqual(['Zeta', 'Alpha']);
    });

    it('[REQ-145/AK-6] Logik: „Saga-Reihenfolge“ als zweites Kriterium; danach Titel A–Z ohne Groß-/Kleinschreibung', () => {
      const d = daten({
        b2: { genre: 'Fantasy', saga: 'Reihe', band: 2 },
        b1: { genre: 'Fantasy', saga: 'Reihe', band: 1 },
        ohne: { genre: 'Fantasy' },
        krimi: { genre: 'Krimi' },
      });
      expect(sortieren(['krimi', 'ohne', 'b2', 'b1'], 'genre', 'saga', d)).toEqual(['b1', 'b2', 'ohne', 'krimi']);
      const t = daten({ beta: { hoehe: 20 }, Alpha: { hoehe: 20 }, gamma: { hoehe: 20 } });
      expect(sortieren(['gamma', 'beta', 'Alpha'], 'hoehe', 'hoehe', t)).toEqual(['Alpha', 'beta', 'gamma']);
    });
  });

  describe('AK-7 Überrasch mich', () => {
    it('[REQ-145/AK-7] Oberfläche: zehn Bücher (Cover vorn, Stapel) stehen danach alle mit Rücken vorn, lückenlos ab Brett 1', async () => {
      const w = await welt();
      const bs = Array.from({ length: 10 }, (_, i) => buch(`B${i}`, [14, 20, 2 + (i % 3)]));
      const plaetze: Platz[] = [
        [bs[0], 1, 0, 'cover'],
        [bs[1], 1, 20],
        [bs[2], 1, 30, 'liegend'],
        [bs[3], 1, 30, 'liegend', bs[2]],
        [bs[4], 1, 30, 'liegend', bs[3]],
        [bs[5], 2, 0],
        [bs[6], 2, 10, 'cover'],
        [bs[7], 2, 30],
        [bs[8], 2, 40],
        [bs[9], 2, 50],
      ];
      await bibliothek(w, { plaetze });
      let n = 0;
      const folge = [0.7, 0.1, 0.9, 0.3, 0.5, 0.2, 0.8, 0.4, 0.6];
      await zeige(w, { zufall: () => folge[n++ % folge.length] });
      await funkeln();
      await sortiere('zufall');
      expect(bs.every((b) => buchEl(b) !== null)).toBe(true);
      expect(bs.every((b) => lageVon(b) === 'ruecken' && brettVon(b) === 1)).toBe(true);
      const sortiert = [...bs].sort((a, b) => xVon(a) - xVon(b));
      let x = 0;
      for (const b of sortiert) {
        expect(xVon(b)).toBeCloseTo(x, 2);
        x += b.dickeMm! / 10;
      }
      expect(hinweis()).toBe('');
    });

    it('[REQ-145/AK-7] Logik: Reihenfolge folgt dem vorgegebenen Zufallswert, ist eine Permutation, „Dann nach …“ wirkt nicht', () => {
      const ids = ['a', 'b', 'c', 'd', 'e', 'f'];
      const d = daten({ a: { hoehe: 30 }, b: { hoehe: 10 } });
      const quelle = (werte: number[]) => {
        let i = 0;
        return () => werte[i++ % werte.length];
      };
      const w1 = [0.1, 0.8, 0.3, 0.6, 0.95];
      const r1 = sortieren(ids, 'zufall', 'titel', d, quelle(w1));
      expect([...r1].sort()).toEqual(ids);
      expect(sortieren(ids, 'zufall', 'titel', d, quelle(w1))).toEqual(r1);
      expect(sortieren(ids, 'zufall', 'hoehe', d, quelle(w1))).toEqual(r1);
      expect(sortieren(ids, 'zufall', 'saga', d, quelle(w1))).toEqual(r1);
      const r2 = sortieren(ids, 'zufall', 'titel', d, quelle([0.99, 0.0, 0.5, 0.25, 0.75]));
      expect([...r2].sort()).toEqual(ids);
      expect(r2).not.toEqual(r1);
    });

    it('[REQ-145/AK-7] bei jedem Tipp neu: zweiter Tipp mit neuen Zufallswerten ergibt andere Reihenfolge', async () => {
      const w = await welt();
      const bs = Array.from({ length: 6 }, (_, i) => buch(`B${i}`, [14, 20, 2]));
      await bibliothek(w, { plaetze: bs.map((b, i) => [b, 1, i * 5] as Platz) });
      let n = 0;
      const folge = [0.13, 0.71, 0.42, 0.97, 0.05, 0.66, 0.31, 0.88, 0.22, 0.54, 0.79];
      await zeige(w, { zufall: () => folge[n++ % folge.length] });
      await funkeln();
      await sortiere('zufall');
      const erst = reihe(1, bs);
      await sortiere('zufall');
      const zweit = reihe(1, bs);
      expect([...erst].sort()).toEqual([...zweit].sort());
      expect(zweit).not.toEqual(erst);
    });
  });

  describe('AK-8 Stapel aufgelöst, fixierte Bücher bleiben stehen', () => {
    it('[REQ-145/AK-8] Logik: A 0–3, B 3–5, C 5–9, F unverändert 10–13, kein Buch liegt auf einem anderen', () => {
      const { r, ctx, stelle } = logikWelt({ A: [15, 22, 3], B: [14, 20, 2], F: [15, 22, 3], C: [15, 22, 4] });
      stelle('A', 1, 30, 'liegend');
      stelle('B', 1, 31, 'liegend', { auf: 'A' });
      stelle('F', 1, 10, 'ruecken', { fix: true });
      stelle('C', 1, 55);
      const e = ok(einraeumen(r, null, nachTitel, ctx));
      expect(['A', 'B', 'C', 'F'].map((id) => pos(e.regal, id))).toEqual([
        { brett: 'b1', x: 0, lage: 'ruecken', auf: null },
        { brett: 'b1', x: 3, lage: 'ruecken', auf: null },
        { brett: 'b1', x: 5, lage: 'ruecken', auf: null },
        { brett: 'b1', x: 10, lage: 'ruecken', auf: null },
      ]);
      expect(e.regal.objekte.find((o) => o.buchId === 'F')!.fixiert).toBe(true);
      expect(e.regal.objekte.every((o) => o.liegtAuf === null)).toBe(true);
    });

    it('[REQ-145/AK-8] fixiertes Buch mit Cover vorn bleibt in Lage und Position', () => {
      const { r, ctx, stelle } = logikWelt({ A: [15, 22, 3], F: [15, 22, 3] });
      stelle('A', 1, 40);
      stelle('F', 1, 20, 'cover', { fix: true });
      const e = ok(einraeumen(r, null, nachTitel, ctx));
      expect(pos(e.regal, 'F')).toEqual({ brett: 'b1', x: 20, lage: 'cover', auf: null });
      expect(pos(e.regal, 'A')?.x).toBe(0);
    });

    it('[REQ-145/AK-8] Oberfläche: Stapel aufgelöst, fixiertes F unverändert', async () => {
      const w = await welt();
      const A = buch('A', [15, 22, 3]);
      const B = buch('B', [14, 20, 2]);
      const F = buch('F', [15, 22, 3]);
      const C = buch('C', [15, 22, 4]);
      await bibliothek(w, { bretter: 1, plaetze: [[A, 1, 30, 'liegend'], [B, 1, 31, 'liegend', A], [F, 1, 10, 'ruecken', undefined, true], [C, 1, 55]] });
      await zeige(w);
      await funkeln();
      await sortiere('autor');
      expect([A, B, C, F].map((b) => [xVon(b), lageVon(b)])).toEqual([
        [0, 'ruecken'],
        [3, 'ruecken'],
        [5, 'ruecken'],
        [10, 'ruecken'],
      ]);
    });
  });

  describe('AK-9 Lücke vor einem fixierten Buch bleibt frei', () => {
    it('[REQ-145/AK-9] A 0–3, B 8–12, C 12–13; 3–5 bleibt frei (C füllt die Lücke nicht)', () => {
      const { r, ctx, stelle } = logikWelt({ F: [15, 22, 3], A: [15, 22, 3], B: [15, 22, 4], C: [15, 22, 1] });
      stelle('F', 1, 5, 'ruecken', { fix: true });
      stelle('C', 1, 20);
      stelle('B', 1, 30);
      stelle('A', 1, 40);
      const e = ok(einraeumen(r, null, nachTitel, ctx));
      expect(['A', 'B', 'C', 'F'].map((id) => pos(e.regal, id)?.x)).toEqual([0, 8, 12, 5]);
      const imSpalt = e.regal.objekte.filter((o) => o.buchId !== 'A' && o.xCm < 5 - 1e-6 && o.xCm >= 3 - 1e-6);
      expect(imSpalt).toHaveLength(0);
    });

    it('[REQ-145/AK-9] Grenzwert: passt das Buch genau in die Lücke, steht es darin', () => {
      const { r, ctx, stelle } = logikWelt({ F: [15, 22, 3], A: [15, 22, 3], B: [15, 22, 2] });
      stelle('F', 1, 5, 'ruecken', { fix: true });
      stelle('A', 1, 20);
      stelle('B', 1, 30);
      const e = ok(einraeumen(r, null, nachTitel, ctx));
      expect(['A', 'B', 'F'].map((id) => pos(e.regal, id)?.x)).toEqual([0, 3, 5]);
    });
  });

  describe('AK-10 Unbeweglicher Stapel und gesperrtes Brett', () => {
    it('[REQ-145/AK-10] X, A, B unverändert; C bei 23–25 auf Brett 2, Brett 3 leer', () => {
      const { r, ctx, stelle } = logikWelt({ X: [15, 22, 3], A: [15, 22, 3], B: [14, 20, 2], C: [15, 20, 2] }, 3);
      r.bretter[0].gesperrt = true;
      stelle('X', 1, 5);
      stelle('A', 2, 1, 'liegend');
      stelle('B', 2, 2, 'liegend', { auf: 'A', fix: true });
      stelle('C', 3, 0);
      const e = ok(einraeumen(r, null, nachHoehe(ctx), ctx));
      expect(pos(e.regal, 'X')).toEqual({ brett: 'b1', x: 5, lage: 'ruecken', auf: null });
      expect(pos(e.regal, 'A')).toEqual({ brett: 'b2', x: 1, lage: 'liegend', auf: null });
      expect(pos(e.regal, 'B')).toEqual({ brett: 'b2', x: 2, lage: 'liegend', auf: 'o-A' });
      expect(pos(e.regal, 'C')).toEqual({ brett: 'b2', x: 23, lage: 'ruecken', auf: null });
      expect(e.regal.objekte.filter((o) => o.brettId === 'b3')).toHaveLength(0);
      expect(e.regal.bretter.map((b) => b.gesperrt)).toEqual([true, false, false]);
    });

    it('[REQ-145/AK-10] Stapel ohne fixiertes Buch auf demselben Brett wird dagegen aufgelöst; fixiertes Buch unten hält den Stapel', () => {
      const { r, ctx, stelle } = logikWelt({ A: [15, 22, 3], B: [14, 20, 2], P: [15, 22, 3], Q: [14, 20, 2] }, 1);
      stelle('A', 1, 0, 'liegend', { fix: true });
      stelle('B', 1, 1, 'liegend', { auf: 'A' });
      stelle('P', 1, 30, 'liegend');
      stelle('Q', 1, 31, 'liegend', { auf: 'P' });
      const e = ok(einraeumen(r, null, nachTitel, ctx));
      expect(pos(e.regal, 'A')).toEqual({ brett: 'b1', x: 0, lage: 'liegend', auf: null });
      expect(pos(e.regal, 'B')).toEqual({ brett: 'b1', x: 1, lage: 'liegend', auf: 'o-A' });
      expect(pos(e.regal, 'P')).toEqual({ brett: 'b1', x: 22, lage: 'ruecken', auf: null });
      expect(pos(e.regal, 'Q')).toEqual({ brett: 'b1', x: 25, lage: 'ruecken', auf: null });
    });

    it('[REQ-145/AK-10] Oberfläche: gesperrtes Brett bleibt, unbeweglicher Stapel bleibt, C rückt auf Brett 2', async () => {
      const w = await welt();
      const X = buch('X', [15, 22, 3]);
      const A = buch('A', [15, 22, 3]);
      const B = buch('B', [14, 20, 2]);
      const C = buch('C', [15, 20, 2]);
      await bibliothek(w, { bretter: 3, gesperrt: [1], plaetze: [[X, 1, 5], [A, 2, 1, 'liegend'], [B, 2, 2, 'liegend', A, true], [C, 3, 0]] });
      await zeige(w);
      await funkeln();
      await sortiere('hoehe');
      expect([X, A, B, C].map((b) => [brettVon(b), xVon(b), lageVon(b)])).toEqual([
        [1, 5, 'ruecken'],
        [2, 1, 'liegend'],
        [2, 2, 'liegend'],
        [2, 23, 'ruecken'],
      ]);
    });
  });

  describe('AK-11 Was nicht passt, ist nicht ausgestellt', () => {
    const stapelWelt = (groessen: number[]) => {
      const masse: Record<string, M> = {};
      const w = logikWelt(masse, 1);
      let n = 0;
      groessen.forEach((g, s) => {
        for (let i = 0; i < g; i++) {
          const id = `k${String(n).padStart(2, '0')}`;
          masse[id] = [14, 20, 3];
          w.stelle(id, 1, s * 20, 'liegend', i === 0 ? {} : { auf: `k${String(n - 1).padStart(2, '0')}` });
          n++;
        }
      });
      return w;
    };

    it('[REQ-145/AK-11] 25 Bücher: 21 stehen bei 0–63, 4 nicht ausgestellt, weiterhin ein Brett, Hinweis Mehrzahl', () => {
      const { r, ctx } = stapelWelt([9, 9, 7]);
      const e = ok(einraeumen(r, null, nachHoehe(ctx), ctx));
      expect(e.regal.objekte).toHaveLength(21);
      expect(e.regal.objekte.every((o) => o.lage === 'ruecken' && o.liegtAuf === null)).toBe(true);
      const xs = e.regal.objekte.map((o) => Number(o.xCm.toFixed(2))).sort((a, b) => a - b);
      expect(xs).toEqual(Array.from({ length: 21 }, (_, i) => i * 3));
      expect(e.nichtAusgestellt).toHaveLength(4);
      expect(new Set([...e.regal.objekte.map((o) => o.buchId), ...e.nichtAusgestellt]).size).toBe(25);
      expect(e.regal.bretter).toHaveLength(1);
      expect(einraeumenHinweis(e.nichtAusgestellt.length)).toBe('4 Bücher passen nicht mehr ins Regal und sind jetzt nicht ausgestellt');
    });

    it('[REQ-145/AK-11] 22 Bücher: 1 nicht ausgestellt, Hinweis Einzahl', () => {
      const { r, ctx } = stapelWelt([9, 9, 4]);
      const e = ok(einraeumen(r, null, nachHoehe(ctx), ctx));
      expect(e.regal.objekte).toHaveLength(21);
      expect(e.nichtAusgestellt).toHaveLength(1);
      expect(einraeumenHinweis(1)).toBe('1 Buch passt nicht mehr ins Regal und ist jetzt nicht ausgestellt');
    });

    it('[REQ-145/AK-11] Grenzwert: 21 Bücher passen genau, kein Buch übrig; einraeumenHinweis(2) Mehrzahl', () => {
      const { r, ctx } = stapelWelt([9, 9, 3]);
      const e = ok(einraeumen(r, null, nachHoehe(ctx), ctx));
      expect(e.regal.objekte).toHaveLength(21);
      expect(e.nichtAusgestellt).toEqual([]);
      expect(einraeumenHinweis(2)).toBe('2 Bücher passen nicht mehr ins Regal und sind jetzt nicht ausgestellt');
    });

    it('[REQ-145/AK-11] Oberfläche: Hinweis erscheint; nach „Fertig“ bleiben die 4 Bücher in der Liste, aber nicht im Regal', async () => {
      const w = await welt();
      const bs = Array.from({ length: 25 }, (_, i) => buch(`K${String(i).padStart(2, '0')}`, [14, 20, 3]));
      const plaetze: Platz[] = bs.map((b, i) => {
        const s = i < 9 ? 0 : i < 18 ? 1 : 2;
        const erster = i === 0 || i === 9 || i === 18;
        return [b, 1, s * 20, 'liegend', erster ? undefined : bs[i - 1]];
      });
      const { liste } = await bibliothek(w, { bretter: 1, plaetze });
      await zeige(w);
      await funkeln();
      await sortiere('hoehe');
      expect(hinweis()).toBe('4 Bücher passen nicht mehr ins Regal und sind jetzt nicht ausgestellt');
      expect(bs.filter((b) => buchEl(b)).length).toBe(21);
      expect(alle('[data-brett]').length).toBe(1);
      await tippe(q('[data-editor-fertig]'));
      await warte(80);
      const r = (await w.regale.regal(liste.id))!;
      expect(r.objekte).toHaveLength(21);
      expect(r.bretter).toHaveLength(1);
      const zug = (await w.listen.zugehoerigkeiten()).filter((z) => z.listeId === liste.id);
      expect(zug).toHaveLength(25);
    });

    it('[REQ-145/AK-11] Oberfläche: 22 Bücher → Hinweis in Einzahl', async () => {
      const w = await welt();
      const bs = Array.from({ length: 22 }, (_, i) => buch(`K${String(i).padStart(2, '0')}`, [14, 20, 3]));
      const plaetze: Platz[] = bs.map((b, i) => {
        const s = i < 9 ? 0 : i < 18 ? 1 : 2;
        const erster = i === 0 || i === 9 || i === 18;
        return [b, 1, s * 20, 'liegend', erster ? undefined : bs[i - 1]];
      });
      await bibliothek(w, { bretter: 1, plaetze });
      await zeige(w);
      await funkeln();
      await sortiere('hoehe');
      expect(hinweis()).toBe('1 Buch passt nicht mehr ins Regal und ist jetzt nicht ausgestellt');
    });

    it('[REQ-145/AK-11] Überlauf geht auf das nächste nicht gesperrte Brett weiter, über ein gesperrtes hinweg', () => {
      const masse: Record<string, M> = {};
      const { r, ctx, stelle } = logikWelt(masse, 3);
      r.bretter[1].gesperrt = true;
      for (let i = 0; i < 22; i++) {
        const id = `k${String(i).padStart(2, '0')}`;
        masse[id] = [14, 20, 3];
        stelle(id, 1, 0, 'liegend', i % 9 === 0 ? {} : { auf: `k${String(i - 1).padStart(2, '0')}` });
      }
      const e = ok(einraeumen(r, null, (ids) => [...ids].sort(), ctx));
      expect(e.nichtAusgestellt).toEqual([]);
      expect(pos(e.regal, 'k21')).toEqual({ brett: 'b3', x: 0, lage: 'ruecken', auf: null });
      expect(e.regal.objekte.filter((o) => o.brettId === 'b2')).toHaveLength(0);
    });
  });

  describe('AK-12 Zu hohes Buch wird übersprungen', () => {
    it('[REQ-145/AK-12] Riese 26 cm hoch: Riese 0–4, Klein 4–6', () => {
      const { r, ctx, stelle } = logikWelt({ Riese: [22, 26, 4], Klein: [15, 20, 2] });
      stelle('Riese', 1, 0, 'liegend');
      stelle('Klein', 1, 30);
      const e = ok(einraeumen(r, null, nachHoehe(ctx), ctx));
      expect(pos(e.regal, 'Riese')).toEqual({ brett: 'b1', x: 0, lage: 'ruecken', auf: null });
      expect(pos(e.regal, 'Klein')).toEqual({ brett: 'b1', x: 4, lage: 'ruecken', auf: null });
      expect(e.nichtAusgestellt).toEqual([]);
    });

    it('[REQ-145/AK-12] Riese 28 cm hoch: Klein 0–2, Riese nicht ausgestellt', () => {
      const { r, ctx, stelle } = logikWelt({ Riese: [22, 28, 4], Klein: [15, 20, 2] });
      stelle('Riese', 1, 0, 'liegend');
      stelle('Klein', 1, 30);
      const e = ok(einraeumen(r, null, nachHoehe(ctx), ctx));
      expect(pos(e.regal, 'Klein')).toEqual({ brett: 'b1', x: 0, lage: 'ruecken', auf: null });
      expect(pos(e.regal, 'Riese')).toBeUndefined();
      expect(e.nichtAusgestellt).toEqual(['Riese']);
    });

    it('[REQ-145/AK-12] Grenzwert: genau 27,0 cm hoch passt noch', () => {
      const { r, ctx, stelle } = logikWelt({ Riese: [22, 27, 4], Klein: [15, 20, 2] });
      stelle('Riese', 1, 0, 'liegend');
      stelle('Klein', 1, 30);
      const e = ok(einraeumen(r, null, nachHoehe(ctx), ctx));
      expect(pos(e.regal, 'Riese')?.x).toBe(0);
      expect(e.nichtAusgestellt).toEqual([]);
    });

    it('[REQ-145/AK-12] Oberfläche: Riese 28 cm → Klein 0–2, Hinweis Einzahl, Riese nicht im Regal', async () => {
      const w = await welt();
      const riese = buch('Riese', [22, 28, 4]);
      const klein = buch('Klein', [15, 20, 2]);
      await bibliothek(w, { bretter: 1, plaetze: [[riese, 1, 0, 'liegend'], [klein, 1, 30]] });
      await zeige(w);
      await funkeln();
      await sortiere('hoehe');
      expect(xVon(klein)).toBe(0);
      expect(buchEl(riese)).toBeNull();
      expect(hinweis()).toBe('1 Buch passt nicht mehr ins Regal und ist jetzt nicht ausgestellt');
    });
  });

  describe('AK-13 Ein Brett', () => {
    it('[REQ-145/AK-13] Logik: nur Brett 2 wird geordnet, Brett 1 unverändert; gesperrtes Brett → Fehler, nichts geändert', () => {
      const { r, ctx, stelle } = logikWelt({ A: [15, 18, 2], B: [15, 25, 3], C: [15, 18, 2], D: [15, 25, 3] }, 2);
      stelle('A', 1, 0);
      stelle('B', 1, 10);
      stelle('C', 2, 0);
      stelle('D', 2, 10);
      const e = ok(einraeumen(r, 'b2', nachHoehe(ctx), ctx));
      expect(['A', 'B', 'D', 'C'].map((id) => pos(e.regal, id)?.x)).toEqual([0, 10, 0, 3]);
      expect(['C', 'D'].map((id) => pos(e.regal, id)?.brett)).toEqual(['b2', 'b2']);
      const vorher = JSON.stringify(r);
      r.bretter[1].gesperrt = true;
      const f = einraeumen(r, 'b2', nachHoehe(ctx), ctx);
      expect(f.fehler).toBe('gesperrt');
      r.bretter[1].gesperrt = false;
      expect(JSON.stringify(r)).toBe(vorher);
    });

    it('[REQ-145/AK-13] Logik: „Ein Brett“ mit Überlauf geht nicht auf andere Bretter über', () => {
      const masse: Record<string, M> = {};
      const { r, ctx, stelle } = logikWelt(masse, 2);
      for (let i = 0; i < 22; i++) {
        const id = `k${String(i).padStart(2, '0')}`;
        masse[id] = [14, 20, 3];
        stelle(id, 1, 0, 'liegend', i % 9 === 0 ? {} : { auf: `k${String(i - 1).padStart(2, '0')}` });
      }
      const e = ok(einraeumen(r, 'b1', (ids) => [...ids].sort(), ctx));
      expect(e.regal.objekte.filter((o) => o.brettId === 'b2')).toHaveLength(0);
      expect(e.nichtAusgestellt).toEqual(['k21']);
    });

    it('[REQ-145/AK-13] Oberfläche: Sortierungen erst nach Brettwahl bedienbar; Brett 2 geordnet, Brett 1 unverändert', async () => {
      const w = await welt();
      const a = buch('A', [15, 18, 2]);
      const b = buch('B', [15, 25, 3]);
      const c = buch('C', [15, 18, 2]);
      const d = buch('D', [15, 25, 3]);
      await bibliothek(w, { plaetze: [[a, 1, 0], [b, 1, 10], [c, 2, 0], [d, 2, 10]] });
      await zeige(w);
      await funkeln();
      await tippe(q('[data-einraeumen-bereich="brett"]'));
      expect(q('[data-einraeumen-bereich="brett"]')).toHaveAttribute('aria-pressed', 'true');
      for (const e of alle('[data-einraeumen-sortierung]')) expect(e).toBeDisabled();
      await tippe(q('[data-einraeumen-sortierung="hoehe"]'));
      expect([xVon(a), xVon(b), xVon(c), xVon(d)]).toEqual([0, 10, 0, 10]);
      await tippe(q('[data-brett-nr="2"]'));
      expect(q('[data-brett-nr="2"]')).toHaveAttribute('data-einraeumen-gewaehlt');
      expect(q('[data-brett-nr="1"]')).not.toHaveAttribute('data-einraeumen-gewaehlt');
      for (const e of alle('[data-einraeumen-sortierung]')) expect(e).toBeEnabled();
      await sortiere('hoehe');
      expect([xVon(a), xVon(b), xVon(d), xVon(c)]).toEqual([0, 10, 0, 3]);
      expect([brettVon(a), brettVon(b), brettVon(c), brettVon(d)]).toEqual([1, 1, 2, 2]);
    });

    it('[REQ-145/AK-13] Oberfläche: gesperrtes Brett gewählt → „Dieses Brett ist gesperrt“, nichts ändert sich', async () => {
      const w = await welt();
      const a = buch('A', [15, 18, 2]);
      const b = buch('B', [15, 25, 3]);
      await bibliothek(w, { gesperrt: [2], plaetze: [[a, 2, 0], [b, 2, 10]] });
      await zeige(w);
      await funkeln();
      await tippe(q('[data-einraeumen-bereich="brett"]'));
      await tippe(q('[data-brett-nr="2"]'));
      await tippe(q('[data-einraeumen-sortierung="hoehe"]'));
      expect(hinweis()).toBe('Dieses Brett ist gesperrt');
      expect([xVon(a), xVon(b)]).toEqual([0, 10]);
      await tippe(q('[data-editor-abbrechen]'));
      expect(q('[data-rueckfrage-fenster="verwerfen"]')).toBeNull();
    });
  });

  describe('AK-14 Nicht ausgestellte Bücher bleiben nicht ausgestellt', () => {
    it('[REQ-145/AK-14] „Beta“ steht nur in der Liste und bleibt nach „Nach Höhe“ und „Fertig“ nicht ausgestellt', async () => {
      const w = await welt();
      const alpha = buch('Alpha', [15, 20, 3]);
      const beta = buch('Beta', [15, 25, 3]);
      const { liste } = await bibliothek(w, { plaetze: [[alpha, 2, 10]], nurListe: [beta] });
      await zeige(w);
      await funkeln();
      await sortiere('hoehe');
      expect(buchEl(beta)).toBeNull();
      expect([brettVon(alpha), xVon(alpha)]).toEqual([1, 0]);
      await tippe(q('[data-editor-fertig]'));
      await warte(80);
      const r = (await w.regale.regal(liste.id))!;
      expect(r.objekte.map((o) => o.buchId)).toEqual([alpha.id]);
      expect((await w.listen.zugehoerigkeiten()).filter((z) => z.listeId === liste.id).map((z) => z.buchId).sort()).toEqual([alpha.id, beta.id].sort());
    });

    it('[REQ-145/AK-14] Logik: nur ausgestellte Bücher werden geordnet', () => {
      const { r, ctx, stelle } = logikWelt({ Alpha: [15, 20, 3] }, 1);
      stelle('Alpha', 1, 10);
      const gesehen: string[][] = [];
      ok(
        einraeumen(
          r,
          null,
          (ids) => {
            gesehen.push(ids);
            return ids;
          },
          ctx,
        ),
      );
      expect(gesehen).toEqual([['Alpha']]);
    });
  });

  describe('AK-15 Entwurf: „Fertig“ und Verwerfen', () => {
    it('[REQ-145/AK-15] „✕“ + „Verwerfen“: alle Bücher wie vor dem Einräumen, auch im Speicher', async () => {
      const w = await welt();
      const a = buch('A', [15, 20, 3]);
      const b = buch('B', [15, 25, 4]);
      const { liste } = await bibliothek(w, { plaetze: [[a, 1, 10, 'cover'], [b, 2, 30]] });
      await zeige(w);
      await funkeln();
      await sortiere('hoehe');
      expect([brettVon(b), xVon(b)]).toEqual([1, 0]);
      expect((await w.regale.regal(liste.id))!.objekte.find((o) => o.buchId === b.id)!.xCm).toBe(30);
      await tippe(q('[data-editor-abbrechen]'));
      expect(norm(q('[data-rueckfrage-fenster="verwerfen"]')?.textContent)).toContain('Änderungen verwerfen?');
      await tippe(q('[data-verwerfen]'));
      expect([brettVon(a), xVon(a), lageVon(a)]).toEqual([1, 10, 'cover']);
      expect([brettVon(b), xVon(b), lageVon(b)]).toEqual([2, 30, 'ruecken']);
      await neustart();
      expect([brettVon(a), xVon(a), lageVon(a)]).toEqual([1, 10, 'cover']);
      expect([brettVon(b), xVon(b)]).toEqual([2, 30]);
    });

    it('[REQ-145/AK-15] „Fertig“: neue Anordnung bleibt nach einem Neustart', async () => {
      const w = await welt();
      const a = buch('A', [15, 20, 3]);
      const b = buch('B', [15, 25, 4]);
      await bibliothek(w, { plaetze: [[a, 1, 10, 'cover'], [b, 2, 30]] });
      await zeige(w);
      await funkeln();
      await sortiere('hoehe');
      await tippe(q('[data-editor-fertig]'));
      await warte(80);
      expect(q('[data-bibliothek-regal]')!.dataset.editor).toBe('aus');
      await neustart();
      expect([a, b].map((x) => [brettVon(x), xVon(x), lageVon(x)])).toEqual([
        [1, 4, 'ruecken'],
        [1, 0, 'ruecken'],
      ]);
    });
  });
});
