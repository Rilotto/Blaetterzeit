/**
 * Akzeptanztests REQ-191 – Figur anlegen, ändern und löschen, mit Bildern, Steckbrief und Status-Verlauf.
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
const ortVon = async (id: string) => (await karteVon(id)) as Ort | undefined;
const figurMitName = async (name: string) => (await (await figurenLager()).alleKarten()).find((k): k is Figur => k.art === 'figur' && k.name === name);
const bilderIds = async () => (await (await figurenLager()).bildListe()).sort();
const zitatVon = async (id: string) => (await (await zitatLager()).alle()).find((z) => z.id === id);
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
async function aufklappen(a: BlattArt, abschnitt: string) {
  const k = knopf(q(`[data-aufklappen="${abschnitt}"]`, blatt(a)))!;
  expect(k, `Aufklappen „${abschnitt}“`).toBeTruthy();
  if (k.getAttribute('aria-expanded') !== 'true') await tippe(k);
}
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
/** Standfälle: Saga „Rabenkrone“ mit Band 1 bis 3. */
const baende = () => [buch('Rabenruf', 1), buch('Rabenflug', 2), buch('Rabenkrone', 3)] as const;
// ============================================================ Ende Kopf

const titelVon = (a: BlattArt) => norm(q('h2', blatt(a).closest('[role="dialog"]') ?? blatt(a))?.textContent);
const statusText = () => /Status (Lebt|Verstorben|Verschollen|Unbekannt)/i.exec(kartenText())?.[1].toLowerCase();
async function statusIn(b: Buch, id = 'otmar') {
  await zeige(b);
  await oeffne(id);
  return statusText();
}
async function setzeStatus(b: Buch, wert: string, id = 'otmar') {
  await zeige(b);
  await aendere(id);
  await aufklappen('figur', 'steckbrief');
  await tippe(imBlatt('figur', `[data-status="${wert}"]`));
  await sichere('figur');
}

