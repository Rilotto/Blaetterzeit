/**
 * Akzeptanztests REQ-187 – Buchfilter: Trichter und Blatt „Filter“.
 * Abgeleitet aus dem REQ-Text; Kennungen laut sprints/sprint-18/plan-0.18.7.md (Schnittstellen-Absprache).
 * Ganze App auf dem Standardspeicher (fake-indexeddb, localStorage); „Neustart“ = Module neu laden, derselbe Speicher.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import { katalogAlsText, standardKatalog } from '@/domain/katalog';
import { APP_VERSION } from '@/plattform/version';
import { rubrikFarbe } from '@/theme';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('IDBKeyRange', IDBKeyRange);
  localStorage.clear();
  localStorage.setItem('blaetterzeit.einstellung.zuletztGeseheneVersion', APP_VERSION);
});
afterEach(async () => {
  cleanup();
  // verspätetes popstate eines geschlossenen Fensters abwarten
  await new Promise((r) => setTimeout(r, 50));
  vi.unstubAllGlobals();
  localStorage.clear();
});

const W = { timeout: 4000 };
const norm = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim();
const q = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const qa = (s: string, r: ParentNode = document) => Array.from(r.querySelectorAll<HTMLElement>(s));
const wird = (f: () => unknown, soll: unknown) => vi.waitFor(() => expect(f()).toEqual(soll), W);
async function warte(ms = 40) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}
async function tippe(el: Element | null | undefined) {
  expect(el, 'Element zum Antippen').toBeTruthy();
  await act(async () => {
    fireEvent.click(el!);
    await new Promise((r) => setTimeout(r, 20));
  });
}
async function eingeben(feld: Element | null, wert: string) {
  expect(feld, 'Eingabefeld').not.toBeNull();
  await act(async () => {
    fireEvent.change(feld!, { target: { value: wert } });
    await new Promise((r) => setTimeout(r, 10));
  });
}

const buch = (titel: string, f: Partial<Buch> = {}): Buch => ({ id: crypto.randomUUID(), titel, status: 'ungelesen', ...f });
const tb: Partial<Buch> = { format: 'print', unterformat: 'taschenbuch' };

/** Startet die ganze App (neu) auf dem bestehenden Speicher, vorher werden `buecher` gespeichert. */
async function starte(buecher: Buch[] = [], vorher?: (st: typeof import('@/storage')) => Promise<void>) {
  vi.resetModules();
  const st = await import('@/storage');
  const repo = st.createBookRepository();
  for (const b of buecher) await repo.save(b);
  await vorher?.(st);
  const App = (await import('@/App')).default as unknown as ComponentType;
  render(<App />);
  await screen.findByRole('navigation', { name: 'Hauptnavigation' }, W);
  await vi.waitFor(() => expect(q('[data-startseite]')).not.toBeNull(), W);
  await warte();
  return repo;
}
async function menue(name: string) {
  await tippe(within(screen.getByRole('navigation', { name: 'Hauptnavigation' })).getByRole('button', { name }));
  await warte();
}
type Uebersicht = 'alle' | 'noch_zu_lesen' | 'gerade_am_lesen' | 'wunschliste';
const PILLE: Record<Uebersicht, string> = { alle: 'Alle', noch_zu_lesen: 'Noch zu lesen', gerade_am_lesen: 'Gerade am Lesen', wunschliste: 'Wunschliste' };
const uebersicht = () => q('[data-uebersicht]');
/** Tippt auf die Pille der Filterleiste und wartet auf die Übersicht. „Noch zu lesen“ öffnet aus der Seite „Bücher“ nur über „Alle“. */
async function pille(u: Uebersicht) {
  const leiste = () => within(screen.getByRole('group', { name: 'Filter' }));
  if (!uebersicht()) await tippe(leiste().getByRole('button', { name: 'Alle' }));
  await tippe(leiste().getByRole('button', { name: PILLE[u] }));
  await vi.waitFor(() => {
    expect(uebersicht()?.getAttribute('data-uebersicht')).toBe(u);
    expect(uebersicht()!.getAttribute('data-ansicht')).toMatch(/^(raster|liste)$/);
  }, W);
  await warte();
}
async function oeffneUebersicht(u: Uebersicht) {
  await menue('Bücher');
  await pille(u);
}
const titelIn = (el: ParentNode | null) => (el ? qa('li [data-buchtitel]', el).map((t) => norm(t.textContent)) : undefined);
const titel = () => titelIn(uebersicht());
const zahl = () => norm(q('[data-buecherzahl]', uebersicht()!)?.textContent);
const suchfeld = () => q<HTMLInputElement>('[data-suchfeld]', uebersicht()!)!;

