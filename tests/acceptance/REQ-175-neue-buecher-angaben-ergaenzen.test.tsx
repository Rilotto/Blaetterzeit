/**
 * Akzeptanztests REQ-175 – Neue Bücher: Maße, Format und Beschreibung aus DNB, Open Library und Google Books ergänzen.
 * Abgeleitet aus dem REQ-Text; Namen und Kennungen laut sprints/sprint-18/plan-0.18.4.md (Schnittstellen-Absprache).
 * Geprüft wird über den Fake-HttpClient: `Welt` beschreibt, was die drei Dienste liefern, `anfragen` hält fest, was abgefragt wurde.
 * Buchtexte sind frei erfunden.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ERGAENZEN_FRIST_MS, trefferErgaenzen } from '@/barcode/ergaenzen';
import { coverSucheMit, isbnSucheMit, onlineSucheMit } from '@/barcode/suche';
import type { Treffer } from '@/barcode/treffer';
import type { Buch } from '@/domain/buch';
import { absaetze, buchtextAusHtml } from '@/domain/buchtext';
import { createBookRepository, InMemoryEinstellungRepository, type BookRepository } from '@/storage';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import { InMemoryImageStore } from '@/storage/InMemoryImageStore';
import { SqliteBookRepository } from '@/storage/SqliteBookRepository';
import { MIGRATIONEN, migrieren } from '@/storage/sqlite/migrationen';
import type { SqlVerbindung, SqlWert } from '@/storage/sqlite/SqlVerbindung';
import BuchDetails from '@/views/BuchDetails';
import BuecherAnsicht from '@/views/BuecherAnsicht';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));
beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('IDBKeyRange', IDBKeyRange);
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const W = { timeout: 4000 };
const ISBN = '9783551551672';
const ISBN10 = '3551551677';
const FREMD = '9783000000010';
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC';
const norm = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim();

// --------------------------------------------------------------------------- Dienste
interface DnbSatz { titel?: string; isbn?: string | null; einband?: string; hoehe?: string }
const dnbXml = (saetze: DnbSatz[]) => `<?xml version="1.0" encoding="UTF-8"?>
<searchRetrieveResponse xmlns="http://www.loc.gov/zing/srw/"><numberOfRecords>${saetze.length}</numberOfRecords><records>${saetze
  .map(
    (s) => `<record><recordData><record xmlns="http://www.loc.gov/MARC21/slim" type="Bibliographic">
${s.isbn === null ? '' : `<datafield tag="020" ind1=" " ind2=" "><subfield code="a">${s.isbn ?? ISBN}</subfield>${s.einband ? `<subfield code="c">${s.einband}</subfield>` : ''}</datafield>`}
<datafield tag="041" ind1=" " ind2=" "><subfield code="a">ger</subfield></datafield>
<datafield tag="100" ind1="1" ind2=" "><subfield code="a">Sommer, Ada</subfield></datafield>
<datafield tag="245" ind1="1" ind2="0"><subfield code="a">${s.titel ?? 'Leuchtturm D'}</subfield></datafield>
<datafield tag="300" ind1=" " ind2=" "><subfield code="a">400 Seiten</subfield>${s.hoehe ? `<subfield code="c">${s.hoehe}</subfield>` : ''}</datafield>
</record></recordData></record>`,
  )
  .join('')}</records></searchRetrieveResponse>`;

interface GVol {
  id: string;
  titel?: string;
  isbn?: { type: 'ISBN_10' | 'ISBN_13'; identifier: string } | null;
  /** Unformatierte Beschreibung der Trefferliste. */
  kurz?: string;
  /** Nur im Einzelabruf. */
  masse?: { height?: string; width?: string; thickness?: string };
  text?: string;
  untertitel?: string;
}
const gVol = (v: GVol, einzeln: boolean) => ({
  kind: 'books#volume',
  id: v.id,
  volumeInfo: {
    title: v.titel ?? 'Leuchtturm G',
    ...(v.untertitel ? { subtitle: v.untertitel } : {}),
    authors: ['Ada Sommer'],
    language: 'de',
    pageCount: 400,
    ...(v.isbn === null ? {} : { industryIdentifiers: [v.isbn ?? { type: 'ISBN_13', identifier: ISBN }] }),
    ...(v.kurz !== undefined && !einzeln ? { description: v.kurz } : {}),
    ...(einzeln && v.text !== undefined ? { description: v.text } : {}),
    ...(einzeln && v.masse ? { dimensions: v.masse } : {}),
  },
});
interface Ol { titel?: string; physical_format?: string; physical_dimensions?: string; description?: unknown }
interface Welt {
  dnb?: DnbSatz[];
  ol?: Ol;
  google?: GVol[];
  /** Treffer der Freitextsuche („Online suchen“), wenn sie von der ISBN-Abfrage abweichen. */
  freitext?: { dnb?: DnbSatz[]; google?: GVol[] };
  /** Eine Beschreibung des Werks (darf nie erscheinen). */
  werktext?: string;
}
const istEinzelabruf = (u: string) => /googleapis\.com\/books\/v1\/volumes\/[^?/]+/.test(u);
const hatIsbn = (u: string) => u.includes(ISBN) || u.includes(ISBN10);
function dienste(w: Welt) {
  const anfragen: string[] = [];
  /** Wird für jede Textanfrage abgewartet; Tests setzen es, um Antworten zurückzuhalten oder scheitern zu lassen. */
  const sperre = { warten: async (): Promise<void> => {} };
  const ok = (text: string) => ({ status: 200, text });
  const antworte = (url: string) => {
    const u = decodeURIComponent(url);
    const viaIsbn = hatIsbn(u);
    if (u.includes('dnb.de')) return ok(dnbXml((viaIsbn ? w.dnb : (w.freitext?.dnb ?? w.dnb)) ?? []));
    if (istEinzelabruf(u)) {
      const id = new URL(url).pathname.split('/').pop();
      const v = [...(w.google ?? []), ...(w.freitext?.google ?? [])].find((x) => x.id === id);
      return v ? ok(JSON.stringify(gVol(v, true))) : { status: 404, text: '' };
    }
    if (u.includes('googleapis.com')) {
      const items = ((viaIsbn ? w.google : (w.freitext?.google ?? w.google)) ?? []).map((v) => gVol(v, false));
      return ok(JSON.stringify({ kind: 'books#volumes', totalItems: items.length, items }));
    }
    if (u.includes('openlibrary.org')) {
      if (u.includes('/works/')) return ok(JSON.stringify({ key: '/works/OL1W', title: 'Lighthouse', description: w.werktext }));
      if (u.includes('/search.json')) return ok(JSON.stringify({ numFound: 0, docs: [] }));
      if (!w.ol || !viaIsbn) return u.includes('/api/books') ? ok('{}') : { status: 404, text: '' };
      const { titel, ...rest } = w.ol;
      const ausgabe = { key: '/books/OL1M', title: titel ?? 'Leuchtturm O', isbn_13: [ISBN], works: [{ key: '/works/OL1W' }], ...rest };
      return ok(JSON.stringify(u.includes('/api/books') ? { [`ISBN:${ISBN}`]: { bib_key: `ISBN:${ISBN}`, details: ausgabe } } : ausgabe));
    }
    return { status: 404, text: '' };
  };
  return {
    anfragen,
    sperre,
    http: {
      text: vi.fn(async (url: string) => {
        anfragen.push(url);
        await sperre.warten();
        return antworte(url);
      }),
      bild: vi.fn(async (url: string) => (/googleapis|books\.google/.test(url) ? PNG : null)),
    },
  };
}
type Dienste = ReturnType<typeof dienste>;
const einzelabrufe = (d: Dienste) => d.anfragen.filter(istEinzelabruf);
/** Hält alle weiteren Antworten zurück, bis `los()` gerufen wird. */
function halte(d: Dienste) {
  let los = () => {};
  const p = new Promise<void>((r) => (los = r));
  d.sperre.warten = () => p;
  return () => los();
}
const MASSE_G = { height: '22.00 cm', width: '13.50 cm', thickness: '3.20 cm' };

