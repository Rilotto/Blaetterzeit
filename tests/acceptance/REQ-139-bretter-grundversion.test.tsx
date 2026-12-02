/**
 * Akzeptanztests REQ-139 – Bretter: „+“-Brett, Brett entfernen, Brettabstand-Regler mit Mindestwert.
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

async function regler(wert: number | string) {
  await act(async () => {
    fireEvent.change(q('[data-brettabstand-regler]')!, { target: { value: String(wert) } });
    await schlaf(10);
  });
}
const wert = () => norm(q('[data-brettabstand-wert]')?.textContent);

describe('REQ-139 Bretter – Grundversion', () => {
  describe('AK-1 „+“-Brett nur im Editor', () => {
    it('[REQ-139/AK-1] zwei Bretter: im Editor ausgegrautes „+“-Brett unter Brett 2, in der normalen Ansicht nicht', async () => {
      const w = await welt();
      await bibliothek(w, 'Zuhause', { zuletzt: true });
      await zeige(w);
      expect(q('[data-plus-brett]')).toBeNull();
      await editor();
      const plus = q('[data-plus-brett]')!;
      expect(plus).not.toBeNull();
      expect(q('[data-brett-nr="2"]')!.compareDocumentPosition(plus) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(Number(plus.style.opacity)).toBeLessThan(1);
      expect(alle('[data-brett]')).toHaveLength(2); // „+“-Brett zählt nicht als Brett
      await tippe(q('[data-editor-abbrechen]'));
      expect(q('[data-plus-brett]')).toBeNull();
    });
  });

  describe('AK-2 Brett hinzufügen', () => {
    it('[REQ-139/AK-2] „+“-Brett und „Fertig“: drei Bretter im Brettabstand, auch nach Neustart', async () => {
      const w = await welt();
      const { liste } = await bibliothek(w, 'Zuhause', { zuletzt: true });
      await zeige(w);
      await editor();
      await tippe(q('[data-plus-brett]'));
      expect(alle('[data-brett]')).toHaveLength(3);
      expect(q('[data-brett-nr="3"]')!.compareDocumentPosition(q('[data-plus-brett]')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      await tippe(q('[data-editor-fertig]'));
      await warte(80);
      await neustart();
      const bretter = alle('[data-brett]');
      expect(bretter).toHaveLength(3);
      for (const b of bretter) expect(px(b.style.height)).toBeCloseTo(px(bretter[0].style.height), 3);
      const w2 = await welt();
      expect((await w2.regale.regal(liste.id))!.bretter).toHaveLength(3);
    });
  });

  describe('AK-3 Brett entfernen', () => {
    it('[REQ-139/AK-3] Brett 2 („Alpha“, „Beta“) entfernen: zwei Bretter, „Gamma“ auf Brett 2 an bisheriger Position, „Alpha“/„Beta“ in der Liste, nicht ausgestellt', async () => {
      const w = await welt();
      const [alpha, beta, gamma, oben] = [buch('Alpha'), buch('Beta'), buch('Gamma'), buch('Oben')];
      const { liste } = await bibliothek(w, 'Zuhause', { bretter: 3, plaetze: [[oben, 1, 5], [alpha, 2, 0], [beta, 2, 10], [gamma, 3, 12]], zuletzt: true });
      await zeige(w);
      await editor();
      expect(q('[data-brett-entfernen]')).toBeNull(); // nur im Werkzeug „Bretter“
      await tippe(q('[data-werkzeug="bretter"]'));
      expect(alle('[data-brett-entfernen]')).toHaveLength(3);
      const brett2 = q('[data-brett-nr="2"]')!.dataset.brett!;
      await tippe(q(`[data-brett-entfernen="${brett2}"]`));
      expect(q('[data-rueckfrage-fenster]')).toBeNull();
      expect(alle('[data-brett]')).toHaveLength(2);
      expect([brettVon(gamma), xVon(gamma)]).toEqual([2, 12]);
      expect([brettVon(oben), xVon(oben)]).toEqual([1, 5]);
      expect(buchEl(alpha)).toBeNull();
      expect(buchEl(beta)).toBeNull();
      expect(norm(q('[data-regal-anzahl]')?.textContent)).toBe('4 Bücher');
      await tippe(q('[data-werkzeug="hand"]'));
      await tippe(q('[data-buecher-hinzufuegen]'));
      await vi.waitFor(() => expect(q(`[data-buecherauswahl-buch="${alpha.id}"]`)).not.toBeNull(), W);
      expect(norm(q(`[data-buecherauswahl-buch="${alpha.id}"] [data-buecherauswahl-kennzeichnung]`)?.textContent)).toBe('Nicht ausgestellt');
      expect(norm(q(`[data-buecherauswahl-buch="${beta.id}"] [data-buecherauswahl-kennzeichnung]`)?.textContent)).toBe('Nicht ausgestellt');
      await tippe(q('[data-buecherauswahl-schliessen]'));
      await tippe(q('[data-editor-fertig]'));
      await warte(80);
      const w2 = await neustart();
      expect(alle('[data-brett]')).toHaveLength(2);
      expect([brettVon(gamma), xVon(gamma)]).toEqual([2, 12]);
      expect((await w2.listen.zugehoerigkeiten()).filter((z) => z.listeId === liste.id).map((z) => z.buchId).sort()).toEqual([alpha.id, beta.id, gamma.id, oben.id].sort());
    });

    it('[REQ-139/AK-3] nur noch ein Brett: „Brett entfernen“ wird nicht angeboten', async () => {
      const w = await welt();
      await bibliothek(w, 'Zuhause', { zuletzt: true });
      await zeige(w);
      await editor();
      await tippe(q('[data-werkzeug="bretter"]'));
      await tippe(alle('[data-brett-entfernen]')[0]);
      expect(alle('[data-brett]')).toHaveLength(1);
      expect(alle('[data-brett-entfernen]')).toHaveLength(0);
    });
  });

  describe('AK-4 Brettabstand einstellen', () => {
    it('[REQ-139/AK-4] Regler auf 35,0 cm, „Fertig“: alle Bretter 35,0 cm (206,5 dp ± 1) auseinander, auch nach Neustart', async () => {
      const w = await welt();
      const hoch = buch('Hoch', [15, 20, 3]);
      await bibliothek(w, 'Zuhause', { bretter: 3, plaetze: [[hoch, 1, 0]], zuletzt: true });
      await zeige(w);
      await editor();
      await tippe(q('[data-werkzeug="bretter"]'));
      expect(wert()).toBe('30,0 cm');
      const r = q('[data-brettabstand-regler]') as HTMLInputElement;
      expect([r.min, r.max, r.step]).toEqual(['15', '45', '0.5']);
      await regler(35);
      expect(wert()).toBe('35,0 cm');
      // sofort für alle Bretter
      for (const b of alle('[data-brett]')) expect(Math.abs(px(b.style.height) - 9 - 206.5)).toBeLessThanOrEqual(1);
      await tippe(q('[data-editor-fertig]'));
      await warte(80);
      await neustart();
      expect(abstandCm()).toBe(35);
      for (const b of alle('[data-brett]')) expect(Math.abs(px(b.style.height) - 9 - 206.5)).toBeLessThanOrEqual(1);
    });

    it('[REQ-139/AK-4] Grenzfälle Regler: Schrittweite 0,5 und Obergrenze 45', async () => {
      const w = await welt();
      await bibliothek(w, 'Zuhause', { zuletzt: true });
      await zeige(w);
      await editor();
      await tippe(q('[data-werkzeug="bretter"]'));
      await regler(33.2);
      expect(wert()).toBe('33,0 cm');
      await regler(45);
      expect(wert()).toBe('45,0 cm');
      await regler(15.5);
      expect(wert()).toBe('15,5 cm');
    });
  });

  describe('AK-5 Mindestwert mit Hinweis', () => {
    it('[REQ-139/AK-5] höchstes Buch 23,5 cm: Regler stoppt bei 26,5 cm, Hinweis „Kleiner geht nicht – das höchste Buch braucht den Platz“', async () => {
      const w = await welt();
      const hoch = buch('Hoch', [15, 23.5, 3]);
      await bibliothek(w, 'Zuhause', { plaetze: [[hoch, 2, 0]], zuletzt: true });
      await zeige(w);
      await editor();
      await tippe(q('[data-werkzeug="bretter"]'));
      await regler(15);
      expect(wert()).toBe('26,5 cm');
      expect(hinweis()).toBe('Kleiner geht nicht – das höchste Buch braucht den Platz');
      expect(abstandCm()).toBe(26.5);
    });

    it.each([
      ['höchstes Buch 10,0 cm', [10, false]],
      ['keine ausgestellten Bücher', [0, false]],
    ] as const)('[REQ-139/AK-5] %s: bis 15,0 cm ohne Hinweis', async (_n, [h]) => {
      const w = await welt();
      const b = buch('Klein', [8, h || 10, 2]);
      await bibliothek(w, 'Zuhause', { plaetze: h ? [[b, 1, 0]] : [], nurListe: h ? [] : [b], zuletzt: true });
      await zeige(w);
      await editor();
      await tippe(q('[data-werkzeug="bretter"]'));
      await regler(15);
      expect(wert()).toBe('15,0 cm');
      expect(q('[data-hinweis]')).toBeNull();
    });

    it('[REQ-139/AK-5] Logik: mindestBrettabstand an den Grenzen (Höhengrenze genau erreicht bzw. knapp überschritten)', async () => {
      const { mindestBrettabstand } = await import('@/bibliothek/logik');
      const r = (h: number): [Regal, (id: string) => { breite: number; hoehe: number; dicke: number }] => [
        {
          listeId: 'l',
          einstellungen: { brettabstandCm: 30, wand: 'helles-holz', brett: 'walnuss' },
          bretter: [{ id: 'b1', name: '', gesperrt: false }],
          objekte: [{ id: 'o', art: 'buch', buchId: 'x', brettId: 'b1', xCm: 0, lage: 'ruecken', liegtAuf: null, fixiert: false }],
        },
        () => ({ breite: 15, hoehe: h, dicke: 3 }),
      ];
      expect(mindestBrettabstand(...r(23.5))).toBe(26.5);
      expect(mindestBrettabstand(...r(27))).toBe(30);
      expect(mindestBrettabstand(...r(27.01))).toBe(30.5);
      expect(mindestBrettabstand(...r(13.5))).toBe(15);
      expect(mindestBrettabstand(...r(13.6))).toBe(15.5);
      expect(mindestBrettabstand(...r(10))).toBe(15);
    });
  });

  describe('AK-6 Liegende Bücher zählen mit ihrer sichtbaren Höhe', () => {
    it('[REQ-139/AK-6] nur „Alpha“ liegend (sichtbare Höhe 3,0 cm): Regler bis 15,0 cm', async () => {
      const w = await welt();
      const alpha = buch('Alpha', [15, 22, 3]);
      await bibliothek(w, 'Zuhause', { plaetze: [[alpha, 1, 0, 'liegend']], zuletzt: true });
      await zeige(w);
      await editor();
      await tippe(q('[data-werkzeug="bretter"]'));
      await regler(15);
      expect(wert()).toBe('15,0 cm');
      expect(q('[data-hinweis]')).toBeNull();
    });
  });
});
