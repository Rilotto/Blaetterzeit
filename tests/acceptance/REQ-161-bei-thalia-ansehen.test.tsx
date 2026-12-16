/**
 * Akzeptanztests REQ-161 – „Bei Thalia ansehen“ (Auswahlmenü der Buchdetails und Reiter „Foto“ der Bearbeitungsleiste).
 * Abgeleitet aus dem REQ-Text. Kopf Buchdetails wie REQ-015 (role="menu" „Bild hinzufügen“, menuitem, [data-icon]),
 * Kopf Regal wie REQ-138 (fake-indexeddb, data-Attribute des Entwicklers).
 *
 * Haken für den Entwickler:
 *  - „Externer Browser“ wird im Test über `window.open` beobachtet (Web-Weg der App, in jsdom ist Capacitor nicht nativ).
 *    Alternativ zählt ein angeklickter Link <a href target="_blank">. Die genaue Thalia-Adresse ist kein AK: geprüft wird
 *    nur Host *.thalia.de und dass der Suchbegriff als ein Wert (Query-Parameter oder Pfadabschnitt) darin steht.
 *  - Reiter „Foto“: in [data-bearbeitungsleiste] eine Schaltfläche mit Namen „Bei Thalia ansehen“ und [data-icon] (Lupe).
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType, CSSProperties } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import type { Liste } from '@/domain/listen';
import type { Regal } from '@/domain/regal';
import type { BookRepository, EinstellungRepository, ImageStore, ListenRepository, RegalRepository } from '@/storage';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import { farbVariablen } from '@/theme';
import BuchDetails from '@/views/BuchDetails';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));

const W = { timeout: 4000 };
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC';
const norm = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim();
const schlaf = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function warte(ms = 30) {
  await act(async () => {
    await schlaf(ms);
  });
}
async function tippe(el: Element | null | undefined) {
  expect(el).toBeTruthy();
  await act(async () => {
    fireEvent.click(el!);
    await schlaf(20);
  });
}

// ----------------------------------------------------------------------------- Beobachtung „externer Browser“
let openSpy: { mock: { calls: unknown[][] } };
let fetchSpy: ReturnType<typeof vi.fn>;
const linkKlicks: string[] = [];
const merkeLink = (e: Event) => {
  const a = (e.target as Element | null)?.closest?.('a[href]');
  if (a) {
    linkKlicks.push((a as HTMLAnchorElement).href);
    e.preventDefault();
  }
};
beforeEach(() => {
  linkKlicks.length = 0;
  openSpy = vi.spyOn(window, 'open').mockImplementation(() => null) as unknown as typeof openSpy;
  fetchSpy = vi.fn(() => new Promise<never>(() => {}));
  vi.stubGlobal('fetch', fetchSpy);
  document.addEventListener('click', merkeLink, true);
});
afterEach(() => {
  cleanup();
  document.removeEventListener('click', merkeLink, true);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
/** Alle Adressen, die die App im externen Browser geöffnet hat. */
const geoeffnet = () => [...openSpy.mock.calls.map((c) => String(c[0])), ...linkKlicks];
async function warteAufOeffnen(anzahl = 1) {
  await vi.waitFor(() => expect(geoeffnet()).toHaveLength(anzahl), W);
  return geoeffnet().at(-1)!;
}
/** Werte der Adresse, die einen Suchbegriff tragen können: Query-Werte und Pfadabschnitte (dekodiert). */
function werte(u: URL): string[] {
  const q = [...u.searchParams.values()];
  const pfad = u.pathname
    .split('/')
    .filter(Boolean)
    .map((s) => decodeURIComponent(s.replace(/\+/g, ' ')));
  return [...q, ...pfad];
}
/** Prüft: Thalia-Adresse, Suchbegriff genau als ein Wert enthalten. */
function pruefeThalia(adresse: string, begriff: string) {
  const u = new URL(adresse);
  expect(u.protocol).toBe('https:');
  expect(u.hostname).toMatch(/(^|\.)thalia\.de$/);
  expect(werte(u), adresse).toContain(begriff);
  return u;
}

