/**
 * Akzeptanztests REQ-163 – Bearbeitungsleiste, Reiter „Farbe“: Buchfarbe, Farbwähler, Lieblingsplätze.
 * Abgeleitet aus dem REQ-Text. Kopf Regal wie REQ-138 (fake-indexeddb, „Neustart“ = Module neu laden,
 * Bretter-Layout per getBoundingClientRect gemockt). Design-Hexwerte sind nicht eingefroren: Erwartungen zur
 * Standardfarbe lesen „Primär“ aus `farbdesigns`; eingefroren ist die vom Nutzer gewählte Buchfarbe.
 *
 * Haken für den Entwickler (in [data-bearbeitungsleiste], Reiter [data-leiste-reiter="farbe"]):
 *  - [data-farbe-aktuell]   Farbfläche der aktuellen Farbe (Inline-Hintergrundfarbe)
 *  - [data-farbe-hex]       Eingabefeld (input) mit dem Hex-Wert „#RRGGBB“; Enter bzw. Verlassen übernimmt
 *  - [data-farbe-standard]  Knopf „Standard“
 *  - [data-farbe-favorit]   vier Lieblingsplätze in Reihenfolge; belegt: Attribut data-farbe="#RRGGBB", leer: ohne/leer
 *  - [data-farbe-feld]      Farbfeld; Zeiger-Ereignisse (pointerdown/-move/-up bzw. click) relativ zu getBoundingClientRect,
 *                           waagerecht Sättigung 0→1, senkrecht Helligkeit 1 (oben) → 0 (unten)
 *  - [data-farbe-farbton]   Farbton-Regler waagerecht 0°→360° (oder <input type="range"> 0–360), Regenbogen-Spur als
 *                           CSS-Verlauf im Stil des Reglers oder eines Kindelements
 *  - Lieblingsplatz halten: pointerdown, ≥ HALTEDAUER_MS (REQ-135) warten, pointerup (ohne click)
 *  - Buchfarbe am Buch: Feld `buchfarbe` („#RRGGBB“), nur zur Testvorbereitung in AK-5/AK-7 direkt gespeichert.
 *  - Farben werden über die Inline-Stile (background-color/background/color, auch var(--…)) ausgewertet.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import type { Liste } from '@/domain/listen';
import type { Lage, Regal } from '@/domain/regal';
import type { BookRepository, EinstellungRepository, ImageStore, ListenRepository, ProfilRepository, RegalRepository } from '@/storage';
import { InMemoryImageStore } from '@/storage/InMemoryImageStore';
import { farbdesigns, farbVariablen, type FarbdesignId } from '@/theme';

// ----------------------------------------------------------------------------- gemeinsamer Kopf Regal (REQ-131 ff.)
vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));
const S = 5.9;
const LINKS = 16;
const OBEN = 100;
const UNTEN = 800;
const W = { timeout: 5000 };
const LANG = 20000;
/** Lage der Farbwähler-Flächen im Test (jsdom hat kein Layout). */
const FELD = { left: 20, top: 500, width: 200, height: 100 };
const TON = { left: 20, top: 620, width: 360, height: 20 };
const original = Element.prototype.getBoundingClientRect;
const originalScroll = Element.prototype.scrollIntoView;
const regalEl = () => document.querySelector<HTMLElement>('[data-regal]');
const abstandCm = () => Number(regalEl()?.dataset.brettabstandCm ?? 30);
const fachHoehe = () => abstandCm() * S + 9;
const rechteck = (r: { left: number; top: number; width: number; height: number }) =>
  ({ ...r, right: r.left + r.width, bottom: r.top + r.height, x: r.left, y: r.top, toJSON() {} }) as DOMRect;
