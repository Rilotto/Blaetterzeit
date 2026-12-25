/**
 * Akzeptanztests REQ-186 – Bingo: eine Karte je Jahr, nächstes Jahr vorbereiten, „Vergangene Jahre“.
 * Abgeleitet aus dem REQ-Text; Namen und Kennungen laut sprints/sprint-18/plan-0.18.6.md (Schnittstellen-Absprache).
 * Ganze App auf dem Standardspeicher (fake-indexeddb), gestellte Uhr, „Bewegungen reduzieren“ aktiv.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { anlegbareJahre, spielbar, type BingoFeld, type BingoKarte } from '@/domain/bingo';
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
async function rueckfrage(antwort: 'ja' | 'nein') {
  await da('[data-bingo-rueckfrage]');
  await tippe(q(`[data-bingo-rueckfrage] [data-rueckfrage-${antwort}]`));
  await weg('[data-bingo-rueckfrage]');
  await warte();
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

const ALLE = Array.from({ length: 25 }, (_, i) => i);
const jahre = () => qa('[data-bingo-jahr]', seite());
const jahreText = () => jahre().map((j) => worte(j));
const jahr = (n: number) => q(`[data-bingo-jahr="${n}"]`, seite());
const kartenJahr = () => q('[data-bingo-karte]', seite())?.getAttribute('data-bingo-karte');
const vergangene = () => q('[data-bingo-vergangene]', seite());
const liste = () => qa('[data-bingo-vergangen]');
const listenJahre = () => liste().map((e) => e.getAttribute('data-bingo-vergangen'));
async function zeigeJahr(n: number) {
  await tippe(jahr(n));
  await vi.waitFor(() => expect(kartenJahr()).toBe(String(n)), W);
  await warte();
}
async function oeffneVergangene() {
  await tippe(vergangene());
  await vi.waitFor(() => expect(liste().length).toBeGreaterThan(0), W);
  await warte();
}
/** Karte eines vergangenen Jahres; sie liegt je nach Umsetzung in der Seite oder in einem Fenster darüber. */
async function oeffneAlte(n: number) {
  await oeffneVergangene();
  const e = q(`[data-bingo-vergangen="${n}"]`)!;
  await tippe(q('button', e) ?? e);
  return vi.waitFor(() => {
    const k = qa(`[data-bingo-karte="${n}"]`).find((x) => !x.closest('[data-bingo-vergangen]'));
    expect(k, `Karte ${n}`).toBeTruthy();
    return k!;
  }, W);
}
const knoepfeAnlegen = ['[data-bingo-groesse]', '[data-bingo-rest-wuerfeln]', '[data-bingo-mischen]', '[data-bingo-starten]'];

