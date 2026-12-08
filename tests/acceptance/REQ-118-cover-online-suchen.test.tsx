/**
 * Akzeptanztests REQ-118 – „Cover online suchen“: Fenster mit Sprachfilter und Suchzeile, Vorbelegung und Autostart,
 * Raster mit bis zu 15 Covern aus beiden Quellen, Übernahme als Frontcover (Buchdetails) bzw. Vormerken (Manueller Eintrag).
 * Abgeleitet aus dem REQ-Text. Schnittstellen laut Entwickler (Sprint 13):
 *  - coverSucheMit(http).suchen(text, sprachen?) aus @/barcode/suche; Fake-HttpClient { text(url), bild(url) }.
 *  - BuchDetails / BuecherAnsicht Props `coverSuche`, `einstellungRepository`; Mock { suchen(text, sprachen) }, reject = kein Internet.
 *  - dialog „Cover online suchen“ [data-cover-suche], [data-ziehgriff], [data-cover-suche-zurueck], searchbox
 *    „Titel, Autor oder ISBN“, [data-cover-suche-laeuft], [data-cover-suche-hinweis], [data-cover-treffer-raster],
 *    [data-cover-treffer][data-quelle] mit img[data-treffer-cover] und [data-treffer-quelle].
 *  - Zuschnitt REQ-115 über mittigZuschneiden (hier gemockt: Ergebnis „<bild>|<verhältnis>“).
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { coverSucheMit, type CoverSuche } from '@/barcode/suche';
import type { Treffer } from '@/barcode/treffer';
import type { Bildquelle } from '@/bild/bildquelle';
import type { Buch } from '@/domain/buch';
import { ZURUECK_FRIST_MS } from '@/plattform/zurueckTaste';
import { InMemoryEinstellungRepository, type BookRepository, type ImageStore } from '@/storage';
import BuchDetails from '@/views/BuchDetails';
import BuecherAnsicht from '@/views/BuecherAnsicht';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));
vi.mock('@/bild/bildverarbeitung', async (o) => ({
  ...(await o<typeof import('@/bild/bildverarbeitung')>()),
  mittigZuschneiden: vi.fn(async (b: string, v: number) => `${b}|${v}`),
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const W = { timeout: 4000 };
const ISBN = '9783551551672';
// Sprint 14 (REQ-077/REQ-118 AK-8): Taschenbuch-Standard 12,0 : 19,0.
const TB = 120 / 190;
const bildUrl = (n: string) => `data:image/png;base64,${n}`;
const A = bildUrl('ALT_A');
const B = bildUrl('COVER_B');
const RUECKEN = bildUrl('RUECKEN');
const SCHNITT = bildUrl('SCHNITT');

const HP: Buch = { id: '11800000-0000-4000-8000-000000000001', titel: 'Harry Potter und der Stein der Weisen', vorname: 'J. K.', nachname: 'Rowling', isbn: ISBN, status: 'ungelesen' };
const FW: Buch = { id: '11800000-0000-4000-8000-000000000002', titel: 'Fourth Wing', vorname: 'Rebecca', nachname: 'Yarros', status: 'ungelesen' };
const FW_OHNE: Buch = { id: '11800000-0000-4000-8000-000000000003', titel: 'Fourth Wing', status: 'ungelesen' };
const VOLL: Buch = {
  id: '11800000-0000-4000-8000-000000000004',
  titel: 'Onyx Storm',
  vorname: 'Rebecca', nachname: 'Yarros',
  isbn: ISBN,
  seitenanzahl: 544,
  status: 'am_lesen',
  format: 'print',
  unterformat: 'taschenbuch',
};

// --------------------------------------------------------------------------- Test-Doubles
function repoFake(start: Buch[]) {
  const daten = new Map(start.map((b) => [b.id, structuredClone(b)]));
  const r = {
    daten,
    list: vi.fn(async () => [...daten.values()].map((b) => structuredClone(b))),
    get: vi.fn(async (id: string) => (daten.has(id) ? structuredClone(daten.get(id)!) : undefined)),
    save: vi.fn(async (b: Buch) => void daten.set(b.id, structuredClone(b))),
    remove: vi.fn(async (id: string) => void daten.delete(id)),
  };
  return r as typeof r & BookRepository;
}
function speicherFake(start: Record<string, string> = {}) {
  const daten = new Map<string, string>(Object.entries(start));
  const s = {
    daten,
    get: vi.fn(async (id: string, b: string) => daten.get(`${id}|${b}`)),
    put: vi.fn(async (id: string, b: string, d: string) => void daten.set(`${id}|${b}`, d)),
    remove: vi.fn(async (id: string, b: string) => void daten.delete(`${id}|${b}`)),
  };
  return s as typeof s & ImageStore;
}
const tr = (quelle: Treffer['quelle'], titel: string, cover?: string, extra: Treffer['angaben'] = {}): Treffer => ({
  quelle,
  angaben: { titel, ...(cover ? { cover } : {}), ...extra },
  sprachen: ['ger'],
});
type SucheMock = CoverSuche & { suchen: ReturnType<typeof vi.fn> };
const sucheMit = (f: (text: string, sprachen?: readonly string[]) => Promise<Treffer[]>): SucheMock => ({ suchen: vi.fn(f) }) as SucheMock;
const ruhig = () => sucheMit(() => new Promise<never>(() => {}));

/** Prüfziffer-gültige ISBN-13 aus laufender Nummer. */
function isbn13(n: number) {
  const k = `978300${String(n).padStart(6, '0')}`;
  const s = [...k].reduce((a, c, i) => a + Number(c) * (i % 2 ? 3 : 1), 0);
  return k + ((10 - (s % 10)) % 10);
}
const dnbRecord = (titel: string, isbn?: string, sprache = 'ger') => `
      <record xmlns="http://www.loc.gov/MARC21/slim" type="Bibliographic">
        <leader>00000nam a2200000 c 4500</leader>
        ${isbn ? `<datafield tag="020" ind1=" " ind2=" "><subfield code="a">${isbn}</subfield></datafield>` : ''}
        <datafield tag="041" ind1=" " ind2=" "><subfield code="a">${sprache}</subfield></datafield>
        <datafield tag="100" ind1="1" ind2=" "><subfield code="a">Autor DNB</subfield></datafield>
        <datafield tag="245" ind1="1" ind2="0"><subfield code="a">${titel}</subfield></datafield>
      </record>`;
const dnbXml = (records: string[]) => `<?xml version="1.0" encoding="UTF-8"?>
<searchRetrieveResponse xmlns="http://www.loc.gov/zing/srw/">
  <version>1.1</version><numberOfRecords>${records.length}</numberOfRecords>
  <records>${records.map((r, i) => `<record><recordSchema>MARC21-xml</recordSchema><recordPacking>xml</recordPacking><recordData>${r}</recordData><recordPosition>${i + 1}</recordPosition></record>`).join('')}</records>
</searchRetrieveResponse>`;
/** DNB D1..Dn; `ohneCover` = Nummern ohne ISBN (also ohne Cover). */
const dnbN = (n: number, ohneCover: number[] = []) =>
  dnbXml(Array.from({ length: n }, (_, i) => dnbRecord(`D${i + 1}`, ohneCover.includes(i + 1) ? undefined : isbn13(i + 1))));
const olN = (n: number, ohneCover: number[] = []) =>
  JSON.stringify({
    docs: Array.from({ length: n }, (_, i) => ({
      title: `O${i + 1}`,
      author_name: ['Autor OL'],
      language: ['ger'],
      ...(ohneCover.includes(i + 1) ? {} : { cover_i: 1000 + i + 1 }),
    })),
  });
function httpFake(dnb: string | null, ol: string | null, bild: (url: string) => string | null = (u) => bildUrl(encodeURIComponent(u))) {
  return {
    text: vi.fn(async (url: string) => {
      if (url.includes('dnb.de')) return dnb === null ? Promise.reject(new TypeError('offline')) : { status: 200, text: dnb };
      if (url.includes('openlibrary')) return ol === null ? Promise.reject(new TypeError('offline')) : { status: 200, text: ol };
      // Ohne Internet (DNB und Open Library aus) ist auch Google Books nicht erreichbar (REQ-130).
      if (dnb === null && ol === null) return Promise.reject(new TypeError('offline'));
      return { status: 404, text: '' };
    }),
    bild: vi.fn(async (url: string) => bild(url)),
  };
}
const titel = (t: Treffer[]) => t.map((x) => x.angaben.titel);

// --------------------------------------------------------------------------- UI-Hilfen
async function warte(ms = 30) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}
async function tippe(el: Element) {
  await act(async () => {
    fireEvent.click(el);
    await new Promise((r) => setTimeout(r, 20));
  });
}
const fenster = () => screen.queryByRole('dialog', { name: 'Cover online suchen' });
const suchzeile = () => within(fenster()!).getByRole('searchbox', { name: 'Titel, Autor oder ISBN' }) as HTMLInputElement;
const hinweis = () => document.querySelector<HTMLElement>('[data-cover-suche-hinweis]');
const kacheln = () => Array.from(document.querySelectorAll<HTMLElement>('[data-cover-treffer]'));
const menue = () => screen.queryByRole('menu', { name: 'Bild hinzufügen' });
const bereich = (b: string) => document.querySelector<HTMLElement>(`[data-bereich="${b}"]`)!;
const coverImDetail = () => bereich('cover')?.querySelector('img[data-bereich-bild]')?.getAttribute('src') ?? null;
const details = () => screen.queryByRole('region', { name: 'Buchdetails' });

