/**
 * Akzeptanztests REQ-184 – „BINGO!“: Reihen, Animation, Stempel und Liste „Deine Bingos“.
 * Abgeleitet aus dem REQ-Text; Namen und Kennungen laut sprints/sprint-18/plan-0.18.6.md (Schnittstellen-Absprache).
 * Standard ist „Bewegungen reduzieren“ (alles erscheint sofort). Für die Animation selbst laufen Zeitgeber im Zeitraffer,
 * Element.animate und Canvas sind nachgebildet. Wie sie aussieht, prüft der Scrum Master im Browser.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { kartenDatum, reihen, type BingoFeld, type BingoKarte } from '@/domain/bingo';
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
const feld = (i: number, r: ParentNode = seite()) => q(`[data-bingo-feld="${i}"]`, r)!;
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
const stempel = () => qa('[data-bingo-stempel]');
const rahmen = (r: ParentNode = seite()) => qa('[data-bingo-feld][data-in-reihe="true"]', r).map((f) => Number(f.getAttribute('data-bingo-feld')));
const eintraege = () => qa('[data-bingo-liste] [data-bingo-eintrag]').map((e) => worte(e));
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

const zeile = (n: number, g = 5) => Array.from({ length: g }, (_, i) => (n - 1) * g + i);
const spalte = (n: number, g = 5) => Array.from({ length: g }, (_, i) => i * g + n - 1);
const ALLE = Array.from({ length: 25 }, (_, i) => i);
const ohne = (felder: number[], ...weglassen: number[]) => felder.filter((i) => !weglassen.includes(i));
const NEU = buch('Der Hafen', '2027-03-20');
const mitText = (n: string, d: string) => expect.stringMatching(new RegExp(`^${n}\\W*Bingo am ${d.replace(/\./g, '\\.')}$`));
async function pruefeStempel(art: 'reihe' | 'karte', datum: string) {
  await vi.waitFor(() => expect(stempel()).toHaveLength(1), W);
  expect(stempel()[0]).toHaveAttribute('data-bingo-stempel', art);
  expect(worte(stempel()[0])).toMatch(new RegExp(`^BINGO! ?${datum.replace(/\./g, '\\.')}$`));
}
/** Karte, Bücher, Bingo-Seite; `geschafft`: Feld → Datum. */
async function spiel(geschafft: Record<number, string>, buecher_: Buch[] = [NEU]) {
  await starte({ karten: [karte({ geschafft })], buecher: buecher_ });
  await oeffneSeite();
}