// ---------------------------------------------------------------- Trichter und Blatt „Filter“
type Abschnitt = 'status' | 'genres' | 'tropes' | 'format' | 'sterne' | 'weitere' | 'warnungen' | 'seiten' | 'beendet' | 'autor' | 'erschienen' | 'verlag' | 'sonderausgabe';
const UNTER: Abschnitt[] = ['warnungen', 'seiten', 'beendet', 'autor', 'erschienen', 'verlag', 'sonderausgabe'];
const trichter = () => q('[data-filter-trichter]');
const anzahl = () => Number(trichter()?.getAttribute('data-anzahl') || 0);
const blatt = () => q('[data-blatt-filter]');
/** Im DOM und nicht über hidden, aria-hidden oder display:none ausgeblendet. */
const sichtbar = (e: Element | null) => {
  for (let x = e; x; x = x.parentElement)
    if (x.hasAttribute('hidden') || x.getAttribute('aria-hidden') === 'true' || (x as HTMLElement).style.display === 'none') return false;
  return e !== null;
};
const abschnitt = (id: Abschnitt) => q(`[data-filter-abschnitt="${id}"]`, blatt()!);
const kopf = (id: Abschnitt) => q('button', abschnitt(id)!)!;
const offen = (id: Abschnitt) => kopf(id).getAttribute('aria-expanded') === 'true';
async function oeffneBlatt() {
  await tippe(trichter());
  await vi.waitFor(() => expect(blatt()).not.toBeNull(), W);
  await warte();
}
async function aufklappen(id: Abschnitt) {
  if (UNTER.includes(id) && !offen('weitere')) await tippe(kopf('weitere'));
  await vi.waitFor(() => expect(abschnitt(id), `Abschnitt ${id}`).not.toBeNull(), W);
  if (!offen(id)) await tippe(kopf(id));
  expect(offen(id), `${id} aufgeklappt`).toBe(true);
}
const wert = (id: Abschnitt, w: string) => q(`[data-filter-wert="${CSS.escape(w)}"]`, abschnitt(id)!);
/** Wählt einen Wert an oder ab. */
async function waehle(id: Abschnitt, w: string) {
  await aufklappen(id);
  await tippe(wert(id, w));
}
const seitenfeld = (s: 'von' | 'bis') => q<HTMLInputElement>(`input[data-filter-seiten="${s}"]`, blatt()!)!;
async function seiten(von: string | undefined, bis: string | undefined) {
  await aufklappen('seiten');
  if (von !== undefined) await eingeben(seitenfeld('von'), von);
  if (bis !== undefined) await eingeben(seitenfeld('bis'), bis);
}
async function anwenden() {
  await tippe(q('[data-filter-anwenden]', blatt()!));
  await vi.waitFor(() => expect(blatt()).toBeNull(), W);
  await warte();
}
/** Öffnet das Blatt, wählt die Werte und übernimmt sie. */
async function filtere(...werte: [Abschnitt, string][]) {
  await oeffneBlatt();
  for (const [id, w] of werte) await waehle(id, w);
  await anwenden();
}
/** Texte der aktiven Filter unter der Suche, ohne „✕“. */
const aktive = () => qa('[data-aktive-filter] [data-filter-pille]').map((p) => norm(norm(p.textContent).replace(/[✕×✖]/g, '')));

