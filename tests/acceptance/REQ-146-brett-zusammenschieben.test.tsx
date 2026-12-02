/**
 * Akzeptanztests REQ-146 – „→|←“ an jedem Brett: Bücher lückenlos nach links zusammenschieben. Abgeleitet aus dem
 * REQ-Text (Sprint 16 Teil C). Logik über `zusammenschieben` (@/bibliothek/einraeumen), Oberfläche über BibliothekRegal
 * mit den Repositories der App (fake-indexeddb, „Neustart“ = Module neu laden). data-Attribut: [data-zusammenschieben].
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { zusammenschieben } from '@/bibliothek/einraeumen';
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

const schieben = (r: Regal, brett: string, ctx: RegalKontext) => {
  const e = zusammenschieben(r, brett, ctx);
  expect(e.fehler).toBeUndefined();
  return e.regal!;
};
const knopf = (nr: number) => q(`[data-brett-nr="${nr}"] [data-zusammenschieben]`);
void [sortiere, reihe];

describe('REQ-146 Brett zusammenschieben „→|←“', () => {
  describe('AK-1 Schaltfläche an jedem Brett, nur im Werkzeug „Funkeln“', () => {
    it('[REQ-146/AK-1] drei Bretter: jedes zeigt „→|←“ im Werkzeug „Funkeln“, nicht in „Hand“ und nicht in der normalen Ansicht', async () => {
      const w = await welt();
      await bibliothek(w, { bretter: 3, plaetze: [[buch('A'), 1, 5]] });
      await zeige(w);
      expect(alle('[data-zusammenschieben]')).toHaveLength(0);
      await tippe(q('[data-kopf-zauberstab]'));
      expect(q('[data-werkzeug="hand"]')).toHaveAttribute('aria-pressed', 'true');
      expect(alle('[data-zusammenschieben]')).toHaveLength(0);
      await tippe(q('[data-werkzeug="funkeln"]'));
      expect(alle('[data-zusammenschieben]')).toHaveLength(3);
      for (const nr of [1, 2, 3]) {
        const k = knopf(nr)!;
        expect(k).not.toBeNull();
        expect(k.getAttribute('data-zusammenschieben')).toBe(q(`[data-brett-nr="${nr}"]`)!.getAttribute('data-brett'));
      }
      for (const wz of ['hand', 'blatt', 'bretter']) {
        await tippe(q(`[data-werkzeug="${wz}"]`));
        expect(alle('[data-zusammenschieben]'), wz).toHaveLength(0);
      }
      await tippe(q('[data-werkzeug="funkeln"]'));
      await tippe(q('[data-editor-abbrechen]'));
      expect(q('[data-bibliothek-regal]')!.dataset.editor).toBe('aus');
      expect(alle('[data-zusammenschieben]')).toHaveLength(0);
    });
  });

  describe('AK-2 Lückenlos nach links, Reihenfolge und Lage bleiben', () => {
    it('[REQ-146/AK-2] Logik: A 0–3 Rücken vorn, B 3–18 Cover vorn, andere Bretter unverändert', () => {
      const { r, ctx, stelle } = logikWelt({ A: [15, 22, 3], B: [15, 22, 3], C: [15, 22, 3] }, 2);
      stelle('A', 1, 5);
      stelle('B', 1, 20, 'cover');
      stelle('C', 2, 7);
      const e = schieben(r, 'b1', ctx);
      expect(pos(e, 'A')).toEqual({ brett: 'b1', x: 0, lage: 'ruecken', auf: null });
      expect(pos(e, 'B')).toEqual({ brett: 'b1', x: 3, lage: 'cover', auf: null });
      expect(pos(e, 'C')).toEqual({ brett: 'b2', x: 7, lage: 'ruecken', auf: null });
      // Eingabe unverändert (reine Funktion)
      expect(pos(r, 'A')?.x).toBe(5);
    });

    it('[REQ-146/AK-2] Reihenfolge bleibt erhalten, auch wenn ein schmales Buch rechts in eine Lücke passen würde', () => {
      const { r, ctx, stelle } = logikWelt({ A: [15, 22, 5], B: [15, 22, 1], C: [12, 18, 2] }, 1);
      stelle('A', 1, 10);
      stelle('B', 1, 30);
      stelle('C', 1, 40, 'liegend');
      const e = schieben(r, 'b1', ctx);
      expect(['A', 'B', 'C'].map((id) => pos(e, id))).toEqual([
        { brett: 'b1', x: 0, lage: 'ruecken', auf: null },
        { brett: 'b1', x: 5, lage: 'ruecken', auf: null },
        { brett: 'b1', x: 6, lage: 'liegend', auf: null },
      ]);
    });

    it('[REQ-146/AK-2] keine Lücke: nichts ändert sich, kein Fehler', () => {
      const { r, ctx, stelle } = logikWelt({ A: [15, 22, 3], B: [15, 22, 3] }, 1);
      stelle('A', 1, 0);
      stelle('B', 1, 3);
      const e = zusammenschieben(r, 'b1', ctx);
      expect(e.fehler).toBeUndefined();
      expect(['A', 'B'].map((id) => pos(e.regal!, id)?.x)).toEqual([0, 3]);
    });

    it('[REQ-146/AK-2] Oberfläche: A 0–3, B 3–18 mit Cover vorn; Brett 2 unverändert; ohne Lücke kein Hinweis', async () => {
      const w = await welt();
      const A = buch('A', [15, 22, 3]);
      const B = buch('B', [15, 22, 3]);
      const C = buch('C', [15, 22, 3]);
      await bibliothek(w, { plaetze: [[A, 1, 5], [B, 1, 20, 'cover'], [C, 2, 7]] });
      await zeige(w);
      await funkeln();
      await tippe(knopf(1));
      expect([A, B, C].map((b) => [brettVon(b), xVon(b), lageVon(b)])).toEqual([
        [1, 0, 'ruecken'],
        [1, 3, 'cover'],
        [2, 7, 'ruecken'],
      ]);
      expect(hinweis()).toBe('');
      await tippe(knopf(1));
      expect([xVon(A), xVon(B)]).toEqual([0, 3]);
      expect(hinweis()).toBe('');
    });
  });

  describe('AK-3 Fixiertes Buch bleibt stehen', () => {
    it('[REQ-146/AK-3] A 0–3, F 10–13, B 13–17 (nie über F hinweg)', () => {
      const { r, ctx, stelle } = logikWelt({ A: [15, 22, 3], F: [15, 22, 3], B: [15, 22, 4] }, 1);
      stelle('A', 1, 2);
      stelle('F', 1, 10, 'ruecken', { fix: true });
      stelle('B', 1, 20);
      const e = schieben(r, 'b1', ctx);
      expect(['A', 'F', 'B'].map((id) => pos(e, id)?.x)).toEqual([0, 10, 13]);
      expect(e.objekte.find((o) => o.buchId === 'F')!.fixiert).toBe(true);
    });

    it('[REQ-146/AK-3] Stapel mit fixiertem Buch bleibt stehen, Objekte rechts rücken bis heran', () => {
      const { r, ctx, stelle } = logikWelt({ A: [15, 22, 3], B: [14, 20, 2], C: [15, 22, 4] }, 1);
      stelle('A', 1, 5, 'liegend'); // 5–27
      stelle('B', 1, 6, 'liegend', { auf: 'A', fix: true });
      stelle('C', 1, 40);
      const e = schieben(r, 'b1', ctx);
      expect(pos(e, 'A')).toEqual({ brett: 'b1', x: 5, lage: 'liegend', auf: null });
      expect(pos(e, 'B')).toEqual({ brett: 'b1', x: 6, lage: 'liegend', auf: 'o-A' });
      expect(pos(e, 'C')?.x).toBe(27);
    });

    it('[REQ-146/AK-3] Oberfläche: fixiertes F bleibt, B rückt bis an F', async () => {
      const w = await welt();
      const A = buch('A', [15, 22, 3]);
      const F = buch('F', [15, 22, 3]);
      const B = buch('B', [15, 22, 4]);
      await bibliothek(w, { plaetze: [[A, 1, 2], [F, 1, 10, 'ruecken', undefined, true], [B, 1, 20]] });
      await zeige(w);
      await funkeln();
      await tippe(knopf(1));
      expect([xVon(A), xVon(F), xVon(B)]).toEqual([0, 10, 13]);
    });
  });

  describe('AK-4 Stapel rückt als Einheit', () => {
    it('[REQ-146/AK-4] A 0–22, B weiterhin auf A bei 1–21', () => {
      const { r, ctx, stelle } = logikWelt({ A: [15, 22, 3], B: [14, 20, 2] }, 1);
      stelle('A', 1, 10, 'liegend');
      stelle('B', 1, 11, 'liegend', { auf: 'A' });
      const e = schieben(r, 'b1', ctx);
      expect(pos(e, 'A')).toEqual({ brett: 'b1', x: 0, lage: 'liegend', auf: null });
      expect(pos(e, 'B')).toEqual({ brett: 'b1', x: 1, lage: 'liegend', auf: 'o-A' });
    });

    it('[REQ-146/AK-4] Stapel mit Buch davor: Stapel rückt bis an das Buch, bleibt Stapel', () => {
      const { r, ctx, stelle } = logikWelt({ X: [15, 22, 3], A: [15, 22, 3], B: [14, 20, 2], C: [13, 18, 2] }, 1);
      stelle('X', 1, 4);
      stelle('A', 1, 20, 'liegend'); // 20–42
      stelle('B', 1, 21, 'liegend', { auf: 'A' });
      stelle('C', 1, 22, 'liegend', { auf: 'B' });
      const e = schieben(r, 'b1', ctx);
      expect(['X', 'A', 'B', 'C'].map((id) => pos(e, id))).toEqual([
        { brett: 'b1', x: 0, lage: 'ruecken', auf: null },
        { brett: 'b1', x: 3, lage: 'liegend', auf: null },
        { brett: 'b1', x: 4, lage: 'liegend', auf: 'o-A' },
        { brett: 'b1', x: 5, lage: 'liegend', auf: 'o-B' },
      ]);
    });

    it('[REQ-146/AK-4] Oberfläche: Stapel rückt als Einheit', async () => {
      const w = await welt();
      const A = buch('A', [15, 22, 3]);
      const B = buch('B', [14, 20, 2]);
      await bibliothek(w, { bretter: 1, plaetze: [[A, 1, 10, 'liegend'], [B, 1, 11, 'liegend', A]] });
      await zeige(w);
      await funkeln();
      await tippe(knopf(1));
      expect([xVon(A), xVon(B)]).toEqual([0, 1]);
      expect([lageVon(A), lageVon(B)]).toEqual(['liegend', 'liegend']);
    });
  });

  describe('AK-5 Gesperrtes Brett', () => {
    it('[REQ-146/AK-5] Logik: Fehler „gesperrt“, Regal unverändert', () => {
      const { r, ctx, stelle } = logikWelt({ A: [15, 22, 3] }, 1);
      r.bretter[0].gesperrt = true;
      stelle('A', 1, 5);
      const vorher = JSON.stringify(r);
      expect(zusammenschieben(r, 'b1', ctx).fehler).toBe('gesperrt');
      expect(JSON.stringify(r)).toBe(vorher);
    });

    it('[REQ-146/AK-5] Oberfläche: „Dieses Brett ist gesperrt“, A bleibt bei 5–8, „✕“ ohne Rückfrage', async () => {
      const w = await welt();
      const A = buch('A', [15, 22, 3]);
      await bibliothek(w, { gesperrt: [1], plaetze: [[A, 1, 5]] });
      await zeige(w);
      await funkeln();
      await tippe(knopf(1));
      expect(hinweis()).toBe('Dieses Brett ist gesperrt');
      expect(xVon(A)).toBe(5);
      await tippe(q('[data-editor-abbrechen]'));
      expect(q('[data-rueckfrage-fenster="verwerfen"]')).toBeNull();
    });
  });

  describe('AK-6 Entwurf', () => {
    it('[REQ-146/AK-6] „Fertig“: neue Anordnung bleibt nach einem Neustart', async () => {
      const w = await welt();
      const A = buch('A', [15, 22, 3]);
      const B = buch('B', [15, 22, 3]);
      const { liste } = await bibliothek(w, { plaetze: [[A, 1, 5], [B, 1, 20, 'cover']] });
      await zeige(w);
      await funkeln();
      await tippe(knopf(1));
      expect((await w.regale.regal(liste.id))!.objekte.find((o) => o.buchId === A.id)!.xCm).toBe(5);
      await tippe(q('[data-editor-fertig]'));
      await warte(80);
      await neustart();
      expect([xVon(A), xVon(B), lageVon(B)]).toEqual([0, 3, 'cover']);
    });

    it('[REQ-146/AK-6] „✕“ + „Verwerfen“: Bücher wie vorher, auch nach Neustart', async () => {
      const w = await welt();
      const A = buch('A', [15, 22, 3]);
      const B = buch('B', [15, 22, 3]);
      await bibliothek(w, { plaetze: [[A, 1, 5], [B, 1, 20, 'cover']] });
      await zeige(w);
      await funkeln();
      await tippe(knopf(1));
      expect(xVon(A)).toBe(0);
      await tippe(q('[data-editor-abbrechen]'));
      expect(norm(q('[data-rueckfrage-fenster="verwerfen"]')?.textContent)).toContain('Änderungen verwerfen?');
      await tippe(q('[data-verwerfen]'));
      expect([xVon(A), xVon(B)]).toEqual([5, 20]);
      await neustart();
      expect([xVon(A), xVon(B)]).toEqual([5, 20]);
    });
  });
});