beforeEach(() => {
  // Einstellungen (Farbdesign, zuletzt gewählte Bibliothek, Lieblingsplätze) liegen im localStorage: je Test frisch.
  window.localStorage.clear();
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
      return rechteck({ top, left: LINKS, width: breite, height: h });
    }
    if (el.dataset?.regal !== undefined) return rechteck({ top: OBEN, left: 0, width: window.innerWidth, height: UNTEN - OBEN });
    if (el.closest?.('[data-farbe-feld]')) return rechteck(FELD);
    if (el.closest?.('[data-farbe-farbton]')) return rechteck(TON);
    return original.call(this);
  };
});
afterEach(() => {
  cleanup();
  Element.prototype.getBoundingClientRect = original;
  Element.prototype.scrollIntoView = originalScroll;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  const st = document.documentElement.style;
  for (const k of Array.from({ length: st.length }, (_, i) => st.item(i))) st.removeProperty(k);
  delete document.documentElement.dataset.farbdesign;
});
type Komp = ComponentType<Record<string, unknown>>;
interface Welt {
  repo: BookRepository;
  listen: ListenRepository;
  regale: RegalRepository;
  einst: EinstellungRepository;
  profil: ProfilRepository;
  Regal: Komp;
  BD: Komp;
  BA: Komp;
  Start: Komp;
  DA: ComponentType<{ repository: EinstellungRepository; children: ReactNode }>;
  useDesign: () => { farbdesignWaehlen: (id: FarbdesignId) => void };
}
let bilder: ImageStore = new InMemoryImageStore();
beforeEach(() => {
  bilder = new InMemoryImageStore();
});
async function welt(): Promise<Welt> {
  vi.resetModules();
  const st = (await import('@/storage')) as typeof import('@/storage');
  const d = await import('@/design/designwahl');
  return {
    repo: st.createBookRepository(),
    listen: st.createListenRepository(),
    regale: st.createRegalRepository(),
    einst: st.createEinstellungRepository(),
    profil: st.createProfilRepository(),
    Regal: (await import('@/bibliothek/BibliothekRegal')).default as unknown as Komp,
    BD: (await import('@/views/BuchDetails')).default as unknown as Komp,
    BA: (await import('@/views/BuecherAnsicht')).default as unknown as Komp,
    Start: (await import('@/start/StartAnsicht')).default as unknown as Komp,
    DA: d.DesignAnbieter,
    useDesign: d.useDesign as unknown as Welt['useDesign'],
  };
}
const q = (s: string, r: ParentNode = document) => r.querySelector<HTMLElement>(s);
const alle = (s: string, r: ParentNode = document) => [...r.querySelectorAll<HTMLElement>(s)];
const norm = (t: string | null | undefined) => (t ?? '').replace(/[\s  ]+/g, ' ').trim();
const schlaf = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function warte(ms = 30) {
  await act(async () => {
    await schlaf(ms);
  });
}
async function tippe(el: Element | null | undefined) {
  expect(el).toBeTruthy();
  await act(async () => {
    fireEvent.click(el!);
    await schlaf(20);
  });
}
const buch = (titel: string, f: Partial<Buch> = {}): Buch => ({ id: crypto.randomUUID(), titel, status: 'ungelesen', seitenanzahl: 200, breiteMm: 150, hoeheMm: 220, dickeMm: 30, ...f });
type Platz = [Buch, number, number, Lage?];
async function bibliothek(w: Welt, name: string, plaetze: Platz[], zuletzt = false) {
  const liste: Liste = { id: crypto.randomUUID(), art: 'bibliothek', name };
  await w.listen.listeSpeichern(liste);
  const bretter = [0, 1].map(() => ({ id: crypto.randomUUID(), name: '', gesperrt: false }));
  const regal: Regal = {
    listeId: liste.id,
    einstellungen: { brettabstandCm: 30, wand: 'helles-holz', brett: 'schlicht' },
    bretter,
    objekte: plaetze.map(([b, nr, x, lage]) => ({ id: crypto.randomUUID(), art: 'buch' as const, buchId: b.id, brettId: bretter[nr - 1].id, xCm: x, lage: lage ?? 'ruecken', liegtAuf: null, fixiert: false })),
  };
  for (const [b] of plaetze) {
    if (!(await w.repo.get(b.id))) await w.repo.save(b);
    await w.listen.zuordnen({ listeId: liste.id, buchId: b.id });
  }
  await w.regale.regalSpeichern(regal);
  if (zuletzt) await w.einst.speichern('bibliothekZuletzt', liste.id);
  return liste;
}
let designWaehlen: (id: FarbdesignId) => void = () => {};
/** Reiter „Bibliothek“ im Design-Anbieter der App (gespeichertes Farbdesign wirkt) für die Bibliothek `listeId`. */
async function zeige(w: Welt, listeId?: string) {
  if (listeId) await w.einst.speichern('bibliothekZuletzt', listeId);
  const { DA, Regal: R, useDesign } = w;
  function Schalter() {
    designWaehlen = useDesign().farbdesignWaehlen;
    return null;
  }
  render(
    <DA repository={w.einst}>
      <Schalter />
      <R bildspeicher={bilder} einstellungRepository={w.einst} />
    </DA>,
  );
  await vi.waitFor(() => expect(norm(q('[data-regal-name]')?.textContent)).not.toBe(''), W);
  await vi.waitFor(() => expect(alle('[data-brett]').length).toBeGreaterThan(0), W);
  await warte(60);
}
async function neustart(listeId?: string) {
  cleanup();
  const w = await welt();
  await zeige(w, listeId);
  return w;
}
async function waehleDesign(id: FarbdesignId) {
  await act(async () => {
    designWaehlen(id);
    await schlaf(40);
  });
  await vi.waitFor(() => expect(document.documentElement.dataset.farbdesign).toBe(id), W);
}
const buchEl = (b: Buch) => q(`[data-regal-buch="${b.id}"]`);
const leiste = () => q('[data-bearbeitungsleiste]');
async function editor() {
  await tippe(q('[data-kopf-zauberstab]'));
  expect(q('[data-bibliothek-regal]')!.dataset.editor).toBe('an');
}
async function auswaehlen(b: Buch) {
  await tippe(buchEl(b));
  expect(leiste()).not.toBeNull();
}
async function reiterFarbe() {
  await tippe(q('[data-bearbeitungsleiste] [data-leiste-reiter="farbe"]'));
  expect(q('[data-bearbeitungsleiste] [data-leiste-reiter="farbe"]')).toHaveAttribute('aria-selected', 'true');
}
const sichern = () => tippe(q('[data-auswahl-sichern]'));
async function fertig() {
  await tippe(q('[data-editor-fertig]'));
  await warte(100);
}

