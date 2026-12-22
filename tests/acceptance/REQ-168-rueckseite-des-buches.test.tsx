/**
 * Akzeptanztests REQ-168 – Buchdetails: Rückseite des Buches mit Foto, Wischen und Seitenanzeige.
 * Abgeleitet aus dem REQ-Text. Schnittstellen laut Absprache (sprints/sprint-18/plan-0.18.2.md):
 *  - Mitte = [data-bereich="cover"] bzw. nach dem Wenden [data-bereich="rueckseite"], Wischfläche [data-wendeflaeche]
 *    (Pointer-Ereignisse, Schwelle 40 px, waagerecht > senkrecht, touch-action: pan-y)
 *  - [data-seitenanzeige] mit Schaltflächen [data-seite="cover"|"rueckseite"], aktive mit aria-current="true"
 *  - 3D: [data-flaeche="hinten"][data-inhalt="bild"|"primaer"] wie in REQ-076
 * Canvas fehlt in jsdom: `zuschneiden` wird ersetzt und markiert das Bild mit „|z<verhältnis>“ (wie REQ-115).
 * „Neustart“: neue Ansicht auf denselben Speichern bzw. neue Speicherinstanz auf derselben IndexedDB.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Bildquelle } from '@/bild/bildquelle';
import { DOPPELTIPP_MS } from '@/buchdetails/doppeltipp';
import type { Buch } from '@/domain/buch';
import { createImageStore, InMemoryListenRepository, InMemoryZitatRepository, type Bildbereich, type ImageStore } from '@/storage';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import { InMemoryImageStore } from '@/storage/InMemoryImageStore';
import { farbdesigns, type FarbrubrikId } from '@/theme';
import BuchDetails from '@/views/BuchDetails';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));
vi.mock('@/bild/bildverarbeitung', async (o) => ({
  ...(await o<typeof import('@/bild/bildverarbeitung')>()),
  zuschneiden: async (bild: string, _ecken: unknown, v: number) => `${bild}|z${v.toFixed(6)}`,
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const W = { timeout: 4000 };
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC';
const FOTO: Record<Bildbereich, string> = { cover: `${PNG}#cover`, ruecken: `${PNG}#ruecken`, schnitt: `${PNG}#schnitt`, rueckseite: `${PNG}#rueckseite` };
const NEU = `${PNG}#neu`;
const HINWEIS = 'Diese Funktion ist noch nicht umgesetzt';
type Seite = 'cover' | 'rueckseite';

const norm = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim();
const q = (s: string, r: ParentNode = document) => r.querySelector<HTMLElement>(s);
const bereich = (b: Bildbereich) => {
  const e = q(`[data-bereich="${b}"]`);
  expect(e, `Bereich ${b}`).not.toBeNull();
  return e!;
};
const bildIn = (b: Bildbereich) => bereich(b).querySelector('img[data-bereich-bild]')?.getAttribute('src') ?? null;
const markierung = (s: Seite) => q(`[data-seitenanzeige] [data-seite="${s}"]`)!;
const menue = () => screen.queryByRole('menu', { name: 'Bild hinzufügen' });
const ansicht3d = () => screen.queryByRole('dialog', { name: '3D-Ansicht' });

async function warte(ms = 30) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}
async function tippe(el: Element | null) {
  expect(el).not.toBeNull();
  await act(async () => {
    fireEvent.click(el!);
    await new Promise((r) => setTimeout(r, 20));
  });
}
async function doppeltipp(el: HTMLElement) {
  await act(async () => {
    fireEvent.click(el);
    fireEvent.click(el);
  });
}

interface Welt {
  buch: Buch;
  repo: InMemoryBookRepository;
  bilder: ImageStore;
  listen: InMemoryListenRepository;
  zitate: InMemoryZitatRepository;
}
async function welt(fotos: Bildbereich[] = [], f: Partial<Buch> = {}, bilder: ImageStore = new InMemoryImageStore()): Promise<Welt> {
  const buch: Buch = { id: crypto.randomUUID(), titel: 'Momo', status: 'ungelesen', format: 'print', unterformat: 'taschenbuch', ...f };
  const w = { buch, repo: new InMemoryBookRepository(), bilder, listen: new InMemoryListenRepository(), zitate: new InMemoryZitatRepository() };
  await w.repo.save(buch);
  for (const b of fotos) await bilder.put(buch.id, b, FOTO[b]);
  return w;
}
/** Öffnet die Buchdetails (auch erneut nach `cleanup()` = Neustart) und wartet auf die geladenen Bilder. */
async function oeffne(w: Welt, quelle: Bildquelle = { scannen: async () => NEU, galerie: async () => NEU }) {
  const onZurueck = vi.fn();
  render(
    <BuchDetails
      buchId={w.buch.id}
      repository={w.repo}
      bildspeicher={w.bilder}
      listenRepository={w.listen}
      zitatRepository={w.zitate}
      bildquelle={quelle}
      externerBrowser={async () => undefined}
      onZurueck={onZurueck}
    />,
  );
  await screen.findByRole('region', { name: 'Buchdetails' }, W);
  await vi.waitFor(() => expect(q('[data-reiterleiste]')).not.toBeNull(), W);
  await warte(40);
  return { onZurueck };
}
/** Genau eine Seite ist gezeigt und bedienbar, und die Seitenanzeige passt dazu. */
async function zeigtSeite(s: Seite) {
  const andere: Seite = s === 'cover' ? 'rueckseite' : 'cover';
  await vi.waitFor(() => {
    expect(q(`[data-bereich="${s}"]`), `${s} sichtbar`).not.toBeNull();
    expect(q(`[data-bereich="${andere}"]`), `${andere} nicht sichtbar`).toBeNull();
    expect(markierung(s)).toHaveAttribute('aria-current', 'true');
    expect(markierung(andere).getAttribute('aria-current')).not.toBe('true');
  }, W);
}
async function zurRueckseite() {
  await tippe(markierung('rueckseite'));
  await zeigtSeite('rueckseite');
  // Umdrehen vollständig abwarten
  await warte(700);
}

