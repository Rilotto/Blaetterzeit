/**
 * Akzeptanztests REQ-192 – Charakterkarte ansehen: Inhalt, Lieblingsfigur, Bilder durchwischen und groß ansehen.
 * Abgeleitet aus dem REQ-Text; Kennungen laut sprints/sprint-18/plan-0.18.8.md. Oberfläche auf dem Standardspeicher.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType, CSSProperties } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import type { Beziehung, BuchRef, Figur, KartenBild, Ort, Szene } from '@/domain/figuren';
import type { Zitat } from '@/domain/zitat';
import { APP_VERSION } from '@/plattform/version';
import type { EinstellungSchluessel } from '@/storage';
import { farbVariablen } from '@/theme';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));
// Die Tests starten die Ansicht oft mehrmals neu.
vi.setConfig({ testTimeout: 20_000 });

// ============================================================ gemeinsamer Kopf Figuren & Orte (REQ-190 bis REQ-197)
type Komp = ComponentType<Record<string, unknown>>;
const W = { timeout: 4000 };
const norm = (t: string | null | undefined) => (t ?? '').replace(/[\s\u00a0\u00ad\u202f]+/g, ' ').trim();
/** Text mit Leerzeichen an Elementgrenzen („Alter“ + „21“ = „Alter 21“). */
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
const istKnopf = (e: Element) => e.matches('button, a, [role="button"]');
/** Das Antippbare zu einer Kennung: das Element selbst, die Schaltfläche darin bzw. darum. */
const knopf = (el: Element | null | undefined) => (!el || istKnopf(el) ? el : (q('button, a, [role="button"]', el) ?? el.closest('button, a, [role="button"]') ?? el));
async function tippe(el: Element | null | undefined, was = 'Element zum Antippen') {
  expect(el, was).toBeTruthy();
  await act(async () => {
    fireEvent.click(knopf(el)!);
    await new Promise((r) => setTimeout(r, 30));
  });
}
async function da(s: string, r: ParentNode = document) {
  await vi.waitFor(() => expect(q(s, r), s).not.toBeNull(), W);
  return q(s, r)!;
}
const weg = (s: string) => vi.waitFor(() => expect(q(s), `${s} geschlossen`).toBeNull(), W);
async function androidZurueck() {
  await warte(60);
  await act(async () => {
    window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
    await new Promise((r) => setTimeout(r, 60));
  });
}
/** Kleinste Elemente mit genau diesem Text. */
function textEls(text: string, root: ParentNode = document.body): HTMLElement[] {
  const k = qa('*', root).filter((e) => norm(e.textContent) === text);
  return k.filter((c) => !k.some((o) => o !== c && c.contains(o)));
}

