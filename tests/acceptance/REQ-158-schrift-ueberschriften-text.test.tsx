/**
 * Akzeptanztests REQ-158 – Schrift getrennt für Überschriften und Text (Systemschrift, Fraunces, Great Vibes, Work Sans,
 * EB Garamond), Standard Systemschrift, Migration. Abgeleitet aus dem REQ-Text (Sprint 17).
 * Schnittstellen:
 *  - `schriften` aus @/theme: Record je Schrift mit `name` und `folge` (zentrale Definition, REQ-003).
 *  - Fenster „Design“ (role=dialog), Reiter [data-design-reiter="schriftart"], Leiste „Überschriften | Text“ über
 *    Rolle (tab/radio/button) und Namen; Zeilen button[data-schrift-zeile] mit [data-schrift-name], [data-schrift-beispiel],
 *    [data-haken]/[data-kreis] (REQ-069).
 *  - Überschriften der App tragen [data-ueberschrift] (Seitentitel h1, Abschnittstitel, Kacheltitel, Bibliotheksnamen).
 *  - Große Prozentzahl der Karte „Gerade am Lesen“: [data-fortschritt-prozent] (REQ-102).
 *  - Profilzeile „Design“: [data-design-anzeige] (REQ-071).
 * Migration (AK-3): alte Wahl im Schlüssel „schrift“ des EinstellungRepository (Stand 0.16.1: „fraunces“ | „system“).
 * Die Schrift eines Elements wird aus den Inline-Stilen samt CSS-Variablen der Vorfahren aufgelöst (jsdom rechnet var() nicht).
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import type { EinstellungSchluessel } from '@/storage';
import { schriften } from '@/theme';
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
type Bereich = 'Überschriften' | 'Text';
const W = { timeout: 4000 };
const BEISPIEL = 'Deine Bücher warten auf dich …';
const UEBERSCHRIFT_LISTE: Name[] = ['Systemschrift', 'Fraunces', 'Great Vibes', 'Work Sans', 'EB Garamond'];
const TEXT_LISTE: Name[] = ['Systemschrift', 'Fraunces', 'Work Sans', 'EB Garamond'];
const norm = (t: string | null | undefined) => (t ?? '').replace(/[\s  ]+/g, ' ').trim();
const ohneQuotes = (s: string) => s.replace(/["']/g, '').replace(/\s*,\s*/g, ',').trim();
const nav = () => screen.getByRole('navigation', { name: 'Hauptnavigation' });
const main = () => screen.getByRole('main');
const fenster = () => screen.queryByRole('dialog', { name: 'Design' });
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
    if (n.hasAttribute('hidden') || n.getAttribute('aria-hidden') === 'true') return false;
    const st = getComputedStyle(n);
    if (st.display === 'none' || st.visibility === 'hidden') return false;
  }
  return true;
}
function textEls(text: string, root: ParentNode = document.body): HTMLElement[] {
  const k = Array.from(root.querySelectorAll<HTMLElement>('*')).filter((e) => norm(e.textContent) === text && sichtbar(e));
  return k.filter((c) => !k.some((o) => o !== c && c.contains(o)));
}

// ---------------------------------------------------------------- Auflösen von Inline-Stilen und CSS-Variablen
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
/** Wert einer (vererbten) Stileigenschaft: eigenes bzw. nächstes Vorfahren-Inline-Style, Variablen aufgelöst. */
function stilWert(el: Element, eig: 'fontFamily' | 'fontSize'): string {
  for (let n: Element | null = el; n; n = n.parentElement) {
    const v = (n as HTMLElement).style?.[eig];
    if (v && v.trim() && !/^(inherit|unset|revert)$/.test(v.trim())) return aufloesen(v, n);
  }
  return aufloesen(getComputedStyle(el)[eig], el);
}
const schriftVon = (el: Element) => ohneQuotes(stilWert(el, 'fontFamily'));
function folge(name: Name) {
  const s = Object.values(schriften).find((x) => x.name === name);
  expect(s, `Schrift „${name}“ in der zentralen Definition`).toBeDefined();
  return ohneQuotes(s!.folge);
}
function inSchrift(el: Element | null | undefined, name: Name, was = '') {
  expect(el, was).toBeTruthy();
  expect(schriftVon(el!), `${was} in ${name}`).toBe(folge(name));
}
function pxVon(el: Element): number {
  let w = stilWert(el, 'fontSize').trim();
  w = w.replace(/rem/g, '*16px').replace(/^calc/, '');
  const roh = w.replace(/px/g, '');
  expect(roh, `Schriftgröße auswertbar: ${w}`).toMatch(/^[\d.\s+\-*/()]+$/);
  return Number(new Function(`return (${roh});`)());
}