describe('REQ-186 Anlegbare Jahre', () => {
  it.each([
    ['30.11.2027', new Date(2027, 10, 30, 23, 59, 59), [2027]],
    ['01.12.2027', new Date(2027, 11, 1, 0, 0, 0), [2027, 2028]],
    ['31.12.2027', new Date(2027, 11, 31, 23, 59, 59), [2027, 2028]],
    ['01.01.2028', new Date(2028, 0, 1, 0, 0, 0), [2028]],
  ])('[REQ-186/AK-1] anlegbareJahre am %s', (_n, heute, soll) => {
    expect(anlegbareJahre(heute)).toEqual(soll);
  });

  it('[REQ-186/AK-1] der Jahreswechsel folgt der Ortszeit des Geräts, nicht UTC', () => {
    vi.stubEnv('TZ', 'Pacific/Auckland');
    try {
      const [vorher, nachher] = [new Date(2027, 11, 31, 23, 30), new Date(2028, 0, 1, 0, 30)];
      expect(nachher.toISOString().slice(0, 4), 'in UTC noch 2027').toBe('2027');
      expect([vorher, nachher].map(anlegbareJahre)).toEqual([[2027, 2028], [2028]]);
      expect([vorher, nachher].map((d) => spielbar(karte({ jahr: 2028 }), d))).toEqual([false, true]);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('[REQ-186/AK-1] ohne Karten: am 30.11. nur 2027, am 01.12. 2027 und 2028 anlegbar', async () => {
    uhr(2027, 11, 30, 23, 30);
    await starte();
    await oeffneSeite();
    expect(jahre()).toEqual([]);
    expect(kartenJahr()).toBe('2027');
    uhr(2027, 12, 1, 0, 30);
    await neustart();
    await oeffneSeite();
    expect(jahre().map((j) => j.getAttribute('data-bingo-jahr'))).toEqual(['2027', '2028']);
    for (const n of [2027, 2028]) {
      await zeigeJahr(n);
      await fuelle(0, `Aufgabe für ${n}`);
      await vi.waitFor(async () => expect((await geladen(n))?.felder[0].text).toBe(`Aufgabe für ${n}`), W);
    }
    expect((await (await speicher()).alle()).map((k) => k.jahr).sort()).toEqual([2027, 2028]);
  });
});

describe('REQ-186 Umschalter im Dezember', () => {
  it('[REQ-186/AK-2] „2027 läuft | 2028 vorbereiten“; 2027 sichtbar und spielbar, „Neues Bingo“ für 2028, zurück unverändert', async () => {
    uhr(2027, 12, 5);
    const b = buch('Der Hafen', '2027-12-01');
    const k = karte({ geschafft: am('2027-02-02', [3]) });
    await starte({ karten: [k], buecher: [b] });
    await oeffneSeite();
    expect(jahreText()).toEqual(['2027 läuft', '2028 vorbereiten']);
    expect(jahr(2027)).toHaveAttribute('aria-pressed', 'true');
    expect([kartenJahr(), ueberschriften().includes('Bingo 2027')]).toEqual(['2027', true]);
    const vorher = texte();
    await zeigeJahr(2028);
    expect(ueberschriften()).toContain('Neues Bingo');
    expect(zustaende()).toEqual(Array(25).fill('leer'));
    await zeigeJahr(2027);
    expect(texte()).toEqual(vorher);
    expect(await geladen()).toEqual(k);
    await schaffe(0, b);
    await vi.waitFor(() => expect(feld(0)).toHaveAttribute('data-zustand', 'geschafft'), W);
  });

  it('[REQ-186/AK-2] am 30.11.2027 fehlt der Umschalter; ohne gestartete Karte steht links nur „2027“', async () => {
    uhr(2027, 11, 30);
    await starte({ karten: [karte()] });
    await oeffneSeite();
    expect(jahre()).toEqual([]);
    const s = await speicher();
    await s.loeschen(2027);
    await s.speichern(karte({ voll: 3, gestartet: false }));
    uhr(2027, 12, 5);
    await neustart();
    await oeffneSeite();
    expect(jahreText()).toEqual(['2027', '2028 vorbereiten']);
    expect(kartenJahr(), 'vorgewählt wie auf der Startseite').toBe('2027');
  });

  it('[REQ-186/AK-3] Karte 2028 gestartet: „2028 bereit“, „Spielbar ab 01.01.2028“, Felder nicht als geschafft markierbar', async () => {
    uhr(2027, 12, 5);
    const b = buch('Der Hafen', '2027-12-01');
    await starte({ karten: [karte(), karte({ jahr: 2028, gestartet: false })], buecher: [b] });
    await oeffneSeite();
    await zeigeJahr(2028);
    await tippe(q('[data-bingo-starten]', seite()));
    await rueckfrage('ja');
    await vi.waitFor(() => expect(jahreText()).toEqual(['2027 läuft', '2028 bereit']), W);
    expect(norm(seite().textContent)).toContain('Spielbar ab 01.01.2028');
    expect(ueberschriften()).toContain('Bingo 2028');
    await tippe(feld(0));
    await warte();
    const k = q('[data-bingo-geschafft]');
    if (k) expect(k).toBeDisabled();
    expect((await geladen(2028))?.felder.some((f) => f.geschafft)).toBe(false);
  });

  it('[REQ-186/AK-3] spielbar: gestartet und Kartenjahr begonnen', () => {
    const k = karte({ jahr: 2028 });
    expect(spielbar(k, new Date(2027, 11, 31, 23, 59, 59))).toBe(false);
    expect(spielbar(k, new Date(2028, 0, 1, 0, 0, 0))).toBe(true);
    expect(spielbar(karte({ jahr: 2028, gestartet: false }), new Date(2028, 0, 1))).toBe(false);
    expect(spielbar(karte({ jahr: 2027 }), new Date(2028, 0, 3)), 'Nachtragen').toBe(true);
  });
});

describe('REQ-186 Jahreswechsel', () => {
  it('[REQ-186/AK-4] gestartete Karte 2028 am 01.01.2028 spielbar, Umschalter weg, 2027 unter „Vergangene Jahre“', async () => {
    const b = buch('Erstes', '2028-01-01');
    uhr(2027, 12, 31, 23, 50);
    await starte({ karten: [karte(), karte({ jahr: 2028 })] });
    await (await buecher()).save(b);
    uhr(2028, 1, 1, 9);
    await neustart();
    await oeffneSeite();
    expect(jahre()).toEqual([]);
    expect(kartenJahr()).toBe('2028');
    expect(seite().textContent).not.toContain('Spielbar ab');
    await schaffe(0, b);
    await vi.waitFor(async () => expect((await geladen(2028))?.felder[0].geschafft?.datum).toBe('2028-01-01'), W);
    await oeffneVergangene();
    expect(listenJahre()).toEqual(['2027']);
  });

  it('[REQ-186/AK-4] Entwurf 2028 bleibt am 01.01.2028 erhalten und lässt sich weiter ausfüllen', async () => {
    uhr(2027, 12, 31);
    await starte({ karten: [karte({ jahr: 2028, voll: 3, gestartet: false })] });
    uhr(2028, 1, 1, 9);
    await neustart();
    await oeffneSeite();
    expect(texte().slice(0, 4)).toEqual(['Aufgabe 0', 'Aufgabe 1', 'Aufgabe 2', '']);
    await fuelle(3, 'Neu');
    await vi.waitFor(async () => expect((await geladen(2028))?.felder[3].text).toBe('Neu'), W);
  });
});

describe('REQ-186 „Vergangene Jahre“', () => {
  const AK6 = () => [
    karte({ jahr: 2026, geschafft: am('2026-02-02', [0, 1, 2, 3, 4]) }),
    karte({ jahr: 2027, geschafft: { ...am('2027-02-02', ALLE), 9: '2027-12-28' } }),
    // 18 Felder mit genau den Zeilen 1 und 2: Zeilen 3 bis 5 je mit Lücken, keine volle Spalte oder Diagonale
    karte({ jahr: 2028, geschafft: am('2028-05-05', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15, 17, 21, 22]) }),
  ];

  it('[REQ-186/AK-5] nur die Karte des laufenden Jahres: „Vergangene Jahre ›“ fehlt', async () => {
    await starte({ karten: [karte()] });
    await oeffneSeite();
    expect(vergangene()).toBeNull();
    expect(seite().textContent).not.toContain('Vergangene Jahre');
  });

  it.each<[string, BingoKarte[]]>([
    ['mit laufender Karte', [karte(), karte({ jahr: 2025 })]],
    ['ohne Karte im laufenden Jahr', [karte({ jahr: 2025 })]],
  ])('[REQ-186/AK-5] gestartete Karte eines früheren Jahres, %s: „Vergangene Jahre ›“ ist da', async (_n, karten) => {
    await starte({ karten });
    await oeffneSeite();
    await vi.waitFor(() => expect(norm(vergangene()?.textContent)).toBe('Vergangene Jahre ›'), W);
  });

  it('[REQ-186/AK-6] Liste: jüngstes Jahr zuerst, mit Mini-Karte, Feldern, Bingos bzw. „Ganze Karte am …“', async () => {
    uhr(2029, 2, 10);
    await starte({ karten: AK6() });
    await oeffneSeite();
    await oeffneVergangene();
    expect(listenJahre()).toEqual(['2028', '2027', '2026']);
    const t = liste().map(worte);
    for (const x of ['Bingo 2028', '18 von 25 Feldern']) expect(t[0]).toContain(x);
    expect(t[0]).toMatch(/(?<!\d)2 Bingos/);
    for (const x of ['Bingo 2027', '25 von 25 Feldern', 'Ganze Karte am 28.12.2027']) expect(t[1]).toContain(x);
    expect(t[2]).toContain('5 von 25 Feldern');
    expect(t[2]).toMatch(/(?<!\d)1 Bingo(?!s)/);
    expect(liste().map((e) => zustaende(e).filter((z) => z === 'geschafft').length), 'Mini-Karte').toEqual([18, 25, 5]);
  });

  it('[REQ-186/AK-7] „Bingo 2027“ öffnet die ganze Karte mit Stempel und Liste; Felder vergrößerbar, nichts gestaltbar; Zurück zur Liste', async () => {
    uhr(2029, 2, 10);
    await starte({ karten: AK6() });
    await oeffneSeite();
    const k = await oeffneAlte(2027);
    expect(zustaende(k)).toEqual(Array(25).fill('geschafft'));
    await vi.waitFor(() => expect(worte(q('[data-bingo-stempel="karte"]'))).toMatch(/^BINGO! ?28\.12\.2027$/), W);
    expect(eintraege()).toHaveLength(13);
    expect(eintraege().at(-1)).toMatch(/^Ganze Karte\W*Bingo am 28\.12\.2027$/);
    for (const s of knoepfeAnlegen) expect(q(s), s).toBeNull();
    const g = await vergroessere(0, k);
    expect(norm(g.textContent)).toContain('Titel 0');
    expect(q('[data-blatt-bingofeld]')).toBeNull();
    await androidZurueck();
    await weg('[data-bingo-gross]');
    await androidZurueck();
    await vi.waitFor(() => expect(listenJahre()).toEqual(['2028', '2027', '2026']), W);
  });

  it('[REQ-186/AK-8] 03.01.2028: Buch vom 31.12.2027 in der Karte 2027 nachtragen; ab 01.01.2028 kein Datum wählbar', async () => {
    uhr(2028, 1, 3);
    const [alt, neu] = [buch('Silvester', '2027-12-31'), buch('Neujahr', '2028-01-02')];
    await starte({ karten: [karte({ geschafft: am('2027-02-02', [3]) })], buecher: [alt, neu] });
    await oeffneSeite();
    const k = await oeffneAlte(2027);
    await vergroessere(0, k);
    await vi.waitFor(() => expect(qa('[data-bingo-buch]', gross()!).map((b) => b.getAttribute('data-bingo-buch'))).toEqual([alt.id]), W);
    expect(datumsfeld().value).toBe('2027-12-31');
    expect(datumsfeld().max).toBe('2027-12-31');
    await setzeDatum('2028-01-01');
    const ok = q('[data-bingo-geschafft]', gross()!)!;
    if (ok.matches(':disabled')) await setzeDatum('2027-12-31');
    await tippe(q('[data-bingo-geschafft]', gross()!));
    await weg('[data-bingo-gross]');
    await vi.waitFor(async () => expect((await geladen())?.felder[0].geschafft).toEqual({ buchId: alt.id, titel: 'Silvester', datum: '2027-12-31' }), W);
  });

  it('[REQ-186/AK-9] nie gestarteter Entwurf 2027 mit Bild: am 01.01.2028 samt Bild gelöscht, gestartete Karten unverändert', async () => {
    uhr(2027, 12, 31);
    const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC';
    const s = await speicher();
    const [weg27, bleibt26] = [await s.bildSpeichern(PNG), await s.bildSpeichern(PNG)];
    const entwurf = karte({ voll: 5, gestartet: false });
    entwurf.felder[0].deko = { art: 'bild', bildId: weg27 };
    const alt = karte({ jahr: 2026 });
    alt.felder[0].deko = { art: 'galerieSticker', bildId: bleibt26 };
    const neu = karte({ jahr: 2028, voll: 2, gestartet: false });
    await starte({ karten: [entwurf, alt, neu] });
    await warte(100);
    expect(await geladen(2027), 'am 31.12. noch da').toEqual(entwurf);

    uhr(2028, 1, 1, 0, 5);
    await neustart();
    // Schon das Öffnen der App räumt auf, nicht erst die Bingo-Seite.
    await vi.waitFor(async () => expect(await geladen(2027)).toBeUndefined(), W);
    await vi.waitFor(async () => expect((await (await speicher()).bildLaden(weg27)) ?? undefined).toBeUndefined(), W);
    expect(await (await speicher()).bildLaden(bleibt26)).toBe(PNG);
    expect([await geladen(2026), await geladen(2028)]).toEqual([alt, neu]);
    await oeffneSeite();
    await oeffneVergangene();
    expect(listenJahre()).toEqual(['2026']);
  });
});