/** Fingerbewegung auf dem Buch; `klick` = der Browser meldet danach noch einen Klick (Maus, manche Geräte). */
async function wische(start: HTMLElement, dx: number, dy = 0, { klick = false, abbruch = false } = {}) {
  const o = { pointerId: 1, isPrimary: true, pointerType: 'touch', button: 0, buttons: 1 };
  const ziel = () => (start.isConnected ? start : q('[data-wendeflaeche]')!);
  const bei = (t: number) => ({ ...o, clientX: 200 + dx * t, clientY: 300 + dy * t });
  await act(async () => {
    fireEvent.pointerDown(start, bei(0));
  });
  for (const t of [0.25, 0.5, 0.75, 1])
    await act(async () => {
      fireEvent.pointerMove(ziel(), bei(t));
    });
  await act(async () => {
    if (abbruch) fireEvent.pointerCancel(ziel(), { ...bei(1), buttons: 0 });
    else fireEvent.pointerUp(ziel(), { ...bei(1), buttons: 0 });
    if (klick) fireEvent.click(ziel(), { clientX: 200 + dx, clientY: 300 + dy });
  });
  await warte(20);
}
/** Vollständiger Fingertipp (mit Pointer-Ereignissen, wie am Gerät). */
async function fingertipp(el: HTMLElement) {
  const o = { pointerId: 2, isPrimary: true, pointerType: 'touch', button: 0, clientX: 200, clientY: 300 };
  await act(async () => {
    fireEvent.pointerDown(el, { ...o, buttons: 1 });
    fireEvent.pointerUp(el, { ...o, buttons: 0 });
    fireEvent.click(el, { clientX: 200, clientY: 300 });
  });
}
async function menueOeffnen(b: Bildbereich) {
  await tippe(bereich(b));
  return screen.findByRole('menu', { name: 'Bild hinzufügen' }, W);
}
const eintraege = () => within(menue()!).getAllByRole('menuitem').map((e) => norm(e.textContent));
const zuschnitt = () => screen.findByRole('region', { name: 'Zuschnitt' }, W);
/** Breite : Höhe des Startrahmens; ohne bekannte Bildgröße (jsdom) bezogen auf ein quadratisches Bild. */
function rahmenVerhaeltnis(z: HTMLElement) {
  const p = [...z.querySelectorAll<HTMLElement>('[data-eckpunkt]')].map((e) => ({ x: parseFloat(e.style.left), y: parseFloat(e.style.top) }));
  expect(p).toHaveLength(4);
  const spanne = (w: number[]) => Math.max(...w) - Math.min(...w);
  return spanne(p.map((e) => e.x)) / spanne(p.map((e) => e.y));
}

