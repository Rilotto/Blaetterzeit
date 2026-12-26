/**
 * Akzeptanztests REQ-193 – Beziehungen zwischen Figuren: gegenseitig oder einseitig, mit Verlauf über die Bände.
 * Abgeleitet aus dem REQ-Text; Kennungen laut sprints/sprint-18/plan-0.18.8.md. Oberfläche auf dem Standardspeicher.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType, CSSProperties } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import type { Beziehung, BuchRef, Figur, Ort } from '@/domain/figuren';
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
const beziehung = (von: Figur, zu: Figur, staende: [Buch, string, string?][], gegenseitig = true): Beziehung => ({
  id: `${von.id}--${zu.id}--${kid(staende[0][1])}`,
  vonId: von.id,
  zuId: zu.id,
  gegenseitig,
  staende: staende.map(([b, art, notiz]) => ({ ab: ref(b), art, ...(notiz ? { notiz } : {}) })),
});

const st = () => import('@/storage');
const figurenLager = async () => (await st()).createFigurenRepository();
const zitatLager = async () => (await st()).createZitatRepository();
const listenLager = async () => (await st()).createListenRepository();
const buchLager = async () => (await st()).createBookRepository();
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
/** Standfälle: Saga „Rabenkrone“ mit Band 1 bis 3. */
const baende = () => [buch('Rabenruf', 1), buch('Rabenflug', 2), buch('Rabenkrone', 3)] as const;
// ============================================================ Ende Kopf

/** Stände je Beziehung auf der offenen Karte, z. B. [['Feinde, Band 1', 'Liebe, Band 2']]. */
const staende = () => qa('[data-beziehung]', karte()).map((b) => qa('[data-beziehung-stand]', b).map((s) => norm(s.textContent)));
const aktuell = () => qa('[data-beziehung-stand][data-aktuell="true"]', karte()).map((s) => norm(s.textContent));
/** Beziehungen auf der Karte einer Figur in einem Band. */
async function sehe(b: Buch, id: string) {
  await zeige(b);
  await oeffne(id);
  return staende();
}
const alleBez = async () => (await figurenLager()).alleBeziehungen();
/** Figur → Stift → „Beziehungen“ → neue Beziehung. */
async function neueBeziehung(id: string) {
  await aendere(id);
  await aufklappen('figur', 'beziehungen');
  await tippe(imBlatt('figur', '[data-beziehung-neu]'));
  await da('[data-blatt-beziehung]');
  await warte();
}
async function aendereBeziehung(id: string, bezId: string) {
  await aendere(id);
  await aufklappen('figur', 'beziehungen');
  await tippe(imBlatt('figur', `[data-beziehung="${bezId}"]`));
  await da('[data-blatt-beziehung]');
  await warte();
}
const zu = (id: string) => imBlatt('beziehung', `[data-beziehung-zu="${id}"]`);
const art = (a: string) => imBlatt('beziehung', `[data-beziehung-art="${a}"]`);
const umgekehrt = (w: 'ja' | 'nein') => imBlatt('beziehung', `[data-umgekehrt="${w}"]`);

/** Saga mit drei Bänden, Mira – Ruben mit den genannten Ständen. */
async function welt(...st0: [0 | 1 | 2, string, string?][]) {
  const b = baende();
  const [m, r] = [figur('Mira', b[0]), figur('Ruben', b[0])];
  const bez = st0.length ? [beziehung(m, r, st0.map(([i, a, n]) => [b[i], a, n]))] : [];
  await lege({ sagas: { S: [...b] }, karten: [m, r], beziehungen: bez });
  return { b1: b[0], b2: b[1], b3: b[2], id: bez[0]?.id ?? '' };
}