// ----------------------------------------------------------------------------- Buchdetails (Kopf wie REQ-015)
type Bereich = 'ruecken' | 'cover' | 'schnitt';
function speicher(id: string, bilder: Partial<Record<Bereich, string>> = {}) {
  const daten = new Map<string, string>(Object.entries(bilder).map(([b, u]) => [`${id}|${b}`, u!]));
  const s = {
    daten,
    get: async (buchId: string, bereich: string) => daten.get(`${buchId}|${bereich}`),
    put: async (buchId: string, bereich: string, dataUrl: string) => void daten.set(`${buchId}|${bereich}`, dataUrl),
    remove: async (buchId: string, bereich: string) => void daten.delete(`${buchId}|${bereich}`),
  };
  return s as typeof s & ImageStore;
}
const quelle = () => ({ scannen: vi.fn(async () => null), galerie: vi.fn(async () => null) });
const coverSucheFake = () => ({ suchen: vi.fn(() => new Promise<never>(() => {})) });
const neu = (f: Partial<Buch> = {}): Buch => ({ id: crypto.randomUUID(), titel: 'Harry Potter und der Stein der Weisen', status: 'ungelesen', ...f });

async function details(b: Buch, bilder: Partial<Record<Bereich, string>> = {}) {
  const repo = new InMemoryBookRepository();
  await repo.save(b);
  const s = speicher(b.id, bilder);
  const q = quelle();
  render(
    <div style={farbVariablen() as CSSProperties}>
      <BuchDetails buchId={b.id} repository={repo} bildquelle={q} bildspeicher={s} coverSuche={coverSucheFake()} onZurueck={() => {}} />
    </div>,
  );
  await screen.findByRole('region', { name: 'Buchdetails' }, W);
  await vi.waitFor(() => expect(document.querySelectorAll('[data-bereich]')).toHaveLength(3), W);
  for (const k of Object.keys(bilder)) {
    await vi.waitFor(() => expect(document.querySelector(`[data-bereich="${k}"] img[data-bereich-bild]`)).not.toBeNull(), W);
  }
  return { repo, s, q };
}
const menue = () => screen.queryByRole('menu', { name: 'Bild hinzufügen' });
async function oeffne(b: Bereich) {
  fireEvent.click(document.querySelector(`[data-bereich="${b}"]`)!);
  return screen.findByRole('menu', { name: 'Bild hinzufügen' }, W);
}
const namen = () => within(menue()!).getAllByRole('menuitem').map((e) => norm(e.textContent));
const eintrag = (name: string) => within(menue()!).getByRole('menuitem', { name });
const iconVon = (el: Element) => el.querySelector('[data-icon]')?.getAttribute('data-icon') ?? '';
async function waehleThalia() {
  await act(async () => {
    fireEvent.click(eintrag('Bei Thalia ansehen'));
    await schlaf(40);
  });
}

