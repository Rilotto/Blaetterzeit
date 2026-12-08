/**
 * Akzeptanztests REQ-137 – Bücherauswahl, automatisches Platzieren, Leuchtrahmen, Ziehen aus dem Fenster.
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

const zeileB = (b: Buch) => q(`[data-buecherauswahl-buch="${b.id}"]`);
const hakenB = (b: Buch) => q(`[data-buecherauswahl-haken="${b.id}"]`)?.getAttribute('aria-checked') === 'true';
const kennz = (b: Buch) => norm(q('[data-buecherauswahl-kennzeichnung]', zeileB(b)!)?.textContent);
const angezeigt = () => alle('[data-buecherauswahl-buch]').map((e) => norm(q('div > div', e)?.textContent ?? e.textContent));
const aenderungen = () => norm(q('[data-buecherauswahl-aenderungen]')?.textContent);
async function suche(t: string) {
  await act(async () => {
    fireEvent.change(q('[data-buecherauswahl-suche]')!, { target: { value: t } });
    await schlaf(20);
  });
}
async function auswahlOffen() {
  await tippe(q('[data-kopf-plus]'));
  await vi.waitFor(() => expect(alle('[data-buecherauswahl-buch]').length).toBeGreaterThan(0), W);
}
/** Zeile gedrückt halten (Haltedauer), ohne loszulassen. */
async function zeileHalten(b: Buch, x = 120, y = 600) {
  letzter = { clientX: x, clientY: y };
  await act(async () => {
    fireEvent.pointerDown(zeileB(b)!, letzter);
    await schlaf(470);
  });
}
/** „Alpha“ ausgestellt (Brett 2, 0,0 cm), „Beta“ nur in der Liste, „Gamma“ gespeichert (Yarros, Saga „The Empyrean“ Band 1). */
async function grund(o: { gammaDicke?: number } = {}) {
  const w = await welt();
  const alpha = buch('Alpha', [15, 22, 3], { vorname: 'Anna', nachname: 'Berg' });
  const beta = buch('Beta', [15, 22, 3], { vorname: 'Carl', nachname: 'Zander' });
  const gamma = buch('Gamma', [15, 22, o.gammaDicke ?? 4], { vorname: 'Rebecca', nachname: 'Yarros', bandnummer: 1 } as Partial<Buch>);
  await speichern(w, gamma);
  const saga: Liste = { id: crypto.randomUUID(), art: 'saga', name: 'The Empyrean' };
  await w.listen.listeSpeichern(saga);
  await w.listen.zuordnen({ listeId: saga.id, buchId: gamma.id });
  const { liste } = await bibliothek(w, 'Zuhause', { plaetze: [[alpha, 2, 0]], nurListe: [beta], zuletzt: true });
  await zeige(w);
  return { w, alpha, beta, gamma, liste };
}