describe('REQ-193 Anlegen', () => {
  it('[REQ-193/AK-1] gegenseitig „Feinde“: auf beiden Karten die andere Figur mit „Feinde, Band 1“, auch nach Neustart', async () => {
    const { b1 } = await welt();
    await zeige(b1);
    await neueBeziehung('mira');
    expect(zu('mira'), 'sich selbst nicht wählbar').toBeNull();
    for (const a of ['Familie', 'Freunde', 'Liebe', 'Feinde', 'Verbündete', 'Mentor']) expect(art(a), a).not.toBeNull();
    await tippe(zu('ruben'));
    await tippe(art('Liebe'));
    await tippe(art('Feinde'));
    expect(wahl('beziehung', 'data-beziehung-art')).toEqual(['Feinde']);
    expect([norm(umgekehrt('ja')!.textContent), norm(umgekehrt('nein')!.textContent)]).toEqual(['Ja, für beide', 'Nein, nur Mira']);
    await tippe(umgekehrt('ja'));
    await eintragen('beziehung', 'notiz', 'seit dem Brand');
    await sichere('beziehung');
    for (const [id, andere] of [['mira', 'Ruben'], ['ruben', 'Mira']]) {
      expect(await sehe(b1, id)).toEqual([['Feinde, Band 1']]);
      expect(worte(teil('beziehungen'))).toContain(andere);
      expect(worte(teil('beziehungen'))).toContain('seit dem Brand');
      expect(worte(teil('beziehungen'))).not.toContain('einseitig');
    }
  });

  it('[REQ-193/AK-2] eigene Art, „Nein, nur Mira“: auf „Miras“ Karte mit „einseitig“, auf „Otmars“ nicht', async () => {
    const b = buch('Rabenruf', 1);
    await lege({ sagas: { S: [b] }, karten: [figur('Mira', b), figur('Otmar', b)] });
    await zeige(b);
    await neueBeziehung('mira');
    await tippe(zu('otmar'));
    await tippe(art('eigene'));
    await schreibe(feld('beziehung', 'beziehung-art'), 'vertraut ihm nicht', true);
    await tippe(umgekehrt('nein'));
    await sichere('beziehung');
    expect(await sehe(b, 'mira')).toEqual([['vertraut ihm nicht, Band 1']]);
    expect(worte(teil('beziehungen'))).toContain('einseitig');
    await zeige(b);
    await oeffne('otmar');
    expect(teil('beziehungen')).toBeNull();
  });

  it.each([
    ['Figur', false, true, true],
    ['Art', true, false, true],
    ['Antwort auf „Gilt das auch umgekehrt?“', true, true, false],
  ])('[REQ-193/AK-3] ohne %s: nichts gespeichert, das Fehlende hervorgehoben, keine Vorauswahl', async (_n, mitFigur, mitArt, mitAntwort) => {
    const { b1 } = await welt();
    await zeige(b1);
    await neueBeziehung('mira');
    for (const a of ['data-umgekehrt', 'data-beziehung-art', 'data-beziehung-zu']) expect(wahl('beziehung', a), a).toEqual([]);
    if (mitFigur) await tippe(zu('ruben'));
    if (mitArt) await tippe(art('Liebe'));
    if (mitAntwort) await tippe(umgekehrt('ja'));
    await druecke('beziehung');
    expect(blatt('beziehung')).toBeInTheDocument();
    expect(await alleBez()).toEqual([]);
    expect([markiert(zu('ruben')), markiert(art('Liebe')), markiert(umgekehrt('ja'))]).toEqual([!mitFigur, !mitArt, !mitAntwort]);
  });

  it('[REQ-193/AK-4] „Seit“: Band 2 vorausgewählt, Band 1 wählbar und wirksam', async () => {
    const { b1, b2 } = await welt();
    await zeige(b2);
    await neueBeziehung('mira');
    expect(wahl('beziehung', 'data-seit')).toEqual([b2.id]);
    await tippe(imBlatt('beziehung', `[data-seit="${b1.id}"]`));
    await tippe(zu('ruben'));
    await tippe(art('Freunde'));
    await tippe(umgekehrt('ja'));
    await sichere('beziehung');
    expect(await sehe(b1, 'mira')).toEqual([['Freunde, Band 1']]);
  });

  it('[REQ-193/AK-4] Buch ohne Saga: kein „Seit“, es gilt dieses Buch', async () => {
    const b = buch('Allein');
    await lege({ buecher: [b, buch('Anderes')], karten: [figur('Mira', b), figur('Ruben', b)] });
    await zeige(b);
    await neueBeziehung('mira');
    expect(qa('[data-seit]', blatt('beziehung'))).toHaveLength(0);
    await tippe(zu('ruben'));
    await tippe(art('Familie'));
    await tippe(umgekehrt('ja'));
    await sichere('beziehung');
    expect((await alleBez())[0].staende).toEqual([{ ab: ref(b), art: 'Familie' }]);
  });

  it('[REQ-193/AK-5] zweite Beziehung zwischen denselben Figuren: beide stehen auf der Karte', async () => {
    const { b1 } = await welt([0, 'Familie']);
    await zeige(b1);
    await neueBeziehung('mira');
    await tippe(zu('ruben'));
    await tippe(art('Verbündete'));
    await tippe(umgekehrt('ja'));
    await sichere('beziehung');
    expect((await sehe(b1, 'mira')).flat().sort()).toEqual(['Familie, Band 1', 'Verbündete, Band 1']);
    expect((await sehe(b1, 'ruben')).flat().sort()).toEqual(['Familie, Band 1', 'Verbündete, Band 1']);
  });
});