describe('REQ-161 „Bei Thalia ansehen“', () => {
  describe('AK-1 Menü Buchrücken und Schnitt', () => {
    it.each(['ruecken', 'schnitt'] as const)('[REQ-161/AK-1] %s ohne Bilder: genau „Scannen“, „Aus Galerie auswählen“, „Bei Thalia ansehen“ (Lupe), kein „Cover online suchen“', async (b) => {
      await details(neu());
      await oeffne(b);
      expect(namen()).toEqual(['Scannen', 'Aus Galerie auswählen', 'Bei Thalia ansehen']);
      expect(iconVon(eintrag('Bei Thalia ansehen'))).toMatch(/lupe/i);
      expect(within(menue()!).queryByRole('menuitem', { name: 'Cover online suchen' })).toBeNull();
    });

    it('[REQ-161/AK-1] beide Bereiche nacheinander in derselben Ansicht; bloßes Öffnen öffnet nichts', async () => {
      const { q } = await details(neu());
      for (const b of ['ruecken', 'schnitt'] as const) {
        await oeffne(b);
        expect(namen()).toEqual(['Scannen', 'Aus Galerie auswählen', 'Bei Thalia ansehen']);
        fireEvent.click(document.querySelector('[data-menue-hintergrund]')!);
        await vi.waitFor(() => expect(menue()).toBeNull(), W);
      }
      expect(geoeffnet()).toEqual([]);
      expect(q.scannen).not.toHaveBeenCalled();
      expect(q.galerie).not.toHaveBeenCalled();
    });

    it('[REQ-161/AK-1] mit Bild im Buchrücken: „Bei Thalia ansehen“ steht vor „Foto entfernen“', async () => {
      await details(neu(), { ruecken: PNG });
      await oeffne('ruecken');
      expect(namen()).toEqual(['Scannen', 'Aus Galerie auswählen', 'Bei Thalia ansehen', 'Foto entfernen']);
    });
  });

  describe('AK-2 Menü Cover', () => {
    it('[REQ-161/AK-2] mit Frontcover: Scannen, Galerie, Cover online suchen, Bei Thalia ansehen, Cover in Galerie speichern, Foto entfernen', async () => {
      await details(neu(), { cover: PNG });
      await oeffne('cover');
      expect(namen()).toEqual(['Scannen', 'Aus Galerie auswählen', 'Cover online suchen', 'Bei Thalia ansehen', 'Cover in Galerie speichern', 'Foto entfernen']);
      // Lupen-Icon wie bei „Cover online suchen“ (Auslegung)
      expect(iconVon(eintrag('Bei Thalia ansehen'))).toMatch(/lupe/i);
      expect(iconVon(eintrag('Bei Thalia ansehen'))).toBe(iconVon(eintrag('Cover online suchen')));
    });

    it('[REQ-161/AK-2] Grenzfall ohne Frontcover: „Bei Thalia ansehen“ direkt unter „Cover online suchen“, ohne Speichern/Entfernen', async () => {
      await details(neu());
      await oeffne('cover');
      expect(namen()).toEqual(['Scannen', 'Aus Galerie auswählen', 'Cover online suchen', 'Bei Thalia ansehen']);
    });
  });

  describe('AK-3 Suche mit ISBN', () => {
    it('[REQ-161/AK-3] ISBN „978-3-551-55167-2“, Buchrücken: Thalia-Suche mit „9783551551672“; Menü zu, Buch und Bilder unverändert, keine Kamera/Galerie', async () => {
      const b = neu({ isbn: '978-3-551-55167-2', vorname: 'J. K.', nachname: 'Rowling' });
      const { repo, s, q } = await details(b, { cover: PNG });
      const vorher = await repo.get(b.id);
      const bilderVorher = new Map(s.daten);
      await oeffne('ruecken');
      await waehleThalia();
      const url = await warteAufOeffnen();
      pruefeThalia(url, '9783551551672');
      expect(decodeURIComponent(url)).not.toContain('978-3');
      expect(menue()).toBeNull();
      await warte(60);
      expect(await repo.get(b.id)).toEqual(vorher);
      expect(s.daten).toEqual(bilderVorher);
      expect(q.scannen).not.toHaveBeenCalled();
      expect(q.galerie).not.toHaveBeenCalled();
      expect(screen.queryByRole('region', { name: 'Zuschnitt' })).toBeNull();
      expect(screen.queryByRole('dialog', { name: 'Cover online suchen' })).toBeNull();
      expect(geoeffnet()).toHaveLength(1);
    });

    it('[REQ-161/AK-3] ISBN mit Leerzeichen und ISBN hat Vorrang vor Titel/Autor (auch im Bereich „Schnitt“)', async () => {
      const b = neu({ isbn: '978 3 551 55167 2', vorname: 'J. K.', nachname: 'Rowling' });
      await details(b);
      await oeffne('schnitt');
      await waehleThalia();
      const u = pruefeThalia(await warteAufOeffnen(), '9783551551672');
      expect(decodeURIComponent(u.href)).not.toMatch(/Harry|Rowling/);
    });
  });

  describe('AK-4 Suche ohne ISBN', () => {
    it.each([
      ['mit Autor', { vorname: 'Rebecca', nachname: 'Yarros' }, 'Fourth Wing Rebecca Yarros'],
      ['ohne Autor', {}, 'Fourth Wing'],
    ] as const)('[REQ-161/AK-4] %s, Menü „Cover“: Suchbegriff „%s“', async (_f, autor, begriff) => {
      await details(neu({ titel: 'Fourth Wing', ...autor }));
      await oeffne('cover');
      await waehleThalia();
      pruefeThalia(await warteAufOeffnen(), begriff);
      expect(menue()).toBeNull();
    });

    it('[REQ-161/AK-4] Grenzfall nur Nachname: Titel und Nachname, durch ein Leerzeichen getrennt', async () => {
      await details(neu({ titel: 'Fourth Wing', nachname: 'Yarros' }));
      await oeffne('cover');
      await waehleThalia();
      pruefeThalia(await warteAufOeffnen(), 'Fourth Wing Yarros');
    });
  });

  describe('AK-6 Nur der Suchbegriff geht an Thalia', () => {
    it('[REQ-161/AK-6] Buch mit ISBN, Titel, Autor, Bewertung, Notizen: Adresse enthält nur den Suchbegriff, keine Netzabfrage der App', async () => {
      const b = neu({
        titel: 'Geheimtitel Quasar',
        isbn: '9783551551672',
        vorname: 'Wilhelmina',
        nachname: 'Zarathustra',
        bewertungen: { sterne: 4 } as Buch['bewertungen'],
        rezension: 'Privatnotiz Kolibri',
        seitenanzahl: 487,
      });
      await details(b);
      await oeffne('cover');
      await waehleThalia();
      const url = await warteAufOeffnen();
      const u = pruefeThalia(url, '9783551551672');
      // Genau ein Wert der Adresse trägt Nutzerdaten, und das ist die ISBN.
      const nutzerwerte = werte(u).filter((w) => /\d{5,}|[A-Za-zÄÖÜäöüß]{4,}/.test(w) && w !== '9783551551672');
      for (const w of nutzerwerte) expect(w, `fremder Wert „${w}“`).not.toMatch(/Geheimtitel|Quasar|Wilhelmina|Zarathustra|Privatnotiz|Kolibri|487|sterne/i);
      expect(decodeURIComponent(url)).not.toMatch(/Geheimtitel|Quasar|Wilhelmina|Zarathustra|Privatnotiz|Kolibri|487/);
      expect(url).not.toContain(b.id);
      expect(u.hash).toBe('');
      await warte(60);
      expect(fetchSpy.mock.calls.filter((c) => /thalia/i.test(String(c[0])))).toEqual([]);
    });
  });
});

