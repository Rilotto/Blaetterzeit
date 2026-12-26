/**
 * Akzeptanztests REQ-190 – Reiter „Figuren & Orte“: Übersicht, sagaweite Karten, Spoilerschutz.
 * Abgeleitet aus dem REQ-Text; Kennungen laut sprints/sprint-18/plan-0.18.8.md. Oberfläche auf dem Standardspeicher.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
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
const figurMitName = async (name: string) => (await (await figurenLager()).alleKarten()).find((k): k is Figur => k.art === 'figur' && k.name === name);
const bilderIds = async () => (await (await figurenLager()).bildListe()).sort();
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
async function starteApp() {
  await warte(60);
  cleanup();
  vi.resetModules();
  const App = (await import('@/App')).default as unknown as Komp;
  render(<App bildquelle={quelle} />);
  await screen.findByRole('navigation', { name: 'Hauptnavigation' }, W);
  await warte(100);
}
/** Geöffnete Liste (Saga) wie über die Listenübersicht. */
async function zeigeSaga(sagaId: string) {
  await warte(60);
  cleanup();
  vi.resetModules();
  const LN = (await import('@/listen/ListenNavigation')).default as unknown as Komp;
  render(
    <div data-testwurzel="" style={huelle}>
      <LN start={{ art: 'liste', listeId: sagaId }} onZurueck={() => {}} />
    </div>,
  );
  await da('[data-geoeffnete-liste]');
  await warte(60);
}
/** Blatt „Bücher auswählen“ der Saga: schaltet die genannten Bücher um und sichert. */
async function sagaUmschalten(sagaId: string, ...buecher: Buch[]) {
  await zeigeSaga(sagaId);
  await tippe(screen.getByRole('button', { name: 'Bücher auswählen' }));
  for (const b of buecher) await tippe(await da(`[data-buch-auswahl="${b.id}"]`));
  await tippe(q('[data-blatt-sichern="buecher-waehlen"]'));
  await weg('[data-blatt-buecher-waehlen]');
  await warte(150);
}
async function sagaLoeschen(sagaId: string) {
  await zeigeSaga(sagaId);
  await tippe(q('[data-liste-stift]'));
  await tippe(await da('[data-liste-loeschen]'));
  await tippe(await da('[data-loeschen-bestaetigen]'));
  await warte(150);
}
async function buchLoeschen(b: Buch) {
  const fertig = vi.fn();
  await zeige(b, 'details', fertig);
  await tippe(await da('[data-buch-loeschen]'));
  await tippe(await da('[data-buch-loeschen-bestaetigen]'));
  await vi.waitFor(() => expect(fertig).toHaveBeenCalled(), W);
  await warte(100);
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
/** Alle Bildquellen (img, CSS-Hintergrund) im Element. */
const bilder = (el: Element) =>
  [el as HTMLElement, ...qa('*', el)].flatMap((e) => [e.getAttribute('src'), /url\(["']?(data:[^"')]+)/.exec(e.style.backgroundImage)?.[1]]).filter((s): s is string => !!s && s.startsWith('data:'));

// ------------------------------------------------------------------ Blätter
type BlattArt = 'figur' | 'ort' | 'szene' | 'beziehung';
const blatt = (a: BlattArt) => q(`[data-blatt-${a}]`)!;
async function neu(a: 'figur' | 'ort') {
  await tippe(q(`[data-karte-neu="${a}"]`, abschnittVon(a === 'figur' ? 'figuren' : 'orte')));
  await da(`[data-blatt-${a}]`);
  await warte();
}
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
/** Standfälle: Saga „Rabenkrone“ mit Band 1 bis 3. */
const baende = () => [buch('Rabenruf', 1), buch('Rabenflug', 2), buch('Rabenkrone', 3)] as const;
// ============================================================ Ende Kopf

const RUBEN_TEXT = 'Ruben';

describe('REQ-190 Übersicht', () => {
  it('[REQ-190/AK-1] ohne Karten: „Figuren“ und „Orte“ je mit „+“ und gestricheltem Feld, kein Platzhalter', async () => {
    const b = buch('Rabenruf');
    await lege({ buecher: [b] });
    await zeige(b);
    expect(q('[data-reiter-bereich="figuren"]')!.textContent).not.toContain('under construction');
    for (const [a, titel, f] of [['figuren', 'Figuren', '+ Figur'], ['orte', 'Orte', '+ Ort']] as const) {
      const s = abschnittVon(a);
      expect(within(s).getByRole('heading', { name: titel })).toBeInTheDocument();
      expect(kartenIn(a)).toHaveLength(0);
      const neue = qa('[data-karte-neu]', s);
      expect(neue.length, '„+“ und gestricheltes Feld').toBe(2);
      expect(neue.filter((n) => norm(n.textContent) === f)).toHaveLength(1);
    }
  });

  it.each([
    ['figur', 0],
    ['figur', 1],
    ['ort', 0],
    ['ort', 1],
  ] as const)('[REQ-190/AK-1] „+“ und Feld öffnen beide das Blatt zum Anlegen (%s, %i)', async (a, i) => {
    const b = buch('Rabenruf');
    await lege({ buecher: [b] });
    await zeige(b);
    await tippe(qa(`[data-karte-neu="${a}"]`)[i]);
    expect(await da(`[data-blatt-${a}]`)).toBeInTheDocument();
  });

  it('[REQ-190/AK-2] vier Figuren und drei Orte im Raster, Name darunter, Ausschnitt statt ganzem Bild, „Lina“ mit „L“, Feld am Ende', async () => {
    const b = buch('Rabenruf');
    const namen = ['Mira', 'Ruben', 'Otmar'];
    const karten: (Figur | Ort)[] = [];
    for (const n of namen) karten.push(figur(n, b, { bilder: [await kartenBild(n)] }));
    karten.push(figur('Lina', b));
    for (const n of ['Rabenturm', 'Hafen', 'Moor']) karten.push(ort(n, b, { bilder: [await kartenBild(n)] }));
    await lege({ buecher: [b], karten });
    await zeige(b);
    expect(ids('figuren')).toEqual(['mira', 'ruben', 'otmar', 'lina']);
    expect(ids('orte')).toEqual(['rabenturm', 'hafen', 'moor']);
    for (const n of namen) {
      expect(worte(inUebersicht(kid(n)))).toContain(n);
      await vi.waitFor(() => expect(bilder(inUebersicht(kid(n))!)).toEqual([schnitt(n)]), W);
    }
    expect(bilder(inUebersicht('lina')!)).toEqual([]);
    expect(worte(inUebersicht('lina'))).toBe('L Lina');
    expect(textEls('L', inUebersicht('lina')!)).toHaveLength(1);
    for (const [a, spalten] of [['figuren', 3], ['orte', 2]] as const) {
      const letzte = qa('[data-karte], [data-karte-neu]', abschnittVon(a)).at(-1)!;
      expect(norm(letzte.textContent)).toBe(a === 'figuren' ? '+ Figur' : '+ Ort');
      let raster: HTMLElement | null = kartenIn(a)[0];
      while (raster && !raster.style.gridTemplateColumns) raster = raster.parentElement;
      expect(raster?.style.gridTemplateColumns, a).toMatch(new RegExp(`repeat\\(${spalten},`));
    }
  });

  it('[REQ-190/AK-3] Reihenfolge: Lieblingsfiguren, Hauptfiguren, übrige, jeweils nach Anlegen', async () => {
    const b = buch('Rabenruf');
    const karten = [
      figur('A', b, { rolle: 'Nebenfigur' }),
      figur('B', b, { rolle: 'Hauptfigur' }),
      figur('C', b, { liebling: true }),
      figur('D', b, { rolle: 'Hauptfigur', liebling: true }),
      figur('E', b, { rolle: 'Hauptfigur' }),
    ];
    await lege({ buecher: [b], karten: [...karten].reverse() });
    await zeige(b);
    expect(ids()).toEqual(['c', 'd', 'b', 'e', 'a']);
    expect(kartenIn('figuren').filter((k) => k.getAttribute('data-liebling') === 'true').map((k) => k.getAttribute('data-karte'))).toEqual(['c', 'd']);
  });
});

describe('REQ-190 Zugehörigkeit zur Saga', () => {
  it('[REQ-190/AK-4] in Band 1 angelegt, in Band 2 umbenannt: beide Bände zeigen dieselbe Karte, auch nach Neustart', async () => {
    const [b1, b2] = baende();
    await lege({ sagas: { Rabenkrone: [b1, b2] } });
    await zeige(b1);
    await neu('figur');
    await eintragen('figur', 'name', 'Mira');
    await sichere('figur');
    await zeige(b2);
    expect(kartenIn('figuren')).toHaveLength(1);
    const id = ids()[0]!;
    await aendere(id);
    await eintragen('figur', 'name', 'Mira Aster');
    await sichere('figur');
    for (const b of [b1, b2, b1]) {
      await zeige(b);
      expect(ids()).toEqual([id]);
      expect(worte(inUebersicht(id))).toContain('Mira Aster');
    }
  });

  it('[REQ-190/AK-5] Buch in „Zeta“ und „Alpha“: zeigt beide, neue Figur nur in „Alpha“', async () => {
    const [mitte, z, a] = [buch('Mitte'), buch('Nur Zeta'), buch('Nur Alpha')];
    await lege({ sagas: { Zeta: [mitte, z], Alpha: [mitte, a] }, karten: [figur('Zora', z), figur('Alma', a)] });
    await zeige(mitte);
    expect(ids()).toEqual(['zora', 'alma']);
    await neu('figur');
    await eintragen('figur', 'name', 'Neue');
    await sichere('figur');
    const id = (await figurMitName('Neue'))!.id;
    expect(ids()).toEqual(['zora', 'alma', id]);
    await zeige(a);
    expect(ids()).toEqual(['alma', id]);
    await zeige(z);
    expect(ids()).toEqual(['zora']);
  });

  it('[REQ-190/AK-6] Buch ohne Saga kommt über „Bücher auswählen“ in eine Saga: „Mira“ erscheint auch in Band 2', async () => {
    const [b1, b2] = baende();
    const { S } = await lege({ buecher: [b1], sagas: { S: [b2] }, karten: [figur('Mira', b1)] });
    await zeige(b2);
    expect(ids()).toEqual([]);
    await sagaUmschalten(S, b1);
    for (const b of [b2, b1]) {
      await zeige(b);
      expect(ids()).toEqual(['mira']);
    }
  });

  it('[REQ-190/AK-6] dasselbe über die Buchdetails („+ Zu einer Saga hinzufügen“)', async () => {
    const [b1, b2] = baende();
    const { S } = await lege({ buecher: [b1], sagas: { S: [b2] }, karten: [figur('Mira', b1), ort('Rabenturm', b1)] });
    await zeige(b1, 'details');
    await tippe(textEls('+ Zu einer Saga hinzufügen')[0]);
    await tippe(await da(`[data-blatt-liste="saga"] [data-haekchen="${S}"]`));
    await tippe(q('[data-blatt-sichern="liste"]'));
    await weg('[data-blatt-liste]');
    await warte(150);
    await zeige(b2);
    expect(ids()).toEqual(['mira']);
    expect(ids('orte')).toEqual(['rabenturm']);
  });

  /** „Mira“ mit allem, was verloren gehen könnte. */
  async function volleMira(b: Buch) {
    return figur('Mira', b, {
      beinamen: 'Rabe',
      rolle: 'Hauptfigur',
      liebling: true,
      steckbrief: { alter: '21' },
      eigene: [{ name: 'Waffe', wert: 'Bogen' }],
      status: [{ ab: ref(b), wert: 'lebt' }],
      eigenschaften: ['stur'],
      eindruck: 'Großartig',
      bilder: [await kartenBild('Mira1'), await kartenBild('Mira2')],
    });
  }
  const ohneZuhause = (f: Figur | undefined) => ({ ...f, buchId: undefined, sagaId: undefined });

  it('[REQ-190/AK-7] Band 1 aus der Saga genommen: Band 2 zeigt „Mira“ vollständig, das herausgenommene Buch nicht mehr', async () => {
    const [b1, b2] = baende();
    const mira = await volleMira(b1);
    const { S } = await lege({ sagas: { S: [b1, b2] }, karten: [mira] });
    const vorher = await bilderIds();
    await sagaUmschalten(S, b1);
    await zeige(b2);
    expect(ids()).toEqual(['mira']);
    await vi.waitFor(() => expect(bilder(inUebersicht('mira')!)).toEqual([schnitt('Mira1')]), W);
    expect(ohneZuhause(await figurVon('mira'))).toEqual(ohneZuhause(mira));
    expect(await bilderIds()).toEqual(vorher);
    await zeige(b1);
    expect(ids()).toEqual([]);
  });

  it('[REQ-190/AK-7] Band 1 gelöscht: Band 2 zeigt „Mira“ vollständig, Erstes Auftreten weiter „Band 1“, auch nach App-Start', async () => {
    const [b1, b2] = baende();
    const mira = await volleMira(b1);
    await lege({ sagas: { S: [b1, b2] }, karten: [mira] });
    const vorher = await bilderIds();
    await buchLoeschen(b1);
    await starteApp(); // Abgleich und Aufräumen beim Start dürfen nichts entfernen
    await zeige(b2);
    expect(ids()).toEqual(['mira']);
    expect(ohneZuhause(await figurVon('mira'))).toEqual(ohneZuhause(mira));
    expect(await bilderIds()).toEqual(vorher);
    await oeffne('mira');
    expect(kartenText()).toMatch(/Erstes Auftreten Band 1\b/);
  });

  it('[REQ-190/AK-8] Saga gelöscht: Band 1 zeigt nur „Mira“, Band 2 nur „Otmar“, mit Angaben und Bildern', async () => {
    const [b1, b2] = baende();
    const mira = await volleMira(b1);
    const { S } = await lege({ sagas: { S: [b1, b2] }, karten: [mira, figur('Otmar', b2, { bilder: [await kartenBild('Otmar')] })] });
    const vorher = await bilderIds();
    await sagaLoeschen(S);
    await zeige(b1);
    expect(ids()).toEqual(['mira']);
    expect(ohneZuhause(await figurVon('mira'))).toEqual(ohneZuhause(mira));
    await zeige(b2);
    expect(ids()).toEqual(['otmar']);
    expect(await bilderIds()).toEqual(vorher);
  });

  it.each(['zusammen', 'nacheinander'])('[REQ-190/AK-8] beide Bücher %s herausgenommen: jedes behält die Karte seines Ersten Auftretens', async (wie) => {
    const [b1, b2] = baende();
    const { S } = await lege({ sagas: { S: [b1, b2] }, karten: [figur('Mira', b1), figur('Otmar', b2)] });
    if (wie === 'zusammen') await sagaUmschalten(S, b1, b2);
    else {
      await sagaUmschalten(S, b1);
      await sagaUmschalten(S, b2);
    }
    await zeige(b1);
    expect(ids()).toEqual(['mira']);
    await zeige(b2);
    expect(ids()).toEqual(['otmar']);
  });

  it('[REQ-190/AK-8] Band 1 vorher gelöscht, dann die Saga: Band 2 zeigt beide', async () => {
    const [b1, b2] = baende();
    const { S } = await lege({ sagas: { S: [b1, b2] }, karten: [figur('Mira', b1), figur('Otmar', b2)] });
    await buchLoeschen(b1);
    await sagaLoeschen(S);
    await zeige(b2);
    expect(ids()).toEqual(['mira', 'otmar']);
  });

  it('[REQ-190/AK-9] letztes Buch der Saga gelöscht, danach ein anderes aufgenommen: „Mira“ ist wieder da', async () => {
    const [b1, b2] = baende();
    const { S } = await lege({ buecher: [b2], sagas: { S: [b1] }, karten: [figur('Mira', b1, { bilder: [await kartenBild('Mira')] })] });
    await buchLoeschen(b1);
    await starteApp();
    expect(await figurVon('mira'), 'Karte nach dem Löschen noch gespeichert').toBeDefined();
    await sagaUmschalten(S, b2);
    await zeige(b2);
    expect(ids()).toEqual(['mira']);
    await vi.waitFor(() => expect(bilder(inUebersicht('mira')!)).toEqual([schnitt('Mira')]), W);
  });

  it('[REQ-190/AK-9] Spoilerschutz bleibt: „Mira“ aus gelöschtem Band 2 fehlt im neu aufgenommenen Band 1', async () => {
    const [b1, b2] = baende();
    const { S } = await lege({ buecher: [b1], sagas: { S: [b2] }, karten: [figur('Mira', b2)] });
    await buchLoeschen(b2);
    await sagaUmschalten(S, b1);
    await zeige(b1);
    expect(ids()).toEqual([]);
    expect(await figurVon('mira')).toBeDefined();
  });

  it('[REQ-190/AK-10] Buch ohne Saga gelöscht: seine Karten, Beziehungen und Bilder sind weg, andere unverändert', async () => {
    const [b1, b2] = baende();
    const allein = buch('Allein');
    const [m, r] = [figur('Mira', allein, { bilder: [await kartenBild('Mira')] }), figur('Ruben', allein)];
    const o = ort('Rabenturm', allein, { bilder: [await kartenBild('Turm')], szenen: [szene('Geständnis', allein, { bilder: [await kartenBild('Szene')], figurIds: ['mira'] })] });
    await lege({ buecher: [allein], karten: [m, r, o], beziehungen: [beziehung(m, r, [[allein, 'Feinde']])] });
    const fremd = [await kartenBild('Fremd'), await kartenBild('Buch')];
    const zweites = buch('Zweites');
    const [f1, f2] = [figur('Alma', b1, { bilder: [fremd[0]] }), figur('Bruno', b1)];
    await lege({ buecher: [zweites], sagas: { S: [b1, b2] }, karten: [f1, f2, figur('Zoe', zweites, { bilder: [fremd[1]] })], beziehungen: [beziehung(f1, f2, [[b1, 'Freunde']])] });
    await buchLoeschen(allein);
    const l = await figurenLager();
    expect((await l.alleKarten()).map((k) => k.id).sort()).toEqual(['alma', 'bruno', 'zoe']);
    expect((await l.alleBeziehungen()).map((b) => b.id)).toEqual(['alma--bruno--freunde']);
    expect(await bilderIds()).toEqual(fremd.flatMap((x) => [x.id, x.ausschnittId]).sort());
  });
});

describe('REQ-190 Spoilerschutz', () => {
  it('[REQ-190/AK-11] „Ruben“ ab Band 2,5: fehlt in 1 und 2, erscheint in 2,5 und 3', async () => {
    const [b1, b2, b3] = baende();
    const b25 = buch('Zwischenspiel', 2.5);
    await lege({ sagas: { S: [b3, b1, b25, b2] }, karten: [figur('Mira', b1), figur('Ruben', b25)] });
    for (const [b, soll] of [[b1, ['mira']], [b2, ['mira']], [b25, ['mira', 'ruben']], [b3, ['mira', 'ruben']]] as const) {
      await zeige(b);
      expect(ids(), `Band ${b.bandnummer}`).toEqual(soll);
    }
    await oeffne('ruben');
    expect(kartenText()).toMatch(/Erstes Auftreten Band 2,5/);
  });

  it('[REQ-190/AK-11] Band 10 kommt nach Band 9 (Zahl, nicht Text)', async () => {
    const [b9, b10] = [buch('Neun', 9), buch('Zehn', 10)];
    await lege({ sagas: { S: [b9, b10] }, karten: [figur('Mira', b9), figur('Ruben', b10)] });
    await zeige(b9);
    expect(ids()).toEqual(['mira']);
    await zeige(b10);
    expect(ids()).toEqual(['mira', 'ruben']);
  });

  it('[REQ-190/AK-11] in Band 1 und 2 auch nicht in Beziehungen, „Figuren hier“, Szenen und Vorschlägen; in Band 2,5 schon', async () => {
    const [b1, b2] = baende();
    const b25 = buch('Zwischenspiel', 2.5);
    const [m, r] = [figur('Mira', b1), figur('Ruben', b25)];
    const o = ort('Rabenturm', b1, { figurIds: ['mira', 'ruben'], szenen: [szene('Sturm', b1, { figurIds: ['mira', 'ruben'] })] });
    await lege({ sagas: { S: [b1, b2, b25] }, karten: [m, r, o], beziehungen: [beziehung(m, r, [[b1, 'Feinde']])] });
    for (const [b, sichtbar] of [[b1, false], [b2, false], [b25, true]] as const) {
      await zeige(b);
      await oeffne('mira');
      expect(teil('beziehungen') !== null, 'Beziehung').toBe(sichtbar);
      await schliesse();
      await oeffne('rabenturm', 'ort');
      expect(worte(teil('figuren')).includes(RUBEN_TEXT)).toBe(sichtbar);
      expect(worte(teil('figuren'))).toContain('Mira');
      await tippe(q('[data-szene="sturm"]', karte()));
      await offen('szene', 'Sturm');
      expect(kartenText().includes(RUBEN_TEXT)).toBe(sichtbar);
      await schliesse();
      // Auswahl der Figuren im Blatt und Vorschläge bei „Wer sagt es?“
      await neu('ort');
      expect(imBlatt('ort', '[data-figur-wahl="mira"]')).not.toBeNull();
      expect(imBlatt('ort', '[data-figur-wahl="ruben"]') !== null, 'Auswahl').toBe(sichtbar);
      await zeige(b, 'notizbuch');
      await tippe(q('[data-zitat-hinzufuegen]'));
      await schreibe(q<HTMLInputElement>('[data-zitat-feld="sprecher"]'), 'Rub');
      expect(q('[data-figur-vorschlag="ruben"]') !== null, 'Vorschlag').toBe(sichtbar);
    }
  });

  it('[REQ-190/AK-12] „Ruben“ aus „Nebelbuch“ ohne Bandnummer: in Band 1 sichtbar, Erstes Auftreten „Nebelbuch“', async () => {
    const [b1] = baende();
    const nebel = buch('Nebelbuch');
    await lege({ sagas: { S: [b1, nebel] }, karten: [figur('Ruben', nebel)] });
    await zeige(b1);
    expect(ids()).toEqual(['ruben']);
    await oeffne('ruben');
    expect(kartenText()).toMatch(/Erstes Auftreten Nebelbuch/);
    expect(kartenText()).not.toMatch(/Band/);
  });

  it('[REQ-190/AK-12] umgekehrt: das geöffnete Buch hat keine Bandnummer, die Figur stammt aus Band 3 – sichtbar mit Buchtitel', async () => {
    const [, , b3] = baende();
    const nebel = buch('Nebelbuch');
    await lege({ sagas: { S: [nebel, b3] }, karten: [figur('Ruben', b3)] });
    await zeige(nebel);
    expect(ids()).toEqual(['ruben']);
    await oeffne('ruben');
    expect(kartenText()).toMatch(/Erstes Auftreten Rabenkrone/);
  });

  it('[REQ-190/AK-13] Band 2 gelöscht: „Ruben“ fehlt in Band 1 und erscheint in Band 3 mit „Band 2“', async () => {
    const [b1, b2, b3] = baende();
    await lege({ sagas: { S: [b1, b2, b3] }, karten: [figur('Ruben', b2)] });
    await buchLoeschen(b2);
    await zeige(b1);
    expect(ids()).toEqual([]);
    await zeige(b3);
    expect(ids()).toEqual(['ruben']);
    await oeffne('ruben');
    expect(kartenText()).toMatch(/Erstes Auftreten Band 2\b/);
  });

  it('[REQ-190/AK-13] Bandnummer vor dem Löschen geändert (2 → 3): es gilt der letzte Stand des Buches', async () => {
    const [b1, b2] = baende();
    const b4 = buch('Finale', 4);
    await lege({ sagas: { S: [b1, b2, b4] }, karten: [figur('Ruben', b2)] });
    await (await buchLager()).save({ ...b2, bandnummer: 3 });
    await buchLoeschen(b2);
    await zeige(b4);
    await oeffne('ruben');
    expect(kartenText()).toMatch(/Erstes Auftreten Band 3\b/);
  });
});
