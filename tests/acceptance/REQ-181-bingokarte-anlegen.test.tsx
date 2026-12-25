/**
 * Akzeptanztests REQ-181 – Bingo: Karte anlegen, ausfüllen, würfeln, anordnen und starten.
 * Abgeleitet aus dem REQ-Text; Namen und Kennungen laut sprints/sprint-18/plan-0.18.6.md (Schnittstellen-Absprache).
 * Ganze App auf dem Standardspeicher (fake-indexeddb); „Neustart“ = Module neu laden, derselbe Speicher.
 * jsdom kennt kein Layout: Das Ziehen mit dem Finger (AK-8) läuft hier mit nachgebildeten Maßen, am Gerät zusätzlich ansehen.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { groesseAendern, mischen, neueKarte, restWuerfeln, startbar, tauschen, vorschlag, type BingoFeld, type BingoKarte } from '@/domain/bingo';
import type { Buch } from '@/domain/buch';
import { BINGO_AUFGABEN } from '@/domain/bingoAufgaben';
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
async function androidZurueck() {
  await act(async () => {
    window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
    await new Promise((r) => setTimeout(r, 40));
  });
}
/** Gesteuerter Zufall: gleiche Saat, gleiche Folge. */
function folge(saat: number) {
  let s = saat;
  return () => (s = (s * 16807 + 11) % 2147483647) / 2147483647;
}
const speicher = async () => (await import('@/storage')).createBingoRepository();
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
/** Alle genannten Felder am selben Tag geschafft. */
const am = (datum: string, felder: number[]) => Object.fromEntries(felder.map((i) => [i, datum]));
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
const ueberschriften = () => qa('h1, h2, [role="heading"]', seite()).map((h) => norm(h.textContent));
const feld = (i: number, r: ParentNode = seite()) => q(`[data-bingo-feld="${i}"]`, r)!;
const zustaende = (r: ParentNode = seite()) => qa('[data-bingo-feld]', r).map((f) => f.getAttribute('data-zustand'));
const texte = () => qa('[data-bingo-feld]', seite()).map((f) => (f.getAttribute('data-zustand') === 'leer' ? '' : norm(f.textContent)));
const blatt = () => q('[data-blatt-bingofeld]');
async function oeffneBlatt(i: number) {
  await tippe(feld(i));
  const b = await da('[data-blatt-bingofeld]');
  await warte();
  return b;
}
const textfeld = () => q<HTMLTextAreaElement>('textarea[data-bingo-text]', blatt()!)!;
async function tippeText(text: string) {
  await act(async () => {
    fireEvent.change(textfeld(), { target: { value: text } });
  });
}
async function uebernehmen() {
  const k = q<HTMLButtonElement>('[data-bingo-uebernehmen]', blatt()!)!;
  expect(k, '„Übernehmen“ aktiv').toBeEnabled();
  await tippe(k);
  await weg('[data-blatt-bingofeld]');
  await warte();
}
async function fuelle(i: number, text: string) {
  await oeffneBlatt(i);
  await tippeText(text);
  await uebernehmen();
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

/** Aufgaben aus sprints/sprint-18/bingo-aufgaben.txt: „# Gruppe“, darunter „Emoji Text; Emoji Text; …“. */
function aufgabenDatei() {
  const text = fs.readFileSync(new URL('sprints/sprint-18/bingo-aufgaben.txt', pathToFileURL(`${proc.cwd()}/`)), 'utf8');
  const liste: { gruppe: string; emoji: string; text: string }[] = [];
  let gruppe = '';
  for (const zeile of text.split('\n').map((z) => z.trim()).filter(Boolean)) {
    if (zeile.startsWith('#')) {
      gruppe = zeile.slice(1).trim();
      continue;
    }
    for (const a of zeile.split(';').map((x) => x.trim()).filter(Boolean)) {
      const i = a.indexOf(' ');
      liste.push({ gruppe, emoji: a.slice(0, i), text: a.slice(i + 1) });
    }
  }
  return liste;
}
const vergleich = (t: string) => t.trim().toLowerCase();
/** Großschreibung ohne „ß“ → „SS“ (das wäre ein anderer Text). */
const grossschreiben = (t: string) => t.replace(/[^ß]/gu, (z) => z.toUpperCase());
const doppelte = (t: string[]) => t.map(vergleich).filter((x, i, a) => a.indexOf(x) !== i);
const emojiFeld = () => {
  const e = q('[data-bingo-emoji]', blatt()!)!;
  return (e.matches('input, textarea') ? e : q('input, textarea', e)) as HTMLInputElement;
};
const groesse = (n: number) => q(`[data-bingo-groesse="${n}"]`, seite());
const knopf = (name: 'rest-wuerfeln' | 'mischen' | 'starten' | 'loeschen') => q<HTMLButtonElement>(`[data-bingo-${name}]`, seite());
const entwurf = (voll: number, g: 3 | 4 | 5 = 5) => karte({ voll, groesse: g, gestartet: false });
const inhalt = (k: BingoKarte | undefined) => k?.felder.map((f) => f.text);

describe('REQ-181 Karte anlegen und ausfüllen', () => {
  it('[REQ-181/AK-1] „Neues Bingo“ mit gewähltem 5 × 5 und 25 leeren Feldern mit „+“, ohne Freifeld', async () => {
    await starte();
    await oeffneSeite();
    expect(ueberschriften()).toContain('Neues Bingo');
    expect([3, 4, 5].map((n) => groesse(n)?.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'true']);
    expect(zustaende()).toEqual(Array(25).fill('leer'));
    for (const f of qa('[data-bingo-feld]', seite())) expect(norm(f.textContent)).toBe('+');
    expect(seite().textContent).not.toMatch(/frei/i);
  });

  it.each([
    [3, 9],
    [4, 16],
  ] as const)('[REQ-181/AK-1] Größe %i: %i leere Felder', async (n, zahl) => {
    await starte();
    await oeffneSeite();
    await tippe(groesse(n));
    await vi.waitFor(() => expect(zustaende()).toEqual(Array(zahl).fill('leer')), W);
    expect(groesse(n)).toHaveAttribute('aria-pressed', 'true');
    expect(groesse(5)).toHaveAttribute('aria-pressed', 'false');
  });

  it('[REQ-181/AK-1] neueKarte: Voreinstellung 5 × 5, nicht gestartet, alle Felder leer', () => {
    expect([neueKarte(2027), neueKarte(2027, 3), neueKarte(2027, 4)].map((k) => [k.jahr, k.groesse, k.gestartet, k.felder.length])).toEqual([
      [2027, 5, false, 25],
      [2027, 3, false, 9],
      [2027, 4, false, 16],
    ]);
    expect(neueKarte(2027).felder.every((f) => f.text === '' && !f.deko && !f.geschafft)).toBe(true);
  });

  it('[REQ-181/AK-2] Feld ausfüllen, ändern und leeren; jede Änderung ist sofort gespeichert', async () => {
    await starte();
    await oeffneSeite();
    const b = await oeffneBlatt(0);
    expect(within(b).getByText('Feld ausfüllen')).toBeInTheDocument();
    expect(q('[data-bingo-leeren]', b), '„Leeren“ nur bei ausgefülltem Feld').toBeNull();
    await tippeText('Cover mit Blumen');
    await uebernehmen();
    expect(norm(feld(0).textContent)).toBe('Cover mit Blumen');
    expect(feld(0)).toHaveAttribute('data-zustand', 'offen');
    await vi.waitFor(async () => expect((await geladen())?.felder[0].text).toBe('Cover mit Blumen'), W);

    await oeffneBlatt(0);
    expect(textfeld().value).toBe('Cover mit Blumen');
    await tippeText('Cover mit Sternen');
    await uebernehmen();
    expect(norm(feld(0).textContent)).toBe('Cover mit Sternen');

    await oeffneBlatt(0);
    await tippe(q('[data-bingo-leeren]', blatt()!));
    await weg('[data-blatt-bingofeld]');
    expect(norm(feld(0).textContent)).toBe('+');
    expect(zustaende()).toEqual(Array(25).fill('leer'));
    await vi.waitFor(async () => expect((await geladen())?.felder[0].text ?? '').toBe(''), W);
  });

  it('[REQ-181/AK-3] 41 Zeichen: 40 bleiben stehen', async () => {
    await starte();
    await oeffneSeite();
    await oeffneBlatt(0);
    const t40 = 'abcdefghij'.repeat(4);
    await tippeText(t40);
    expect(textfeld().value).toBe(t40);
    await tippeText(`${t40}X`);
    // Entweder kürzt die App, oder der Browser lässt über maxlength keine weitere Eingabe zu (jsdom prüft das nicht).
    if (textfeld().maxLength !== 40) expect(textfeld().value).toBe(t40);
    else await tippeText(t40);
    await uebernehmen();
    await vi.waitFor(async () => expect((await geladen())?.felder[0].text).toBe(t40), W);
  });

  it('[REQ-181/AK-3] ohne Text oder nur mit Leerzeichen ist „Übernehmen“ inaktiv', async () => {
    await starte();
    await oeffneSeite();
    await oeffneBlatt(0);
    const k = () => q('[data-bingo-uebernehmen]', blatt()!);
    expect(k()).toBeDisabled();
    await tippeText('x');
    expect(k()).toBeEnabled();
    await tippeText('    ');
    expect(k()).toBeDisabled();
  });

  it.each<[string, () => Promise<unknown>]>([
    ['„✕“', blattZu],
    ['die Abdunklung', () => tippe(blatt()!.previousElementSibling)], // wie bei den übrigen Blättern
    ['Android-Zurück', androidZurueck],
  ])('[REQ-181/AK-3] Schließen über %s verwirft die Eingabe', async (_n, schliesse) => {
    await starte({ karten: [entwurf(1)] });
    await oeffneSeite();
    for (const i of [0, 1]) {
      await oeffneBlatt(i);
      await tippeText('Verworfen');
      await schliesse();
      await weg('[data-blatt-bingofeld]');
      await warte();
    }
    expect(seite(), 'weiterhin auf der Bingo-Seite').not.toBeNull();
    expect(texte().slice(0, 2)).toEqual(['Aufgabe 0', '']);
    expect(inhalt(await geladen())?.slice(0, 2)).toEqual(['Aufgabe 0', '']);
  });
});

describe('REQ-181 Würfeln', () => {
  it('[REQ-181/AK-4] „Vorschlag würfeln“ setzt Text und zugehöriges Emoji, jedes Mal eine andere Aufgabe; das Feld folgt erst mit „Übernehmen“', async () => {
    await starte();
    await oeffneSeite();
    await oeffneBlatt(0);
    const stand = () => ({ text: textfeld().value, emoji: emojiFeld().value });
    let vorher = '';
    for (let wurf = 0; wurf < 6; wurf++) {
      // Gleiche Zufallszahlen am Anfang jedes Wurfs: Ein Würfel ohne „jedes Mal einen anderen“ wiederholt sich.
      const z = folge(5);
      vi.spyOn(Math, 'random').mockImplementation(z);
      await tippe(q('[data-bingo-wuerfeln]', blatt()!));
      const s = stand();
      expect(aufgabenDatei().filter((a) => a.text === s.text).map((a) => a.emoji), s.text).toContain(s.emoji);
      expect(s.text).not.toBe(vorher);
      vorher = s.text;
      expect(feld(0)).toHaveAttribute('data-zustand', 'leer');
    }
    expect((await geladen())?.felder[0].text ?? '').toBe('');
    const letzter = stand();
    await uebernehmen();
    expect(norm(feld(0).textContent)).toContain(letzter.text);
    expect(norm(feld(0).textContent)).toContain(letzter.emoji);
  });

  it('[REQ-181/AK-4] vorschlag: nie eine Aufgabe, die schon auf der Karte steht, auch nicht als eigener Text', () => {
    // Bis auf drei Aufgaben stehen alle schon in anderer Schreibweise auf der (hier übergroßen) Karte.
    const frei = BINGO_AUFGABEN.slice(-3).map((a) => a.text);
    const voll: BingoKarte = { ...neueKarte(2027), felder: BINGO_AUFGABEN.slice(0, -3).map((a) => ({ text: `  ${grossschreiben(a.text)} ` })) };
    const eindeutig = frei.filter((f) => !voll.felder.some((v) => vergleich(v.text) === vergleich(f)));
    const z = folge(3);
    for (let i = 0; i < 60; i++) expect(eindeutig).toContain(vorschlag(voll, z)?.text);
  });

  it('[REQ-181/AK-5] „Rest würfeln“ füllt alle leeren Felder, eigene Texte bleiben, nichts doppelt, „Drachen“ nicht gewürfelt', async () => {
    const k = entwurf(0);
    k.felder[3] = { text: ' drachen ' };
    k.felder[12] = { text: 'Mein Lieblingsbuch' };
    vi.spyOn(Math, 'random').mockImplementation(folge(9));
    await starte({ karten: [k] });
    await oeffneSeite();
    await tippe(knopf('rest-wuerfeln'));
    await vi.waitFor(() => expect(zustaende()).toEqual(Array(25).fill('offen')), W);
    await vi.waitFor(async () => expect((await geladen())?.felder.every((f) => f.text.trim())).toBe(true), W);
    const g = (await geladen())!;
    expect([vergleich(g.felder[3].text), g.felder[12].text]).toEqual(['drachen', 'Mein Lieblingsbuch']);
    expect(g.felder[3].deko).toBeUndefined();
    expect(doppelte(inhalt(g)!)).toEqual([]);
    const datei = aufgabenDatei();
    g.felder.forEach((f, i) => {
      if (i === 3 || i === 12) return;
      const emojis = datei.filter((a) => a.text === f.text).map((a) => a.emoji);
      expect(f.deko?.art, f.text).toBe('emoji');
      expect(emojis, f.text).toContain((f.deko as { wert: string }).wert);
    });
  });

  it('[REQ-181/AK-5] restWuerfeln über 200 Zufallsfolgen: nie doppelt, eigene Felder unverändert, auch selbst getippte Doppelte', () => {
    for (let saat = 1; saat <= 200; saat++) {
      const k = entwurf(0);
      k.felder[0] = { text: ' drachen ' };
      k.felder[7] = { text: 'HÖRBUCH' };
      k.felder[8] = { text: 'Eigenes', deko: { art: 'sticker', wert: 'mond' } };
      k.felder[9] = { text: 'Eigenes' };
      const vorher = structuredClone(k);
      const g = restWuerfeln(k, folge(saat));
      expect(k, 'Eingabe unverändert').toEqual(vorher);
      for (const i of [0, 7, 8, 9]) expect(g.felder[i]).toEqual(vorher.felder[i]);
      expect(g.felder.every((f) => f.text.trim() !== '')).toBe(true);
      expect(doppelte(inhalt(g)!)).toEqual(['eigenes']);
    }
  });

  it('[REQ-181/AK-6] Gruppen, Emojis und Texte stimmen vollständig mit bingo-aufgaben.txt überein', () => {
    const datei = aufgabenDatei();
    expect(datei.length).toBeGreaterThan(200);
    expect(BINGO_AUFGABEN.map(({ gruppe, emoji, text }) => ({ gruppe, emoji, text }))).toEqual(datei);
    expect(datei.filter((a) => a.text.length > 40), 'jede Aufgabe passt in das Textfeld').toEqual([]);
  });
});

describe('REQ-181 Anordnen und Größe', () => {
  it('[REQ-181/AK-7] „Mischen“: dieselben 10 Felder samt Gestaltung und 15 leere, neu angeordnet und gespeichert', async () => {
    const k = entwurf(10);
    k.felder[0].deko = { art: 'emoji', wert: '🐉' };
    k.felder[1].deko = { art: 'sticker', wert: 'mond' };
    await starte({ karten: [k] });
    await oeffneSeite();
    const vorher = texte();
    vi.spyOn(Math, 'random').mockImplementation(folge(21));
    await tippe(knopf('mischen'));
    await vi.waitFor(() => expect(texte()).not.toEqual(vorher), W);
    expect(texte().slice().sort()).toEqual(vorher.slice().sort());
    await vi.waitFor(async () => expect(inhalt(await geladen())).not.toEqual(inhalt(k)), W);
    const g = (await geladen())!;
    const schluessel = (x: BingoKarte) => x.felder.map((f) => JSON.stringify([f.text, f.deko ?? null])).sort();
    expect(schluessel(g)).toEqual(schluessel(k));
  });

  it('[REQ-181/AK-7] mischen: jedes Feld, auch ein leeres, landet überall; die Eingabe bleibt unverändert', () => {
    const k = entwurf(6, 3);
    const vorher = structuredClone(k);
    const z = folge(77);
    const aufPlatz = Array.from({ length: 9 }, () => new Set<string>());
    for (let i = 0; i < 400; i++) mischen(k, z).felder.forEach((f, p) => aufPlatz[p].add(f.text));
    expect(aufPlatz.map((s) => s.size)).toEqual(Array(9).fill(7)); // 6 Aufgaben und „leer“
    expect(k).toEqual(vorher);
  });

  it('[REQ-181/AK-8] tauschen: Feld 1 und Feld 7 tauschen samt Gestaltung, alle anderen bleiben', () => {
    const k = entwurf(25);
    k.felder[0] = { text: 'Drachen', deko: { art: 'emoji', wert: '🐉' } };
    k.felder[6] = { text: 'Hörbuch' };
    const g = tauschen(k, 0, 6);
    expect([g.felder[0], g.felder[6]]).toEqual([k.felder[6], k.felder[0]]);
    const andere = (x: BingoKarte) => x.felder.filter((_, i) => i !== 0 && i !== 6);
    expect(andere(g)).toEqual(andere(k));
    expect(k.felder[0].text, 'Eingabe unverändert').toBe('Drachen');
  });

  it('[REQ-181/AK-8] Umschalt + Pfeiltasten tauschen mit dem Nachbarfeld, am Rand nichts; ohne Umschalt nichts; Antippen öffnet das Blatt', async () => {
    await starte({ karten: [entwurf(9, 3)] });
    await oeffneSeite();
    const taste = async (i: number, key: string, shiftKey = true) => {
      await act(async () => {
        feld(i).focus();
        fireEvent.keyDown(feld(i), { key, shiftKey });
      });
      await warte();
    };
    const soll = (...n: number[]) => n.map((i) => `Aufgabe ${i}`);
    await taste(0, 'ArrowUp');
    await taste(0, 'ArrowLeft');
    await taste(0, 'ArrowRight', false);
    expect(texte()).toEqual(soll(0, 1, 2, 3, 4, 5, 6, 7, 8));
    await taste(0, 'ArrowRight');
    expect(texte()).toEqual(soll(1, 0, 2, 3, 4, 5, 6, 7, 8));
    await taste(1, 'ArrowDown');
    expect(texte()).toEqual(soll(1, 4, 2, 3, 0, 5, 6, 7, 8));
    await vi.waitFor(async () => expect(inhalt(await geladen())).toEqual(soll(1, 4, 2, 3, 0, 5, 6, 7, 8)), W);
    await oeffneBlatt(4);
    expect(textfeld().value).toBe('Aufgabe 0');
  });

  it('[REQ-181/AK-8] langes Drücken auf Feld 1 und Ziehen auf Feld 7 tauscht nur diese beiden, ohne Blatt; kurzes Wischen tauscht nichts', async () => {
    await starte({ karten: [entwurf(9, 3)] });
    await oeffneSeite();
    // Felder zu je 100 × 100 px in drei Spalten.
    for (let i = 0; i < 9; i++) {
      vi.spyOn(feld(i), 'getBoundingClientRect').mockReturnValue(new DOMRect((i % 3) * 100, Math.floor(i / 3) * 100, 100, 100));
    }
    const ziehe = async (halten: number) => {
      const zeiger = (x: number, y: number) => ({ pointerId: 1, button: 0, clientX: x, clientY: y });
      fireEvent.pointerDown(feld(0), zeiger(50, 50));
      await warte(halten);
      fireEvent.pointerMove(feld(0), zeiger(60, 140));
      fireEvent.pointerMove(feld(0), zeiger(50, 250));
      fireEvent.pointerUp(feld(0), zeiger(50, 250));
      fireEvent.click(feld(0));
      await warte(80);
    };
    const soll = [6, 1, 2, 3, 4, 5, 0, 7, 8].map((i) => `Aufgabe ${i}`);
    await ziehe(600);
    expect(texte()).toEqual(soll);
    expect(blatt()).toBeNull();
    await vi.waitFor(async () => expect(inhalt(await geladen())).toEqual(soll), W);
    await ziehe(20);
    expect(texte()).toEqual(soll);
  });

  it('[REQ-181/AK-9] 4 × 4 mit 10 Feldern auf 3 × 3: Ablehnen lässt alles, Bestätigen behält die ersten 9 in Lesereihenfolge', async () => {
    const k = entwurf(0, 4);
    const plaetze = [1, 2, 4, 5, 7, 8, 10, 12, 13, 15];
    plaetze.forEach((p, n) => (k.felder[p] = { text: `A${n}` }));
    await starte({ karten: [k] });
    await oeffneSeite();
    const vorher = texte();
    await tippe(groesse(3));
    await rueckfrage('nein');
    expect(texte()).toEqual(vorher);
    expect(groesse(4)).toHaveAttribute('aria-pressed', 'true');
    expect((await geladen())?.groesse).toBe(4);
    await tippe(groesse(3));
    await rueckfrage('ja');
    const soll = Array.from({ length: 9 }, (_, n) => `A${n}`);
    await vi.waitFor(() => expect(texte()).toEqual(soll), W);
    await vi.waitFor(async () => expect([(await geladen())?.groesse, inhalt(await geladen())]).toEqual([3, soll]), W);
  });

  it('[REQ-181/AK-9] 4 × 4 mit nur 9 Feldern auf 3 × 3 und danach auf 5 × 5: keine Rückfrage, kein Verlust', async () => {
    const k = entwurf(0, 4);
    [0, 3, 5, 6, 9, 11, 12, 14, 15].forEach((p, n) => (k.felder[p] = { text: `A${n}` }));
    await starte({ karten: [k] });
    await oeffneSeite();
    const soll = Array.from({ length: 9 }, (_, n) => `A${n}`);
    await tippe(groesse(3));
    expect(q('[data-bingo-rueckfrage]')).toBeNull();
    await vi.waitFor(() => expect(texte()).toEqual(soll), W);
    await tippe(groesse(5));
    expect(q('[data-bingo-rueckfrage]')).toBeNull();
    await vi.waitFor(() => expect(zustaende()).toHaveLength(25), W);
    expect(texte()).toEqual([...soll, ...Array(16).fill('')]);
  });

  it('[REQ-181/AK-9] groesseAendern: ausgefüllte zuerst in Lesereihenfolge, Gestaltung bleibt am Feld', () => {
    const k = entwurf(0, 3);
    k.felder[2] = { text: 'A', deko: { art: 'emoji', wert: '🐉' } };
    k.felder[8] = { text: 'B' };
    const g = groesseAendern(k, 4);
    expect([g.groesse, g.felder.length, g.jahr]).toEqual([4, 16, 2027]);
    expect(g.felder.slice(0, 2)).toEqual([k.felder[2], k.felder[8]]);
    expect(g.felder.slice(2).every((f) => f.text === '')).toBe(true);
  });
});

describe('REQ-181 Speichern, starten, löschen', () => {
  it('[REQ-181/AK-10] Entwurf 4 × 4 mit drei Feldern übersteht den Neustart samt Gestaltung und Anordnung', async () => {
    await starte();
    await oeffneSeite();
    await tippe(groesse(4));
    await vi.waitFor(() => expect(zustaende()).toHaveLength(16), W);
    await fuelle(2, 'Eins');
    await fuelle(15, 'Zwei');
    await oeffneBlatt(7);
    await tippe(q('[data-bingo-wuerfeln]', blatt()!));
    await uebernehmen();
    const vorher = texte();
    const gespeichert = await geladen();
    expect(vorher.filter(Boolean)).toHaveLength(3);
    await neustart();
    await oeffneSeite();
    expect(groesse(4)).toHaveAttribute('aria-pressed', 'true');
    expect(texte()).toEqual(vorher);
    expect(await geladen()).toEqual(gespeichert);
    expect(ueberschriften()).toContain('Neues Bingo');
  });

  it('[REQ-181/AK-11] ein leeres Feld: „Bingo starten“ inaktiv, nach dem Ausfüllen aktiv', async () => {
    expect([startbar(entwurf(24)), startbar(entwurf(25)), startbar(entwurf(8, 3)), startbar(entwurf(9, 3))]).toEqual([false, true, false, true]);
    const leerzeichen = entwurf(9, 3);
    leerzeichen.felder[4] = { text: '  ' };
    expect(startbar(leerzeichen)).toBe(false);
    await starte({ karten: [entwurf(8, 3)] });
    await oeffneSeite();
    expect(knopf('starten')).toBeDisabled();
    await fuelle(8, 'Letztes');
    expect(knopf('starten')).toBeEnabled();
  });

  it('[REQ-181/AK-11] Starten: Ablehnen lässt den Entwurf; Bestätigen macht die Karte fest, auch nach Neustart', async () => {
    await starte({ karten: [entwurf(25)] });
    await oeffneSeite();
    await tippe(knopf('starten'));
    expect(norm((await da('[data-bingo-rueckfrage]')).textContent), 'Hinweis, dass die Karte danach fest ist').toMatch(/fest|nicht mehr/i);
    await rueckfrage('nein');
    expect(ueberschriften()).toContain('Neues Bingo');
    expect((await geladen())?.gestartet).toBe(false);

    await tippe(knopf('starten'));
    await rueckfrage('ja');
    await vi.waitFor(() => expect(ueberschriften()).toContain('Bingo 2027'), W);
    const pruefe = async () => {
      expect(ueberschriften()).not.toContain('Neues Bingo');
      expect(q('[data-bingo-groesse]', seite())).toBeNull();
      for (const n of ['rest-wuerfeln', 'mischen', 'starten'] as const) expect(knopf(n), n).toBeNull();
      const vorher = texte();
      await act(async () => {
        fireEvent.keyDown(feld(0), { key: 'ArrowRight', shiftKey: true });
      });
      await warte();
      expect(texte()).toEqual(vorher);
      await tippe(feld(0));
      await warte();
      expect(blatt()).toBeNull();
      expect((await geladen())?.gestartet).toBe(true);
    };
    await pruefe();
    await neustart();
    await oeffneSeite();
    await pruefe();
  });

  it.each([
    ['Entwurf', false],
    ['laufende Karte', true],
  ])('[REQ-181/AK-12] „Karte löschen“, %s: Ablehnen lässt sie, Bestätigen löscht sie dauerhaft, eine neue lässt sich anlegen', async (_n, gestartet) => {
    const k = karte({ gestartet, geschafft: gestartet ? am('2027-03-01', [0]) : {} });
    const andere = karte({ jahr: 2026 });
    await starte({ karten: [k, andere] });
    await oeffneSeite();
    await tippe(knopf('loeschen'));
    await rueckfrage('nein');
    expect(zustaende()).toHaveLength(25);
    expect(await geladen()).toEqual(k);
    await tippe(knopf('loeschen'));
    await rueckfrage('ja');
    await vi.waitFor(async () => expect(await geladen()).toBeUndefined(), W);
    await neustart();
    expect(await geladen()).toBeUndefined();
    expect(await geladen(2026), 'Karten anderer Jahre bleiben').toEqual(andere);
    await oeffneSeite();
    expect(ueberschriften()).toContain('Neues Bingo');
    expect(zustaende()).toEqual(Array(25).fill('leer'));
    await fuelle(0, 'Neu');
    await vi.waitFor(async () => expect((await geladen())?.felder[0].text).toBe('Neu'), W);
  });

  it('[REQ-181/AK-12] „Karte löschen“ steht ganz unten auf der Bingo-Seite', async () => {
    await starte({ karten: [entwurf(3)] });
    await oeffneSeite();
    const danach = qa('button, [role="button"], [data-bingo-feld]', seite()).filter(
      (e) => knopf('loeschen')!.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING && !knopf('loeschen')!.contains(e),
    );
    expect(danach.map((e) => norm(e.textContent))).toEqual([]);
  });
});