// --------------------------------------------------------------------------- Oberfläche
async function warte(ms = 30) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}
async function tippe(el: Element | null | undefined) {
  expect(el, 'Element zum Antippen').toBeTruthy();
  await act(async () => {
    fireEvent.click(el!);
    await new Promise((r) => setTimeout(r, 15));
  });
}
const blatt = () => screen.queryByRole('dialog', { name: 'Manueller Eintrag' });
const fenster = () => screen.queryByRole('dialog', { name: 'Online suchen' });
const kacheln = () => [...document.querySelectorAll<HTMLElement>('[data-online-treffer]')];
const lade = () => document.querySelector<HTMLElement>('[data-ergaenzen]');
const wert = (id: string) => {
  const z = blatt()!.querySelector<HTMLElement>(`[data-ausgabe-zeile="${id}"]`)!;
  return norm(z.querySelector('[data-zeile-wert]')?.textContent);
};
const titelfeld = () => within(blatt()!).getByLabelText(/^\s*Titel\s*$/i) as HTMLInputElement;
const blattOffen = () => vi.waitFor(() => expect(blatt()).not.toBeNull(), W);
async function hinzufuegen() {
  await tippe(within(blatt()!).getByRole('button', { name: 'Hinzufügen' }));
  await screen.findByRole('region', { name: 'Buchdetails' }, W);
}

