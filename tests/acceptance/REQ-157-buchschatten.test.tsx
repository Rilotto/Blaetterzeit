/**
 * Akzeptanztests REQ-157 – Profil: Zeile „Buchschatten“, Fenster „Buchschatten“ mit Reglern „Schatten“ und „Ecken“,
 * Live-Vorschau, Standard = heutiges Aussehen, Geltung überall außer 3D-Ansicht, Schattenfarbe nach Farbdesign.
 * Abgeleitet aus dem REQ-Text (Sprint 17). Konkrete Schattenwerte von B/C und die Stärke im Dunkeln sind
 * Standardwerte auf Zuruf und werden nicht geprüft; geprüft wird Verhalten (aus, heute, B, C, Übergänge, Ecken, Speichern).
 * Schnittstellen:
 *  - Profil: Karte [data-profil-karte] mit Zeilen [data-profil-zeile=…], [data-zeile-bezeichnung], [data-zeile-pfeil],
 *    [data-zeile-wert] (REQ-125); neue Zeile [data-profil-zeile="buchschatten"].
 *  - Fenster role=dialog „Buchschatten“ mit [data-ziehgriff], Überschrift „Buchschatten“, Schaltfläche „Schließen“ (X),
 *    Vorschau [data-buchschatten-vorschau] mit drei Büchern [data-vorschau-buch="hardcover|paperback|taschenbuch"],
 *    Regler role=slider (input type=range) „Schatten“ (min = „Aus“, Mitte = „Papier“, max = „Schwebend“) und
 *    „Ecken“ (Wert in px bezogen auf 112 px Coverbreite, min 0, max 12), Schaltfläche „Auf Standard zurücksetzen“.
 *  - Jedes Element, das Schatten und Ecken eines Buches trägt, hat [data-buch-form="<Breite in px>"] (Entwickler, Sprint 17;
 *    alternativ [data-buchschatten]) mit inline box-shadow und border-radius. Werte dürfen CSS-Variablen der Vorfahren
 *    nutzen (werden hier aufgelöst).
 *  - Ausstellungsregal: [data-regal-buch][data-lage] (REQ-131); 3D-Ansicht [data-ansicht3d] (REQ-074).
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import type { Liste } from '@/domain/listen';
import type { Lage, Regal } from '@/domain/regal';
import type { EinstellungSchluessel } from '@/storage';
import { farbdesigns } from '@/theme';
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
  vi.useRealTimers();
  vi.unstubAllGlobals();
  localStorage.clear();
  await new Promise((r) => setTimeout(r, 50));
});

type Komp = ComponentType<Record<string, unknown>>;
const W = { timeout: 4000 };
const norm = (t: string | null | undefined) => (t ?? '').replace(/[\s  ]+/g, ' ').trim();
const q = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const qa = (s: string, r: ParentNode = document) => [...r.querySelectorAll<HTMLElement>(s)];
const nav = () => screen.getByRole('navigation', { name: 'Hauptnavigation' });
const main = () => screen.getByRole('main');
const wurzel = () => q('[data-app-wurzel]')!;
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
  return w.replace(/\s+/g, ' ').trim();
}
const roh = (el: HTMLElement, eig: 'boxShadow' | 'borderRadius' | 'width') => el.style[eig] || getComputedStyle(el)[eig] || '';
/** Aufgelöster Schatten; „kein Schatten“ wird zu ''. */
function schatten(el: HTMLElement): string {
  const w = aufloesen(roh(el, 'boxShadow'), el);
  return w === 'none' ? '' : w;
}
function pxAusdruck(w: string): number {
  const r = w.trim().replace(/^calc/, '').replace(/px/g, '');
  if (r === '' || r === '0') return 0;
  expect(r, `auswertbar: ${w}`).toMatch(/^[\d.\s+\-*/()]+$/);
  return Number(new Function(`return (${r});`)());
}
const ecken = (el: HTMLElement) => pxAusdruck(aufloesen(roh(el, 'borderRadius'), el));
const breite = (el: HTMLElement) => {
  const attr = el.getAttribute('data-buch-form');
  if (attr && Number.isFinite(Number(attr)) && attr !== '') return Number(attr);
  const w = aufloesen(el.style.width || '', el);
  return /px\s*$|^calc/.test(w) ? pxAusdruck(w) : NaN;
};
/** Ecken passen zu `px112` (bezogen auf 112 px), proportional zur Breite; ohne messbare Breite nur 0-/Gleichheitsprüfung. */
function eckenPassen(el: HTMLElement, px112: number) {
  const b = breite(el);
  const soll = Number.isFinite(b) ? (px112 * b) / 112 : px112;
  if (Number.isFinite(b) || px112 === 0) expect(ecken(el), `Ecken bei Breite ${b}`).toBeCloseTo(soll, 1);
}
/** Anzahl Schattenschichten und Farbe(n) des Schattens. */
const HEUTE = /^0(px)? 2px 6px .*25(\.0+)?%/;
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC';