const knopf = () => norm(q('[data-filter-anwenden]', blatt()!)?.textContent);
const aktivText = () => norm(q('[data-filter-aktiv]', blatt()!)?.textContent);
const dialog = () => blatt()!.closest<HTMLElement>('[role="dialog"]') ?? blatt()!;
const werte = (id: Abschnitt) => qa('[data-filter-wert]', abschnitt(id)!).filter(sichtbar);
const texte = (id: Abschnitt) => werte(id).map((e) => norm(e.textContent));
const gewaehlt = () => qa('[data-filter-wert][aria-pressed="true"]', blatt()!).map((e) => e.getAttribute('data-filter-wert'));
/** Zahl in der Überschrift eines Abschnitts (gewählte Werte); ohne Zahl 0. */
const kopfzahl = (id: Abschnitt) => Number(/\d+/.exec(norm(kopf(id).textContent))?.[0] ?? 0);
const schliessen = async () => {
  await tippe(within(dialog()).getByRole('button', { name: 'Schließen' }));
  await vi.waitFor(() => expect(blatt()).toBeNull(), W);
  await warte();
};
const WEGE: [string, () => Promise<void>][] = [
  ['„✕“', schliessen],
  [
    'Herunterziehen',
    async () => {
      const g = q('[data-ziehgriff]', dialog())!;
      expect(g, 'Ziehgriff').not.toBeNull();
      fireEvent.pointerDown(g, { clientY: 100, pointerId: 1, button: 0 });
      fireEvent.pointerMove(g, { clientY: 200, pointerId: 1 });
      fireEvent.pointerMove(g, { clientY: 320, pointerId: 1 });
      fireEvent.pointerUp(g, { clientY: 320, pointerId: 1 });
      await warte();
    },
  ],
  ['Abdunklung', async () => tippe(qa('[data-blatt-hintergrund]').at(-1))],
  [
    'Android-Zurück',
    async () => {
      await act(async () => {
        window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
        await new Promise((r) => setTimeout(r, 40));
      });
    },
  ],
];

/** Ein Buch mit Werten zu allen Eigenschaften. */
const voll = (titel = 'Voll', f: Partial<Buch> = {}) =>
  buch(titel, {
    ...tb,
    status: 'gelesen',
    genres: ['Fantasy'],
    tropes: ['Dragons'],
    bewertungen: { sterne: 5 },
    inhaltswarnungen: ['Animal death'],
    seitenanzahl: 300,
    beendetAm: '2026-03-01',
    vorname: 'Zora',
    nachname: 'Adler',
    erscheinungsjahr: 2019,
    verlag: 'Nordlicht',
    sonderausgabe: 'farbschnitt',
    ...f,
  });

