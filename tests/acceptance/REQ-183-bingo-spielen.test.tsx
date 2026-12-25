/**
 * Akzeptanztests REQ-183 – Bingo: Feld vergrößern und mit Buch und Datum als geschafft markieren.
 * Abgeleitet aus dem REQ-Text; Namen und Kennungen laut sprints/sprint-18/plan-0.18.6.md (Schnittstellen-Absprache).
 * Ganze App auf dem Standardspeicher (fake-indexeddb), feste Uhr (25.03.2027), „Bewegungen reduzieren“ aktiv.
 * Das Herauswachsen aus dem Platz prüft der Scrum Master im Browser.
 * Annahme: „Geschafft am“ ist ein Datumsfeld (<input type="date">) in bzw. an [data-bingo-datum].
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { datumsbereich, waehlbareBuecher, type BingoFeld, type BingoKarte } from '@/domain/bingo';
import type { Buch, LesestatusId } from '@/domain/buch';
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
const speicher = async () => (await import('@/storage')).createBingoRepository();
const einstellungen = async () => (await import('@/storage')).createEinstellungRepository();
const buecher = async () => (await import('@/storage')).createBookRepository();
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

const HAFEN = buch('Der Hafen', '2027-03-20');
const INSEL = buch('Inselsommer', '2027-03-15');
const GLASHERZ = buch('Glasherz', '2027-03-10');
const WINTER = buch('Winterkinder', '2027-01-19');
const AK2 = [INSEL, buch('Alt', '2026-12-30'), GLASHERZ, buch('Ohne Datum'), HAFEN, buch('Offen', undefined, 'am_lesen')];

/** Karte aus AK-2: Feld 0 offen („Spielt am Meer“), Feld 1 mit „Glasherz“ geschafft. */
const karteAk2 = () => {
  const k = karte();
  k.felder[0].text = 'Spielt am Meer';
  k.felder[1].geschafft = { buchId: GLASHERZ.id, titel: 'Glasherz', datum: '2027-03-10' };
  return k;
};
/** Karte aus AK-7: Feld 0 „Spielt im Winter“ mit „Winterkinder“ am 19.01.2027 geschafft. */
const karteAk7 = () => {
  const k = karte();
  k.felder[0] = { text: 'Spielt im Winter', deko: { art: 'emoji', wert: '❄️' }, geschafft: { buchId: WINTER.id, titel: 'Winterkinder', datum: '2027-01-19' } };
  return k;
};
const auswahl = () => qa('[data-bingo-buch]', gross()!).map((b) => b.getAttribute('data-bingo-buch'));
const ids = (...b: Buch[]) => b.map((x) => x.id);
const knopf = () => q('[data-bingo-geschafft]', gross()!)!;
const datumText = () => datumsfeld().value.replace(/^(\d{4})-(\d\d)-(\d\d)$/, '$3.$2.$1');
const inFeld = (i: number) => norm(feld(i).textContent);
/** Kleinstes Element der Vergrößerung mit genau diesem Text. */
const textElement = (t: string) => qa('*', gross()!).filter((e) => norm(e.textContent) === t).at(-1);
async function pruefeGeschafft(i: number, titel: string, datum: string) {
  await vi.waitFor(() => expect(feld(i)).toHaveAttribute('data-zustand', 'geschafft'), W);
  expect(inFeld(i).replace(/\s/g, '')).toBe(`${titel}${datum}`.replace(/\s/g, ''));
}

describe('REQ-183 Vergrößern', () => {
  it.each<[string, () => Promise<unknown>]>([
    ['erneutes Antippen', () => tippe(textElement('Spielt am Meer'))],
    ['die Abdunklung', () => tippe(gross()!.previousElementSibling ?? gross()!.parentElement)],
    ['Android-Zurück', androidZurueck],
  ])('[REQ-183/AK-1] offenes Feld zeigt Aufgabe, Bücher, Datum, „Geschafft“; %s schließt ohne Änderung', async (_n, schliesse) => {
    await starte({ karten: [karteAk2()], buecher: AK2 });
    await oeffneSeite();
    const vorher = await geladen();
    const g = await vergroessere(0);
    for (const t of ['Spielt am Meer', 'Welches Buch?', 'Geschafft am']) expect(norm(g.textContent)).toContain(t);
    expect(norm(knopf().textContent)).toBe('Geschafft');
    expect(knopf()).toBeEnabled();
    await schliesse();
    await weg('[data-bingo-gross]');
    await warte();
    expect(seite(), 'weiterhin auf der Bingo-Seite').not.toBeNull();
    expect(feld(0)).toHaveAttribute('data-zustand', 'offen');
    expect(await geladen()).toEqual(vorher);
  });
});

