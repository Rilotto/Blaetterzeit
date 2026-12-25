/**
 * Akzeptanztests REQ-185 – Bingo auf der Startseite (kompakt oder groß) und Bingo-Seite.
 * Abgeleitet aus dem REQ-Text; Namen und Kennungen laut sprints/sprint-18/plan-0.18.6.md (Schnittstellen-Absprache).
 * Ganze App auf dem Standardspeicher (fake-indexeddb, localStorage), feste Uhr, „Bewegungen reduzieren“ aktiv.
 * Annahme: Die Mini-Karte besteht wie die große aus [data-bingo-feld] mit data-zustand.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BingoFeld, BingoKarte } from '@/domain/bingo';
import type { Buch, LesestatusId } from '@/domain/buch';
import { APP_VERSION } from '@/plattform/version';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));

const W = { timeout: 4000 };
const norm = (t: string | null | undefined) => (t ?? '').replace(/[\s\u00a0\u00ad\u202f]+/g, ' ').trim();
/** Text mit Leerzeichen an Elementgrenzen („Bingo 2027“ + „7 von 25“ nicht als „20277 von 25“). */
const worte = (el: Element | null | undefined) => {
  const k = el?.cloneNode(true) as Element | undefined;
  k?.querySelectorAll('*:not(wbr)').forEach((e) => {
    e.before(' ');
    e.after(' ');
  });
  return norm(k?.textContent);
};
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
/** Alle genannten Felder am selben Tag geschafft. */
const am = (datum: string, felder: number[]) => Object.fromEntries(felder.map((i) => [i, datum]));
let nr = 0;
const buch = (titel: string, beendetAm?: string, status: LesestatusId = 'gelesen'): Buch => ({
  id: `18600000-0000-4000-8000-${String(++nr).padStart(12, '0')}`,
  titel,
  status,
  ...(beendetAm ? { beendetAm } : {}),
});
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
const gross = () => q('[data-bingo-gross]');
async function vergroessere(i: number, r: ParentNode = seite()) {
  await tippe(feld(i, r));
  const g = await da('[data-bingo-gross]');
  await warte();
  return g;
}
const datumsfeld = () => {
  const d = q('[data-bingo-datum]', gross()!)!;
  return (d.matches('input') ? d : q('input', d)) as HTMLInputElement;
};
async function setzeDatum(iso: string) {
  await act(async () => {
    fireEvent.change(datumsfeld(), { target: { value: iso } });
  });
}
/** Feld vergrößern, Buch und Datum wählen, „Geschafft“. */
async function schaffe(i: number, b: Buch, datum?: string, r?: ParentNode) {
  await vergroessere(i, r);
  await tippe(q(`[data-bingo-buch="${b.id}"]`, gross()!));
  if (datum) await setzeDatum(datum);
  await tippe(q('[data-bingo-geschafft]', gross()!));
  await weg('[data-bingo-gross]');
}
const rahmen = (r: ParentNode = seite()) => qa('[data-bingo-feld][data-in-reihe="true"]', r).map((f) => Number(f.getAttribute('data-bingo-feld')));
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

const JAHR = am('2027-02-02', [0, 1, 2, 3, 4]); // Zeile 1
const text = async () => worte(await bereich());
const wirdText = (soll: RegExp) => vi.waitFor(async () => expect(await text()).toMatch(soll), W);
const mini = async () => zustaende(await bereich()).filter((z) => z === 'geschafft').length;
const nav = () => screen.getByRole('navigation', { name: 'Hauptnavigation' });
const menuepunkt = (name: string) => within(nav()).getByRole('button', { name });
const aufStart = () => {
  expect(q('[data-bingo-seite]')).toBeNull();
  expect(q('[data-startseite]')).not.toBeNull();
  expect(menuepunkt('Start')).toHaveAttribute('aria-current', 'page');
};
const blattStart = () => q('[data-blatt-startseite]');
async function blattOeffnen() {
  await tippe(menuepunkt('Profil'));
  await tippe(await da('[data-profil-zeile="deine-startseite"]'));
  await da('[data-blatt-startseite]');
  await warte();
}
const wahl = (a: 'kompakt' | 'gross') => q(`[data-start-bingo-ansicht="${a}"]`, blattStart()!)!;
const gewaehlt = () => qa('[data-start-bingo-ansicht][aria-pressed="true"]', blattStart()!).map((e) => e.getAttribute('data-start-bingo-ansicht'));
async function ansicht(soll: 'kompakt' | 'gross') {
  await vi.waitFor(async () => expect(await bereich()).toHaveAttribute('data-ansicht', soll), W);
}
const grossStellen = async () => (await einstellungen()).speichern('startBingoAnsicht', 'gross');
const ueberschrift = async () => {
  const h = within(await bereich()).getByRole('heading', { name: /Bingo 2027/ });
  return q('button', h) ?? h;
};

