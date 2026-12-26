/**
 * Akzeptanztests REQ-197 – Zitate mit Figuren verknüpfen: Vorschläge, antippbarer Name, Zitate auf der Karte.
 * Abgeleitet aus dem REQ-Text; Kennungen laut sprints/sprint-18/plan-0.18.8.md. Oberfläche auf dem Standardspeicher.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType, CSSProperties } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import type { Beziehung, BuchRef, Figur, KartenBild, Ort } from '@/domain/figuren';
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
const figurMitName = async (name: string) => (await (await figurenLager()).alleKarten()).find((k): k is Figur => k.art === 'figur' && k.name === name);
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
async function starteApp() {
  await warte(60);
  cleanup();
  vi.resetModules();
  const App = (await import('@/App')).default as unknown as Komp;
  render(<App bildquelle={quelle} />);
  await screen.findByRole('navigation', { name: 'Hauptnavigation' }, W);
  await warte(100);
}

// ------------------------------------------------------------------ Übersicht und Karten
type Art = 'figur' | 'ort' | 'szene';
const abschnittVon = (a: 'figuren' | 'orte') => q(`[data-figuren-abschnitt="${a}"]`)!;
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
/** Standfälle: Saga „Rabenkrone“ mit Band 1 bis 3. */
const baende = () => [buch('Rabenruf', 1), buch('Rabenflug', 2), buch('Rabenkrone', 3)] as const;
// ============================================================ Ende Kopf

const eintrag = (id: string) => q(`[data-zitat="${id}"]`)!;
const sprecher = (id: string) => q('[data-zitat-sprecher]', eintrag(id));
/** Name am Zitat und ob er zur Karte führt. */
const amZitat = (id: string) => [norm(sprecher(id)?.textContent), !!sprecher(id) && istKnopf(sprecher(id)!)];
const zfeld = (n: 'text' | 'sprecher' | 'seite') => q<HTMLInputElement>(`[data-zitat-feld="${n}"]`);
const vorschlaege = () => qa('[data-figur-vorschlag]').map((v) => v.getAttribute('data-figur-vorschlag'));
async function zitatSichern() {
  await tippe(q('[data-blatt-sichern="zitat"]'));
  await vi.waitFor(() => expect(zfeld('text')).toBeNull(), W);
  await warte(100);
}
/** Neues Zitat im Notizbuch; „Wer sagt es?“ ist danach ausgefüllt, noch nicht gesichert. */
async function neuesZitat(text: string, wer: string) {
  await tippe(q('[data-zitat-hinzufuegen], [data-zitat-plus]'));
  await schreibe(zfeld('text'), text);
  await schreibe(zfeld('sprecher'), wer);
}
const oeffneZitat = async (id: string) => {
  await tippe(q('[data-zitat-text]', eintrag(id)));
  await da('[data-zitat-feld="text"]');
};
const mitText = async (text: string) => (await (await zitatLager()).alle()).find((z) => z.text === text)!;
/** Öffnet und sichert eine Figur ohne Änderung bzw. mit neuem Namen. */
async function figurSichern(b: Buch, id: string, name?: string) {
  await zeige(b);
  await aendere(id);
  if (name) await eintragen('figur', 'name', name);
  await sichere('figur');
  await warte(80);
}
async function miraUndOtmar() {
  const b = buch('Rabenruf', 1);
  await lege({ buecher: [b], karten: [figur('Mira Falkenrath', b, { id: 'mira', beinamen: 'Rabe', bilder: [await kartenBild('Mira')] }), figur('Otmar Brand', b, { id: 'otmar' })] });
  return b;
}
const mitMira = (b: Buch, text: string, f: Partial<Zitat> = {}) => zitat(text, b, { sprecher: 'Mira Falkenrath', figurId: 'mira', ...f });

