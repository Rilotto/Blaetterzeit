/**
 * Akzeptanztests REQ-147 – Werkzeug „Palette“: Aussehen der Bibliothek (Wand, Regalbrett) mit Vorschau, pro Bibliothek.
 * Abgeleitet aus dem REQ-Text (Sprint 16 Teil C). Oberfläche über BibliothekRegal mit den Repositories der App
 * (fake-indexeddb, „Neustart“ = Module neu laden). data-Attribute des Entwicklers: [data-aussehen], [data-aussehen-reiter],
 * [data-aussehen-vorschau], [data-wand-option], [data-brett-option] (je [data-aktiv]), [data-wand-anderes-bild],
 * [data-aussehen-sichern], [data-aussehen-verwerfen], Regal: [data-wand], [data-wand-bild], [data-brett-variante],
 * [data-regal-winkel]; Zuschnitt wie REQ-128: [data-hintergrund-zuschnitt], [data-zuschnitt-rahmen][data-verhaeltnis].
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import type { Liste } from '@/domain/listen';
import type { Lage, Regal } from '@/domain/regal';
import { bildschirmVerhaeltnis } from '@/profil/hintergrundbild';
import { regalVarianteLaden } from '@/regal/regal';
import type { BookRepository, EinstellungRepository, ImageStore, ListenRepository, RegalRepository } from '@/storage';
import { InMemoryImageStore } from '@/storage/InMemoryImageStore';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));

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
type M = [number, number, number];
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
async function bibliothek(w: Welt, o: { name?: string; bretter?: number; gesperrt?: number[]; plaetze?: Platz[]; nurListe?: Buch[]; wand?: string; brett?: string; wandBild?: string; zuletzt?: boolean } = {}) {
  const liste: Liste = { id: crypto.randomUUID(), art: 'bibliothek', name: o.name ?? 'Zuhause' };
  await w.listen.listeSpeichern(liste);
  const bretter = Array.from({ length: o.bretter ?? 2 }, (_, i) => ({ id: crypto.randomUUID(), name: '', gesperrt: !!o.gesperrt?.includes(i + 1) }));
  const ids = new Map<string, string>();
  for (const [b] of o.plaetze ?? []) ids.set(b.id, crypto.randomUUID());
  const regal: Regal = {
    listeId: liste.id,
    einstellungen: { brettabstandCm: 30, wand: o.wand ?? 'helles-holz', brett: o.brett ?? 'walnuss', ...(o.wandBild ? { wandBild: o.wandBild } : {}) },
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
  if (o.zuletzt !== false) await w.einst.speichern('bibliothekZuletzt', liste.id);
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

void [funkeln, sortiere, lageVon, reihe, xVon, brettVon, hinweis];

const BILD_A = 'data:image/png;base64,QUFB';
const BILD_B = 'data:image/png;base64,QkJC';
/** Galerie für die Tests: liefert der Reihe nach die Bilder aus `bilder` (null = abgebrochen) und zählt Aufrufe. */
function galerie(...bilder: (string | null)[]) {
  const g = { aufrufe: 0, quelle: { galerie: async () => bilder[g.aufrufe++] ?? null, kamera: async () => null } };
  return g;
}
async function palette() {
  await tippe(q('[data-kopf-zauberstab]'));
  expect(q('[data-bibliothek-regal]')!.dataset.editor).toBe('an');
  await tippe(q('[data-werkzeug="palette"]'));
  expect(q('[data-aussehen]')).not.toBeNull();
}
const aktiv = (s: string) => q(s)?.getAttribute('data-aktiv');
const bretterVariante = () => alle('[data-brett]').map((b) => b.getAttribute('data-brett-variante'));
const winkelImRegal = (v: string) => alle('[data-brett]').every((b) => q(`[data-regal-winkel="${v}"]`, b) !== null);
const fertig = async () => {
  await tippe(q('[data-editor-fertig]'));
  await warte(80);
  expect(q('[data-bibliothek-regal]')!.dataset.editor).toBe('aus');
};
/** Eigenes Bild über Galerie und Zuschnitt übernehmen. */
async function bildUebernehmen(knopf: string) {
  await tippe(q(knopf));
  await warte(30);
  await vi.waitFor(() => expect(q('[data-hintergrund-zuschnitt]')).not.toBeNull(), W);
  await tippe(q('[data-zuschnitt-uebernehmen]'));
  await warte(40);
  await vi.waitFor(() => expect(q('[data-hintergrund-zuschnitt]')).toBeNull(), W);
}