/** Plus → „Barcode scannen“ → Scanner erkennt die ISBN; wartet auf das Auswahlfenster. */
async function scanne(d: Dienste, repo: BookRepository = new InMemoryBookRepository()) {
  const scanner = {
    o: null as { beiIsbn: (isbn: string) => void } | null,
    starten: vi.fn(async (o: { beiIsbn: (isbn: string) => void }) => void (scanner.o = o)),
    lichtSetzen: vi.fn(async () => {}),
    beenden: vi.fn(async () => {}),
  };
  render(<BuecherAnsicht repository={repo} bildspeicher={new InMemoryImageStore()} barcodeScanner={scanner} isbnSuche={isbnSucheMit(d.http)} />);
  await screen.findByRole('heading', { name: 'Deine Bücher' }, W);
  await tippe(screen.getByRole('button', { name: 'Buch hinzufügen' }));
  await tippe((await screen.findByRole('menu', { name: 'Buch hinzufügen' }, W)).querySelector('[data-option="barcode"]'));
  await vi.waitFor(() => expect(scanner.o).not.toBeNull(), W);
  await act(async () => scanner.o!.beiIsbn(ISBN));
  const a = await screen.findByRole('dialog', { name: 'Gefundene Bücher' }, W);
  return { repo, waehle: (quelle: string) => tippe(a.querySelector(`[data-treffer][data-quelle="${quelle}"]`)) };
}
/** Plus → „Online suchen“ → Freitext; wartet auf die Trefferliste. */
async function suche(d: Dienste, repo: BookRepository = new InMemoryBookRepository()) {
  render(
    <BuecherAnsicht repository={repo} bildspeicher={new InMemoryImageStore()} onlineSuche={onlineSucheMit(d.http)} einstellungRepository={new InMemoryEinstellungRepository()} />,
  );
  await screen.findByRole('heading', { name: 'Deine Bücher' }, W);
  await tippe(screen.getByRole('button', { name: 'Buch hinzufügen' }));
  await tippe((await screen.findByRole('menu', { name: 'Buch hinzufügen' }, W)).querySelector('[data-option="online"]'));
  await vi.waitFor(() => expect(fenster()).not.toBeNull(), W);
  const f = within(fenster()!).getByRole('searchbox', { name: 'Titel, Autor oder ISBN' });
  fireEvent.change(f, { target: { value: 'Leuchtturm' } });
  await act(async () => void fireEvent.keyDown(f, { key: 'Enter', code: 'Enter', keyCode: 13 }));
  await vi.waitFor(() => expect(kacheln().length).toBeGreaterThan(0), W);
  await warte(20);
  return repo;
}
const vomScan = async (w: Welt, quelle: string) => {
  const t = (await isbnSucheMit(dienste(w).http).suchen(ISBN)).find((x) => x.quelle === quelle);
  expect(t, `Treffer von ${quelle}`).toBeDefined();
  return t!.angaben;
};
const MASSFELDER = ['breiteMm', 'hoeheMm', 'dickeMm'] as const;
const masseVon = (a: Partial<Buch>) => MASSFELDER.map((k) => a[k]);

// =========================================================================== AK-1
describe('REQ-175 AK-1 Ergänzen beim Barcode-Scan', () => {
  const welt: Welt = { dnb: [{ hoehe: '21 cm' }], ol: { physical_format: 'Hardcover' }, google: [{ id: 'Gleucht1', masse: MASSE_G }] };

  it('[REQ-175/AK-1] DNB-Treffer mit Höhe 21,0: Eintrag zeigt „Print · Hardcover“ und „13,5 × 21,0 × 3,2 cm“', async () => {
    const d = dienste(welt);
    const { waehle } = await scanne(d);
    expect(einzelabrufe(d).length, 'Ergänzen schon während der Suche').toBeGreaterThan(0);
    await waehle('dnb');
    await blattOffen();
    await vi.waitFor(() => expect(wert('format')).toBe('Print · Hardcover'), W);
    expect(wert('masse')).toBe('13,5 × 21,0 × 3,2 cm');
    expect(titelfeld().value).toBe('Leuchtturm D');
  });

  it('[REQ-175/AK-1] nur DNB, Open Library und Google Books werden abgefragt, nur mit ISBN bzw. Google-Kennung', async () => {
    const d = dienste(welt);
    await isbnSucheMit(d.http).suchen(ISBN);
    for (const u of d.anfragen) {
      expect(new URL(u).hostname).toMatch(/(^|\.)(dnb\.de|openlibrary\.org|googleapis\.com)$/);
      expect(hatIsbn(u) || /\/volumes\/Gleucht1$/.test(u) || /\/books\/OL1M/.test(u), u).toBe(true);
      expect(u).not.toMatch(/[?&]key=/);
    }
  });

  it('[REQ-175/AK-1] Einzelabruf scheitert: Treffer erscheinen trotzdem, mit dem, was die übrigen liefern', async () => {
    const d = dienste(welt);
    d.http.text.mockImplementation(((echt) => async (u: string) => {
      if (istEinzelabruf(u)) throw new TypeError('offline');
      return echt(u);
    })(d.http.text.getMockImplementation()!));
    const t = (await isbnSucheMit(d.http).suchen(ISBN)).find((x) => x.quelle === 'dnb')!;
    expect(t.angaben).toMatchObject({ unterformat: 'hardcover', hoeheMm: 210 });
    expect(t.angaben.breiteMm).toBeUndefined();
  });

  it('[REQ-175/AK-1] Google-Maße gelten wie geliefert: Querformat wird nicht getauscht', async () => {
    const a = await vomScan({ dnb: [{}], google: [{ id: 'Gquer', masse: { height: '17.00 cm', width: '24.00 cm', thickness: '1.20 cm' } }] }, 'dnb');
    expect(masseVon(a)).toEqual([240, 170, 12]);
  });
});