// ------------------------------------------------------------------ Umgebung
let reduziert = true;
let naechstesBild: string | null = null;
const quelle = { scannen: async () => naechstesBild, galerie: async () => naechstesBild, galerieOriginal: async () => naechstesBild };
beforeEach(() => {
  reduziert = true;
  naechstesBild = null;
  nr = 0;
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('IDBKeyRange', IDBKeyRange);
  localStorage.clear();
  localStorage.setItem('blaetterzeit.einstellung.zuletztGeseheneVersion', APP_VERSION);
  vi.stubGlobal('matchMedia', (media: string) => ({
    media,
    matches: reduziert && /prefers-reduced-motion:\s*reduce/.test(media),
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  }));
});
afterEach(async () => {
  cleanup();
  // verspätetes popstate eines geschlossenen Blatts abwarten
  await new Promise((r) => setTimeout(r, 50));
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

// ------------------------------------------------------------------ Vorbereitete Daten
let nr = 0;
const buch = (titel: string, bandnummer?: number, f: Partial<Buch> = {}): Buch => ({
  id: crypto.randomUUID(),
  titel,
  nachname: 'Autorin',
  status: 'am_lesen',
  seitenanzahl: 500,
  ...(bandnummer === undefined ? {} : { bandnummer }),
  ...f,
});
const ref = (b: Buch): BuchRef => ({ buchId: b.id, ...(b.bandnummer === undefined ? {} : { band: b.bandnummer }), titel: b.titel });
const zeitpunkt = () => new Date(Date.UTC(2026, 0, 1, 12, 0, ++nr)).toISOString();
/** Kennung einer Karte im Test: „Mira Falkenrath“ → „mira-falkenrath“. */
const kid = (name: string) => name.toLowerCase().replace(/\s+/g, '-');
const figur = (name: string, b: Buch, f: Partial<Figur> = {}): Figur => ({
  id: kid(name),
  art: 'figur',
  buchId: b.id,
  angelegtAm: zeitpunkt(),
  name,
  erstes: ref(b),
  steckbrief: {},
  eigene: [],
  status: [],
  eigenschaften: [],
  bilder: [],
  ...f,
});
const ort = (name: string, b: Buch, f: Partial<Ort> = {}): Ort => ({
  id: kid(name),
  art: 'ort',
  buchId: b.id,
  angelegtAm: zeitpunkt(),
  name,
  erstes: ref(b),
  figurIds: [],
  szenen: [],
  bilder: [],
  ...f,
});
const szene = (titel: string, b: Buch, f: Partial<Szene> = {}): Szene => ({ id: kid(titel), titel, buch: ref(b), figurIds: [], bilder: [], ...f });
const beziehung = (von: Figur, zu: Figur, staende: [Buch, string, string?][], gegenseitig = true): Beziehung => ({
  id: `${von.id}--${zu.id}--${kid(staende[0][1])}`,
  vonId: von.id,
  zuId: zu.id,
  gegenseitig,
  staende: staende.map(([b, art, notiz]) => ({ ab: ref(b), art, ...(notiz ? { notiz } : {}) })),
});
const zitat = (text: string, b: Buch, f: Partial<Zitat> = {}): Zitat => ({ id: kid(text), buchId: b.id, text, angelegtAm: zeitpunkt(), ...f });
/** „Bilder“ sind nur unterscheidbare Data-URLs: ganzes Bild und Ausschnitt. */
const url = (name: string) => `data:image/png;base64,${btoa(name)}`;
const ganz = (name: string) => url(`ganz:${name}`);
const schnitt = (name: string) => url(`schnitt:${name}`);

const st = () => import('@/storage');
const figurenLager = async () => (await st()).createFigurenRepository();
const zitatLager = async () => (await st()).createZitatRepository();
const listenLager = async () => (await st()).createListenRepository();
const buchLager = async () => (await st()).createBookRepository();
const karteVon = async (id: string) => (await (await figurenLager()).alleKarten()).find((k) => k.id === id);
const figurVon = async (id: string) => (await karteVon(id)) as Figur | undefined;
/** Legt ganzes Bild und Ausschnitt ab. */
async function kartenBild(name: string): Promise<KartenBild> {
  const l = await figurenLager();
  return { id: await l.bildSpeichern(ganz(name)), ausschnittId: await l.bildSpeichern(schnitt(name)) };
}
interface Bestand {
  buecher?: Buch[];
  /** Name der Saga → ihre Bücher; Karten dieser Bücher (ohne eigene Angabe) gehören der Saga. */
  sagas?: Record<string, Buch[]>;
  karten?: (Figur | Ort)[];
  beziehungen?: Beziehung[];
  zitate?: Zitat[];
  einstellungen?: Partial<Record<EinstellungSchluessel, string>>;
}
/** Speichert den Bestand über die Schnittstellen; liefert die Kennungen der Sagas. */
async function lege(o: Bestand): Promise<Record<string, string>> {
  const [b, l, f, z] = [await buchLager(), await listenLager(), await figurenLager(), await zitatLager()];
  const e = (await st()).createEinstellungRepository();
  for (const x of o.buecher ?? []) await b.save(x);
  const sagaIds: Record<string, string> = {};
  for (const [name, drin] of Object.entries(o.sagas ?? {})) {
    const id = crypto.randomUUID();
    sagaIds[name] = id;
    await l.listeSpeichern({ id, art: 'saga', name });
    for (const x of drin) {
      if (!(await b.get(x.id))) await b.save(x);
      await l.zuordnen({ listeId: id, buchId: x.id });
    }
  }
  const sagaVon = (buchId: string) => Object.keys(sagaIds).sort().find((n) => o.sagas![n].some((x) => x.id === buchId));
  for (const k of o.karten ?? []) {
    const s = k.sagaId ?? (sagaVon(k.buchId) ? sagaIds[sagaVon(k.buchId)!] : undefined);
    await f.speichernKarte(s ? { ...k, sagaId: s } : k);
  }
  for (const x of o.beziehungen ?? []) await f.speichernBeziehung(x);
  for (const x of o.zitate ?? []) await z.speichern(x);
  for (const [k, w] of Object.entries(o.einstellungen ?? {})) await e.speichern(k as EinstellungSchluessel, w!);
  return sagaIds;
}

// ------------------------------------------------------------------ Ansichten
const huelle = { ...farbVariablen(), width: '390px' } as CSSProperties;
/** Startet neu (Module neu geladen, gleicher Speicher) und zeigt die Buchdetails im gewünschten Reiter. */
async function zeige(b: Buch, reiter: 'figuren' | 'notizbuch' | 'details' = 'figuren', onGeloescht?: () => void) {
  await warte(60);
  cleanup();
  vi.resetModules();
  const BD = (await import('@/views/BuchDetails')).default as unknown as Komp;
  render(
    <div data-testwurzel="" style={huelle}>
      <BD buchId={b.id} bildquelle={quelle} onZurueck={() => {}} onGeloescht={onGeloescht} />
    </div>,
  );
  await reiterOeffnen(reiter);
}
async function reiterOeffnen(reiter: string) {
  await tippe(await da(`[data-reiter="${reiter}"]`));
  await da(reiter === 'figuren' ? '[data-figuren-abschnitt="orte"]' : `[data-reiter-bereich="${reiter}"]`);
  await warte(80);
}

// ------------------------------------------------------------------ Übersicht und Karten
type Art = 'figur' | 'ort' | 'szene';
const abschnittVon = (a: 'figuren' | 'orte') => q(`[data-figuren-abschnitt="${a}"]`)!;
const kartenIn = (a: 'figuren' | 'orte') => qa('[data-karte]', abschnittVon(a));
/** Kennungen der Karten in der Übersicht, in Anzeigereihenfolge. */
const ids = (a: 'figuren' | 'orte' = 'figuren') => kartenIn(a).map((k) => k.getAttribute('data-karte'));
const inUebersicht = (id: string) => q(`[data-figuren-abschnitt] [data-karte="${id}"]`);
/** Oberste geöffnete Karte. */
const karte = () => qa('[data-kartenansicht]').at(-1)!;
const kartenText = () => worte(karte());
const teil = (a: string) => q(`[data-karte-abschnitt="${a}"]`, karte());
async function oeffne(id: string, art: Art = 'figur') {
  await tippe(inUebersicht(id), `Karte ${id} in der Übersicht`);
  await da(`[data-kartenansicht="${art}"]`);
  await warte(80);
  return karte();
}
async function schliesse() {
  await tippe(q('[data-karte-schliessen]', karte()));
  await weg('[data-kartenansicht]');
  await warte();
}
/** Karte, deren Name bzw. Titel gerade zu sehen ist. */
const offen = async (art: Art, name: string) => {
  await vi.waitFor(() => {
    expect(karte()?.getAttribute('data-kartenansicht')).toBe(art);
    expect(kartenText()).toContain(name);
  }, W);
  await warte();
};
/** Tippt auf einen Verweis mit diesem Text in einem Abschnitt der Karte. */
async function folge(abschnitt: string, text: string) {
  await tippe(textEls(text, teil(abschnitt)!)[0], `Verweis „${text}“`);
  await warte();
}
/** Alle Bildquellen (img, CSS-Hintergrund) im Element. */
const bilder = (el: Element) =>
  [el as HTMLElement, ...qa('*', el)].flatMap((e) => [e.getAttribute('src'), /url\(["']?(data:[^"')]+)/.exec(e.style.backgroundImage)?.[1]]).filter((s): s is string => !!s && s.startsWith('data:'));

// ------------------------------------------------------------------ Blätter
type BlattArt = 'figur' | 'ort' | 'szene' | 'beziehung';
const blatt = (a: BlattArt) => q(`[data-blatt-${a}]`)!;
/** Übersicht → Karte → Stift. */
async function aendere(id: string, art: 'figur' | 'ort' = 'figur') {
  await oeffne(id, art);
  await stift(art);
}
async function stift(art: BlattArt) {
  await tippe(q('[data-karte-stift]', karte()));
  await da(`[data-blatt-${art}]`);
  await warte(60);
}
const feld = (a: BlattArt, name: string) => {
  const e = q(`[data-feld="${name}"]`, blatt(a));
  return (e && !e.matches('input, textarea') ? q('input, textarea', e) : e) as HTMLInputElement | null;
};
async function schreibe(e: HTMLInputElement | null, wert: string, bestaetigen = false) {
  expect(e, 'Eingabefeld').not.toBeNull();
  await act(async () => {
    fireEvent.change(e!, { target: { value: wert } });
    await new Promise((r) => setTimeout(r, 10));
  });
  if (!bestaetigen) return;
  await act(async () => {
    fireEvent.keyDown(e!, { key: 'Enter', code: 'Enter' });
    if (e!.isConnected) fireEvent.blur(e!);
    await new Promise((r) => setTimeout(r, 20));
  });
}
const eintragen = (a: BlattArt, name: string, wert: string) => schreibe(feld(a, name), wert);
const imBlatt = (a: BlattArt, s: string) => q(s, blatt(a));
const druecke = async (a: BlattArt) => {
  await tippe(imBlatt(a, '[data-sichern]'));
  await warte(80);
};
async function sichere(a: BlattArt) {
  await druecke(a);
  await weg(`[data-blatt-${a}]`);
  await warte(80);
}
async function wische(ziel: () => HTMLElement, dx: number) {
  const o = { pointerId: 1, isPrimary: true, pointerType: 'touch', button: 0, clientY: 300 };
  await act(async () => void fireEvent.pointerDown(ziel(), { ...o, clientX: 250, buttons: 1 }));
  for (const t of [0.25, 0.5, 0.75, 1]) await act(async () => void fireEvent.pointerMove(ziel(), { ...o, clientX: 250 + dx * t, buttons: 1 }));
  await act(async () => void fireEvent.pointerUp(ziel(), { ...o, clientX: 250 + dx, buttons: 0 }));
  await warte(60);
}
/** Standfälle: Saga „Rabenkrone“ mit Band 1 bis 3. */
const baende = () => [buch('Rabenruf', 1), buch('Rabenflug', 2), buch('Rabenkrone', 3)] as const;
// ============================================================ Ende Kopf

const herz = () => knopf(q('[data-karte-herz]', karte()))!;
const gross = () => q('[data-bild-gross]');
const zaehler = () => norm(q('[data-bild-gross-zaehler]')?.textContent);
const zoom = () => Number(q('[data-bild-gross] [data-zoom], [data-bild-gross][data-zoom]')!.getAttribute('data-zoom'));
/** Fläche der Großansicht, auf der gewischt und getippt wird. */
const grossBild = () => q('[data-bild-gross] [data-zoom], [data-bild-gross][data-zoom]')!;
const aktivesBild = () => q('[data-karte-bild][data-aktiv="true"]', karte())!;
/** Nummer der hervorgehobenen Stelle und Anzahl der Stellen. */
const stelle = () => {
  const s = qa('[data-karte-seitenanzeige] > *', karte());
  return [s.findIndex((e) => e.getAttribute('aria-current') === 'true') + 1, s.length];
};
async function vierBilder() {
  const b = buch('Rabenruf');
  const namen = ['eins', 'zwei', 'drei', 'vier'];
  await lege({ buecher: [b], karten: [figur('Mira', b, { bilder: await Promise.all(namen.map(kartenBild)) })] });
  await zeige(b);
  await oeffne('mira');
}

describe('REQ-192 Karte', () => {
  it('[REQ-192/AK-1] Antippen öffnet die Karte als Blatt mit Herz, Stift und „✕“; „✕“ schließt sie', async () => {
    const b = buch('Rabenruf');
    await lege({ buecher: [b], karten: [figur('Mira', b)] });
    await zeige(b);
    const k = await oeffne('mira');
    expect(k.closest('[role="dialog"]') ?? q('[role="dialog"]', k)).not.toBeNull();
    for (const s of ['herz', 'stift', 'schliessen']) expect(knopf(q(`[data-karte-${s}]`, k))!.tagName, s).toBe('BUTTON');
    const scrollt = [k, ...qa('*', k)].concat(k.parentElement!).some((e) => /auto|scroll/.test(e.style.overflowY || e.style.overflow));
    expect(scrollt, 'scrollt nach unten').toBe(true);
    await schliesse();
  });

  it('[REQ-192/AK-1] Stift, „Sichern“: Die Karte zeigt den neuen Stand', async () => {
    const b = buch('Rabenruf');
    await lege({ buecher: [b], karten: [figur('Mira', b)] });
    await zeige(b);
    await aendere('mira');
    expect(feld('figur', 'name')).toHaveValue('Mira');
    await eintragen('figur', 'beinamen', 'Rabe');
    await sichere('figur');
    await offen('figur', 'Rabe');
  });

  it('[REQ-192/AK-2] nur Ausgefülltes: Name, „Alter 21“, „Erstes Auftreten Band 1“, sonst keine Überschrift und kein Feld', async () => {
    const [b1, b2] = baende();
    await lege({ sagas: { S: [b1, b2] }, karten: [figur('Mira', b1, { steckbrief: { alter: '21' } })] });
    await zeige(b1);
    await oeffne('mira');
    expect(kartenText()).toMatch(/Mira/);
    expect(kartenText()).toMatch(/Alter 21/);
    expect(kartenText()).toMatch(/Erstes Auftreten Band 1/);
    expect(kartenText()).not.toMatch(/Status|Eigenschaften|Beziehungen|Szenen|Orte|Zitate|Mein Eindruck|Wunschbesetzung|Geburtstag|Pronomen|undefined|null/);
    expect(qa('[data-karte-abschnitt]', karte()).map((e) => e.getAttribute('data-karte-abschnitt'))).toEqual(['steckbrief']);
    expect(qa('[data-karte-bild]', karte())).toHaveLength(0);
  });

  it('[REQ-192/AK-3] vollständige Karte zeigt alle Angaben ungekürzt', async () => {
    const b = buch('Rabenruf', 1);
    const lang = `Anfang ${'sehr viel Text '.repeat(150)}Ende.`;
    const steckbrief = { alter: '21', geburtstag: '3. Mai', pronomen: 'sie/ihr', spezies: 'Mensch', beruf: 'Kapitänin', zugehoerigkeit: 'Rabengarde', faehigkeiten: 'Windmagie', begleiter: 'Krähe Korax', aussehen: 'rotes Haar' };
    const m = figur('Mira', b, {
      beinamen: 'die Rabe, Falke',
      rolle: 'Hauptfigur',
      steckbrief,
      eigene: [{ name: 'Waffe', wert: 'Bogen' }],
      status: [{ ab: ref(b), wert: 'verschollen' }],
      eigenschaften: ['loyal', 'stur'],
      eindruck: lang,
      wunschbesetzung: 'Eine Schauspielerin',
      bilder: [await kartenBild('Mira')],
    });
    const r = figur('Ruben', b, { bilder: [await kartenBild('Ruben')] });
    const o = ort('Rabenturm', b, { figurIds: ['mira'], szenen: [szene('Sturm', b, { figurIds: ['mira'] })] });
    await lege({ sagas: { S: [b] }, karten: [m, r, o], beziehungen: [beziehung(m, r, [[b, 'Feinde', 'seit dem Brand']])], zitate: [zitat('Nie wieder.', b, { sprecher: 'Mira', figurId: 'mira', seite: 12 })] });
    await zeige(b);
    await oeffne('mira');
    const t = kartenText();
    for (const w of ['Mira', 'die Rabe, Falke', 'Hauptfigur', 'Erstes Auftreten Band 1', ...Object.values(steckbrief), 'Waffe Bogen', 'loyal', 'stur', norm(lang), 'Eine Schauspielerin']) expect(t, w.slice(0, 30)).toContain(w);
    expect(t).toMatch(/Status verschollen/i);
    expect(worte(teil('beziehungen'))).toMatch(/Ruben.*Feinde/);
    expect(worte(teil('beziehungen'))).toContain('seit dem Brand');
    await vi.waitFor(() => expect(bilder(teil('beziehungen')!)).toEqual([schnitt('Ruben')]), W);
    expect(worte(teil('szenen'))).toContain('Sturm');
    expect(worte(teil('orte'))).toContain('Rabenturm');
    expect(worte(teil('zitate'))).toMatch(/Nie wieder\..*Band 1, S\. 12/);
    expect(t).toMatch(/Mein Eindruck/i);
    expect(t).toMatch(/Wunschbesetzung/i);
  });

  it('[REQ-192/AK-4] Herz: sofort, vorn in allen Bänden, nach Neustart; erneut antippen hebt auf', async () => {
    const [b1, b2] = baende();
    await lege({ sagas: { S: [b1, b2] }, karten: [figur('Alma', b1, { rolle: 'Hauptfigur' }), figur('Mira', b1)] });
    await zeige(b1);
    expect(ids()).toEqual(['alma', 'mira']);
    await oeffne('mira');
    expect(herz()).toHaveAttribute('aria-pressed', 'false');
    await tippe(herz());
    expect(herz()).toHaveAttribute('aria-pressed', 'true');
    await schliesse();
    expect(ids()).toEqual(['mira', 'alma']);
    await zeige(b2);
    expect(ids()).toEqual(['mira', 'alma']);
    expect(inUebersicht('mira')).toHaveAttribute('data-liebling', 'true');
    expect(inUebersicht('alma')).not.toHaveAttribute('data-liebling', 'true');
    await oeffne('mira');
    await tippe(herz());
    expect(herz()).toHaveAttribute('aria-pressed', 'false');
    await zeige(b1);
    expect(ids()).toEqual(['alma', 'mira']);
    expect((await figurVon('mira'))?.liebling).toBeUndefined();
  });

  it('[REQ-192/AK-9] Verweise Mira → Ruben → Rabenturm, zweimal Zurück: Ruben, Mira; danach die Übersicht', async () => {
    const b = buch('Rabenruf');
    const [m, r] = [figur('Mira', b), figur('Ruben', b)];
    await lege({ buecher: [b], karten: [m, r, ort('Rabenturm', b, { figurIds: ['ruben'] })], beziehungen: [beziehung(m, r, [[b, 'Feinde']])] });
    await zeige(b);
    await oeffne('mira');
    await folge('beziehungen', 'Ruben');
    await offen('figur', 'Rabenturm');
    await folge('orte', 'Rabenturm');
    await offen('ort', 'Rabenturm');
    await androidZurueck();
    await offen('figur', 'Rabenturm');
    expect(textEls('Ruben', karte()).length).toBeGreaterThan(0);
    await androidZurueck();
    await offen('figur', 'Ruben');
    expect(kartenText()).not.toContain('Rabenturm');
    await androidZurueck();
    await weg('[data-kartenansicht]');
    expect(ids()).toEqual(['mira', 'ruben']);
  });

  it('[REQ-192/AK-9] „✕“ schließt alle Karten auf einmal', async () => {
    const b = buch('Rabenruf');
    const [m, r] = [figur('Mira', b), figur('Ruben', b)];
    await lege({ buecher: [b], karten: [m, r], beziehungen: [beziehung(m, r, [[b, 'Feinde']])] });
    await zeige(b);
    await oeffne('mira');
    await folge('beziehungen', 'Ruben');
    await offen('figur', 'Ruben');
    await schliesse();
    expect(ids()).toEqual(['mira', 'ruben']);
  });

  it('[REQ-192/AK-10] Spoilerschutz: Band 1 „lebt“ ohne Szene und Zitat, Band 2 „verschollen“ mit beiden', async () => {
    const [b1, b2] = baende();
    const m = figur('Mira', b1, { status: [{ ab: ref(b1), wert: 'lebt' }, { ab: ref(b2), wert: 'verschollen' }] });
    const o = ort('Rabenturm', b1, { szenen: [szene('Sturm', b2, { figurIds: ['mira'] })] });
    await lege({ sagas: { S: [b1, b2] }, karten: [m, o], zitate: [zitat('Nie wieder.', b2, { sprecher: 'Mira', figurId: 'mira' })] });
    await zeige(b1);
    await oeffne('mira');
    expect(kartenText()).toMatch(/lebt/i);
    expect(kartenText()).not.toMatch(/verschollen|Sturm|Nie wieder/i);
    expect(teil('szenen')).toBeNull();
    expect(teil('zitate')).toBeNull();
    await zeige(b2);
    await oeffne('mira');
    expect(kartenText()).toMatch(/verschollen/i);
    expect(worte(teil('szenen'))).toContain('Sturm');
    expect(worte(teil('zitate'))).toContain('Nie wieder.');
  });
});

describe('REQ-192 Bilder', () => {
  it('[REQ-192/AK-5] nach links wischen: vom Hauptfoto zum zweiten von vier Bildern; ein einzelnes Bild ohne Seitenanzeige', async () => {
    await vierBilder();
    await vi.waitFor(() => expect(bilder(aktivesBild())).toEqual([schnitt('eins')]), W);
    expect(stelle()).toEqual([1, 4]);
    await wische(aktivesBild, -160);
    await vi.waitFor(() => expect(bilder(aktivesBild())).toEqual([schnitt('zwei')]), W);
    expect(stelle()).toEqual([2, 4]);
    expect(gross(), 'Wischen öffnet die Großansicht nicht').toBeNull();
    const b = buch('Solo');
    await lege({ buecher: [b], karten: [figur('Lina', b, { bilder: [await kartenBild('Lina')] })] });
    await zeige(b);
    await oeffne('lina');
    expect(q('[data-karte-seitenanzeige]', karte())).toBeNull();
  });

  it('[REQ-192/AK-6] Großansicht zeigt das ganze zweite Bild mit „2 von 4“, nach Wischen das dritte; am Ende kein fünftes', async () => {
    await vierBilder();
    await wische(aktivesBild, -160);
    await tippe(aktivesBild());
    await da('[data-bild-gross]');
    await vi.waitFor(() => expect(bilder(grossBild())).toEqual([ganz('zwei')]), W);
    expect(zaehler()).toBe('2 von 4');
    expect(worte(gross())).toContain('Mira');
    await wische(grossBild, -200);
    await vi.waitFor(() => expect(bilder(grossBild())).toEqual([ganz('drei')]), W);
    expect(zaehler()).toBe('3 von 4');
    await wische(grossBild, -200);
    await wische(grossBild, -200);
    expect(zaehler()).toBe('4 von 4');
    await wische(grossBild, 200);
    expect(zaehler()).toBe('3 von 4');
  });

  it('[REQ-192/AK-7] Doppeltipp vergrößert und zeigt danach wieder das ganze Bild; zwei Finger spreizen vergrößert', async () => {
    await vierBilder();
    await tippe(aktivesBild());
    await da('[data-bild-gross]');
    await warte(400);
    const o = { isPrimary: true, pointerType: 'touch', button: 0, clientX: 180, clientY: 300 };
    const doppelt = async () => {
      await act(async () => {
        for (let i = 0; i < 2; i++) {
          fireEvent.pointerDown(grossBild(), { ...o, pointerId: 7, buttons: 1 });
          fireEvent.pointerUp(grossBild(), { ...o, pointerId: 7, buttons: 0 });
          fireEvent.click(grossBild(), { clientX: 180, clientY: 300, detail: i + 1 });
          await new Promise((r) => setTimeout(r, 60));
        }
        fireEvent.doubleClick(grossBild(), { clientX: 180, clientY: 300 });
      });
      await warte(450);
    };
    expect(zoom()).toBe(1);
    await doppelt();
    expect(zoom()).toBeGreaterThan(1.5);
    // Vergrößert verschiebt ein Finger das Bild, statt zu blättern.
    await wische(grossBild, -60);
    expect(zaehler()).toBe('1 von 4');
    await doppelt();
    expect(zoom()).toBe(1);
    await act(async () => {
      fireEvent.pointerDown(grossBild(), { ...o, pointerId: 1, clientX: 150, buttons: 1 });
      fireEvent.pointerDown(grossBild(), { ...o, pointerId: 2, isPrimary: false, clientX: 210, buttons: 1 });
    });
    await act(async () => void fireEvent.pointerMove(grossBild(), { ...o, pointerId: 2, isPrimary: false, clientX: 330, buttons: 1 }));
    await act(async () => {
      fireEvent.pointerUp(grossBild(), { ...o, pointerId: 2, isPrimary: false, clientX: 330, buttons: 0 });
      fireEvent.pointerUp(grossBild(), { ...o, pointerId: 1, clientX: 150, buttons: 0 });
    });
    expect(zoom()).toBeGreaterThan(1.5);
  });

  it.each(['✕', 'Android-Zurück'])('[REQ-192/AK-8] %s schließt nur die Großansicht', async (wie) => {
    await vierBilder();
    await tippe(aktivesBild());
    await da('[data-bild-gross]');
    await warte(400);
    if (wie === '✕') await tippe(within(gross()!).getByRole('button', { name: 'Schließen' }));
    else await androidZurueck();
    await weg('[data-bild-gross]');
    await offen('figur', 'Mira');
  });
});