async function zeigeDetails(buch: Buch, opt: { suche?: SucheMock; s?: ReturnType<typeof speicherFake>; repo?: ReturnType<typeof repoFake>; q?: Bildquelle } = {}) {
  const suche = opt.suche ?? ruhig();
  const s = opt.s ?? speicherFake();
  const repo = opt.repo ?? repoFake([buch]);
  const q = opt.q ?? { scannen: vi.fn(async () => null), galerie: vi.fn(async () => null) };
  render(
    <BuchDetails
      buchId={buch.id}
      repository={repo}
      bildquelle={q}
      bildspeicher={s}
      coverSuche={suche}
      einstellungRepository={new InMemoryEinstellungRepository()}
      onZurueck={() => {}}
    />,
  );
  await screen.findByRole('region', { name: 'Buchdetails' }, W);
  await vi.waitFor(() => expect(document.querySelectorAll('[data-bereich]')).toHaveLength(3), W);
  await warte(20);
  return { suche, s, repo };
}
async function oeffneCoverSuche(b = 'cover') {
  fireEvent.click(bereich(b));
  const m = await screen.findByRole('menu', { name: 'Bild hinzufügen' }, W);
  await tippe(within(m).getByRole('menuitem', { name: 'Cover online suchen' }));
  await vi.waitFor(() => expect(fenster()).not.toBeNull(), W);
  await warte(30);
  return fenster()!;
}
function eintippen(text: string) {
  fireEvent.change(suchzeile(), { target: { value: text } });
}
async function suchTaste() {
  await act(async () => {
    fireEvent.keyDown(suchzeile(), { key: 'Enter', code: 'Enter', keyCode: 13 });
    await new Promise((r) => setTimeout(r, 40));
  });
}
async function androidZurueck() {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ZURUECK_FRIST_MS + 100));
  });
  await act(async () => {
    window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
    await new Promise((r) => setTimeout(r, 30));
  });
}
async function zieheRunter() {
  const g = fenster()!.querySelector<HTMLElement>('[data-ziehgriff]')!;
  const o = { pointerId: 1, isPrimary: true, pointerType: 'touch', button: 0, buttons: 1, clientX: 200, clientY: 100 };
  fireEvent.pointerDown(g, o);
  for (const y of [200, 300, 500]) fireEvent.pointerMove(g, { ...o, clientY: y });
  fireEvent.pointerUp(g, { ...o, clientY: 500, buttons: 0 });
  await warte(40);
}