describe('REQ-183 Bücher und Datum', () => {
  it('[REQ-183/AK-2] genau „Der Hafen“ und „Inselsommer“ in dieser Reihenfolge, „Der Hafen“ vorausgewählt', async () => {
    await starte({ karten: [karteAk2()], buecher: AK2 });
    await oeffneSeite();
    await vergroessere(0);
    await vi.waitFor(() => expect(auswahl()).toEqual(ids(HAFEN, INSEL)), W);
    expect(qa('[data-bingo-buch][aria-pressed="true"]', gross()!).map((b) => b.getAttribute('data-bingo-buch'))).toEqual([HAFEN.id]);
  });

  it('[REQ-183/AK-2] waehlbareBuecher: nur gelesene mit Beendet-Datum im Kartenjahr, Jahresgrenzen eingeschlossen', () => {
    const [erster, letzter, spaeter] = [buch('Erster', '2027-01-01'), buch('Letzter', '2027-12-31'), buch('Später', '2028-01-01')];
    const andere = (['ungelesen', 'am_lesen', 'abgebrochen', 'wunschliste'] as const).map((s) => buch(s, '2027-05-05', s));
    expect(ids(...waehlbareBuecher(karteAk2(), [...AK2, spaeter, erster, letzter, ...andere]))).toEqual(ids(letzter, HAFEN, INSEL, erster));
  });

  it('[REQ-183/AK-3] Datum mit dem Beendet-Datum vorbelegt, folgt dem gewählten Buch', async () => {
    await starte({ karten: [karteAk2()], buecher: AK2 });
    await oeffneSeite();
    await vergroessere(0);
    await vi.waitFor(() => expect(datumText()).toBe('20.03.2027'), W);
    await tippe(q(`[data-bingo-buch="${INSEL.id}"]`, gross()!));
    expect(datumText()).toBe('15.03.2027');
  });

  it.each(['2027-01-01', '2027-03-25'])('[REQ-183/AK-4] heute 25.03.2027: %s ist möglich, „Beendet am“ des Buches bleibt', async (datum) => {
    await starte({ karten: [karteAk2()], buecher: AK2 });
    await oeffneSeite();
    await schaffe(0, HAFEN, datum);
    await vi.waitFor(async () => expect((await geladen())?.felder[0].geschafft?.datum).toBe(datum), W);
    expect((await (await buecher()).get(HAFEN.id))?.beendetAm).toBe('2027-03-20');
  });

  it.each(['2026-12-31', '2027-03-26', '2028-01-01', ''])('[REQ-183/AK-4] „%s“ ist nicht möglich', async (datum) => {
    await starte({ karten: [karteAk2()], buecher: AK2 });
    await oeffneSeite();
    await vergroessere(0);
    await vi.waitFor(() => expect(datumText()).toBe('20.03.2027'), W);
    expect([datumsfeld().min, datumsfeld().max]).toEqual(['2027-01-01', '2027-03-25']);
    await setzeDatum(datum);
    if (!knopf().matches(':disabled')) await tippe(knopf());
    await warte(80);
    const g = (await geladen())?.felder[0].geschafft;
    if (g) expect(g.datum, 'Eingabe nicht übernommen').toBe('2027-03-20');
  });

  it.each([
    ['Pacific/Auckland', 0],
    ['America/Los_Angeles', 23],
  ])('[REQ-183/AK-4] „heute“ ist der Tag am Gerät, nicht der in UTC (%s, %i:30 Uhr)', (zone, stunde) => {
    vi.stubEnv('TZ', zone);
    try {
      const heute = new Date(2027, 2, 25, stunde, 30);
      expect(heute.toISOString().slice(0, 10), 'in UTC ein anderer Tag').not.toBe('2027-03-25');
      expect(datumsbereich(karteAk2(), heute)).toEqual({ von: '2027-01-01', bis: '2027-03-25' });
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('[REQ-183/AK-6] kein passendes Buch: Hinweis, „Geschafft“ inaktiv', async () => {
    await starte({ karten: [karteAk2()], buecher: AK2.filter((b) => b !== HAFEN && b !== INSEL) });
    await oeffneSeite();
    const g = await vergroessere(0);
    expect(norm(g.textContent)).toContain('Du hast noch kein passendes Buch beendet');
    expect(auswahl()).toEqual([]);
    expect(knopf()).toBeDisabled();
  });
});

describe('REQ-183 Geschafftes Feld', () => {
  it('[REQ-183/AK-5] „Geschafft“: Vergrößerung zu, Stern, „Der Hafen“, „20.03.27“, auch nach Neustart', async () => {
    await starte({ karten: [karteAk2()], buecher: AK2 });
    await oeffneSeite();
    await schaffe(0, HAFEN);
    await pruefeGeschafft(0, 'Der Hafen', '20.03.27');
    expect(feld(0).outerHTML).toMatch(/stern-hell/);
    await vi.waitFor(async () => expect((await geladen())?.felder[0]).toEqual({ text: 'Spielt am Meer', geschafft: { buchId: HAFEN.id, titel: 'Der Hafen', datum: '2027-03-20' } }), W);
    await neustart();
    await oeffneSeite();
    await pruefeGeschafft(0, 'Der Hafen', '20.03.27');
    // „Der Hafen“ füllt jetzt ein Feld und steht für andere nicht mehr zur Wahl.
    await vergroessere(2);
    await vi.waitFor(() => expect(auswahl()).toEqual(ids(INSEL)), W);
  });

  it('[REQ-183/AK-7] vergrößert: Aufgabe, großer Stern, Titel, „19.01.2027“, „Ändern“, „Nicht geschafft“', async () => {
    await starte({ karten: [karteAk7()], buecher: [WINTER] });
    await oeffneSeite();
    const g = await vergroessere(0);
    for (const t of ['Spielt im Winter', 'Winterkinder', '19.01.2027']) expect(norm(g.textContent)).toContain(t);
    expect(g.outerHTML).toMatch(/stern-hell/);
    expect(norm(q('[data-bingo-aendern]', g)?.textContent)).toBe('Ändern');
    expect(norm(q('[data-bingo-nicht-geschafft]', g)?.textContent)).toBe('Nicht geschafft');
    expect(q('[data-bingo-geschafft]', g)).toBeNull();
  });

  /** „Ändern“ antippen; bestätigt wird mit derselben Schaltfläche wie beim Schaffen. */
  async function aendern() {
    await vergroessere(0);
    await tippe(q('[data-bingo-aendern]', gross()!));
    await vi.waitFor(() => expect(q('[data-bingo-geschafft]', gross()!)).not.toBeNull(), W);
    await warte();
  }

  it('[REQ-183/AK-8] „Ändern“ auf „Der Hafen“, 21.03.2027; „Winterkinder“ wieder wählbar', async () => {
    await starte({ karten: [karteAk7()], buecher: [WINTER, HAFEN] });
    await oeffneSeite();
    await aendern();
    expect(qa('[data-bingo-buch][aria-pressed="true"]', gross()!).map((b) => b.getAttribute('data-bingo-buch'))).toEqual([WINTER.id]);
    expect(datumText()).toBe('19.01.2027');
    await tippe(q(`[data-bingo-buch="${HAFEN.id}"]`, gross()!));
    await setzeDatum('2027-03-21');
    await tippe(knopf());
    await weg('[data-bingo-gross]');
    await pruefeGeschafft(0, 'Der Hafen', '21.03.27');
    await vergroessere(3);
    await vi.waitFor(() => expect(auswahl()).toEqual(ids(WINTER)), W);
  });

  it('[REQ-183/AK-8] nur das Datum ändern', async () => {
    await starte({ karten: [karteAk7()], buecher: [WINTER, HAFEN] });
    await oeffneSeite();
    await aendern();
    await setzeDatum('2027-01-20');
    await tippe(knopf());
    await weg('[data-bingo-gross]');
    await pruefeGeschafft(0, 'Winterkinder', '20.01.27');
  });

  it('[REQ-183/AK-8] „Ändern“ ohne Bestätigung geschlossen: nichts geändert', async () => {
    await starte({ karten: [karteAk7()], buecher: [WINTER, HAFEN] });
    await oeffneSeite();
    const vorher = await geladen();
    await aendern();
    await tippe(q(`[data-bingo-buch="${HAFEN.id}"]`, gross()!));
    await androidZurueck();
    // Zurück darf erst zur Ansicht des Feldes führen
    if (gross()) await androidZurueck();
    await weg('[data-bingo-gross]');
    await pruefeGeschafft(0, 'Winterkinder', '19.01.27');
    expect(await geladen()).toEqual(vorher);
  });

  it('[REQ-183/AK-9] „Nicht geschafft“ ohne Rückfrage: Feld offen mit Aufgabe und Gestaltung, „Winterkinder“ wieder wählbar', async () => {
    await starte({ karten: [karteAk7()], buecher: [WINTER] });
    await oeffneSeite();
    await vergroessere(0);
    await tippe(q('[data-bingo-nicht-geschafft]', gross()!));
    expect(q('[data-bingo-rueckfrage]')).toBeNull();
    await weg('[data-bingo-gross]');
    await vi.waitFor(() => expect(feld(0)).toHaveAttribute('data-zustand', 'offen'), W);
    expect(inFeld(0)).toMatch(/^❄️ ?Spielt im Winter$/);
    await vi.waitFor(async () => expect((await geladen())?.felder[0]).toEqual({ text: 'Spielt im Winter', deko: { art: 'emoji', wert: '❄️' } }), W);
    await vergroessere(4);
    await vi.waitFor(() => expect(auswahl()).toEqual(ids(WINTER)), W);
  });

  it.each<[string, () => Promise<unknown>]>([
    ['gelöscht', async () => (await buecher()).remove(WINTER.id)],
    ['auf ungelesen gesetzt', async () => (await buecher()).save({ ...WINTER, status: 'ungelesen' })],
    ['umbenannt', async () => (await buecher()).save({ ...WINTER, titel: 'Anders' })],
  ])('[REQ-183/AK-10] Buch %s: Feld bleibt geschafft mit „Winterkinder“ und „19.01.27“; beim „Ändern“ bleibt es wählbar', async (_n, tue) => {
    await starte({ karten: [karteAk7()], buecher: [WINTER, HAFEN] });
    await tue();
    await neustart();
    await oeffneSeite();
    await pruefeGeschafft(0, 'Winterkinder', '19.01.27');
    await aendern();
    expect(auswahl()).toContain(WINTER.id);
    expect(q(`[data-bingo-buch="${WINTER.id}"]`, gross()!)).toHaveAttribute('aria-pressed', 'true');
    await setzeDatum('2027-01-18');
    await tippe(knopf());
    await weg('[data-bingo-gross]');
    await pruefeGeschafft(0, 'Winterkinder', '18.01.27');
  });

  it.each([
    ['Pergament', 'klassisch', 'stern-hell', 'stern-dunkel'],
    ['Nachtwald', 'nachtlektuere', 'stern-dunkel', 'stern-hell'],
  ])('[REQ-183/AK-11] „%s“: passender Stern auf dem Feld und vergrößert', async (_n, design, soll, nicht) => {
    await (await einstellungen()).speichern('farbdesign', design);
    await starte({ karten: [karteAk7()], buecher: [WINTER] });
    await oeffneSeite();
    const g = await vergroessere(0);
    for (const html of [feld(0).outerHTML, g.outerHTML]) {
      expect(html).toContain(soll);
      expect(html).not.toContain(nicht);
    }
  });
});