/** Zeitgeber im Zeitraffer; zählt Bewegungen (Element.animate mit Dauer) und gezeichnetes Konfetti. */
function beobachten() {
  const echt = globalThis.setTimeout;
  vi.stubGlobal('setTimeout', ((f: () => void, ms = 0, ...a: []) => echt(f, ms / 20, ...a)) as typeof setTimeout);
  const z = { bewegt: [] as string[], konfetti: 0 };
  const proto = Element.prototype as unknown as { animate?: unknown };
  const vorher = proto.animate;
  proto.animate = function (k: Keyframe[] | PropertyIndexedKeyframes, o?: number | KeyframeAnimationOptions) {
    const dauer = typeof o === 'number' ? o : Number(o?.duration ?? 0) + Number(o?.delay ?? 0);
    const felder = Array.isArray(k) ? k.flatMap((x) => Object.keys(x)) : Object.keys(k);
    if (dauer > 1) z.bewegt.push(...felder.filter((e) => !['offset', 'easing', 'composite'].includes(e)));
    const a = { cancel() {}, finish() {}, play() {}, pause() {}, commitStyles() {}, addEventListener: (_: string, f: () => void) => void echt(f, 0), onfinish: null as (() => void) | null, playState: 'finished', effect: null };
    echt(() => a.onfinish?.(), 0);
    return Object.assign(a, { finished: Promise.resolve(a), ready: Promise.resolve(a) });
  };
  const malt = new Proxy({} as Record<string, unknown>, {
    get: (t, n: string) => t[n] ?? (() => void (['fill', 'fillRect', 'drawImage', 'stroke'].includes(n) && z.konfetti++)),
    set: (t, n: string, w) => ((t[n] = w), true),
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(malt as unknown as null);
  aufraeumen = () => (vorher === undefined ? delete proto.animate : (proto.animate = vorher));
  return z;
}
let aufraeumen: (() => unknown) | undefined;
afterEach(() => {
  aufraeumen?.();
  aufraeumen = undefined;
});

describe('REQ-184 Reihen', () => {
  it.each([
    [3, 8],
    [4, 10],
    [5, 12],
  ] as const)('[REQ-184/AK-1] Größe %i: jede der %i möglichen Reihen einzeln erkannt, mit einem fehlenden Feld nicht', (g, zahl) => {
    const n = Array.from({ length: g }, (_, i) => i);
    const alle: [string, number[]][] = [
      ...n.map((i): [string, number[]] => [`Zeile ${i + 1} horizontal`, zeile(i + 1, g)]),
      ...n.map((i): [string, number[]] => [`Spalte ${i + 1} vertikal`, spalte(i + 1, g)]),
      ['Diagonal von links oben', n.map((i) => i * (g + 1))],
      ['Diagonal von links unten', n.map((i) => (g - 1 - i) * g + i)],
    ];
    expect(alle).toHaveLength(zahl);
    const sortiert = (f: number[]) => f.slice().sort((a, b) => a - b);
    for (const [name, felder] of alle) {
      const r = reihen(karte({ groesse: g, geschafft: am('2027-02-02', felder) }));
      expect(r.map((x) => [x.name, sortiert(x.felder), x.datum])).toEqual([[name, sortiert(felder), '2027-02-02']]);
      for (const f of felder) expect(reihen(karte({ groesse: g, geschafft: am('2027-02-02', ohne(felder, f)) }))).toEqual([]);
    }
    const voll = karte({ groesse: g, geschafft: am('2027-02-02', Array.from({ length: g * g }, (_, i) => i)) });
    // gleiches Datum: Zeilen, Spalten, Diagonalen
    expect(reihen(voll).map((x) => x.name)).toEqual(alle.map(([name]) => name));
  });

  it('[REQ-184/AK-3] Datum der Reihe ist das späteste ihrer Felder; Datum der Karte erst, wenn sie voll ist', () => {
    const g = { ...am('2027-01-05', zeile(5)), 21: '2027-03-20', 24: '2027-02-01' };
    expect(reihen(karte({ geschafft: g })).map((r) => r.datum)).toEqual(['2027-03-20']);
    expect(kartenDatum(karte({ geschafft: am('2027-01-05', ohne(ALLE, 13)) })) ?? undefined).toBeUndefined();
    expect(kartenDatum(karte({ geschafft: { ...am('2027-01-05', ALLE), 13: '2027-12-28' } }))).toBe('2027-12-28');
  });
});

describe('REQ-184 Feiern', () => {
  const FAST5 = { ...am('2027-01-05', ohne(zeile(5), 22)), 21: '2027-03-15' };

  it('[REQ-184/AK-2] letztes Feld der Zeile 5: Animation mit Konfetti, Stempel „BINGO!“ „20.03.2027“, fünf Rahmen', async () => {
    ruhig(false);
    await spiel(FAST5);
    expect(rahmen()).toEqual([]);
    const z = beobachten();
    await schaffe(22, NEU);
    await pruefeStempel('reihe', '20.03.2027');
    await vi.waitFor(() => expect(rahmen()).toEqual(zeile(5)), W);
    await vi.waitFor(() => expect(z.konfetti).toBeGreaterThan(0), W);
    // flüssig: nur transform und opacity (Qualitätsanforderung)
    expect(z.bewegt.length).toBeGreaterThan(0);
    expect([...new Set(z.bewegt)].filter((e) => e !== 'transform' && e !== 'opacity')).toEqual([]);
  });

  it('[REQ-184/AK-3] fehlendes Feld mit dem 01.02.2027: Stempel und Liste zeigen den 20.03.2027', async () => {
    await spiel({ ...am('2027-01-05', ohne(zeile(5), 22)), 21: '2027-03-20' });
    await schaffe(22, NEU, '2027-02-01');
    await pruefeStempel('reihe', '20.03.2027');
    expect(eintraege()).toEqual([mitText('Zeile 5 horizontal', '20.03.2027')]);
  });

  it('[REQ-184/AK-4] Antippen der Karte entfernt nur den Stempel, die Rahmen bleiben; erst danach vergrößert sich ein Feld', async () => {
    await spiel(FAST5);
    await schaffe(22, NEU);
    await pruefeStempel('reihe', '20.03.2027');
    await tippe(feld(0));
    await weg('[data-bingo-stempel]');
    await warte();
    expect(gross()).toBeNull();
    expect(rahmen()).toEqual(zeile(5));
    await vergroessere(0);
    await androidZurueck();
    await weg('[data-bingo-gross]');
    expect(stempel()).toEqual([]);
  });

  it('[REQ-184/AK-4] nach einem Neustart erscheint der Stempel der Reihe nicht wieder, der Rahmen schon', async () => {
    await spiel(FAST5);
    await schaffe(22, NEU);
    await pruefeStempel('reihe', '20.03.2027');
    await neustart();
    await oeffneSeite();
    expect(stempel()).toEqual([]);
    expect(rahmen()).toEqual(zeile(5));
  });

  it('[REQ-184/AK-5] ein Feld vollendet Zeile 1 und Spalte 1: ein Stempel mit dem spätesten Datum, beide Reihen mit Rahmen und in der Liste', async () => {
    const g = { ...am('2027-02-02', ohne([...zeile(1), ...spalte(1)], 0)), 3: '2027-03-22' };
    await spiel(g);
    await schaffe(0, NEU);
    await pruefeStempel('reihe', '22.03.2027');
    expect(rahmen()).toEqual([...new Set([...zeile(1), ...spalte(1)])].sort((a, b) => a - b));
    expect(eintraege()).toEqual([mitText('Spalte 1 vertikal', '20.03.2027'), mitText('Zeile 1 horizontal', '22.03.2027')]);
    await tippe(feld(12));
    await weg('[data-bingo-stempel]');
  });

  it('[REQ-184/AK-6] ganze Karte: Stempel „28.12.2027“ bleibt nach Antippen und Neustart, Felder vergrößerbar, Liste endet mit „Ganze Karte“', async () => {
    uhr(2027, 12, 30);
    await spiel({ ...am('2027-02-02', ohne(ALLE, 12)), 3: '2027-12-28' });
    expect(stempel()).toEqual([]);
    await schaffe(12, NEU);
    await pruefeStempel('karte', '28.12.2027');
    expect(rahmen()).toEqual(ALLE);
    expect(eintraege()).toHaveLength(13);
    expect(eintraege().at(-1)).toEqual(mitText('Ganze Karte', '28.12.2027'));
    await vergroessere(0);
    await androidZurueck();
    await weg('[data-bingo-gross]');
    await pruefeStempel('karte', '28.12.2027');
    await neustart();
    await oeffneSeite();
    await pruefeStempel('karte', '28.12.2027');
  });

  it('[REQ-184/AK-6] ganze Karte mit Bewegung: ein Stempel der Karte, Konfetti', async () => {
    ruhig(false);
    await spiel(am('2027-02-02', ohne(ALLE, 12)));
    const z = beobachten();
    await schaffe(12, NEU);
    await pruefeStempel('karte', '20.03.2027');
    await vi.waitFor(() => expect(z.konfetti).toBeGreaterThan(0), W);
  });

  it('[REQ-184/AK-7] Öffnen, „Ändern“ in einer vollen Reihe und ein Feld ohne neue Reihe: weder Stempel noch Konfetti', async () => {
    ruhig(false);
    const zweites = buch('Inselsommer', '2027-03-15');
    await starte({ karten: [karte({ geschafft: am('2027-02-02', zeile(1)) })], buecher: [NEU, zweites] });
    const z = beobachten();
    await oeffneSeite();
    await warte(400);
    expect(stempel()).toEqual([]);
    expect(rahmen()).toEqual(zeile(1));

    await vergroessere(0);
    await tippe(q('[data-bingo-aendern]', gross()!));
    await tippe(await da(`[data-bingo-buch="${NEU.id}"]`, gross()!));
    await tippe(q('[data-bingo-geschafft]', gross()!));
    await weg('[data-bingo-gross]');
    await warte(400); // im Zeitraffer 8 s Animationszeit
    expect(stempel()).toEqual([]);
    expect(eintraege(), 'Datum der Reihe folgt der Änderung').toEqual([mitText('Zeile 1 horizontal', '20.03.2027')]);

    await schaffe(7, zweites);
    await warte(400);
    expect(feld(7)).toHaveAttribute('data-zustand', 'geschafft');
    expect(stempel()).toEqual([]);
    expect(z.konfetti).toBe(0);
  });

  it('[REQ-184/AK-8] „Bewegungen reduzieren“: Rahmen und Stempel mit Datum, ohne Bewegung und Konfetti', async () => {
    await spiel(FAST5);
    const z = beobachten();
    await schaffe(22, NEU);
    await pruefeStempel('reihe', '20.03.2027');
    expect(rahmen()).toEqual(zeile(5));
    await warte(400);
    expect(z).toEqual({ bewegt: [], konfetti: 0 });
  });
});

describe('REQ-184 Liste „Deine Bingos“', () => {
  it('[REQ-184/AK-9] nach Datum aufsteigend mit Namen und „Bingo am TT.MM.JJJJ“', async () => {
    uhr(2027, 5, 10);
    // Feld 21 (Zeile 5) gehört auch zu Spalte 2 und trägt deshalb ein frühes Datum.
    await spiel({ ...am('2027-05-02', spalte(2)), ...am('2027-03-20', zeile(5)) });
    const liste = await da('[data-bingo-liste]');
    expect(norm(liste.textContent)).toMatch(/^Deine Bingos/);
    expect(eintraege()).toEqual([mitText('Zeile 5 horizontal', '20.03.2027'), mitText('Spalte 2 vertikal', '02.05.2027')]);
    expect(q('[data-bingo-karte]', seite())!.compareDocumentPosition(liste) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('[REQ-184/AK-9] ohne geschaffte Reihe fehlt die Liste samt Überschrift', async () => {
    await spiel(am('2027-02-02', ohne(ALLE, 0, 6, 12, 18, 24, 20, 4, 8, 16)));
    expect(q('[data-bingo-liste]')).toBeNull();
    expect(seite().textContent).not.toContain('Deine Bingos');
  });

  it('[REQ-184/AK-10] volle Karte, Feld 0 „Nicht geschafft“: Stempel, „Ganze Karte“ und Reihen mit Feld 0 entfallen; erneut geschafft feiert wieder', async () => {
    await spiel(am('2027-02-02', ALLE));
    await pruefeStempel('karte', '02.02.2027');
    await vergroessere(0);
    await tippe(q('[data-bingo-nicht-geschafft]', gross()!));
    await weg('[data-bingo-gross]');
    await weg('[data-bingo-stempel]');
    const namen = eintraege().map((e) => e.replace(/\W*Bingo am.*/, ''));
    expect(namen).toEqual([2, 3, 4, 5].map((n) => `Zeile ${n} horizontal`).concat([2, 3, 4, 5].map((n) => `Spalte ${n} vertikal`), 'Diagonal von links unten'));
    expect(rahmen()).toEqual(ohne(ALLE, 0));
    await schaffe(0, NEU);
    await pruefeStempel('karte', '20.03.2027');
    expect(eintraege()).toHaveLength(13);
  });

  it('[REQ-184/AK-10] Rahmen nur noch an Feldern weiterhin voller Reihen', async () => {
    await spiel(am('2027-02-02', [...zeile(1), ...spalte(1)]));
    expect(rahmen()).toHaveLength(9);
    await vergroessere(10);
    await tippe(q('[data-bingo-nicht-geschafft]', gross()!));
    await weg('[data-bingo-gross]');
    await vi.waitFor(() => expect(rahmen()).toEqual(zeile(1)), W);
    expect(eintraege()).toEqual([mitText('Zeile 1 horizontal', '02.02.2027')]);
  });
});
