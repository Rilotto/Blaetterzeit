/**
 * Akzeptanztests REQ-196 – Goldschimmer am Rand von Lieblingsfiguren.
 * Abgeleitet aus dem REQ-Text; Kennungen laut sprints/sprint-18/plan-0.18.8.md. Weichheit und Anmutung prüft der CEO.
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

// ------------------------------------------------------------------ Blätter
// ============================================================ Ende Kopf

const STILE = ['reisetagebuch', 'filmplakat', 'sammelkarte'] as const;
const ORT_IM_STIL = { reisetagebuch: 'polaroid', filmplakat: 'blatt', sammelkarte: 'rahmen' } as const;
const schimmer = (r: ParentNode) => qa('[data-schimmer]', r).concat(r instanceof HTMLElement && r.matches('[data-schimmer]') ? [r] : []);
/** Schimmer der offenen Karte; am Blattrand kann er auch um die Karte liegen. */
const kartenSchimmer = () => schimmer(karte().closest('[role="dialog"]') ?? karte());
const laeuft = (e: Element) => e.getAttribute('data-laeuft') === 'true';

/** Sichtbarkeit im Bildschirm, vom Test gesteuert. */
let beobachter: { el: Element; melde: (sichtbar: boolean) => void }[] = [];
beforeEach(() => {
  reduziert = false;
  beobachter = [];
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      private readonly rueckruf: IntersectionObserverCallback;
      constructor(rueckruf: IntersectionObserverCallback) {
        this.rueckruf = rueckruf;
      }
      observe(el: Element) {
        const melde = (isIntersecting: boolean) =>
          this.rueckruf([{ target: el, isIntersecting, intersectionRatio: isIntersecting ? 1 : 0 } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
        beobachter.push({ el, melde });
        setTimeout(() => beobachter.some((b) => b.el === el) && void act(async () => melde(true)), 0);
      }
      unobserve(el: Element) {
        beobachter = beobachter.filter((b) => b.el !== el);
      }
      disconnect() {}
      takeRecords() {
        return [];
      }
    },
  );
});

async function welt(einstellungen: Bestand['einstellungen'] = {}, mitBild = true) {
  const b = buch('Rabenruf');
  const bild = async (n: string) => (mitBild ? [await kartenBild(n)] : []);
  await lege({
    buecher: [b],
    karten: [
      figur('Mira', b, { liebling: true, bilder: await bild('Mira') }),
      figur('Otmar', b, { bilder: await bild('Otmar') }),
      ort('Rabenturm', b, { bilder: await bild('Turm'), szenen: [szene('Sturm', b, { bilder: await bild('Sturm') })] }),
    ],
    einstellungen,
  });
  return b;
}