describe('REQ-197 Vorschläge und Verknüpfen', () => {
  it.each(['mi', 'rab', 'FALKEN', 'ira'])('[REQ-197/AK-1] „%s“ schlägt nur „Mira Falkenrath“ mit Bild vor, darunter „Nur … als Text eintragen“', async (eingabe) => {
    await zeige(await miraUndOtmar(), 'notizbuch');
    await neuesZitat('Nie wieder.', eingabe);
    await vi.waitFor(() => expect(vorschlaege()).toEqual(['mira']), W);
    const v = q('[data-figur-vorschlag="mira"]')!;
    expect(worte(v)).toContain('Mira Falkenrath');
    await vi.waitFor(() => expect(bilder(v)).toEqual([schnitt('Mira')]), W);
    expect(norm(q('[data-nur-text]')?.textContent)).toBe(`Nur „${eingabe}“ als Text eintragen`);
    expect(v.compareDocumentPosition(q('[data-nur-text]')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('[REQ-197/AK-1] leeres Feld bzw. unpassender Text: keine Figur vorgeschlagen', async () => {
    await zeige(await miraUndOtmar(), 'notizbuch');
    await neuesZitat('Nie wieder.', '');
    expect(vorschlaege()).toEqual([]);
    await schreibe(zfeld('sprecher'), 'xyz');
    expect(vorschlaege()).toEqual([]);
  });

  it.each(['mi', 'rab'])('[REQ-197/AK-2] über „%s“ gewählt und gesichert: Name antippbar, öffnet die Karte statt des Zitats, auch nach Neustart', async (eingabe) => {
    const b = await miraUndOtmar();
    await zeige(b, 'notizbuch');
    await neuesZitat('Nie wieder.', eingabe);
    await tippe(await da('[data-figur-vorschlag="mira"]'));
    expect(zfeld('sprecher')).toHaveValue('Mira Falkenrath');
    await zitatSichern();
    const z = await mitText('Nie wieder.');
    expect(z).toMatchObject({ sprecher: 'Mira Falkenrath', figurId: 'mira' });
    for (const neustart of [false, true]) {
      if (neustart) await zeige(b, 'notizbuch');
      expect(amZitat(z.id)).toEqual(['Mira Falkenrath', true]);
      await tippe(sprecher(z.id));
      await da('[data-kartenansicht="figur"]');
      await offen('figur', 'Mira Falkenrath');
      expect(zfeld('text'), 'Zitat nicht zum Ändern geöffnet').toBeNull();
      await schliesse();
    }
  });

  it.each(['mit „Nur … als Text eintragen“', 'direkt'])('[REQ-197/AK-3] „mi“ %s gesichert: nicht antippbarer Text', async (wie) => {
    await zeige(await miraUndOtmar(), 'notizbuch');
    await neuesZitat('Nie wieder.', 'mi');
    if (wie !== 'direkt') await tippe(q('[data-nur-text]'));
    await zitatSichern();
    const z = await mitText('Nie wieder.');
    expect(amZitat(z.id)).toEqual(['mi', false]);
    expect(z.figurId).toBeUndefined();
  });

  it.each([['Miras Mutter', 'Miras Mutter'], ['', '']])('[REQ-197/AK-4] Sprecher zu „%s“ geändert: Verknüpfung gelöst, nicht mehr auf der Karte', async (wer, anzeige) => {
    const b = await miraUndOtmar();
    await lege({ zitate: [mitMira(b, 'Eins')] });
    await zeige(b, 'notizbuch');
    await oeffneZitat('eins');
    await schreibe(zfeld('sprecher'), wer);
    await zitatSichern();
    expect(amZitat('eins')).toEqual([anzeige, false]);
    expect((await zitatVon('eins'))?.figurId).toBeUndefined();
    await zeige(b);
    await oeffne('mira');
    expect(teil('zitate')).toBeNull();
  });

  it('[REQ-197/AK-4] nur Text und Seite geändert: die Verknüpfung bleibt', async () => {
    const b = await miraUndOtmar();
    await lege({ zitate: [mitMira(b, 'Eins')] });
    await zeige(b, 'notizbuch');
    await oeffneZitat('eins');
    await schreibe(zfeld('text'), 'Zwei');
    await schreibe(zfeld('seite'), '7');
    await zitatSichern();
    expect(await zitatVon('eins')).toMatchObject({ text: 'Zwei', seite: 7, figurId: 'mira' });
    expect(amZitat('eins')).toEqual(['Mira Falkenrath', true]);
  });

  it('[REQ-197/AK-10] Spoilerschutz: „Ruben“ ab Band 2 wird in Band 1 nicht vorgeschlagen und ist dort nicht antippbar', async () => {
    const [b1, b2] = baende();
    const z = (id: string, b: Buch) => zitat(id, b, { sprecher: 'Ruben', figurId: 'ruben' });
    await lege({ sagas: { S: [b1, b2] }, karten: [figur('Ruben', b2)], zitate: [z('Eins', b1), z('Zwei', b2)] });
    await zeige(b1, 'notizbuch');
    expect(amZitat('eins')).toEqual(['Ruben', false]);
    await neuesZitat('Drei', 'Ru');
    expect(vorschlaege()).toEqual([]);
    await zeige(b2, 'notizbuch');
    expect(amZitat('zwei')).toEqual(['Ruben', true]);
    await neuesZitat('Vier', 'Ru');
    expect(vorschlaege()).toEqual(['ruben']);
  });
});

describe('REQ-197 Zitate auf der Karte', () => {
  it('[REQ-197/AK-5] nach Band und Seite sortiert; aus Band 1 nur die aus Band 1', async () => {
    const [b1, b2] = baende();
    await lege({
      sagas: { S: [b1, b2] },
      karten: [figur('Mira Falkenrath', b1, { id: 'mira' })],
      zitate: [mitMira(b1, 'Hundertzwölf', { seite: 112 }), mitMira(b2, 'Fünf', { seite: 5 }), mitMira(b1, 'Zwanzig', { seite: 20 }), zitat('Fremd', b1, { sprecher: 'Otmar', seite: 1 })],
    });
    const stellen = () => worte(teil('zitate')).match(/Band \d+, S\. \d+/g);
    await zeige(b2);
    await oeffne('mira');
    expect(stellen()).toEqual(['Band 1, S. 20', 'Band 1, S. 112', 'Band 2, S. 5']);
    expect(worte(teil('zitate'))).not.toContain('Fremd');
    await zeige(b1);
    await oeffne('mira');
    expect(stellen()).toEqual(['Band 1, S. 20', 'Band 1, S. 112']);
    expect(kartenText()).not.toContain('Fünf');
  });
});

describe('REQ-197 Vorhandene Zitate', () => {
  it('[REQ-197/AK-6] beim Sichern einer neuen Figur wird nur der genaue Name in Büchern der Saga verknüpft', async () => {
    const [b1, b2] = baende();
    const fremd = buch('Fremdes Buch');
    const t = (text: string, b: Buch, wer: string) => zitat(text, b, { sprecher: wer });
    await lege({
      buecher: [fremd],
      sagas: { S: [b1, b2] },
      zitate: [t('genau', b1, ' mira falkenrath '), t('zweiter', b2, 'MIRA FALKENRATH'), t('vorname', b1, 'Mira'), t('beiname', b1, 'Rabe'), t('mehr', b1, 'Mira Falkenrath senior'), t('fremd', fremd, 'Mira Falkenrath')],
    });
    await zeige(b1);
    await neu('figur');
    await eintragen('figur', 'name', 'Mira Falkenrath');
    await eintragen('figur', 'beinamen', 'Rabe');
    await sichere('figur');
    const id = (await figurMitName('Mira Falkenrath'))!.id;
    await vi.waitFor(async () => expect((await zitatVon('genau'))?.figurId).toBe(id), W);
    expect((await zitatVon('zweiter'))?.figurId).toBe(id);
    for (const z of ['vorname', 'beiname', 'mehr', 'fremd']) expect((await zitatVon(z))?.figurId, z).toBeUndefined();
    await zeige(b1, 'notizbuch');
    expect(amZitat('genau')[1]).toBe(true);
    expect(amZitat('vorname')).toEqual(['Mira', false]);
    await zeige(fremd, 'notizbuch');
    expect(amZitat('fremd')).toEqual(['Mira Falkenrath', false]);
  });

  it('[REQ-197/AK-6] ein schon mit einer anderen Figur verknüpftes Zitat wird nicht umgehängt', async () => {
    const b = await miraUndOtmar();
    await lege({ zitate: [zitat('Eins', b, { sprecher: 'Otmar Brand', figurId: 'otmar' })] });
    await figurSichern(b, 'mira');
    expect(await zitatVon('eins')).toMatchObject({ sprecher: 'Otmar Brand', figurId: 'otmar' });
  });

  it('[REQ-197/AK-7] zwei Figuren „Lina“: das Zitat bleibt Text', async () => {
    const b = buch('Rabenruf');
    await lege({ buecher: [b], karten: [figur('Lina', b, { id: 'lina1' }), figur('Lina', b, { id: 'lina2' })], zitate: [zitat('Eins', b, { sprecher: 'Lina' })] });
    await figurSichern(b, 'lina1');
    expect((await zitatVon('eins'))?.figurId).toBeUndefined();
    await zeige(b, 'notizbuch');
    expect(amZitat('eins')).toEqual(['Lina', false]);
  });

  it('[REQ-197/AK-8] Umbenennen ändert den Namen in allen verknüpften Zitaten, auch im „Zitat des Tages“', async () => {
    const [b1, b2] = baende();
    await lege({ sagas: { S: [b1, b2] }, karten: [figur('Mira Falkenrath', b1, { id: 'mira' })], zitate: [mitMira(b1, 'Eins', { seite: 3 }), mitMira(b2, 'Zwei')] });
    await figurSichern(b1, 'mira', 'Mira Aster');
    await zeige(b1, 'notizbuch');
    expect(amZitat('eins')).toEqual(['Mira Aster', true]);
    await zeige(b2, 'notizbuch');
    expect(amZitat('zwei')).toEqual(['Mira Aster', true]);
    expect(await zitatVon('eins')).toMatchObject({ text: 'Eins', seite: 3 });
    await starteApp();
    const kachel = await da('[data-start-zitat]');
    expect(worte(kachel)).toContain('Mira Aster');
    expect(worte(kachel)).not.toContain('Falkenrath');
  });

  it('[REQ-197/AK-9] Figur gelöscht: das Zitat bleibt mit ihrem Namen als Text', async () => {
    const b = await miraUndOtmar();
    await lege({ zitate: [mitMira(b, 'Eins', { seite: 3 })] });
    await zeige(b);
    await aendere('mira');
    await tippe(imBlatt('figur', '[data-loeschen]'));
    await antworte(true);
    await vi.waitFor(async () => expect(await figurVon('mira')).toBeUndefined(), W);
    await zeige(b, 'notizbuch');
    expect(amZitat('eins')).toEqual(['Mira Falkenrath', false]);
    expect(await zitatVon('eins')).toMatchObject({ text: 'Eins', seite: 3, sprecher: 'Mira Falkenrath' });
  });
});

describe('REQ-197 „Nur als Text“', () => {
  /** Zitat „Eins“ mit „Mira“, ausdrücklich nur als Text eingetragen; es gibt „Mira“ und „Lina“. */
  async function nurText() {
    const b = buch('Rabenruf');
    await lege({ buecher: [b], karten: [figur('Mira', b), figur('Lina', b)] });
    await zeige(b, 'notizbuch');
    await neuesZitat('Eins', 'Mira');
    await tippe(q('[data-nur-text]'));
    await zitatSichern();
    return { b, id: (await mitText('Eins')).id };
  }

  it('[REQ-197/AK-11] „Mira“ bleibt Text, wenn die Figur gesichert wird, auch nach Änderung nur der Seite', async () => {
    const { b, id } = await nurText();
    await figurSichern(b, 'mira');
    await zeige(b, 'notizbuch');
    expect(amZitat(id)).toEqual(['Mira', false]);
    await oeffneZitat(id);
    await schreibe(zfeld('seite'), '9');
    await zitatSichern();
    await figurSichern(b, 'mira');
    await zeige(b, 'notizbuch');
    expect(amZitat(id)).toEqual(['Mira', false]);
    expect((await zitatVon(id))?.seite).toBe(9);
  });

  it('[REQ-197/AK-11] danach die Figur „Mira“ gewählt: verknüpft', async () => {
    const { b, id } = await nurText();
    await oeffneZitat(id);
    await schreibe(zfeld('sprecher'), 'Mir');
    await tippe(await da('[data-figur-vorschlag="mira"]'));
    await zitatSichern();
    await zeige(b, 'notizbuch');
    expect(amZitat(id)).toEqual(['Mira', true]);
  });

  it('[REQ-197/AK-11] Text zu „Lina“ geändert, direkt gesichert: beim nächsten Sichern von „Lina“ verknüpft', async () => {
    const { b, id } = await nurText();
    await oeffneZitat(id);
    await schreibe(zfeld('sprecher'), 'Lina');
    await zitatSichern();
    await figurSichern(b, 'lina');
    await zeige(b, 'notizbuch');
    expect(amZitat(id)).toEqual(['Lina', true]);
  });
});