// ============================================================================= AK-1
describe('REQ-168 Seitenanzeige und Wechsel', () => {
  describe('AK-1 Seitenanzeige und Start mit dem Cover', () => {
    /** Sichtbare Form der Markierung: innerstes Element mit fester Breite und Höhe (die Tippfläche darf größer sein). */
    function form(s: Seite) {
      const m = markierung(s);
      const e = [m, ...m.querySelectorAll<HTMLElement>('*')].filter((x) => parseFloat(x.style.width) > 0 && parseFloat(x.style.height) > 0).at(-1);
      expect(e, `Form der Markierung ${s}`).toBeDefined();
      return { b: parseFloat(e!.style.width), h: parseFloat(e!.style.height), rund: parseFloat(e!.style.borderRadius) };
    }

    it('[REQ-168/AK-1] zuletzt mit der Rückseite verlassen, erneut geöffnet: Cover zu sehen, linke Markierung Pille, rechte kleiner Punkt', async () => {
      const w = await welt(['cover', 'rueckseite']);
      await oeffne(w);
      await zurRueckseite();
      await tippe(screen.getByRole('button', { name: 'Zurück' }));
      cleanup();
      await oeffne(w);
      await zeigtSeite('cover');
      expect(bildIn('cover')).toBe(FOTO.cover);
      const [links, rechts] = [form('cover'), form('rueckseite')];
      expect(links.b).toBeGreaterThan(links.h);
      expect(rechts.b).toBeCloseTo(rechts.h, 1);
      expect(rechts.b).toBeLessThan(links.b);
      for (const f of [links, rechts]) expect(f.rund).toBeGreaterThanOrEqual(f.h / 2);
    });

    it('[REQ-168/AK-1] Punkt in jedem hellen Farbdesign mindestens 3 : 1 zum Hintergrund', async () => {
      await oeffne(await welt());
      const farbe = q('[data-markierung="punkt"]')!.style.backgroundColor;
      const m = /var\(--bz-farbe-(\w+)\) (\d+)%, transparent/.exec(farbe)!;
      expect(m, farbe).not.toBeNull();
      const rgb = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255);
      const hell = (c: number[]) => c.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
      for (const { name, werte } of Object.values(farbdesigns).filter((x) => !x.dunkel)) {
        const grund = rgb(werte.hintergrund);
        const anteil = Number(m[2]) / 100;
        const punkt = rgb(werte[m[1] as FarbrubrikId]).map((v, i) => v * anteil + grund[i] * (1 - anteil));
        expect((hell(grund) + 0.05) / (hell(punkt) + 0.05), name).toBeGreaterThanOrEqual(3);
      }
    });

    it('[REQ-168/AK-1] nach dem Wechsel sind Pille und Punkt vertauscht', async () => {
      await oeffne(await welt());
      await zurRueckseite();
      expect(form('rueckseite').b).toBeGreaterThan(form('rueckseite').h);
      expect(form('cover').b).toBeCloseTo(form('cover').h, 1);
    });

    it('[REQ-168/AK-1] genau zwei benannte Markierungen, links Cover, rechts Rückseite, mittig zwischen Buch und Titel', async () => {
      await oeffne(await welt());
      const anzeige = q('[data-seitenanzeige]')!;
      const m = [...anzeige.querySelectorAll<HTMLElement>('[data-seite]')];
      expect(m.map((e) => e.dataset.seite)).toEqual(['cover', 'rueckseite']);
      expect(m[0]).toHaveAccessibleName('Cover zeigen');
      expect(m[1]).toHaveAccessibleName('Rückseite zeigen');
      expect(m.every((e) => e.tagName === 'BUTTON')).toBe(true);
      expect(getComputedStyle(anzeige).justifyContent).toBe('center');
      for (const b of ['ruecken', 'cover', 'schnitt'] as const) {
        expect(bereich(b).contains(anzeige)).toBe(false);
        expect(bereich(b).compareDocumentPosition(anzeige) & Node.DOCUMENT_POSITION_FOLLOWING, `unter ${b}`).toBeTruthy();
      }
      expect(anzeige.compareDocumentPosition(q('[data-buchdetails-titel]')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });
  });

  // =========================================================================== AK-2
  describe('AK-2 Wechsel durch Wischen oder Antippen der Markierung', () => {
    it.each<[string, () => Promise<void>, () => Promise<void>]>([
      ['Wischen', () => wische(bereich('cover'), -120), () => wische(bereich('rueckseite'), 120)],
      ['Markierung antippen', () => tippe(markierung('rueckseite')), () => tippe(markierung('cover'))],
    ])('[REQ-168/AK-2] %s: Rückseite statt Cover und wieder zurück, Buchrücken und Schnitt unverändert', async (_n, hin, zurueck) => {
      await oeffne(await welt(['ruecken', 'cover', 'schnitt', 'rueckseite']));
      const rand = () => [bereich('ruecken').outerHTML, bereich('schnitt').outerHTML];
      const vorher = rand();
      await zeigtSeite('cover');
      await hin();
      await zeigtSeite('rueckseite');
      expect(bildIn('rueckseite')).toBe(FOTO.rueckseite);
      expect(rand()).toEqual(vorher);
      // Reihenfolge bleibt Buchrücken, Mitte, Schnitt
      expect([...document.querySelectorAll('[data-bereich]')].map((e) => e.getAttribute('data-bereich'))).toEqual(['ruecken', 'rueckseite', 'schnitt']);
      await warte(700);
      await zurueck();
      await zeigtSeite('cover');
      expect(bildIn('cover')).toBe(FOTO.cover);
      expect(rand()).toEqual(vorher);
    });

    it.each([
      ['knapp unter 40 px', -38, 0, 'cover'],
      ['knapp über 40 px', -42, 0, 'rueckseite'],
      ['überwiegend waagerecht', -60, 45, 'rueckseite'],
      ['überwiegend senkrecht', -60, 80, 'cover'],
      ['nach rechts auf dem Cover', 120, 0, 'cover'],
    ] as [string, number, number, Seite][])('[REQ-168/AK-2] Grenzfall %s (%i, %i) → %s', async (_n, dx, dy, soll) => {
      await oeffne(await welt());
      await wische(bereich('cover'), dx, dy);
      await warte(700);
      await zeigtSeite(soll);
    });

    it.each([
      [38, 'rueckseite'],
      [42, 'cover'],
      [-120, 'rueckseite'],
    ] as [number, Seite][])('[REQ-168/AK-2] Grenzfall auf der Rückseite: %i px waagerecht → %s', async (dx, soll) => {
      await oeffne(await welt());
      await zurRueckseite();
      await wische(bereich('rueckseite'), dx);
      await warte(700);
      await zeigtSeite(soll);
    });
  });

  // =========================================================================== AK-3
  describe('AK-3 Wischen und Scrollen lösen nichts anderes aus', () => {
    it.each<[Seite, number, Seite]>([
      ['cover', -120, 'rueckseite'],
      ['rueckseite', 120, 'cover'],
    ])('[REQ-168/AK-3] Wischen auf %s: weder Auswahlmenü noch 3D-Ansicht, auch nach der Doppeltipp-Wartezeit und mit nachfolgendem Klick', async (von, dx, nach) => {
      await oeffne(await welt());
      if (von === 'rueckseite') await zurRueckseite();
      await wische(bereich(von), dx, 0, { klick: true });
      await warte(DOPPELTIPP_MS + 150);
      expect(menue()).toBeNull();
      expect(ansicht3d()).toBeNull();
      await zeigtSeite(nach);
    });

    it('[REQ-168/AK-3] schnell hin und her gewischt (zwei Klicks in der Wartezeit): keine 3D-Ansicht, kein Menü', async () => {
      await oeffne(await welt());
      await wische(bereich('cover'), -120, 0, { klick: true });
      await wische(q('[data-bereich="rueckseite"]') ?? q('[data-wendeflaeche]')!, 120, 0, { klick: true });
      await warte(DOPPELTIPP_MS + 150);
      expect(menue()).toBeNull();
      expect(ansicht3d()).toBeNull();
    });

    it('[REQ-168/AK-3] ein Tipp nach dem Wischen wirkt normal (wird nicht verschluckt und zählt nicht als Doppeltipp)', async () => {
      await oeffne(await welt());
      await wische(bereich('cover'), -120);
      await zeigtSeite('rueckseite');
      await warte(700);
      await fingertipp(bereich('rueckseite'));
      await screen.findByRole('menu', { name: 'Bild hinzufügen' }, W);
      expect(ansicht3d()).toBeNull();
    });

    it.each<[Seite]>([['cover'], ['rueckseite']])('[REQ-168/AK-3] senkrechte Bewegung auf %s: Seite bleibt, nichts öffnet sich, Scrollen bleibt dem Browser überlassen', async (s) => {
      await oeffne(await welt());
      if (s === 'rueckseite') await zurRueckseite();
      for (const dy of [150, -150]) {
        // Der Browser übernimmt das Scrollen und bricht die Zeigerfolge ab.
        await wische(bereich(s), 5, dy, { abbruch: true });
        await wische(bereich(s), -5, dy);
      }
      await warte(DOPPELTIPP_MS + 150);
      await zeigtSeite(s);
      expect(menue()).toBeNull();
      expect(ansicht3d()).toBeNull();
      const flaeche = q('[data-wendeflaeche]')!;
      expect(flaeche.contains(bereich(s))).toBe(true);
      expect(flaeche.style.touchAction).toBe('pan-y');
      // Die wirksame Einstellung ist die Schnittmenge aller Ebenen: keine darf senkrechtes Scrollen verbieten.
      for (let e: HTMLElement | null = bereich(s); e && e !== document.body; e = e.parentElement)
        expect(['', 'auto', 'manipulation', 'pan-y'], e.outerHTML.slice(0, 80)).toContain(e.style.touchAction);
    });

    it('[REQ-168/AK-3] Bewegung mit preventDefault würde das Scrollen sperren: senkrecht nie', async () => {
      await oeffne(await welt());
      const c = bereich('cover');
      const o = { pointerId: 1, isPrimary: true, pointerType: 'touch', clientX: 200, buttons: 1 };
      // fireEvent liefert false, wenn das Ereignis abgebrochen wurde
      expect(fireEvent.pointerDown(c, { ...o, clientY: 300 })).toBe(true);
      expect(fireEvent.pointerMove(c, { ...o, clientY: 380 })).toBe(true);
      expect(fireEvent.touchMove(c)).toBe(true);
      fireEvent.pointerUp(c, { ...o, clientY: 380 });
    });
  });

  // =========================================================================== AK-4
  describe('AK-4 Umdrehen und reduzierte Bewegung', () => {
    const NODE_FS = 'node:fs';
    /** Regeln aus src/index.css als [Media-Bedingungen, Selektor, Deklarationen]. */
    async function cssRegeln(): Promise<[string, string, string][]> {
      const fs = (await import(/* @vite-ignore */ NODE_FS)) as { readFileSync(p: string, e: 'utf8'): string };
      const css = fs.readFileSync('src/index.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      const regeln: [string, string, string][] = [];
      const stapel: string[] = [];
      for (const m of css.matchAll(/([^{};]*)\{|([^{}]*)\}/g)) {
        if (m[1] !== undefined) stapel.push(m[1].trim());
        else {
          const sel = stapel.pop() ?? '';
          if (sel && !sel.startsWith('@') && !stapel.some((s) => s.startsWith('@keyframes'))) regeln.push([stapel.join(' '), sel, m[2]]);
        }
      }
      return regeln;
    }
    const passt = (e: Element, sel: string) => {
      try {
        return e.matches(sel);
      } catch {
        return false;
      }
    };
    const bewegt = (wert: string) => wert !== '' && !/^none\b/.test(wert) && !/^(all )?0m?s\b/.test(wert);
    /** Läuft an der Wendefläche oder darin gerade eine Animation (inline oder über index.css)? */
    function animiert(regeln: [string, string, string][], reduziert: boolean) {
      const f = q('[data-wendeflaeche]');
      if (!f) return false;
      return [f, ...f.querySelectorAll<HTMLElement>('*')].some((e) => {
        const inline = bewegt(e.style.animation || e.style.animationName) || bewegt(e.style.transition);
        const treffer = regeln.filter(([media, sel]) => {
          if (/no-preference/.test(media) && reduziert) return false;
          if (/motion:\s*reduce/.test(media) && !reduziert) return false;
          return passt(e, sel);
        });
        const dekl = treffer.flatMap(([, , d]) => [...d.matchAll(/(?:^|[;\s])(?:animation|animation-name|transition)\s*:\s*([^;]+)/g)].map((m) => m[1].trim()));
        const aus = dekl.some((d) => /^(none|0m?s)\b.*!important/.test(d));
        return !aus && (inline || (dekl.length > 0 && bewegt(dekl.at(-1)!)));
      });
    }

    it.each([
      ['aus', false],
      ['an', true],
    ] as [string, boolean][])('[REQ-168/AK-4] reduzierte Bewegung %s: Wechsel animiert = nur ohne reduzierte Bewegung', async (_n, reduziert) => {
      vi.stubGlobal('matchMedia', (query: string) => ({
        media: query,
        matches: /motion:\s*reduce/.test(query) ? reduziert : /no-preference/.test(query) ? !reduziert : false,
        addEventListener() {},
        removeEventListener() {},
        addListener() {},
        removeListener() {},
        dispatchEvent: () => false,
      }));
      const perSkript = vi.fn(() => ({ finished: Promise.resolve(), cancel() {}, finish() {}, addEventListener() {}, onfinish: null }));
      Object.defineProperty(Element.prototype, 'animate', { configurable: true, value: perSkript });
      try {
        const regeln = await cssRegeln();
        await oeffne(await welt(['cover', 'rueckseite']));
        for (const nach of ['rueckseite', 'cover'] as Seite[]) {
          perSkript.mockClear();
          let gesehen = false;
          await act(async () => {
            fireEvent.click(markierung(nach));
          });
          if (reduziert) expect(q(`[data-bereich="${nach}"]`), 'sofort gewechselt').not.toBeNull();
          for (let i = 0; i < 40; i++) {
            gesehen ||= animiert(regeln, reduziert);
            await warte(15);
          }
          expect(gesehen || perSkript.mock.calls.length > 0, `Wechsel zu ${nach} animiert`).toBe(!reduziert);
          await zeigtSeite(nach);
        }
      } finally {
        Reflect.deleteProperty(Element.prototype, 'animate');
      }
    });
  });
});

// ============================================================================= AK-5, AK-6
describe('REQ-168 Rückseite ohne Foto und Auswahlmenü', () => {
  it.each([
    ['Standardmaße', {}],
    ['eigene Maße 24 × 17 × 3', { breiteMm: 240, hoeheMm: 170, dickeMm: 30 }],
  ] as [string, Partial<Buch>][])('[REQ-168/AK-5] %s: gestricheltes Feld in Covergröße, waagerecht „Rückseite +“, gestaltet wie „Buchrücken +“', async (_n, f) => {
    await oeffne(await welt(['cover'], f));
    const cover = { b: bereich('cover').style.width, h: bereich('cover').style.height };
    await zurRueckseite();
    const r = bereich('rueckseite');
    const muster = bereich('ruecken');
    expect({ b: r.style.width, h: r.style.height }).toEqual(cover);
    expect(r).toHaveAccessibleName('Rückseite');
    expect(r.querySelector('img')).toBeNull();
    expect(r.style.border).toContain('dashed');
    expect(r.style.border).toBe(muster.style.border);
    expect(r.style.backgroundColor).toBe(muster.style.backgroundColor);
    const [t, m] = [r, muster].map((e) => e.querySelector<HTMLElement>('[data-bereich-beschriftung]')!);
    expect(norm(t.textContent)).toBe('Rückseite +');
    for (const p of ['color', 'fontSize', 'fontWeight', 'fontStyle', 'fontFamily'] as const) expect(t.style[p], p).toBe(m.style[p]);
    // waagerecht: keine Drehung des Textes, keine senkrechte Schreibrichtung
    for (let e: HTMLElement | null = t; e && e !== r; e = e.parentElement) {
      expect(e.style.transform).not.toMatch(/rotate/);
      expect(e.style.writingMode).not.toMatch(/vertical|sideways/);
    }
  });

  it('[REQ-168/AK-5] eine gesetzte Buchfarbe ändert das leere Feld nicht (wie „Buchrücken +“)', async () => {
    await oeffne(await welt([], { buchfarbe: '#1A6B3C' }));
    await zurRueckseite();
    expect(bereich('rueckseite').style.backgroundColor).toBe(bereich('ruecken').style.backgroundColor);
  });

  it.each([
    ['ohne Foto', [], []],
    ['nur Cover mit Foto', ['cover'], []],
    ['mit Foto', ['cover', 'rueckseite'], ['Foto entfernen']],
  ] as [string, Bildbereich[], string[]][])('[REQ-168/AK-6] %s: genau die Einträge der Rückseite in dieser Reihenfolge', async (_n, fotos, zusatz) => {
    await oeffne(await welt(fotos));
    await zurRueckseite();
    await menueOeffnen('rueckseite');
    expect(eintraege()).toEqual(['Scannen', 'Aus Galerie auswählen', 'Bei Thalia ansehen', ...zusatz]);
    expect(ansicht3d()).toBeNull();
  });
});

// ============================================================================= AK-7, AK-8
describe('REQ-168 Foto der Rückseite', () => {
  const MASSE = { breiteMm: 120, hoeheMm: 180, dickeMm: 20 };
  const ERGEBNIS = `${NEU}|z${(120 / 180).toFixed(6)}`;

  it.each(['Aus Galerie auswählen', 'Scannen'])('[REQ-168/AK-7] „%s“: Startrahmen 12 : 18, danach Rückseite mit Foto; nach Neustart erhalten, übrige Bilder unverändert', async (weg) => {
    const w = await welt(['ruecken', 'cover', 'schnitt'], MASSE);
    await oeffne(w);
    await zurRueckseite();
    const m = await menueOeffnen('rueckseite');
    await tippe(within(m).getByRole('menuitem', { name: weg }));
    const z = await zuschnitt();
    expect(rahmenVerhaeltnis(z)).toBeCloseTo(120 / 180, 3);
    await tippe(within(z).getByRole('button', { name: 'Bestätigen' }));
    await zeigtSeite('rueckseite');
    await vi.waitFor(() => expect(bildIn('rueckseite')).toBe(ERGEBNIS), W);
    expect(norm(bereich('rueckseite').textContent)).not.toContain('Rückseite +');
    cleanup();

    await oeffne(w);
    await zeigtSeite('cover');
    for (const b of ['ruecken', 'cover', 'schnitt'] as const) expect(bildIn(b), b).toBe(FOTO[b]);
    await zurRueckseite();
    expect(bildIn('rueckseite')).toBe(ERGEBNIS);
    for (const b of ['ruecken', 'cover', 'schnitt'] as const) expect(await w.bilder.get(w.buch.id, b), b).toBe(FOTO[b]);
  });

  it('[REQ-168/AK-7] dauerhafter Speicher: Rückseitenfoto liest auch eine neue Speicherinstanz, nur für dieses Buch und diesen Bereich', async () => {
    vi.stubGlobal('indexedDB', new IDBFactory());
    vi.stubGlobal('IDBKeyRange', IDBKeyRange);
    const w = await welt(['cover'], MASSE, createImageStore());
    await oeffne(w);
    await zurRueckseite();
    const m = await menueOeffnen('rueckseite');
    await tippe(within(m).getByRole('menuitem', { name: 'Aus Galerie auswählen' }));
    await tippe(within(await zuschnitt()).getByRole('button', { name: 'Bestätigen' }));
    await vi.waitFor(() => expect(bildIn('rueckseite')).toBe(ERGEBNIS), W);
    cleanup();
    const neu = createImageStore();
    expect(await neu.get(w.buch.id, 'rueckseite')).toBe(ERGEBNIS);
    expect(await neu.get(w.buch.id, 'cover')).toBe(FOTO.cover);
    expect(await neu.get(w.buch.id, 'ruecken')).toBeUndefined();
    expect(await neu.get(crypto.randomUUID(), 'rueckseite')).toBeUndefined();
  });

  it('[REQ-168/AK-7] Auswahl abgebrochen: nichts gespeichert, vorhandenes Foto bleibt', async () => {
    const w = await welt(['rueckseite'], MASSE);
    await oeffne(w, { scannen: async () => null, galerie: async () => null });
    await zurRueckseite();
    const m = await menueOeffnen('rueckseite');
    await tippe(within(m).getByRole('menuitem', { name: 'Aus Galerie auswählen' }));
    await warte(50);
    expect(await w.bilder.get(w.buch.id, 'rueckseite')).toBe(FOTO.rueckseite);
  });

  it('[REQ-168/AK-8] „Foto entfernen“: „Rückseite +“, auch nach Neustart; Cover unverändert', async () => {
    const w = await welt(['cover', 'rueckseite']);
    await oeffne(w);
    await zurRueckseite();
    const m = await menueOeffnen('rueckseite');
    await tippe(within(m).getByRole('menuitem', { name: 'Foto entfernen' }));
    await vi.waitFor(() => expect(norm(bereich('rueckseite').textContent)).toBe('Rückseite +'), W);
    expect(await w.bilder.get(w.buch.id, 'rueckseite')).toBeUndefined();
    cleanup();
    await oeffne(w);
    expect(bildIn('cover')).toBe(FOTO.cover);
    await zurRueckseite();
    expect(norm(bereich('rueckseite').textContent)).toBe('Rückseite +');
  });

  it('[REQ-168/AK-8] „Foto entfernen“ am Cover lässt das Rückseitenfoto stehen', async () => {
    const w = await welt(['cover', 'rueckseite']);
    await oeffne(w);
    const m = await menueOeffnen('cover');
    await tippe(within(m).getByRole('menuitem', { name: 'Foto entfernen' }));
    await vi.waitFor(() => expect(bildIn('cover')).toBeNull(), W);
    expect(await w.bilder.get(w.buch.id, 'rueckseite')).toBe(FOTO.rueckseite);
  });

  it('[REQ-168/AK-8] Buch löschen: Rückseitenfoto ist nicht mehr gespeichert, das eines anderen Buches bleibt', async () => {
    const w = await welt(['cover', 'rueckseite']);
    const anderes = crypto.randomUUID();
    await w.bilder.put(anderes, 'rueckseite', FOTO.rueckseite);
    await oeffne(w);
    await tippe(q('[data-reiter="details"]'));
    await vi.waitFor(() => expect(q('[data-buch-loeschen]')).not.toBeNull(), W);
    await tippe(q('[data-buch-loeschen]'));
    await vi.waitFor(() => expect(q('[data-buch-loeschen-bestaetigen]')).not.toBeNull(), W);
    await tippe(q('[data-buch-loeschen-bestaetigen]'));
    await vi.waitFor(async () => expect(await w.repo.get(w.buch.id)).toBeUndefined(), W);
    for (const b of ['cover', 'rueckseite'] as const) expect(await w.bilder.get(w.buch.id, b), b).toBeUndefined();
    expect(await w.bilder.get(anderes, 'rueckseite')).toBe(FOTO.rueckseite);
  });
});

// ============================================================================= AK-9, AK-10
describe('REQ-168 3D-Modell und Doppeltipp', () => {
  const flaeche = (s: string) => {
    const f = document.querySelectorAll<HTMLElement>(`[data-modell3d] [data-flaeche="${s}"]`);
    expect(f, `genau eine Fläche ${s}`).toHaveLength(1);
    return f[0];
  };

  it.each(['taschenbuch', 'hardcover'] as const)('[REQ-168/AK-9] %s mit Foto: hintere Fläche des 3D-Modells zeigt das Rückseitenfoto, die vordere das Cover', async (unterformat) => {
    await oeffne(await welt(['cover', 'rueckseite'], { unterformat }));
    await doppeltipp(bereich('cover'));
    await screen.findByRole('dialog', { name: '3D-Ansicht' }, W);
    await vi.waitFor(() => expect(flaeche('hinten').querySelector('img[data-flaeche-bild]')).not.toBeNull(), W);
    expect(flaeche('hinten')).toHaveAttribute('data-inhalt', 'bild');
    expect(flaeche('hinten').querySelector('img')).toHaveAttribute('src', FOTO.rueckseite);
    expect(flaeche('vorne').querySelector('img')).toHaveAttribute('src', FOTO.cover);
  });

  it.each([
    ['ohne Buchfarbe', {}],
    ['mit Buchfarbe', { buchfarbe: '#1A6B3C' }],
  ] as [string, Partial<Buch>][])('[REQ-168/AK-9] ohne Foto %s: hintere Fläche ohne Bild, gefärbt wie der Rücken ohne Bild', async (_n, f) => {
    await oeffne(await welt(['cover'], f));
    await doppeltipp(bereich('cover'));
    await screen.findByRole('dialog', { name: '3D-Ansicht' }, W);
    expect(flaeche('hinten')).toHaveAttribute('data-inhalt', 'primaer');
    expect(flaeche('hinten').querySelector('img')).toBeNull();
    expect(norm(flaeche('hinten').textContent)).toBe('');
    expect(flaeche('hinten').style.backgroundColor).toBe(flaeche('ruecken').style.backgroundColor);
  });

  it.each([
    ['ohne Foto', []],
    ['mit Foto', ['rueckseite']],
  ] as [string, Bildbereich[]][])('[REQ-168/AK-10] Taschenbuch %s: Doppeltipp auf die Rückseite öffnet die 3D-Ansicht, kein Auswahlmenü', async (_n, fotos) => {
    await oeffne(await welt(fotos));
    await zurRueckseite();
    await doppeltipp(bereich('rueckseite'));
    await screen.findByRole('dialog', { name: '3D-Ansicht' }, W);
    await warte(DOPPELTIPP_MS + 150);
    expect(menue()).toBeNull();
    expect(ansicht3d()).not.toBeNull();
  });

  it('[REQ-168/AK-10] Hörbuch: Doppeltipp auf die Rückseite zeigt den Hinweis, keine 3D-Ansicht, kein Auswahlmenü', async () => {
    await oeffne(await welt([], { format: 'hoerbuch', unterformat: undefined }));
    await zurRueckseite();
    await doppeltipp(bereich('rueckseite'));
    await vi.waitFor(() => expect(norm(q('[data-hinweis-3d]')?.textContent)).toBe(HINWEIS), W);
    await warte(DOPPELTIPP_MS + 150);
    expect(ansicht3d()).toBeNull();
    expect(menue()).toBeNull();
  });
});