// ---------------------------------------------------------------- App
let nr = 0;
const buch = (titel: string, f: Partial<Buch> = {}): Buch => ({ id: `b158-${++nr}-${crypto.randomUUID()}`, titel, status: 'am_lesen', ...f });
async function starte(alt: Partial<Record<EinstellungSchluessel, string>> = {}, buecher: Buch[] = []) {
  vi.resetModules();
  const st = (await import('@/storage')) as typeof import('@/storage');
  const einst = st.createEinstellungRepository();
  for (const [k, v] of Object.entries(alt)) await einst.speichern(k as EinstellungSchluessel, v!);
  const repo = st.createBookRepository();
  for (const b of buecher) await repo.save(b);
  const App = (await import('@/App')).default as unknown as Komp;
  render(<App />);
  await screen.findByRole('navigation', { name: 'Hauptnavigation' }, W);
  await warte(80);
  return einst;
}
async function neustart() {
  cleanup();
  await warte(50);
  vi.resetModules();
  const App = (await import('@/App')).default as unknown as Komp;
  render(<App />);
  await screen.findByRole('navigation', { name: 'Hauptnavigation' }, W);
  await warte(80);
}
async function menue(name: string) {
  await tippe(within(nav()).getByRole('button', { name }));
  await warte(60);
}
/** Seitentitel der Seite „Bücher“ (h1 mit [data-ueberschrift]). */
async function seitentitelBuecher() {
  await menue('Bücher');
  return vi.waitFor(() => {
    const h = main().querySelector<HTMLElement>('h1');
    expect(h).not.toBeNull();
    return h!;
  }, W);
}
const navText = () => within(nav()).getByText('Bücher');

// ---------------------------------------------------------------- Fenster „Design“ › „Schriftart“
const pillen = (name: string) => (['tab', 'radio', 'button'] as const).flatMap((r) => within(fenster()!).queryAllByRole(r, { name }).filter(sichtbar));
function pille(name: Bereich) {
  const p = pillen(name);
  expect(p, `Pille „${name}“`).toHaveLength(1);
  return p[0];
}
const zeilen = () => Array.from(fenster()!.querySelectorAll<HTMLElement>('button[data-schrift-zeile]')).filter(sichtbar);
const zeilenNamen = () => zeilen().map((z) => norm(z.querySelector('[data-schrift-name]')?.textContent));
function zeile(name: Name) {
  const z = zeilen().filter((e) => norm(e.querySelector('[data-schrift-name]')?.textContent) === name);
  expect(z, `Schriftzeile „${name}“`).toHaveLength(1);
  return z[0];
}
const hatHaken = (z: Element) => z.querySelector('[data-haken]') !== null && z.querySelector('[data-kreis]') === null;
const gehakt = () => zeilen().filter(hatHaken).map((z) => norm(z.querySelector('[data-schrift-name]')?.textContent));
async function oeffneSchriftart() {
  await menue('Profil');
  const z = await vi.waitFor(() => {
    const e = document.querySelector<HTMLElement>('[data-profil-zeile="design"]');
    expect(e).not.toBeNull();
    return e!;
  }, W);
  await tippe(z);
  await screen.findByRole('dialog', { name: 'Design' }, W);
  await tippe(fenster()!.querySelector('[data-design-reiter="schriftart"]'));
  await vi.waitFor(() => expect(zeilen().length).toBeGreaterThan(0), W);
}
async function bereich(b: Bereich) {
  await tippe(pille(b));
}
async function schliesse() {
  await tippe(fenster()!.querySelector('[data-design-schliessen]'));
  await vi.waitFor(() => expect(fenster()).toBeNull(), W);
}
/** Wählt im offenen Fenster für den Bereich die Schrift. */
async function waehle(b: Bereich, name: Name) {
  await bereich(b);
  await tippe(zeile(name));
}
async function gehakteJeBereich() {
  await bereich('Überschriften');
  const u = gehakt();
  await bereich('Text');
  const t = gehakt();
  return { u, t };
}