describe('REQ-147 Aussehen der Bibliothek', () => {
  describe('AK-1 Ansicht „Aussehen“', () => {
    it('[REQ-147/AK-1] Vorschau, „Sichern“, „✕“, Bereiche Wand (Helles Holz, Eigenes Bild) und Regalbrett (Schlicht, Filigran, Ohne Halterung), Kopfschrift; aktuelle Wahl markiert, keine Themes', async () => {
      const w = await welt();
      await bibliothek(w, { plaetze: [[buch('A'), 1, 0]] });
      await zeige(w);
      await palette();
      const a = q('[data-aussehen]')!;
      expect(q('[data-aussehen-vorschau]', a)).not.toBeNull();
      expect(norm(q('[data-aussehen-sichern]', a)?.textContent)).toBe('Sichern');
      expect(q('[data-aussehen-verwerfen]', a)).not.toBeNull();
      expect(alle('[data-aussehen-reiter]', a).map((r) => r.getAttribute('data-aussehen-reiter'))).toEqual(['wand', 'brett', 'kopfschrift']);
      expect(alle('[data-aussehen-reiter]', a).map((r) => r.getAttribute('aria-label'))).toEqual(['Wand', 'Regalbrett', 'Kopfschrift']);
      expect(alle('[data-wand-option]', a).map((e) => norm(e.textContent))).toEqual(['Helles Holz', 'Eigenes Bild']);
      expect(alle('[data-brett-option]', a).map((e) => norm(e.textContent))).toEqual(['Schlicht', 'Filigran', 'Ohne Halterung']);
      expect(aktiv('[data-wand-option="helles-holz"]')).toBe('true');
      expect(aktiv('[data-wand-option="eigenes-bild"]')).toBe('false');
      expect(aktiv('[data-brett-option="schlicht"]')).toBe('true');
      expect(aktiv('[data-brett-option="filigran"]')).toBe('false');
      expect(aktiv('[data-brett-option="ohne"]')).toBe('false');
      expect(norm(a.textContent).toLowerCase()).not.toContain('theme');
      expect(q('[data-wand-anderes-bild]')).toBeNull();
    });

    it('[REQ-147/AK-1] beim Öffnen ist die gespeicherte Wahl der Bibliothek markiert (Filigran)', async () => {
      const w = await welt();
      await bibliothek(w, { brett: 'filigran' });
      await zeige(w);
      await palette();
      expect(aktiv('[data-brett-option="filigran"]')).toBe('true');
      expect(aktiv('[data-brett-option="schlicht"]')).toBe('false');
      expect(q('[data-aussehen-vorschau]')).toHaveAttribute('data-brett-variante', 'filigran');
    });
  });

  describe('AK-2 Regalbrett wählen und sichern', () => {
    it('[REQ-147/AK-2] Filigran: Vorschau sofort verschnörkelt, Regal bleibt Schlicht; Sichern + Fertig: alle Bretter Filigran, auch nach Neustart', async () => {
      const w = await welt();
      const { liste } = await bibliothek(w, { bretter: 3 });
      await zeige(w);
      await palette();
      await tippe(q('[data-brett-option="filigran"]'));
      expect(aktiv('[data-brett-option="filigran"]')).toBe('true');
      const v = q('[data-aussehen-vorschau]')!;
      expect(v).toHaveAttribute('data-brett-variante', 'filigran');
      expect(q('[data-regal-winkel="filigran"]', v)).not.toBeNull();
      expect(q('[data-regal-winkel="schlicht"]', v)).toBeNull();
      expect(bretterVariante()).toEqual(['schlicht', 'schlicht', 'schlicht']);
      expect(winkelImRegal('schlicht')).toBe(true);
      await tippe(q('[data-aussehen-sichern]'));
      expect(q('[data-aussehen]')).toBeNull();
      expect(bretterVariante()).toEqual(['filigran', 'filigran', 'filigran']);
      // vor „Fertig“ noch nicht gespeichert
      expect((await w.regale.regal(liste.id))!.einstellungen.brett).not.toBe('filigran');
      await fertig();
      expect(bretterVariante()).toEqual(['filigran', 'filigran', 'filigran']);
      expect(winkelImRegal('filigran')).toBe(true);
      await neustart();
      expect(bretterVariante()).toEqual(['filigran', 'filigran', 'filigran']);
      expect(winkelImRegal('filigran')).toBe(true);
    });
  });

  describe('AK-3 „✕“ verwirft', () => {
    it('[REQ-147/AK-3] „✕“ schließt, Regal zeigt Schlicht, beim erneuten Öffnen ist Schlicht markiert; „✕“ des Editors fragt nicht', async () => {
      const w = await welt();
      await bibliothek(w);
      await zeige(w);
      await palette();
      await tippe(q('[data-brett-option="filigran"]'));
      await tippe(q('[data-aussehen-verwerfen]'));
      expect(q('[data-aussehen]')).toBeNull();
      expect(bretterVariante()).toEqual(['schlicht', 'schlicht']);
      await tippe(q('[data-werkzeug="palette"]'));
      expect(aktiv('[data-brett-option="schlicht"]')).toBe('true');
      expect(aktiv('[data-brett-option="filigran"]')).toBe('false');
      await tippe(q('[data-aussehen-verwerfen]'));
      await tippe(q('[data-editor-abbrechen]'));
      expect(q('[data-rueckfrage-fenster="verwerfen"]')).toBeNull();
    });

    it('[REQ-147/AK-3] Android-Zurück wirkt in „Aussehen“ wie „✕“ (Auslegung)', async () => {
      const w = await welt();
      await bibliothek(w);
      await zeige(w);
      await palette();
      await tippe(q('[data-brett-option="filigran"]'));
      await act(async () => {
        window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
        await schlaf(40);
      });
      expect(q('[data-aussehen]')).toBeNull();
      expect(q('[data-bibliothek-regal]')!.dataset.editor).toBe('an');
      expect(bretterVariante()).toEqual(['schlicht', 'schlicht']);
    });
  });

  describe('AK-4 Eigenes Bild als Wand', () => {
    it('[REQ-147/AK-4] Galerie → Zuschnitt im Bildschirmformat → Übernehmen, Sichern, Fertig: Bild ist Wand, steht still, auch nach Neustart', async () => {
      const w = await welt();
      const { liste } = await bibliothek(w, { plaetze: [[buch('A'), 1, 0]] });
      const g = galerie(BILD_A);
      await zeige(w, { bildquelle: g.quelle });
      await palette();
      await tippe(q('[data-wand-option="eigenes-bild"]'));
      await warte(30);
      await vi.waitFor(() => expect(q('[data-hintergrund-zuschnitt]')).not.toBeNull(), W);
      expect(g.aufrufe).toBe(1);
      const rahmen = q('[data-zuschnitt-rahmen]')!;
      expect(Number(rahmen.getAttribute('data-verhaeltnis'))).toBeCloseTo(bildschirmVerhaeltnis(window.innerWidth, window.innerHeight), 3);
      expect(Number(rahmen.getAttribute('data-verhaeltnis'))).toBeLessThan(1); // Hochformat
      await tippe(q('[data-zuschnitt-uebernehmen]'));
      await warte(40);
      expect(aktiv('[data-wand-option="eigenes-bild"]')).toBe('true');
      expect(q('[data-aussehen-vorschau]')).toHaveAttribute('data-wand', 'eigenes-bild');
      // Regal dahinter noch unverändert
      expect(q('[data-wand]:not([data-aussehen-vorschau])')).toHaveAttribute('data-wand', 'helles-holz');
      await tippe(q('[data-aussehen-sichern]'));
      await fertig();
      const wand = q('[data-wand]')!;
      expect(wand).toHaveAttribute('data-wand', 'eigenes-bild');
      const r = (await w.regale.regal(liste.id))!;
      expect(r.einstellungen.wand).toBe('eigenes-bild');
      expect(r.einstellungen.wandBild).toBeTruthy();
      expect(wand).toHaveAttribute('data-wand-bild', r.einstellungen.wandBild!);
      const gespeichert = await bildspeicher.get(r.einstellungen.wandBild!, 'cover');
      expect(gespeichert).toBeTruthy();
      await vi.waitFor(() => expect(wand.style.backgroundImage).toContain(gespeichert!), W);
      // steht still: Wand liegt nicht im scrollenden Regal
      expect(wand.closest('[data-regal]')).toBeNull();
      expect(regalEl()!.contains(wand)).toBe(false);
      await neustart();
      const w2 = q('[data-wand]')!;
      expect(w2).toHaveAttribute('data-wand', 'eigenes-bild');
      await vi.waitFor(() => expect(w2.style.backgroundImage).toContain(gespeichert!), W);
    });
  });

  describe('AK-5 Abbrechen der Bildwahl', () => {
    it('[REQ-147/AK-5] Abbruch in der Galerie: Helles Holz bleibt markiert, Vorschau unverändert', async () => {
      const w = await welt();
      await bibliothek(w);
      const g = galerie(null);
      await zeige(w, { bildquelle: g.quelle });
      await palette();
      const vorher = q('[data-aussehen-vorschau]')!.outerHTML;
      await tippe(q('[data-wand-option="eigenes-bild"]'));
      await warte(30);
      expect(g.aufrufe).toBe(1);
      expect(q('[data-hintergrund-zuschnitt]')).toBeNull();
      expect(aktiv('[data-wand-option="helles-holz"]')).toBe('true');
      expect(aktiv('[data-wand-option="eigenes-bild"]')).toBe('false');
      expect(q('[data-aussehen-vorschau]')!.outerHTML).toBe(vorher);
    });

    it('[REQ-147/AK-5] Abbruch im Zuschnitt: Helles Holz bleibt markiert, Vorschau unverändert, nichts gespeichert', async () => {
      const w = await welt();
      const { liste } = await bibliothek(w);
      const g = galerie(BILD_A);
      await zeige(w, { bildquelle: g.quelle });
      await palette();
      const vorher = q('[data-aussehen-vorschau]')!.outerHTML;
      await tippe(q('[data-wand-option="eigenes-bild"]'));
      await vi.waitFor(() => expect(q('[data-hintergrund-zuschnitt]')).not.toBeNull(), W);
      await tippe(q('[data-zuschnitt-abbrechen]'));
      await warte(30);
      expect(q('[data-hintergrund-zuschnitt]')).toBeNull();
      expect(aktiv('[data-wand-option="helles-holz"]')).toBe('true');
      expect(q('[data-aussehen-vorschau]')!.outerHTML).toBe(vorher);
      await tippe(q('[data-aussehen-sichern]'));
      await tippe(q('[data-editor-abbrechen]'));
      expect(q('[data-rueckfrage-fenster="verwerfen"]')).toBeNull();
      expect((await w.regale.regal(liste.id))!.einstellungen.wandBild).toBeUndefined();
    });
  });

  describe('AK-6 Anderes Bild und zurück zu „Helles Holz“', () => {
    it('[REQ-147/AK-6] Bild A → „Anderes Bild“ B: B ist Wand; danach Helles Holz; „Eigenes Bild“ wählt wieder B ohne Galerie', async () => {
      const w = await welt();
      const idA = crypto.randomUUID();
      await bildspeicher.put(idA, 'cover', BILD_A);
      const { liste } = await bibliothek(w, { wand: 'eigenes-bild', wandBild: idA });
      const g = galerie(BILD_B);
      await zeige(w, { bildquelle: g.quelle });
      expect(q('[data-wand]')).toHaveAttribute('data-wand-bild', idA);
      await palette();
      expect(aktiv('[data-wand-option="eigenes-bild"]')).toBe('true');
      expect(q('[data-wand-anderes-bild]')).not.toBeNull();
      expect(norm(q('[data-wand-anderes-bild]')?.textContent)).toBe('Anderes Bild');
      await bildUebernehmen('[data-wand-anderes-bild]');
      expect(g.aufrufe).toBe(1);
      await tippe(q('[data-aussehen-sichern]'));
      await fertig();
      const r1 = (await w.regale.regal(liste.id))!;
      const idB = r1.einstellungen.wandBild!;
      expect(r1.einstellungen.wand).toBe('eigenes-bild');
      expect(idB).toBeTruthy();
      expect(idB).not.toBe(idA);
      expect(q('[data-wand]')).toHaveAttribute('data-wand-bild', idB);
      const urlB = await bildspeicher.get(idB, 'cover');
      expect(urlB).toBeTruthy();
      // zurück zu „Helles Holz“
      await palette();
      await tippe(q('[data-wand-option="helles-holz"]'));
      await tippe(q('[data-aussehen-sichern]'));
      await fertig();
      expect(q('[data-wand]')).toHaveAttribute('data-wand', 'helles-holz');
      expect((await w.regale.regal(liste.id))!.einstellungen.wand).toBe('helles-holz');
      // „Eigenes Bild“ wählt wieder B, ohne Galerie
      await palette();
      expect(aktiv('[data-wand-option="helles-holz"]')).toBe('true');
      await tippe(q('[data-wand-option="eigenes-bild"]'));
      await warte(30);
      expect(g.aufrufe).toBe(1);
      expect(q('[data-hintergrund-zuschnitt]')).toBeNull();
      expect(aktiv('[data-wand-option="eigenes-bild"]')).toBe('true');
      await vi.waitFor(() => expect(q('[data-aussehen-vorschau]')!.style.backgroundImage).toContain(urlB!), W);
      await tippe(q('[data-aussehen-sichern]'));
      await fertig();
      expect(q('[data-wand]')).toHaveAttribute('data-wand-bild', idB);
    });
  });

  describe('AK-7 Pro Bibliothek', () => {
    it('[REQ-147/AK-7] „Zuhause“ Filigran + Bild, „Büro“ bleibt Helles Holz und Schlicht', async () => {
      const w = await welt();
      const buero = await bibliothek(w, { name: 'Büro', zuletzt: false });
      const zuhause = await bibliothek(w, { name: 'Zuhause' });
      const g = galerie(BILD_A);
      await zeige(w, { bildquelle: g.quelle });
      expect(norm(q('[data-regal-name]')?.textContent)).toBe('Zuhause');
      await palette();
      await tippe(q('[data-brett-option="filigran"]'));
      await bildUebernehmen('[data-wand-option="eigenes-bild"]');
      await tippe(q('[data-aussehen-sichern]'));
      await fertig();
      expect(q('[data-wand]')).toHaveAttribute('data-wand', 'eigenes-bild');
      expect(bretterVariante()).toEqual(['filigran', 'filigran']);
      const rb = (await w.regale.regal(buero.liste.id))!;
      expect(rb.einstellungen.wand).toBe('helles-holz');
      expect(['walnuss', 'schlicht']).toContain(rb.einstellungen.brett);
      expect(rb.einstellungen.wandBild).toBeUndefined();
      // „Büro“ anzeigen
      await w.einst.speichern('bibliothekZuletzt', buero.liste.id);
      await neustart({ bildquelle: g.quelle });
      expect(norm(q('[data-regal-name]')?.textContent)).toBe('Büro');
      expect(q('[data-wand]')).toHaveAttribute('data-wand', 'helles-holz');
      expect(q('[data-wand]')).not.toHaveAttribute('data-wand-bild');
      expect(bretterVariante()).toEqual(['schlicht', 'schlicht']);
      const w3 = await welt();
      await w3.einst.speichern('bibliothekZuletzt', zuhause.liste.id);
      cleanup();
      await zeige(w3);
      expect(q('[data-wand]')).toHaveAttribute('data-wand', 'eigenes-bild');
      expect(bretterVariante()).toEqual(['filigran', 'filigran']);
    });
  });

  describe('AK-8 Verwerfen im Editor', () => {
    it('[REQ-147/AK-8] Filigran gesichert, „✕“ fragt „Änderungen verwerfen?“, „Verwerfen“: Schlicht, auch nach Neustart', async () => {
      const w = await welt();
      const { liste } = await bibliothek(w);
      await zeige(w);
      await palette();
      await tippe(q('[data-brett-option="filigran"]'));
      await tippe(q('[data-aussehen-sichern]'));
      expect(bretterVariante()).toEqual(['filigran', 'filigran']);
      await tippe(q('[data-editor-abbrechen]'));
      expect(norm(q('[data-rueckfrage-fenster="verwerfen"]')?.textContent)).toContain('Änderungen verwerfen?');
      await tippe(q('[data-verwerfen]'));
      expect(q('[data-bibliothek-regal]')!.dataset.editor).toBe('aus');
      expect(bretterVariante()).toEqual(['schlicht', 'schlicht']);
      expect((await w.regale.regal(liste.id))!.einstellungen.brett).not.toBe('filigran');
      await neustart();
      expect(bretterVariante()).toEqual(['schlicht', 'schlicht']);
    });

    it('[REQ-147/AK-8] auch ein neu gewähltes eigenes Bild wird verworfen und nicht abgelegt', async () => {
      const w = await welt();
      const { liste } = await bibliothek(w);
      const g = galerie(BILD_A);
      await zeige(w, { bildquelle: g.quelle });
      const put = vi.spyOn(bildspeicher, 'put');
      await palette();
      await bildUebernehmen('[data-wand-option="eigenes-bild"]');
      await tippe(q('[data-aussehen-sichern]'));
      expect(q('[data-wand]')).toHaveAttribute('data-wand', 'eigenes-bild');
      await tippe(q('[data-editor-abbrechen]'));
      await tippe(q('[data-verwerfen]'));
      expect(q('[data-wand]')).toHaveAttribute('data-wand', 'helles-holz');
      const r = (await w.regale.regal(liste.id))!;
      expect(r.einstellungen.wand).toBe('helles-holz');
      expect(r.einstellungen.wandBild).toBeUndefined();
      expect(put).not.toHaveBeenCalled();
      await neustart();
      expect(q('[data-wand]')).toHaveAttribute('data-wand', 'helles-holz');
    });
  });

  describe('AK-9 Unabhängig vom Bücherziel', () => {
    it('[REQ-147/AK-9] Bücherziel „Schlicht“ bleibt, wenn „Zuhause“ Filigran sichert', async () => {
      const w = await welt();
      await w.einst.speichern('regalBuecherziel', 'schlicht');
      await bibliothek(w);
      await zeige(w);
      await palette();
      await tippe(q('[data-brett-option="filigran"]'));
      await tippe(q('[data-aussehen-sichern]'));
      await fertig();
      expect(bretterVariante()).toEqual(['filigran', 'filigran']);
      expect(await w.einst.lesen('regalBuecherziel')).toBe('schlicht');
      expect(await regalVarianteLaden(w.einst)).toBe('schlicht');
      const frisch = await welt();
      expect(await regalVarianteLaden(frisch.einst)).toBe('schlicht');
    });
  });

  describe('AK-10 Bestehende Bibliotheken', () => {
    it('[REQ-147/AK-10] Bibliothek aus Teil A/B (Brett „walnuss“): Helles Holz und Schlicht, in „Aussehen“ markiert', async () => {
      const w = await welt();
      await bibliothek(w, { brett: 'walnuss', plaetze: [[buch('A'), 1, 0]] });
      await zeige(w);
      expect(q('[data-wand]')).toHaveAttribute('data-wand', 'helles-holz');
      expect(bretterVariante()).toEqual(['schlicht', 'schlicht']);
      expect(winkelImRegal('schlicht')).toBe(true);
      await palette();
      expect(aktiv('[data-wand-option="helles-holz"]')).toBe('true');
      expect(aktiv('[data-brett-option="schlicht"]')).toBe('true');
      await tippe(q('[data-aussehen-sichern]'));
      await tippe(q('[data-editor-abbrechen]'));
      expect(q('[data-rueckfrage-fenster="verwerfen"]')).toBeNull();
    });

    it('[REQ-147/AK-10] Grenzfall: bestehende Bibliothek ohne gespeichertes Aussehen zeigt Helles Holz und Schlicht, auch wenn im Profil „Filigran“ Standard ist', async () => {
      const w = await welt();
      // Bibliothek vor diesem REQ angelegt (z. B. über die Listen), noch nie im Reiter geöffnet → kein Regal gespeichert
      const alt: Liste = { id: crypto.randomUUID(), art: 'bibliothek', name: 'Alt' };
      await w.listen.listeSpeichern(alt);
      await w.einst.speichern('bibliothekZuletzt', alt.id);
      await w.einst.speichern('bibliothekStandardBrett', 'filigran');
      await zeige(w);
      expect(norm(q('[data-regal-name]')?.textContent)).toBe('Alt');
      expect(q('[data-wand]')).toHaveAttribute('data-wand', 'helles-holz');
      expect(bretterVariante().every((v) => v === 'schlicht')).toBe(true);
    });
  });
});