// =========================================================================== AK-2
describe('REQ-175 AK-2 Vorrang des Treffers und Reihenfolge der Quellen', () => {
  const t = (quelle: Treffer['quelle'], angaben: Treffer['angaben']): Treffer => ({ quelle, angaben: { titel: quelle, isbn: ISBN, ...angaben } });

  it.each([['DNB zuerst übergeben', false], ['Open Library zuerst übergeben', true]])(
    '[REQ-175/AK-2] Google-Treffer mit Dicke 3,0 ohne Format: Hardcover (DNB vor Open Library), Dicke bleibt 3,0 (%s)',
    (_n, gedreht) => {
      const andere = [t('dnb', { format: 'print', unterformat: 'hardcover' }), t('openlibrary', { format: 'print', unterformat: 'paperback', dickeMm: 20 })];
      const ziel = t('google', { dickeMm: 30 });
      const e = trefferErgaenzen(ziel, gedreht ? [...andere].reverse() : andere);
      expect(e.angaben).toMatchObject({ titel: 'google', format: 'print', unterformat: 'hardcover', dickeMm: 30 });
      expect(e.quelle).toBe('google');
      expect(ziel.angaben.format, 'Eingabe bleibt unverändert').toBeUndefined();
    },
  );

  it.each([
    ['mit Google-Beschreibung', 'Text G', 'Text G'],
    ['ohne Google-Beschreibung', undefined, 'Text O'],
  ])('[REQ-175/AK-2] Beschreibung eines DNB-Treffers %s → %s', (_n, g, soll) => {
    const google = t('google', g ? { worumGehtEs: g } : {});
    const ol = t('openlibrary', { worumGehtEs: 'Text O' });
    expect(trefferErgaenzen(t('dnb', {}), [ol, google]).angaben.worumGehtEs).toBe(soll);
    expect(trefferErgaenzen(t('dnb', {}), [google, ol]).angaben.worumGehtEs).toBe(soll);
  });

  it('[REQ-175/AK-2] Maße einzeln: jede fehlende Angabe kommt von der ersten Quelle, die sie hat', () => {
    const e = trefferErgaenzen(t('dnb', { hoeheMm: 210 }), [
      t('google', { breiteMm: 135, hoeheMm: 220, dickeMm: 32 }),
      t('openlibrary', { breiteMm: 140, hoeheMm: 215 }),
    ]);
    expect(masseVon(e.angaben)).toEqual([140, 210, 32]);
  });

  it('[REQ-175/AK-2] andere Angaben (Verlag, Preis, Seiten) werden nicht ergänzt', () => {
    const e = trefferErgaenzen(t('dnb', {}), [t('google', { verlag: 'Fremdverlag', preisCent: 999, seitenanzahl: 77 })]);
    expect([e.angaben.verlag, e.angaben.preisCent, e.angaben.seitenanzahl]).toEqual([undefined, undefined, undefined]);
  });

  it('[REQ-175/AK-2] über die Dienste: Google vor Open Library; der Text des Werks zählt nie', async () => {
    const google = [{ id: 'Gtext1', text: '<p>Text G</p>' }];
    expect((await vomScan({ dnb: [{}], ol: { description: 'Text O' }, google }, 'dnb')).worumGehtEs).toBe('Text G');
    expect((await vomScan({ dnb: [{}], ol: { description: 'Text O' } }, 'dnb')).worumGehtEs).toBe('Text O');
    expect((await vomScan({ dnb: [{}], ol: { description: { type: '/type/text', value: 'Text O2' } } }, 'dnb')).worumGehtEs).toBe('Text O2');
    expect((await vomScan({ dnb: [{}], ol: {}, werktext: 'Work description' }, 'dnb')).worumGehtEs).toBeUndefined();
  });

  it('[REQ-175/AK-2] Google-Treffer: die formatierte Beschreibung des Einzelabrufs ersetzt die der Trefferliste', async () => {
    const a = await vomScan({ google: [{ id: 'Gtext2', kurz: 'Eins Zwei', text: '<p>Eins</p><p>Zwei</p>' }] }, 'google');
    expect(a.worumGehtEs).toBe('Eins\n\nZwei');
  });
});

// =========================================================================== AK-3
describe('REQ-175 AK-3 „Online suchen“ ergänzt nach dem Antippen', () => {
  const welt: Welt = { dnb: [{}], google: [{ id: 'Gonline1', masse: MASSE_G }], freitext: { google: [] } };

  it('[REQ-175/AK-3] vorher kein Einzelabruf; nach dem Antippen Ladeanzeige, dann Eintrag mit den Maßen', async () => {
    const d = dienste(welt);
    await suche(d);
    expect(einzelabrufe(d)).toEqual([]);
    expect(lade()).toBeNull();
    const vorher = d.anfragen.length;
    const los = halte(d);
    await tippe(kacheln()[0]);
    await vi.waitFor(() => expect(lade()).not.toBeNull(), W);
    expect(lade()).toHaveAttribute('role', 'status');
    expect(blatt()).toBeNull();
    await act(async () => los());
    await blattOffen();
    expect(lade()).toBeNull();
    expect(wert('masse')).toBe('13,5 × 22,0 × 3,2 cm');
    expect(einzelabrufe(d)).toHaveLength(1);
    // Datenschutz: danach gehen nur ISBN bzw. Kennung an die Dienste
    for (const u of d.anfragen.slice(vorher)) {
      expect(hatIsbn(u) || istEinzelabruf(u) || /\/books\/OL1M/.test(u), u).toBe(true);
      expect(decodeURIComponent(u)).not.toMatch(/Leuchtturm|Sommer/);
    }
  });

  it('[REQ-175/AK-3] auch Format und Beschreibung werden ergänzt', async () => {
    const d = dienste({ ...welt, ol: { physical_format: 'Paperback' }, google: [{ id: 'Gonline1', text: '<p>Ein Licht.</p>' }] });
    const [t] = await onlineSucheMit(d.http).suchen('Leuchtturm', ['ger']);
    const e = await onlineSucheMit(d.http).ergaenzen!(t);
    expect(e.angaben).toMatchObject({ titel: 'Leuchtturm D', format: 'print', unterformat: 'paperback', worumGehtEs: 'Ein Licht.' });
  });
});