describe('REQ-158 Schrift für Überschriften und Text', () => {
  describe('AK-1 Schriftlisten je Bereich', () => {
    it('[REQ-158/AK-1] „Überschriften“: genau Systemschrift, Fraunces, Great Vibes, Work Sans, EB Garamond; „Text“: ohne Great Vibes', async () => {
      await starte();
      await oeffneSchriftart();
      await bereich('Überschriften');
      expect(zeilenNamen()).toEqual(UEBERSCHRIFT_LISTE);
      await bereich('Text');
      expect(zeilenNamen()).toEqual(TEXT_LISTE);
      expect(zeilenNamen()).not.toContain('Great Vibes');
    });

    it.each([
      ['Überschriften', UEBERSCHRIFT_LISTE],
      ['Text', TEXT_LISTE],
    ] as const)('[REQ-158/AK-1] „%s“: jede Zeile zeigt Name und Beispielsatz in genau ihrer Schrift', async (b, liste) => {
      await starte();
      await oeffneSchriftart();
      await bereich(b);
      for (const n of liste) {
        const z = zeile(n);
        const name = z.querySelector('[data-schrift-name]');
        const bsp = z.querySelector('[data-schrift-beispiel]');
        expect(norm(bsp?.textContent), n).toBe(BEISPIEL);
        inSchrift(name, n, `Name „${n}“`);
        inSchrift(bsp, n, `Beispiel „${n}“`);
      }
    });

    it('[REQ-158/AK-1] zentrale Definition enthält genau die fünf Schriften und die Überschriften von „Elixier“', () => {
      expect(Object.values(schriften).map((s) => s.name).sort()).toEqual([...UEBERSCHRIFT_LISTE, 'IM Fell English'].sort());
      for (const s of Object.values(schriften)) expect(s.folge, s.name).toMatch(/(serif|sans-serif|cursive|monospace|system-ui)\s*$/);
    });
  });

  describe('AK-2 Standard bei Erstinstallation', () => {
    it('[REQ-158/AK-2] ohne gespeicherte Daten: Seitentitel und Navigation in Systemschrift; in beiden Bereichen Haken bei „Systemschrift“', async () => {
      await starte();
      inSchrift(await seitentitelBuecher(), 'Systemschrift', 'Seitentitel');
      inSchrift(navText(), 'Systemschrift', 'Navigation');
      await oeffneSchriftart();
      const { u, t } = await gehakteJeBereich();
      expect(u).toEqual(['Systemschrift']);
      expect(t).toEqual(['Systemschrift']);
    });
  });

  describe('AK-3 Migration beim Update', () => {
    it('[REQ-158/AK-3] bisher ausdrücklich „Fraunces“: Überschriften und Text in Fraunces, beide Bereiche mit Haken bei „Fraunces“', async () => {
      await starte({ schrift: 'fraunces' });
      const h = await seitentitelBuecher();
      await vi.waitFor(() => inSchrift(h, 'Fraunces', 'Seitentitel'), W);
      inSchrift(navText(), 'Fraunces', 'Navigation');
      await oeffneSchriftart();
      const { u, t } = await gehakteJeBereich();
      expect(u).toEqual(['Fraunces']);
      expect(t).toEqual(['Fraunces']);
    });

    it.each([
      ['„Systemschrift“ gewählt', { schrift: 'system' }],
      ['nie gewählt', {}],
      ['ungültiger Altwert', { schrift: 'comic-sans' }],
    ] as const)('[REQ-158/AK-3] bisher %s: Überschriften und Text in Systemschrift, beide Haken bei „Systemschrift“', async (_, alt) => {
      await starte(alt as Record<string, string>);
      const h = await seitentitelBuecher();
      await vi.waitFor(() => inSchrift(h, 'Systemschrift', 'Seitentitel'), W);
      inSchrift(navText(), 'Systemschrift', 'Navigation');
      await oeffneSchriftart();
      const { u, t } = await gehakteJeBereich();
      expect(u).toEqual(['Systemschrift']);
      expect(t).toEqual(['Systemschrift']);
    });

    it('[REQ-158/AK-3] nach der Migration überschreibt die alte Wahl eine neue Wahl nicht (Neustart)', async () => {
      await starte({ schrift: 'fraunces' });
      await oeffneSchriftart();
      await waehle('Überschriften', 'EB Garamond');
      await schliesse();
      await neustart();
      const h = await seitentitelBuecher();
      await vi.waitFor(() => inSchrift(h, 'EB Garamond', 'Seitentitel'), W);
      inSchrift(navText(), 'Fraunces', 'Navigation');
    });
  });

  describe('AK-4 Getrennt wirksam, sofort', () => {
    it('[REQ-158/AK-4] Fraunces/Fraunces, „Überschriften“ › „EB Garamond“: Seitentitel, Abschnitts- und Kacheltitel in EB Garamond; Buchtitel, Autor, Navigation, Knöpfe bleiben Fraunces', async () => {
      await starte({ schrift: 'fraunces' }, [buch('Fourth Wing', { vorname: 'Rebecca', nachname: 'Yarros', seitenanzahl: 400, aktuelleSeite: 42 })]);
      await oeffneSchriftart();
      await waehle('Überschriften', 'EB Garamond');
      const { u, t } = await gehakteJeBereich();
      expect(u).toEqual(['EB Garamond']);
      expect(t).toEqual(['Fraunces']);
      await schliesse();
      // Startseite: Seitentitel (Gruß), Abschnittstitel „Gerade am Lesen“, Buchtitel, Autor
      await menue('Start');
      await vi.waitFor(() => expect(textEls('Fourth Wing', main()).length).toBeGreaterThan(0), W);
      const ueberschriften = Array.from(main().querySelectorAll<HTMLElement>('[data-ueberschrift]')).filter(sichtbar);
      expect(ueberschriften.length, 'Überschriften auf der Startseite').toBeGreaterThan(1);
      for (const h of ueberschriften) inSchrift(h, 'EB Garamond', `Überschrift „${norm(h.textContent).slice(0, 30)}“`);
      const abschnitt = textEls('Gerade am Lesen', main())[0];
      inSchrift(abschnitt, 'EB Garamond', 'Abschnittstitel „Gerade am Lesen“');
      inSchrift(textEls('Fourth Wing', main())[0], 'Fraunces', 'Buchtitel');
      const autor = textEls('Rebecca Yarros', main())[0];
      inSchrift(autor, 'Fraunces', 'Autor');
      inSchrift(navText(), 'Fraunces', 'Navigation');
      // Seite „Bücher“: Seitentitel EB Garamond, Knöpfe/Filter Fraunces
      inSchrift(await seitentitelBuecher(), 'EB Garamond', 'Seitentitel „Bücher“');
      const knoepfe = within(main()).queryAllByRole('button').filter((b) => sichtbar(b) && !b.closest('[data-ueberschrift]') && !b.querySelector('[data-ueberschrift]') && norm(b.textContent) !== '');
      expect(knoepfe.length, 'Knöpfe/Filter auf „Bücher“').toBeGreaterThan(0);
      for (const k of knoepfe) inSchrift(k, 'Fraunces', `Knopf „${norm(k.textContent).slice(0, 20)}“`);
    });
  });

  describe('AK-5 Text-Schrift wählen', () => {
    it('[REQ-158/AK-5] Überschriften Great Vibes, Text System, „Text“ › „Work Sans“: Texte sofort in Work Sans, Überschriften bleiben Great Vibes', async () => {
      await starte();
      await oeffneSchriftart();
      await waehle('Überschriften', 'Great Vibes');
      await waehle('Text', 'Work Sans');
      const { u, t } = await gehakteJeBereich();
      expect(u).toEqual(['Great Vibes']);
      expect(t).toEqual(['Work Sans']);
      await schliesse();
      inSchrift(navText(), 'Work Sans', 'Navigation');
      inSchrift(await seitentitelBuecher(), 'Great Vibes', 'Seitentitel');
    });

    it('[REQ-158/AK-5] „Text“ › „EB Garamond“ wirkt sofort bei offenem Fenster; die Überschriften bleiben unverändert', async () => {
      await starte();
      const vorher = schriftVon(await seitentitelBuecher());
      await oeffneSchriftart();
      await waehle('Text', 'EB Garamond');
      inSchrift(navText(), 'EB Garamond', 'Navigation');
      await schliesse();
      expect(schriftVon(await seitentitelBuecher())).toBe(vorher);
    });
  });

  describe('AK-6 Dauerhaft gespeichert', () => {
    it('[REQ-158/AK-6] Überschriften „Work Sans“, Text „EB Garamond“: nach Neustart (Module neu, selber Speicher) gelten beide', async () => {
      await starte();
      await oeffneSchriftart();
      await waehle('Überschriften', 'Work Sans');
      await waehle('Text', 'EB Garamond');
      await schliesse();
      await neustart();
      const h = await seitentitelBuecher();
      await vi.waitFor(() => inSchrift(h, 'Work Sans', 'Seitentitel'), W);
      inSchrift(navText(), 'EB Garamond', 'Navigation');
      await oeffneSchriftart();
      const { u, t } = await gehakteJeBereich();
      expect(u).toEqual(['Work Sans']);
      expect(t).toEqual(['EB Garamond']);
    });

    it('[REQ-158/AK-6] Update mit altem Schlüssel „schrift“ = „fraunces“ und neuer Wahl: die neue Wahl bleibt nach mehreren Neustarts', async () => {
      await starte({ schrift: 'fraunces' });
      await oeffneSchriftart();
      await waehle('Text', 'Work Sans');
      await schliesse();
      for (let i = 0; i < 2; i++) await neustart();
      await vi.waitFor(() => inSchrift(navText(), 'Work Sans', 'Navigation'), W);
      inSchrift(await seitentitelBuecher(), 'Fraunces', 'Seitentitel');
    });
  });

  describe('AK-7 Great Vibes größer', () => {
    it('[REQ-158/AK-7] Seitentitel in Great Vibes ist größer gesetzt als derselbe Seitentitel in Fraunces', async () => {
      await starte({ schrift: 'fraunces' });
      const fraunces = pxVon(await seitentitelBuecher());
      await oeffneSchriftart();
      await waehle('Überschriften', 'Great Vibes');
      await schliesse();
      const h = await seitentitelBuecher();
      inSchrift(h, 'Great Vibes', 'Seitentitel');
      expect(pxVon(h)).toBeGreaterThan(fraunces);
      // Text wird nicht vergrößert
      await oeffneSchriftart();
      await waehle('Überschriften', 'Fraunces');
      await schliesse();
      expect(pxVon(await seitentitelBuecher())).toBeCloseTo(fraunces, 3);
    });
  });

  describe('AK-8 Prozentzahl „Gerade am Lesen“', () => {
    const prozent = async () =>
      vi.waitFor(() => {
        const p = main().querySelector<HTMLElement>('[data-fortschritt-prozent]');
        expect(p).not.toBeNull();
        return p!;
      }, W);

    it.each([
      ['Work Sans', 'Work Sans'],
      ['Great Vibes', 'Fraunces'],
      ['EB Garamond', 'EB Garamond'],
      ['Systemschrift', 'Systemschrift'],
    ] as const)('[REQ-158/AK-8] Überschriften-Schrift „%s“: Prozentzahl in %s', async (u, soll) => {
      await starte({}, [buch('Fourth Wing', { seitenanzahl: 400, aktuelleSeite: 42 })]);
      await oeffneSchriftart();
      await waehle('Überschriften', u);
      await schliesse();
      await menue('Start');
      const p = await prozent();
      expect(norm(p.textContent)).toBe('11 %');
      inSchrift(p, soll, 'Prozentzahl');
    });
  });

  describe('AK-9 Zeile „Design“ im Profil', () => {
    const anzeige = () => norm(document.querySelector('[data-design-anzeige]')?.textContent);

    it('[REQ-158/AK-9] beide Fraunces: „Pergament · Fraunces · Klassisch ›“', async () => {
      await starte({ schrift: 'fraunces' });
      await menue('Profil');
      await vi.waitFor(() => expect(anzeige()).toBe('Pergament · Fraunces · Klassisch ›'), W);
    });

    it('[REQ-158/AK-9] Überschriften Great Vibes, Text EB Garamond: „Pergament · Great Vibes / EB Garamond · Klassisch ›“', async () => {
      await starte();
      await oeffneSchriftart();
      await waehle('Überschriften', 'Great Vibes');
      await waehle('Text', 'EB Garamond');
      await schliesse();
      await vi.waitFor(() => expect(anzeige()).toBe('Pergament · Great Vibes / EB Garamond · Klassisch ›'), W);
    });

    it('[REQ-158/AK-9] Standard: „Pergament · Systemschrift · Klassisch ›“; nach gleicher Wahl in beiden Bereichen wieder nur ein Name', async () => {
      await starte();
      await menue('Profil');
      await vi.waitFor(() => expect(anzeige()).toBe('Pergament · Systemschrift · Klassisch ›'), W);
      await oeffneSchriftart();
      await waehle('Überschriften', 'Work Sans');
      await waehle('Text', 'Work Sans');
      await schliesse();
      await vi.waitFor(() => expect(anzeige()).toBe('Pergament · Work Sans · Klassisch ›'), W);
    });
  });

  describe('AK-10 Schriften lokal ausgeliefert', () => {
    const lizenzen = import.meta.glob<string>('/public/lizenzen/*', { eager: true, query: '?raw', import: 'default' });
    const paket = Object.values(import.meta.glob<string>('/package.json', { eager: true, query: '?raw', import: 'default' }))[0];
    const mainTsx = Object.values(import.meta.glob<string>('/src/main.tsx', { eager: true, query: '?raw', import: 'default' }))[0];
    const quellen = import.meta.glob<string>(['/index.html', '/src/**/*.{ts,tsx,css}'], { eager: true, query: '?raw', import: 'default' });
    const kurz = (n: string) => n.toLowerCase().replace(/[^a-z]/g, '');

    it.each(['Fraunces', 'Great Vibes', 'Work Sans', 'EB Garamond'] as const)('[REQ-158/AK-10] „%s“: Lizenzdatei liegt bei und die Schrift wird lokal eingebunden', (name) => {
      const dateien = Object.keys(lizenzen).filter((d) => kurz(d.split('/').pop()!).includes(kurz(name)));
      expect(dateien.length, `Lizenzdatei für ${name} in public/lizenzen`).toBeGreaterThan(0);
      expect(lizenzen[dateien[0]]).toMatch(/SIL OPEN FONT LICENSE/i);
      // lokal eingebunden: ein Fontsource-Paket der Schrift ist Abhängigkeit und wird in main.tsx importiert
      const deps = Object.keys((JSON.parse(paket) as { dependencies?: Record<string, string> }).dependencies ?? {}).filter((d) => d.startsWith('@fontsource') && kurz(d).includes(kurz(name)));
      expect(deps.length, `Fontsource-Paket für ${name}`).toBeGreaterThan(0);
      expect(deps.some((d) => mainTsx.includes(d)), `Import von ${deps.join('/')} in src/main.tsx`).toBe(true);
    });

    it('[REQ-158/AK-10] keine Schrift wird aus dem Internet geladen (kein Google-Fonts-Verweis in index.html und src)', () => {
      expect(Object.keys(quellen).length).toBeGreaterThan(10);
      for (const [f, inhalt] of Object.entries(quellen)) expect(inhalt, f).not.toMatch(/fonts\.googleapis\.com|fonts\.gstatic\.com/);
    });

    it('[REQ-158/AK-10] jede Schriftfolge beginnt mit dem Namen der mitgelieferten Schrift (keine Ersatzschrift vorn)', () => {
      for (const n of ['Fraunces', 'Great Vibes', 'Work Sans', 'EB Garamond'] as const) {
        const erste = folge(n).split(',')[0];
        expect(kurz(erste), n).toContain(kurz(n));
      }
    });
  });
  describe('AK-11 Great Vibes ohne Versalien', () => {
    /** Inline-Stil eines Elements mit aufgelösten CSS-Variablen (jsdom rechnet var() nicht). */
    const eigenerStil = (el: HTMLElement, eig: 'textTransform' | 'letterSpacing') => aufloesen(el.style[eig] ?? '', el).trim();
    const abschnittstitel = async (titel: string) =>
      vi.waitFor(() => {
        const h = Array.from(main().querySelectorAll<HTMLElement>('[data-ueberschrift]')).find((e) => norm(e.textContent) === titel);
        expect(h, `Abschnittstitel „${titel}“`).toBeTruthy();
        return h!;
      }, W);

    it('[REQ-158/AK-11] Überschriften Great Vibes: Abschnittstitel auf Start ohne Versalien und ohne Sperrung, hinterlegte Schreibweise', async () => {
      await starte({}, [buch('Fourth Wing', { seitenanzahl: 400, aktuelleSeite: 42 })]);
      await oeffneSchriftart();
      await waehle('Überschriften', 'Great Vibes');
      await schliesse();
      await menue('Start');
      for (const t of ['Gerade am Lesen', 'Diese Woche']) {
        const h = await abschnittstitel(t);
        inSchrift(h, 'Great Vibes', t);
        expect(eigenerStil(h, 'textTransform'), t).not.toBe('uppercase');
        expect(['', 'none']).toContain(eigenerStil(h, 'textTransform'));
        expect(['', 'normal', '0', '0px']).toContain(eigenerStil(h, 'letterSpacing'));
        expect(h.textContent).not.toBe(h.textContent!.toUpperCase());
      }
    });

    it.each(['Systemschrift', 'Fraunces'] as const)('[REQ-158/AK-11] Überschriften %s: Abschnittstitel auf Start weiter in Versalien und gesperrt', async (name) => {
      await starte({}, [buch('Fourth Wing', { seitenanzahl: 400, aktuelleSeite: 42 })]);
      await oeffneSchriftart();
      await waehle('Überschriften', 'Great Vibes');
      await waehle('Überschriften', name);
      await schliesse();
      await menue('Start');
      for (const t of ['Gerade am Lesen', 'Diese Woche']) {
        const h = await abschnittstitel(t);
        inSchrift(h, name, t);
        expect(eigenerStil(h, 'textTransform'), t).toBe('uppercase');
        expect(['', 'normal', '0', '0px']).not.toContain(eigenerStil(h, 'letterSpacing'));
      }
    });
  });
});