describe('REQ-185 Bereich und Ansicht', () => {
  it('[REQ-185/AK-1] ohne gespeicherte Einstellung: „Bingo“ zwischen „Jahresziel“ und „Zitat des Tages“, „Kompakt“', async () => {
    await starte({ karten: [karte()] });
    await bereich();
    expect(qa('[data-start-abschnitt]').map((e) => e.getAttribute('data-start-abschnitt'))).toEqual(['lesen', 'wunschliste', 'woche', 'jahresziel', 'bingo', 'zitat']);
    await ansicht('kompakt');
  });

  it('[REQ-185/AK-2] Kompakt: Mini-Karte mit 7 markierten Feldern, „Bingo 2027“, „7 von 25“, „1 Reihe geschafft“; Antippen öffnet die Bingo-Seite', async () => {
    await starte({ karten: [karte({ geschafft: { ...JAHR, ...am('2027-02-03', [7, 13]) } })] });
    await wirdText(/Bingo 2027/);
    expect(await text()).toMatch(/7 von 25(?!\d)/);
    expect(await text()).toMatch(/(^|\D)1 Reihe geschafft/);
    expect(await mini()).toBe(7);
    expect(zustaende(await bereich())).toHaveLength(25);
    // Auch das Antippen eines Mini-Felds öffnet die Seite, kein Feld vergrößert sich.
    await tippe(feld(0, await bereich()));
    await da('[data-bingo-seite]');
    expect(gross()).toBeNull();
    expect(ueberschriften()).toContain('Bingo 2027');
  });

  it.each([
    [2, am('2027-02-02', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]), 10],
    [0, am('2027-02-02', [0, 1]), 2],
  ])('[REQ-185/AK-2] „%i Reihen geschafft“', async (n, geschafft, zahl) => {
    await starte({ karten: [karte({ geschafft })] });
    await wirdText(new RegExp(`(^|\\D)${n} Reihen geschafft`));
    expect(await text()).toMatch(new RegExp(`(^|\\D)${zahl} von 25`));
  });

  it('[REQ-185/AK-3] „Groß“ und „Speichern“: ganze Karte auf der Startseite, auch nach Neustart', async () => {
    await starte({ karten: [karte()] });
    await blattOeffnen();
    expect(qa('[data-start-bingo-ansicht]', blattStart()!).map((e) => norm(e.textContent))).toEqual(['Kompakt', 'Groß']);
    expect(gewaehlt()).toEqual(['kompakt']);
    await tippe(wahl('gross'));
    expect(gewaehlt()).toEqual(['gross']);
    expect(await (await einstellungen()).lesen('startBingoAnsicht'), 'erst mit „Speichern“').not.toBe('gross');
    await tippe(q('[data-startseite-speichern]', blattStart()!));
    await weg('[data-blatt-startseite]');
    await tippe(menuepunkt('Start'));
    await ansicht('gross');
    await vi.waitFor(async () => expect(norm(feld(24, await bereich()).textContent)).toBe('Aufgabe 24'), W);
    await neustart();
    await ansicht('gross');
  });

  it('[REQ-185/AK-3] mit „✕“ geschlossen bleibt „Kompakt“; bei ausgeblendetem Bereich ist die Wahl bedienbar', async () => {
    await starte({ karten: [karte()] });
    await blattOeffnen();
    await tippe(q('[data-startseite-bereich="bingo"]', blattStart()!));
    await tippe(wahl('gross'));
    expect(gewaehlt()).toEqual(['gross']);
    await tippe(q('[data-startseite-schliessen]', blattStart()!));
    await weg('[data-blatt-startseite]');
    await tippe(menuepunkt('Start'));
    await ansicht('kompakt');
    await blattOeffnen();
    expect(gewaehlt()).toEqual(['kompakt']);
  });

  it('[REQ-185/AK-4] Groß: Feld auf der Startseite schaffen, Stempel dort, Bingo-Seite zeigt denselben Stand; Überschrift öffnet sie', async () => {
    const b = buch('Der Hafen', '2027-03-20');
    await grossStellen();
    await starte({ karten: [karte({ geschafft: am('2027-02-02', [0, 1, 2, 3]) })], buecher: [b] });
    await ansicht('gross');
    await schaffe(4, b, undefined, await bereich());
    await vi.waitFor(async () => expect(worte(q('[data-bingo-stempel="reihe"]', await bereich()))).toMatch(/BINGO! ?20\.03\.2027/), W);
    aufStart();
    expect(rahmen(await bereich())).toEqual([0, 1, 2, 3, 4]);
    await tippe(await ueberschrift());
    await da('[data-bingo-seite]');
    await vi.waitFor(() => expect(rahmen()).toEqual([0, 1, 2, 3, 4]), W);
    expect(norm(feld(4).textContent)).toMatch(/Der Hafen ?20\.03\.27/);
  });
});