describe('REQ-191 Anlegen', () => {
  it('[REQ-191/AK-1] nur „Mira“ eintragen und sichern: in der Übersicht, auch nach Neustart', async () => {
    const b = buch('Rabenruf');
    await lege({ buecher: [b] });
    await zeige(b);
    await neu('figur');
    expect(titelVon('figur')).toBe('Neue Figur');
    expect(imBlatt('figur', '[data-loeschen]')).toBeNull();
    await eintragen('figur', 'name', 'Mira');
    await sichere('figur');
    expect(worte(abschnittVon('figuren'))).toContain('Mira');
    await zeige(b);
    expect(kartenIn('figuren')).toHaveLength(1);
    expect(worte(kartenIn('figuren')[0])).toContain('Mira');
  });

  it.each(['', '   '])('[REQ-191/AK-2] Name „%s“: Feld hervorgehoben, Blatt offen, nichts gespeichert', async (name) => {
    const b = buch('Rabenruf');
    await lege({ buecher: [b] });
    await zeige(b);
    await neu('figur');
    await eintragen('figur', 'beinamen', 'Rabe');
    await eintragen('figur', 'name', name || ' ');
    await eintragen('figur', 'name', name);
    await druecke('figur');
    expect(blatt('figur')).toBeInTheDocument();
    expect(markiert(feld('figur', 'name'))).toBe(true);
    expect(markiert(feld('figur', 'beinamen'))).toBe(false);
    expect(await (await figurenLager()).alleKarten()).toEqual([]);
  });

  it('[REQ-191/AK-3] Rolle: höchstens eine, abwählbar, eigene Rolle', async () => {
    const b = buch('Rabenruf');
    await lege({ buecher: [b] });
    await zeige(b);
    await neu('figur');
    await eintragen('figur', 'name', 'Mira');
    const rolle = (r: string) => imBlatt('figur', `[data-rolle="${r}"]`);
    for (const r of ['Hauptfigur', 'Love Interest', 'Nebenfigur', 'Antagonist']) expect(rolle(r), r).not.toBeNull();
    expect(wahl('figur', 'data-rolle')).toEqual([]);
    await tippe(rolle('Hauptfigur'));
    expect(wahl('figur', 'data-rolle')).toEqual(['Hauptfigur']);
    await tippe(rolle('Antagonist'));
    expect(wahl('figur', 'data-rolle')).toEqual(['Antagonist']);
    await tippe(rolle('Antagonist'));
    expect(wahl('figur', 'data-rolle')).toEqual([]);
    await tippe(rolle('Hauptfigur'));
    await tippe(rolle('eigene'));
    await schreibe(feld('figur', 'rolle'), 'Erzählerin', true);
    await sichere('figur');
    expect((await figurMitName('Mira'))?.rolle).toBe('Erzählerin');
  });

  it('[REQ-191/AK-4] Erstes Auftreten: Bücher der Saga als Pillen, aktuelles Buch vorausgewählt, Wahl wird gespeichert', async () => {
    const [b1, b2] = baende();
    const nebel = buch('Nebelbuch');
    await lege({ buecher: [buch('Fremdes Buch')], sagas: { S: [nebel, b2, b1] } });
    await zeige(b2);
    await neu('figur');
    const pillen = qa('[data-erstes]', blatt('figur'));
    expect(pillen.map((p) => norm(p.textContent)).sort()).toEqual(['Band 1', 'Band 2', 'Nebelbuch']);
    expect(wahl('figur', 'data-erstes')).toEqual([b2.id]);
    await tippe(imBlatt('figur', `[data-erstes="${b1.id}"]`));
    expect(wahl('figur', 'data-erstes')).toEqual([b1.id]);
    await eintragen('figur', 'name', 'Mira');
    await sichere('figur');
    expect((await figurMitName('Mira'))?.erstes).toEqual(ref(b1));
  });

  it('[REQ-191/AK-4] Buch ohne Saga: kein „Erstes Auftreten“, gespeichert wird dieses Buch', async () => {
    const b = buch('Allein');
    await lege({ buecher: [b, buch('Anderes', 2)] });
    await zeige(b);
    await neu('figur');
    expect(qa('[data-erstes]', blatt('figur'))).toHaveLength(0);
    expect(worte(blatt('figur'))).not.toContain('Erstes Auftreten');
    await eintragen('figur', 'name', 'Mira');
    await sichere('figur');
    expect((await figurMitName('Mira'))?.erstes).toEqual(ref(b));
  });

  it('[REQ-191/AK-13] Beziehung bei neuer Figur: „Mira“ ist gespeichert und das Blatt „Beziehung“ offen; ohne Name nicht', async () => {
    const b = buch('Rabenruf');
    await lege({ buecher: [b], karten: [figur('Ruben', b)] });
    await zeige(b);
    await neu('figur');
    await aufklappen('figur', 'beziehungen');
    await tippe(imBlatt('figur', '[data-beziehung-neu]'));
    await warte(80);
    expect(q('[data-blatt-beziehung]')).toBeNull();
    expect(markiert(feld('figur', 'name'))).toBe(true);
    expect(await (await figurenLager()).alleKarten()).toHaveLength(1);
    await eintragen('figur', 'name', 'Mira');
    await tippe(imBlatt('figur', '[data-beziehung-neu]'));
    await da('[data-blatt-beziehung]');
    expect(await figurMitName('Mira')).toBeDefined();
    expect((await (await figurenLager()).alleKarten())).toHaveLength(2);
  });
});

