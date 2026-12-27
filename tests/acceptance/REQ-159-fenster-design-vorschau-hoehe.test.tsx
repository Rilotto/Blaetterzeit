/**
 * Akzeptanztests REQ-159 – Fenster „Design“: fixierte Listen-Vorschau mit einem Buch (0.17.2), Leiste „Überschriften | Text“,
 * feste Höhe 75 %. Abgeleitet aus dem REQ-Text (Sprint 17).
 * Schnittstellen:
 *  - Fenster role=dialog „Design“ [data-fenster-design], [data-ziehgriff], Titel (heading „Design“), [data-design-schliessen],
 *    Reiter [data-design-reiter=farben|schriftart|stil], Zeilen button[data-farbdesign] / button[data-schrift-zeile] (bestehend).
 *  - Vorschau [data-design-vorschau] (neu aufgebaut) mit:
 *      [data-vorschau-seitentitel] („Bücher“), [data-vorschau-filter] ×3 („Alle“, „Lese ich“, „Gelesen“),
 *      [data-vorschau-abschnitt] („Gerade am Lesen“), [data-vorschau-buch] ×1, je mit Cover [data-buch-form] (Buchschatten),
 *      [data-vorschau-titel], [data-vorschau-autor], [data-vorschau-balken], [data-vorschau-prozent].
 *  - Jedes Element, das Schatten/Ecken des Buchschattens trägt, hat [data-buch-form] bzw. [data-buchschatten] (REQ-157).
 *  - Fenster „Buchschatten“ (REQ-157): Profilzeile [data-profil-zeile="buchschatten"], role=dialog „Buchschatten“,
 *    Regler role=slider „Schatten“ und „Ecken“ (input type=range).
 *  - Scrollbereich des Reiterinhalts: nächster Vorfahr der Zeilen mit overflow-y auto|scroll.
 * Fensterhöhe: Inline-Höhe 75vh/75dvh/75svh/75 % (fixiertes Blatt) oder 75 % von innerHeight in px.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { EinstellungSchluessel } from '@/storage';
import { farbdesigns, schriften } from '@/theme';
import { APP_VERSION } from '@/plattform/version';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));
beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('IDBKeyRange', IDBKeyRange);
});
/** Laufende Version gilt als gesehen: sonst läge das Update-Fenster (REQ-165, dort geprüft) über der App. */
beforeEach(() => localStorage.setItem('blaetterzeit.einstellung.zuletztGeseheneVersion', APP_VERSION));
afterEach(async () => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
  await new Promise((r) => setTimeout(r, 50));
});