// =========================================================================== AK-4
describe('REQ-175 AK-4 Nur dieselbe Ausgabe', () => {
  const FALSCH: GVol = { id: 'Gfalsch', isbn: { type: 'ISBN_13', identifier: FREMD }, masse: { height: '30.00 cm', width: '29.00 cm', thickness: '9.00 cm' }, text: '<p>Falsches Buch</p>' };
  const RICHTIG: GVol = { id: 'Grichtig', isbn: { type: 'ISBN_10', identifier: ISBN10 }, masse: { height: '22.00 cm', width: '13.50 cm' }, text: '<p>Richtiges Buch</p>' };

  it.each([['falsches zuerst', [FALSCH, RICHTIG]], ['richtiges zuerst', [RICHTIG, FALSCH]]])('[REQ-175/AK-4] Scan, %s: nur das Volume mit ISBN-10 derselben Ausgabe zählt', async (_n, google) => {
    const a = await vomScan({ dnb: [{}], google }, 'dnb');
    expect(masseVon(a)).toEqual([135, 220, undefined]);
    expect(a.worumGehtEs).toBe('Richtiges Buch');
  });

  it('[REQ-175/AK-4] „Online suchen“ ebenso', async () => {
    const s = onlineSucheMit(dienste({ dnb: [{}], google: [FALSCH, RICHTIG], freitext: { google: [] } }).http);
    const e = await s.ergaenzen!((await s.suchen('Leuchtturm', ['ger']))[0]);
    expect(masseVon(e.angaben)).toEqual([135, 220, undefined]);
    expect(e.angaben.worumGehtEs).toBe('Richtiges Buch');
  });

  it('[REQ-175/AK-4] nur ein Volume mit anderer bzw. ohne ISBN: nichts ergänzt', async () => {
    for (const v of [FALSCH, { ...FALSCH, isbn: null }]) {
      const a = await vomScan({ dnb: [{}], google: [v] }, 'dnb');
      expect(masseVon(a)).toEqual([undefined, undefined, undefined]);
      expect(a.worumGehtEs).toBeUndefined();
    }
  });
});

// =========================================================================== AK-5
describe('REQ-175 AK-5 Treffer ohne ISBN', () => {
  it('[REQ-175/AK-5] Google-Treffer: genau eine Anfrage, sein eigenes Volume; Maße übernommen', async () => {
    const eigen: GVol = { id: 'Geigen01', isbn: null, masse: MASSE_G };
    const d = dienste({ freitext: { dnb: [], google: [eigen] } });
    await suche(d);
    const vorher = d.anfragen.length;
    await tippe(kacheln()[0]);
    await blattOffen();
    expect(d.anfragen.slice(vorher).map((u) => new URL(u).pathname)).toEqual(['/books/v1/volumes/Geigen01']);
    expect(wert('masse')).toBe('13,5 × 22,0 × 3,2 cm');
  });

  it('[REQ-175/AK-5] DNB-Treffer: keine Anfrage, Eintrag ohne Ergänzung', async () => {
    const d = dienste({ google: [{ id: 'Gegal', masse: MASSE_G }], freitext: { dnb: [{ isbn: null }], google: [] } });
    await suche(d);
    const vorher = d.anfragen.length;
    await tippe(kacheln()[0]);
    await blattOffen();
    expect(d.anfragen.slice(vorher)).toEqual([]);
    expect(titelfeld().value).toBe('Leuchtturm D');
    expect(wert('masse')).toMatch(/^ca\. /);
  });
});

