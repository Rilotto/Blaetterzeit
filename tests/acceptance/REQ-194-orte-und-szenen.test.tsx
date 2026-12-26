/**
 * Akzeptanztests REQ-194 – Orte und Szenen: anlegen, ansehen, ändern und löschen.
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
const ortVon = async (id: string) => (await karteVon(id)) as Ort | undefined;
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
const gewaehlt = (e: Element | null | undefined) => knopf(e)?.getAttribute('aria-pressed') === 'true' || knopf(e)?.getAttribute('aria-checked') === 'true';
/** Werte der gewählten Pillen einer Gruppe. */
const wahl = (a: BlattArt, attr: string) => qa(`[${attr}]`, blatt(a)).filter(gewaehlt).map((e) => e.getAttribute(attr));
const druecke = async (a: BlattArt) => {
  await tippe(imBlatt(a, '[data-sichern]'));
  await warte(80);
};
async function sichere(a: BlattArt) {
  await druecke(a);
  await weg(`[data-blatt-${a}]`);
  await warte(80);
}
/** „✕“ des Blatts. */
const kreuz = (a: BlattArt) => {
  const b = blatt(a);
  return tippe(within(b.closest<HTMLElement>('[role="dialog"]') ?? q('[role="dialog"]', b) ?? b).getAllByRole('button', { name: 'Schließen' })[0]);
};
const markiert = (e: Element | null | undefined) => !!e?.closest('[aria-invalid="true"], [data-fehler="true"]');
const frage = () => qa('[role="alertdialog"]').at(-1) ?? q('[data-rueckfrage]')?.closest<HTMLElement>('[role="dialog"]') ?? null;
/** Beantwortet die offene Rückfrage. */
async function antworte(ja: boolean, text?: RegExp) {
  await vi.waitFor(() => expect(frage(), 'Rückfrage').not.toBeNull(), W);
  if (text) expect(norm(frage()!.textContent)).toMatch(text);
  const JA = /^(ja\b.*|verwerfen|änderungen verwerfen|(.* )?löschen)$/i;
  const k = qa('button', frage()!).filter((b) => norm(b.textContent) !== '');
  await tippe(k.find((b) => JA.test(norm(b.textContent)) === ja), ja ? 'Bestätigen' : 'Abbrechen');
  await vi.waitFor(() => expect(frage()).toBeNull(), W);
  await warte(80);
}
/** Bild aus der Galerie wählen; der Ausschnitt wird übernommen, wie er vorgeschlagen ist. */
async function bildHinzufuegen(a: BlattArt, bild: string, vorUebernehmen?: () => Promise<void>) {
  naechstesBild = bild;
  await tippe(imBlatt(a, '[data-bild-neu]'));
  await tippe(await da('[data-menue-aktion="galerie"]'));
  await da('[data-zuschnitt-uebernehmen]');
  await warte();
  await vorUebernehmen?.();
  await tippe(q('[data-zuschnitt-uebernehmen]'));
  await weg('[data-zuschnitt-uebernehmen]');
  await warte(60);
}
/** Bild im Blatt antippen und eine Aktion dafür wählen. */
async function bildAktion(a: BlattArt, i: number, aktion: 'haupt' | 'ausschnitt' | 'loeschen') {
  await tippe(imBlatt(a, `[data-bild="${i}"]`));
  await tippe(await da(`[data-bild-aktion="${aktion}"]`));
  await warte();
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

const szenenTexte = () => qa('[data-szene]', teil('szenen')!).map((s) => worte(s));
async function neueSzene() {
  await tippe(q('[data-szene-neu]', karte()));
  await da('[data-blatt-szene]');
  await warte();
}
async function oeffneSzene(id: string) {
  await tippe(q(`[data-szene="${id}"]`, karte()));
  await vi.waitFor(() => expect(karte().getAttribute('data-kartenansicht')).toBe('szene'), W);
  await warte();
}
/** „Das Geständnis“ (Band 2, S. 87) mit Mira und Ruben, zwei Bildern; Rabenturm mit eigenem Bild. */
async function gestaendnis() {
  const [b1, b2] = baende();
  const s = szene('Das Geständnis', b2, { id: 'gestaendnis', text: 'Ruben erzählt ihr alles.', seite: 87, figurIds: ['mira', 'ruben'], bilder: [await kartenBild('s1'), await kartenBild('s2')] });
  const s2 = szene('Ankunft', b1, { bilder: [await kartenBild('ankunft')] });
  const turm = ort('Rabenturm', b1, { figurIds: ['mira'], szenen: [s2, s], bilder: [await kartenBild('turm')], beschreibung: 'Hoch und dunkel.' });
  await lege({ sagas: { S: [b1, b2] }, karten: [figur('Mira', b1), figur('Ruben', b1), turm] });
  return { b1, b2, turm };
}

describe('REQ-194 Ort', () => {
  it('[REQ-194/AK-1] Ort mit allen Angaben anlegen: in allen Bänden ab dem Ersten Auftreten, Karte vollständig, auch bei „Mira“', async () => {
    const [b1, b2, b3] = baende();
    await lege({ sagas: { S: [b1, b2, b3] }, karten: [figur('Mira', b1)] });
    await zeige(b2);
    await neu('ort');
    await eintragen('ort', 'name', 'Rabenturm');
    await eintragen('ort', 'ortsart', 'Turm');
    await eintragen('ort', 'beschreibung', 'Hoch und dunkel.');
    expect(wahl('ort', 'data-erstes')).toEqual([b2.id]);
    await tippe(imBlatt('ort', '[data-figur-wahl="mira"]'));
    expect(wahl('ort', 'data-figur-wahl')).toEqual(['mira']);
    await bildHinzufuegen('ort', url('turm'), async () => {
      expect(Number(q('[data-verhaeltnis]')!.getAttribute('data-verhaeltnis')), 'Ausschnitt 3:2').toBeCloseTo(1.5, 2);
    });
    await sichere('ort');
    await zeige(b1);
    expect(ids('orte')).toEqual([]);
    for (const b of [b3, b2]) {
      await zeige(b);
      expect(ids('orte')).toHaveLength(1);
      const id = ids('orte')[0]!;
      expect(worte(inUebersicht(id))).toContain('Rabenturm');
      await vi.waitFor(() => expect(bilder(inUebersicht(id)!)).toEqual([url('turm')]), W);
      await oeffne(id, 'ort');
      for (const t of ['Rabenturm', 'Turm', 'Hoch und dunkel.', 'Erstes Auftreten Band 2']) expect(kartenText()).toContain(t);
      expect(worte(teil('figuren'))).toContain('Mira');
      expect(q('[data-karte-herz]', karte()), 'kein Herz bei Orten').toBeNull();
      expect(q('[data-karte-stift]', karte())).not.toBeNull();
      await folge('figuren', 'Mira');
      await offen('figur', 'Mira');
      expect(worte(teil('orte'))).toContain('Rabenturm');
    }
  });

  it.each(['', '  '])('[REQ-194/AK-2] Ort ohne Namen („%s“): hervorgehoben, nichts gespeichert', async (name) => {
    const b = buch('Rabenruf');
    await lege({ buecher: [b] });
    await zeige(b);
    await neu('ort');
    await eintragen('ort', 'name', 'x');
    await eintragen('ort', 'name', name);
    await druecke('ort');
    expect(markiert(feld('ort', 'name'))).toBe(true);
    expect(await (await figurenLager()).alleKarten()).toEqual([]);
  });

  it.each(['', '  '])('[REQ-194/AK-2] Szene ohne Titel („%s“): hervorgehoben, nichts gespeichert', async (titel) => {
    const b = buch('Rabenruf');
    await lege({ buecher: [b], karten: [ort('Rabenturm', b)] });
    await zeige(b);
    await oeffne('rabenturm', 'ort');
    await neueSzene();
    expect(qa('[data-seit], [data-erstes], [data-szene-buch]', blatt('szene')), 'ohne Saga keine Buchwahl').toHaveLength(0);
    await eintragen('szene', 'text', 'Etwas passiert.');
    await eintragen('szene', 'titel', 'x');
    await eintragen('szene', 'titel', titel);
    await druecke('szene');
    expect(markiert(feld('szene', 'titel'))).toBe(true);
    expect((await ortVon('rabenturm'))?.szenen).toEqual([]);
  });

  it('[REQ-194/AK-3] Ort nur mit Name: keine Beschreibung, kein „Figuren hier“, aber „+ Szene“', async () => {
    const [b1, b2] = baende();
    await lege({ sagas: { S: [b1, b2] }, karten: [ort('Rabenturm', b1)] });
    await zeige(b1);
    await oeffne('rabenturm', 'ort');
    expect(teil('beschreibung')).toBeNull();
    expect(teil('figuren')).toBeNull();
    expect(kartenText()).not.toMatch(/Figuren hier|Beschreibung/i);
    expect(kartenText()).toMatch(/Erstes Auftreten Band 1/);
    expect(norm(q('[data-szene-neu]', karte())?.textContent)).toBe('+ Szene');
  });

  it('[REQ-194/AK-9] „Ort löschen“: abgebrochen unverändert; bestätigt fehlen Ort, Szenen und alle ihre Bilder, die Figuren bleiben', async () => {
    const { b1, b2 } = await gestaendnis();
    const m = await kartenBild('Mira');
    await (await figurenLager()).speichernKarte({ ...(await figurVon('mira'))!, bilder: [m] });
    const vorher = [await ortVon('rabenturm'), await bilderIds()];
    await zeige(b2);
    await aendere('rabenturm', 'ort');
    await tippe(imBlatt('ort', '[data-loeschen]'));
    await antworte(false);
    expect([await ortVon('rabenturm'), await bilderIds()]).toEqual(vorher);
    await zeige(b2);
    await aendere('rabenturm', 'ort');
    await tippe(imBlatt('ort', '[data-loeschen]'));
    await antworte(true);
    await vi.waitFor(async () => expect(await ortVon('rabenturm')).toBeUndefined(), W);
    expect(await bilderIds()).toEqual([m.id, m.ausschnittId].sort());
    for (const b of [b1, b2]) {
      await zeige(b);
      expect(ids('orte')).toEqual([]);
      expect(ids()).toEqual(['mira', 'ruben']);
      await oeffne('mira');
      expect(teil('szenen')).toBeNull();
      expect(teil('orte')).toBeNull();
    }
  });
});

describe('REQ-194 Szene', () => {
  it('[REQ-194/AK-4] Szene anlegen: „Band 2“ vorausgewählt, auf der Ortskarte „Band 2, S. 87“ mit Titel und Text, auch bei beiden Figuren', async () => {
    const [b1, b2] = baende();
    await lege({ sagas: { S: [b1, b2] }, karten: [figur('Mira', b1), figur('Ruben', b1), figur('Otmar', b1), ort('Rabenturm', b1)] });
    await zeige(b2);
    await oeffne('rabenturm', 'ort');
    await neueSzene();
    expect(wahl('szene', 'data-szene-buch')).toEqual([b2.id]);
    expect(imBlatt('szene', `[data-szene-buch="${b1.id}"]`)).not.toBeNull();
    await eintragen('szene', 'titel', 'Das Geständnis');
    await eintragen('szene', 'text', 'Ruben erzählt ihr alles.');
    await eintragen('szene', 'seite', '87');
    for (const f of ['mira', 'ruben']) await tippe(imBlatt('szene', `[data-figur-wahl="${f}"]`));
    await sichere('szene');
    await offen('ort', 'Das Geständnis');
    for (const neustart of [false, true]) {
      if (neustart) {
        await zeige(b2);
        await oeffne('rabenturm', 'ort');
      }
      expect(szenenTexte()).toHaveLength(1);
      for (const t of ['Band 2, S. 87', 'Das Geständnis', 'Ruben erzählt ihr alles.']) expect(szenenTexte()[0]).toContain(t);
    }
    for (const [f, dabei] of [['mira', true], ['ruben', true], ['otmar', false]] as const) {
      await zeige(b2);
      await oeffne(f);
      expect(worte(teil('szenen')).includes('Das Geständnis'), f).toBe(dabei);
    }
  });

  it('[REQ-194/AK-5] Seite „0“, „-1“, „1,5“ wird nicht gespeichert und hervorgehoben; ohne Seite steht nur „Band 2“', async () => {
    const [b1, b2] = baende();
    await lege({ sagas: { S: [b1, b2] }, karten: [ort('Rabenturm', b1)] });
    await zeige(b2);
    await oeffne('rabenturm', 'ort');
    await neueSzene();
    await eintragen('szene', 'titel', 'Sturm');
    for (const s of ['0', '-1', '1,5']) {
      await eintragen('szene', 'seite', s);
      await druecke('szene');
      expect(markiert(feld('szene', 'seite')), s).toBe(true);
      expect((await ortVon('rabenturm'))?.szenen, s).toEqual([]);
    }
    await eintragen('szene', 'seite', '');
    await sichere('szene');
    expect((await ortVon('rabenturm'))?.szenen).toHaveLength(1);
    expect(szenenTexte()[0]).toMatch(/Band 2(?!,)/);
    expect(szenenTexte()[0]).not.toMatch(/S\./);
  });

  it('[REQ-194/AK-6] Reihenfolge nach Band und Seite, ohne Seite am Ende des Bandes, ohne Bandnummer am Schluss, sonst nach Anlegen', async () => {
    const [b1, b2] = baende();
    const nebel = buch('Nebelbuch');
    const szenen = [
      szene('N', nebel, { seite: 1 }),
      szene('Z10', b2, { seite: 10 }),
      szene('ohne1', b1),
      szene('S200', b1, { seite: 200 }),
      szene('ohne2', b1),
      szene('S15', b1, { seite: 15 }),
    ];
    await lege({ sagas: { S: [b1, b2, nebel] }, karten: [ort('Rabenturm', b1, { szenen })] });
    await zeige(b2);
    await oeffne('rabenturm', 'ort');
    expect(qa('[data-szene]', teil('szenen')!).map((s) => s.getAttribute('data-szene'))).toEqual(['s15', 's200', 'ohne1', 'ohne2', 'z10', 'n']);
    expect(szenenTexte().at(-1)).toContain('Nebelbuch, S. 1');
  });

  it('[REQ-194/AK-7] Szene ansehen und Seite auf 88 ändern: alle Angaben, Name des Ortes, durchwischbare Bilder', async () => {
    const { b2 } = await gestaendnis();
    await zeige(b2);
    await oeffne('rabenturm', 'ort');
    await oeffneSzene('gestaendnis');
    await stift('szene');
    expect(feld('szene', 'titel')).toHaveValue('Das Geständnis');
    expect(wahl('szene', 'data-figur-wahl').sort()).toEqual(['mira', 'ruben']);
    await eintragen('szene', 'seite', '88');
    await sichere('szene');
    await offen('szene', 'Das Geständnis');
    for (const t of ['Band 2, S. 88', 'Rabenturm', 'Ruben erzählt ihr alles.', 'Mira', 'Ruben']) expect(kartenText()).toContain(t);
    const aktiv = () => q('[data-karte-bild][data-aktiv="true"]', karte())!;
    await vi.waitFor(() => expect(bilder(aktiv())).toEqual([schnitt('s1')]), W);
    await wische(aktiv, -160);
    await vi.waitFor(() => expect(bilder(aktiv())).toEqual([schnitt('s2')]), W);
    expect((await ortVon('rabenturm'))?.szenen.map((s) => s.seite)).toEqual([undefined, 88]);
  });

  it('[REQ-194/AK-8] „Szene löschen“: abgebrochen bleibt sie; bestätigt fehlt sie samt ihren Bildern, alles andere bleibt', async () => {
    const { b2, turm } = await gestaendnis();
    for (const ja of [false, true]) {
      await zeige(b2);
      await oeffne('rabenturm', 'ort');
      await oeffneSzene('gestaendnis');
      await stift('szene');
      await tippe(imBlatt('szene', '[data-loeschen]'));
      await antworte(ja);
      if (!ja) expect((await ortVon('rabenturm'))?.szenen).toEqual(turm.szenen);
    }
    await vi.waitFor(async () => expect((await ortVon('rabenturm'))?.szenen.map((s) => s.id)).toEqual(['ankunft']), W);
    expect(await bilderIds()).toEqual([...turm.bilder, ...turm.szenen[0].bilder].flatMap((x) => [x.id, x.ausschnittId]).sort());
    await zeige(b2);
    expect(ids()).toEqual(['mira', 'ruben']);
    await oeffne('mira');
    expect(teil('szenen')).toBeNull();
    expect(worte(teil('orte'))).toContain('Rabenturm');
  });

  it('[REQ-194/AK-10] aus Band 1 nur die Szene aus Band 1, ohne „Ruben“; aus Band 2 beide', async () => {
    const [b1, b2] = baende();
    const szenen = [szene('Sturm', b1, { figurIds: ['ruben', 'mira'] }), szene('Finale', b2, { figurIds: ['mira'] })];
    await lege({ sagas: { S: [b1, b2] }, karten: [figur('Mira', b1), figur('Ruben', b2), ort('Rabenturm', b1, { szenen })] });
    await zeige(b1);
    await oeffne('rabenturm', 'ort');
    expect(szenenTexte()).toHaveLength(1);
    expect(kartenText()).toContain('Sturm');
    expect(kartenText()).not.toMatch(/Finale|Ruben/);
    await oeffneSzene('sturm');
    expect(kartenText()).toContain('Mira');
    expect(kartenText()).not.toContain('Ruben');
    await zeige(b2);
    await oeffne('rabenturm', 'ort');
    expect(szenenTexte()).toHaveLength(2);
  });

  it('[REQ-194/AK-10] Szene in Band 1 geändert: die dort unsichtbare Figur und Szenen späterer Bände gehen nicht verloren', async () => {
    const [b1, b2] = baende();
    const szenen = [szene('Sturm', b1, { figurIds: ['ruben', 'mira'] }), szene('Finale', b2, { figurIds: ['mira'] })];
    await lege({ sagas: { S: [b1, b2] }, karten: [figur('Mira', b1), figur('Ruben', b2), ort('Rabenturm', b1, { figurIds: ['ruben'], szenen })] });
    await zeige(b1);
    await oeffne('rabenturm', 'ort');
    await oeffneSzene('sturm');
    await stift('szene');
    await eintragen('szene', 'text', 'Es blitzt.');
    await sichere('szene');
    await zeige(b1);
    await aendere('rabenturm', 'ort');
    await eintragen('ort', 'beschreibung', 'Hoch.');
    await sichere('ort');
    const o = (await ortVon('rabenturm'))!;
    expect(o.beschreibung).toBe('Hoch.');
    expect(o.figurIds).toEqual(['ruben']);
    expect(o.szenen.map((s) => [s.id, [...s.figurIds].sort()])).toEqual([['sturm', ['mira', 'ruben']], ['finale', ['mira']]]);
  });
});

describe('REQ-194 Verwerfen', () => {
  it.each(['ort', 'szene'] as const)('[REQ-194/AK-11] %s: Text und Bild geändert, „✕“, verwerfen: Stand und Bilder unverändert', async (a) => {
    const { b2, turm } = await gestaendnis();
    const vorher = await bilderIds();
    await zeige(b2);
    await oeffne('rabenturm', 'ort');
    if (a === 'szene') await oeffneSzene('gestaendnis');
    await stift(a);
    await eintragen(a, a === 'ort' ? 'name' : 'titel', 'Anders');
    await bildAktion(a, 0, 'loeschen');
    await kreuz(a);
    await antworte(true, /Änderungen verwerfen\?/);
    await weg(`[data-blatt-${a}]`);
    const o = (await ortVon('rabenturm'))!;
    expect({ ...o, sagaId: undefined }).toEqual({ ...turm, sagaId: undefined });
    expect(await bilderIds()).toEqual(vorher);
  });
});
