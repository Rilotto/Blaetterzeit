/**
 * Akzeptanztests REQ-182 – Bingo: Felder mit Emoji, Sticker oder Bild gestalten.
 * Abgeleitet aus dem REQ-Text; Namen und Kennungen laut sprints/sprint-18/plan-0.18.6.md (Schnittstellen-Absprache).
 * Canvas und Bildladen fehlen in jsdom und sind nachgebildet: Ein „Bild“ ist JSON mit Breite, Höhe, Name und `jpeg`
 * (einmal als JPEG gespeichert, Durchsichtigkeit also verloren). Die echte Bildverarbeitung der App läuft darauf.
 * Lage, Schräge und Farbwirkung prüft der Scrum Master im Browser.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BingoFeld, BingoKarte } from '@/domain/bingo';
import type { Buch } from '@/domain/buch';
import type { Deko } from '@/domain/bingo';
import { BINGO_AUFGABEN } from '@/domain/bingoAufgaben';
import { farbdesigns } from '@/theme/farben';
import { APP_VERSION } from '@/plattform/version';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));

const W = { timeout: 4000 };
const norm = (t: string | null | undefined) => (t ?? '').replace(/[\s\u00a0\u00ad\u202f]+/g, ' ').trim();
const q = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const qa = (s: string, r: ParentNode = document) => Array.from(r.querySelectorAll<HTMLElement>(s));
async function warte(ms = 40) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}
async function tippe(el: Element | null | undefined) {
  expect(el, 'Element zum Antippen').toBeTruthy();
  await act(async () => {
    fireEvent.click(el!);
    await new Promise((r) => setTimeout(r, 20));
  });
}
async function da(s: string, r: ParentNode = document) {
  await vi.waitFor(() => expect(q(s, r), s).not.toBeNull(), W);
  return q(s, r)!;
}
const weg = (s: string) => vi.waitFor(() => expect(q(s), s).toBeNull(), W);
const speicher = async () => (await import('@/storage')).createBingoRepository();
const einstellungen = async () => (await import('@/storage')).createEinstellungRepository();
const geladen = async (jahr = 2027) => (await (await speicher()).laden(jahr)) ?? undefined;
/** Karte mit den ersten `voll` Feldern ausgefüllt („Aufgabe 0“ …); `geschafft`: Feld → Datum. */
function karte(o: { jahr?: number; groesse?: 3 | 4 | 5; voll?: number; gestartet?: boolean; geschafft?: Record<number, string> } = {}): BingoKarte {
  const { jahr = 2027, groesse = 5, voll = groesse * groesse, gestartet = true, geschafft = {} } = o;
  const felder: BingoFeld[] = Array.from({ length: groesse * groesse }, (_, i) => ({
    text: i < voll ? `Aufgabe ${i}` : '',
    ...(geschafft[i] ? { geschafft: { buchId: `alt-${jahr}-${i}`, titel: `Titel ${i}`, datum: geschafft[i] } } : {}),
  }));
  return { jahr, groesse, gestartet, felder };
}
async function starte(o: { karten?: BingoKarte[]; buecher?: Buch[] } = {}) {
  vi.resetModules();
  if (o.karten) {
    const s = await speicher();
    for (const k of o.karten) await s.speichern(k);
  }
  if (o.buecher) {
    const b = (await import('@/storage')).createBookRepository();
    for (const x of o.buecher) await b.save(x);
  }
  const App = (await import('@/App')).default as unknown as ComponentType;
  render(<App />);
  await screen.findByRole('navigation', { name: 'Hauptnavigation' }, W);
  await warte(80);
}
async function neustart() {
  await warte(80);
  cleanup();
  await starte();
}
const bereich = () => da('[data-start-abschnitt="bingo"]');
/** Startseite → Bereich „Bingo“ → Bingo-Seite. */
async function oeffneSeite() {
  const b = await bereich();
  await tippe(q('button, a, [role="button"]', b) ?? b);
  const s = await da('[data-bingo-seite]');
  await warte();
  return s;
}
const seite = () => q('[data-bingo-seite]')!;
const feld = (i: number, r: ParentNode = seite()) => q(`[data-bingo-feld="${i}"]`, r)!;
const blatt = () => q('[data-blatt-bingofeld]');
async function oeffneBlatt(i: number) {
  await tippe(feld(i));
  const b = await da('[data-blatt-bingofeld]');
  await warte();
  return b;
}
const textfeld = () => q<HTMLTextAreaElement>('textarea[data-bingo-text]', blatt()!)!;
async function uebernehmen() {
  const k = q<HTMLButtonElement>('[data-bingo-uebernehmen]', blatt()!)!;
  expect(k, '„Übernehmen“ aktiv').toBeEnabled();
  await tippe(k);
  await weg('[data-blatt-bingofeld]');
  await warte();
}
/** „✕“ */
async function blattZu() {
  await tippe(within(blatt()!).getByRole('button', { name: 'Schließen' }));
  await weg('[data-blatt-bingofeld]');
  await warte();
}
async function rueckfrage(antwort: 'ja' | 'nein') {
  await da('[data-bingo-rueckfrage]');
  await tippe(q(`[data-bingo-rueckfrage] [data-rueckfrage-${antwort}]`));
  await weg('[data-bingo-rueckfrage]');
  await warte();
}
/** „Bewegungen reduzieren“ im System: alles erscheint sofort, die Tests brauchen keine Animationszeit. */
const ruhig = (an: boolean) =>
  vi.stubGlobal('matchMedia', (media: string) => ({
    media,
    matches: an && /prefers-reduced-motion:\s*reduce/.test(media),
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  }));
const uhr = (j: number, m: number, t: number, h = 12, min = 0) => vi.setSystemTime(new Date(j, m - 1, t, h, min));

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('IDBKeyRange', IDBKeyRange);
  localStorage.clear();
  localStorage.setItem('blaetterzeit.einstellung.zuletztGeseheneVersion', APP_VERSION);
  vi.useFakeTimers({ toFake: ['Date'] });
  uhr(2027, 3, 25);
  ruhig(true);
});
afterEach(async () => {
  cleanup();
  // verspätetes popstate eines geschlossenen Blatts abwarten
  await new Promise((r) => setTimeout(r, 50));
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

interface Dateisystem {
  readFileSync(p: URL, enc: 'utf8'): string;
}
const proc = (globalThis as unknown as { process: { getBuiltinModule(n: string): unknown; cwd(): string } }).process;
const fs = proc.getBuiltinModule('node:fs') as Dateisystem;
const { pathToFileURL } = proc.getBuiltinModule('node:url') as { pathToFileURL(p: string): URL };

// ------------------------------------------------------------------ nachgebildete Bilder
interface Bild {
  b: number;
  h: number;
  name: string;
  jpeg?: boolean;
  /** Seitenverhältnis beim Zeichnen verändert. */
  verzerrt?: boolean;
}
const lies = (src: string): Bild => JSON.parse(atob(src.slice(src.indexOf(',') + 1))) as Bild;
const mime = (src: string) => /^data:([^;,]+)/.exec(src)?.[1];
/** Was die Galerie als Nächstes liefert; `null` = ohne Auswahl geschlossen. */
let galerie: { bild: Bild; typ: string } | null = null;
beforeEach(() => {
  galerie = null;
  vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue('Testbrowser');
  vi.stubGlobal(
    'Image',
    class {
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      naturalWidth = 0;
      naturalHeight = 0;
      width = 0;
      height = 0;
      quelle: Bild | undefined;
      set src(wert: string) {
        this.quelle = lies(wert);
        this.naturalWidth = this.width = this.quelle.b;
        this.naturalHeight = this.height = this.quelle.h;
        setTimeout(() => this.onload?.(), 0);
      }
      async decode() {}
    },
  );
  const inhalte = new WeakMap<HTMLCanvasElement, Bild>();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement) {
    return {
      drawImage: (q0: { quelle?: Bild }, ...m: number[]) => {
        const v = q0.quelle ?? inhalte.get(q0 as unknown as HTMLCanvasElement)!;
        const [sb, sh, zb, zh] = m.length === 8 ? [m[2], m[3], m[6], m[7]] : [v.b, v.h, m[2] ?? v.b, m[3] ?? v.h];
        inhalte.set(this, { ...v, verzerrt: v.verzerrt || Math.abs(sb / sh / (zb / zh) - 1) > 0.01 });
      },
      fillRect() {},
      clearRect() {},
    };
  } as unknown as typeof HTMLCanvasElement.prototype.getContext);
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(function (this: HTMLCanvasElement, typ = 'image/png') {
    const v = inhalte.get(this)!;
    return `data:${typ};base64,${btoa(JSON.stringify({ ...v, b: this.width, h: this.height, jpeg: v.jpeg || typ === 'image/jpeg' }))}`;
  });
  vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(function (this: HTMLInputElement) {
    if (this.type !== 'file') return;
    const g = galerie;
    if (!g) return void this.dispatchEvent(new Event('cancel'));
    Object.defineProperty(this, 'files', { value: [new File([JSON.stringify(g.bild)], 'bild', { type: g.typ })], configurable: true });
    this.dispatchEvent(new Event('change', { bubbles: true }));
  });
});