describe('REQ-193 Ändern', () => {
  it.each(['mira', 'ruben'])('[REQ-193/AK-6] neuer Stand ab Band 2 (geändert bei „%s“): beide Karten zeigen den Verlauf, Band 1 nur den alten', async (bei) => {
    const { b1, b2, b3, id } = await welt([0, 'Feinde', 'seit dem Brand']);
    await zeige(b2);
    await aendereBeziehung(bei, id);
    expect(wahl('beziehung', 'data-beziehung-art')).toEqual(['Feinde']);
    await tippe(art('Liebe'));
    expect(norm(imBlatt('beziehung', '[data-stand="neu"]')!.textContent)).toBe('Neuer Stand ab Band 2');
    expect(norm(imBlatt('beziehung', '[data-stand="ueberschreiben"]')!.textContent)).toBe('Alten Stand überschreiben');
    expect(wahl('beziehung', 'data-stand')).toEqual(['neu']);
    await eintragen('beziehung', 'notiz', 'heimlich');
    await sichere('beziehung');
    for (const f of ['mira', 'ruben']) {
      for (const b of [b2, b3]) {
        expect(await sehe(b, f)).toEqual([['Feinde, Band 1', 'Liebe, Band 2']]);
        expect(aktuell()).toEqual(['Liebe, Band 2']);
        expect(worte(teil('beziehungen'))).toContain('heimlich');
      }
      expect(await sehe(b1, f)).toEqual([['Feinde, Band 1']]);
      expect(aktuell()).toEqual(['Feinde, Band 1']);
      expect(worte(teil('beziehungen'))).toContain('seit dem Brand');
      expect(kartenText()).not.toMatch(/Liebe|heimlich/);
    }
  });

  it('[REQ-193/AK-7] „Alten Stand überschreiben“: in Band 1 und 2 nur „Liebe, Band 1“', async () => {
    const { b1, b2, id } = await welt([0, 'Feinde']);
    await zeige(b2);
    await aendereBeziehung('mira', id);
    await tippe(art('Liebe'));
    await tippe(imBlatt('beziehung', '[data-stand="ueberschreiben"]'));
    await sichere('beziehung');
    for (const b of [b1, b2]) expect(await sehe(b, 'mira')).toEqual([['Liebe, Band 1']]);
  });

  it('[REQ-193/AK-7] überschrieben wird der in diesem Band aktuelle Stand, frühere und spätere bleiben', async () => {
    const { b3, id } = await welt([0, 'Feinde'], [1, 'Freunde']);
    await zeige(b3);
    await aendereBeziehung('mira', id);
    await tippe(art('Liebe'));
    await tippe(imBlatt('beziehung', '[data-stand="ueberschreiben"]'));
    await sichere('beziehung');
    expect(await sehe(b3, 'mira')).toEqual([['Feinde, Band 1', 'Liebe, Band 2']]);
  });

  it('[REQ-193/AK-8] Stand stammt aus dem geöffneten Buch: keine Wahl, er wird ersetzt', async () => {
    const { b2, id } = await welt([0, 'Feinde'], [1, 'Liebe']);
    await zeige(b2);
    await aendereBeziehung('mira', id);
    await tippe(art('Verbündete'));
    expect(imBlatt('beziehung', '[data-stand]')).toBeNull();
    await sichere('beziehung');
    expect(await sehe(b2, 'mira')).toEqual([['Feinde, Band 1', 'Verbündete, Band 2']]);
  });

  it('[REQ-193/AK-9] neuer Stand vor einem späteren: Reihenfolge nach Band, „Liebe“ in Band 2 nirgends zu sehen', async () => {
    const { b2, b3, id } = await welt([0, 'Feinde'], [2, 'Liebe', 'am Ende']);
    await zeige(b2);
    await oeffne('mira');
    expect(kartenText()).not.toMatch(/Liebe|Band 3|am Ende/);
    await schliesse();
    await aendereBeziehung('mira', id);
    expect(worte(blatt('beziehung'))).not.toMatch(/Band 3|am Ende/);
    expect(wahl('beziehung', 'data-beziehung-art')).toEqual(['Feinde']);
    await tippe(art('Verbündete'));
    await sichere('beziehung');
    expect(await sehe(b2, 'mira')).toEqual([['Feinde, Band 1', 'Verbündete, Band 2']]);
    expect(await sehe(b3, 'mira')).toEqual([['Feinde, Band 1', 'Verbündete, Band 2', 'Liebe, Band 3']]);
    expect(aktuell()).toEqual(['Liebe, Band 3']);
  });

  it('[REQ-193/AK-9] Zwischenband 1,5 ordnet sich zwischen Band 1 und 2 ein', async () => {
    const [b1, b2] = baende();
    const b15 = buch('Zwischenspiel', 1.5);
    const [m, r] = [figur('Mira', b1), figur('Ruben', b1)];
    const x = beziehung(m, r, [[b1, 'Feinde'], [b2, 'Liebe']]);
    await lege({ sagas: { S: [b1, b2, b15] }, karten: [m, r], beziehungen: [x] });
    await zeige(b15);
    await aendereBeziehung('mira', x.id);
    await tippe(art('Freunde'));
    await sichere('beziehung');
    expect(await sehe(b15, 'mira')).toEqual([['Feinde, Band 1', 'Freunde, Band 1,5']]);
    expect(await sehe(b2, 'mira')).toEqual([['Feinde, Band 1', 'Freunde, Band 1,5', 'Liebe, Band 2']]);
  });

  it('[REQ-193/AK-6] ohne Bandnummer steht der Buchtitel statt „Band n“, auch am neuen Stand', async () => {
    const [b1] = baende();
    const nebel = buch('Nebelbuch');
    const [m, r] = [figur('Mira', b1), figur('Ruben', b1)];
    const x = beziehung(m, r, [[b1, 'Feinde']]);
    await lege({ sagas: { S: [b1, nebel] }, karten: [m, r], beziehungen: [x] });
    await zeige(nebel);
    await aendereBeziehung('mira', x.id);
    await tippe(art('Liebe'));
    expect(norm(imBlatt('beziehung', '[data-stand="neu"]')!.textContent)).toBe('Neuer Stand ab Nebelbuch');
    await sichere('beziehung');
    expect(await sehe(nebel, 'mira')).toEqual([['Feinde, Rabenruf', 'Liebe, Nebelbuch']]);
    expect(aktuell()).toEqual(['Liebe, Nebelbuch']);
  });
});