describe('REQ-191 Steckbrief, Status, Eigenschaften', () => {
  it('[REQ-191/AK-5] Alter und zwei eigene Felder, eines gelöscht: gespeichert, „2 ausgefüllt“', async () => {
    const b = buch('Rabenruf');
    await lege({ buecher: [b], karten: [figur('Mira', b)] });
    await zeige(b);
    await aendere('mira');
    expect(titelVon('figur')).toBe('Figur ändern');
    await aufklappen('figur', 'steckbrief');
    for (const id of ['alter', 'geburtstag', 'pronomen', 'spezies', 'beruf', 'zugehoerigkeit', 'faehigkeiten', 'begleiter', 'aussehen']) expect(feld('figur', id), id).not.toBeNull();
    await eintragen('figur', 'alter', '21');
    const eigenes = (i: number, was: 'name' | 'wert') => imBlatt('figur', `[data-eigenes-feld="${i}"] [data-feld="eigen-${was}"]`) as HTMLInputElement | null;
    for (const [i, [n, w]] of [['Waffe', 'Bogen'], ['Lied', 'Rabenruf']].entries()) {
      await tippe(imBlatt('figur', '[data-eigenes-feld-neu]'));
      await schreibe(eigenes(i, 'name'), n);
      await schreibe(eigenes(i, 'wert'), w);
    }
    await tippe(imBlatt('figur', '[data-eigenes-feld="0"] [data-eigenes-feld-loeschen]'));
    expect(worte(imBlatt('figur', '[data-aufklappen="steckbrief"]'))).toContain('2 ausgefüllt');
    await sichere('figur');
    const f = await figurVon('mira');
    expect(f?.steckbrief).toEqual({ alter: '21' });
    expect(f?.eigene).toEqual([{ name: 'Lied', wert: 'Rabenruf' }]);
    await zeige(b);
    await aendere('mira');
    expect(worte(imBlatt('figur', '[data-aufklappen="steckbrief"]'))).toContain('2 ausgefüllt');
  });

  it('[REQ-191/AK-6] Status aus Band 2 geändert: Band 1 bleibt „lebt“; zweite Änderung in Band 2 ersetzt nur dessen Stand', async () => {
    const [b1, b2, b3] = baende();
    await lege({ sagas: { S: [b1, b2, b3] }, karten: [figur('Otmar', b1, { status: [{ ab: ref(b1), wert: 'lebt' }] })] });
    await setzeStatus(b2, 'verstorben');
    expect(await statusIn(b1)).toBe('lebt');
    expect(await statusIn(b2)).toBe('verstorben');
    expect(await statusIn(b3)).toBe('verstorben');
    await setzeStatus(b2, 'verschollen');
    expect(await statusIn(b1)).toBe('lebt');
    expect(await statusIn(b2)).toBe('verschollen');
    expect(await statusIn(b3)).toBe('verschollen');
    expect((await figurVon('otmar'))?.status).toHaveLength(2);
  });

  it('[REQ-191/AK-6] ohne Vorauswahl; Sichern ohne Statusänderung in Band 2 legt keinen neuen Stand an', async () => {
    const [b1, b2] = baende();
    await lege({ sagas: { S: [b1, b2] }, karten: [figur('Otmar', b1, { status: [{ ab: ref(b1), wert: 'lebt' }] })] });
    await zeige(b2);
    await aendere('otmar');
    await aufklappen('figur', 'steckbrief');
    expect(wahl('figur', 'data-status')).toEqual(['lebt']);
    await eintragen('figur', 'alter', '50');
    await sichere('figur');
    expect((await figurVon('otmar'))?.status).toEqual([{ ab: ref(b1), wert: 'lebt' }]);
    await schliesse().catch(() => undefined);
    await zeige(b2);
    await neu('figur');
    await aufklappen('figur', 'steckbrief');
    expect(wahl('figur', 'data-status')).toEqual([]);
  });

  it('[REQ-191/AK-6] Status in Band 2 abgewählt: dort keiner mehr, Band 1 bleibt „lebt“', async () => {
    const [b1, b2] = baende();
    await lege({ sagas: { S: [b1, b2] }, karten: [figur('Otmar', b1, { status: [{ ab: ref(b1), wert: 'lebt' }] })] });
    await setzeStatus(b2, 'lebt'); // erneutes Antippen wählt ab
    expect(await statusIn(b1)).toBe('lebt');
    expect(await statusIn(b2)).toBeUndefined();
    expect(kartenText()).not.toMatch(/Status/);
  });

  it('[REQ-191/AK-7] Stand ab Band 1 und 3, in Band 2 geändert: lebt, verschollen, verstorben; „verstorben“ war in Band 2 nicht zu sehen', async () => {
    const [b1, b2, b3] = baende();
    const status: Figur['status'] = [{ ab: ref(b1), wert: 'lebt' }, { ab: ref(b3), wert: 'verstorben' }];
    await lege({ sagas: { S: [b1, b2, b3] }, karten: [figur('Otmar', b1, { status })] });
    expect(await statusIn(b2)).toBe('lebt');
    await setzeStatus(b2, 'verschollen');
    expect(await statusIn(b1)).toBe('lebt');
    expect(await statusIn(b2)).toBe('verschollen');
    expect(await statusIn(b3)).toBe('verstorben');
  });

  it('[REQ-191/AK-8] Vorschlag „loyal“ aus „lo“, „stur“ frei; doppelt nur einmal; entfernbar', async () => {
    const b = buch('Rabenruf');
    await lege({ buecher: [b], karten: [figur('Ruben', b, { eigenschaften: ['loyal', 'kühn'] }), figur('Mira', b)] });
    await zeige(b);
    await aendere('mira');
    await aufklappen('figur', 'eigenschaften');
    await eintragen('figur', 'eigenschaft', 'lo');
    expect(imBlatt('figur', '[data-eigenschaft-vorschlag="kühn"]')).toBeNull();
    await tippe(imBlatt('figur', '[data-eigenschaft-vorschlag="loyal"]'));
    for (const e of ['stur', 'stur', 'klug']) await schreibe(feld('figur', 'eigenschaft'), e, true);
    const pillen = () => qa('[data-eigenschaft]', blatt('figur')).map((p) => p.getAttribute('data-eigenschaft'));
    expect(pillen()).toEqual(['loyal', 'stur', 'klug']);
    await tippe(imBlatt('figur', '[data-eigenschaft="klug"]'));
    expect(pillen()).toEqual(['loyal', 'stur']);
    await sichere('figur');
    expect((await figurVon('mira'))?.eigenschaften).toEqual(['loyal', 'stur']);
  });
});