// ------------------------------------------------------------------ Bedienung
type Art = 'ohne' | 'emoji' | 'sticker' | 'bild';
const reiter = (a: Art) => q(`[data-bingo-deko="${a}"]`, blatt()!)!;
const gewaehlt = () => qa('[data-bingo-deko][aria-selected="true"]', blatt()!).map((r) => r.getAttribute('data-bingo-deko'));
const emojiFeld = () => {
  const e = q('[data-bingo-emoji]', blatt()!)!;
  return (e.matches('input, textarea') ? e : q('input, textarea', e)) as HTMLInputElement;
};
async function emojiEingeben(wert: string) {
  await tippe(reiter('emoji'));
  await act(async () => {
    fireEvent.change(emojiFeld(), { target: { value: wert } });
  });
}
async function ausGalerie(art: 'sticker' | 'bild', bild: Bild | null, typ = 'image/png') {
  await tippe(reiter(art));
  galerie = bild && { bild, typ };
  await tippe(q('[data-bingo-galerie]', blatt()!));
  await warte(120);
}
/** Alle Bildquellen (img, CSS-Hintergrund) im Element. */
const bilder = (el: Element) =>
  [el as HTMLElement, ...qa('*', el)].flatMap((e) => [e.getAttribute('src'), /url\(["']?(data:[^"')]+)/.exec(e.style.backgroundImage)?.[1]]).filter((s): s is string => !!s && s.startsWith('data:'));
/** Linien einer Zeichnung, unabhängig von der Schreibweise der Zahlen. */
const zahl = (t: string) => t.replace(/-?\d*\.?\d+/g, (z) => ` ${Math.round(Number(z) * 100) / 100} `).replace(/[\s,]+/g, ' ').trim();
const linien = (el: Element) => qa('svg path[d]', el).map((p) => zahl(p.getAttribute('d')!));
function vorlagen(): Record<string, [string, string]> {
  const js = fs.readFileSync(new URL('docs/requirements/referenzen/bingo-vorschau/sticker.js', pathToFileURL(`${proc.cwd()}/`)), 'utf8');
  return new Function(`${js}\nreturn STICKER;`)() as Record<string, [string, string]>;
}
const vorlageLinien = (id: string) => {
  const d = document.createElement('div');
  d.innerHTML = `<svg>${vorlagen()[id][1]}</svg>`;
  return linien(d);
};
const entwurf = (deko?: Deko, groesse: 3 | 4 | 5 = 3): BingoKarte => {
  const k = karte({ groesse, voll: 1, gestartet: false });
  if (deko) k.felder[0].deko = deko;
  return k;
};
const deko = async (i = 0) => (await geladen())?.felder[i].deko;
const bildId = async (i = 0) => (await vi.waitFor(async () => {
  const d = await deko(i);
  expect(d && 'bildId' in d).toBe(true);
  return d as { art: string; bildId: string };
}, W)).bildId;
const bildLaden = async (id: string) => (await (await speicher()).bildLaden(id).catch(() => undefined)) ?? undefined;
/** Alle Schlüssel des dauerhaften Speichers: Jede verwaiste Bilddatei fiele hier auf. */
async function bestand() {
  const alle: string[] = [];
  for (const { name } of await indexedDB.databases()) {
    const db = await new Promise<IDBDatabase>((ok, f) => {
      const a = indexedDB.open(name!);
      a.onsuccess = () => ok(a.result);
      a.onerror = () => f(a.error);
    });
    for (const s of Array.from(db.objectStoreNames)) {
      const k = await new Promise<IDBValidKey[]>((ok, f) => {
        const a = db.transaction(s).objectStore(s).getAllKeys();
        a.onsuccess = () => ok(a.result);
        a.onerror = () => f(a.error);
      });
      alle.push(...k.map((x) => `${name}/${s}/${JSON.stringify(x)}`));
    }
    db.close();
  }
  return alle.sort();
}
const FOTO: Bild = { b: 600, h: 400, name: 'foto' };
const FOTO2: Bild = { b: 500, h: 500, name: 'foto2' };

describe('REQ-182 Auswahl der Gestaltung', () => {
  it('[REQ-182/AK-1] leeres Feld: „Ohne“ gewählt; „Vorschlag würfeln“ wählt „Emoji“ mit dem Emoji des Vorschlags', async () => {
    await starte();
    await oeffneSeite();
    await oeffneBlatt(0);
    expect(qa('[data-bingo-deko]', blatt()!).map((r) => [r.getAttribute('data-bingo-deko'), r.getAttribute('role'), norm(r.textContent)])).toEqual([
      ['ohne', 'tab', 'Ohne'],
      ['emoji', 'tab', 'Emoji'],
      ['sticker', 'tab', 'Sticker'],
      ['bild', 'tab', 'Bild'],
    ]);
    expect(gewaehlt()).toEqual(['ohne']);
    await tippe(q('[data-bingo-wuerfeln]', blatt()!));
    expect(gewaehlt()).toEqual(['emoji']);
    expect(BINGO_AUFGABEN.filter((a) => a.text === textfeld().value).map((a) => a.emoji)).toContain(emojiFeld().value);
  });

  it('[REQ-182/AK-2] Emoji 🐉 durch Sticker „Drache“ ersetzt: nur der Sticker; mit „Ohne“ nur der Text', async () => {
    await starte({ karten: [entwurf({ art: 'emoji', wert: '🐉' })] });
    await oeffneSeite();
    expect(norm(feld(0).textContent)).toMatch(/^🐉 ?Aufgabe 0$/);
    await oeffneBlatt(0);
    expect(gewaehlt()).toEqual(['emoji']);
    expect(emojiFeld().value).toBe('🐉');
    await tippe(reiter('sticker'));
    await tippe(q('[data-bingo-sticker="drache"]', blatt()!));
    await uebernehmen();
    expect(norm(feld(0).textContent)).toBe('Aufgabe 0');
    expect(linien(feld(0))).toEqual(vorlageLinien('drache'));
    const text = document.createTreeWalker(feld(0), NodeFilter.SHOW_TEXT).nextNode()!;
    expect(q('svg', feld(0))!.compareDocumentPosition(text) & Node.DOCUMENT_POSITION_FOLLOWING, 'Sticker vor dem Text').toBeTruthy();
    await vi.waitFor(async () => expect(await deko()).toEqual({ art: 'sticker', wert: 'drache' }), W);

    await oeffneBlatt(0);
    expect(gewaehlt()).toEqual(['sticker']);
    await tippe(reiter('ohne'));
    await uebernehmen();
    expect(norm(feld(0).textContent)).toBe('Aufgabe 0');
    expect(q('svg, img', feld(0))).toBeNull();
    await vi.waitFor(async () => expect(await deko()).toBeUndefined(), W);
  });

  it.each(['emoji', 'sticker', 'bild'] as const)('[REQ-182/AK-2] „%s“ ohne Auswahl übernommen gilt als „Ohne“', async (art) => {
    await starte({ karten: [entwurf()] });
    await oeffneSeite();
    await oeffneBlatt(0);
    await tippe(reiter(art));
    expect(gewaehlt()).toEqual([art]);
    await uebernehmen();
    expect(norm(feld(0).textContent)).toBe('Aufgabe 0');
    expect(await deko()).toBeUndefined();
    await oeffneBlatt(0);
    expect(gewaehlt()).toEqual(['ohne']);
  });
});

describe('REQ-182 Emoji', () => {
  it('[REQ-182/AK-3] „a⚔️1❤️🏴‍☠️🐉“: genau ⚔️❤️🏴‍☠️ bleiben und stehen über dem Text des Feldes', async () => {
    await starte({ karten: [entwurf()] });
    await oeffneSeite();
    await oeffneBlatt(0);
    await emojiEingeben('a⚔️1❤️🏴‍☠️🐉');
    expect(emojiFeld().value).toBe('⚔️❤️🏴‍☠️');
    await uebernehmen();
    expect(norm(feld(0).textContent).replace(/\s/g, '')).toBe('⚔️❤️🏴‍☠️Aufgabe0');
    await vi.waitFor(async () => expect(await deko()).toEqual({ art: 'emoji', wert: '⚔️❤️🏴‍☠️' }), W);
  });

  it.each([
    ['nur Text', 'abc 12 # * ö!', ''],
    ['Flaggen zählen je einmal', '🇩🇪🇬🇧🇮🇹🇪🇸', '🇩🇪🇬🇧🇮🇹'],
    ['Familie und Hautton zählen je einmal', '👨‍👩‍👧👍🏽x🧙‍♀️🐉', '👨‍👩‍👧👍🏽🧙‍♀️'],
    ['Tastenkappe aus der Aufgabenliste', '1️⃣2', '1️⃣'],
  ])('[REQ-182/AK-3] %s', async (_n, eingabe, soll) => {
    await starte({ karten: [entwurf()] });
    await oeffneSeite();
    await oeffneBlatt(0);
    await emojiEingeben(eingabe);
    expect(emojiFeld().value).toBe(soll);
  });
});

describe('REQ-182 Gezeichnete Sticker', () => {
  it('[REQ-182/AK-4] alle 24 Sticker aus sticker.js in derselben Zeichnung und Reihenfolge, dazu „Aus Galerie“', async () => {
    const soll = vorlagen();
    expect(Object.keys(soll)).toHaveLength(24);
    await starte({ karten: [entwurf()] });
    await oeffneSeite();
    await oeffneBlatt(0);
    await tippe(reiter('sticker'));
    const da24 = qa('[data-bingo-sticker]', blatt()!);
    expect(da24.map((s) => s.getAttribute('data-bingo-sticker'))).toEqual(Object.keys(soll));
    for (const s of da24) {
      const id = s.getAttribute('data-bingo-sticker')!;
      expect(`${norm(s.textContent)}|${s.getAttribute('aria-label') ?? ''}`, 'Name').toContain(soll[id][0]);
      expect(linien(s), id).toEqual(vorlageLinien(id));
    }
    expect(norm(q('[data-bingo-galerie]', blatt()!)?.textContent)).toContain('Aus Galerie');
  });

  it('[REQ-182/AK-5] Sticker „Mond“ hat keine festen Farben; mit „Nachtwald“ gelten dessen Farbwerte', async () => {
    const wurzel = () => q('[data-app-wurzel]')!;
    const primaer = () => getComputedStyle(wurzel()).getPropertyValue('--bz-farbe-primaer').trim().toLowerCase();
    await starte({ karten: [entwurf({ art: 'sticker', wert: 'mond' })] });
    await oeffneSeite();
    const svg = () => q('svg', feld(0))!.outerHTML;
    const vorher = svg();
    expect(vorher).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
    expect(primaer()).toBe(farbdesigns.klassisch.werte.primaer.toLowerCase());
    await (await einstellungen()).speichern('farbdesign', 'nachtlektuere');
    await neustart();
    await oeffneSeite();
    expect(wurzel()).toHaveAttribute('data-farbdesign', 'nachtlektuere');
    expect(primaer()).toBe(farbdesigns.nachtlektuere.werte.primaer.toLowerCase());
    expect(svg()).toBe(vorher);
  });
});

describe('REQ-182 Bilder aus der Galerie', () => {
  it.each(['image/png', 'image/webp'])('[REQ-182/AK-6] %s mit durchsichtigem Hintergrund bleibt durchsichtig und erscheint auf dem Feld', async (typ) => {
    await starte({ karten: [entwurf()] });
    await oeffneSeite();
    await oeffneBlatt(0);
    await ausGalerie('sticker', { b: 1200, h: 900, name: 'sticker' }, typ);
    await uebernehmen();
    const id = await bildId();
    expect((await deko())?.art).toBe('galerieSticker');
    const b = (await bildLaden(id))!;
    expect(mime(b)).toMatch(/^image\/(png|webp)$/);
    // Auch kein Umweg über JPEG (die Standard-Bildquelle der App liefert JPEG): Der Hintergrund wäre schwarz.
    expect(lies(b)).toMatchObject({ name: 'sticker' });
    expect(lies(b).jpeg ?? false).toBe(false);
    expect(lies(b).verzerrt ?? false).toBe(false);
    expect(Math.max(lies(b).b, lies(b).h)).toBeLessThanOrEqual(800);
    await vi.waitFor(() => expect(bilder(feld(0))).toEqual([b]), W);
    expect(norm(feld(0).textContent)).toBe('Aufgabe 0');
  });

  it('[REQ-182/AK-7] Foto im Querformat: füllt das Feld unverzerrt und quadratisch, der Text bleibt', async () => {
    await starte({ karten: [entwurf()] });
    await oeffneSeite();
    await oeffneBlatt(0);
    await ausGalerie('bild', FOTO, 'image/jpeg');
    await uebernehmen();
    const b = (await bildLaden(await bildId()))!;
    expect((await deko())?.art).toBe('bild');
    expect(lies(b).verzerrt ?? false).toBe(false);
    await vi.waitFor(() => expect(bilder(feld(0))).toEqual([b]), W);
    const el = [feld(0), ...qa('*', feld(0))].find((e) => e.getAttribute('src') === b || e.style.backgroundImage.includes(b))!;
    if (lies(b).b !== lies(b).h) expect(el.style.objectFit || el.style.backgroundSize, 'nicht quadratisch gespeichert: Zuschnitt in der Anzeige').toBe('cover');
    expect(norm(feld(0).textContent)).toBe('Aufgabe 0');
  });

  it('[REQ-182/AK-8] Foto 4000 × 3000: höchstens 800 px gespeichert, nach Neustart unverändert', async () => {
    await starte({ karten: [entwurf()] });
    await oeffneSeite();
    await oeffneBlatt(0);
    await ausGalerie('bild', { b: 4000, h: 3000, name: 'gross' }, 'image/jpeg');
    await uebernehmen();
    const id = await bildId();
    const b = (await bildLaden(id))!;
    expect(Math.max(lies(b).b, lies(b).h)).toBeLessThanOrEqual(800);
    expect(Math.min(lies(b).b, lies(b).h)).toBeGreaterThanOrEqual(600);
    await vi.waitFor(() => expect(bilder(feld(0))).toEqual([b]), W);
    await neustart();
    await oeffneSeite();
    await vi.waitFor(() => expect(bilder(feld(0))).toEqual([b]), W);
    expect(await bildId()).toBe(id);
    expect(norm(feld(0).textContent)).toBe('Aufgabe 0');
  });
});

describe('REQ-182 Keine verwaisten Dateien', () => {
  /** App mit einem Entwurf, dessen Feld 0 das Bild FOTO trägt. `leer`: Bestand ohne dieses Bild. */
  async function mitBild(art: 'bild' | 'sticker' = 'bild', groesse: 3 | 4 | 5 = 3) {
    await starte({ karten: [entwurf(undefined, groesse)] });
    await oeffneSeite();
    const leer = await bestand();
    await oeffneBlatt(0);
    await ausGalerie(art, FOTO);
    await uebernehmen();
    const id = await bildId();
    expect(await bildLaden(id)).toBeDefined();
    expect((await bestand()).length, 'Bild liegt im dauerhaften Speicher').toBeGreaterThan(leer.length);
    return { id, leer };
  }
  const erwarteLeer = (id: string, leer: string[]) =>
    vi.waitFor(async () => {
      expect(await bildLaden(id)).toBeUndefined();
      expect(await bestand()).toEqual(leer);
    }, W);

  it('[REQ-182/AK-9] Bild ersetzt: nur das neue ist gespeichert', async () => {
    const { id } = await mitBild();
    const mitEinem = (await bestand()).length;
    await oeffneBlatt(0);
    await ausGalerie('bild', FOTO2);
    await uebernehmen();
    await vi.waitFor(async () => expect(await bildId()).not.toBe(id), W);
    expect(lies((await bildLaden(await bildId()))!).name).toBe('foto2');
    await vi.waitFor(async () => expect(await bildLaden(id)).toBeUndefined(), W);
    expect(await bestand()).toHaveLength(mitEinem);
  });

  it.each<[string, () => Promise<void>]>([
    ['Gestaltung „Ohne“', async () => { await oeffneBlatt(0); await tippe(reiter('ohne')); await uebernehmen(); }],
    ['Gestaltung „Emoji“', async () => { await oeffneBlatt(0); await emojiEingeben('🐉'); await uebernehmen(); }],
    ['Feld geleert', async () => { await oeffneBlatt(0); await tippe(q('[data-bingo-leeren]', blatt()!)); await weg('[data-blatt-bingofeld]'); }],
  ])('[REQ-182/AK-9] %s: Bild gelöscht', async (_n, aendern) => {
    const { id, leer } = await mitBild();
    await aendern();
    await erwarteLeer(id, leer);
  });

  it('[REQ-182/AK-9] Galerie-Sticker durch gezeichneten ersetzt: Datei gelöscht', async () => {
    const { id, leer } = await mitBild('sticker');
    await oeffneBlatt(0);
    await tippe(reiter('sticker'));
    await tippe(q('[data-bingo-sticker="mond"]', blatt()!));
    await uebernehmen();
    await vi.waitFor(async () => expect(await deko()).toEqual({ art: 'sticker', wert: 'mond' }), W);
    await erwarteLeer(id, leer);
  });

  it('[REQ-182/AK-9] Feld geht durch die kleinere Größe verloren: Bild gelöscht; ein behaltenes Feld behält seins', async () => {
    const k = karte({ groesse: 4, voll: 10, gestartet: false });
    await starte({ karten: [k] });
    await oeffneSeite();
    for (const i of [0, 9]) {
      await oeffneBlatt(i);
      await ausGalerie('bild', FOTO);
      await uebernehmen();
    }
    const [bleibt, geht] = [await bildId(0), await bildId(9)];
    await tippe(q('[data-bingo-groesse="3"]', seite()));
    await rueckfrage('ja');
    await vi.waitFor(async () => expect(await bildLaden(geht)).toBeUndefined(), W);
    expect(await bildId(0)).toBe(bleibt);
    expect(await bildLaden(bleibt)).toBeDefined();
  });

  it('[REQ-182/AK-9] Karte gelöscht: Bild gelöscht', async () => {
    const { id } = await mitBild();
    await tippe(q('[data-bingo-loeschen]', seite()));
    await rueckfrage('ja');
    await vi.waitFor(async () => {
      expect(await geladen()).toBeUndefined();
      expect(await bildLaden(id)).toBeUndefined();
    }, W);
    expect((await bestand()).filter((s) => s.includes(id))).toEqual([]);
  });

  it('[REQ-182/AK-9] Bild gewählt (auch zweimal) und mit „✕“ geschlossen: Feld und altes Bild unverändert, keine neue Datei', async () => {
    const { id } = await mitBild();
    const vorher = await bestand();
    const altesBild = await bildLaden(id);
    const html = feld(0).innerHTML;
    await oeffneBlatt(0);
    await ausGalerie('bild', FOTO2);
    await ausGalerie('sticker', FOTO2);
    await blattZu();
    await warte(80);
    expect(await bestand()).toEqual(vorher);
    expect(await bildId()).toBe(id);
    expect(await bildLaden(id)).toBe(altesBild);
    expect(feld(0).innerHTML).toBe(html);
  });

  it('[REQ-182/AK-9] zwei Bilder nacheinander gewählt, dann übernommen: nur das letzte ist gespeichert', async () => {
    const { leer } = await mitBild();
    const mitEinem = (await bestand()).length;
    expect(mitEinem).toBeGreaterThan(leer.length);
    await oeffneBlatt(0);
    await ausGalerie('bild', FOTO);
    await ausGalerie('bild', FOTO2);
    await uebernehmen();
    await vi.waitFor(async () => expect(await bestand()).toHaveLength(mitEinem), W);
    expect(lies((await bildLaden(await bildId()))!).name).toBe('foto2');
  });

  it.each(['sticker', 'bild'] as const)('[REQ-182/AK-10] Galerie („%s“) ohne Auswahl geschlossen, dann „✕“: Feld unverändert, keine Fehlermeldung', async (art) => {
    await starte({ karten: [entwurf({ art: 'emoji', wert: '🐉' })] });
    await oeffneSeite();
    const vorher = await bestand();
    const html = feld(0).innerHTML;
    const fehler = vi.spyOn(console, 'error');
    await oeffneBlatt(0);
    await ausGalerie(art, null);
    expect(blatt()!.textContent).not.toMatch(/fehl|konnte nicht/i);
    expect(q('[role="alert"]')).toBeNull();
    await blattZu();
    expect(feld(0).innerHTML).toBe(html);
    expect(await deko()).toEqual({ art: 'emoji', wert: '🐉' });
    expect(await bestand()).toEqual(vorher);
    expect(fehler).not.toHaveBeenCalled();
  });
});