describe('REQ-193 Spoilerschutz, Löschen, Verwerfen', () => {
  it('[REQ-193/AK-10] Beziehung ab Band 2 und Beziehung zu einer Figur ab Band 2: beide fehlen in Band 1, erscheinen in Band 2', async () => {
    const [b1, b2] = baende();
    const [m, r, l] = [figur('Mira', b1), figur('Ruben', b1), figur('Lina', b2)];
    await lege({ sagas: { S: [b1, b2] }, karten: [m, r, l], beziehungen: [beziehung(m, r, [[b2, 'Liebe']]), beziehung(m, l, [[b1, 'Familie']])] });
    await zeige(b1);
    await oeffne('mira');
    expect(teil('beziehungen')).toBeNull();
    expect(kartenText()).not.toMatch(/Ruben|Lina|Liebe|Familie/);
    expect((await sehe(b2, 'mira')).flat().sort()).toEqual(['Familie, Band 1', 'Liebe, Band 2']);
  });

  it('[REQ-193/AK-10] nach dem Löschen von Band 2 bleibt der Stand für Band 1 verborgen und trägt in Band 3 „Band 2“', async () => {
    const { b1, b2, b3 } = await welt([0, 'Feinde'], [1, 'Liebe']);
    await buchLoeschen(b2);
    expect(await sehe(b1, 'mira')).toEqual([['Feinde, Band 1']]);
    expect(await sehe(b3, 'mira')).toEqual([['Feinde, Band 1', 'Liebe, Band 2']]);
  });

  it('[REQ-193/AK-11] „Beziehung löschen“: abgebrochen unverändert, bestätigt auf beiden Karten und in allen Bänden weg', async () => {
    const { b1, b2, id } = await welt([0, 'Feinde'], [1, 'Liebe']);
    const vorher = await alleBez();
    await zeige(b2);
    await aendereBeziehung('ruben', id);
    await tippe(imBlatt('beziehung', '[data-loeschen]'));
    await antworte(false);
    expect(await alleBez()).toEqual(vorher);
    await zeige(b2);
    await aendereBeziehung('ruben', id);
    await tippe(imBlatt('beziehung', '[data-loeschen]'));
    await antworte(true);
    await vi.waitFor(async () => expect(await alleBez()).toEqual([]), W);
    for (const b of [b1, b2])
      for (const f of ['mira', 'ruben']) {
        await zeige(b);
        await oeffne(f);
        expect(teil('beziehungen')).toBeNull();
      }
  });

  it('[REQ-193/AK-12] andere Art gewählt, „✕“, verwerfen: Art, Notiz und Stände unverändert', async () => {
    const { b2, id } = await welt([0, 'Feinde', 'seit dem Brand']);
    const vorher = await alleBez();
    await zeige(b2);
    await aendereBeziehung('mira', id);
    await tippe(art('Liebe'));
    await eintragen('beziehung', 'notiz', 'anders');
    await kreuz('beziehung');
    await antworte(false, /Änderungen verwerfen\?/);
    expect(wahl('beziehung', 'data-beziehung-art')).toEqual(['Liebe']);
    await kreuz('beziehung');
    await antworte(true);
    await weg('[data-blatt-beziehung]');
    expect(await alleBez()).toEqual(vorher);
  });
});