// ------------------------------------------------------------------ nachgebildete Bilder (jsdom hat kein Canvas)
/** Bild als JSON: Größe und welcher Teil (Anteile) des Ursprungsbildes zu sehen ist. */
interface Attrappe {
  b: number;
  h: number;
  teil: [x: number, y: number, b: number, h: number];
}
const alsBild = (b: number, h: number) => `data:image/jpeg;base64,${btoa(JSON.stringify({ b, h, teil: [0, 0, 1, 1] } satisfies Attrappe))}`;
const lies = (src: string) => JSON.parse(atob(src.slice(src.indexOf(',') + 1))) as Attrappe;
function leinwandNachbilden() {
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
      bild: Attrappe | undefined;
      set src(wert: string) {
        this.bild = lies(wert);
        this.naturalWidth = this.width = this.bild.b;
        this.naturalHeight = this.height = this.bild.h;
        setTimeout(() => this.onload?.(), 0);
      }
      async decode() {}
    },
  );
  const inhalt = new WeakMap<HTMLCanvasElement, Attrappe['teil']>();
  type Pixel = { data: Uint8ClampedArray; width: number; height: number };
  const kontext = (canvas: HTMLCanvasElement) => ({
    drawImage: (von: { bild?: Attrappe }, ...m: number[]) => {
      const c = von as unknown as HTMLCanvasElement;
      const [t, b, h] = von.bild ? [von.bild.teil, von.bild.b, von.bild.h] : [inhalt.get(c)!, c.width, c.height];
      const [sx, sy, sb, sh] = m.length === 8 ? m : [0, 0, b, h];
      inhalt.set(canvas, [t[0] + (sx / b) * t[2], t[1] + (sy / h) * t[3], (sb / b) * t[2], (sh / h) * t[3]]);
    },
    // Pixel tragen ihre Lage im Ursprungsbild (Rot = x, Grün = y), damit auch das Entzerren der App nachvollziehbar ist.
    getImageData: (_x: number, _y: number, b: number, h: number): Pixel => {
      const t = inhalt.get(canvas)!;
      const data = new Uint8ClampedArray(b * h * 4);
      for (let y = 0, i = 0; y < h; y++)
        for (let x = 0; x < b; x++, i += 4) {
          data[i] = (t[0] + ((x + 0.5) / b) * t[2]) * 255;
          data[i + 1] = (t[1] + ((y + 0.5) / h) * t[3]) * 255;
          data[i + 3] = 255;
        }
      return { data, width: b, height: h };
    },
    createImageData: (b: number, h: number): Pixel => ({ data: new Uint8ClampedArray(b * h * 4), width: b, height: h }),
    putImageData: (p: Pixel) => {
      const e = p.data.length - 4;
      const [x0, y0, x1, y1] = [p.data[0], p.data[1], p.data[e], p.data[e + 1]].map((w) => w / 255);
      inhalt.set(canvas, [x0, y0, x1 - x0, y1 - y0]);
    },
    fillRect() {},
    clearRect() {},
    save() {},
    restore() {},
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement) {
    return kontext(this);
  } as unknown as typeof HTMLCanvasElement.prototype.getContext);
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(function (this: HTMLCanvasElement, typ = 'image/png') {
    return `data:${typ};base64,${btoa(JSON.stringify({ b: this.width, h: this.height, teil: inhalt.get(this)! }))}`;
  });
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ x: 0, y: 0, left: 0, top: 0, right: 200, bottom: 300, width: 200, height: 300, toJSON: () => ({}) });
}
/** Schiebt das Bild unter dem Rahmen ganz nach links: Der Ausschnitt liegt dann am rechten Bildrand. */
const nachRechts = async () => {
  const r = q('[data-zuschnitt-rahmen]')!;
  const o = { pointerId: 5, isPrimary: true, pointerType: 'touch', button: 0, buttons: 1, clientY: 100 };
  await act(async () => {
    fireEvent.load(q('img', r) ?? r);
    await new Promise((x) => setTimeout(x, 20));
  });
  await act(async () => {
    const bild = q<HTMLImageElement>('img', r);
    if (bild) {
      Object.defineProperties(bild, { naturalWidth: { value: 1600, configurable: true }, naturalHeight: { value: 1200, configurable: true } });
      fireEvent.load(bild);
    }
    await new Promise((x) => setTimeout(x, 20));
  });
  await act(async () => void fireEvent.pointerDown(r, { ...o, clientX: 5000 }));
  await act(async () => void fireEvent.pointerMove(r, { ...o, clientX: 0 }));
  await act(async () => void fireEvent.pointerUp(r, { ...o, clientX: 0, buttons: 0 }));
};