describe('REQ-187 Trichter', () => {
  it('[REQ-187/AK-1] rund neben dem Suchfeld in „Alle“, „Noch zu lesen“, „Gerade am Lesen“, „Wunschliste“ (auch wenn diese selbst leer ist)', async () => {
    await starte([buch('Eins')]);
    await menue('Bücher');
    for (const u of ['alle', 'noch_zu_lesen', 'gerade_am_lesen', 'wunschliste'] as const) {
      await pille(u);
      expect(qa('[data-filter-trichter]'), u).toHaveLength(1);
      const t = trichter()!;
      expect(t.tagName).toBe('BUTTON');
      expect(t.style.borderRadius).toMatch(/50%|9999px/);
      expect((t.getAttribute('aria-label') ?? '').length, 'Name für Vorleser').toBeGreaterThan(0);
      // Gemeinsamer Bereich von Suchfeld und Trichter enthält weder Filterleiste noch Anzahlzeile.
      let gemeinsam: Element = suchfeld();
      while (!gemeinsam.contains(t)) gemeinsam = gemeinsam.parentElement!;
      expect(q('[data-buecherzahl], [data-filter], ul', gemeinsam), u).toBeNull();
      expect(suchfeld().compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });

  it('[REQ-187/AK-1] nicht bei „Für dich“, in einer geöffneten Liste und in „Gelesen <Jahr>“', async () => {
    const b = buch('Eins', { status: 'gelesen', beendetAm: `${new Date().getFullYear()}-01-01` });
    const l = { id: crypto.randomUUID(), art: 'sammlung' as const, name: 'Lieblinge' };
    await starte([b], async (st) => {
      const listen = st.createListenRepository();
      await listen.listeSpeichern(l);
      await listen.zuordnen({ listeId: l.id, buchId: b.id });
      await st.createProfilRepository().jahreszielSpeichern(new Date().getFullYear(), 20);
    });
    await vi.waitFor(() => expect(q('[data-jahresziel-text]')).not.toBeNull(), W);
    await tippe(q('[data-jahresziel-text]'));
    await vi.waitFor(() => expect(titelIn(q('[data-gelesen-uebersicht]'))).toEqual(['Eins']), W);
    expect(trichter(), 'Gelesen <Jahr>').toBeNull();
    await menue('Bücher');
    await vi.waitFor(() => expect(q(`[data-listeneintrag="${l.id}"]`)).not.toBeNull(), W);
    expect(trichter(), 'Für dich').toBeNull();
    await tippe(q(`[data-listeneintrag="${l.id}"]`));
    await vi.waitFor(() => expect(titelIn(q('[data-geoeffnete-liste]'))).toEqual(['Eins']), W);
    expect(trichter(), 'geöffnete Liste').toBeNull();
  });

  it('[REQ-187/AK-1] ohne ein gespeichertes Buch fehlt er in allen vier Übersichten', async () => {
    await starte();
    await menue('Bücher');
    for (const u of ['alle', 'noch_zu_lesen', 'gerade_am_lesen', 'wunschliste'] as const) {
      await pille(u);
      expect(zahl()).toBe('0 Bücher');
      expect(trichter(), u).toBeNull();
    }
  });
});

describe('REQ-187 Blatt „Filter“', () => {
  it('[REQ-187/AK-2] Titel, „✕“, Abschnitte und Unterabschnitte in Reihenfolge, „0 Filter aktiv“, „Zurücksetzen“, Anzeigen-Knopf', async () => {
    await starte([voll()]);
    await oeffneUebersicht('alle');
    await oeffneBlatt();
    await tippe(kopf('weitere'));
    expect(within(dialog()).getByRole('heading', { name: 'Filter' })).toBeInTheDocument();
    expect(within(dialog()).getByRole('button', { name: 'Schließen' })).toBeInTheDocument();
    const alle = qa('[data-filter-abschnitt]', blatt()!).filter(sichtbar);
    expect(alle.map((a) => a.getAttribute('data-filter-abschnitt'))).toEqual(['status', 'genres', 'tropes', 'format', 'sterne', 'weitere', ...UNTER]);
    const namen = ['Lesestatus', 'Genre', 'Tropes', 'Format', 'Sterne', 'Weitere Filter', 'Inhaltswarnungen ausschließen', 'Seitenzahl', 'Beendet im Jahr', 'Autor', 'Erscheinungsjahr', 'Verlag', 'Sonderausgabe'];
    alle.forEach((a, i) => expect(norm(q('button', a)!.textContent), namen[i]).toContain(namen[i]));
    expect(aktivText()).toBe('0 Filter aktiv');
    expect(norm(q('[data-filter-zuruecksetzen]', blatt()!)?.textContent)).toBe('Zurücksetzen');
    expect(knopf()).toBe('1 Buch anzeigen');
  });

  it('[REQ-187/AK-3] beim Öffnen genau Lesestatus, Genre, Format, Sterne aufgeklappt; Überschrift klappt um; keine Anzahl bei 0', async () => {
    await starte([voll()]);
    await oeffneUebersicht('alle');
    await oeffneBlatt();
    const oben: Abschnitt[] = ['status', 'genres', 'tropes', 'format', 'sterne', 'weitere'];
    expect(oben.filter(offen)).toEqual(['status', 'genres', 'format', 'sterne']);
    expect(werte('tropes')).toEqual([]);
    for (const u of UNTER) expect(sichtbar(abschnitt(u)), u).toBe(false);
    for (const id of oben) {
      expect(kopfzahl(id), `${id} ohne Anzahl`).toBe(0);
      const vorher = offen(id);
      await tippe(kopf(id));
      expect(offen(id), id).toBe(!vorher);
      if (id !== 'weitere') expect(werte(id).length > 0, `${id} Werte`).toBe(!vorher);
    }
    expect(UNTER.filter(offen), 'Unterabschnitte zugeklappt').toEqual([]);
    await tippe(kopf('verlag'));
    expect(texte('verlag')).toEqual(['Nordlicht']);
    await tippe(kopf('verlag'));
    expect(werte('verlag')).toEqual([]);
  });

  it('[REQ-187/AK-3] mit aktivem Trope und Verlag zusätzlich Tropes, „Weitere Filter“ und Verlag offen, je Anzahl 1; andere Unterabschnitte zu', async () => {
    await starte([voll()]);
    await oeffneUebersicht('alle');
    await filtere(['tropes', 'Dragons'], ['verlag', 'Nordlicht']);
    await oeffneBlatt();
    for (const id of ['status', 'genres', 'tropes', 'format', 'sterne', 'weitere'] as const) expect(offen(id), id).toBe(true);
    expect(UNTER.filter(offen)).toEqual(['verlag']);
    expect(kopfzahl('tropes')).toBe(1);
    expect(kopfzahl('verlag')).toBe(1);
    expect(kopfzahl('weitere')).toBe(1);
    expect(kopfzahl('genres')).toBe(0);
  });

  it('[REQ-187/AK-4] nur vorkommende Werte aus allen Büchern, auch aus anderen Übersichten; leere Abschnitte fehlen', async () => {
    await starte([buch('A', { status: 'gelesen', genres: ['Fantasy'] }), buch('B', { genres: ['Krimi'] })]);
    await oeffneUebersicht('noch_zu_lesen');
    await oeffneBlatt();
    expect(texte('genres')).toEqual(['Fantasy', 'Krimi']);
    expect(texte('status')).toEqual(['ungelesen', 'gelesen']);
    expect(abschnitt('tropes')).toBeNull();
    if (abschnitt('weitere') && !offen('weitere')) await tippe(kopf('weitere'));
    expect(abschnitt('verlag')).toBeNull();
    for (const id of ['format', 'sterne', 'warnungen', 'beendet', 'autor', 'erschienen', 'sonderausgabe'] as const) expect(abschnitt(id), id).toBeNull();
  });

  it('[REQ-187/AK-4] „Nichts, wovor zu warnen ist“ ist kein Wert der Inhaltswarnungen', async () => {
    await starte([buch('A', { keineWarnungen: true, verlag: 'Nordlicht' })]);
    await oeffneUebersicht('alle');
    await oeffneBlatt();
    await tippe(kopf('weitere'));
    expect(abschnitt('verlag')).not.toBeNull();
    expect(abschnitt('warnungen')).toBeNull();
  });

  it('[REQ-187/AK-4] ein gewählter Wert bleibt sichtbar und gewählt, auch wenn kein Buch ihn mehr hat', async () => {
    const b = buch('B', { genres: ['Krimi'], verlag: 'Nordlicht' });
    const repo = await starte([buch('A', { genres: ['Fantasy'] }), b]);
    await oeffneUebersicht('alle');
    await filtere(['genres', 'Krimi'], ['verlag', 'Nordlicht']);
    const { genres: _g, verlag: _v, ...ohne } = b;
    await repo.save(ohne);
    await menue('Start');
    await oeffneUebersicht('alle');
    await wird(titel, []);
    await oeffneBlatt();
    expect(texte('genres')).toEqual(['Fantasy', 'Krimi']);
    expect(texte('verlag')).toEqual(['Nordlicht']);
    expect(gewaehlt()).toEqual(['Krimi', 'Nordlicht']);
  });

  it.each([false, true])('[REQ-187/AK-5] Reihenfolge der Werte (Umschalter „A–Z“ der Listen: %s)', async (az) => {
    await starte(
      [
        buch('1', { genres: ['Krimi', 'Thriller'], tropes: ['Dragons'], inhaltswarnungen: ['Animal death'], vorname: 'Anna', nachname: 'Zett', beendetAm: '2024-05-01', bewertungen: { sterne: 2 }, erscheinungsjahr: 1999, verlag: 'Zebra' }),
        buch('2', { genres: ['Fantasy'], tropes: ['Slow burn'], inhaltswarnungen: ['Violence'], vorname: 'Zora', nachname: 'Adler', beendetAm: '2026-05-01', bewertungen: { sterne: 5 }, erscheinungsjahr: 2020, verlag: 'ahorn' }),
        buch('3', { format: 'print', sonderausgabe: 'sammlerausgabe', verlag: 'Birke' }),
        buch('4', { format: 'print', sonderausgabe: 'farbschnitt', status: 'wunschliste' }),
        buch('5', { status: 'am_lesen' }),
      ],
      async (st) => {
        const e = st.createEinstellungRepository();
        await e.speichern('katalogGenres', katalogAlsText({ ...standardKatalog('genres'), az }));
        await e.speichern('katalogTropes', katalogAlsText({ ...standardKatalog('tropes'), az }));
        await e.speichern('katalogInhaltswarnungen', katalogAlsText({ ...standardKatalog('inhaltswarnungen'), az }));
      },
    );
    await oeffneUebersicht('alle');
    await oeffneBlatt();
    for (const id of ['tropes', 'warnungen', 'autor', 'beendet', 'erschienen', 'verlag', 'sonderausgabe'] as const) await aufklappen(id);
    expect(texte('genres')).toEqual(['Fantasy', 'Thriller', 'Krimi']);
    expect(texte('autor')).toEqual(['Zora Adler', 'Anna Zett']);
    expect(texte('beendet')).toEqual(['2026', '2024']);
    expect(werte('sterne').map((e) => e.getAttribute('data-filter-wert'))).toEqual(['5', '2']);
    expect(texte('erschienen')).toEqual(['2020', '1999']);
    expect(texte('verlag')).toEqual(['ahorn', 'Birke', 'Zebra']);
    expect(texte('status')).toEqual(['ungelesen', 'am lesen', 'Wunschliste']);
    expect(texte('sonderausgabe')).toEqual(['Farbschnitt', 'Sammlerausgabe']);
    // Listenreihenfolge statt A–Z
    expect(texte('tropes')).toEqual(['Slow burn', 'Dragons']);
    expect(texte('warnungen')).toEqual(['Violence', 'Animal death']);
  });

  it('[REQ-187/AK-5] Autoren im gewählten Format „Nachname, Vorname“, sortiert nach Nachname', async () => {
    await starte([buch('1', { vorname: 'Anna', nachname: 'Zett' }), buch('2', { vorname: 'Zora', nachname: 'Adler' })], (st) => st.createEinstellungRepository().speichern('autorennamen', 'nachname-vorname'));
    await oeffneUebersicht('alle');
    await oeffneBlatt();
    await aufklappen('autor');
    expect(texte('autor')).toEqual(['Adler, Zora', 'Zett, Anna']);
  });

  it('[REQ-187/AK-6] Format: genau „Taschenbuch“, „E-Book“; mit Print ohne Unterformat zusätzlich „Print“ davor', async () => {
    const repo = await starte([buch('A', tb), buch('B', { format: 'ebook' })]);
    await oeffneUebersicht('alle');
    await oeffneBlatt();
    expect(texte('format')).toEqual(['Taschenbuch', 'E-Book']);
    await schliessen();
    await repo.save(buch('C', { format: 'print' }));
    await menue('Start');
    await oeffneUebersicht('alle');
    await wird(titel, ['A', 'B', 'C']);
    await oeffneBlatt();
    expect(texte('format')).toEqual(['Print', 'Taschenbuch', 'E-Book']);
  });

  it('[REQ-187/AK-6] alle Formate in fester Reihenfolge', async () => {
    const u = ['kleinformat', 'taschenbuch', 'paperback', 'hardcover'] as const;
    await starte([buch('H', { format: 'hoerbuch' }), buch('E', { format: 'ebook' }), ...u.map((x) => buch(x, { format: 'print', unterformat: x })), buch('P', { format: 'print' })]);
    await oeffneUebersicht('alle');
    await oeffneBlatt();
    expect(texte('format')).toEqual(['Print', 'Hardcover', 'Paperback', 'Taschenbuch', 'Kleinformat', 'E-Book', 'Hörbuch']);
    expect(werte('format').map((e) => e.getAttribute('data-filter-wert'))).toEqual(['print', 'hardcover', 'paperback', 'taschenbuch', 'kleinformat', 'ebook', 'hoerbuch']);
  });
});

describe('REQ-187 Auswählen und Zählen', () => {
  it('[REQ-187/AK-7] „3 Bücher anzeigen“, „1 Buch anzeigen“, zuletzt „0 Bücher anzeigen“ und „2 Filter aktiv“', async () => {
    await starte([buch('A', { genres: ['Fantasy'], ...tb }), buch('B', { genres: ['Fantasy'] }), buch('C', { genres: ['Fantasy'] }), buch('H', { format: 'hoerbuch' })]);
    await oeffneUebersicht('alle');
    await oeffneBlatt();
    expect(knopf()).toBe('4 Bücher anzeigen');
    await waehle('genres', 'Fantasy');
    expect(wert('genres', 'Fantasy')).toHaveAttribute('aria-pressed', 'true');
    expect([knopf(), aktivText(), kopfzahl('genres')]).toEqual(['3 Bücher anzeigen', '1 Filter aktiv', 1]);
    await waehle('format', 'taschenbuch');
    expect(knopf()).toBe('1 Buch anzeigen');
    await waehle('format', 'taschenbuch');
    expect(wert('format', 'taschenbuch')).toHaveAttribute('aria-pressed', 'false');
    await waehle('format', 'hoerbuch');
    expect([knopf(), aktivText()]).toEqual(['0 Bücher anzeigen', '2 Filter aktiv']);
    // bis hier ist nichts übernommen
    expect(titel()).toHaveLength(4);
    expect(aktive()).toEqual([]);
  });

  it('[REQ-187/AK-7] mehrere Werte in einem Abschnitt zählen einzeln, auch in der Überschrift', async () => {
    await starte([buch('A', { genres: ['Fantasy', 'Krimi'] }), buch('B', { genres: ['Horror'] })]);
    await oeffneUebersicht('alle');
    await oeffneBlatt();
    for (const g of ['Fantasy', 'Krimi', 'Horror']) await waehle('genres', g);
    expect([knopf(), aktivText(), kopfzahl('genres')]).toEqual(['2 Bücher anzeigen', '3 Filter aktiv', 3]);
  });

  it('[REQ-187/AK-8] Knopf zählt nur Treffer der Übersicht „Noch zu lesen“ mit Suchtext „rab“', async () => {
    const g = { genres: ['Fantasy'] };
    await starte([buch('Rabenherz', g), buch('Glasherz', g), buch('Rabenzeit', { ...g, status: 'gelesen' })]);
    await oeffneUebersicht('noch_zu_lesen');
    await eingeben(suchfeld(), 'rab');
    await oeffneBlatt();
    await waehle('genres', 'Fantasy');
    expect(knopf()).toBe('1 Buch anzeigen');
    await anwenden();
    expect(titel()).toEqual(['Rabenherz']);
    expect(suchfeld().value).toBe('rab');
    // ohne Suchtext zählt der Knopf beide ungelesenen
    await eingeben(suchfeld(), '');
    await oeffneBlatt();
    expect(knopf()).toBe('2 Bücher anzeigen');
  });

  it('[REQ-187/AK-9] gewählte Warnung durchgestrichen, Rahmen und Schrift Primär, Hinweis darüber; der Knopf zählt ohne das Buch', async () => {
    await starte([buch('A', { inhaltswarnungen: ['Animal death', 'War'] }), buch('B')]);
    await oeffneUebersicht('alle');
    await oeffneBlatt();
    await aufklappen('warnungen');
    const HINWEIS = 'Bücher mit diesen Warnungen werden ausgeblendet.';
    const text = qa('*', abschnitt('warnungen')!).filter((e) => norm(e.textContent) === HINWEIS).at(-1);
    expect(text, HINWEIS).toBeDefined();
    const p = wert('warnungen', 'Animal death')!;
    expect(text!.compareDocumentPosition(p) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const stil = (e: HTMLElement) => [e, ...qa('*', e)].map((x) => x.getAttribute('style') ?? '').join(';');
    expect(stil(p)).not.toContain('line-through');
    await tippe(p);
    const g = wert('warnungen', 'Animal death')!;
    expect(stil(g)).toContain('line-through');
    expect(g.style.color).toBe(rubrikFarbe('primaer'));
    expect(g.getAttribute('style')).toMatch(new RegExp(`border[^;]*${rubrikFarbe('primaer').replace(/[()]/g, '\\$&')}`));
    expect(stil(wert('warnungen', 'War')!)).not.toContain('line-through');
    expect([knopf(), aktivText()]).toEqual(['1 Buch anzeigen', '1 Filter aktiv']);
  });

  it.each([
    ['nur „von“ 200', '200', undefined, '3 Bücher anzeigen'],
    ['nur „bis“ 400', undefined, '400', '3 Bücher anzeigen'],
    ['200 bis 400', '200', '400', '2 Bücher anzeigen'],
    ['vertauscht 400 bis 200', '400', '200', '2 Bücher anzeigen'],
    ['gleich 200 bis 200', '200', '200', '1 Buch anzeigen'],
  ])('[REQ-187/AK-10] Seitenzahl %s, ein Buch ohne Seitenzahl zählt nicht', async (_, von, bis, soll) => {
    await starte([...[150, 200, 400, 500].map((n) => buch(`S${n}`, { seitenanzahl: n })), buch('Ohne')]);
    await oeffneUebersicht('alle');
    await oeffneBlatt();
    await seiten(von, bis);
    expect([knopf(), aktivText()]).toEqual([soll, '1 Filter aktiv']);
    // Felder wieder leeren: kein Filter mehr
    await seiten('', '');
    expect([knopf(), aktivText()]).toEqual(['5 Bücher anzeigen', '0 Filter aktiv']);
  });
});

describe('REQ-187 Übernehmen, Verwerfen, Zurücksetzen', () => {
  const krimiUndFantasy = () => [buch('F', { genres: ['Fantasy'] }), buch('K', { genres: ['Krimi'], seitenanzahl: 300 }), buch('X', { seitenanzahl: 100 })];

  it('[REQ-187/AK-11] der Anzeigen-Knopf schließt das Blatt und übernimmt', async () => {
    await starte(krimiUndFantasy());
    await oeffneUebersicht('alle');
    await filtere(['genres', 'Krimi']);
    expect(titel()).toEqual(['K']);
    await filtere(['genres', 'Fantasy']);
    expect(aktive().sort()).toEqual(['Fantasy', 'Krimi']);
    expect(titel()).toEqual(['F', 'K']);
  });

  it.each(WEGE)('[REQ-187/AK-11] %s schließt und verwirft: nur „Krimi“ aktiv, auch beim nächsten Öffnen', async (_, weg) => {
    await starte(krimiUndFantasy());
    await oeffneUebersicht('alle');
    await filtere(['genres', 'Krimi']);
    await oeffneBlatt();
    await waehle('genres', 'Fantasy');
    await seiten('200', undefined);
    await weg();
    await vi.waitFor(() => expect(blatt()).toBeNull(), W);
    await warte();
    expect(uebersicht(), 'Übersicht bleibt offen').toHaveAttribute('data-uebersicht', 'alle');
    expect([aktive(), anzahl(), titel()]).toEqual([['Krimi'], 1, ['K']]);
    await oeffneBlatt();
    expect(gewaehlt()).toEqual(['Krimi']);
    expect(aktivText()).toBe('1 Filter aktiv');
  });

  it('[REQ-187/AK-12] „Zurücksetzen“ leert nur das Blatt; „✕“ lässt die Filter aktiv, erst der Knopf hebt sie auf', async () => {
    await starte(krimiUndFantasy());
    await oeffneUebersicht('alle');
    await oeffneBlatt();
    await waehle('genres', 'Krimi');
    await seiten('200', undefined);
    await anwenden();
    const VOLL = [['Krimi', 'ab 200 Seiten'], 2, ['K']];
    expect([aktive(), anzahl(), titel()]).toEqual(VOLL);
    const zuruecksetzen = async () => {
      await oeffneBlatt();
      expect(seitenfeld('von').value).toBe('200');
      await tippe(q('[data-filter-zuruecksetzen]', blatt()!));
      expect(blatt(), 'Blatt bleibt offen').not.toBeNull();
      expect([gewaehlt(), aktivText(), knopf()]).toEqual([[], '0 Filter aktiv', '3 Bücher anzeigen']);
      await aufklappen('seiten');
      expect([seitenfeld('von').value, seitenfeld('bis').value]).toEqual(['', '']);
    };
    await zuruecksetzen();
    await schliessen();
    expect([aktive(), anzahl(), titel()]).toEqual(VOLL);
    await zuruecksetzen();
    await anwenden();
    expect([aktive(), anzahl(), titel()]).toEqual([[], 0, ['F', 'K', 'X']]);
  });
});