describe('REQ-185 Ohne laufende Karte', () => {
  it.each(['kompakt', 'gross'] as const)('[REQ-185/AK-5] 10.03.2027 ohne Karte (%s): „Bingo 2027 anlegen“ öffnet „Neues Bingo“ für 2027', async (a) => {
    uhr(2027, 3, 10);
    if (a === 'gross') await grossStellen();
    await starte();
    await wirdText(/Bingo 2027 anlegen/);
    await oeffneSeite();
    expect(ueberschriften()).toContain('Neues Bingo');
    await vi.waitFor(() => expect(q('[data-bingo-karte]', seite())).toHaveAttribute('data-bingo-karte', '2027'), W);
  });

  it.each(['kompakt', 'gross'] as const)('[REQ-185/AK-6] Entwurf mit 9 Feldern (%s): „weiter ausfüllen“, „9 von 25 Feldern ausgefüllt“, Antippen öffnet ihn', async (a) => {
    if (a === 'gross') await grossStellen();
    await starte({ karten: [karte({ voll: 9, gestartet: false })] });
    await wirdText(/Bingo 2027 weiter ausfüllen/);
    expect(await text()).toMatch(/(^|\D)9 von 25 Feldern ausgefüllt/);
    await oeffneSeite();
    expect(ueberschriften()).toContain('Neues Bingo');
    expect(zustaende().filter((z) => z === 'offen')).toHaveLength(9);
  });

  it.each<[string, BingoKarte[], RegExp]>([
    ['nichts', [], /Bingo 2028 anlegen/],
    ['ein Entwurf', [karte({ jahr: 2028, voll: 4, gestartet: false })], /Bingo 2028 weiter ausfüllen.*(^|\D)4 von 25 Feldern ausgefüllt/],
    ['eine gestartete Karte', [karte({ jahr: 2028 })], /Bingo 2028\D*Spielbar ab 01\.01\.2028/],
  ])('[REQ-185/AK-7] 05.12.2027 ohne Karte 2027, für 2028 %s', async (_n, karten, soll) => {
    uhr(2027, 12, 5);
    await starte({ karten });
    await wirdText(soll);
    expect(await text()).not.toMatch(/2027/);
    await oeffneSeite();
    await vi.waitFor(() => expect(q('[data-bingo-karte]', seite())).toHaveAttribute('data-bingo-karte', '2028'), W);
  });

  it('[REQ-185/AK-7] am 30.11.2027 ist es noch 2027; ein Entwurf 2027 geht auch im Dezember vor', async () => {
    uhr(2027, 11, 30);
    await starte();
    await wirdText(/Bingo 2027 anlegen/);
    uhr(2027, 12, 5);
    await (await speicher()).speichern(karte({ voll: 3, gestartet: false }));
    await (await speicher()).speichern(karte({ jahr: 2028 }));
    await neustart();
    await wirdText(/Bingo 2027 weiter ausfüllen/);
  });

  it('[REQ-185/AK-8] 05.12.2027 mit laufender Karte 2027 und Entwurf 2028: weiterhin die Karte 2027', async () => {
    uhr(2027, 12, 5);
    await starte({ karten: [karte({ geschafft: am('2027-02-02', [3]) }), karte({ jahr: 2028, voll: 4, gestartet: false })] });
    await wirdText(/Bingo 2027/);
    expect(await text()).toMatch(/(^|\D)1 von 25/);
    expect(await text()).not.toMatch(/2028|ausfüllen/);
  });
});

describe('REQ-185 Bingo-Seite', () => {
  it.each<[string, () => Promise<unknown>]>([
    ['Zurück', () => tippe(within(seite()).getByRole('button', { name: 'Zurück' }))],
    ['Android-Zurück', androidZurueck],
    ['den Menüpunkt „Start“', () => tippe(menuepunkt('Start'))],
  ])('[REQ-185/AK-9] Menüpunkt „Start“ ist aktiv, über %s zurück zur Startseite', async (_n, zurueck) => {
    await starte({ karten: [karte()] });
    await oeffneSeite();
    expect(menuepunkt('Start')).toHaveAttribute('aria-current', 'page');
    expect(q('[data-startseite]')).toBeNull();
    await zurueck();
    await weg('[data-bingo-seite]');
    aufStart();
  });

  it('[REQ-185/AK-9] beim Anlegen über „✕“ zurück: der Entwurf bleibt erhalten', async () => {
    await starte({ karten: [karte({ voll: 2, gestartet: false })] });
    await oeffneSeite();
    await fuelle(5, 'Neu');
    await tippe(within(seite()).getByRole('button', { name: 'Schließen' }));
    await weg('[data-bingo-seite]');
    aufStart();
    await wirdText(/(^|\D)3 von 25 Feldern ausgefüllt/);
    expect((await geladen())?.felder[5].text).toBe('Neu');
  });
});