// =========================================================================== AK-6
describe('REQ-175 AK-6 Frist und Fehler', () => {
  const welt: Welt = { dnb: [{ hoehe: '21 cm' }], google: [{ id: 'Gfrist1', masse: MASSE_G }], freitext: { google: [] } };
  const ohneHinweis = () => {
    expect(titelfeld().value).toBe('Leuchtturm D');
    expect(wert('masse')).toMatch(/^ca\. .*21,0/);
    expect(lade()).toBeNull();
    expect(document.querySelector('[data-online-suche-hinweis]')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(norm(document.body.textContent)).not.toMatch(/Internetverbindung|fehlgeschlagen|nicht erreichbar/i);
  };

  it('[REQ-175/AK-6] keine Antwort: nach 5 Sekunden noch Ladeanzeige, nach 6 Sekunden das Blatt ohne Ergänzung', async () => {
    expect(ERGAENZEN_FRIST_MS).toBe(6000);
    const d = dienste(welt);
    await suche(d);
    halte(d);
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    const vergehen = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
    await act(async () => void fireEvent.click(kacheln()[0]));
    await vergehen(5000);
    expect(lade()).not.toBeNull();
    expect(blatt()).toBeNull();
    await vergehen(1000);
    expect(blatt()).not.toBeNull();
    vi.useRealTimers();
    await warte(30);
    ohneHinweis();
  });

  it('[REQ-175/AK-6] nur Open Library antwortet bis zum Fristablauf: Dicke 3,2 cm ist übernommen, ohne Hinweis', async () => {
    const d = dienste({ ...welt, ol: { physical_dimensions: '21 x 13.5 x 3.2 centimeters' } });
    await suche(d);
    const echt = d.http.text.getMockImplementation()!;
    d.http.text.mockImplementation((u: string) => (u.includes('openlibrary.org') ? echt(u) : new Promise<never>(() => {})));
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    const vergehen = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
    await act(async () => void fireEvent.click(kacheln()[0]));
    await vergehen(5000);
    expect(blatt()).toBeNull();
    await vergehen(1000);
    expect(blatt()).not.toBeNull();
    vi.useRealTimers();
    await warte(30);
    expect(wert('masse')).toBe('13,5 × 21,0 × 3,2 cm');
    expect(titelfeld().value).toBe('Leuchtturm D');
    expect(lade()).toBeNull();
    expect(document.querySelector('[data-online-suche-hinweis]')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it.each([
    ['keine Verbindung', () => Promise.reject(new TypeError('offline'))],
    ['HTTP 429', async () => ({ status: 429, text: '' })],
    ['unlesbare Antwort', async () => ({ status: 200, text: '<<<' })],
  ])('[REQ-175/AK-6] %s: Blatt öffnet mit den Angaben des Treffers, ohne Hinweis', async (_n, antwort) => {
    const d = dienste(welt);
    await suche(d);
    d.http.text.mockImplementation(antwort);
    await tippe(kacheln()[0]);
    await blattOffen();
    await warte();
    ohneHinweis();
  });
});

// =========================================================================== AK-7
describe('REQ-175 AK-7 Doppeltes Antippen und Zurück', () => {
  const welt: Welt = { dnb: [{}], google: [{ id: 'Gdoppel1', masse: MASSE_G }], freitext: { dnb: [{}, { titel: 'Zweiter Treffer' }], google: [] } };

  it('[REQ-175/AK-7] weiteres Antippen startet keine Abfrage; das Blatt öffnet sich einmal mit dem ersten Treffer', async () => {
    const d = dienste(welt);
    await suche(d);
    expect(kacheln()).toHaveLength(2);
    const [a, b] = kacheln();
    const los = halte(d);
    await tippe(a);
    await vi.waitFor(() => expect(lade()).not.toBeNull(), W);
    const anzahl = d.anfragen.length;
    for (const k of [a, b, b]) if (k.isConnected) await tippe(k);
    expect(d.anfragen).toHaveLength(anzahl);
    await act(async () => los());
    await blattOffen();
    await warte(80);
    expect(screen.getAllByRole('dialog', { name: 'Manueller Eintrag' })).toHaveLength(1);
    expect(titelfeld().value).toBe('Leuchtturm D');
    await tippe(within(blatt()!).getByRole('button', { name: 'Schließen' }));
    await warte(80);
    expect(blatt(), 'kein zweites Blatt dahinter').toBeNull();
  });

  it.each(['Zurück-Pfeil', 'Android-Zurück'])('[REQ-175/AK-7] %s während der Ladeanzeige: auch nach den Antworten kein Blatt', async (weg) => {
    const d = dienste(welt);
    const repo = await suche(d);
    const los = halte(d);
    await tippe(kacheln()[0]);
    await vi.waitFor(() => expect(lade()).not.toBeNull(), W);
    if (weg === 'Zurück-Pfeil') await tippe(document.querySelector('[data-online-suche-zurueck]'));
    else await act(async () => void window.dispatchEvent(new PopStateEvent('popstate', { state: null })));
    await vi.waitFor(() => expect(lade()).toBeNull(), W);
    await act(async () => los());
    await warte(120);
    expect(blatt()).toBeNull();
    expect(lade()).toBeNull();
    expect(await repo.list()).toEqual([]);
  });
});

// =========================================================================== AK-8
describe('REQ-175 AK-8 Weicher Einband mit ergänzter Höhe', () => {
  it.each([
    ['20.00 cm', 'paperback'],
    ['19.90 cm', 'taschenbuch'],
  ])('[REQ-175/AK-8] „kartoniert“ ohne Höhe, ergänzt %s → %s (Scan und „Online suchen“)', async (height, soll) => {
    const w: Welt = { dnb: [{ einband: 'kartoniert' }], google: [{ id: 'Gweich1', masse: { height } }], freitext: { google: [] } };
    expect(await vomScan(w, 'dnb')).toMatchObject({ format: 'print', unterformat: soll });
    const s = onlineSucheMit(dienste(w).http);
    const e = await s.ergaenzen!((await s.suchen('Leuchtturm', ['ger']))[0]);
    expect(e.angaben).toMatchObject({ format: 'print', unterformat: soll });
  });

  it.each([
    ['ausdrücklich „Taschenbuch“', 'Taschenbuch', undefined, 'taschenbuch'],
    ['„kartoniert“ mit eigener Höhe 19 cm', 'kartoniert', '19 cm', 'taschenbuch'],
    ['„geb.“', 'geb.', undefined, 'hardcover'],
  ])('[REQ-175/AK-8] Negativfall %s: Format bleibt trotz Google-Höhe 24 cm', async (_n, einband, hoehe, soll) => {
    expect((await vomScan({ dnb: [{ einband, hoehe }], google: [{ id: 'Gweich2', masse: { height: '24.00 cm' } }] }, 'dnb')).unterformat).toBe(soll);
  });

  it('[REQ-175/AK-8] kommt auch das weiche Format aus einer anderen Quelle, entscheidet ebenfalls die ergänzte Höhe', async () => {
    const a = await vomScan({ dnb: [{}], ol: { physical_format: 'Softcover' }, google: [{ id: 'Gweich3', masse: { height: '21.00 cm' } }] }, 'dnb');
    expect(a).toMatchObject({ unterformat: 'paperback', hoeheMm: 210 });
  });
});

// =========================================================================== AK-9
describe('REQ-175 AK-9 Nichts gefunden', () => {
  it.each(['Scan', 'Online suchen'])('[REQ-175/AK-9] %s: nur Schätzung in der Zeile „Maße“, nichts davon gespeichert', async (weg) => {
    const d = dienste({ dnb: [{}], ol: {}, google: [{ id: 'Gleer01' }], freitext: { google: [] } });
    let repo: BookRepository;
    if (weg === 'Scan') {
      const s = await scanne(d);
      repo = s.repo;
      await s.waehle('dnb');
    } else {
      repo = await suche(d);
      await tippe(kacheln()[0]);
    }
    await blattOffen();
    expect(wert('format')).toBe('');
    expect(wert('masse')).toBe('ca. 12,0 × 19,0 × 2,4 cm');
    await hinzufuegen();
    const [b] = await repo.list();
    expect([b.format, b.unterformat, b.breiteMm, b.hoeheMm, b.dickeMm, b.worumGehtEs, b.klappentext]).toEqual(Array(7).fill(undefined));
  });
});

// =========================================================================== AK-10
describe('REQ-175 AK-10 Beschreibung als Text mit Absätzen', () => {
  it('[REQ-175/AK-10] Beispiel aus dem REQ: Absätze, Zeilen und Listenpunkt, ohne Tags', () => {
    const t = buchtextAusHtml('<p>Mira &amp; Jon</p><p><b>Teil 1</b><br>Das Meer</p><ul><li>Mut</li></ul>')!;
    expect(t).toMatch(/^Mira & Jon\n\nTeil 1\nDas Meer\n{1,2}Mut$/);
    expect(absaetze(t).slice(0, 2).map((a) => a.split('\n')[0])).toEqual(['Mira & Jon', 'Teil 1']);
  });

  it.each([['<p> </p>'], [''], [undefined], ['<p>&nbsp;</p><br><br>'], [' \n ']])('[REQ-175/AK-10] %j ergibt keine Beschreibung', (roh) => {
    expect(buchtextAusHtml(roh)).toBeUndefined();
  });

  it.each([
    ['mehrfache Leerabsätze', '<p>A</p><p></p><p><br></p><br><br><p>B</p>', 'A\n\nB'],
    ['doppeltes <br>', 'A<br><br>B<br/>C', 'A\n\nB\nC'],
    ['drei und mehr <br>', 'A<br><br><br><br />B', 'A\n\nB'],
    ['Großschreibung und Attribute', '<P class="x">A</P><P>B</P>', 'A\n\nB'],
    ['Auszeichnung mitten im Wort', '<p>Leucht<i>turm</i></p>', 'Leuchtturm'],
    ['Entities', '<p>&quot;Ja&quot; &ndash; Gr&ouml;&szlig;e &#8230; &#x20AC;</p>', '"Ja" – Größe … €'],
    ['maskierte Klammern bleiben Text', '<p>3 &lt; 5 &gt; 4</p>', '3 < 5 > 4'],
    ['Ränder', '  <p>  A  </p>  ', 'A'],
    ['reiner Text mit Absätzen', 'A\r\n\r\n\r\nB\nC', 'A\n\nB\nC'],
  ])('[REQ-175/AK-10] %s', (_n, roh, soll) => {
    expect(buchtextAusHtml(roh)).toBe(soll);
  });
});

// =========================================================================== AK-11
describe('REQ-175 AK-11 Übernahme in das neue Buch', () => {
  const TEXT = 'Der Leuchtturm schweigt.\n\nBis heute Nacht.';
  const welt: Welt = { dnb: [{}], google: [{ id: 'Guebern1', text: '<p>Der Leuchtturm schweigt.</p><p>Bis heute Nacht.</p>' }], freitext: { google: [] } };
  async function notizbuchPruefen() {
    const d = await screen.findByRole('region', { name: 'Buchdetails' }, W);
    await tippe(await within(d).findByRole('tab', { name: 'Notizbuch' }, W));
    for (const a of ['worum', 'klappentext']) await tippe(document.querySelector(`[data-notizbuch-abschnitt="${a}"] button[aria-expanded]`));
    const t = await vi.waitFor(() => {
      const e = document.querySelector('[data-buchtext="worum"]');
      expect(e).not.toBeNull();
      return e!;
    }, W);
    expect(t.textContent).toContain('Der Leuchtturm schweigt.');
    expect(t.textContent).toContain('Bis heute Nacht.');
    expect(document.querySelector('[data-buchtext="klappentext"]')).toBeNull();
    expect(document.querySelector('[data-buchtext-hinzufuegen="klappentext"]')).not.toBeNull();
  }

  it.each(['Scan', 'Online suchen'])('[REQ-175/AK-11] %s: im Eintrag nicht zu sehen, danach unter „Worum geht es?“, auch nach Neustart', async (weg) => {
    const d = dienste(welt);
    const repo = createBookRepository();
    if (weg === 'Scan') await (await scanne(d, repo)).waehle('dnb');
    else {
      await suche(d, repo);
      await tippe(kacheln()[0]);
    }
    await blattOffen();
    expect(blatt()!.textContent).not.toMatch(/schweigt|Bis heute/);
    for (const f of blatt()!.querySelectorAll<HTMLInputElement>('input, textarea')) expect(f.value).not.toMatch(/schweigt|Bis heute/);
    await hinzufuegen();
    await notizbuchPruefen();
    cleanup();

    const neu = createBookRepository();
    const [b] = await neu.list();
    expect(b.worumGehtEs).toBe(TEXT);
    expect(b.klappentext).toBeUndefined();
    render(<BuchDetails buchId={b.id} repository={neu} bildspeicher={new InMemoryImageStore()} bildquelle={{ scannen: async () => null, galerie: async () => null }} onZurueck={() => {}} />);
    await notizbuchPruefen();
  });
});

// =========================================================================== AK-12
describe('REQ-175 AK-12 Vorhandene Bücher bleiben unverändert', () => {
  const ALT: Buch = { id: '17500000-0000-4000-8000-000000000001', titel: 'Alter Leuchtturm', status: 'gelesen', isbn: ISBN };
  const leer = (b: Buch | undefined) => {
    expect(b).toBeDefined();
    expect([b!.format, b!.unterformat, b!.breiteMm, b!.hoeheMm, b!.dickeMm, b!.worumGehtEs, b!.klappentext]).toEqual(Array(7).fill(undefined));
  };

  it('[REQ-175/AK-12] Buch geöffnet und „Cover online suchen“ benutzt: Maße, Format und Texte weiterhin leer', async () => {
    const repo = new InMemoryBookRepository();
    await repo.save(ALT);
    const bilder = new InMemoryImageStore();
    const mitBild = { ...gVol({ id: 'Gcover1', masse: MASSE_G, text: '<p>Neu</p>', untertitel: 'Hardcover' }, true) };
    Object.assign(mitBild.volumeInfo, { imageLinks: { thumbnail: 'http://books.google.com/books/content?id=Gcover1&zoom=1' } });
    const http = {
      text: async (u: string) =>
        istEinzelabruf(u)
          ? { status: 200, text: JSON.stringify(mitBild) }
          : u.includes('googleapis')
            ? { status: 200, text: JSON.stringify({ items: [mitBild] }) }
            : { status: 404, text: '' },
      bild: async () => PNG,
    };
    render(
      <BuchDetails
        buchId={ALT.id}
        repository={repo}
        bildspeicher={bilder}
        bildquelle={{ scannen: async () => null, galerie: async () => null }}
        coverSuche={coverSucheMit(http)}
        einstellungRepository={new InMemoryEinstellungRepository()}
        onZurueck={() => {}}
      />,
    );
    await screen.findByRole('region', { name: 'Buchdetails' }, W);
    await vi.waitFor(() => expect(document.querySelector('[data-bereich="cover"]')).not.toBeNull(), W);
    await warte(40);
    leer(await repo.get(ALT.id));
    fireEvent.click(document.querySelector('[data-bereich="cover"]')!);
    const m = await screen.findByRole('menu', { name: 'Bild hinzufügen' }, W);
    await tippe(within(m).getByRole('menuitem', { name: 'Cover online suchen' }));
    const kachel = await vi.waitFor(() => {
      const k = document.querySelector('[data-cover-treffer]');
      expect(k).not.toBeNull();
      return k!;
    }, W);
    await tippe(kachel);
    await vi.waitFor(async () => expect(await bilder.get(ALT.id, 'cover')).toBeDefined(), W);
    leer(await repo.get(ALT.id));
  });

  it('[REQ-175/AK-12] Aktualisierung der App (SQLite, Stand 22 → neu): Buch unverändert, Texte leer; danach speicherbar', async () => {
    const modul = 'node:sqlite';
    type Anw = { run(...p: SqlWert[]): unknown; all(...p: SqlWert[]): Record<string, unknown>[] };
    const { DatabaseSync } = (await import(/* @vite-ignore */ modul)) as { DatabaseSync: new (p: string) => { prepare(s: string): Anw } };
    const sql = new DatabaseSync(':memory:');
    const db: SqlVerbindung = {
      async ausfuehren(s, p = []) {
        sql.prepare(s).run(...p);
      },
      async abfragen<T extends Record<string, unknown>>(s: string, p: SqlWert[] = []) {
        return sql.prepare(s).all(...p).map((z) => ({ ...z }) as T);
      },
    };
    expect(Math.max(...MIGRATIONEN.map((x) => x.version))).toBeGreaterThanOrEqual(23);
    await migrieren(db, MIGRATIONEN.filter((x) => x.version <= 22));
    await db.ausfuehren('INSERT INTO buch (id, titel, status, geaendert) VALUES (?, ?, ?, ?)', [ALT.id, ALT.titel, ALT.status, '2026-12-01T00:00:00.000Z']);
    await migrieren(db);
    const repo = new SqliteBookRepository(db);
    expect(await repo.get(ALT.id)).toEqual({ id: ALT.id, titel: ALT.titel, status: ALT.status });
    const spalten = (await db.abfragen<{ worum_geht_es: unknown; klappentext: unknown }>('SELECT worum_geht_es, klappentext FROM buch'))[0];
    expect(spalten).toEqual({ worum_geht_es: null, klappentext: null });
    await repo.save({ ...ALT, worumGehtEs: 'A\n\nB', klappentext: 'Innen' });
    expect(await new SqliteBookRepository(db).get(ALT.id)).toMatchObject({ worumGehtEs: 'A\n\nB', klappentext: 'Innen' });
  });
});