describe('REQ-137 Bücherauswahl und automatisches Platzieren', () => {
  describe('AK-1 Aufbau des Fensters', () => {
    it('[REQ-137/AK-1] Plus: „Hinzufügen zu „Zuhause““, „2 in dieser Bibliothek“, Suche, fünf Pillen („Bücher“ aktiv), „3 Bücher“, „A–Z“, „Alle drin“, Schalter, „Noch keine Änderungen“', async () => {
      const { alpha, beta, gamma } = await grund();
      await auswahlOffen();
      expect(norm(q('[data-buecherauswahl-titel]')?.textContent)).toBe('Hinzufügen zu „Zuhause“');
      expect(norm(q('[data-buecherauswahl-anzahl-bibliothek]')?.textContent)).toBe('2 in dieser Bibliothek');
      expect(q('[data-buecherauswahl-schliessen]')).not.toBeNull();
      expect(q('[data-buecherauswahl-suche]')).not.toBeNull();
      expect(alle('[data-buecherauswahl-pille]').map((e) => norm(e.textContent))).toEqual(['Bücher', 'Sagas', 'Autoren', 'Sammlungen', 'Nicht ausgestellt']);
      expect(q('[data-buecherauswahl-pille="buecher"]')).toHaveAttribute('aria-pressed', 'true');
      expect(alle('[data-buecherauswahl-pille][aria-pressed="true"]')).toHaveLength(1);
      expect(norm(q('[data-buecherauswahl-anzahl]')?.textContent)).toBe('3 Bücher');
      expect(norm(q('[data-buecherauswahl-sortierung]')?.textContent)).toBe('A–Z');
      expect(norm(q('[data-buecherauswahl-alle-drin]')?.textContent)).toBe('Alle drin');
      expect(norm(q('[data-buecherauswahl-ausblenden]')?.textContent)).toBe('Bücher ausblenden, die schon in dieser Bibliothek sind');
      expect(aenderungen()).toBe('Noch keine Änderungen');
      expect(alle('[data-buecherauswahl-buch]').map((e) => e.dataset.buecherauswahlBuch)).toEqual([alpha.id, beta.id, gamma.id]);
      expect([hakenB(alpha), kennz(alpha)]).toEqual([true, 'In dieser Bibliothek']);
      expect([hakenB(beta), kennz(beta)]).toEqual([true, 'Nicht ausgestellt']);
      expect([hakenB(gamma), kennz(gamma)]).toEqual([false, '']);
      expect(q('[data-buecherauswahl-hinzufuegen]')).toBeDisabled();
    });
  });

  describe('AK-2 Suche, Pillen und Schalter', () => {
    it('[REQ-137/AK-2] „yarros“ findet nur „Gamma“; Sagas, Autoren, Nicht ausgestellt, Schalter', async () => {
      const { alpha, beta, gamma } = await grund();
      await auswahlOffen();
      const ids = () => alle('[data-buecherauswahl-buch]').map((e) => e.dataset.buecherauswahlBuch);
      await suche('yarros');
      expect(ids()).toEqual([gamma.id]);
      await suche('GAMMA');
      expect(ids()).toEqual([gamma.id]);
      await suche('xyz');
      expect(norm(q('[data-buecherauswahl-leer]')?.textContent)).toBe('Keine Bücher gefunden');
      await suche('');
      await tippe(q('[data-buecherauswahl-pille="sagas"]'));
      const gruppen = () => alle('[data-buecherauswahl-gruppe]').map((g) => [g.dataset.buecherauswahlGruppe, alle('[data-buecherauswahl-buch]', g).map((e) => e.dataset.buecherauswahlBuch)]);
      expect(gruppen()).toEqual([
        ['The Empyrean', [gamma.id]],
        ['Einzelbände', [alpha.id, beta.id]],
      ]);
      expect(norm(q('[data-buecherauswahl-gruppe="The Empyrean"] [data-buecherauswahl-gruppe-anzahl]')?.textContent)).toBe('1');
      expect(q('[data-buecherauswahl-sortierung]')).toBeNull();
      await tippe(q('[data-buecherauswahl-pille="autoren"]'));
      // je Autor eine Gruppe, nach Nachname A–Z: Berg, Yarros, Zander
      expect(gruppen()).toEqual([
        ['Anna Berg', [alpha.id]],
        ['Rebecca Yarros', [gamma.id]],
        ['Carl Zander', [beta.id]],
      ]);
      await tippe(q('[data-buecherauswahl-pille="nicht"]'));
      expect(ids()).toEqual([beta.id]);
      expect(q('[data-buecherauswahl-sortierung]')).not.toBeNull();
      await tippe(q('[data-buecherauswahl-pille="buecher"]'));
      await tippe(q('[data-buecherauswahl-ausblenden]'));
      expect(ids()).toEqual([gamma.id]);
    });

    it('[REQ-137/AK-2] Sammlungen: zuerst die Sammlungen mit Anzahl, Antippen zeigt deren Bücher, „‹ Sammlungen“ zurück', async () => {
      const { w, gamma } = await grund();
      const samm: Liste = { id: crypto.randomUUID(), art: 'sammlung', name: 'Lieblinge' };
      await w.listen.listeSpeichern(samm);
      await w.listen.zuordnen({ listeId: samm.id, buchId: gamma.id });
      cleanup();
      await zeige(w);
      await auswahlOffen();
      await tippe(q('[data-buecherauswahl-pille="sammlungen"]'));
      expect(norm(q(`[data-buecherauswahl-sammlung="${samm.id}"]`)?.textContent)).toMatch(/^Lieblinge · 1 Buch/);
      await tippe(q(`[data-buecherauswahl-sammlung="${samm.id}"]`));
      expect(alle('[data-buecherauswahl-buch]').map((e) => e.dataset.buecherauswahlBuch)).toEqual([gamma.id]);
      await tippe(q('[data-buecherauswahl-zurueck-sammlungen]'));
      expect(q(`[data-buecherauswahl-sammlung="${samm.id}"]`)).not.toBeNull();
    });
  });

  describe('AK-3 Haken und „Alle drin“', () => {
    it('[REQ-137/AK-3] „Gamma“ antippen: Haken, „1 Änderung“, „Hinzufügen“ bedienbar; erneut: „Noch keine Änderungen“; „Alle drin“: alle drei angehakt', async () => {
      const { alpha, beta, gamma } = await grund();
      await auswahlOffen();
      await tippe(zeileB(gamma));
      expect(hakenB(gamma)).toBe(true);
      expect(aenderungen()).toBe('1 Änderung');
      expect(q('[data-buecherauswahl-hinzufuegen]')).not.toBeDisabled();
      await tippe(zeileB(gamma));
      expect(hakenB(gamma)).toBe(false);
      expect(aenderungen()).toBe('Noch keine Änderungen');
      expect(q('[data-buecherauswahl-hinzufuegen]')).toBeDisabled();
      // Haken direkt antippen schaltet ebenfalls um; zwei Änderungen
      await tippe(q(`[data-buecherauswahl-haken="${alpha.id}"]`));
      await tippe(q(`[data-buecherauswahl-haken="${gamma.id}"]`));
      expect(aenderungen()).toBe('2 Änderungen');
      await tippe(q('[data-buecherauswahl-alle-drin]'));
      expect([hakenB(alpha), hakenB(beta), hakenB(gamma)]).toEqual([true, true, true]);
    });
  });

  describe('AK-4 Automatisch platziert, ganz rechts auf dem untersten Brett', () => {
    it('[REQ-137/AK-4] erst „Gamma“ (4,0), dann „Delta“ (2,0): Gamma 60,4–64,4, Delta 58,4–60,4 auf Brett 2, Rücken vorn, in der Liste, Kopf aktualisiert, Regal gescrollt', async () => {
      const w = await welt();
      const alpha = buch('Alpha');
      const gamma = buch('Gamma', [15, 22, 4]);
      const delta = buch('Delta', [15, 22, 2]);
      await speichern(w, gamma, delta);
      await bibliothek(w, 'Zuhause', { plaetze: [[alpha, 2, 0]], zuletzt: true });
      await zeige(w);
      await auswahlOffen();
      await tippe(zeileB(gamma));
      await tippe(zeileB(delta));
      const scroll = Element.prototype.scrollIntoView as unknown as ReturnType<typeof vi.fn>;
      scroll.mockClear();
      await tippe(q('[data-buecherauswahl-hinzufuegen]'));
      expect(q('[data-buecherauswahl]')).toBeNull();
      expect([brettVon(gamma), buchEl(gamma)!.dataset.lage]).toEqual([2, 'ruecken']);
      expect(xVon(gamma)).toBeCloseTo(60.4, 1);
      expect(xVon(gamma) + 4).toBeCloseTo(Number(regalEl()!.dataset.brettbreiteCm), 1);
      expect([brettVon(delta), buchEl(delta)!.dataset.lage]).toEqual([2, 'ruecken']);
      expect(xVon(delta)).toBeCloseTo(58.4, 1);
      expect(xVon(alpha)).toBe(0);
      expect(norm(q('[data-regal-anzahl]')?.textContent)).toBe('3 Bücher');
      await warte(40);
      const gescrollt = scroll.mock.contexts as Element[];
      expect(gescrollt.some((el) => el === buchEl(gamma) || el === buchEl(delta))).toBe(true);
    });

    it('[REQ-137/AK-4] Logik: rechtester freier Platz – auch eine Lücke links vom nächsten Buch, Reihenfolge des Anhakens', async () => {
      const { automatischPlatzieren } = await import('@/bibliothek/logik');
      const dicke: Record<string, number> = { x: 10, g: 4, d: 2, e: 5 };
      const ctx = { brettbreiteCm: 20, masse: (id: string) => ({ breite: 15, hoehe: 22, dicke: dicke[id] ?? 3 }) };
      const regal: Regal = {
        listeId: 'l',
        einstellungen: { brettabstandCm: 30, wand: 'helles-holz', brett: 'walnuss' },
        bretter: [{ id: 'b1', name: '', gesperrt: false }, { id: 'b2', name: '', gesperrt: false }],
        objekte: [{ id: 'ox', art: 'buch', buchId: 'x', brettId: 'b2', xCm: 8, lage: 'ruecken', liegtAuf: null, fixiert: false }],
      };
      // b2: x steht 8–18, rechts 2 cm frei, links 8 cm frei
      const r = automatischPlatzieren(regal, ['g', 'd', 'e'], ctx);
      const pos = Object.fromEntries(r.regal.objekte.map((o) => [o.buchId, [r.regal.bretter.findIndex((b) => b.id === o.brettId) + 1, o.xCm, o.lage]]));
      expect(pos.g).toEqual([2, 4, 'ruecken']); // passt nicht rechts (2 cm) → links neben x: 4–8
      expect(pos.d).toEqual([2, 18, 'ruecken']); // 2 cm passt bündig rechts am Ende
      expect(r.regal.bretter).toHaveLength(3); // e (5 cm) passt nicht mehr → neues Brett, ganz rechts
      expect(pos.e).toEqual([3, 15, 'ruecken']);
      expect(r.platziert).toEqual(['g', 'd', 'e']);
    });
  });

  describe('AK-5 Unterstes Brett voll: neues Brett', () => {
    it('[REQ-137/AK-5] unterstes Brett hat nur 1,0 cm frei, „Gamma“ (4,0): ein Brett mehr, „Gamma“ darauf ganz rechts', async () => {
      const w = await welt();
      const dicke = [10, 10, 10, 10, 10, 10, 3.4];
      const voll = dicke.map((d, i) => buch(`V${i}`, [15, 22, d]));
      let x = 0;
      const plaetze: Platz[] = voll.map((b, i) => {
        const p: Platz = [b, 2, x];
        x += dicke[i];
        return p;
      });
      const gamma = buch('Gamma', [15, 22, 4]);
      const delta = buch('Delta', [15, 22, 2]);
      await speichern(w, gamma, delta);
      await bibliothek(w, 'Zuhause', { plaetze, zuletzt: true });
      await zeige(w);
      await auswahlOffen();
      await tippe(zeileB(gamma));
      await tippe(zeileB(delta));
      await tippe(q('[data-buecherauswahl-hinzufuegen]'));
      expect(alle('[data-brett]')).toHaveLength(3);
      expect(brettVon(gamma)).toBe(3);
      expect(xVon(gamma) + 4).toBeCloseTo(Number(regalEl()!.dataset.brettbreiteCm), 1);
      // weitere folgen links daneben auf dem neuen Brett
      expect(brettVon(delta)).toBe(3);
      expect(xVon(delta) + 2).toBeCloseTo(xVon(gamma), 1);
      // Brett 1 (oben) bleibt leer – es wird nicht nach oben ausgewichen
      expect(alle('[data-brett-nr="1"] [data-regal-buch]')).toHaveLength(0);
    });
  });

  describe('AK-6 Zu hohes Buch: nicht ausgestellt mit Hinweis', () => {
    it('[REQ-137/AK-6] „Riese“ 28,0 cm: Hinweis „Regalabstand für dieses Buch zu gering“, in der Liste, nicht im Regal, kein Brett angelegt', async () => {
      const w = await welt();
      const riese = buch('Riese', [15, 28, 4]);
      const riese2 = buch('Riese2', [15, 29, 4]);
      await speichern(w, riese, riese2);
      await bibliothek(w, 'Zuhause', { zuletzt: true });
      await zeige(w);
      await auswahlOffen();
      await tippe(zeileB(riese));
      await tippe(zeileB(riese2));
      await tippe(q('[data-buecherauswahl-hinzufuegen]'));
      expect(alle('[data-hinweis]')).toHaveLength(1);
      expect(hinweis()).toBe('Regalabstand für dieses Buch zu gering');
      expect(buchEl(riese)).toBeNull();
      expect(alle('[data-brett]')).toHaveLength(2);
      expect(norm(q('[data-regal-anzahl]')?.textContent)).toBe('2 Bücher');
      await tippe(q('[data-buecher-hinzufuegen]'));
      expect(hakenB(riese)).toBe(true);
      expect(kennz(riese)).toBe('Nicht ausgestellt');
    });
  });

  describe('AK-7 Leuchtrahmen', () => {
    it('[REQ-137/AK-7] automatisch platziert: beide leuchten; nach Antippen von „Gamma“ nur „Delta“; nach „Fertig“ keines', async () => {
      const w = await welt();
      const gamma = buch('Gamma', [15, 22, 4]);
      const delta = buch('Delta', [15, 22, 2]);
      await speichern(w, gamma, delta);
      await bibliothek(w, 'Zuhause', { zuletzt: true });
      await zeige(w);
      await auswahlOffen();
      await tippe(zeileB(gamma));
      await tippe(zeileB(delta));
      await tippe(q('[data-buecherauswahl-hinzufuegen]'));
      expect(buchEl(gamma)).toHaveAttribute('data-leuchtrahmen');
      expect(buchEl(delta)).toHaveAttribute('data-leuchtrahmen');
      expect(buchEl(gamma)!.style.animation).toMatch(/infinite/);
      await tippe(buchEl(gamma));
      expect(buchEl(gamma)).not.toHaveAttribute('data-leuchtrahmen');
      expect(buchEl(delta)).toHaveAttribute('data-leuchtrahmen');
      await tippe(q('[data-editor-fertig]'));
      await warte(60);
      expect(alle('[data-leuchtrahmen]')).toHaveLength(0);
    });

    it('[REQ-137/AK-7] Farbrolle „Leuchtrahmen“ ist zentral definiert', async () => {
      const farben = await import('@/theme/farben');
      expect(JSON.stringify(farben)).toMatch(/leuchtrahmen/i);
    });
  });

  describe('AK-8 Haken entfernen', () => {
    it('[REQ-137/AK-8] Haken bei „Alpha“ entfernt, „Hinzufügen“: weder Regal noch Liste; nach „Fertig“ auch nach Neustart', async () => {
      const { w, alpha, liste } = await grund();
      await auswahlOffen();
      await tippe(zeileB(alpha));
      await tippe(q('[data-buecherauswahl-hinzufuegen]'));
      expect(buchEl(alpha)).toBeNull();
      expect(norm(q('[data-regal-anzahl]')?.textContent)).toBe('1 Buch');
      // noch nicht gespeichert
      expect((await w.listen.zugehoerigkeiten()).some((z) => z.listeId === liste.id && z.buchId === alpha.id)).toBe(true);
      await tippe(q('[data-editor-fertig]'));
      await warte(80);
      const w2 = await neustart();
      expect(buchEl(alpha)).toBeNull();
      expect((await w2.listen.zugehoerigkeiten()).some((z) => z.listeId === liste.id && z.buchId === alpha.id)).toBe(false);
      expect((await w2.regale.regal(liste.id))!.objekte).toEqual([]);
    });
  });

  describe('AK-9 Schließen ohne „Hinzufügen“', () => {
    it.each(['✕', 'außerhalb', 'Zurück-Taste'])('[REQ-137/AK-9] „Gamma“ angehakt, „Alpha“ abgehakt, Schließen über %s: Liste und Regal unverändert', async (weg) => {
      const { alpha, gamma } = await grund();
      await auswahlOffen();
      await tippe(zeileB(gamma));
      await tippe(zeileB(alpha));
      if (weg === '✕') await tippe(q('[data-buecherauswahl-schliessen]'));
      else if (weg === 'außerhalb') await tippe(q('[data-buecherauswahl-aussen]'));
      else
        await act(async () => {
          window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
          await schlaf(40);
        });
      expect(q('[data-buecherauswahl]')).toBeNull();
      expect(buchEl(alpha)).not.toBeNull();
      expect(buchEl(gamma)).toBeNull();
      expect(norm(q('[data-regal-anzahl]')?.textContent)).toBe('2 Bücher');
      // keine Änderung → „✕“ des Editors ohne Rückfrage
      await tippe(q('[data-editor-abbrechen]'));
      expect(q('[data-rueckfrage-fenster="verwerfen"]')).toBeNull();
    });
  });

  describe('AK-10 Ziehen aus dem Fenster', () => {
    it('[REQ-137/AK-10] „Gamma“ gedrückt halten, auf Brett 1 ziehen, mit Rahmen loslassen: Fenster weg, Rücken vorn unter dem Finger; danach am Zielplatz ohne Leuchtrahmen, in der Liste; Fenster wieder da mit Haken und „In dieser Bibliothek“', async () => {
      const w = await welt();
      const gamma = buch('Gamma', [15, 22, 4]);
      const delta = buch('Delta', [15, 22, 2]);
      await speichern(w, gamma, delta);
      await bibliothek(w, 'Zuhause', { zuletzt: true });
      await zeige(w);
      await auswahlOffen();
      await tippe(zeileB(delta)); // bisherige Haken-Änderung
      await zeileHalten(gamma);
      expect(q('[data-buecherauswahl]')).toBeNull();
      expect(q(`[data-gegriffen="${gamma.id}"]`)).not.toBeNull();
      expect(q('[data-gegriffen]')!.dataset.lage).toBe('ruecken');
      await ziehe(1, 20);
      expect(rahmenBrett()).toBe(1);
      expect(rahmenX()).toBeCloseTo(18, 2);
      await loslassen();
      expect(brettVon(gamma)).toBe(1);
      expect(xVon(gamma)).toBeCloseTo(18, 2);
      expect(buchEl(gamma)).not.toHaveAttribute('data-leuchtrahmen');
      expect(norm(q('[data-regal-anzahl]')?.textContent)).toBe('1 Buch');
      await vi.waitFor(() => expect(q('[data-buecherauswahl]')).not.toBeNull(), W);
      expect(hakenB(gamma)).toBe(true);
      expect(kennz(gamma)).toBe('In dieser Bibliothek');
      expect(hakenB(delta)).toBe(true);
      expect(aenderungen()).toBe('1 Änderung');
    });

    it('[REQ-137/AK-10] ohne Rahmen losgelassen (über dem Kopf): nicht ausgestellt und nicht in die Liste aufgenommen, Fenster wieder da', async () => {
      const w = await welt();
      const gamma = buch('Gamma', [15, 22, 4]);
      await speichern(w, gamma);
      await bibliothek(w, 'Zuhause', { zuletzt: true });
      await zeige(w);
      await auswahlOffen();
      await zeileHalten(gamma);
      await zieheXY(200, OBEN - 30);
      await loslassen();
      expect(buchEl(gamma)).toBeNull();
      expect(norm(q('[data-regal-anzahl]')?.textContent)).toBe('0 Bücher');
      await vi.waitFor(() => expect(q('[data-buecherauswahl]')).not.toBeNull(), W);
      expect(hakenB(gamma)).toBe(false);
    });

    it('[REQ-137/AK-10] zu hoch für das Fach: kein Rahmen, Hinweis, nicht aufgenommen', async () => {
      const w = await welt();
      const riese = buch('Riese', [15, 28, 4]);
      await speichern(w, riese);
      await bibliothek(w, 'Zuhause', { zuletzt: true });
      await zeige(w);
      await auswahlOffen();
      await zeileHalten(riese);
      await ziehe(1, 20);
      expect(rahmen()).toBeNull();
      await loslassen();
      expect(hinweis()).toBe('Regalabstand für dieses Buch zu gering');
      expect(buchEl(riese)).toBeNull();
      expect(norm(q('[data-regal-anzahl]')?.textContent)).toBe('0 Bücher');
    });
  });

  describe('AK-11 Bereits ausgestellt / nicht ausgestellt', () => {
    it('[REQ-137/AK-11] „Alpha“ (ausgestellt) gedrückt halten: „Dieses Buch steht schon in dieser Bibliothek“, nichts gegriffen; „Beta“ lässt sich ins Regal ziehen', async () => {
      const { alpha, beta } = await grund();
      await auswahlOffen();
      await zeileHalten(alpha);
      expect(q('[data-gegriffen]')).toBeNull();
      expect(hinweis()).toBe('Dieses Buch steht schon in dieser Bibliothek');
      expect(q('[data-buecherauswahl]')).not.toBeNull();
      await act(async () => {
        fireEvent.pointerUp(zeileB(alpha)!, letzter);
        fireEvent.click(zeileB(alpha)!);
        await schlaf(20);
      });
      expect(hakenB(alpha)).toBe(true); // Halten schaltet den Haken nicht um
      await zeileHalten(beta);
      expect(q(`[data-gegriffen="${beta.id}"]`)).not.toBeNull();
      await ziehe(1, 30);
      await loslassen();
      expect(brettVon(beta)).toBe(1);
      await vi.waitFor(() => expect(q('[data-buecherauswahl]')).not.toBeNull(), W);
      expect(kennz(beta)).toBe('In dieser Bibliothek');
    });
  });
});
void angezeigt;
