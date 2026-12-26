/**
 * Akzeptanztests REQ-195 – Profil › „Charakterkarten“ und die Kartenstile Reisetagebuch, Filmplakat, Sammelkarte.
 * Abgeleitet aus dem REQ-Text; Kennungen laut sprints/sprint-18/plan-0.18.8.md. Ganze App auf dem Standardspeicher.
 * Feinheiten der Optik prüft der CEO; jsdom misst kein Layout, geprüft wird daher, dass nichts abgeschnitten werden kann.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import type { Beziehung, BuchRef, Figur, KartenBild, Ort, Szene } from '@/domain/figuren';
import type { Zitat } from '@/domain/zitat';
import { APP_VERSION } from '@/plattform/version';
import type { EinstellungSchluessel } from '@/storage';
import { farbdesigns, type FarbdesignId } from '@/theme';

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
async function reiterOeffnen(reiter: string) {
  await tippe(await da(`[data-reiter="${reiter}"]`));
  await da(reiter === 'figuren' ? '[data-figuren-abschnitt="orte"]' : `[data-reiter-bereich="${reiter}"]`);
  await warte(80);
}
/** Ganze App: Seite „Bücher“ → Buch → Reiter „Figuren & Orte“. */
async function zeigeInApp(b: Buch) {
  await starteApp();
  await tippe(within(screen.getByRole('navigation', { name: 'Hauptnavigation' })).getByRole('button', { name: 'Bücher' }));
  const abschnitt = await da('[data-abschnitt="alle-buecher"]');
  await vi.waitFor(() => expect(textEls(b.titel, abschnitt).length).toBeGreaterThan(0), W);
  await tippe(textEls(b.titel, abschnitt)[0]);
  await reiterOeffnen('figuren');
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
const inUebersicht = (id: string) => q(`[data-figuren-abschnitt] [data-karte="${id}"]`);
/** Oberste geöffnete Karte. */
const karte = () => qa('[data-kartenansicht]').at(-1)!;
const kartenText = () => worte(karte());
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
// ============================================================ Ende Kopf

const STILE = [
  ['reisetagebuch', 'Reisetagebuch'],
  ['filmplakat', 'Filmplakat'],
  ['sammelkarte', 'Sammelkarte'],
] as const;
const zeile = () => q('[data-profil-zeile="charakterkarten"]')!;
const fenster = () => screen.queryByRole('dialog', { name: 'Charakterkarten' });
async function profil() {
  await starteApp();
  await tippe(within(screen.getByRole('navigation', { name: 'Hauptnavigation' })).getByRole('button', { name: 'Profil' }));
  await da('[data-profil-karte]');
  await warte(80);
}
async function oeffneFenster() {
  await tippe(zeile());
  await vi.waitFor(() => expect(fenster()).not.toBeNull(), W);
  await warte();
}
const LANGER_NAME = 'Donaudampfschifffahrtsgesellschaftskapitänin Mira Falkenrath';
const LANGER_TEXT = `Anfang ${'Rabenwindsturm '.repeat(132)}Ende.`;
/** Alles ausgefüllt: Figur, Ort und Szene. */
async function vollerBestand(einstellungen: Bestand['einstellungen'] = {}, mitBild = true) {
  const b = buch('Rabenruf', 1);
  const bild = async (n: string) => (mitBild ? [await kartenBild(n)] : []);
  const m = figur('Mira', b, {
    name: LANGER_NAME,
    beinamen: 'Rabe',
    rolle: 'Hauptfigur',
    steckbrief: { alter: '21', beruf: 'Kapitänin' },
    eigene: [{ name: 'Waffe', wert: 'Bogen' }],
    status: [{ ab: ref(b), wert: 'verschollen' }],
    eigenschaften: ['loyal'],
    eindruck: LANGER_TEXT,
    wunschbesetzung: 'Eine Schauspielerin',
    bilder: await bild('Mira'),
  });
  const r = figur('Ruben', b, { bilder: await bild('Ruben') });
  const o = ort('Rabenturm', b, {
    ortsart: 'Turm',
    beschreibung: LANGER_TEXT,
    figurIds: ['mira'],
    bilder: await bild('Turm'),
    szenen: [szene('Sturm', b, { text: 'Es blitzt.', seite: 12, figurIds: ['mira'], bilder: await bild('Sturm') })],
  });
  await lege({
    sagas: { S: [b] },
    karten: [m, r, o],
    beziehungen: [beziehung(m, r, [[b, 'Feinde', 'seit dem Brand']])],
    zitate: [zitat('Nie wieder.', b, { sprecher: LANGER_NAME, figurId: 'mira', seite: 9 })],
    einstellungen,
  });
  return b;
}
const stelleEin = async (e: NonNullable<Bestand['einstellungen']>) => void (await lege({ einstellungen: e }));
/** Öffnet nacheinander Figuren-, Orts- und Szenenkarte und ruft jeweils `pruefe` auf. */
async function alleKarten(b: Buch, pruefe: (art: Art) => void | Promise<void>) {
  await zeigeInApp(b);
  await oeffne('mira');
  await pruefe('figur');
  await schliesse();
  await oeffne('rabenturm', 'ort');
  await pruefe('ort');
  await tippe(q('[data-szene="sturm"]', karte()));
  await offen('szene', 'Es blitzt.');
  await pruefe('szene');
}
/** Eigenschaft samt Vererbung und CSS-Variablen aufgelöst. */
function wert(el: HTMLElement, eig: 'fontFamily' | 'fontStyle' | 'color' | 'backgroundColor'): string {
  let n: HTMLElement | null = el;
  while (n && (!n.style[eig] || n.style[eig] === 'inherit')) n = n.parentElement;
  if (!n) return '';
  const ab = n;
  let w = n.style[eig];
  for (let i = 0; i < 12 && w.includes('var('); i++) {
    w = w.replace(/var\(\s*(--[\w-]+)\s*(?:,([^()]*))?\)/, (_, name: string, sonst?: string) => {
      for (let e: HTMLElement | null = ab; e; e = e.parentElement) {
        const v = e.style.getPropertyValue(name).trim();
        if (v) return v;
      }
      return (sonst ?? '').trim();
    });
  }
  return w;
}
/** Elemente mit eigenem Text auf der Karte. */
const textTraeger = () => qa('*', karte()).filter((e) => !e.closest('svg') && [...e.childNodes].some((n) => n.nodeType === 3 && norm(n.textContent) !== ''));
const name = () => q('[data-karte-name]', karte())!;

describe('REQ-195 Einstellung', () => {
  it('[REQ-195/AK-1] Zeile „Charakterkarten“ mit „Reisetagebuch ›“ direkt unter „Regalbretter“ und über „Buchschatten“', async () => {
    await profil();
    expect(norm(q('[data-zeile-bezeichnung]', zeile())?.textContent)).toBe('Charakterkarten');
    expect(worte(zeile())).toBe('Charakterkarten Reisetagebuch ›');
    expect(zeile().previousElementSibling).toBe(q('[data-profil-zeile="regalbretter"]'));
    expect(zeile().nextElementSibling).toBe(q('[data-profil-zeile="buchschatten"]'));
  });

  it('[REQ-195/AK-1] unbekannter gespeicherter Wert gilt als „Reisetagebuch“', async () => {
    await stelleEin({ kartenstil: 'gibt-es-nicht' });
    await profil();
    expect(worte(zeile())).toBe('Charakterkarten Reisetagebuch ›');
  });

  it('[REQ-195/AK-2] Fenster: drei gezeichnete Vorschauen in dieser Reihenfolge, „Reisetagebuch“ gekennzeichnet', async () => {
    await profil();
    await oeffneFenster();
    const f = fenster()!;
    expect(q('[data-ziehgriff]', f)).not.toBeNull();
    expect(within(f).getByRole('button', { name: 'Schließen' })).toBeInTheDocument();
    const v = qa('[data-kartenstil]', f);
    expect(v.map((e) => [e.getAttribute('data-kartenstil'), norm(e.textContent).endsWith(STILE.find(([id]) => id === e.getAttribute('data-kartenstil'))![1])])).toEqual(STILE.map(([id]) => [id, true]));
    expect(v.map((e) => e.getAttribute('aria-pressed'))).toEqual(['true', 'false', 'false']);
    for (const e of v) {
      expect(q('svg', e), 'gezeichnet').not.toBeNull();
      expect(bilder(e).filter((s) => !s.startsWith('data:image/svg'))).toEqual([]);
      expect(qa('img', e).filter((i) => !/svg/.test(i.getAttribute('src') ?? ''))).toHaveLength(0);
    }
    expect(worte(f)).toContain('Gilt für alle Figuren und Orte.');
    expect(within(f).queryByRole('button', { name: 'Sichern' })).toBeNull();
  });

  it('[REQ-195/AK-3] „Filmplakat“ antippen: sofort in der Zeile, auf allen Karten, auch nach Neustart', async () => {
    const b = await vollerBestand();
    await profil();
    await oeffneFenster();
    await tippe(q('[data-kartenstil="filmplakat"]'));
    expect(qa('[data-kartenstil]').map((e) => e.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false']);
    await tippe(within(fenster()!).getByRole('button', { name: 'Schließen' }));
    await vi.waitFor(() => expect(fenster()).toBeNull(), W);
    expect(worte(zeile())).toBe('Charakterkarten Filmplakat ›');
    await alleKarten(b, () => void expect(karte()).toHaveAttribute('data-stil', 'filmplakat'));
    await profil();
    expect(worte(zeile())).toBe('Charakterkarten Filmplakat ›');
  });
});

describe('REQ-195 Stile', () => {
  it('[REQ-195/AK-4] Figur, Ort und Szene enthalten in jedem Stil dieselben Angaben, kein Umdrehen', async () => {
    const b = await vollerBestand();
    const inhalt: Record<string, string[]> = {};
    for (const [stil] of STILE) {
      await stelleEin({ kartenstil: stil });
      await alleKarten(b, async (a) => {
        expect(karte()).toHaveAttribute('data-stil', stil);
        expect(within(karte().closest<HTMLElement>('[role="dialog"]') ?? karte()).queryByRole('button', { name: /umdrehen|wenden|rückseite/i })).toBeNull();
        expect([karte(), ...qa('*', karte())].concat(karte().parentElement!).some((e) => /auto|scroll/.test(e.style.overflowY || e.style.overflow)), 'scrollt').toBe(true);
        // Wörter ohne Reihenfolge und Großschreibung; Zeichen dazwischen sind Sache der Gestaltung.
        inhalt[a] = [...(inhalt[a] ?? []), [...new Set(kartenText().toLowerCase().match(/[\p{L}\p{N}]+/gu))].sort().join(' ')];
      });
    }
    for (const a of ['figur', 'ort', 'szene']) {
      expect(inhalt[a], a).toHaveLength(3);
      expect(new Set(inhalt[a]).size, `${a} in allen Stilen gleich`).toBe(1);
    }
    for (const w of ['21', 'kapitänin', 'bogen', 'verschollen', 'loyal', 'feinde', 'sturm', 'rabenturm', 'wieder', 'schauspielerin']) expect(inhalt.figur[0].split(' ')).toContain(w);
  });

  it('[REQ-195/AK-5] mit „Work Sans“ als App-Schrift: Reisetagebuch fest, Filmplakat und Sammelkarte mit Titel in Fraunces, Text in Work Sans', async () => {
    const b = await vollerBestand({ schriftUeberschrift: 'worksans', schriftText: 'worksans' });
    for (const [stil] of STILE) {
      await stelleEin({ kartenstil: stil });
      await zeigeInApp(b);
      await oeffne('mira');
      const schriften = textTraeger().map((e) => wert(e, 'fontFamily'));
      if (stil === 'reisetagebuch') {
        expect(wert(name(), 'fontFamily')).toMatch(/^['"]?Great Vibes/);
        const fraunces = textTraeger().filter((e) => /^['"]?Fraunces/.test(wert(e, 'fontFamily')));
        expect(fraunces.length).toBeGreaterThan(0);
        for (const e of fraunces) expect(wert(e, 'fontStyle'), norm(e.textContent).slice(0, 30)).toBe('italic');
      } else {
        expect(wert(name(), 'fontFamily')).toMatch(/^['"]?Fraunces/);
        expect(schriften.some((s) => /Great Vibes/.test(s))).toBe(false);
        const text = textTraeger().find((e) => norm(e.textContent).includes('Anfang Rabenwindsturm'))!;
        expect(wert(text, 'fontFamily') || wert(document.querySelector<HTMLElement>('[data-app-wurzel]')!, 'fontFamily')).toMatch(/^['"]?Work Sans/);
      }
    }
  });

  const kanal = (w: number) => (w / 255 <= 0.03928 ? w / 255 / 12.92 : ((w / 255 + 0.055) / 1.055) ** 2.4);
  const rgb = (farbe: string): number[] => {
    const h = /^#([0-9a-f]{6})$/i.exec(farbe.trim());
    if (h) return [0, 2, 4].map((i) => parseInt(h[1].slice(i, i + 2), 16));
    const m = /^rgb\((\d+)[, ]+(\d+)[, ]+(\d+)\)$/.exec(farbe.trim());
    expect(m, `deckende Farbe: „${farbe}“`).not.toBeNull();
    return m!.slice(1).map(Number);
  };
  const helligkeit = (f: string) => {
    const [r, g, b] = rgb(f).map(kanal);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const kontrast = (a: string, b: string) => {
    const [x, y] = [helligkeit(a), helligkeit(b)].sort((m, n) => n - m);
    return (x + 0.05) / (y + 0.05);
  };

  it.each(Object.keys(farbdesigns) as FarbdesignId[])('[REQ-195/AK-6] „%s“: Akzenttext mit mindestens 4,5 : 1 in jedem Stil; Reisetagebuch auf hellem Papier', async (design) => {
    const b = await vollerBestand({ farbdesign: design });
    for (const [stil] of STILE) {
      await stelleEin({ kartenstil: stil });
      await zeigeInApp(b);
      await oeffne('mira');
      const akzente = qa('[data-karte-akzent]', karte());
      expect(akzente.length, `${stil}: Text in Primär bzw. Ersatzfarbe`).toBeGreaterThan(0);
      for (const e of akzente) {
        const grund = e.closest<HTMLElement>('[data-karte-grund]')!;
        expect(grund, 'Grund des Akzenttextes').not.toBeNull();
        expect(kontrast(wert(e, 'color'), wert(grund, 'backgroundColor')), `${stil}: ${norm(e.textContent).slice(0, 20)}`).toBeGreaterThanOrEqual(4.5);
      }
      // Kein Text in Primär ohne Kennzeichnung, sonst bliebe er ungeprüft.
      const primaer = rgb(farbdesigns[design].werte.primaer).join();
      for (const e of textTraeger()) {
        const f = wert(e, 'color');
        if (/^(#[0-9a-f]{6}|rgb\()/i.test(f) && rgb(f).join() === primaer) expect(e.closest('[data-karte-akzent]'), norm(e.textContent).slice(0, 20)).not.toBeNull();
      }
      if (stil === 'reisetagebuch') for (const g of qa('[data-karte-grund]', karte().parentElement!)) expect(helligkeit(wert(g, 'backgroundColor')), 'helles Papier').toBeGreaterThan(0.7);
    }
  }, 30_000);

  it('[REQ-195/AK-7] 60 Zeichen Name und 2000 Zeichen Text: vollständig, ohne Kürzung, bricht um', async () => {
    expect(LANGER_NAME).toHaveLength(60);
    expect(LANGER_TEXT.length).toBeGreaterThanOrEqual(1980);
    vi.stubGlobal('innerWidth', 320);
    const b = await vollerBestand();
    for (const [stil] of STILE) {
      await stelleEin({ kartenstil: stil });
      await zeigeInApp(b);
      const pruefe = (text: string) => {
        const e = textTraeger().filter((x) => norm(x.textContent).includes(norm(text)));
        expect(e.length, text.slice(0, 20)).toBeGreaterThan(0);
        let umbruch = false;
        for (let n: HTMLElement | null = e[0]; n && n !== karte().parentElement; n = n.parentElement) {
          expect(n.style.textOverflow).not.toBe('ellipsis');
          expect(n.style.whiteSpace).not.toBe('nowrap');
          expect(n.style.webkitLineClamp || '').toBe('');
          umbruch ||= /anywhere|break-word/.test(n.style.overflowWrap);
        }
        expect(umbruch, `${stil}: lange Wörter brechen um`).toBe(true);
      };
      await oeffne('mira');
      pruefe(LANGER_NAME);
      pruefe(LANGER_TEXT);
      await schliesse();
      await oeffne('rabenturm', 'ort');
      pruefe(LANGER_TEXT);
    }
  });

  it('[REQ-195/AK-8] ohne Bilder: alle Angaben, kein leerer Bildrahmen, kein Fehlerbild', async () => {
    const b = await vollerBestand({}, false);
    for (const [stil] of STILE) {
      await stelleEin({ kartenstil: stil });
      await alleKarten(b, (a) => {
        expect(qa('[data-karte-bild], [data-karte-bildrahmen]', karte()), `${stil}: ${a}`).toHaveLength(0);
        expect(qa('img', karte()).filter((i) => !i.getAttribute('src'))).toHaveLength(0);
        expect(kartenText()).toContain({ figur: LANGER_NAME, ort: 'Rabenturm', szene: 'Sturm' }[a]);
      });
    }
  });
});