describe('REQ-191 Bilder', () => {
  it('[REQ-191/AK-9] 4000 × 3000 px, Ausschnitt verschoben: Übersicht zeigt ihn in 2:3 bis 800 px, das ganze Bild hat 1600 × 1200 px', async () => {
    leinwandNachbilden();
    const b = buch('Rabenruf');
    await lege({ buecher: [b], karten: [figur('Mira', b)] });
    await zeige(b);
    await aendere('mira');
    await bildHinzufuegen('figur', alsBild(4000, 3000), async () => {
      const [x, y] = (q('[data-verhaeltnis]')?.getAttribute('data-verhaeltnis') ?? '0.6667').split(',').map(Number);
      expect(x, 'Rahmen 2:3').toBeCloseTo(2 / 3, 2);
      expect(y).toBeUndefined();
      await nachRechts();
    });
    await sichere('figur');
    const f = (await figurVon('mira'))!;
    expect(f.bilder).toHaveLength(1);
    const l = await figurenLager();
    const [voll, teilbild] = [lies((await l.bildLaden(f.bilder[0].id))!), lies((await l.bildLaden(f.bilder[0].ausschnittId))!)];
    expect([voll.b, voll.h]).toEqual([1600, 1200]);
    voll.teil.forEach((w, i) => expect(w).toBeCloseTo([0, 0, 1, 1][i], 1));
    expect(Math.max(teilbild.b, teilbild.h)).toBeLessThanOrEqual(800);
    expect(teilbild.h).toBeGreaterThan(700);
    expect(teilbild.b / teilbild.h).toBeCloseTo(2 / 3, 2);
    teilbild.teil.forEach((w, i) => expect(w, `Lage ${i}`).toBeCloseTo([0.5, 0, 0.5, 1][i], 1));
    await zeige(b);
    await vi.waitFor(async () => expect(bilder(inUebersicht('mira')!)).toEqual([await l.bildLaden(f.bilder[0].ausschnittId)]), W);
  });

  it('[REQ-191/AK-10] zweites Bild wird Hauptfoto mit neuem Ausschnitt, drittes gelöscht samt Datei; danach rückt das verbliebene nach', async () => {
    const b = buch('Rabenruf');
    const [k1, k2, k3] = [await kartenBild('eins'), await kartenBild('zwei'), await kartenBild('drei')];
    await lege({ buecher: [b], karten: [figur('Mira', b, { bilder: [k1, k2, k3] })] });
    await zeige(b);
    await aendere('mira');
    expect(qa('[data-bild]', blatt('figur'))).toHaveLength(3);
    const hauptbild = () => bilder(qa('[data-bild][data-haupt="true"]', blatt('figur'))[0]);
    await vi.waitFor(() => expect(hauptbild()).toEqual([schnitt('eins')]), W);
    await bildAktion('figur', 2, 'loeschen');
    await bildAktion('figur', 1, 'haupt');
    expect(qa('[data-bild][data-haupt="true"]', blatt('figur'))).toHaveLength(1);
    expect(hauptbild()).toEqual([schnitt('zwei')]);
    const i = Number(q('[data-bild][data-haupt="true"]', blatt('figur'))!.getAttribute('data-bild'));
    await bildAktion('figur', i, 'ausschnitt');
    await tippe(await da('[data-zuschnitt-uebernehmen]'));
    await weg('[data-zuschnitt-uebernehmen]');
    await sichere('figur');
    let f = (await figurVon('mira'))!;
    expect(f.bilder.map((x) => x.id)).toEqual([k2.id, k1.id]);
    expect(f.bilder[0].ausschnittId, 'neuer Ausschnitt').not.toBe(k2.ausschnittId);
    // Ohne Canvas ist der neue Ausschnitt das ganze Bild: Er kommt aus dem gespeicherten Ausgangsbild.
    expect(await (await figurenLager()).bildLaden(f.bilder[0].ausschnittId)).toBe(ganz('zwei'));
    expect(await bilderIds()).toEqual(f.bilder.flatMap((x) => [x.id, x.ausschnittId]).sort());
    await zeige(b);
    await vi.waitFor(() => expect(bilder(inUebersicht('mira')!)).toEqual([ganz('zwei')]), W);
    await aendere('mira');
    await bildAktion('figur', 0, 'loeschen');
    await sichere('figur');
    f = (await figurVon('mira'))!;
    expect(f.bilder).toEqual([k1]);
    expect(await bilderIds()).toEqual([k1.id, k1.ausschnittId].sort());
  });
});