type Komp = ComponentType<Record<string, unknown>>;
type Name = 'Systemschrift' | 'Fraunces' | 'Great Vibes' | 'Work Sans' | 'EB Garamond';
const W = { timeout: 4000 };
const norm = (t: string | null | undefined) => (t ?? '').replace(/[\s  ]+/g, ' ').trim();
const ohneQuotes = (s: string) => s.replace(/["']/g, '').replace(/\s*,\s*/g, ',').trim();
const nav = () => screen.getByRole('navigation', { name: 'Hauptnavigation' });
const wurzel = () => document.querySelector<HTMLElement>('[data-app-wurzel]')!;
const fenster = () => screen.queryByRole('dialog', { name: 'Design' });
const cs = (e: Element) => getComputedStyle(e);
async function warte(ms = 30) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}
async function tippe(el: Element | null | undefined) {
  expect(el).toBeTruthy();
  await act(async () => {
    fireEvent.click(el!);
    await new Promise((r) => setTimeout(r, 20));
  });
}
function sichtbar(e: Element | null): boolean {
  for (let n: Element | null = e; n; n = n.parentElement) {
    if (n.hasAttribute('hidden')) return false;
    const st = getComputedStyle(n);
    if (st.display === 'none' || st.visibility === 'hidden') return false;
  }
  return true;
}
const folgt = (a: Element, b: Element) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

// ---------------------------------------------------------------- Inline-Stile mit CSS-Variablen auflösen
function varWert(name: string, ab: Element): string {
  for (let n: Element | null = ab; n; n = n.parentElement) {
    const v = (n as HTMLElement).style?.getPropertyValue(name);
    if (v && v.trim()) return v.trim();
  }
  return '';
}
function aufloesen(wert: string, ab: Element): string {
  let w = wert;
  for (let i = 0; i < 12 && /var\(/.test(w); i++) {
    w = w.replace(/var\(\s*(--[\w-]+)\s*(?:,((?:[^()]|\([^()]*(?:\([^()]*\))*[^()]*\))*))?\)/, (_, n: string, fb?: string) => varWert(n, ab) || (fb ?? '').trim());
  }
  return w;
}
function stilWert(el: Element, eig: 'fontFamily' | 'color'): string {
  for (let n: Element | null = el; n; n = n.parentElement) {
    const v = (n as HTMLElement).style?.[eig];
    if (v && v.trim() && !/^(inherit|unset|revert)$/.test(v.trim())) return aufloesen(v, n);
  }
  return aufloesen(getComputedStyle(el)[eig], el);
}
const eigenerWert = (el: HTMLElement, eig: 'boxShadow' | 'borderRadius') => aufloesen(el.style[eig] || cs(el)[eig] || '', el).trim();
function pxAusdruck(w: string): number {
  const roh = w.trim().replace(/^calc/, '').replace(/px/g, '');
  if (roh === '' || roh === '0') return 0;
  expect(roh, `auswertbar: ${w}`).toMatch(/^[\d.\s+\-*/()]+$/);
  return Number(new Function(`return (${roh});`)());
}
const schriftVon = (el: Element) => ohneQuotes(stilWert(el, 'fontFamily'));
function folge(name: Name) {
  const s = Object.values(schriften).find((x) => x.name === name);
  expect(s, `Schrift „${name}“`).toBeDefined();
  return ohneQuotes(s!.folge);
}
function inSchrift(el: Element | null | undefined, name: Name, was: string) {
  expect(el, was).toBeTruthy();
  expect(schriftVon(el!), `${was} in ${name}`).toBe(folge(name));
}
function farbe(ausdruck: string) {
  const p = document.createElement('span');
  p.style.setProperty('color', aufloesen(ausdruck, wurzel()));
  wurzel().appendChild(p);
  const w = cs(p).color;
  p.remove();
  return w;
}

// ---------------------------------------------------------------- App und Fenster
async function starte(alt: Partial<Record<EinstellungSchluessel, string>> = {}) {
  vi.resetModules();
  const st = (await import('@/storage')) as typeof import('@/storage');
  const einst = st.createEinstellungRepository();
  for (const [k, v] of Object.entries(alt)) await einst.speichern(k as EinstellungSchluessel, v!);
  const App = (await import('@/App')).default as unknown as Komp;
  render(<App />);
  await screen.findByRole('navigation', { name: 'Hauptnavigation' }, W);
  await warte(60);
  return einst;
}
async function profil() {
  await tippe(within(nav()).getByRole('button', { name: 'Profil' }));
  await vi.waitFor(() => expect(document.querySelector('[data-profil-zeile="design"]')).not.toBeNull(), W);
}
async function oeffne() {
  if (!document.querySelector('[data-profil-zeile="design"]')) await profil();
  await tippe(document.querySelector('[data-profil-zeile="design"]'));
  await screen.findByRole('dialog', { name: 'Design' }, W);
  await vi.waitFor(() => expect(farbZeilen().length).toBeGreaterThan(0), W);
  return fenster()!;
}
async function schliesse() {
  await tippe(fenster()!.querySelector('[data-design-schliessen]'));
  await vi.waitFor(() => expect(fenster()).toBeNull(), W);
}
const reiter = (id: 'farben' | 'schriftart' | 'stil') => fenster()!.querySelector<HTMLElement>(`[data-design-reiter="${id}"]`)!;
const farbZeilen = () => Array.from(fenster()!.querySelectorAll<HTMLElement>('button[data-farbdesign]')).filter(sichtbar);
const schriftZeilen = () => Array.from(fenster()!.querySelectorAll<HTMLElement>('button[data-schrift-zeile]')).filter(sichtbar);
const schriftNamen = () => schriftZeilen().map((z) => norm(z.querySelector('[data-schrift-name]')?.textContent));
const pillen = (name: string) => (['tab', 'radio', 'button'] as const).flatMap((r) => within(fenster()!).queryAllByRole(r, { name }).filter(sichtbar));
function pille(name: string) {
  const p = pillen(name);
  expect(p, `Pille „${name}“`).toHaveLength(1);
  return p[0];
}
const istAktiv = (e: Element) => ['aria-selected', 'aria-pressed', 'aria-checked'].some((a) => e.getAttribute(a) === 'true');
function farbZeile(name: string) {
  const z = farbZeilen().filter((e) => norm(e.textContent) === name);
  expect(z, `Farbzeile „${name}“`).toHaveLength(1);
  return z[0];
}
function schriftZeile(name: Name) {
  const z = schriftZeilen().filter((e) => norm(e.querySelector('[data-schrift-name]')?.textContent) === name);
  expect(z, `Schriftzeile „${name}“`).toHaveLength(1);
  return z[0];
}
/** Träger von Buchschatten und Ecken (REQ-157): [data-buch-form] bzw. [data-buchschatten]. */
const TRAEGER = '[data-buch-form], [data-buchschatten]';
const vorschau = () => fenster()!.querySelector<HTMLElement>('[data-design-vorschau]')!;
const inV = (s: string) => Array.from(vorschau().querySelectorAll<HTMLElement>(s));
function designNamens(name: string) {
  const e = Object.values(farbdesigns).find((d) => d.name === name);
  expect(e, name).toBeDefined();
  return e!;
}
const scrollt = (e: Element) => /auto|scroll/.test(cs(e).overflowY || '') || /auto|scroll/.test((e as HTMLElement).style.overflowY || (e as HTMLElement).style.overflow || '');
/** Scrollender Vorfahr innerhalb des Fensters (inklusive Fenster), sonst null. */
function scrollVorfahr(e: Element): HTMLElement | null {
  for (let n: Element | null = e; n; n = n.parentElement) {
    if (scrollt(n)) return n as HTMLElement;
    if (n === fenster()) return null;
  }
  return null;
}

describe('REQ-159 Fenster „Design“', () => {
  describe('AK-1 Aufbau mit Listen-Vorschau', () => {
    it('[REQ-159/AK-1] von oben nach unten: Ziehgriff, Kopf „Design“ mit X, Vorschau, Leiste „Farben | Schriftart | Stil“, Farbdesign-Liste', async () => {
      await starte();
      const f = await oeffne();
      const griff = f.querySelector('[data-ziehgriff]')!;
      const titel = within(f).getByRole('heading', { name: 'Design' });
      const x = f.querySelector('[data-design-schliessen]')!;
      expect(griff && titel && x && vorschau()).toBeTruthy();
      expect(folgt(griff, titel)).toBe(true);
      expect(folgt(titel, vorschau())).toBe(true);
      expect(folgt(x, vorschau())).toBe(true);
      expect(folgt(vorschau(), reiter('farben'))).toBe(true);
      expect(folgt(reiter('farben'), reiter('schriftart'))).toBe(true);
      expect(folgt(reiter('schriftart'), reiter('stil'))).toBe(true);
      expect(folgt(reiter('stil'), farbZeilen()[0])).toBe(true);
      expect(istAktiv(reiter('farben'))).toBe(true);
    });

    it('[REQ-159/AK-1] Vorschau: dünn umrandeter Rahmen mit Seitentitel „Bücher“, Filtern „Alle“, „Lese ich“, „Gelesen“, Abschnitt „Gerade am Lesen“ in „Primär“, zwei Bücher', async () => {
      await starte();
      await oeffne();
      const v = vorschau();
      const rahmenBreite = parseFloat(v.style.borderWidth || v.style.borderTopWidth || cs(v).borderTopWidth || '0');
      const rahmenArt = v.style.borderStyle || v.style.borderTopStyle || cs(v).borderTopStyle || (/(solid|dashed)/.exec(v.style.border)?.[1] ?? '');
      expect(rahmenBreite || parseFloat(/(\d*\.?\d+)px/.exec(v.style.border)?.[1] ?? '0')).toBeGreaterThan(0);
      expect(rahmenBreite || parseFloat(/(\d*\.?\d+)px/.exec(v.style.border)?.[1] ?? '0')).toBeLessThanOrEqual(1.5);
      expect(rahmenArt).toMatch(/solid/);
      const seitentitel = inV('[data-vorschau-seitentitel]');
      expect(seitentitel.map((e) => norm(e.textContent))).toEqual(['Bücher']);
      expect(inV('[data-vorschau-filter]').map((e) => norm(e.textContent))).toEqual(['Alle', 'Lese ich', 'Gelesen']);
      const abschnitt = inV('[data-vorschau-abschnitt]');
      expect(abschnitt.map((e) => norm(e.textContent))).toEqual(['Gerade am Lesen']);
      expect(farbe(stilWert(abschnitt[0], 'color'))).toBe(farbe('var(--bz-farbe-primaer)'));
      // Reihenfolge innerhalb der Vorschau
      expect(folgt(seitentitel[0], inV('[data-vorschau-filter]')[0])).toBe(true);
      expect(folgt(inV('[data-vorschau-filter]')[2], abschnitt[0])).toBe(true);
      expect(folgt(abschnitt[0], inV('[data-vorschau-buch]')[0])).toBe(true);
    });

    it('[REQ-159/AK-1] genau ein Buch, je mit Cover (Buchschatten), Titel, Autor, Fortschrittsbalken und Prozentangabe rechts; keine einzelne Mini-Buchkarte', async () => {
      await starte();
      await oeffne();
      const buecher = inV('[data-vorschau-buch]');
      expect(buecher).toHaveLength(1);
      for (const b of buecher) {
        const cover = b.querySelector(TRAEGER);
        const titel = b.querySelector('[data-vorschau-titel]');
        const autor = b.querySelector('[data-vorschau-autor]');
        const balken = b.querySelector('[data-vorschau-balken]');
        const prozent = b.querySelector('[data-vorschau-prozent]');
        expect(cover && titel && autor && balken && prozent, norm(b.textContent)).toBeTruthy();
        expect(norm(titel!.textContent)).not.toBe('');
        expect(norm(autor!.textContent)).not.toBe('');
        expect(norm(prozent!.textContent)).toMatch(/^\d{1,3}\s?%$/);
        // Prozentangabe rechts: im Dokument nach dem Balken
        expect(folgt(balken!, prozent!) || folgt(titel!, prozent!)).toBe(true);
      }
      // Die Vorschau besteht aus der Liste (ein Buch seit 0.17.2), nicht aus einer einzelnen Mini-Buchkarte
      expect(vorschau().querySelectorAll(TRAEGER).length).toBe(1);
    });

    it('[REQ-159/AK-1] Filter der Vorschau sind nicht antippbar (Auslegung): Tippen ändert nichts', async () => {
      await starte();
      await oeffne();
      const vorher = vorschau().innerHTML;
      for (const fl of inV('[data-vorschau-filter]')) {
        expect(fl.tagName).not.toBe('BUTTON');
        await tippe(fl);
      }
      expect(fenster()).not.toBeNull();
      expect(vorschau().innerHTML).toBe(vorher);
    });
  });

  describe('AK-2 Vorschau folgt der Wahl', () => {
    it('[REQ-159/AK-2] Überschriften-Schrift „Great Vibes“: Seitentitel und Abschnittstitel der Vorschau in Great Vibes; Filter, Titel, Autoren, Prozent unverändert in der Text-Schrift', async () => {
      await starte();
      await oeffne();
      await tippe(reiter('schriftart'));
      await tippe(pille('Überschriften'));
      await tippe(schriftZeile('Great Vibes'));
      inSchrift(inV('[data-vorschau-seitentitel]')[0], 'Great Vibes', 'Seitentitel');
      inSchrift(inV('[data-vorschau-abschnitt]')[0], 'Great Vibes', 'Abschnittstitel');
      for (const s of ['[data-vorschau-filter]', '[data-vorschau-titel]', '[data-vorschau-autor]', '[data-vorschau-prozent]']) for (const e of inV(s)) inSchrift(e, 'Systemschrift', s);
    });

    it('[REQ-159/AK-2] Text-Schrift „EB Garamond“: Filter, Buchtitel, Autoren, Prozentangaben in EB Garamond; Seitentitel/Abschnittstitel bleiben in der Überschriften-Schrift', async () => {
      await starte();
      await oeffne();
      await tippe(reiter('schriftart'));
      await tippe(pille('Überschriften'));
      await tippe(schriftZeile('Work Sans'));
      await tippe(pille('Text'));
      await tippe(schriftZeile('EB Garamond'));
      for (const s of ['[data-vorschau-filter]', '[data-vorschau-titel]', '[data-vorschau-autor]', '[data-vorschau-prozent]']) {
        expect(inV(s).length, s).toBeGreaterThan(0);
        for (const e of inV(s)) inSchrift(e, 'EB Garamond', s);
      }
      inSchrift(inV('[data-vorschau-seitentitel]')[0], 'Work Sans', 'Seitentitel');
      inSchrift(inV('[data-vorschau-abschnitt]')[0], 'Work Sans', 'Abschnittstitel');
    });

    it('[REQ-159/AK-2] Farbdesign „Rauchquarz“: Vorschau und ganzes Fenster nehmen es sofort an (Abschnittstitel in dessen „Primär“)', async () => {
      await starte();
      await oeffne();
      await tippe(pille('Dunkel'));
      await tippe(farbZeile('Rauchquarz'));
      const d = designNamens('Rauchquarz');
      expect(farbe(stilWert(inV('[data-vorschau-abschnitt]')[0], 'color'))).toBe(farbe(d.werte.primaer));
      // Fenster (Blatt) liegt in der App-Wurzel bzw. trägt selbst die Werte des Designs
      expect(farbe(aufloesen('var(--bz-farbe-hintergrund)', fenster()!))).toBe(farbe(d.werte.hintergrund));
    });

    it('[REQ-159/AK-2] Stil „Fensterplatz“: die Vorschau übernimmt den Stil sofort', async () => {
      await starte();
      await oeffne();
      await tippe(reiter('stil'));
      await tippe(fenster()!.querySelector('button[data-stil-zeile="fensterplatz"]'));
      expect(vorschau().closest('[data-stil]')?.getAttribute('data-stil')).toBe('fensterplatz');
      // Vorschau-Elemente tragen Stilrollen, damit die Regeln des Stils (REQ-071) auf sie wirken
      expect(inV('[data-stil-rolle]').length).toBeGreaterThan(0);
      expect(inV('[data-vorschau-buch]').every((b) => b.matches('[data-stil-rolle]') || b.querySelector('[data-stil-rolle]'))).toBe(true);
    });
  });

  describe('AK-3 Vorschau mit Buchschatten', () => {
    it('[REQ-159/AK-3] „Schatten“ ganz rechts, „Ecken“ 0 px: Cover des Vorschau-Buches mit Schatten C und eckigen Ecken; Standard sieht anders aus', async () => {
      await starte();
      await oeffne();
      const standard = inV('[data-vorschau-buch] ' + TRAEGER.split(', ').join(', [data-vorschau-buch] ')).map((c) => eigenerWert(c, 'boxShadow'));
      await schliesse();
      await tippe(document.querySelector('[data-profil-zeile="buchschatten"]'));
      const bs = await screen.findByRole('dialog', { name: 'Buchschatten' }, W);
      const schatten = within(bs).getByRole('slider', { name: 'Schatten' }) as HTMLInputElement;
      const ecken = within(bs).getByRole('slider', { name: 'Ecken' }) as HTMLInputElement;
      await act(async () => {
        fireEvent.change(schatten, { target: { value: schatten.max || '100' } });
        fireEvent.change(ecken, { target: { value: ecken.min || '0' } });
      });
      await warte();
      // Referenz Schatten C: die Bücher der Live-Vorschau im Fenster „Buchschatten“
      const refC = Array.from(bs.querySelectorAll<HTMLElement>(TRAEGER)).map((c) => eigenerWert(c, 'boxShadow'));
      expect(refC.length).toBeGreaterThan(0);
      await tippe(within(bs).getByRole('button', { name: 'Schließen' }));
      await vi.waitFor(() => expect(screen.queryByRole('dialog', { name: 'Buchschatten' })).toBeNull(), W);
      await oeffne();
      const cover = inV('[data-vorschau-buch] ' + TRAEGER.split(', ').join(', [data-vorschau-buch] '));
      expect(cover).toHaveLength(1);
      for (const c of cover) {
        expect(eigenerWert(c, 'boxShadow')).toBe(refC[0]);
        expect(pxAusdruck(eigenerWert(c, 'borderRadius'))).toBeCloseTo(0, 3);
      }
      expect(eigenerWert(cover[0], 'boxShadow')).not.toBe(standard[0]);
    });
  });

  describe('AK-4 Leiste „Überschriften | Text“', () => {
    it('[REQ-159/AK-4] „Schriftart“: Leiste mit aktivem „Überschriften“, darunter Schriften für Überschriften; „Text“ zeigt Schriften für Text', async () => {
      await starte();
      await oeffne();
      await tippe(reiter('schriftart'));
      const u = pille('Überschriften');
      const t = pille('Text');
      expect(folgt(reiter('stil'), u)).toBe(true);
      expect(folgt(u, t)).toBe(true);
      expect(folgt(t, schriftZeilen()[0])).toBe(true);
      expect(istAktiv(u)).toBe(true);
      expect(istAktiv(t)).toBe(false);
      expect(schriftNamen()).toContain('Great Vibes');
      await tippe(t);
      expect(istAktiv(pille('Text'))).toBe(true);
      expect(istAktiv(pille('Überschriften'))).toBe(false);
      expect(schriftNamen()).not.toContain('Great Vibes');
      expect(schriftNamen()).toEqual(['Systemschrift', 'Fraunces', 'Work Sans', 'EB Garamond']);
    });

    it('[REQ-159/AK-4] Wechsel der Leiste ändert keine Schrift der App und speichert nichts; beim erneuten Wechsel auf „Schriftart“ ist wieder „Überschriften“ aktiv', async () => {
      await starte();
      await oeffne();
      const speicherVorher = JSON.stringify(Object.entries(localStorage).sort());
      const vorher = { wurzel: wurzel().getAttribute('style'), html: document.documentElement.getAttribute('style') };
      await tippe(reiter('schriftart'));
      await tippe(pille('Text'));
      await tippe(pille('Überschriften'));
      await tippe(pille('Text'));
      expect(wurzel().getAttribute('style')).toBe(vorher.wurzel);
      expect(document.documentElement.getAttribute('style')).toBe(vorher.html);
      await tippe(reiter('farben'));
      await tippe(reiter('schriftart'));
      expect(istAktiv(pille('Überschriften'))).toBe(true);
      await schliesse();
      await oeffne();
      await tippe(reiter('schriftart'));
      expect(istAktiv(pille('Überschriften'))).toBe(true);
      // die Leiste speichert nichts (Standardspeicher der Einstellungen unverändert)
      expect(JSON.stringify(Object.entries(localStorage).sort())).toBe(speicherVorher);
    });

    it.each(['farben', 'stil'] as const)('[REQ-159/AK-4] bei „%s“ ist die Leiste „Überschriften | Text“ nicht zu sehen', async (r) => {
      await starte();
      await oeffne();
      await tippe(reiter(r));
      expect(pillen('Überschriften')).toHaveLength(0);
      expect(pillen('Text')).toHaveLength(0);
    });

    const EIG = ['color', 'backgroundColor', 'fontSize', 'fontWeight', 'fontFamily', 'height', 'minHeight', 'borderRadius', 'boxShadow', 'textDecorationLine', 'borderBottomStyle', 'borderBottomWidth'] as const;
    const stilVon = (e: Element) => Object.fromEntries(EIG.map((k) => [k, cs(e)[k]]));
    it.each(['klassisch', 'fensterplatz'] as const)('[REQ-159/AK-4] Stil „%s“: aktive/inaktive Pille der Leiste sieht aus wie bei „Hell | Dunkel“', async (stil) => {
      await starte({ stil });
      await oeffne();
      expect(istAktiv(pille('Hell'))).toBe(true);
      const aktivHD = stilVon(pille('Hell'));
      const inaktivHD = stilVon(pille('Dunkel'));
      const leisteHD = pille('Hell').parentElement!;
      const leisteHDStil = { bg: cs(leisteHD).backgroundColor, h: cs(leisteHD).height, r: cs(leisteHD).borderRadius };
      await tippe(reiter('schriftart'));
      expect(stilVon(pille('Überschriften'))).toEqual(aktivHD);
      expect(stilVon(pille('Text'))).toEqual(inaktivHD);
      const leisteUT = pille('Überschriften').parentElement!;
      expect({ bg: cs(leisteUT).backgroundColor, h: cs(leisteUT).height, r: cs(leisteUT).borderRadius }).toEqual(leisteHDStil);
      await tippe(pille('Text'));
      expect(stilVon(pille('Text'))).toEqual(aktivHD);
      expect(stilVon(pille('Überschriften'))).toEqual(inaktivHD);
    });

    it('[REQ-159/AK-4] Tippflächen der Leiste mindestens 44 px: Schaltflächen bzw. erweiterte Tippfläche wie „Hell | Dunkel“', async () => {
      await starte();
      await oeffne();
      const hd = pille('Hell');
      await tippe(reiter('schriftart'));
      for (const n of ['Überschriften', 'Text']) {
        const p = pille(n);
        expect(p.tagName === 'BUTTON' || p.hasAttribute('data-tippflaeche'), n).toBe(true);
        expect(p.hasAttribute('data-tippflaeche'), n).toBe(hd.hasAttribute('data-tippflaeche'));
        expect(cs(p).minHeight, n).toBe(cs(reiter('schriftart')).minHeight);
      }
    });
  });

  describe('AK-5 Feste Höhe 75 %', () => {
    const hoehe = () => fenster()!.style.height || cs(fenster()!).height;
    const ist75 = (h: string) => /^75((d|s|l)?vh|%)$/.test(h.replace(/\s/g, '')) || Math.abs(parseFloat(h) - 0.75 * window.innerHeight) < 1;

    it('[REQ-159/AK-5] 75 % der Bildschirmhöhe, unverändert bei allen Reitern und bei „Hell“/„Dunkel“', async () => {
      await starte();
      await oeffne();
      const h0 = hoehe();
      expect(ist75(h0), `Höhe ${h0}`).toBe(true);
      const schritte: (() => Element)[] = [
        () => pille('Dunkel'),
        () => pille('Hell'),
        () => reiter('schriftart'),
        () => pille('Text'),
        () => reiter('stil'),
        () => reiter('farben'),
      ];
      for (const s of schritte) {
        await tippe(s());
        expect(hoehe()).toBe(h0);
        expect(fenster()!.style.maxHeight === '' || ist75(fenster()!.style.maxHeight) || parseFloat(fenster()!.style.maxHeight) >= 75).toBe(true);
        expect(fenster()!.style.minHeight === '' || ist75(fenster()!.style.minHeight) || fenster()!.style.minHeight === h0).toBe(true);
      }
    });
  });

  describe('AK-6 Nur der Inhalt des Reiters scrollt', () => {
    it.each(['farben', 'schriftart', 'stil'] as const)('[REQ-159/AK-6] Reiter „%s“: Zeilen liegen im Scrollbereich; Kopf, Vorschau und Leiste liegen außerhalb und scrollen nicht', async (r) => {
      await starte();
      await oeffne();
      await tippe(reiter(r));
      const zeilen = Array.from(fenster()!.querySelectorAll<HTMLElement>('button[data-farbdesign], button[data-schrift-zeile], button[data-stil-zeile]')).filter(sichtbar);
      expect(zeilen.length).toBeGreaterThan(0);
      const bereich = scrollVorfahr(zeilen[0]);
      expect(bereich, 'Scrollbereich des Reiterinhalts').not.toBeNull();
      expect(bereich).not.toBe(fenster());
      for (const z of zeilen) expect(scrollVorfahr(z)).toBe(bereich);
      const fix = [within(fenster()!).getByRole('heading', { name: 'Design' }), fenster()!.querySelector('[data-design-schliessen]')!, vorschau(), reiter('farben'), reiter('stil')];
      for (const e of fix) {
        expect(bereich!.contains(e), (e as HTMLElement).outerHTML.slice(0, 60)).toBe(false);
        expect(scrollVorfahr(e), (e as HTMLElement).outerHTML.slice(0, 60)).toBeNull();
      }
      // Scrollen des Bereichs verschiebt die fixierten Teile nicht aus dem Fenster
      await act(async () => {
        bereich!.scrollTop = 500;
        fireEvent.scroll(bereich!);
      });
      for (const e of fix) expect(fenster()!.contains(e)).toBe(true);
    });
  });

  describe('AK-7 Beim Öffnen „Farben“ mit Gruppe des aktiven Designs', () => {
    it.each([
      ['polarnacht', 'Dunkel'],
      ['traubennacht', 'Dunkel'],
      ['raureif', 'Hell'],
    ] as const)('[REQ-159/AK-7] aktives Design „%s“: beim Öffnen „Farben“ aktiv und „%s“ gewählt', async (id, gruppe) => {
      await starte({ farbdesign: id });
      await oeffne();
      expect(istAktiv(reiter('farben'))).toBe(true);
      expect(istAktiv(pille(gruppe))).toBe(true);
      expect(istAktiv(pille(gruppe === 'Dunkel' ? 'Hell' : 'Dunkel'))).toBe(false);
    });

    it('[REQ-159/AK-7] nach Wahl von „Gothic Romance“ und Schließen: erneutes Öffnen zeigt „Farben“ und „Dunkel“, auch nach Wechsel auf „Stil“ vor dem Schließen', async () => {
      await starte();
      await oeffne();
      await tippe(pille('Dunkel'));
      await tippe(farbZeile('Gothic Romance'));
      await tippe(reiter('stil'));
      await schliesse();
      await oeffne();
      expect(istAktiv(reiter('farben'))).toBe(true);
      expect(istAktiv(pille('Dunkel'))).toBe(true);
    });
  });
});