// ----------------------------------------------------------------------------- Farben auswerten
/** Inline-Deklarationen eines Elements als [Eigenschaft, Wert]. */
function deklarationen(el: Element): [string, string][] {
  return (el.getAttribute('style') ?? '')
    .split(';')
    .map((d) => {
      const i = d.indexOf(':');
      return [d.slice(0, i).trim().toLowerCase(), d.slice(i + 1).trim()] as [string, string];
    })
    .filter(([p]) => p);
}
/** var(--x) über das Wurzelelement bzw. die Standardwerte auflösen. */
function aufloesen(wert: string, tiefe = 0): string {
  return wert.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^)]*))?\)/g, (_m, name: string, ersatz?: string) => {
    const v = document.documentElement.style.getPropertyValue(name).trim() || (farbVariablen() as Record<string, string>)[name] || ersatz || '';
    return tiefe < 6 ? aufloesen(v, tiefe + 1) : v;
  });
}
const h2 = (n: string) => Number(n).toString(16).padStart(2, '0');
/** Erste Farbe in einem CSS-Wert als „#RRGGBB“. */
function hexAus(wert: string | undefined): string | undefined {
  if (!wert) return undefined;
  const v = aufloesen(wert);
  const hex = /#([0-9a-f]{6})\b/i.exec(v);
  const rgb = /rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i.exec(v);
  if (hex && (!rgb || v.indexOf(hex[0]) < v.indexOf(rgb[0]))) return `#${hex[1].toUpperCase()}`;
  if (rgb) return `#${h2(rgb[1])}${h2(rgb[2])}${h2(rgb[3])}`.toUpperCase();
  return undefined;
}
/** Hintergrundfarbe (Inline) eines Elements. */
function flaeche(el: Element | null | undefined): string | undefined {
  if (!el) return undefined;
  const d = deklarationen(el);
  return hexAus(d.find(([p]) => p === 'background-color')?.[1]) ?? hexAus(d.find(([p]) => p === 'background')?.[1]);
}
/** Alle Hintergrundfarben im Element und seinen Kindern (ohne Bilder). */
function farbenIn(el: Element | null | undefined): string[] {
  if (!el) return [];
  return [el, ...el.querySelectorAll('*')].filter((e) => e.tagName !== 'IMG').map((e) => flaeche(e)).filter((f): f is string => !!f);
}
const textfarbe = (el: Element | null | undefined) => (el ? hexAus(deklarationen(el).find(([p]) => p === 'color')?.[1]) : undefined);
/** Farbe eines Icons (Maske: Hintergrund bzw. color). */
const iconfarbe = (el: Element | null | undefined) => flaeche(el) ?? textfarbe(el);
function leucht(hex: string) {
  const k = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * k[0] + 0.7152 * k[1] + 0.0722 * k[2];
}
const primaer = (id: FarbdesignId = 'klassisch') => farbdesigns[id].werte.primaer.toUpperCase();
/** Fläche eines Buches im Regal (Rücken bzw. Cover ohne Foto). */
const regalFlaeche = (b: Buch, f: 'ruecken' | 'cover' | 'schnitt' = 'ruecken') => farbenIn(q(`[data-flaeche="${f}"]`, buchEl(b)!))[0];
const GRUEN = '#1A6B3C';

// ----------------------------------------------------------------------------- Bedienung des Reiters
const hexFeld = () => q('[data-bearbeitungsleiste] [data-farbe-hex]') as HTMLInputElement | null;
const hexWert = () => (hexFeld()?.value ?? '').toUpperCase();
const plaetze = () => alle('[data-bearbeitungsleiste] [data-farbe-favorit]');
const platzFarbe = (i: number) => (plaetze()[i]?.getAttribute('data-farbe') ?? '').toUpperCase();
async function hexEingeben(wert: string, art: 'enter' | 'blur' = 'enter') {
  const f = hexFeld()!;
  expect(f).not.toBeNull();
  await act(async () => {
    fireEvent.focus(f);
    fireEvent.change(f, { target: { value: wert } });
    if (art === 'enter') fireEvent.keyDown(f, { key: 'Enter', code: 'Enter' });
    else fireEvent.blur(f);
    await schlaf(30);
  });
}
async function zeiger(el: HTMLElement, x: number, y: number) {
  const p = { clientX: x, clientY: y, pointerId: 1, isPrimary: true, button: 0, buttons: 1 };
  await act(async () => {
    fireEvent.pointerDown(el, p);
    fireEvent.pointerMove(el, p);
    fireEvent.pointerUp(el, { ...p, buttons: 0 });
    fireEvent.click(el, p);
    await schlaf(30);
  });
}
async function farbton(grad: number) {
  const t = q('[data-bearbeitungsleiste] [data-farbe-farbton]')!;
  expect(t).not.toBeNull();
  if (t instanceof HTMLInputElement && t.type === 'range') {
    await act(async () => {
      fireEvent.change(t, { target: { value: String(grad) } });
      fireEvent.input(t, { target: { value: String(grad) } });
      await schlaf(30);
    });
  } else await zeiger(t, TON.left + (grad / 360) * TON.width, TON.top + TON.height / 2);
}
/** Ins Farbfeld tippen: s, v je 0–1 (oben = v 1). */
async function feld(s: number, v: number) {
  const f = q('[data-bearbeitungsleiste] [data-farbe-feld]')!;
  expect(f).not.toBeNull();
  await zeiger(f, FELD.left + s * FELD.width, FELD.top + (1 - v) * FELD.height);
}
async function halte(el: HTMLElement) {
  await act(async () => {
    fireEvent.pointerDown(el, { clientX: 5, clientY: 5, pointerId: 1, isPrimary: true, button: 0, buttons: 1 });
    await schlaf(650);
    fireEvent.pointerUp(el, { clientX: 5, clientY: 5, pointerId: 1, isPrimary: true, button: 0, buttons: 0 });
    await schlaf(30);
  });
}