describe('REQ-191 Verwerfen', () => {
  async function mitBildern() {
    const b = buch('Rabenruf');
    const m = figur('Mira', b, { bilder: [await kartenBild('eins'), await kartenBild('zwei')] });
    await lege({ buecher: [b], karten: [m] });
    await zeige(b);
    await aendere('mira');
    return { b, m, vorher: await bilderIds() };
  }

  it('[REQ-191/AK-11] Name und Bilder geändert, „✕“, verwerfen: alter Stand mit allen alten Bildern, nichts Neues gespeichert', async () => {
    const { b, m, vorher } = await mitBildern();
    await eintragen('figur', 'name', 'Anders');
    await bildAktion('figur', 0, 'loeschen');
    await bildHinzufuegen('figur', url('neu'));
    await kreuz('figur');
    await antworte(false, /Änderungen verwerfen\?/);
    expect(feld('figur', 'name')).toHaveValue('Anders');
    expect(qa('[data-bild]', blatt('figur'))).toHaveLength(2);
    await kreuz('figur');
    await antworte(true);
    await weg('[data-blatt-figur]');
    expect(await figurVon('mira')).toEqual(m);
    expect(await bilderIds()).toEqual(vorher);
    await zeige(b);
    await vi.waitFor(() => expect(bilder(inUebersicht('mira')!)).toEqual([schnitt('eins')]), W);
  });

  it.each(['Android-Zurück', 'Abdunklung'])('[REQ-191/AK-11] %s fragt bei Änderungen ebenso', async (weg0) => {
    await mitBildern();
    await eintragen('figur', 'name', 'Anders');
    if (weg0 === 'Android-Zurück') await androidZurueck();
    else await tippe(qa('[data-blatt-hintergrund]').at(-1));
    await antworte(true, /Änderungen verwerfen\?/);
    await weg('[data-blatt-figur]');
    expect((await figurVon('mira'))?.name).toBe('Mira');
  });

  it('[REQ-191/AK-11] ohne Änderungen schließt „✕“ ohne Rückfrage', async () => {
    await mitBildern();
    await kreuz('figur');
    await weg('[data-blatt-figur]');
    expect(frage()).toBeNull();
  });
});