describe('REQ-196 Goldschimmer', () => {
  it('[REQ-196/AK-1] Übersicht: nur „Mira“ hat den Schimmer, am Bild', async () => {
    await zeige(await welt());
    expect(schimmer(q('[data-reiter-bereich="figuren"]')!)).toHaveLength(1);
    expect(schimmer(inUebersicht('mira')!)).toHaveLength(1);
    expect(norm(schimmer(inUebersicht('mira')!)[0].textContent), 'um das Bild, nicht um den Namen').not.toContain('Mira');
  });

  it.each(STILE)('[REQ-196/AK-2] Karte im Stil %s: Schimmer an der vorgesehenen Stelle', async (kartenstil) => {
    await zeigeInApp(await welt({ kartenstil }));
    await oeffne('mira');
    expect(karte()).toHaveAttribute('data-stil', kartenstil);
    expect(kartenSchimmer().map((s) => s.getAttribute('data-schimmer'))).toEqual([ORT_IM_STIL[kartenstil]]);
  });

  it.each(STILE)('[REQ-196/AK-3] %s: „Otmar“, Ort und Szene ohne Schimmer; Sammelkarte mit ruhigem Goldrahmen', async (kartenstil) => {
    const b = await welt({ kartenstil });
    await zeigeInApp(b);
    const pruefe = () => {
      expect(kartenSchimmer()).toHaveLength(0);
      const rahmen = q('[data-goldrahmen]', karte().closest('[role="dialog"]') ?? karte());
      expect(rahmen !== null, 'Goldrahmen').toBe(kartenstil === 'sammelkarte');
      if (rahmen) expect([rahmen, ...qa('*', rahmen)].filter((e) => e.style.animation && e.style.animation !== 'none')).toHaveLength(0);
    };
    await oeffne('otmar');
    pruefe();
    await schliesse();
    await oeffne('rabenturm', 'ort');
    pruefe();
    await tippe(q('[data-szene="sturm"]', karte()));
    await offen('szene', 'Sturm');
    pruefe();
  });

  it('[REQ-196/AK-4] Herz antippen: Schimmer erscheint sofort und verschwindet wieder, auf Karte und Übersicht', async () => {
    await zeige(await welt());
    await oeffne('otmar');
    expect(kartenSchimmer()).toHaveLength(0);
    await tippe(q('[data-karte-herz]', karte()));
    expect(kartenSchimmer()).toHaveLength(1);
    expect(schimmer(inUebersicht('otmar')!)).toHaveLength(1);
    await tippe(q('[data-karte-herz]', karte()));
    expect(kartenSchimmer()).toHaveLength(0);
    expect(schimmer(inUebersicht('otmar')!)).toHaveLength(0);
  });

  it('[REQ-196/AK-5] Umlauf 9 s, Schein 4,5 s, endlos; bewegt werden nur transform und opacity', async () => {
    await zeige(await welt());
    const s = schimmer(inUebersicht('mira')!)[0];
    expect(laeuft(s)).toBe(true);
    const animationen = [s, ...qa('*', s)].map((e) => e.style.animation).filter((a) => a && a !== 'none');
    const dauer = (a: string) => {
      const m = /(\d*\.?\d+)(ms|s)\b/.exec(a)!;
      return m[2] === 'ms' ? Number(m[1]) / 1000 : Number(m[1]);
    };
    expect(animationen.map(dauer).sort()).toEqual([4.5, 9]);
    for (const a of animationen) expect(a).toMatch(/infinite/);
    // Keyframes aus dem eingebundenen <style> bzw. src/index.css
    const proc = (globalThis as unknown as { process: { getBuiltinModule(n: string): { readFileSync(p: string, e: 'utf8'): string }; cwd(): string } }).process;
    const css = qa('style').map((e) => e.textContent).join('\n') + proc.getBuiltinModule('node:fs').readFileSync(`${proc.cwd()}/src/index.css`, 'utf8');
    for (const a of animationen) {
      const n = a.split(/[\s,]+/).find((w) => css.includes(`@keyframes ${w}`));
      expect(n, `Keyframes zu „${a}“`).toBeDefined();
      const ab = css.indexOf('{', css.indexOf(`@keyframes ${n}`));
      let [ende, tiefe] = [ab + 1, 1];
      while (tiefe > 0) tiefe += { '{': 1, '}': -1 }[css[ende++]] ?? 0;
      const eigenschaften = [...css.slice(ab + 1, ende - 1).matchAll(/([\w-]+)\s*:/g)].map((m) => m[1]);
      expect(eigenschaften.length).toBeGreaterThan(0);
      for (const e of eigenschaften) expect(['transform', 'opacity']).toContain(e);
    }
  });

  it('[REQ-196/AK-6] „Bewegungen reduzieren“: Rand sichtbar, steht still', async () => {
    const b = await welt();
    reduziert = true;
    await zeige(b);
    const pruefe = (s: HTMLElement[]) => {
      expect(s).toHaveLength(1);
      expect(laeuft(s[0])).toBe(false);
      expect([s[0], ...qa('*', s[0])].filter((e) => e.style.animation && e.style.animation !== 'none' && e.style.animationPlayState !== 'paused')).toHaveLength(0);
    };
    pruefe(schimmer(inUebersicht('mira')!));
    await oeffne('mira');
    pruefe(kartenSchimmer());
  });

  it('[REQ-196/AK-7] aus dem sichtbaren Bereich gescrollt ruht die Bewegung, danach läuft sie weiter', async () => {
    await zeige(await welt());
    const s = () => schimmer(inUebersicht('mira')!)[0];
    const melde = (sichtbar: boolean) =>
      act(async () => {
        const treffer = beobachter.filter((b) => b.el.isConnected && (b.el.contains(s()) || s().contains(b.el)));
        expect(treffer.length, 'Sichtbarkeit wird beobachtet').toBeGreaterThan(0);
        treffer.forEach((b) => b.melde(sichtbar));
      });
    expect(laeuft(s())).toBe(true);
    await melde(false);
    expect(laeuft(s())).toBe(false);
    await melde(true);
    expect(laeuft(s())).toBe(true);
  });

  it('[REQ-196/AK-8] ohne Bild: Schimmer um die Fläche mit „M“ bzw. im Reisetagebuch um das Blatt', async () => {
    await zeige(await welt({}, false));
    const s = schimmer(inUebersicht('mira')!);
    expect(s).toHaveLength(1);
    const flaeche = textEls('M', inUebersicht('mira')!)[0];
    expect(s[0].contains(flaeche) || !!s[0].parentElement?.contains(flaeche)).toBe(true);
    await oeffne('mira');
    expect(kartenSchimmer().map((e) => e.getAttribute('data-schimmer'))).toEqual(['blatt']);
  });
});