/** „Alpha“ und „Kontrolle“ (beide ohne Fotos, Standard) in „Zuhause“; Editor an, „Alpha“ ausgewählt, Reiter „Farbe“. */
async function grund(o: { design?: FarbdesignId; alpha?: Partial<Buch>; mitReiter?: boolean } = {}) {
  const w = await welt();
  if (o.design) await w.einst.speichern('farbdesign', o.design);
  const alpha = buch('Alpha', o.alpha);
  const kontrolle = buch('Kontrolle');
  const beta = buch('Beta');
  const liste = await bibliothek(w, 'Zuhause', [[alpha, 1, 10], [kontrolle, 1, 20], [beta, 1, 30]], true);
  await zeige(w);
  if (o.design) await vi.waitFor(() => expect(document.documentElement.dataset.farbdesign).toBe(o.design), W);
  await editor();
  await auswaehlen(alpha);
  if (o.mitReiter !== false) await reiterFarbe();
  return { w, alpha, kontrolle, beta, liste };
}

describe('REQ-163 Reiter „Farbe“ und Buchfarbe', () => {
  describe('AK-1 Aufbau des Reiters', () => {
    it.each(['klassisch', 'salbei'] as const)('[REQ-163/AK-1] Design „%s“: aktuelle Farbe = Primär als „#RRGGBB“, „Standard“, vier leere Plätze, Farbfeld, Farbton-Regler mit Regenbogen; kein „später“', async (design) => {
      await grund({ design });
      const l = leiste()!;
      expect(l.textContent).not.toMatch(/später/);
      expect(q('[data-platzhalter="farbe"]', l)).toBeNull();
      expect(q('[data-farbe-aktuell]', l)).not.toBeNull();
      expect(hexWert()).toMatch(/^#[0-9A-F]{6}$/);
      expect(hexWert()).toBe(primaer(design));
      expect(flaeche(q('[data-farbe-aktuell]', l))).toBe(primaer(design));
      expect(norm(q('[data-farbe-standard]', l)?.textContent)).toBe('Standard');
      expect(plaetze()).toHaveLength(4);
      for (let i = 0; i < 4; i++) expect(platzFarbe(i), `Platz ${i + 1} leer`).toBe('');
      expect(q('[data-farbe-feld]', l)).not.toBeNull();
      const ton = q('[data-farbe-farbton]', l)!;
      expect(ton).not.toBeNull();
      const spur = [ton, ...ton.querySelectorAll('*')].map((e) => e.getAttribute('style') ?? '').join(' ');
      expect(spur).toMatch(/gradient\(/);
      // Reihenfolge von oben nach unten: aktuelle Farbe → Plätze → Feld → Regler
      const folge = [q('[data-farbe-aktuell]', l)!, plaetze()[0], q('[data-farbe-feld]', l)!, ton];
      for (let i = 1; i < folge.length; i++) expect(folge[i - 1].compareDocumentPosition(folge[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }, LANG);

    it('[REQ-163/AK-1] bloßes Öffnen des Reiters ändert am Buch nichts; „✕“ des Editors ohne Rückfrage', async () => {
      const w = await welt();
      const alpha = buch('Alpha');
      await bibliothek(w, 'Zuhause', [[alpha, 1, 10]], true);
      await zeige(w);
      await editor();
      await auswaehlen(alpha);
      const vorher = buchEl(alpha)!.outerHTML;
      await reiterFarbe();
      expect(buchEl(alpha)!.outerHTML).toBe(vorher);
      await tippe(q('[data-auswahl-verwerfen]'));
      await tippe(q('[data-editor-abbrechen]'));
      expect(q('[data-rueckfrage-fenster="verwerfen"]')).toBeNull();
      expect((await w.repo.get(alpha.id))?.buchfarbe).toBeUndefined();
    }, LANG);
  });

  describe('AK-2 Farbe wählen mit Live-Vorschau', () => {
    it('[REQ-163/AK-2] Farbton auf Blau, Farbfeld oben rechts: kräftiges Blau in Fläche, Hex-Wert und sofort am Buch', async () => {
      const { alpha, kontrolle } = await grund();
      const kontrolleVorher = regalFlaeche(kontrolle);
      await farbton(240);
      await feld(1, 1);
      const hex = hexWert();
      expect(hex).toMatch(/^#[0-9A-F]{6}$/);
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
      expect(b, hex).toBeGreaterThanOrEqual(220);
      expect(r, hex).toBeLessThanOrEqual(40);
      expect(g, hex).toBeLessThanOrEqual(40);
      expect(flaeche(q('[data-bearbeitungsleiste] [data-farbe-aktuell]'))).toBe(hex);
      expect(regalFlaeche(alpha)).toBe(hex);
      expect(regalFlaeche(kontrolle)).toBe(kontrolleVorher);
    }, LANG);

    it('[REQ-163/AK-2] Farbfeld unten (Helligkeit 0) ergibt Schwarz, links (Sättigung 0) oben Weiß', async () => {
      await grund();
      await farbton(120);
      await feld(1, 0);
      expect(hexWert()).toBe('#000000');
      await feld(0, 1);
      expect(hexWert()).toBe('#FFFFFF');
    }, LANG);
  });

  describe('AK-3 Hex-Wert eintippen', () => {
    it.each([
      ['1a6b3c', 'enter'],
      ['#1A6B3C', 'enter'],
      ['#1a6B3c', 'blur'],
    ] as const)('[REQ-163/AK-3] „%s“ (%s): aktuelle Farbe „#1A6B3C“, „Alpha“ zeigt sie', async (eingabe, art) => {
      const { alpha } = await grund();
      await hexEingeben(eingabe, art);
      expect(hexWert()).toBe(GRUEN);
      expect(flaeche(q('[data-bearbeitungsleiste] [data-farbe-aktuell]'))).toBe(GRUEN);
      expect(regalFlaeche(alpha)).toBe(GRUEN);
    }, LANG);

    it.each(['12345', '#GG0000', '1a6b3c0', ''])('[REQ-163/AK-3] ungültig „%s“: nichts übernommen, Feld zeigt den bisherigen Wert', async (eingabe) => {
      const { alpha } = await grund();
      await hexEingeben('1a6b3c');
      const vorher = regalFlaeche(alpha);
      await hexEingeben(eingabe);
      expect(hexWert()).toBe(GRUEN);
      expect(regalFlaeche(alpha)).toBe(vorher);
      expect(flaeche(q('[data-bearbeitungsleiste] [data-farbe-aktuell]'))).toBe(GRUEN);
    }, LANG);

    it('[REQ-163/AK-3] gültige Eingabe stellt Farbfeld und Regler passend ein: danach Farbfeld oben rechts = reiner Farbton von #1A6B3C', async () => {
      await grund();
      await hexEingeben('1a6b3c');
      await feld(1, 1);
      // Farbton von #1A6B3C ≈ 145° → volle Sättigung/Helligkeit: Grün mit etwas Blau, kein Rot
      const hex = hexWert();
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
      expect(g, hex).toBeGreaterThanOrEqual(240);
      expect(r, hex).toBeLessThanOrEqual(10);
      expect(b, hex).toBeGreaterThan(80);
      expect(b, hex).toBeLessThan(170);
    }, LANG);
  });

  describe('AK-4 Sichern und Fertig speichern, überall wirksam', () => {
    /** „Alpha“ ohne Fotos in „Zuhause“ (Rücken vorn), „Büro“ (Cover vorn), 2026 gelesen; in „Zuhause“ „#1A6B3C“, Sichern, Fertig. */
    async function gesetzt() {
      const w = await welt();
      const alpha = buch('Alpha', { status: 'gelesen', beendetAm: '2026-06-01', nachname: 'Autorin' });
      const kontrolle = buch('Kontrolle', { status: 'gelesen', beendetAm: '2026-05-01', nachname: 'Autorin' });
      const zuhause = await bibliothek(w, 'Zuhause', [[alpha, 1, 10], [kontrolle, 1, 20]], true);
      const buero = await bibliothek(w, 'Büro', [[alpha, 1, 0, 'cover'], [kontrolle, 1, 20, 'schnitt']]);
      await w.profil.jahreszielSpeichern(2026, 10);
      await zeige(w);
      await editor();
      await auswaehlen(alpha);
      await reiterFarbe();
      await hexEingeben(GRUEN);
      await sichern();
      await fertig();
      expect(regalFlaeche(alpha)).toBe(GRUEN);
      return { alpha, kontrolle, zuhause, buero };
    }

    it('[REQ-163/AK-4] nach Neustart: „Zuhause“ (Rücken) und „Büro“ (Cover) in „#1A6B3C“; Schnitt bleibt Seitenmuster', async () => {
      const { alpha, kontrolle, zuhause, buero } = await gesetzt();
      await neustart(zuhause.id);
      expect(regalFlaeche(alpha, 'ruecken')).toBe(GRUEN);
      expect(regalFlaeche(kontrolle, 'ruecken')).toBe(primaer());
      cleanup();
      const w = await welt();
      await zeige(w, buero.id);
      expect(regalFlaeche(alpha, 'cover')).toBe(GRUEN);
      // „Kontrolle“ steht mit Schnitt vorn: Seitenmuster, nie Primär oder Buchfarbe
      expect(farbenIn(q('[data-flaeche="schnitt"]', buchEl(kontrolle)!))).not.toContain(GRUEN);
    }, LANG);

    it('[REQ-163/AK-4] Jahresziel-Regal, Buchliste (Cover-Platzhalter mit Herz in Kontrastfarbe), Bereich „Cover“ (Titel in Kontrastfarbe) und 3D-Ansicht (Front, Rücken, Rückseite; Schnitt/Kanten Seitenmuster)', async () => {
      const { alpha, kontrolle } = await gesetzt();
      cleanup();
      const w = await welt();
      // Jahresziel-Regal auf der Startseite
      const Start = w.Start;
      render(<Start bildspeicher={bilder} jetzt={() => new Date(2026, 10, 30, 14, 5)} />);
      await vi.waitFor(() => expect(q(`[data-start-jahresziel] [data-regal-buch="${alpha.id}"]`)).not.toBeNull(), W);
      expect(farbenIn(q(`[data-start-jahresziel] [data-regal-buch="${alpha.id}"]`))).toContain(GRUEN);
      expect(farbenIn(q(`[data-start-jahresziel] [data-regal-buch="${kontrolle.id}"]`))).not.toContain(GRUEN);
      cleanup();
      // Buchliste: Cover-Platzhalter
      const BA = w.BA;
      render(<BA bildspeicher={bilder} />);
      await screen.findByRole('heading', { name: 'Deine Bücher' }, W);
      await vi.waitFor(() => expect(alle('[data-buchtitel]').some((e) => norm(e.textContent) === 'Alpha')).toBe(true), W);
      await warte(60);
      const eintrag = (t: string) => alle('[data-buchtitel]').find((e) => norm(e.textContent) === t)!.closest('li') ?? alle('[data-buchtitel]').find((e) => norm(e.textContent) === t)!.parentElement!;
      const p = q('[data-cover-platzhalter]', eintrag('Alpha'))!;
      expect(flaeche(p)).toBe(GRUEN);
      const herz = q('[data-icon]', p)!;
      expect(iconfarbe(herz)).toBeDefined();
      expect(leucht(iconfarbe(herz)!), 'Herz hell auf dunkler Buchfarbe').toBeGreaterThan(0.45);
      // ohne gesetzte Farbe bleibt der Platzhalter wie bisher (Fläche nicht Buchfarbe)
      expect(flaeche(q('[data-cover-platzhalter]', eintrag('Kontrolle')))).not.toBe(GRUEN);
      cleanup();
      // Buchdetails: Bereich „Cover“ und 3D-Ansicht
      const BD = w.BD;
      render(<BD buchId={alpha.id} bildspeicher={bilder} bildquelle={{ scannen: async () => null, galerie: async () => null }} onZurueck={() => {}} />);
      await screen.findByRole('region', { name: 'Buchdetails' }, W);
      await vi.waitFor(() => expect(flaeche(q('[data-bereich="cover"]')) ?? farbenIn(q('[data-bereich="cover"]'))[0]).toBe(GRUEN), W);
      const titel = q('[data-bereich="cover"] [data-cover-titel]')!;
      expect(leucht(textfarbe(titel)!), 'Titel hell auf dunkler Buchfarbe').toBeGreaterThan(0.45);
      // Ablageflächen „Buchrücken +“/„Schnitt +“ unverändert (nicht in Buchfarbe)
      expect(farbenIn(q('[data-bereich="ruecken"]'))).not.toContain(GRUEN);
      expect(farbenIn(q('[data-bereich="schnitt"]'))).not.toContain(GRUEN);
      const cover = q('[data-bereich="cover"]')!;
      await act(async () => {
        fireEvent.click(cover);
        fireEvent.click(cover);
      });
      await screen.findByRole('dialog', { name: '3D-Ansicht' }, W);
      const f3d = (s: string) => alle(`[data-modell3d] [data-flaeche="${s}"]`);
      for (const s of ['vorne', 'hinten', 'ruecken']) {
        expect(f3d(s).length, s).toBeGreaterThan(0);
        for (const el of f3d(s)) expect(farbenIn(el), s).toContain(GRUEN);
      }
      expect(f3d('schnitt').length).toBeGreaterThan(0);
      for (const s of ['schnitt', 'oben', 'unten']) {
        for (const el of f3d(s)) {
          expect(el.getAttribute('data-inhalt'), s).toBe('muster');
          expect(farbenIn(el), s).not.toContain(GRUEN);
        }
      }
    }, 30000);

    it('[REQ-163/AK-4] Grenzfall helle Buchfarbe: Titel und Herz in dunkler Kontrastfarbe', async () => {
      const w = await welt();
      const hell = buch('Hell', { buchfarbe: '#F5E6A8' } as Partial<Buch>);
      await w.repo.save(hell);
      const BD = w.BD;
      render(<BD buchId={hell.id} bildspeicher={bilder} bildquelle={{ scannen: async () => null, galerie: async () => null }} onZurueck={() => {}} />);
      await screen.findByRole('region', { name: 'Buchdetails' }, W);
      await vi.waitFor(() => expect(farbenIn(q('[data-bereich="cover"]'))).toContain('#F5E6A8'), W);
      expect(leucht(textfarbe(q('[data-bereich="cover"] [data-cover-titel]'))!)).toBeLessThan(0.2);
      cleanup();
      const BA = w.BA;
      render(<BA bildspeicher={bilder} />);
      await screen.findByRole('heading', { name: 'Deine Bücher' }, W);
      await vi.waitFor(() => expect(q('[data-cover-platzhalter]')).not.toBeNull(), W);
      await warte(60);
      const p = q('[data-cover-platzhalter]')!;
      expect(flaeche(p)).toBe('#F5E6A8');
      expect(leucht(iconfarbe(q('[data-icon]', p))!)).toBeLessThan(0.2);
    }, LANG);

    it('[REQ-163/AK-4] nur „Sichern“ ohne „Fertig“ und Editor verworfen: nicht gespeichert', async () => {
      const { w, alpha, liste } = await grund();
      await hexEingeben(GRUEN);
      await sichern();
      expect(regalFlaeche(alpha)).toBe(GRUEN);
      await neustart(liste.id);
      expect(regalFlaeche(alpha)).toBe(primaer());
      expect((await w.repo.get(alpha.id))?.buchfarbe).toBeUndefined();
    }, LANG);
  });

  describe('AK-5 Fotos haben Vorrang', () => {
    it('[REQ-163/AK-5] „Beta“ mit Rückenfoto, ohne Frontcover, Buchfarbe „#1A6B3C“: Rücken vorn Foto, Cover vorn „#1A6B3C“; 3D Rücken Foto, Front und Rückseite „#1A6B3C“', async () => {
      const w = await welt();
      const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC';
      const beta = buch('Beta', { buchfarbe: GRUEN } as Partial<Buch>);
      await bilder.put(beta.id, 'ruecken', PNG);
      const zuhause = await bibliothek(w, 'Zuhause', [[beta, 1, 10, 'ruecken']]);
      const buero = await bibliothek(w, 'Büro', [[beta, 1, 10, 'cover']]);
      await zeige(w, zuhause.id);
      await vi.waitFor(() => expect(q('[data-flaeche="ruecken"]', buchEl(beta)!)?.hasAttribute('data-mit-foto')).toBe(true), W);
      const r = q('[data-flaeche="ruecken"]', buchEl(beta)!)!;
      expect(r.tagName === 'IMG' || r.querySelector('img') !== null).toBe(true);
      expect(farbenIn(r)).not.toContain(GRUEN);
      cleanup();
      await zeige(w, buero.id);
      expect(regalFlaeche(beta, 'cover')).toBe(GRUEN);
      cleanup();
      const BD = w.BD;
      render(<BD buchId={beta.id} bildspeicher={bilder} bildquelle={{ scannen: async () => null, galerie: async () => null }} onZurueck={() => {}} />);
      await screen.findByRole('region', { name: 'Buchdetails' }, W);
      await vi.waitFor(() => expect(q('[data-bereich="ruecken"] img[data-bereich-bild]')).not.toBeNull(), W);
      const cover = q('[data-bereich="cover"]')!;
      await act(async () => {
        fireEvent.click(cover);
        fireEvent.click(cover);
      });
      await screen.findByRole('dialog', { name: '3D-Ansicht' }, W);
      await vi.waitFor(() => expect(q('[data-modell3d] [data-flaeche="ruecken"]')?.getAttribute('data-inhalt')).toBe('bild'), W);
      expect(farbenIn(q('[data-modell3d] [data-flaeche="ruecken"]'))).not.toContain(GRUEN);
      for (const s of ['vorne', 'hinten']) {
        expect(alle(`[data-modell3d] [data-flaeche="${s}"]`).length, s).toBeGreaterThan(0);
        for (const el of alle(`[data-modell3d] [data-flaeche="${s}"]`)) expect(farbenIn(el), s).toContain(GRUEN);
      }
    }, LANG);
  });

  describe('AK-6 „✕“ verwirft', () => {
    it('[REQ-163/AK-6] „#1A6B3C“ und „✕“ der Leiste: wieder Standardfarbe', async () => {
      const { alpha, kontrolle } = await grund();
      await hexEingeben(GRUEN);
      expect(regalFlaeche(alpha)).toBe(GRUEN);
      await tippe(q('[data-auswahl-verwerfen]'));
      expect(leiste()).toBeNull();
      expect(regalFlaeche(alpha)).toBe(regalFlaeche(kontrolle));
      expect(regalFlaeche(alpha)).toBe(primaer());
      // erneut öffnen: Reiter zeigt wieder die Standardfarbe
      await auswaehlen(alpha);
      await reiterFarbe();
      expect(hexWert()).toBe(primaer());
    }, LANG);

    it('[REQ-163/AK-6] gesetzt, gesichert, Editor „✕“ + „Verwerfen“: wieder „Standard“, auch nach Neustart', async () => {
      const { w, alpha, liste } = await grund();
      await hexEingeben(GRUEN);
      await sichern();
      await tippe(q('[data-editor-abbrechen]'));
      await vi.waitFor(() => expect(q('[data-rueckfrage-fenster="verwerfen"]')).not.toBeNull(), W);
      await tippe(q('[data-verwerfen]'));
      await warte(60);
      expect(regalFlaeche(alpha)).toBe(primaer());
      await neustart(liste.id);
      expect(regalFlaeche(alpha)).toBe(primaer());
      expect((await w.repo.get(alpha.id))?.buchfarbe).toBeUndefined();
    }, LANG);

    it('[REQ-163/AK-6] „✕“ verwirft nur Änderungen seit dem Auswählen: früher gesicherte Farbe bleibt', async () => {
      const { alpha } = await grund();
      await hexEingeben(GRUEN);
      await sichern();
      await auswaehlen(alpha);
      await reiterFarbe();
      expect(hexWert()).toBe(GRUEN);
      await hexEingeben('#FF0000');
      expect(regalFlaeche(alpha)).toBe('#FF0000');
      await tippe(q('[data-auswahl-verwerfen]'));
      expect(regalFlaeche(alpha)).toBe(GRUEN);
    }, LANG);
  });

  describe('AK-7 Standard folgt dem Farbdesign, „Standard“ setzt zurück', () => {
    const anderes = (von: FarbdesignId) => (['salbei', 'teerose', 'raureif'] as FarbdesignId[]).find((d) => primaer(d) !== primaer(von))!;

    it('[REQ-163/AK-7] Designwechsel: „Alpha“ (Standard) zeigt die neue Primärfarbe, „Beta“ bleibt „#1A6B3C“; „Standard“ + Sichern + Fertig bei „Beta“ → folgt künftigen Wechseln', async () => {
      const w = await welt();
      const alpha = buch('Alpha');
      const beta = buch('Beta', { buchfarbe: GRUEN } as Partial<Buch>);
      const liste = await bibliothek(w, 'Zuhause', [[alpha, 1, 10], [beta, 1, 20]], true);
      await zeige(w);
      expect(regalFlaeche(alpha)).toBe(primaer('klassisch'));
      expect(regalFlaeche(beta)).toBe(GRUEN);
      const d1 = anderes('klassisch');
      await waehleDesign(d1);
      expect(regalFlaeche(alpha)).toBe(primaer(d1));
      expect(regalFlaeche(beta)).toBe(GRUEN);
      await editor();
      await auswaehlen(beta);
      await reiterFarbe();
      expect(hexWert()).toBe(GRUEN);
      await tippe(q('[data-bearbeitungsleiste] [data-farbe-standard]'));
      expect(regalFlaeche(beta)).toBe(primaer(d1)); // Vorschau sofort
      expect(hexWert()).toBe(primaer(d1));
      await sichern();
      await fertig();
      expect(regalFlaeche(beta)).toBe(primaer(d1));
      const d2 = (['teerose', 'raureif', 'minztraube'] as FarbdesignId[]).find((d) => primaer(d) !== primaer(d1))!;
      await waehleDesign(d2);
      expect(regalFlaeche(beta)).toBe(primaer(d2));
      expect(regalFlaeche(alpha)).toBe(primaer(d2));
      await neustart(liste.id);
      await vi.waitFor(() => expect(document.documentElement.dataset.farbdesign).toBe(d2), W);
      expect(regalFlaeche(beta)).toBe(primaer(d2));
      expect((await w.repo.get(beta.id))?.buchfarbe).toBeUndefined();
    }, LANG);

    it('[REQ-163/AK-7] Grenzfall: Buchfarbe gleich der aktuellen Primärfarbe gesetzt bleibt beim Designwechsel fest', async () => {
      const { alpha } = await grund();
      await hexEingeben(primaer('klassisch'));
      await sichern();
      await fertig();
      const d1 = anderes('klassisch');
      await waehleDesign(d1);
      expect(regalFlaeche(alpha)).toBe(primaer('klassisch'));
    }, LANG);
  });

  describe('AK-8 Lieblingsplätze speichern, übernehmen, überschreiben', () => {
    it('[REQ-163/AK-8] leeren Platz 1 antippen speichert „#1A6B3C“; bei „Beta“ übernimmt Platz 1 die Farbe mit Live-Vorschau; „#FF0000“ + Halten überschreibt', async () => {
      const { alpha, beta } = await grund();
      await hexEingeben(GRUEN);
      await tippe(plaetze()[0]);
      expect(platzFarbe(0)).toBe(GRUEN);
      for (const i of [1, 2, 3]) expect(platzFarbe(i)).toBe('');
      expect(hexWert()).toBe(GRUEN);
      await sichern();
      await auswaehlen(beta);
      await reiterFarbe();
      expect(hexWert()).toBe(primaer());
      await tippe(plaetze()[0]);
      expect(hexWert()).toBe(GRUEN);
      expect(regalFlaeche(beta)).toBe(GRUEN);
      expect(platzFarbe(0)).toBe(GRUEN);
      await hexEingeben('#FF0000');
      await halte(plaetze()[0]);
      expect(platzFarbe(0)).toBe('#FF0000');
      expect(hexWert()).toBe('#FF0000');
      expect(regalFlaeche(alpha)).toBe(GRUEN);
    }, LANG);

    it('[REQ-163/AK-8] Negativfall: Antippen eines belegten Platzes überschreibt ihn nicht; Halten auf leerem Platz speichert', async () => {
      await grund();
      await hexEingeben(GRUEN);
      await tippe(plaetze()[0]);
      await hexEingeben('#FF0000');
      await tippe(plaetze()[0]);
      expect(platzFarbe(0)).toBe(GRUEN);
      expect(hexWert()).toBe(GRUEN);
      await hexEingeben('#0000FF');
      await halte(plaetze()[3]);
      expect(platzFarbe(3)).toBe('#0000FF');
    }, LANG);

    it('[REQ-163/AK-8] Standardfarbe auf einen Platz: deren aktueller Wert wird als feste Farbe gespeichert', async () => {
      await grund();
      await tippe(plaetze()[1]);
      expect(platzFarbe(1)).toBe(primaer());
    }, LANG);
  });

  describe('AK-9 Lieblingsplätze app-weit und dauerhaft', () => {
    it('[REQ-163/AK-9] Platz 2 in „Zuhause“ mit „#FF0000“, dann „✕“ und Editor „Verwerfen“; Neustart, in „Büro“ Buch auswählen: Platz 2 belegt', async () => {
      const w = await welt();
      const alpha = buch('Alpha');
      const gamma = buch('Gamma');
      await bibliothek(w, 'Zuhause', [[alpha, 1, 10]], true);
      const buero = await bibliothek(w, 'Büro', [[gamma, 1, 5]]);
      await zeige(w);
      await editor();
      await auswaehlen(alpha);
      await reiterFarbe();
      await hexEingeben('#FF0000');
      await tippe(plaetze()[1]);
      expect(platzFarbe(1)).toBe('#FF0000');
      await tippe(q('[data-auswahl-verwerfen]'));
      await tippe(q('[data-editor-abbrechen]'));
      if (q('[data-rueckfrage-fenster="verwerfen"]')) await tippe(q('[data-verwerfen]'));
      await warte(60);
      await neustart(buero.id);
      await editor();
      await auswaehlen(gamma);
      await reiterFarbe();
      expect([0, 1, 2, 3].map(platzFarbe)).toEqual(['', '#FF0000', '', '']);
      // die Buchfarbe von „Alpha“ wurde dagegen verworfen
      expect((await w.repo.get(alpha.id))?.buchfarbe).toBeUndefined();
    }, LANG);
  });
});

void within;