describe('REQ-191 Löschen', () => {
  async function mitRuben() {
    const [b1, b2] = baende();
    const [m, r] = [figur('Mira', b1, { bilder: [await kartenBild('Mira')] }), figur('Ruben', b1, { bilder: [await kartenBild('r1'), await kartenBild('r2')] })];
    const o = ort('Rabenturm', b1, { figurIds: ['mira', 'ruben'], szenen: [szene('Sturm', b1, { figurIds: ['ruben', 'mira'], text: 'Es blitzt.' })] });
    await lege({
      sagas: { S: [b1, b2] },
      karten: [m, r, o],
      beziehungen: [beziehung(m, r, [[b1, 'Feinde']]), beziehung(r, m, [[b1, 'Mentor']], false)],
      zitate: [zitat('Nie wieder.', b1, { sprecher: 'Ruben', figurId: 'ruben' })],
    });
    return { b1, b2 };
  }

  it('[REQ-191/AK-12] „Figur löschen“ bestätigt: Figur, Bilder, Beziehungen weg; Szene und Ort ohne sie; Zitat mit Namen als Text', async () => {
    const { b1, b2 } = await mitRuben();
    await zeige(b1);
    await aendere('ruben');
    await tippe(imBlatt('figur', '[data-loeschen]'));
    await antworte(true);
    await vi.waitFor(async () => expect(await figurVon('ruben')).toBeUndefined(), W);
    expect(q('[data-kartenansicht]')).toBeNull();
    expect(ids()).toEqual(['mira']);
    expect(await (await figurenLager()).alleBeziehungen()).toEqual([]);
    expect(await bilderIds()).toHaveLength(2);
    const o = (await ortVon('rabenturm'))!;
    expect(o.figurIds).toEqual(['mira']);
    expect(o.szenen).toMatchObject([{ titel: 'Sturm', text: 'Es blitzt.', figurIds: ['mira'] }]);
    expect(await zitatVon('nie-wieder.')).toMatchObject({ sprecher: 'Ruben' });
    expect((await zitatVon('nie-wieder.'))?.figurId).toBeUndefined();
    for (const b of [b2, b1]) {
      await zeige(b);
      expect(ids()).toEqual(['mira']);
      await oeffne('mira');
      expect(teil('beziehungen')).toBeNull();
    }
    await zeige(b1, 'notizbuch');
    const s = await da('[data-zitat] [data-zitat-sprecher]');
    expect(norm(s.textContent)).toBe('Ruben');
    expect(istKnopf(s)).toBe(false);
  });

  it('[REQ-191/AK-12] Rückfrage abgebrochen: alles unverändert', async () => {
    const { b1 } = await mitRuben();
    const l = await figurenLager();
    const vorher = [await l.alleKarten(), await l.alleBeziehungen(), await bilderIds(), await zitatVon('nie-wieder.')];
    await zeige(b1);
    await aendere('ruben');
    await tippe(imBlatt('figur', '[data-loeschen]'));
    await antworte(false);
    const n = await figurenLager();
    expect([await n.alleKarten(), await n.alleBeziehungen(), await bilderIds(), await zitatVon('nie-wieder.')]).toEqual(vorher);
  });
});