// ---------------------------------------------------------------- App
let nr = 0;
const buch = (titel: string, f: Partial<Buch> = {}): Buch => ({ id: `b157-${++nr}-${crypto.randomUUID()}`, titel, status: 'am_lesen', ...f });
type Welt = { App: Komp };
async function starte(o: { alt?: Partial<Record<EinstellungSchluessel, string>>; buecher?: Buch[]; regal?: [Buch, Lage, number][]; bilder?: Record<string, string>; jahresziel?: number } = {}): Promise<Welt> {
  vi.resetModules();
  const st = (await import('@/storage')) as typeof import('@/storage');
  const einst = st.createEinstellungRepository();
  for (const [k, v] of Object.entries(o.alt ?? {})) await einst.speichern(k as EinstellungSchluessel, v!);
  const repo = st.createBookRepository();
  for (const b of o.buecher ?? []) await repo.save(b);
  const bildspeicher = st.createImageStore();
  for (const [id, url] of Object.entries(o.bilder ?? {})) await bildspeicher.put(id, 'cover', url);
  if (o.jahresziel !== undefined) await st.createProfilRepository().jahreszielSpeichern(new Date().getFullYear(), o.jahresziel);
  if (o.regal?.length) {
    const listen = st.createListenRepository();
    const regale = st.createRegalRepository();
    const liste: Liste = { id: crypto.randomUUID(), art: 'bibliothek', name: 'Zuhause' };
    await listen.listeSpeichern(liste);
    const bretter = [{ id: crypto.randomUUID(), name: '', gesperrt: false }, { id: crypto.randomUUID(), name: '', gesperrt: false }];
    const regal: Regal = {
      listeId: liste.id,
      einstellungen: { brettabstandCm: 30, wand: 'helles-holz', brett: 'schlicht' },
      bretter,
      objekte: o.regal.map(([b, lage, x]) => ({ id: crypto.randomUUID(), art: 'buch' as const, buchId: b.id, brettId: bretter[0].id, xCm: x, lage, liegtAuf: null, fixiert: false })),
    };
    for (const [b] of o.regal) {
      if (!(await repo.get(b.id))) await repo.save(b);
      await listen.zuordnen({ listeId: liste.id, buchId: b.id });
    }
    await regale.regalSpeichern(regal);
    await einst.speichern('bibliothekZuletzt', liste.id);
  }
  const App = (await import('@/App')).default as unknown as Komp;
  render(<App bildspeicher={bildspeicher} />);
  await screen.findByRole('navigation', { name: 'Hauptnavigation' }, W);
  await warte(80);
  return { App };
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
  await warte(80);
}
const zeile = () => q('[data-profil-zeile="buchschatten"]');
const fenster = () => screen.queryByRole('dialog', { name: 'Buchschatten' });
async function oeffne() {
  if (!zeile()) await menue('Profil');
  await vi.waitFor(() => expect(zeile()).not.toBeNull(), W);
  await tippe(zeile());
  await screen.findByRole('dialog', { name: 'Buchschatten' }, W);
  await warte();
  return fenster()!;
}
async function schliesse() {
  await tippe(within(fenster()!).getByRole('button', { name: 'Schließen' }));
  await vi.waitFor(() => expect(fenster()).toBeNull(), W);
}
const regler = (name: 'Schatten' | 'Ecken') => within(fenster()!).getByRole('slider', { name }) as HTMLInputElement;
const minVon = (r: HTMLInputElement) => Number(r.min || 0);
const maxVon = (r: HTMLInputElement) => Number(r.max || 100);
/** Stellung relativ: 0 = links, 0.5 = Mitte, 1 = rechts. */
async function stelle(name: 'Schatten' | 'Ecken', anteil: number) {
  const r = regler(name);
  const wert = minVon(r) + (maxVon(r) - minVon(r)) * anteil;
  await act(async () => {
    fireEvent.change(r, { target: { value: String(wert) } });
    fireEvent.input(r, { target: { value: String(wert) } });
  });
  await warte();
}
async function eckenPx(px: number) {
  const r = regler('Ecken');
  await act(async () => {
    fireEvent.change(r, { target: { value: String(px) } });
  });
  await warte();
}
/** Träger von Buchschatten und Ecken: [data-buch-form="<Breite in px>"] (bzw. [data-buchschatten]). */
const TRAEGER = '[data-buch-form], [data-buchschatten]';
const vorschauBuecher = () => qa(TRAEGER, q('[data-buchschatten-vorschau]', fenster()!)!);
const vSchatten = () => schatten(vorschauBuecher()[0]);
const anteil = (r: HTMLInputElement) => (Number(r.value) - minVon(r)) / (maxVon(r) - minVon(r));
const traeger = (r: ParentNode = main()) => qa(TRAEGER, r);