// ============================================================================ Reiter „Foto“ (Kopf wie REQ-138)
const S = 5.9;
const LINKS = 16;
const OBEN = 100;
const UNTEN = 800;
const original = Element.prototype.getBoundingClientRect;
const originalScroll = Element.prototype.scrollIntoView;
const regalEl = () => document.querySelector<HTMLElement>('[data-regal]');
const fachHoehe = () => Number(regalEl()?.dataset.brettabstandCm ?? 30) * S + 9;
type Komp = ComponentType<Record<string, unknown>>;
type Welt = { repo: BookRepository; listen: ListenRepository; regale: RegalRepository; einst: EinstellungRepository; Regal: Komp };
const leer = { get: async () => undefined, put: async () => {}, remove: async () => {} } as unknown as ImageStore;
const q = (s: string, r: ParentNode = document) => r.querySelector<HTMLElement>(s);

describe('REQ-161 Reiter „Foto“ der Bearbeitungsleiste', () => {
  beforeEach(() => {
    // Einstellungen (Farbdesign, zuletzt gewählte Bibliothek, Lieblingsplätze) liegen im localStorage: je Test frisch.
    window.localStorage.clear();
    vi.stubGlobal('indexedDB', new IDBFactory());
    vi.stubGlobal('IDBKeyRange', IDBKeyRange);
    vi.stubGlobal('innerWidth', 412);
    Element.prototype.scrollIntoView = vi.fn();
    Element.prototype.getBoundingClientRect = function (this: Element) {
      const el = this as HTMLElement;
      const nr = Number(el.dataset?.brettNr);
      const breite = window.innerWidth - 2 * LINKS;
      if (nr) {
        const h = fachHoehe();
        const top = OBEN + (nr - 1) * h - (regalEl()?.scrollTop ?? 0);
        return { top, bottom: top + h, left: LINKS, right: LINKS + breite, width: breite, height: h, x: LINKS, y: top, toJSON() {} } as DOMRect;
      }
      if (el.dataset?.regal !== undefined) return { top: OBEN, bottom: UNTEN, left: 0, right: window.innerWidth, width: window.innerWidth, height: UNTEN - OBEN, x: 0, y: OBEN, toJSON() {} } as DOMRect;
      return original.call(this);
    };
  });
  afterEach(() => {
    cleanup();
    Element.prototype.getBoundingClientRect = original;
    Element.prototype.scrollIntoView = originalScroll;
    vi.unstubAllGlobals();
  });

  async function welt(): Promise<Welt> {
    vi.resetModules();
    const st = (await import('@/storage')) as typeof import('@/storage');
    const Regal = (await import('@/bibliothek/BibliothekRegal')).default as unknown as Komp;
    return { repo: st.createBookRepository(), listen: st.createListenRepository(), regale: st.createRegalRepository(), einst: st.createEinstellungRepository(), Regal };
  }
  const buchEl = (b: Buch) => q(`[data-regal-buch="${b.id}"]`);
  const lage = (b: Buch) => buchEl(b)?.dataset.lage;
  const xVon = (b: Buch) => Number(buchEl(b)?.dataset.xCm);
  const brettVon = (b: Buch) => Number(buchEl(b)?.closest('[data-brett]')?.getAttribute('data-brett-nr') ?? NaN);
  const leiste = () => q('[data-bearbeitungsleiste]');
  const thaliaKnopf = () => within(leiste()!).queryByRole('button', { name: /Bei Thalia ansehen/ });

  /** „Alpha“ (ISBN 9783551551672) Rücken vorn bei 10,0 auf Brett 1, „Beta“ bei 13,0; Editor an, „Alpha“ ausgewählt. */
  async function grund(alphaFelder: Partial<Buch> = { isbn: '9783551551672' }) {
    const w = await welt();
    const alpha: Buch = { id: crypto.randomUUID(), titel: 'Alpha', status: 'ungelesen', breiteMm: 150, hoeheMm: 220, dickeMm: 30, ...alphaFelder };
    const beta: Buch = { id: crypto.randomUUID(), titel: 'Beta', status: 'ungelesen', breiteMm: 150, hoeheMm: 220, dickeMm: 30, isbn: '9783846600351' };
    const liste: Liste = { id: crypto.randomUUID(), art: 'bibliothek', name: 'Zuhause' };
    await w.listen.listeSpeichern(liste);
    const bretter = [0, 1].map(() => ({ id: crypto.randomUUID(), name: '', gesperrt: false }));
    const regal: Regal = {
      listeId: liste.id,
      einstellungen: { brettabstandCm: 30, wand: 'helles-holz', brett: 'walnuss' },
      bretter,
      objekte: [
        { id: crypto.randomUUID(), art: 'buch', buchId: alpha.id, brettId: bretter[0].id, xCm: 10, lage: 'ruecken', liegtAuf: null, fixiert: false },
        { id: crypto.randomUUID(), art: 'buch', buchId: beta.id, brettId: bretter[0].id, xCm: 13, lage: 'ruecken', liegtAuf: null, fixiert: false },
      ],
    };
    for (const b of [alpha, beta]) {
      await w.repo.save(b);
      await w.listen.zuordnen({ listeId: liste.id, buchId: b.id });
    }
    await w.regale.regalSpeichern(regal);
    await w.einst.speichern('bibliothekZuletzt', liste.id);
    const R = w.Regal;
    render(<R bildspeicher={leer} />);
    await vi.waitFor(() => expect(norm(q('[data-regal-name]')?.textContent)).not.toBe(''), W);
    await vi.waitFor(() => expect(buchEl(alpha)).not.toBeNull(), W);
    await warte(40);
    await tippe(q('[data-kopf-zauberstab]'));
    expect(q('[data-bibliothek-regal]')!.dataset.editor).toBe('an');
    await tippe(buchEl(alpha));
    expect(leiste()).not.toBeNull();
    return { w, alpha, beta, liste };
  }

  describe('AK-5 Reiter „Foto“', () => {
    it('[REQ-161/AK-5] „Foto“ zeigt „Bei Thalia ansehen“ mit Lupen-Icon statt „später“; Antippen öffnet Thalia mit „9783551551672“, Leiste offen, „Alpha“ ausgewählt, Lage und Platz unverändert', async () => {
      const { alpha, beta } = await grund();
      const vorher = buchEl(alpha)!.outerHTML;
      await tippe(q('[data-bearbeitungsleiste] [data-leiste-reiter="foto"]'));
      expect(q('[data-bearbeitungsleiste] [data-leiste-reiter="foto"]')).toHaveAttribute('aria-selected', 'true');
      expect(leiste()!.textContent).not.toMatch(/später/);
      expect(q('[data-bearbeitungsleiste] [data-platzhalter="foto"]')).toBeNull();
      const k = thaliaKnopf();
      expect(k).not.toBeNull();
      expect(iconVon(k!)).toMatch(/lupe/i);
      await act(async () => {
        fireEvent.click(k!);
        await schlaf(40);
      });
      pruefeThalia(await warteAufOeffnen(), '9783551551672');
      expect(leiste()).not.toBeNull();
      expect(q('[data-bearbeitungsleiste] [data-leiste-reiter="foto"]')).toHaveAttribute('aria-selected', 'true');
      expect(buchEl(alpha)).toHaveAttribute('data-ausgewaehlt');
      expect([brettVon(alpha), xVon(alpha), lage(alpha)]).toEqual([1, 10, 'ruecken']);
      expect([brettVon(beta), xVon(beta)]).toEqual([1, 13]);
      expect(buchEl(alpha)!.outerHTML).toBe(vorher);
    });

    it('[REQ-161/AK-5] Entwurf unverändert: nach Thalia, „✕“ der Leiste und „✕“ des Editors keine Rückfrage; gespeichertes Buch unverändert', async () => {
      const { w, alpha } = await grund();
      const vorher = await w.repo.get(alpha.id);
      await tippe(q('[data-bearbeitungsleiste] [data-leiste-reiter="foto"]'));
      await tippe(thaliaKnopf());
      await warteAufOeffnen();
      await tippe(q('[data-auswahl-verwerfen]'));
      await tippe(q('[data-editor-abbrechen]'));
      expect(q('[data-rueckfrage-fenster="verwerfen"]')).toBeNull();
      expect(await w.repo.get(alpha.id)).toEqual(vorher);
    });

    it('[REQ-161/AK-5] Buch ohne ISBN im Regal: Titel und Autor als Suchbegriff; zweimal tippen öffnet zweimal', async () => {
      await grund({ titel: 'Alpha', vorname: 'Rebecca', nachname: 'Yarros' });
      await tippe(q('[data-bearbeitungsleiste] [data-leiste-reiter="foto"]'));
      await tippe(thaliaKnopf());
      pruefeThalia(await warteAufOeffnen(1), 'Alpha Rebecca Yarros');
      await tippe(thaliaKnopf());
      pruefeThalia(await warteAufOeffnen(2), 'Alpha Rebecca Yarros');
    });

    it('[REQ-161/AK-5] wirkt auf das ausgewählte Buch: nach Wechsel zu „Beta“ deren ISBN', async () => {
      const { beta } = await grund();
      await tippe(q('[data-auswahl-sichern]'));
      await tippe(buchEl(beta));
      await tippe(q('[data-bearbeitungsleiste] [data-leiste-reiter="foto"]'));
      await tippe(thaliaKnopf());
      pruefeThalia(await warteAufOeffnen(), '9783846600351');
    });
  });

  describe('AK-6 Nur der Suchbegriff (Bearbeitungsleiste)', () => {
    it('[REQ-161/AK-6] aus dem Regal: keine Netzabfrage an Thalia, Adresse ohne Titel und Buch-ID', async () => {
      const { alpha } = await grund();
      await tippe(q('[data-bearbeitungsleiste] [data-leiste-reiter="foto"]'));
      await tippe(thaliaKnopf());
      const url = await warteAufOeffnen();
      expect(decodeURIComponent(url)).not.toMatch(/Alpha/);
      expect(url).not.toContain(alpha.id);
      await warte(60);
      expect(fetchSpy.mock.calls.filter((c) => /thalia/i.test(String(c[0])))).toEqual([]);
    });
  });
});