// ===========================================================================
describe('REQ-118 Aufruf und Aufbau', () => {
  it('[REQ-118/AK-1] „Cover online suchen“ im Bereich „Cover“: Menü zu, Fenster offen, oben Sprachfilter, darunter Suchzeile, Ziehgriff und Zurück-Pfeil', async () => {
    await zeigeDetails(HP);
    const f = await oeffneCoverSuche();
    expect(menue()).toBeNull();
    expect(f).toHaveAttribute('data-cover-suche');
    const filter = within(f).getByRole('group', { name: 'Sprache' });
    const zeile = suchzeile();
    expect(filter.compareDocumentPosition(zeile) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(f.querySelector('[data-ziehgriff]')).not.toBeNull();
    expect(within(f).getByRole('button', { name: 'Zurück' })).toHaveAttribute('data-cover-suche-zurueck');
  });

  it.each(['ruecken', 'schnitt'])('[REQ-118/AK-1] Negativfall: im Bereich „%s“ wird „Cover online suchen“ nicht angeboten', async (b) => {
    await zeigeDetails(HP);
    fireEvent.click(bereich(b));
    const m = await screen.findByRole('menu', { name: 'Bild hinzufügen' }, W);
    expect(within(m).queryByRole('menuitem', { name: 'Cover online suchen' })).toBeNull();
  });
});

describe('REQ-118 Vorbelegung und automatischer Start', () => {
  it('[REQ-118/AK-2] Buch mit ISBN: Suchzeile „9783551551672“, Suche startet ohne Eingabe (mit Sprachauswahl)', async () => {
    const { suche } = await zeigeDetails(HP);
    await oeffneCoverSuche();
    expect(suchzeile().value).toBe(ISBN);
    await vi.waitFor(() => expect(suche.suchen).toHaveBeenCalledTimes(1), W);
    // Sprint 14 (AK-18): zusätzlich Titel/Autor als dritte Angabe; Suchtext und Sprache bleiben.
    expect(suche.suchen.mock.calls[0].slice(0, 2)).toEqual([ISBN, ['ger']]);
    // Mit Vorbelegung öffnet sich die Tastatur nicht (Auslegung).
    expect(document.activeElement).not.toBe(suchzeile());
  });

  it('[REQ-118/AK-2] Datenebene: ohne weitere Eingabe gehen Anfragen an DNB, Open Library und Google Books', async () => {
    const http = httpFake(dnbN(0), olN(0));
    const s = sucheMit((t, spr) => coverSucheMit(http).suchen(t, spr));
    await zeigeDetails(HP, { suche: s });
    await oeffneCoverSuche();
    await vi.waitFor(() => expect(http.text).toHaveBeenCalledTimes(3), W);
    const urls = http.text.mock.calls.map((c) => c[0] as string);
    expect(urls.some((u) => u.includes('dnb.de'))).toBe(true);
    expect(urls.some((u) => u.includes('openlibrary.org'))).toBe(true);
    expect(urls.some((u) => u.includes('googleapis.com'))).toBe(true);
  });

  it.each([
    [FW, 'Fourth Wing Rebecca Yarros'],
    [FW_OHNE, 'Fourth Wing'],
  ])('[REQ-118/AK-3] Buch ohne ISBN: Suchzeile „%#“ aus Titel (+ Autor), Suche startet automatisch', async (buch, soll) => {
    const { suche } = await zeigeDetails(buch);
    await oeffneCoverSuche();
    expect(suchzeile().value).toBe(soll);
    await vi.waitFor(() => expect(suche.suchen).toHaveBeenCalledWith(soll, ['ger']), W);
    expect(suche.suchen).toHaveBeenCalledTimes(1);
  });
});

describe('REQ-118 Erneut suchen', () => {
  it('[REQ-118/AK-4] Text ändern sucht nicht; Such-Taste sucht mit „Onyx Storm“ neu, Raster zeigt nur neue Ergebnisse', async () => {
    const suche = sucheMit(async (t) =>
      t === 'Onyx Storm' ? [tr('dnb', 'N1', bildUrl('N1')), tr('openlibrary', 'N2', bildUrl('N2'))] : [tr('dnb', 'A1', bildUrl('A1')), tr('openlibrary', 'A2', bildUrl('A2')), tr('dnb', 'A3', bildUrl('A3'))],
    );
    await zeigeDetails(HP, { suche });
    await oeffneCoverSuche();
    await vi.waitFor(() => expect(kacheln()).toHaveLength(3), W);
    eintippen('Onyx');
    eintippen('Onyx Storm');
    await warte(40);
    expect(suche.suchen).toHaveBeenCalledTimes(1);
    await suchTaste();
    await vi.waitFor(() => expect(suche.suchen).toHaveBeenCalledTimes(2), W);
    expect(suche.suchen).toHaveBeenLastCalledWith('Onyx Storm', ['ger']);
    await vi.waitFor(() => expect(kacheln().map((k) => k.querySelector('img')!.getAttribute('src'))).toEqual([bildUrl('N1'), bildUrl('N2')]), W);
  });

  it('[REQ-118/AK-4] Datenebene: neue Anfragen mit „Onyx Storm“ an beide Quellen', async () => {
    const http = httpFake(dnbN(0), olN(0));
    await coverSucheMit(http).suchen('Onyx Storm', ['ger']);
    const urls = http.text.mock.calls.map((c) => decodeURIComponent(c[0] as string).replace(/\+/g, ' '));
    expect(urls.filter((u) => u.includes('dnb.de') && u.includes('Onyx') && u.includes('Storm'))).toHaveLength(1);
    expect(urls.filter((u) => u.includes('openlibrary') && u.includes('Onyx Storm'))).toHaveLength(1);
  });

  it('[REQ-118/AK-4] Negativfall: Such-Taste bei leerer bzw. nur Leerzeichen enthaltender Suchzeile tut nichts', async () => {
    const suche = sucheMit(async () => [tr('dnb', 'A1', bildUrl('A1'))]);
    await zeigeDetails(HP, { suche });
    await oeffneCoverSuche();
    await vi.waitFor(() => expect(kacheln()).toHaveLength(1), W);
    eintippen('   ');
    await suchTaste();
    expect(suche.suchen).toHaveBeenCalledTimes(1);
    expect(kacheln()).toHaveLength(1);
  });
});

describe('REQ-118 Ergebnis (Datenebene coverSucheMit)', () => {
  it('[REQ-118/AK-5] DNB D1–D10 (D2 ohne Cover), Open Library O1–O10 → genau 15: D1,O1,D3,O2,…,D9; D2 fehlt', async () => {
    const t = await coverSucheMit(httpFake(dnbN(10, [2]), olN(10))).suchen('Harry Potter', ['ger']);
    expect(titel(t)).toEqual(['D1', 'O1', 'D3', 'O2', 'D4', 'O3', 'D5', 'O4', 'D6', 'O5', 'D7', 'O6', 'D8', 'O7', 'D9']);
    expect(titel(t)).not.toContain('D2');
    t.forEach((x) => expect(x.angaben.cover).toMatch(/^data:image\//));
  });

  it('[REQ-118/AK-5] Cover-Adresse vorhanden, Bild aber nicht ladbar: Treffer entfällt ebenfalls', async () => {
    // je Cover eine eigene Bilddatei (sonst wären sie byteidentisch und damit Duplikate, REQ-130)
    const http = httpFake(dnbN(3), olN(3), (u) => (u.includes(isbn13(1)) || u.includes('/1002-') ? null : bildUrl(encodeURIComponent(u))));
    const t = await coverSucheMit(http).suchen('Harry Potter', ['ger']);
    expect(titel(t)).toEqual(['D2', 'O1', 'D3', 'O3']);
  });

  it('[REQ-118/AK-5] Grenzfall: mehr als 15 Cover verfügbar → höchstens 15', async () => {
    const t = await coverSucheMit(httpFake(dnbN(20), olN(20))).suchen('Harry Potter', ['ger']);
    expect(t).toHaveLength(15);
  });

  it('[REQ-118/AK-6] DNB D1–D2, Open Library O1–O4 → D1,O1,D2,O2,O3,O4', async () => {
    const t = await coverSucheMit(httpFake(dnbN(2), olN(4))).suchen('Fourth Wing', ['ger']);
    expect(titel(t)).toEqual(['D1', 'O1', 'D2', 'O2', 'O3', 'O4']);
  });

  it('[REQ-118/AK-6] umgekehrt: Open Library ohne Cover, DNB füllt auf', async () => {
    const t = await coverSucheMit(httpFake(dnbN(4), olN(3, [1, 2, 3]))).suchen('Fourth Wing', ['ger']);
    expect(titel(t)).toEqual(['D1', 'D2', 'D3', 'D4']);
  });

  it('[REQ-118/AK-6] gleiche ISBN in beiden Quellen: Treffer werden nicht zusammengeführt', async () => {
    const dnb = dnbXml([dnbRecord('Gleich', ISBN)]);
    const ol = JSON.stringify({ docs: [{ title: 'Gleich', isbn: [ISBN], cover_i: 7, language: ['ger'] }] });
    const t = await coverSucheMit(httpFake(dnb, ol)).suchen(ISBN, ['ger']);
    expect(t.map((x) => x.quelle)).toEqual(['dnb', 'openlibrary']);
  });
});

describe('REQ-118 Raster', () => {
  it('[REQ-118/AK-7] 15 Cover: 3 Spalten (5 Zeilen), zeilenweise in Lieferreihenfolge, scrollbar; ohne bestimmbares Format unter jedem Cover nur die Quelle', async () => {
    const liste = Array.from({ length: 15 }, (_, i) =>
      tr(i % 2 ? 'openlibrary' : 'dnb', `Titel ${i + 1}`, bildUrl(`K${i + 1}`), { vorname: 'Autor', nachname: `${i + 1}` }),
    );
    await zeigeDetails(HP, { suche: sucheMit(async () => liste) });
    const f = await oeffneCoverSuche();
    await vi.waitFor(() => expect(kacheln()).toHaveLength(15), W);
    const raster = f.querySelector<HTMLElement>('[data-cover-treffer-raster]')!;
    expect(raster).toHaveAttribute('role', 'list');
    expect(raster).toHaveAttribute('aria-label', 'Gefundene Cover');
    expect(raster.style.display).toBe('grid');
    expect(raster.style.gridTemplateColumns.replace(/\s+/g, '')).toMatch(/^repeat\(3,/);
    expect(Math.ceil(kacheln().length / 3)).toBe(5);
    expect(raster.parentElement!.style.overflowY).toBe('auto');
    expect(suchzeile().compareDocumentPosition(raster) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    kacheln().forEach((k, i) => {
      expect(k.parentElement).toBe(raster);
      expect(k.querySelector('img[data-treffer-cover]')!.getAttribute('src')).toBe(bildUrl(`K${i + 1}`));
      const q = k.querySelector<HTMLElement>('[data-treffer-quelle]')!;
      // Sprint 14 (AK-7/AK-23): Quelle als „DNB“ bzw. „Open Library“, ohne Format nur die Quelle, kein Icon.
      expect(q.textContent).toBe(i % 2 ? 'Open Library' : 'DNB');
      expect(k.querySelectorAll('svg')).toHaveLength(0);
      expect(k.querySelectorAll('img')).toHaveLength(1);
      expect(k.querySelector('img')!.compareDocumentPosition(q) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(k.getAttribute('data-quelle')).toBe(i % 2 ? 'openlibrary' : 'dnb');
      expect(k.textContent).not.toContain(`Titel ${i + 1}`);
      expect(k.textContent).not.toContain(`Autor ${i + 1}`);
      expect(k.textContent!.trim()).toBe(q.textContent);
    });
  });
});

describe('REQ-118 Übernahme in den Buchdetails', () => {
  it('[REQ-118/AK-8] Cover B ersetzt A, auf 12,0 : 19,0 zugeschnitten, gespeichert; Fenster zu; nach Neustart weiterhin B', async () => {
    const buch: Buch = { id: '11800000-0000-4000-8000-000000000008', titel: 'Momo', status: 'ungelesen', format: 'print', unterformat: 'taschenbuch' };
    const s = speicherFake({ [`${buch.id}|cover`]: A });
    const repo = repoFake([buch]);
    const suche = sucheMit(async () => [tr('dnb', 'B', B)]);
    await zeigeDetails(buch, { s, repo, suche });
    await vi.waitFor(() => expect(coverImDetail()).toBe(A), W);
    await oeffneCoverSuche();
    await vi.waitFor(() => expect(kacheln()).toHaveLength(1), W);
    await tippe(kacheln()[0]);
    await vi.waitFor(() => expect(fenster()).toBeNull(), W);
    const soll = `${B}|${TB}`;
    await vi.waitFor(() => expect(s.daten.get(`${buch.id}|cover`)).toBe(soll), W);
    const [, v] = s.daten.get(`${buch.id}|cover`)!.split('|');
    expect(Number(v)).toBeCloseTo(12 / 19, 6);
    await vi.waitFor(() => expect(coverImDetail()).toBe(soll), W);
    expect(details()).not.toBeNull();
    // Neustart: neue Instanz der Buchdetails auf demselben Speicher.
    cleanup();
    await zeigeDetails(buch, { s, repo });
    await vi.waitFor(() => expect(coverImDetail()).toBe(soll), W);
  });

  it('[REQ-118/AK-8] ohne vorhandenes Cover: B wird als Frontcover übernommen', async () => {
    const s = speicherFake();
    await zeigeDetails(FW, { s, suche: sucheMit(async () => [tr('openlibrary', 'B', B)]) });
    await oeffneCoverSuche();
    await vi.waitFor(() => expect(kacheln()).toHaveLength(1), W);
    await tippe(kacheln()[0]);
    await vi.waitFor(() => expect(s.daten.get(`${FW.id}|cover`)).toMatch(new RegExp(`^${B}\\|`)), W);
  });

  it('[REQ-118/AK-9] nur das Frontcover ändert sich: Titel, Autor, ISBN, Seiten, Status, Rücken und Schnitt unverändert', async () => {
    const s = speicherFake({ [`${VOLL.id}|ruecken`]: RUECKEN, [`${VOLL.id}|schnitt`]: SCHNITT });
    const repo = repoFake([VOLL]);
    const treffer = tr('dnb', 'Ganz anderer Titel', B, { vorname: 'Jemand', nachname: 'Anderes', isbn: '9780000000002', seitenanzahl: 12, verlag: 'X' });
    await zeigeDetails(VOLL, { s, repo, suche: sucheMit(async () => [treffer]) });
    const vorher = structuredClone(repo.daten.get(VOLL.id));
    await oeffneCoverSuche();
    await vi.waitFor(() => expect(kacheln()).toHaveLength(1), W);
    await tippe(kacheln()[0]);
    await vi.waitFor(() => expect(s.daten.get(`${VOLL.id}|cover`)).toMatch(new RegExp(`^${B}\\|`)), W);
    await warte(50);
    expect(repo.daten.get(VOLL.id)).toEqual(vorher);
    expect(s.daten.get(`${VOLL.id}|ruecken`)).toBe(RUECKEN);
    expect(s.daten.get(`${VOLL.id}|schnitt`)).toBe(SCHNITT);
    expect(s.put.mock.calls.every((c) => c[1] === 'cover')).toBe(true);
  });
});

describe('REQ-118 Kein Ergebnis', () => {
  it('[REQ-118/AK-10] keine Treffer: Fenster offen, Suchtext bleibt, Hinweis „Kein Cover gefunden“', async () => {
    await zeigeDetails(HP, { suche: sucheMit(async () => []) });
    await oeffneCoverSuche();
    await vi.waitFor(() => expect(hinweis()?.textContent).toBe('Kein Cover gefunden'), W);
    expect(hinweis()).toHaveAttribute('role', 'status');
    expect(fenster()).not.toBeNull();
    expect(suchzeile().value).toBe(ISBN);
    expect(kacheln()).toHaveLength(0);
  });

  it('[REQ-118/AK-10] nur Treffer ohne Cover (UI): Hinweis „Kein Cover gefunden“, keine Kachel', async () => {
    await zeigeDetails(HP, { suche: sucheMit(async () => [tr('dnb', 'D1'), tr('openlibrary', 'O1')]) });
    await oeffneCoverSuche();
    await vi.waitFor(() => expect(hinweis()?.textContent).toBe('Kein Cover gefunden'), W);
    expect(kacheln()).toHaveLength(0);
    expect(suchzeile().value).toBe(ISBN);
  });

  it('[REQ-118/AK-10] nur Treffer ohne Cover (Datenebene): leere Liste', async () => {
    const t = await coverSucheMit(httpFake(dnbN(3, [1, 2, 3]), olN(3, [1, 2, 3]))).suchen('Harry Potter', ['ger']);
    expect(t).toEqual([]);
  });

  it('[REQ-118/AK-10] Hinweis bleibt stehen (nicht nur kurz) und das Fenster schließt nicht von selbst', async () => {
    await zeigeDetails(HP, { suche: sucheMit(async () => []) });
    await oeffneCoverSuche();
    await vi.waitFor(() => expect(hinweis()).not.toBeNull(), W);
    await warte(3200);
    expect(fenster()).not.toBeNull();
    expect(hinweis()?.textContent).toBe('Kein Cover gefunden');
  });

  it('[REQ-118/AK-11] keine Internetverbindung: Fenster offen, Hinweis „Keine Internetverbindung“, Frontcover unverändert', async () => {
    const buch = { ...HP, id: '11800000-0000-4000-8000-000000000011' };
    const s = speicherFake({ [`${buch.id}|cover`]: A });
    await zeigeDetails(buch, { s, suche: sucheMit(() => Promise.reject(new TypeError('Failed to fetch'))) });
    await oeffneCoverSuche();
    await vi.waitFor(() => expect(hinweis()?.textContent).toBe('Keine Internetverbindung'), W);
    expect(fenster()).not.toBeNull();
    expect(suchzeile().value).toBe(ISBN);
    expect(s.daten.get(`${buch.id}|cover`)).toBe(A);
    expect(s.put).not.toHaveBeenCalled();
  });

  it('[REQ-118/AK-11] Datenebene: beide Quellen nicht erreichbar → Fehler; nur eine → Cover der anderen', async () => {
    await expect(coverSucheMit(httpFake(null, null)).suchen('Harry Potter', ['ger'])).rejects.toBeTruthy();
    const t = await coverSucheMit(httpFake(null, olN(2))).suchen('Harry Potter', ['ger']);
    expect(titel(t)).toEqual(['O1', 'O2']);
  });
});

describe('REQ-118 Manueller Eintrag', () => {
  async function zeigeAnsicht(suche: SucheMock, s = speicherFake(), repo = repoFake([])) {
    render(<BuecherAnsicht repository={repo} bildspeicher={s} coverSuche={suche} einstellungRepository={new InMemoryEinstellungRepository()} />);
    await screen.findByRole('heading', { name: 'Deine Bücher' }, W);
    fireEvent.click(screen.getByRole('button', { name: 'Buch hinzufügen' }));
    const m = await screen.findByRole('menu', { name: 'Buch hinzufügen' }, W);
    fireEvent.click(within(m).getByRole('menuitem', { name: /Von Hand eintragen/ }));
    await screen.findByRole('dialog', { name: 'Manueller Eintrag' }, W);
    return { s, repo };
  }
  const blatt = () => screen.getByRole('dialog', { name: 'Manueller Eintrag' });
  const feld = (name: string) => within(blatt()).getByLabelText(new RegExp(`^\\s*${name}\\s*$`, 'i')) as HTMLInputElement;
  const gib = (name: string, w: string) => fireEvent.change(feld(name), { target: { value: w } });
  const coverFeld = () => document.querySelector<HTMLElement>('[data-cover-hinzufuegen]')!;
  async function oeffneAusBlatt() {
    fireEvent.click(coverFeld());
    const m = await screen.findByRole('menu', { name: 'Bild hinzufügen' }, W);
    await tippe(within(m).getByRole('menuitem', { name: 'Cover online suchen' }));
    await vi.waitFor(() => expect(fenster()).not.toBeNull(), W);
    await warte(30);
  }

  it('[REQ-118/AK-12] Titel „Iron Flame“ + Autor „Rebecca Yarros“: Suchzeile „Iron Flame Rebecca Yarros“, Autostart', async () => {
    const suche = sucheMit(async () => []);
    await zeigeAnsicht(suche);
    gib('Titel', 'Iron Flame');
    gib('Nachname', 'Rebecca Yarros');
    await oeffneAusBlatt();
    expect(suchzeile().value).toBe('Iron Flame Rebecca Yarros');
    await vi.waitFor(() => expect(suche.suchen).toHaveBeenCalledWith('Iron Flame Rebecca Yarros', ['ger']), W);
    expect(suche.suchen).toHaveBeenCalledTimes(1);
  });

  it('[REQ-118/AK-13] nichts eingetragen: Suchzeile leer, keine Anfrage, Tastatur offen', async () => {
    const suche = sucheMit(async () => []);
    await zeigeAnsicht(suche);
    await oeffneAusBlatt();
    expect(suchzeile().value).toBe('');
    await warte(100);
    expect(suche.suchen).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(suchzeile());
  });

  it('[REQ-118/AK-13] nur Leerzeichen im Titel gelten als nicht eingetragen: keine Anfrage', async () => {
    const suche = sucheMit(async () => []);
    await zeigeAnsicht(suche);
    gib('Titel', '   ');
    await oeffneAusBlatt();
    expect(suchzeile().value.trim()).toBe('');
    await warte(100);
    expect(suche.suchen).not.toHaveBeenCalled();
  });

  it('[REQ-118/AK-14] Cover antippen: Fenster zu, zugeschnittenes Cover im Feld, Titel bleibt, kein Buch angelegt; nach „Hinzufügen“ Frontcover', async () => {
    const suche = sucheMit(async () => [tr('openlibrary', 'Fremder Titel', B, { nachname: 'Fremd' })]);
    const { s, repo } = await zeigeAnsicht(suche);
    gib('Titel', 'Iron Flame');
    await oeffneAusBlatt();
    await vi.waitFor(() => expect(kacheln()).toHaveLength(1), W);
    await tippe(kacheln()[0]);
    await vi.waitFor(() => expect(fenster()).toBeNull(), W);
    const soll = `${B}|${TB}`;
    await vi.waitFor(() => expect(coverFeld().querySelector('img')?.getAttribute('src')).toBe(soll), W);
    expect(feld('Titel').value).toBe('Iron Flame');
    expect(feld('Nachname').value).toBe('');
    expect(repo.save).not.toHaveBeenCalled();
    expect(s.put).not.toHaveBeenCalled();
    if (feld('Seiten').value === '') gib('Seiten', '100');
    await act(async () => {
      fireEvent.click(within(blatt()).getByRole('button', { name: 'Hinzufügen' }));
      await new Promise((r) => setTimeout(r, 40));
    });
    await vi.waitFor(() => expect(repo.daten.size).toBe(1), W);
    const neu = [...repo.daten.values()][0];
    expect(neu.titel).toBe('Iron Flame');
    await vi.waitFor(() => expect(s.daten.get(`${neu.id}|cover`)).toBe(soll), W);
  });

  it('[REQ-118/AK-14] ein bereits vorgemerktes Bild wird ersetzt', async () => {
    const B2 = bildUrl('COVER_B2');
    let n = 0;
    const suche = sucheMit(async () => [tr('dnb', 'X', n++ === 0 ? B : B2)]);
    await zeigeAnsicht(suche);
    gib('Titel', 'Iron Flame');
    await oeffneAusBlatt();
    await vi.waitFor(() => expect(kacheln()).toHaveLength(1), W);
    await tippe(kacheln()[0]);
    await vi.waitFor(() => expect(coverFeld().querySelector('img')?.getAttribute('src')).toBe(`${B}|${TB}`), W);
    await oeffneAusBlatt();
    await vi.waitFor(() => expect(kacheln()).toHaveLength(1), W);
    await tippe(kacheln()[0]);
    await vi.waitFor(() => expect(coverFeld().querySelector('img')?.getAttribute('src')).toBe(`${B2}|${TB}`), W);
  });
});

describe('REQ-118 Schließen ohne Auswahl', () => {
  const wege: [string, () => Promise<void>][] = [
    ['Zurück-Pfeil', async () => tippe(within(fenster()!).getByRole('button', { name: 'Zurück' }))],
    ['Android-Zurück-Taste', androidZurueck],
    ['Herunterziehen am Ziehgriff', zieheRunter],
  ];
  it.each(wege)('[REQ-118/AK-15] %s: Buchdetails wieder sichtbar, Frontcover unverändert', async (_n, schliessen) => {
    const buch = { ...HP, id: '11800000-0000-4000-8000-000000000015' };
    const s = speicherFake({ [`${buch.id}|cover`]: A });
    const repo = repoFake([buch]);
    await zeigeDetails(buch, { s, repo, suche: sucheMit(async () => [tr('dnb', 'B', B)]) });
    await oeffneCoverSuche();
    await vi.waitFor(() => expect(kacheln()).toHaveLength(1), W);
    await schliessen();
    await vi.waitFor(() => expect(fenster()).toBeNull(), W);
    expect(details()).not.toBeNull();
    expect(s.daten.get(`${buch.id}|cover`)).toBe(A);
    expect(s.put).not.toHaveBeenCalled();
    expect(repo.save).not.toHaveBeenCalled();
    expect(coverImDetail()).toBe(A);
  });

  it('[REQ-118/AK-15] Manueller Eintrag: Zurück-Pfeil schließt nur das Fenster, eingetragene Angaben bleiben', async () => {
    render(<BuecherAnsicht repository={repoFake([])} bildspeicher={speicherFake()} coverSuche={sucheMit(async () => [tr('dnb', 'B', B)])} einstellungRepository={new InMemoryEinstellungRepository()} />);
    await screen.findByRole('heading', { name: 'Deine Bücher' }, W);
    fireEvent.click(screen.getByRole('button', { name: 'Buch hinzufügen' }));
    fireEvent.click(within(await screen.findByRole('menu', { name: 'Buch hinzufügen' }, W)).getByRole('menuitem', { name: /Von Hand eintragen/ }));
    const blatt = await screen.findByRole('dialog', { name: 'Manueller Eintrag' }, W);
    fireEvent.change(within(blatt).getByLabelText(/^\s*Titel\s*$/i), { target: { value: 'Iron Flame' } });
    fireEvent.click(document.querySelector('[data-cover-hinzufuegen]')!);
    await tippe(within(await screen.findByRole('menu', { name: 'Bild hinzufügen' }, W)).getByRole('menuitem', { name: 'Cover online suchen' }));
    await vi.waitFor(() => expect(kacheln()).toHaveLength(1), W);
    await tippe(within(fenster()!).getByRole('button', { name: 'Zurück' }));
    await vi.waitFor(() => expect(fenster()).toBeNull(), W);
    const b = screen.getByRole('dialog', { name: 'Manueller Eintrag' });
    expect((within(b).getByLabelText(/^\s*Titel\s*$/i) as HTMLInputElement).value).toBe('Iron Flame');
    expect(document.querySelector('[data-cover-hinzufuegen] img')).toBeNull();
  });
});

describe('REQ-118 Datenschutz', () => {
  it('[REQ-118/AK-16] jede Anfrage enthält außer Suchtext, Titel/Autor dieses Buches, Sprache und gelieferten Kennungen keine Angaben des Nutzers/seiner Bücher', async () => {
    // Sprint 14: Zusatzsuche nach Titel/Autor (AK-18) und Nachladen der Ausgaben (AK-19) sind erlaubt.
    const ol = (u: string) =>
      u.includes('/editions.json')
        ? JSON.stringify({ entries: [{ key: '/books/OL77M', covers: [77], languages: [{ key: '/languages/ger' }] }] })
        : JSON.stringify({ docs: [{ key: '/works/OL7W', title: 'Treffer', isbn: [ISBN], cover_i: 42, cover_edition_key: 'OL42M', language: ['ger'] }] });
    const http = {
      text: vi.fn(async (u: string) => (u.includes('dnb.de') ? { status: 200, text: dnbXml([dnbRecord('Treffer', ISBN)]) } : { status: 200, text: ol(u) })),
      bild: vi.fn(async (u: string) => bildUrl(encodeURIComponent(u))),
    };
    const geheim: Buch = { ...HP, id: '11800000-0000-4000-8000-000000000016', titel: 'Geheimes Tagebuch', vorname: 'Privatperson', nachname: 'Xaver', verlag: 'Hausverlag Zett', seitenanzahl: 4711, rezension: 'Streng vertraulich' };
    const anderes: Buch = { id: '11800000-0000-4000-8000-000000000017', titel: 'Fremdes Notizbuch', vorname: 'Nachbarin', nachname: 'Ypsilon', isbn: '9783000000019', status: 'gelesen' };
    await zeigeDetails(geheim, { suche: coverSucheMit(http) as unknown as SucheMock, repo: repoFake([geheim, anderes]) });
    await oeffneCoverSuche();
    await vi.waitFor(() => expect(kacheln().length).toBeGreaterThan(0), W);
    const textUrls = http.text.mock.calls.map((c) => decodeURIComponent(c[0] as string).replace(/\+/g, ' '));
    const urls = [...textUrls, ...http.bild.mock.calls.map((c) => decodeURIComponent(c[0] as string))];
    expect(textUrls.length).toBeGreaterThanOrEqual(4);
    for (const u of urls) {
      for (const verboten of ['Hausverlag', 'Zett', '4711', 'vertraulich', geheim.id, anderes.id, 'Fremdes', 'Notizbuch', 'Ypsilon', '9783000000019']) expect(u).not.toContain(verboten);
    }
    // Suchanfragen: ISBN bzw. Titel/Autor dieses Buches, jeweils mit Sprache; Nachladen nur mit der Werk-Kennung
    for (const u of textUrls) {
      if (u.includes('/editions.json')) {
        expect(new URL(u).pathname).toBe('/works/OL7W/editions.json');
        continue;
      }
      expect(u.includes(ISBN) || ["Geheimes", "Tagebuch", "Privatperson", "Xaver"].every((w) => u.includes(w)), u).toBe(true);
      // Google Books erwartet ISO 639-1 („de“), DNB/Open Library MARC („ger“)
      if (u.includes('googleapis.com')) expect(u).toMatch(/[?&]langRestrict=de(&|$)/);
      else expect(u).toMatch(/ger/);
    }
  });
});

describe('REQ-118 Verweigerter Kamera-/Galeriezugriff', () => {
  it('[REQ-118/AK-17] Kamera und Galerie werfen (verweigert): „Cover online suchen“ übernimmt trotzdem das Cover', async () => {
    const q: Bildquelle = { scannen: vi.fn(() => Promise.reject(new Error('Permission denied'))), galerie: vi.fn(() => Promise.reject(new Error('Permission denied'))) };
    const s = speicherFake();
    await zeigeDetails(FW, { s, q, suche: sucheMit(async () => [tr('dnb', 'B', B)]) });
    await oeffneCoverSuche();
    await vi.waitFor(() => expect(kacheln()).toHaveLength(1), W);
    await tippe(kacheln()[0]);
    await vi.waitFor(() => expect(s.daten.get(`${FW.id}|cover`)).toMatch(new RegExp(`^${B}\\|`)), W);
    expect(q.scannen).not.toHaveBeenCalled();
    expect(q.galerie).not.toHaveBeenCalled();
  });
});

// =============================================================================================================
// Sprint 14 (Fassung 2026-11-30): AK-18 bis AK-23 – ISBN- und Titel-Suche, alle Ausgaben, ohne Sprachangabe hinten,
// Duplikate, „Mehr laden“, Beschriftung „<Format> · <Quelle>“.
// Schnittstellen laut Entwickler: coverSucheMit(http).suchen(text, sprachen?, zusatz?), .starten(...).naechste(15)
// → { treffer, weitere }; Schaltfläche [data-cover-mehr-laden] „Mehr laden“; Open Library editions.json je Werk.
// =============================================================================================================
type Route = (url: string) => string | null | undefined;
/** HttpClient-Fake mit Routing je Adresse; null = nicht erreichbar, undefined = 404. */
function httpRoute(route: Route) {
  return {
    text: vi.fn(async (url: string) => {
      const t = route(url);
      if (t === null) throw new TypeError('offline');
      return t === undefined ? { status: 404, text: '' } : { status: 200, text: t };
    }),
    bild: vi.fn(async (url: string) => bildUrl(encodeURIComponent(url))),
  };
}
const textUrls = (h: ReturnType<typeof httpRoute>) => h.text.mock.calls.map((c) => decodeURIComponent(c[0] as string).replace(/\+/g, ' '));
const istDnb = (u: string) => u.includes('dnb.de');
const istOlSuche = (u: string) => u.includes('openlibrary.org/search.json');
const istOlAusgaben = (u: string) => /openlibrary\.org\/works\/OL\d+W\/editions\.json/.test(u);
/** DNB-Datensatz mit optionaler IDN (001), Sprache, Einband (020 $c) und Höhe (300 $c). */
const dnbSatz = (o: { titel: string; isbn?: string; idn?: string; sprache?: string | null; einband?: string; hoehe?: string }) => `
      <record xmlns="http://www.loc.gov/MARC21/slim" type="Bibliographic">
        ${o.idn ? `<controlfield tag="001">${o.idn}</controlfield>` : ''}
        ${o.isbn ? `<datafield tag="020" ind1=" " ind2=" "><subfield code="a">${o.isbn}</subfield>${o.einband ? `<subfield code="c">${o.einband}</subfield>` : ''}</datafield>` : ''}
        ${o.sprache === null ? '' : `<datafield tag="041" ind1=" " ind2=" "><subfield code="a">${o.sprache ?? 'ger'}</subfield></datafield>`}
        <datafield tag="245" ind1="1" ind2="0"><subfield code="a">${o.titel}</subfield></datafield>
        ${o.hoehe ? `<datafield tag="300" ind1=" " ind2=" "><subfield code="a">300 Seiten</subfield><subfield code="c">${o.hoehe}</subfield></datafield>` : ''}
      </record>`;
/** Open-Library-Suchdokument. */
const olDok = (o: { titel: string; cover?: number; werk?: string; ausgabe?: string; sprache?: string[] | null }) => ({
  title: o.titel,
  ...(o.cover !== undefined ? { cover_i: o.cover } : {}),
  ...(o.werk ? { key: o.werk } : {}),
  ...(o.ausgabe ? { cover_edition_key: o.ausgabe } : {}),
  ...(o.sprache === null ? {} : { language: o.sprache ?? ['ger'] }),
});
const olSuche = (docs: object[]) => JSON.stringify({ numFound: docs.length, docs });
/** Ausgaben eines Werks (editions.json). */
const olAusgabe = (o: { nr: number; cover?: number; sprache?: string | null; format?: string; titel?: string }) => ({
  key: `/books/OL${o.nr}M`,
  title: o.titel ?? `E${o.nr}`,
  ...(o.cover !== undefined ? { covers: [o.cover] } : {}),
  ...(o.sprache === null ? {} : { languages: [{ key: `/languages/${o.sprache ?? 'ger'}` }] }),
  ...(o.format ? { physical_format: o.format } : {}),
});
const olAusgaben = (entries: object[]) => JSON.stringify({ size: entries.length, entries });
/** Cover-Kennung (Open Library: Cover-ID; DNB: ISBN) aus der geladenen Bildadresse. */
const kennung = (t: Treffer) => {
  const u = decodeURIComponent((t.angaben.cover ?? '').replace('data:image/png;base64,', ''));
  return /\/b\/id\/(\d+)-/.exec(u)?.[1] ?? /isbn=(\d+)/.exec(u)?.[1] ?? u;
};
const olCoverIds = (t: Treffer[]) => t.filter((x) => x.quelle === 'openlibrary').map(kennung);

/** ISBN im Manuellen Eintrag über die Zeile „ISBN“ und ihr Blatt eintragen (REQ-060/REQ-063). */
async function isbnEintragen(blatt: HTMLElement) {
  await tippe(blatt.querySelector('[data-ausgabe-zeile="isbn"]')!);
  const feld = await vi.waitFor(() => {
    const e = document.querySelector<HTMLInputElement>('[data-blatt-feld="isbn"]');
    expect(e).not.toBeNull();
    return e!;
  }, W);
  fireEvent.change(feld, { target: { value: ISBN } });
  await tippe(document.querySelector('[data-blatt-sichern="isbn"]')!);
  await vi.waitFor(() => expect(document.querySelector('[data-blatt-feld="isbn"]')).toBeNull(), W);
}

describe('REQ-118 Sprint 14: ISBN und zusätzlich Titel/Autor (AK-18)', () => {
  const leer = () => httpRoute((u) => (istDnb(u) ? dnbXml([]) : olSuche([])));
  const HP_TITEL = 'Harry Potter und der Stein der Weisen';
  const woerter = (u: string, ...w: string[]) => w.every((x) => u.includes(x));
  const istGoogle = (u: string) => u.includes('googleapis.com/books/v1/volumes');

  it('[REQ-118/AK-18] Buchdetails, Buch mit ISBN, Titel und Autor: an alle drei Quellen ISBN-Anfrage und zusätzlich Titel + Autor', async () => {
    const http = leer();
    await zeigeDetails(HP, { suche: coverSucheMit(http) as unknown as SucheMock });
    await oeffneCoverSuche();
    await vi.waitFor(() => expect(http.text.mock.calls.length).toBeGreaterThanOrEqual(6), W);
    await warte(50);
    const u = textUrls(http);
    const dnb = u.filter(istDnb);
    const ol = u.filter(istOlSuche);
    const g = u.filter(istGoogle);
    expect(dnb.filter((x) => x.includes(ISBN))).toHaveLength(1);
    expect(ol.filter((x) => x.includes(ISBN))).toHaveLength(1);
    expect(g.filter((x) => x.includes(ISBN))).toHaveLength(1);
    expect(dnb.filter((x) => woerter(x, 'Harry', 'Potter', 'Weisen', 'Rowling'))).toHaveLength(1);
    expect(ol.filter((x) => woerter(x, 'Harry', 'Potter', 'Weisen', 'Rowling'))).toHaveLength(1);
    expect(g.filter((x) => woerter(x, 'Harry', 'Potter', 'Weisen', 'Rowling'))).toHaveLength(1);
    expect(u).toHaveLength(6);
  });

  it('[REQ-118/AK-18] zweiter Durchlauf: dasselbe Buch ohne Autor → zusätzlich nur mit dem Titel', async () => {
    const http = leer();
    await zeigeDetails({ ...HP, vorname: undefined, nachname: undefined }, { suche: coverSucheMit(http) as unknown as SucheMock });
    await oeffneCoverSuche();
    await vi.waitFor(() => expect(http.text.mock.calls.length).toBeGreaterThanOrEqual(6), W);
    await warte(50);
    const u = textUrls(http);
    expect(u).toHaveLength(6);
    const titelAnfragen = u.filter((x) => !x.includes(ISBN));
    expect(titelAnfragen.filter(istDnb)).toHaveLength(1);
    expect(titelAnfragen.filter(istOlSuche)).toHaveLength(1);
    expect(titelAnfragen.filter(istGoogle)).toHaveLength(1);
    titelAnfragen.forEach((x) => {
      expect(woerter(x, 'Harry', 'Potter', 'Weisen')).toBe(true);
      expect(x).not.toContain('Rowling');
    });
  });

  it('[REQ-118/AK-18] dritter Durchlauf: Manueller Eintrag nur mit ISBN → nur Anfragen mit der ISBN', async () => {
    const http = leer();
    render(<BuecherAnsicht repository={repoFake([])} bildspeicher={speicherFake()} coverSuche={coverSucheMit(http)} einstellungRepository={new InMemoryEinstellungRepository()} />);
    await screen.findByRole('heading', { name: 'Deine Bücher' }, W);
    fireEvent.click(screen.getByRole('button', { name: 'Buch hinzufügen' }));
    const m = await screen.findByRole('menu', { name: 'Buch hinzufügen' }, W);
    fireEvent.click(within(m).getByRole('menuitem', { name: /Von Hand eintragen/ }));
    const blatt = await screen.findByRole('dialog', { name: 'Manueller Eintrag' }, W);
    await isbnEintragen(blatt);
    fireEvent.click(document.querySelector<HTMLElement>('[data-cover-hinzufuegen]')!);
    const menu = await screen.findByRole('menu', { name: 'Bild hinzufügen' }, W);
    await tippe(within(menu).getByRole('menuitem', { name: 'Cover online suchen' }));
    await vi.waitFor(() => expect(http.text.mock.calls.length).toBeGreaterThanOrEqual(3), W);
    await warte(80);
    const u = textUrls(http);
    expect(u).toHaveLength(3);
    expect(u.filter(istDnb)).toHaveLength(1);
    expect(u.filter(istOlSuche)).toHaveLength(1);
    expect(u.filter(istGoogle)).toHaveLength(1);
    u.forEach((x) => expect(x).toContain(ISBN));
  });

  it('[REQ-118/AK-18] Manueller Eintrag mit ISBN, Titel „Iron Flame“ und Autor: ISBN- und zusätzlich Titel/Autor-Anfragen', async () => {
    const http = leer();
    render(<BuecherAnsicht repository={repoFake([])} bildspeicher={speicherFake()} coverSuche={coverSucheMit(http)} einstellungRepository={new InMemoryEinstellungRepository()} />);
    await screen.findByRole('heading', { name: 'Deine Bücher' }, W);
    fireEvent.click(screen.getByRole('button', { name: 'Buch hinzufügen' }));
    const m = await screen.findByRole('menu', { name: 'Buch hinzufügen' }, W);
    fireEvent.click(within(m).getByRole('menuitem', { name: /Von Hand eintragen/ }));
    const blatt = await screen.findByRole('dialog', { name: 'Manueller Eintrag' }, W);
    await isbnEintragen(blatt);
    fireEvent.change(within(blatt).getByLabelText(/^\s*Titel\s*$/i), { target: { value: 'Iron Flame' } });
    fireEvent.change(within(blatt).getByLabelText(/^\s*Nachname\s*$/i), { target: { value: 'Rebecca Yarros' } });
    fireEvent.click(document.querySelector<HTMLElement>('[data-cover-hinzufuegen]')!);
    const menu = await screen.findByRole('menu', { name: 'Bild hinzufügen' }, W);
    await tippe(within(menu).getByRole('menuitem', { name: 'Cover online suchen' }));
    await vi.waitFor(() => expect(http.text.mock.calls.length).toBeGreaterThanOrEqual(6), W);
    await warte(50);
    const u = textUrls(http);
    expect(u).toHaveLength(6);
    expect(u.filter((x) => woerter(x, 'Iron', 'Flame', 'Yarros'))).toHaveLength(3);
    expect(u.filter((x) => x.includes(ISBN))).toHaveLength(3);
  });

  it('[REQ-118/AK-18] Negativfall: Suchtext ist keine ISBN → keine Zusatzsuche (je Quelle genau eine Anfrage)', async () => {
    const http = leer();
    await coverSucheMit(http).suchen('Onyx Storm', ['ger'], { titel: HP_TITEL, autor: 'J. K. Rowling' });
    const u = textUrls(http);
    expect(u).toHaveLength(3);
    u.forEach((x) => expect(x).not.toContain('Potter'));
  });

  it('[REQ-118/AK-18] ISBN mit Bindestrichen und Leerzeichen gilt als ISBN (Auslegung) → Zusatzsuche', async () => {
    const http = leer();
    await coverSucheMit(http).suchen('978-3-551-55167 2', ['ger'], { titel: HP_TITEL });
    const u = textUrls(http);
    expect(u.filter((x) => x.includes(ISBN))).toHaveLength(3);
    expect(u.filter((x) => woerter(x, 'Harry', 'Potter'))).toHaveLength(3);
  });

  it('[REQ-118/AK-18] Reihenfolge: innerhalb einer Quelle zuerst Treffer der ISBN-Suche, dann der Titel-Suche (Auslegung)', async () => {
    const http = httpRoute((u) => {
      const d = decodeURIComponent(u);
      if (istDnb(u)) return dnbXml(d.includes(ISBN) ? [dnbSatz({ titel: 'DI', isbn: isbn13(1), idn: '1' })] : [dnbSatz({ titel: 'DT', isbn: isbn13(2), idn: '2' })]);
      if (istOlSuche(u)) return olSuche(d.includes(ISBN) ? [olDok({ titel: 'OI', cover: 1 })] : [olDok({ titel: 'OT', cover: 2 })]);
      return undefined;
    });
    const t = await coverSucheMit(http).suchen(ISBN, ['ger'], { titel: HP_TITEL, autor: 'J. K. Rowling' });
    expect(titel(t)).toEqual(['DI', 'OI', 'DT', 'OT']);
  });
});

describe('REQ-118 Sprint 14: alle Ausgaben des Werks bei Open Library (AK-19)', () => {
  /** ISBN-Suche liefert Ausgabe des Werks W (OL1W); W hat `n` Ausgaben mit Cover 501.. in der gewählten Sprache. */
  const welt = (n: number, dnb: string = dnbXml([])) =>
    httpRoute((u) => {
      if (istDnb(u)) return dnb;
      if (istOlSuche(u)) return olSuche([olDok({ titel: 'W', cover: 500, werk: '/works/OL1W', ausgabe: 'OL500M' })]);
      if (istOlAusgaben(u)) return olAusgaben(Array.from({ length: n }, (_, i) => olAusgabe({ nr: 501 + i, cover: 501 + i })));
      return undefined;
    });

  it('[REQ-118/AK-19] W hat fünf Ausgaben mit Cover: alle fünf Cover unter den Treffern von Open Library', async () => {
    const http = welt(5);
    const t = await coverSucheMit(http).suchen(ISBN, ['ger']);
    const ids = olCoverIds(t);
    for (const id of ['501', '502', '503', '504', '505']) expect(ids).toContain(id);
    expect(textUrls(http).filter(istOlAusgaben)).toHaveLength(1);
  });

  it('[REQ-118/AK-19] UI: aus den Buchdetails erscheinen die Cover aller fünf Ausgaben im Raster', async () => {
    const http = welt(5);
    await zeigeDetails(HP, { suche: coverSucheMit(http) as unknown as SucheMock });
    await oeffneCoverSuche();
    await vi.waitFor(() => expect(kacheln().length).toBeGreaterThanOrEqual(5), W);
    const srcs = kacheln().map((k) => decodeURIComponent(k.querySelector('img')!.getAttribute('src')!));
    for (const id of [501, 502, 503, 504, 505]) expect(srcs.some((s) => s.includes(`/b/id/${id}-`))).toBe(true);
  });

  it('[REQ-118/AK-19] Ausgaben ohne Cover bzw. in nicht gewählter Sprache entfallen', async () => {
    const http = httpRoute((u) => {
      if (istDnb(u)) return dnbXml([]);
      if (istOlSuche(u)) return olSuche([olDok({ titel: 'W', cover: 500, werk: '/works/OL1W' })]);
      if (istOlAusgaben(u)) return olAusgaben([olAusgabe({ nr: 1, cover: 601 }), olAusgabe({ nr: 2 }), olAusgabe({ nr: 3, cover: 603, sprache: 'fre' }), olAusgabe({ nr: 4, cover: 604 })]);
      return undefined;
    });
    const ids = olCoverIds(await coverSucheMit(http).suchen(ISBN, ['ger']));
    expect(ids).toContain('601');
    expect(ids).toContain('604');
    expect(ids).not.toContain('603');
  });

  it('[REQ-118/AK-19] Grenze: W hat 20 Ausgaben → zuerst höchstens 15 Cover, die übrigen über „Mehr laden“', async () => {
    const http = welt(20);
    const lauf = coverSucheMit(http).starten(ISBN, ['ger']);
    const s1 = await lauf.naechste(15);
    expect(s1.treffer).toHaveLength(15);
    expect(s1.weitere).toBe(true);
    const s2 = await lauf.naechste(15);
    const alle = olCoverIds([...s1.treffer, ...s2.treffer]);
    for (let i = 501; i <= 520; i++) expect(alle).toContain(String(i));
  });

  it('[REQ-118/AK-19] Titel-Suche: Ausgaben aller gefundenen Werke werden berücksichtigt', async () => {
    const http = httpRoute((u) => {
      if (istDnb(u)) return dnbXml([]);
      if (istOlSuche(u)) return olSuche([olDok({ titel: 'W1', cover: 10, werk: '/works/OL1W' }), olDok({ titel: 'W2', cover: 20, werk: '/works/OL2W' })]);
      if (u.includes('/works/OL1W/')) return olAusgaben([olAusgabe({ nr: 11, cover: 11 }), olAusgabe({ nr: 12, cover: 12 })]);
      if (u.includes('/works/OL2W/')) return olAusgaben([olAusgabe({ nr: 21, cover: 21 }), olAusgabe({ nr: 22, cover: 22 })]);
      return undefined;
    });
    const ids = olCoverIds(await coverSucheMit(http).suchen('Fourth Wing', ['ger']));
    expect(ids).toEqual(expect.arrayContaining(['11', '12', '21', '22']));
  });

  it('[REQ-118/AK-19] Nachladen der Ausgaben scheitert → Cover des Werks aus der Suche bleibt (keine Fehlermeldung)', async () => {
    const http = httpRoute((u) => {
      if (istDnb(u)) return dnbXml([]);
      if (istOlSuche(u)) return olSuche([olDok({ titel: 'W', cover: 500, werk: '/works/OL1W' })]);
      if (istOlAusgaben(u)) return null;
      return undefined;
    });
    expect(olCoverIds(await coverSucheMit(http).suchen(ISBN, ['ger']))).toEqual(['500']);
  });
});

describe('REQ-118 Sprint 14: Treffer ohne Sprachangabe hinten (AK-20)', () => {
  it('[REQ-118/AK-20] nur Deutsch: DNB D1 (de), D2 (ohne); OL O1 (de), O2 (ohne), O3 (en) → genau D1, O1, D2, O2', async () => {
    const http = httpRoute((u) => {
      if (istDnb(u)) return dnbXml([dnbSatz({ titel: 'D1', isbn: isbn13(1) }), dnbSatz({ titel: 'D2', isbn: isbn13(2), sprache: null })]);
      if (istOlSuche(u)) return olSuche([olDok({ titel: 'O1', cover: 1 }), olDok({ titel: 'O2', cover: 2, sprache: null }), olDok({ titel: 'O3', cover: 3, sprache: ['eng'] })]);
      return undefined;
    });
    expect(titel(await coverSucheMit(http).suchen('Fourth Wing', ['ger']))).toEqual(['D1', 'O1', 'D2', 'O2']);
  });

  it('[REQ-118/AK-20] Treffer ohne Sprachangabe stehen auch dann hinten, wenn die Quelle sie zuerst liefert', async () => {
    const http = httpRoute((u) => {
      if (istDnb(u)) return dnbXml([dnbSatz({ titel: 'Dx', isbn: isbn13(9), sprache: null }), dnbSatz({ titel: 'D1', isbn: isbn13(1) }), dnbSatz({ titel: 'D2', isbn: isbn13(2) })]);
      if (istOlSuche(u)) return olSuche([olDok({ titel: 'Ox', cover: 9, sprache: null }), olDok({ titel: 'O1', cover: 1 })]);
      return undefined;
    });
    expect(titel(await coverSucheMit(http).suchen('Fourth Wing', ['ger']))).toEqual(['D1', 'O1', 'D2', 'Dx', 'Ox']);
  });

  it('[REQ-118/AK-20] UI: Raster zeigt D1, O1, D2, O2; O3 (englisch) fehlt', async () => {
    const http = httpRoute((u) => {
      if (istDnb(u)) return dnbXml([dnbSatz({ titel: 'D1', isbn: isbn13(1) }), dnbSatz({ titel: 'D2', isbn: isbn13(2), sprache: null })]);
      if (istOlSuche(u)) return olSuche([olDok({ titel: 'O1', cover: 1 }), olDok({ titel: 'O2', cover: 2, sprache: null }), olDok({ titel: 'O3', cover: 3, sprache: ['eng'] })]);
      return undefined;
    });
    await zeigeDetails(FW, { suche: coverSucheMit(http) as unknown as SucheMock });
    await oeffneCoverSuche();
    await vi.waitFor(() => expect(kacheln()).toHaveLength(4), W);
    await warte(50);
    const srcs = kacheln().map((k) => decodeURIComponent(k.querySelector('img')!.getAttribute('src')!));
    expect(srcs[0]).toContain(isbn13(1));
    expect(srcs[1]).toContain('/b/id/1-');
    expect(srcs[2]).toContain(isbn13(2));
    expect(srcs[3]).toContain('/b/id/2-');
    expect(srcs.some((s) => s.includes('/b/id/3-'))).toBe(false);
  });
});

describe('REQ-118 Sprint 14: gleiche Cover nur einmal (AK-21)', () => {
  it('[REQ-118/AK-21] ISBN- und Titel-Suche liefern bei Open Library beide E1; E2 und E3 mit gleicher Bild-URL → E1 einmal, von E2/E3 eines', async () => {
    const http = httpRoute((u) => {
      const d = decodeURIComponent(u);
      if (istDnb(u)) return dnbXml([]);
      if (istOlSuche(u))
        return olSuche(
          d.includes(ISBN)
            ? [olDok({ titel: 'E1', cover: 11, ausgabe: 'OL1M' })]
            : [olDok({ titel: 'E1', cover: 11, ausgabe: 'OL1M' }), olDok({ titel: 'E2', cover: 22, ausgabe: 'OL2M' }), olDok({ titel: 'E3', cover: 22, ausgabe: 'OL3M' })],
        );
      return undefined;
    });
    const t = await coverSucheMit(http).suchen(ISBN, ['ger'], { titel: 'Harry Potter' });
    expect(titel(t)).toEqual(['E1', 'E2']);
  });

  it('[REQ-118/AK-21] gleiche Ausgabe (Editions-Kennung) mit verschiedenen Bild-URLs → nur einmal', async () => {
    const http = httpRoute((u) => {
      const d = decodeURIComponent(u);
      if (istDnb(u)) return dnbXml([]);
      if (istOlSuche(u)) return olSuche(d.includes(ISBN) ? [olDok({ titel: 'E1a', cover: 11, ausgabe: 'OL1M' })] : [olDok({ titel: 'E1b', cover: 12, ausgabe: 'OL1M' }), olDok({ titel: 'E4', cover: 44, ausgabe: 'OL4M' })]);
      return undefined;
    });
    expect(titel(await coverSucheMit(http).suchen(ISBN, ['ger'], { titel: 'Harry Potter' }))).toEqual(['E1a', 'E4']);
  });

  it('[REQ-118/AK-21] Ausgabe aus der Suche und aus editions.json desselben Werks → nur einmal', async () => {
    const http = httpRoute((u) => {
      if (istDnb(u)) return dnbXml([]);
      if (istOlSuche(u)) return olSuche([olDok({ titel: 'W', cover: 501, werk: '/works/OL1W', ausgabe: 'OL501M' })]);
      if (istOlAusgaben(u)) return olAusgaben([olAusgabe({ nr: 501, cover: 501 }), olAusgabe({ nr: 502, cover: 502 })]);
      return undefined;
    });
    const ids = olCoverIds(await coverSucheMit(http).suchen(ISBN, ['ger']));
    expect(ids.filter((x) => x === '501')).toHaveLength(1);
    expect(ids).toContain('502');
  });

  it('[REQ-118/AK-21] ISBN- und Titel-Suche liefern bei Open Library dasselbe Werk → seine Ausgaben je nur einmal', async () => {
    const http = httpRoute((u) => {
      if (istDnb(u)) return dnbXml([]);
      if (istOlSuche(u)) return olSuche([olDok({ titel: 'W', cover: 500, werk: '/works/OL1W' })]);
      if (istOlAusgaben(u)) return olAusgaben([olAusgabe({ nr: 1, cover: 601 }), olAusgabe({ nr: 2, cover: 602 })]);
      return undefined;
    });
    const ids = olCoverIds(await coverSucheMit(http).suchen(ISBN, ['ger'], { titel: 'Harry Potter' }));
    expect(ids.filter((x) => x === '601')).toHaveLength(1);
    expect(ids.filter((x) => x === '602')).toHaveLength(1);
  });

  it('[REQ-118/AK-21] DNB: gleicher Datensatz aus ISBN- und Titel-Suche → nur einmal; anderer Datensatz bleibt', async () => {
    const http = httpRoute((u) => {
      const d = decodeURIComponent(u);
      if (istDnb(u))
        return dnbXml(d.includes(ISBN) ? [dnbSatz({ titel: 'DA', isbn: isbn13(1), idn: '111' })] : [dnbSatz({ titel: 'DA', isbn: isbn13(1), idn: '111' }), dnbSatz({ titel: 'DB', isbn: isbn13(2), idn: '222' })]);
      if (istOlSuche(u)) return olSuche([]);
      return undefined;
    });
    expect(titel(await coverSucheMit(http).suchen(ISBN, ['ger'], { titel: 'Harry Potter' }))).toEqual(['DA', 'DB']);
  });

  it('[REQ-118/AK-21] Duplikate werden nicht über „Mehr laden“ wieder angezeigt', async () => {
    const http = httpRoute((u) => {
      const d = decodeURIComponent(u);
      if (istDnb(u)) return dnbXml([]);
      // ISBN-Suche: O1..O15; Titel-Suche: O1..O20 (O1..O15 erneut, mit gleicher Bild-URL und Ausgabe)
      const docs = (n: number) => Array.from({ length: n }, (_, i) => olDok({ titel: `O${i + 1}`, cover: i + 1, ausgabe: `OL${i + 1}M` }));
      if (istOlSuche(u)) return olSuche(d.includes(ISBN) ? docs(15) : docs(20));
      return undefined;
    });
    const lauf = coverSucheMit(http).starten(ISBN, ['ger'], { titel: 'Harry Potter' });
    const s1 = await lauf.naechste(15);
    const s2 = await lauf.naechste(15);
    expect(titel([...s1.treffer, ...s2.treffer])).toEqual(Array.from({ length: 20 }, (_, i) => `O${i + 1}`));
    expect(s2.weitere).toBe(false);
  });
});

describe('REQ-118 Sprint 14: Mehr laden (AK-22)', () => {
  /** DNB D1..Dd, Open Library O1..Oo (alle mit Cover, deutsch). */
  const welt = (d: number, o: number) =>
    httpRoute((u) => {
      if (istDnb(u)) return dnbXml(Array.from({ length: d }, (_, i) => dnbSatz({ titel: `D${i + 1}`, isbn: isbn13(i + 1), idn: `${i + 1}` })));
      if (istOlSuche(u)) return olSuche(Array.from({ length: o }, (_, i) => olDok({ titel: `O${i + 1}`, cover: 1000 + i + 1 })));
      return undefined;
    });
  const erwartet = (d: number, o: number) => {
    const r: string[] = [];
    for (let i = 0; i < Math.max(d, o); i++) {
      if (i < d) r.push(`D${i + 1}`);
      if (i < o) r.push(`O${i + 1}`);
    }
    return r;
  };
  const mehrKnopf = () => (fenster() ? within(fenster()!).queryByRole('button', { name: 'Mehr laden' }) : null);
  const srcs = () => kacheln().map((k) => k.querySelector('img')!.getAttribute('src'));

  it('[REQ-118/AK-22] Datenebene: 35 Cover → Seiten 15, 15, 5 in fester Reihenfolge; danach keine weiteren', async () => {
    const lauf = coverSucheMit(welt(18, 17)).starten('Fourth Wing', ['ger']);
    const s1 = await lauf.naechste(15);
    const s2 = await lauf.naechste(15);
    const s3 = await lauf.naechste(15);
    expect([s1.treffer.length, s2.treffer.length, s3.treffer.length]).toEqual([15, 15, 5]);
    expect([s1.weitere, s2.weitere, s3.weitere]).toEqual([true, true, false]);
    expect(titel([...s1.treffer, ...s2.treffer, ...s3.treffer])).toEqual(erwartet(18, 17));
  });

  it('[REQ-118/AK-22] UI: 35 Cover → 15 + „Mehr laden“; Antippen → 30 (erste 15 unverändert), Knopf bleibt; erneut → 35, Knopf weg', async () => {
    await zeigeDetails(FW, { suche: coverSucheMit(welt(18, 17)) as unknown as SucheMock });
    const f = await oeffneCoverSuche();
    await vi.waitFor(() => expect(kacheln()).toHaveLength(15), W);
    await vi.waitFor(() => expect(mehrKnopf()).not.toBeNull(), W);
    const knopf = mehrKnopf()!;
    // unter dem Raster
    expect(f.querySelector('[data-cover-treffer-raster]')!.compareDocumentPosition(knopf) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const erste = srcs();
    await tippe(knopf);
    await vi.waitFor(() => expect(kacheln()).toHaveLength(30), W);
    expect(srcs().slice(0, 15)).toEqual(erste);
    await vi.waitFor(() => expect(mehrKnopf()).not.toBeNull(), W);
    await tippe(mehrKnopf()!);
    await vi.waitFor(() => expect(kacheln()).toHaveLength(35), W);
    await vi.waitFor(() => expect(mehrKnopf()).toBeNull(), W);
    expect(srcs().slice(0, 15)).toEqual(erste);
    // feste Reihenfolge über alle Seiten (abwechselnd, auffüllen)
    const kennungen = srcs().map((s) => decodeURIComponent(s!));
    erwartet(18, 17).forEach((t, i) => {
      const n = Number(t.slice(1));
      expect(kennungen[i]).toContain(t.startsWith('D') ? isbn13(n) : `/b/id/${1000 + n}-`);
    });
  });

  it('[REQ-118/AK-22] genau 15 Cover, Nachladen liefert nichts → „Mehr laden“ spätestens nach dem ersten Antippen weg, Raster unverändert', async () => {
    await zeigeDetails(FW, { suche: coverSucheMit(welt(8, 7)) as unknown as SucheMock });
    await oeffneCoverSuche();
    await vi.waitFor(() => expect(kacheln()).toHaveLength(15), W);
    await warte(50);
    const vorher = srcs();
    if (mehrKnopf()) {
      await tippe(mehrKnopf()!);
      await warte(100);
    }
    await vi.waitFor(() => expect(mehrKnopf()).toBeNull(), W);
    expect(srcs()).toEqual(vorher);
  });

  it('[REQ-118/AK-22] Grenzfall: weniger als 15 Cover → kein „Mehr laden“', async () => {
    await zeigeDetails(FW, { suche: coverSucheMit(welt(2, 4)) as unknown as SucheMock });
    await oeffneCoverSuche();
    await vi.waitFor(() => expect(kacheln()).toHaveLength(6), W);
    await warte(80);
    expect(mehrKnopf()).toBeNull();
  });

  it('[REQ-118/AK-22] Grenzfall: 16 Cover → 15 + „Mehr laden“; Antippen → 16, Knopf weg', async () => {
    await zeigeDetails(FW, { suche: coverSucheMit(welt(8, 8)) as unknown as SucheMock });
    await oeffneCoverSuche();
    await vi.waitFor(() => expect(kacheln()).toHaveLength(15), W);
    await vi.waitFor(() => expect(mehrKnopf()).not.toBeNull(), W);
    await tippe(mehrKnopf()!);
    await vi.waitFor(() => expect(kacheln()).toHaveLength(16), W);
    await vi.waitFor(() => expect(mehrKnopf()).toBeNull(), W);
  });

  it('[REQ-118/AK-22] neue Suche ersetzt die Ergebnisse und beginnt wieder mit 15', async () => {
    await zeigeDetails(FW, { suche: coverSucheMit(welt(18, 17)) as unknown as SucheMock });
    await oeffneCoverSuche();
    await vi.waitFor(() => expect(mehrKnopf()).not.toBeNull(), W);
    await tippe(mehrKnopf()!);
    await vi.waitFor(() => expect(kacheln()).toHaveLength(30), W);
    eintippen('Onyx Storm');
    await suchTaste();
    await vi.waitFor(() => expect(kacheln()).toHaveLength(15), W);
  });

  it('[REQ-118/AK-22] eine nachgeladene Ausgabe (Mehr laden) kann übernommen werden', async () => {
    const s = speicherFake();
    await zeigeDetails(FW, { s, suche: coverSucheMit(welt(10, 10)) as unknown as SucheMock });
    await oeffneCoverSuche();
    await vi.waitFor(() => expect(mehrKnopf()).not.toBeNull(), W);
    await tippe(mehrKnopf()!);
    await vi.waitFor(() => expect(kacheln()).toHaveLength(20), W);
    const src = kacheln()[19].querySelector('img')!.getAttribute('src')!;
    await tippe(kacheln()[19]);
    await vi.waitFor(() => expect(fenster()).toBeNull(), W);
    await vi.waitFor(() => expect(s.daten.get(`${FW.id}|cover`)?.startsWith(src)).toBe(true), W);
  });
});

describe('REQ-118 Sprint 14: Beschriftung „<Format> · <Quelle>“ (AK-23, AK-7)', () => {
  const welt = () =>
    httpRoute((u) => {
      if (istDnb(u))
        return dnbXml([
          dnbSatz({ titel: 'D1', isbn: isbn13(1), einband: 'geb. : EUR 20.00' }),
          dnbSatz({ titel: 'D2', isbn: isbn13(2), einband: 'kart. : EUR 12.00', hoehe: '21 cm' }),
          dnbSatz({ titel: 'D3', isbn: isbn13(3), einband: 'kart. : EUR 10.00', hoehe: '18 cm' }),
          dnbSatz({ titel: 'D4', isbn: isbn13(4), einband: 'kart. : EUR 9.00' }),
        ]);
      if (istOlSuche(u)) return olSuche([olDok({ titel: 'W', cover: 900, werk: '/works/OL1W' })]);
      if (istOlAusgaben(u))
        return olAusgaben([
          olAusgabe({ nr: 1, cover: 901, format: 'Hardcover' }),
          olAusgabe({ nr: 2, cover: 902, format: 'Paperback' }),
          olAusgabe({ nr: 3, cover: 903, format: 'Mass Market Paperback' }),
          olAusgabe({ nr: 4, cover: 904, format: 'Audio CD' }),
        ]);
      return undefined;
    });
  const SOLL = ['Hardcover · DNB', 'Hardcover · Open Library', 'Paperback · DNB', 'Paperback · Open Library', 'Taschenbuch · DNB', 'Taschenbuch · Open Library', 'DNB', 'Open Library'];

  it('[REQ-118/AK-23] UI: unter den Covern genau „Hardcover · …“, „Paperback · …“, „Taschenbuch · …“ bzw. nur die Quelle', async () => {
    await zeigeDetails(FW, { suche: coverSucheMit(welt()) as unknown as SucheMock });
    await oeffneCoverSuche();
    await vi.waitFor(() => expect(kacheln()).toHaveLength(8), W);
    const texte = kacheln().map((k) => k.querySelector('[data-treffer-quelle]')!.textContent);
    expect(texte).toEqual(SOLL);
    kacheln().forEach((k, i) => {
      expect(k.textContent!.trim()).toBe(SOLL[i]);
      expect(k.querySelectorAll('svg')).toHaveLength(0);
      expect(k.querySelectorAll('img')).toHaveLength(1);
      expect(k.textContent).not.toMatch(/E\d|W\b|D\d/);
    });
  });

  it('[REQ-118/AK-23] Groß-/Kleinschreibung spielt keine Rolle („HARDCOVER“, „Geb.“, „KART.“ 20 cm)', async () => {
    const http = httpRoute((u) => {
      if (istDnb(u))
        return dnbXml([dnbSatz({ titel: 'D1', isbn: isbn13(1), einband: 'Geb. : EUR 20.00' }), dnbSatz({ titel: 'D2', isbn: isbn13(2), einband: 'KART. : EUR 9.00', hoehe: '20 cm' })]);
      if (istOlSuche(u)) return olSuche([olDok({ titel: 'W', cover: 900, werk: '/works/OL1W' })]);
      if (istOlAusgaben(u)) return olAusgaben([olAusgabe({ nr: 1, cover: 901, format: 'HARDCOVER' }), olAusgabe({ nr: 2, cover: 902, format: 'paperback' })]);
      return undefined;
    });
    await zeigeDetails(FW, { suche: coverSucheMit(http) as unknown as SucheMock });
    await oeffneCoverSuche();
    await vi.waitFor(() => expect(kacheln()).toHaveLength(4), W);
    expect(kacheln().map((k) => k.querySelector('[data-treffer-quelle]')!.textContent)).toEqual(['Hardcover · DNB', 'Hardcover · Open Library', 'Paperback · DNB', 'Paperback · Open Library']);
  });

  it('[REQ-118/AK-23] Abgrenzung: das erkannte Format wird beim Übernehmen nicht ins Buch übernommen', async () => {
    const repo = repoFake([FW]);
    await zeigeDetails(FW, { repo, suche: coverSucheMit(welt()) as unknown as SucheMock });
    await oeffneCoverSuche();
    await vi.waitFor(() => expect(kacheln()).toHaveLength(8), W);
    await tippe(kacheln()[0]);
    await vi.waitFor(() => expect(fenster()).toBeNull(), W);
    await warte(50);
    expect(repo.daten.get(FW.id)?.format).toBeUndefined();
    expect(repo.daten.get(FW.id)?.unterformat).toBeUndefined();
  });
});