describe('REQ-157 Buchschatten', () => {
  describe('AK-1 Zeile „Buchschatten“', () => {
    it('[REQ-157/AK-1] Karte „App“: Design, Hintergrundbild, Regalbretter, Charakterkarten, Buchschatten, Deine Startseite, Logo, Autorennamen, Versionsinfo; „Buchschatten“ mit Pfeil, ohne Wert, gestaltet wie „Regalbretter“', async () => {
      await starte();
      await menue('Profil');
      await vi.waitFor(() => expect(zeile()).not.toBeNull(), W);
      const karte = q('[data-profil-karte]')!;
      const namen = (Array.from(karte.children) as HTMLElement[]).map((z) => norm(q('[data-zeile-bezeichnung]', z)?.textContent ?? z.textContent).split(' ')[0]);
      expect(namen).toEqual(['Design', 'Hintergrundbild', 'Regalbretter', 'Charakterkarten', 'Buchschatten', 'Deine', 'Logo', 'Autorennamen', 'Versionsinfo']);
      const z = zeile()!;
      expect(z.previousElementSibling).toBe(q('[data-profil-zeile="charakterkarten"]')); // 0.18.8 (REQ-195)
      expect(z.nextElementSibling).toBe(q('[data-profil-zeile="deine-startseite"]')); // 0.18.5 (REQ-178)
      expect(norm(q('[data-zeile-bezeichnung]', z)?.textContent)).toBe('Buchschatten');
      expect(q('[data-zeile-pfeil]', z)).not.toBeNull();
      expect(norm(z.textContent).replace(/\s/g, '')).toBe('Buchschatten›');
      const rb = q('[data-profil-zeile="regalbretter"]')!;
      expect(z.style.cssText).toBe(rb.style.cssText);
      expect(q<HTMLElement>('[data-zeile-bezeichnung]', z)!.style.cssText).toBe(q<HTMLElement>('[data-zeile-bezeichnung]', rb)!.style.cssText);
    });
  });

  describe('AK-2 Fenster „Buchschatten“', () => {
    it('[REQ-157/AK-2] Antippen öffnet Blatt mit Ziehgriff, Titel „Buchschatten“, X; Vorschau mit Hardcover, Paperback, Taschenbuch; Regler „Schatten“, „Ecken“; „Auf Standard zurücksetzen“', async () => {
      await starte();
      const f = await oeffne();
      expect(q('[data-ziehgriff]', f)).not.toBeNull();
      expect(within(f).getByRole('heading', { name: 'Buchschatten' })).toBeInTheDocument();
      expect(within(f).getByRole('button', { name: 'Schließen' })).toBeInTheDocument();
      const v = q('[data-buchschatten-vorschau]', f)!;
      expect(v).not.toBeNull();
      expect(qa('[data-vorschau-buch]', v).map((b) => b.getAttribute('data-vorschau-buch'))).toEqual(['hardcover', 'paperback', 'taschenbuch']);
      for (const b of qa('[data-vorschau-buch]', v)) expect(b.matches(TRAEGER) || q(TRAEGER, b) !== null).toBe(true);
      expect(norm(v.textContent)).toContain('Hardcover');
      expect(norm(v.textContent)).toContain('Paperback');
      expect(norm(v.textContent)).toContain('Taschenbuch');
      const s = regler('Schatten');
      const e = regler('Ecken');
      expect(s.type).toBe('range');
      expect(e.type).toBe('range');
      expect(folgt(v, s)).toBe(true);
      expect(folgt(s, e)).toBe(true);
      expect(within(f).getByRole('button', { name: 'Auf Standard zurücksetzen' })).toBeInTheDocument();
      // Beschriftungen (Auslegung)
      for (const t of ['Aus', 'Papier', 'Schwebend', 'eckig', 'rund']) expect(within(f).getAllByText(t).length, t).toBeGreaterThan(0);
      // kein „Sichern“
      expect(within(f).queryByRole('button', { name: /sichern|speichern/i })).toBeNull();
    });

    it('[REQ-157/AK-2] Vorschau-Bücher in den Standardproportionen ihres Formats: nicht alle gleich groß', async () => {
      await starte();
      const f = await oeffne();
      const b = qa('[data-buchschatten-vorschau] [data-vorschau-buch]', f).map((e) => `${e.style.width}x${e.style.height}` + qa(TRAEGER, e).map((x) => `${x.style.width}x${x.style.height}`).join());
      expect(new Set(b).size).toBe(3);
    });
  });

  describe('AK-3 Standard', () => {
    it('[REQ-157/AK-3] nichts gespeichert: „Schatten“ zwischen „Aus“ und „Papier“, „Ecken“ auf 6 px; Vorschau mit heutigem Schatten und 6 px bei 112 px (proportional)', async () => {
      await starte();
      await oeffne();
      const s = regler('Schatten');
      expect(anteil(s)).toBeGreaterThan(0);
      expect(anteil(s)).toBeLessThan(0.5);
      expect(Number(regler('Ecken').value)).toBe(6);
      expect(minVon(regler('Ecken'))).toBe(0);
      expect(maxVon(regler('Ecken'))).toBe(12);
      for (const b of vorschauBuecher()) {
        expect(schatten(b)).toMatch(HEUTE);
        expect(schatten(b).split(/,(?![^(]*\))/)).toHaveLength(1);
        eckenPassen(b, 6);
      }
    });

    it('[REQ-157/AK-3] nichts gespeichert: Buchdetails-Cover (112 px) mit heutigem Schatten und 6 px Ecken; Bücher-Liste mit heutigem Schatten', async () => {
      await starte({ buecher: [buch('Fourth Wing', { seitenanzahl: 400, aktuelleSeite: 42 })] });
      await menue('Bücher');
      await vi.waitFor(() => expect(traeger().length).toBeGreaterThan(0), W);
      for (const t of traeger()) expect(schatten(t)).toMatch(HEUTE);
      await tippe(within(main()).getAllByText('Fourth Wing')[0]);
      await vi.waitFor(() => expect(q('[data-bereich="cover"]')).not.toBeNull(), W);
      const cover = traeger(document).filter((t) => t.closest('[data-bereich="cover"]') || t.matches('[data-bereich="cover"]') || q('[data-bereich="cover"]', t));
      expect(cover.length).toBeGreaterThan(0);
      expect(schatten(cover[0])).toMatch(HEUTE);
      expect(ecken(cover[0])).toBeCloseTo((6 * (Number.isFinite(breite(cover[0])) ? breite(cover[0]) : 112)) / 112, 1);
    });
  });

  describe('AK-4 Regler „Schatten“', () => {
    it('[REQ-157/AK-4] links: kein Schatten; Mitte: B; rechts: C; Standardpunkt: heutiger Schatten – alle verschieden', async () => {
      await starte();
      await oeffne();
      const std = vSchatten();
      await stelle('Schatten', 0);
      for (const b of vorschauBuecher()) expect(schatten(b)).toBe('');
      await stelle('Schatten', 0.5);
      const B = vSchatten();
      await stelle('Schatten', 1);
      const C = vSchatten();
      expect(B).not.toBe('');
      expect(C).not.toBe('');
      expect(new Set([std, B, C]).size).toBe(3);
      expect(std).toMatch(HEUTE);
      // B und C haben die im REQ beschriebene Form (zwei Schichten), unabhängig von den konkreten Werten
      expect(B.split(/,(?![^(]*\))/)).toHaveLength(2);
      expect(C.split(/,(?![^(]*\))/)).toHaveLength(2);
    });

    it('[REQ-157/AK-4] stufenlos: Zwischenstellungen Aus→heute, heute→B, B→C liefern eigene Zwischenwerte; Regler ohne grobe Stufen', async () => {
      await starte();
      await oeffne();
      const s = regler('Schatten');
      const std = anteil(s);
      expect(s.step === '' || s.step === 'any' || Number(s.step) <= (maxVon(s) - minVon(s)) / 50).toBe(true);
      const werte: Record<string, string> = {};
      for (const [k, a] of [['aus', 0], ['aus-heute', std / 2], ['heute', std], ['heute-B', (std + 0.5) / 2], ['B', 0.5], ['B-C', 0.75], ['C', 1]] as const) {
        await stelle('Schatten', a);
        werte[k] = vSchatten();
      }
      expect(werte.heute).toMatch(HEUTE);
      expect(werte['aus-heute']).not.toBe('');
      for (const [a, m, b] of [['aus', 'aus-heute', 'heute'], ['heute', 'heute-B', 'B'], ['B', 'B-C', 'C']]) {
        expect(werte[m], m).not.toBe(werte[a]);
        expect(werte[m], m).not.toBe(werte[b]);
      }
    });

    it('[REQ-157/AK-4] Regler „Schatten“ ändert die Ecken nicht', async () => {
      await starte();
      await oeffne();
      const vorher = vorschauBuecher().map(ecken);
      for (const a of [0, 0.3, 0.5, 1]) {
        await stelle('Schatten', a);
        expect(vorschauBuecher().map(ecken)).toEqual(vorher);
      }
      expect(Number(regler('Ecken').value)).toBe(6);
    });
  });

  describe('AK-5 Regler „Ecken“', () => {
    it.each([0, 3, 6, 9.5, 12])('[REQ-157/AK-5] Ecken %s px (bei 112 px, proportional); „Schatten“ bleibt unverändert', async (px) => {
      await starte();
      await oeffne();
      await stelle('Schatten', 0.75);
      const sVorher = regler('Schatten').value;
      const schattenVorher = vSchatten();
      await eckenPx(px);
      expect(Number(regler('Ecken').value)).toBeCloseTo(px, 5);
      for (const b of vorschauBuecher()) eckenPassen(b, px);
      expect(regler('Schatten').value).toBe(sVorher);
      expect(vSchatten()).toBe(schattenVorher);
    });

    it('[REQ-157/AK-5] links eckig (0), rechts rund (12), monoton dazwischen', async () => {
      await starte();
      await oeffne();
      const r: number[] = [];
      for (const a of [0, 0.25, 0.5, 0.75, 1]) {
        await stelle('Ecken', a);
        r.push(ecken(vorschauBuecher()[0]));
      }
      expect(r[0]).toBeCloseTo(0, 3);
      for (let i = 1; i < r.length; i++) expect(r[i]).toBeGreaterThan(r[i - 1]);
      eckenPassen(vorschauBuecher()[0], 12);
    });
  });

  describe('AK-6 Sofort wirksam und dauerhaft gespeichert', () => {
    it('[REQ-157/AK-6] Verstellen wirkt sofort in Vorschau und App-Büchern ohne „Sichern“; nach X und Neustart gleiche Reglerstellung und Wirkung', async () => {
      await starte({ buecher: [buch('Fourth Wing', { seitenanzahl: 400, aktuelleSeite: 42 })] });
      await oeffne();
      const std = vSchatten();
      await stelle('Schatten', 0.8);
      await eckenPx(2);
      const neu = vSchatten();
      expect(neu).not.toBe(std);
      // App-weit schon während das Fenster offen ist (Variablen/Stile der App folgen sofort)
      const sStellung = regler('Schatten').value;
      await schliesse();
      await menue('Bücher');
      await vi.waitFor(() => expect(traeger().length).toBeGreaterThan(0), W);
      for (const t of traeger()) {
        expect(schatten(t)).toBe(neu);
        eckenPassen(t, 2);
      }
      await neustart();
      await menue('Bücher');
      await vi.waitFor(() => expect(traeger().length).toBeGreaterThan(0), W);
      await vi.waitFor(() => expect(schatten(traeger()[0])).toBe(neu), W);
      await oeffne();
      expect(regler('Schatten').value).toBe(sStellung);
      expect(Number(regler('Ecken').value)).toBe(2);
      expect(vSchatten()).toBe(neu);
    });

    it('[REQ-157/AK-6] Schließen durch Herunterziehen behält die Einstellung', async () => {
      await starte();
      await oeffne();
      await stelle('Schatten', 0);
      const g = q('[data-ziehgriff]', fenster()!)!;
      await act(async () => {
        fireEvent.pointerDown(g, { clientY: 100, pointerId: 1 });
        fireEvent.pointerMove(g, { clientY: 250, pointerId: 1 });
        fireEvent.pointerMove(g, { clientY: 400, pointerId: 1 });
        fireEvent.pointerUp(g, { clientY: 400, pointerId: 1 });
        await new Promise((r) => setTimeout(r, 30));
      });
      await vi.waitFor(() => expect(fenster()).toBeNull(), W);
      await oeffne();
      expect(anteil(regler('Schatten'))).toBeCloseTo(0, 5);
      for (const b of vorschauBuecher()) expect(schatten(b)).toBe('');
    });
  });

  describe('AK-7 Auf Standard zurücksetzen', () => {
    it('[REQ-157/AK-7] „Schatten“ links, „Ecken“ 12 px → zurücksetzen: Standardpunkt und 6 px, sofort heutiges Aussehen, auch nach Neustart', async () => {
      await starte();
      await oeffne();
      const stdStellung = regler('Schatten').value;
      await stelle('Schatten', 0);
      await eckenPx(12);
      expect(vSchatten()).toBe('');
      await tippe(within(fenster()!).getByRole('button', { name: 'Auf Standard zurücksetzen' }));
      expect(regler('Schatten').value).toBe(stdStellung);
      expect(Number(regler('Ecken').value)).toBe(6);
      for (const b of vorschauBuecher()) {
        expect(schatten(b)).toMatch(HEUTE);
        eckenPassen(b, 6);
      }
      await schliesse();
      await neustart();
      await oeffne();
      expect(regler('Schatten').value).toBe(stdStellung);
      expect(Number(regler('Ecken').value)).toBe(6);
      expect(vSchatten()).toMatch(HEUTE);
    });
  });

  describe('AK-8 Geltung überall außer 3D-Ansicht', () => {
    async function aufC0() {
      await oeffne();
      await stelle('Schatten', 1);
      await eckenPx(0);
      const C = vSchatten();
      await schliesse();
      return C;
    }
    const pruefe = (ts: HTMLElement[], C: string, wo: string) => {
      expect(ts.length, `Bücher mit Buchschatten: ${wo}`).toBeGreaterThan(0);
      for (const t of ts) {
        expect(schatten(t), wo).toBe(C);
        expect(ecken(t), wo).toBeCloseTo(0, 3);
      }
    };

    it('[REQ-157/AK-8] Schatten C, Ecken 0: Seite „Bücher“, Startseite („Gerade am Lesen“) und Buchdetails zeigen C und eckige Ecken', async () => {
      await starte({ buecher: [buch('Fourth Wing', { seitenanzahl: 400, aktuelleSeite: 42 }), buch('Onyx Storm', { status: 'ungelesen' })] });
      const C = await aufC0();
      await menue('Bücher');
      await vi.waitFor(() => expect(traeger().length).toBeGreaterThanOrEqual(2), W);
      pruefe(traeger(), C, 'Bücher');
      // jeder Cover-Platzhalter liegt in einem Träger des Buchschattens
      for (const p of qa('[data-cover-platzhalter]', main())) expect(p.closest(TRAEGER) ?? q(TRAEGER, p), 'Platzhalter').not.toBeNull();
      await menue('Start');
      await vi.waitFor(() => expect(traeger().length).toBeGreaterThan(0), W);
      pruefe(traeger(), C, 'Startseite');
      await tippe(within(main()).getAllByText('Fourth Wing')[0]);
      await vi.waitFor(() => expect(q('[data-bereich="cover"]')).not.toBeNull(), W);
      pruefe(traeger(document).filter((t) => t.closest('[data-bereich="cover"]') || q('[data-bereich="cover"]', t) || t.matches('[data-bereich="cover"]')), C, 'Buchdetails');
    });

    it('[REQ-157/AK-8] Ausstellungsregal: Rücken, Cover, Schnitt und liegende Bücher zeigen C und eckige Ecken', async () => {
      const r = buch('Rücken', { status: 'ungelesen', breiteMm: 150, hoeheMm: 220, dickeMm: 30 });
      const c = buch('Cover', { status: 'ungelesen', breiteMm: 150, hoeheMm: 220, dickeMm: 30 });
      const s = buch('Schnitt', { status: 'ungelesen', breiteMm: 150, hoeheMm: 220, dickeMm: 30 });
      const l = buch('Liegend', { status: 'ungelesen', breiteMm: 150, hoeheMm: 220, dickeMm: 30 });
      await starte({ regal: [[r, 'ruecken', 0], [c, 'cover', 5], [s, 'schnitt', 25], [l, 'liegend', 30]] });
      const C = await aufC0();
      await menue('Bibliothek');
      await vi.waitFor(() => expect(qa('[data-regal-buch]').length).toBe(4), W);
      for (const lage of ['ruecken', 'cover', 'schnitt', 'liegend']) {
        const el = q(`[data-regal-buch][data-lage="${lage}"]`)!;
        const ts = el.matches(TRAEGER) ? [el] : qa(TRAEGER, el);
        pruefe(ts, C, `Regal ${lage}`);
      }
    });

    it('[REQ-157/AK-8] Jahresziel-Regal der Startseite (REQ-124): Bücher mit Schatten C und eckigen Ecken', async () => {
      const jahr = new Date().getFullYear();
      const a = buch('Gelesen A', { status: 'gelesen', beendetAm: `${jahr}-01-15` });
      const b = buch('Gelesen B', { status: 'gelesen', beendetAm: `${jahr}-02-15` });
      await starte({ buecher: [a, b], bilder: { [a.id]: PNG }, jahresziel: 20 });
      const C = await aufC0();
      await menue('Start');
      const regal = await vi.waitFor(() => {
        const e = q('[data-start-jahresziel] [data-regal]');
        expect(e).not.toBeNull();
        expect(qa('[data-regal-buch]', e!).length).toBe(2);
        return e!;
      }, W);
      pruefe(traeger(regal), C, 'Jahresziel-Regal');
      expect(traeger(regal).length).toBeGreaterThanOrEqual(2);
    });

    it('[REQ-157/AK-8] Stil „Feuilleton“ (Auslegung): Bücher mit Bild zeigen C und eckige Ecken, Cover-Platzhalter bleiben ohne Schatten (F5)', async () => {
      const mitBild = buch('Mit Bild', { status: 'ungelesen', cover: PNG });
      const ohneBild = buch('Ohne Bild', { status: 'ungelesen' });
      await starte({ alt: { stil: 'feuilleton' }, buecher: [mitBild, ohneBild] });
      const C = await aufC0();
      const cs = (e: Element) => getComputedStyle(e);
      /** Cover-Bilder (img mit Buchtitel als alt bzw. im Blatt mit Bild-URL) und ihr Schattenträger: das Bild selbst oder der nächste Vorfahr mit eigenem Schatten. */
      const bildTraeger = (r: ParentNode) =>
        qa('img', r)
          .filter((i) => i.getAttribute('src') === PNG)
          .map((i) => {
            for (let n: HTMLElement | null = i, k = 0; n && k < 3; n = n.parentElement, k++) if (n.matches(TRAEGER) || n.style.boxShadow) return n;
            return i;
          });
      // Seite „Bücher“
      await menue('Bücher');
      await vi.waitFor(() => expect(bildTraeger(main()).length).toBeGreaterThan(0), W);
      for (const t of bildTraeger(main())) {
        expect(cs(t).boxShadow, 'Feuilleton-Regel darf den Buchschatten nicht entfernen').not.toBe('none');
        expect(schatten(t)).toBe(C);
      }
      for (const p of qa('[data-cover-platzhalter]', main())) expect(cs(p).boxShadow, 'Platzhalter F5').toBe('none');
      // Blatt „Bücher auswählen“ (Listen): Cover-Bilder ebenso
      const Blatt = (await import('@/listen/BlattBuecherWaehlen')).default as unknown as Komp;
      const liste: Liste = { id: crypto.randomUUID(), art: 'sammlung', name: 'Testliste' };
      const st = (await import('@/storage')) as typeof import('@/storage');
      const { container } = render(
        <Blatt liste={liste} zug={[]} buecher={[mitBild, ohneBild]} frontcover={{ [mitBild.id]: PNG }} repository={st.createListenRepository()} onGesichert={() => {}} onSchliessen={() => {}} />,
      );
      await warte(60);
      const bt = bildTraeger(container);
      expect(bt.length, 'Cover-Bild im Blatt „Bücher auswählen“').toBeGreaterThan(0);
      for (const t of bt) {
        expect(document.documentElement.getAttribute('data-stil')).toBe('feuilleton');
        expect(cs(t).boxShadow, 'Blatt „Bücher auswählen“: Feuilleton-Regel F5 entfernt den Buchschatten des Bildes').not.toBe('none');
        expect(schatten(t)).toBe(C);
      }
    }, 20000);

    it('[REQ-157/AK-8] 3D-Ansicht bleibt unverändert (kein Buchschatten-Träger, gleiche Darstellung wie mit Standard)', async () => {
      const b = buch('Fourth Wing', { seitenanzahl: 400, aktuelleSeite: 42 });
      const dreiD = async () => {
        await menue('Bücher');
        await vi.waitFor(() => expect(within(main()).getAllByText('Fourth Wing').length).toBeGreaterThan(0), W);
        await tippe(within(main()).getAllByText('Fourth Wing')[0]);
        const cv = await vi.waitFor(() => {
          const e = q('[data-bereich="cover"]');
          expect(e).not.toBeNull();
          return e!;
        }, W);
        await act(async () => {
          fireEvent.click(cv);
          fireEvent.click(cv);
          await new Promise((res) => setTimeout(res, 30));
        });
        const a = await vi.waitFor(() => {
          const e = q('[data-ansicht3d]');
          expect(e).not.toBeNull();
          return e!;
        }, W);
        expect(qa(TRAEGER, a)).toHaveLength(0);
        return qa('[data-modell3d], [data-modell3d] *', a).map((e) => e.getAttribute('style')).join('|');
      };
      await starte({ buecher: [b] });
      const standard = await dreiD();
      cleanup();
      await starte({ buecher: [b] });
      await aufC0();
      expect(await dreiD()).toBe(standard);
    });
  });

  describe('AK-9 Schattenfarbe nach Farbdesign', () => {
    const designId = (name: string) => Object.entries(farbdesigns).find(([, d]) => d.name === name)![0];

    it.each(['Pergament', 'Salbeigarten', 'Teerose'])('[REQ-157/AK-9] helles Design „%s“: Schatten in der Farbe der Rubrik „Dunkelbraun“', async (name) => {
      await starte({ alt: { farbdesign: designId(name) } });
      await vi.waitFor(() => expect(wurzel().style.getPropertyValue('--bz-farbe-hintergrund').toLowerCase()).toBe(farbdesigns[designId(name) as keyof typeof farbdesigns].werte.hintergrund.toLowerCase()), W);
      await oeffne();
      const db = farbdesigns[designId(name) as keyof typeof farbdesigns].werte.dunkelbraun.toLowerCase();
      for (const a of [0.3, 0.5, 1]) {
        await stelle('Schatten', a);
        const s = vSchatten().toLowerCase();
        expect(s, `${name} @${a}`).toContain(db);
        expect(s).not.toMatch(/black|#000\b|#000000|rgba?\(0, ?0, ?0/);
      }
    });

    it.each(['Nachtwald', 'Polarnacht', 'Gothic Romance'])('[REQ-157/AK-9] dunkles Design „%s“: Schatten schwarz (Auslegung)', async (name) => {
      await starte({ alt: { farbdesign: designId(name) } });
      await vi.waitFor(() => expect(wurzel().style.getPropertyValue('--bz-farbe-hintergrund').toLowerCase()).toBe(farbdesigns[designId(name) as keyof typeof farbdesigns].werte.hintergrund.toLowerCase()), W);
      await oeffne();
      const d = farbdesigns[designId(name) as keyof typeof farbdesigns].werte;
      for (const a of [0.3, 0.5, 1]) {
        await stelle('Schatten', a);
        const s = vSchatten().toLowerCase();
        expect(s, `${name} @${a}`).toMatch(/black|#000\b|#000000|rgba?\(0, ?0, ?0/);
        expect(s).not.toContain(d.hintergrund.toLowerCase());
        expect(s).not.toContain(d.dunkelbraun.toLowerCase());
      }
    });

    it('[REQ-157/AK-9] Wechsel hell → dunkel bei offenem Regal: Bücher der App wechseln die Schattenfarbe sofort', async () => {
      await starte({ buecher: [buch('Fourth Wing')] });
      await menue('Bücher');
      await vi.waitFor(() => expect(traeger().length).toBeGreaterThan(0), W);
      const hell = schatten(traeger()[0]).toLowerCase();
      expect(hell).toContain(Object.values(farbdesigns).find((d) => d.name === 'Pergament')!.werte.dunkelbraun.toLowerCase());
      await menue('Profil');
      await tippe(q('[data-profil-zeile="design"]'));
      const f = await screen.findByRole('dialog', { name: 'Design' }, W);
      await tippe(within(f).getByRole('tab', { name: 'Dunkel' }));
      await tippe(q('button[data-farbdesign]', f));
      await tippe(q('[data-design-schliessen]', f));
      await menue('Bücher');
      await vi.waitFor(() => expect(schatten(traeger()[0]).toLowerCase()).toMatch(/black|#000\b|#000000|rgba?\(0, ?0, ?0/), W);
    });
  });
});

function folgt(a: Element, b: Element) {
  return (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}
