/**
 * Akzeptanztests REQ-130 – Google Books als dritte Quelle („Online suchen“, Barcode-Scan, „Cover online suchen“);
 * Cover nach Qualität (Bildfläche) gemischt, Beschriftung „<Format> · Google Books“, gleiche Cover nur einmal.
 * Abgeleitet aus dem REQ-Text. Schnittstellen laut Entwickler (Sprint 15, Paket B):
 *  - quelle 'google', Anzeigename „Google Books“ ([data-quelle="google"]).
 *  - isbnSucheMit / onlineSucheMit / coverSucheMit(http) aus @/barcode/suche; Fake-HttpClient { text(url), bild(url) }.
 *  - Google: https://www.googleapis.com/books/v1/volumes?q=isbn:<ISBN> bzw. ?q=<Text>&maxResults=..&printType=books
 *    &langRestrict=de|en (nur bei genau einer Sprache); /volumes/<id> für das größte Bild (Fehler → Bild aus der Suche).
 *  - Bildfläche aus dem PNG-Kopf der Data-URL; unlesbar = 0. Gleiche Data-URL = byteidentisch.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { coverSucheMit, isbnSucheMit, onlineSucheMit, type CoverSuche } from '@/barcode/suche';
import { googleBooksTrefferLesen } from '@/barcode/googlebooks';
import type { Treffer } from '@/barcode/treffer';
import type { Buch } from '@/domain/buch';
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

// --------------------------------------------------------------------------- Bilder
const b64 = (bytes: number[]) => btoa(String.fromCharCode(...bytes));
const u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
/** Minimaler PNG-Kopf mit Breite/Höhe; `kenn` macht gleich große Bilder byteverschieden. */
const png = (w: number, h: number, kenn = 0) =>
  `data:image/png;base64,${b64([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, ...u32(w), ...u32(h), 8, 2, 0, 0, 0, kenn & 255, (kenn >> 8) & 255])}`;

// --------------------------------------------------------------------------- Quellen-Daten
function isbn13(n: number) {
  const k = `978300${String(n).padStart(6, '0')}`;
  const s = [...k].reduce((a, c, i) => a + Number(c) * (i % 2 ? 3 : 1), 0);
  return k + ((10 - (s % 10)) % 10);
}
const dnbSatz = (titel: string, isbn?: string, sprache: string | null = 'ger') => `
      <record xmlns="http://www.loc.gov/MARC21/slim" type="Bibliographic">
        <leader>00000nam a2200000 c 4500</leader>
        ${isbn ? `<datafield tag="020" ind1=" " ind2=" "><subfield code="a">${isbn}</subfield></datafield>` : ''}
        ${sprache ? `<datafield tag="041" ind1=" " ind2=" "><subfield code="a">${sprache}</subfield></datafield>` : ''}
        <datafield tag="100" ind1="1" ind2=" "><subfield code="a">Autor DNB</subfield></datafield>
        <datafield tag="245" ind1="1" ind2="0"><subfield code="a">${titel}</subfield></datafield>
      </record>`;
const dnbXml = (records: string[]) => `<?xml version="1.0" encoding="UTF-8"?>
<searchRetrieveResponse xmlns="http://www.loc.gov/zing/srw/">
  <version>1.1</version><numberOfRecords>${records.length}</numberOfRecords>
  <records>${records.map((r, i) => `<record><recordSchema>MARC21-xml</recordSchema><recordPacking>xml</recordPacking><recordData>${r}</recordData><recordPosition>${i + 1}</recordPosition></record>`).join('')}</records>
</searchRetrieveResponse>`;
const olDok = (titel: string, cover?: number, sprache: string | null = 'ger') => ({
  title: titel,
  author_name: ['Autor OL'],
  ...(sprache ? { language: [sprache] } : {}),
  ...(cover !== undefined ? { cover_i: cover } : {}),
});
const olJson = (docs: object[]) => JSON.stringify({ numFound: docs.length, docs });
const gBild = (id: string, groesse = 'thumbnail') => `http://books.google.com/books/content?id=${id}&printsec=frontcover&img=1&zoom=1&edge=curl&source=gbs_api&g=${groesse}`;
const gVol = (id: string, titel: string, o: { sprache?: string | null; subtitle?: string; bild?: boolean; isbn?: string; autor?: string } = {}) => ({
  kind: 'books#volume',
  id,
  volumeInfo: {
    title: titel,
    ...(o.subtitle ? { subtitle: o.subtitle } : {}),
    authors: [o.autor ?? 'Autor Google'],
    ...(o.sprache === null ? {} : { language: o.sprache ?? 'de' }),
    ...(o.isbn ? { industryIdentifiers: [{ type: 'ISBN_13', identifier: o.isbn }] } : {}),
    ...(o.bild === false ? {} : { imageLinks: { smallThumbnail: gBild(id, 'st'), thumbnail: gBild(id) } }),
  },
});
const gJson = (items: object[]) => JSON.stringify({ kind: 'books#volumes', totalItems: items.length, items });

const istDnb = (u: string) => u.includes('dnb.de') && !u.includes('/mvb/cover');
const istOl = (u: string) => u.includes('openlibrary.org/search.json') || u.includes('openlibrary.org/api/books');
const istGoogleSuche = (u: string) => /googleapis\.com\/books\/v1\/volumes\?/.test(u);
const istGoogleVolume = (u: string) => /googleapis\.com\/books\/v1\/volumes\/[^?]+/.test(u);

type Antwort = string | null | undefined | { status: number; text: string };
/**
 * Fake-HttpClient: `route(url)` liefert Text (200), undefined (404), null (offline) oder {status,text};
 * `bilder` ordnet einem URL-Bestandteil die gelieferte Bilddatei zu (sonst ein eigenes 1×1-Bild je URL).
 */
function http(route: (u: string) => Antwort, bilder: [string, string | null][] = []) {
  let zaehler = 1;
  const eigene = new Map<string, string>();
  return {
    text: vi.fn(async (url: string) => {
      const a = route(url);
      if (a === null) throw new TypeError('offline');
      if (a === undefined) return { status: 404, text: '' };
      return typeof a === 'string' ? { status: 200, text: a } : a;
    }),
    bild: vi.fn(async (url: string) => {
      const treffer = bilder.find(([k]) => url.includes(k));
      if (treffer) return treffer[1];
      if (!eigene.has(url)) eigene.set(url, png(1, 1, zaehler++));
      return eigene.get(url)!;
    }),
  };
}
type Fake = ReturnType<typeof http>;
const textUrls = (h: Fake) => h.text.mock.calls.map((c) => c[0] as string);
const titel = (t: Treffer[]) => t.map((x) => x.angaben.titel);

// --------------------------------------------------------------------------- UI-Hilfen
function repoFake(start: Buch[] = []) {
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
function speicherFake() {
  const daten = new Map<string, string>();
  const s = {
    daten,
    get: vi.fn(async (id: string, b: string) => daten.get(`${id}|${b}`)),
    put: vi.fn(async (id: string, b: string, d: string) => void daten.set(`${id}|${b}`, d)),
    remove: vi.fn(async (id: string, b: string) => void daten.delete(`${id}|${b}`)),
  };
  return s as typeof s & ImageStore;
}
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
const norm = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim();
const onlineFenster = () => screen.queryByRole('dialog', { name: 'Online suchen' });
const coverFenster = () => screen.queryByRole('dialog', { name: 'Cover online suchen' });
const blatt = () => screen.queryByRole('dialog', { name: 'Manueller Eintrag' });
const feld = (name: string) => within(blatt()!).getByLabelText(new RegExp(`^\\s*${name}\\s*$`, 'i')) as HTMLInputElement;
const onlineKacheln = () => [...onlineFenster()!.querySelectorAll<HTMLElement>('[data-online-treffer]')];
const coverKacheln = () => [...document.querySelectorAll<HTMLElement>('[data-cover-treffer]')];

async function onlineSuchen(h: Fake, text = 'Fourth Wing') {
  const repo = repoFake();
  render(<BuecherAnsicht repository={repo} bildspeicher={speicherFake()} onlineSuche={onlineSucheMit(h)} einstellungRepository={new InMemoryEinstellungRepository()} />);
  await screen.findByRole('heading', { name: 'Deine Bücher' }, W);
  await tippe(screen.getByRole('button', { name: 'Buch hinzufügen' }));
  const m = await screen.findByRole('menu', { name: 'Buch hinzufügen' }, W);
  await tippe(m.querySelector('[data-option="online"]')!);
  await vi.waitFor(() => expect(onlineFenster()).not.toBeNull(), W);
  const sf = within(onlineFenster()!).getByRole('searchbox', { name: 'Titel, Autor oder ISBN' });
  fireEvent.change(sf, { target: { value: text } });
  await act(async () => {
    fireEvent.keyDown(sf, { key: 'Enter', code: 'Enter', keyCode: 13 });
    await new Promise((r) => setTimeout(r, 30));
  });
  await vi.waitFor(() => expect(onlineFenster()!.querySelector('[data-online-suche-laeuft]')).toBeNull(), W);
  await warte(30);
  return { repo };
}

const FW: Buch = { id: '13000000-0000-4000-8000-000000000001', titel: 'Fourth Wing', vorname: 'Rebecca', nachname: 'Yarros', status: 'ungelesen' };
async function coverSuchen(h: Fake, buch: Buch = FW) {
  render(
    <BuchDetails
      buchId={buch.id}
      repository={repoFake([buch])}
      bildquelle={{ scannen: vi.fn(async () => null), galerie: vi.fn(async () => null) }}
      bildspeicher={speicherFake()}
      coverSuche={coverSucheMit(h) as CoverSuche}
      einstellungRepository={new InMemoryEinstellungRepository()}
      onZurueck={() => {}}
    />,
  );
  await screen.findByRole('region', { name: 'Buchdetails' }, W);
  await vi.waitFor(() => expect(document.querySelectorAll('[data-bereich]')).toHaveLength(3), W);
  await warte(20);
  fireEvent.click(document.querySelector<HTMLElement>('[data-bereich="cover"]')!);
  const m = await screen.findByRole('menu', { name: 'Bild hinzufügen' }, W);
  await tippe(within(m).getByRole('menuitem', { name: 'Cover online suchen' }));
  await vi.waitFor(() => expect(coverFenster()).not.toBeNull(), W);
  await vi.waitFor(() => expect(coverFenster()!.querySelector('[data-cover-suche-laeuft]')).toBeNull(), W);
  await warte(40);
}

// ===========================================================================
describe('REQ-130 AK-1 Drei Quellen bei „Online suchen“', () => {
  const welt = (g = [gVol('G1aaaa', 'G1'), gVol('G2aaaa', 'G2'), gVol('G3aaaa', 'G3')]) =>
    http((u) => {
      if (istDnb(u)) return dnbXml([dnbSatz('D1'), dnbSatz('D2')]);
      if (istOl(u)) return olJson([olDok('O1'), olDok('O2')]);
      if (istGoogleSuche(u)) return gJson(g);
      return undefined;
    });

  it('[REQ-130/AK-1] Datenebene: D1–D2, O1–O2, G1–G3 → D1, O1, G1, D2, O2, G2, G3', async () => {
    const t = await onlineSucheMit(welt()).suchen('Fourth Wing', ['ger']);
    expect(titel(t)).toEqual(['D1', 'O1', 'G1', 'D2', 'O2', 'G2', 'G3']);
    expect(t.map((x) => x.quelle)).toEqual(['dnb', 'openlibrary', 'google', 'dnb', 'openlibrary', 'google', 'google']);
  });

  it('[REQ-130/AK-1] UI: Raster zeigt D1, O1, G1, D2, O2, G2, G3; jeder Treffer nennt seine Quelle, bei G „Google Books“', async () => {
    await onlineSuchen(welt());
    await vi.waitFor(() => expect(onlineKacheln()).toHaveLength(7), W);
    const k = onlineKacheln();
    expect(k.map((x) => norm(x.querySelector('[data-treffer-titel]')?.textContent))).toEqual(['D1', 'O1', 'G1', 'D2', 'O2', 'G2', 'G3']);
    expect(k.map((x) => x.getAttribute('data-quelle'))).toEqual(['dnb', 'openlibrary', 'google', 'dnb', 'openlibrary', 'google', 'google']);
    const quellen = k.map((x) => norm(x.querySelector('[data-treffer-quelle]')?.textContent));
    quellen.forEach((q) => expect(q).not.toBe(''));
    [2, 5, 6].forEach((i) => expect(quellen[i]).toBe('Google Books'));
    [0, 1, 3, 4].forEach((i) => expect(quellen[i]).not.toMatch(/Google/));
  });

  it('[REQ-130/AK-1] Grenzfall: je 10 Treffer aus allen Quellen → höchstens 15, streng abwechselnd', async () => {
    const h = http((u) => {
      if (istDnb(u)) return dnbXml(Array.from({ length: 10 }, (_, i) => dnbSatz(`D${i + 1}`)));
      if (istOl(u)) return olJson(Array.from({ length: 10 }, (_, i) => olDok(`O${i + 1}`)));
      if (istGoogleSuche(u)) return gJson(Array.from({ length: 10 }, (_, i) => gVol(`Gvol${i + 1}`, `G${i + 1}`)));
      return undefined;
    });
    const t = await onlineSucheMit(h).suchen('Fourth Wing', ['ger']);
    expect(titel(t)).toEqual(['D1', 'O1', 'G1', 'D2', 'O2', 'G2', 'D3', 'O3', 'G3', 'D4', 'O4', 'G4', 'D5', 'O5', 'G5']);
  });

  it('[REQ-130/AK-1] Auffüllen: nur Google Books liefert mehr → nach dem Wechsel füllt Google auf', async () => {
    const h = http((u) => {
      if (istDnb(u)) return dnbXml([dnbSatz('D1')]);
      if (istOl(u)) return olJson([]);
      if (istGoogleSuche(u)) return gJson([gVol('Gaaaa1', 'G1'), gVol('Gaaaa2', 'G2'), gVol('Gaaaa3', 'G3')]);
      return undefined;
    });
    expect(titel(await onlineSucheMit(h).suchen('Fourth Wing', ['ger']))).toEqual(['D1', 'G1', 'G2', 'G3']);
  });

  it('[REQ-130/AK-1] keine Zusammenführung: dasselbe Buch aus DNB und Google Books erscheint zweimal', async () => {
    const h = http((u) => {
      if (istDnb(u)) return dnbXml([dnbSatz('Fourth Wing', ISBN)]);
      if (istOl(u)) return olJson([]);
      if (istGoogleSuche(u)) return gJson([gVol('Gfw001', 'Fourth Wing', { isbn: ISBN })]);
      return undefined;
    });
    const t = await onlineSucheMit(h).suchen('Fourth Wing', ['ger']);
    expect(t.map((x) => [x.quelle, x.angaben.titel])).toEqual([
      ['dnb', 'Fourth Wing'],
      ['google', 'Fourth Wing'],
    ]);
  });

  it('[REQ-130/AK-1] Anfrage an Google Books: nur Suchtext und Sprache, kein API-Schlüssel, keine Angaben eigener Bücher', async () => {
    const h = welt();
    await onlineSucheMit(h).suchen('Fourth Wing Yarros', ['ger']);
    const g = textUrls(h).filter(istGoogleSuche);
    expect(g).toHaveLength(1);
    const u = new URL(g[0]);
    expect(u.hostname).toBe('www.googleapis.com');
    expect(u.searchParams.get('q')).toBe('Fourth Wing Yarros');
    expect(u.searchParams.has('key')).toBe(false);
    const erlaubt = new Set(['q', 'maxResults', 'printType', 'langRestrict']);
    for (const k of u.searchParams.keys()) expect(erlaubt.has(k), k).toBe(true);
  });
});

// ===========================================================================
describe('REQ-130 AK-2 Barcode-Scan', () => {
  const nurGoogle = () =>
    http((u) => {
      if (istDnb(u) || u.includes('openlibrary')) return undefined; // 404 = nichts gefunden
      if (istGoogleSuche(u))
        return gJson([gVol('GscanX1', 'Onyx Storm', { isbn: ISBN, autor: 'Rebecca Yarros', subtitle: 'Hardcover' })]);
      return undefined;
    });

  it('[REQ-130/AK-2] Datenebene: nur Google Books liefert → ein Treffer mit Quelle google; Anfrage nur mit der ISBN, ohne Schlüssel', async () => {
    const h = nurGoogle();
    const t = await isbnSucheMit(h).suchen(ISBN);
    expect(t.map((x) => [x.quelle, x.angaben.titel])).toEqual([['google', 'Onyx Storm']]);
    const g = textUrls(h).filter(istGoogleSuche);
    expect(g).toHaveLength(1);
    // Seit 0.18.4 (REQ-175) zusätzlich der Einzelabruf: nur mit der von Google gelieferten Kennung, ohne Schlüssel.
    const uebrige = textUrls(h).filter((x) => x.includes('googleapis.com') && !istGoogleSuche(x));
    expect(uebrige.map((x) => new URL(x)).map((x) => x.pathname + x.search)).toEqual(['/books/v1/volumes/GscanX1']);
    const u = new URL(g[0]);
    expect([...u.searchParams.keys()]).toEqual(['q']);
    expect(u.searchParams.get('q')).toBe(`isbn:${ISBN}`);
    expect(g[0]).not.toMatch(/key=/i);
    // Barcode-Scan ohne Sprachfilter (Auslegung wie REQ-062)
    expect(g[0]).not.toMatch(/langRestrict/);
  });

  it('[REQ-130/AK-2] UI: Auswahlfenster zeigt den Treffer mit „Google Books“; Antippen füllt den Manuellen Eintrag wie REQ-062', async () => {
    const h = nurGoogle();
    let beiIsbn: ((isbn: string) => void) | null = null;
    const scanner = {
      starten: vi.fn(async (o: { beiIsbn: (isbn: string) => void }) => void (beiIsbn = o.beiIsbn)),
      lichtSetzen: vi.fn(async () => {}),
      beenden: vi.fn(async () => {}),
    };
    const repo = repoFake();
    render(<BuecherAnsicht repository={repo} bildspeicher={speicherFake()} barcodeScanner={scanner} isbnSuche={isbnSucheMit(h)} />);
    await screen.findByRole('heading', { name: 'Deine Bücher' }, W);
    await tippe(screen.getByRole('button', { name: 'Buch hinzufügen' }));
    const m = await screen.findByRole('menu', { name: 'Buch hinzufügen' }, W);
    await tippe(m.querySelector('[data-option="barcode"]')!);
    await vi.waitFor(() => expect(beiIsbn).not.toBeNull(), W);
    await act(async () => {
      beiIsbn!(ISBN);
      await new Promise((r) => setTimeout(r, 30));
    });
    const a = await screen.findByRole('dialog', { name: 'Gefundene Bücher' }, W);
    const t = [...a.querySelectorAll<HTMLElement>('[data-treffer]')];
    expect(t).toHaveLength(1);
    expect(t[0].getAttribute('data-quelle')).toBe('google');
    // Auswahlfenster beschriftet alle Quellen als „Quelle: <Name>“ (REQ-062)
    expect(norm(t[0].querySelector('[data-treffer-quelle]')?.textContent)).toMatch(/^(Quelle: )?Google Books$/);
    await tippe(t[0]);
    await vi.waitFor(() => expect(blatt()).not.toBeNull(), W);
    await warte(40);
    expect(feld('Titel').value).toBe('Onyx Storm');
    // Seit REQ-156: Vor- und Nachname getrennt.
    expect([feld('Vorname').value, feld('Nachname').value]).toEqual(['Rebecca', 'Yarros']);
    expect(repo.save).not.toHaveBeenCalled();
    // keine Anfrage enthält etwas anderes als die ISBN bzw. beim Einzelabruf (REQ-175) die Google-Kennung
    // (Cover-Abruf ausgenommen: Google-Bildserver mit Volume-Kennung)
    for (const u of textUrls(h)) if (!/\/volumes\/GscanX1$/.test(u)) expect(u).toContain(ISBN);
  });

  it('[REQ-130/AK-2] Format aus Google Books nur bei zuordenbarer Angabe, sonst leer (Auslegung)', () => {
    const [mit, ohne, klammer] = googleBooksTrefferLesen(
      gJson([gVol('Gfmt01', 'Mit', { subtitle: 'Hardcover' }), gVol('Gfmt02', 'Ohne', { subtitle: 'Roman' }), gVol('Gfmt03', 'Iron Flame (Paperback)')]),
    );
    expect(mit.angaben.format).toBe('print');
    expect(mit.angaben.unterformat).toBe('hardcover');
    expect(ohne.angaben.format).toBeUndefined();
    expect(ohne.angaben.unterformat).toBeUndefined();
    expect(klammer.angaben.format).toBe('print');
  });

  it('[REQ-130/AK-2] Negativfall: DNB und Open Library nicht erreichbar, Google liefert → Treffer statt Fehler', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const h = http((u) => (istGoogleSuche(u) ? gJson([gVol('Goff01', 'Nur Google', { isbn: ISBN })]) : null));
    const t = await isbnSucheMit(h).suchen(ISBN);
    expect(titel(t)).toEqual(['Nur Google']);
  });
});

// ===========================================================================
describe('REQ-130 AK-3 Sprachfilter', () => {
  const welt = () =>
    http((u) => {
      if (istDnb(u) || istOl(u)) return u.includes('dnb') ? dnbXml([]) : olJson([]);
      if (istGoogleSuche(u)) return gJson([gVol('Gde001', 'G1', { sprache: 'de' }), gVol('Gen002', 'G2', { sprache: 'en' })]);
      return undefined;
    });

  it('[REQ-130/AK-3] „Online suchen“, nur Deutsch: Anfrage an Google enthält die Sprachauswahl; G1 erscheint, G2 nicht', async () => {
    const h = welt();
    await onlineSuchen(h);
    await vi.waitFor(() => expect(onlineKacheln()).toHaveLength(1), W);
    expect(norm(onlineKacheln()[0].querySelector('[data-treffer-titel]')?.textContent)).toBe('G1');
    const g = textUrls(h).filter(istGoogleSuche);
    expect(g).toHaveLength(1);
    expect(new URL(g[0]).searchParams.get('langRestrict')).toBe('de');
  });

  it('[REQ-130/AK-3] „Cover online suchen“, nur Deutsch: Anfrage an Google enthält die Sprachauswahl; nur G1-Cover', async () => {
    const h = welt();
    await coverSuchen(h);
    await vi.waitFor(() => expect(coverKacheln()).toHaveLength(1), W);
    expect(coverKacheln()[0].getAttribute('data-quelle')).toBe('google');
    const g = textUrls(h).filter(istGoogleSuche);
    expect(g.length).toBeGreaterThanOrEqual(1);
    g.forEach((x) => expect(new URL(x).searchParams.get('langRestrict')).toBe('de'));
    // G2 (englisch) wurde nicht einmal als Bild angefordert
    expect(h.bild.mock.calls.some((c) => (c[0] as string).includes('Gen002'))).toBe(false);
  });

  it('[REQ-130/AK-3] Datenebene: nur Englisch → langRestrict=en, nur G2', async () => {
    const h = welt();
    const t = await onlineSucheMit(h).suchen('Fourth Wing', ['eng']);
    expect(titel(t)).toEqual(['G2']);
    expect(new URL(textUrls(h).filter(istGoogleSuche)[0]).searchParams.get('langRestrict')).toBe('en');
  });

  it('[REQ-130/AK-3] beide Sprachen: G1 und G2 erscheinen', async () => {
    const t = await onlineSucheMit(welt()).suchen('Fourth Wing', ['ger', 'eng']);
    expect(titel(t).sort()).toEqual(['G1', 'G2']);
  });

  it('[REQ-130/AK-3] Grenzfall: Google-Treffer ohne Sprachangabe entfällt in „Online suchen“, steht in der Cover-Suche hinten', async () => {
    const h = http((u) => {
      if (istDnb(u)) return dnbXml([]);
      if (istOl(u)) return olJson([]);
      if (istGoogleSuche(u)) return gJson([gVol('Gohne1', 'G-ohne', { sprache: null }), gVol('Gde0001', 'G-de')]);
      return undefined;
    }, [['Gohne1', png(2000, 3000, 1)], ['Gde0001', png(100, 150, 2)]]);
    expect(titel(await onlineSucheMit(h).suchen('X', ['ger']))).toEqual(['G-de']);
    // trotz größerer Fläche hinter dem Treffer mit passender Sprache (REQ-119 / REQ-130)
    expect(titel(await coverSucheMit(h).suchen('X', ['ger']))).toEqual(['G-de', 'G-ohne']);
  });
});

// ===========================================================================
describe('REQ-130 AK-4 Cover nach Qualität gemischt', () => {
  /** D1 400×600, O1 800×1200, G1 1000×1500, D2 800×1200 (alle deutsch). */
  const welt = () =>
    http(
      (u) => {
        if (istDnb(u)) return dnbXml([dnbSatz('D1', isbn13(1)), dnbSatz('D2', isbn13(2))]);
        if (istOl(u)) return olJson([olDok('O1', 1001)]);
        if (istGoogleSuche(u)) return gJson([gVol('GqualA', 'G1')]);
        return undefined;
      },
      [
        [isbn13(1), png(400, 600, 1)],
        [isbn13(2), png(800, 1200, 2)],
        ['/1001-', png(800, 1200, 3)],
        ['GqualA', png(1000, 1500, 4)],
      ],
    );

  it('[REQ-130/AK-4] Datenebene: Raster G1, O1, D2, D1', async () => {
    expect(titel(await coverSucheMit(welt()).suchen('Fourth Wing', ['ger']))).toEqual(['G1', 'O1', 'D2', 'D1']);
  });

  it('[REQ-130/AK-4] UI: Raster zeigt G1, O1, D2, D1 (Quelle und Bild)', async () => {
    await coverSuchen(welt());
    await vi.waitFor(() => expect(coverKacheln()).toHaveLength(4), W);
    expect(coverKacheln().map((k) => k.getAttribute('data-quelle'))).toEqual(['google', 'openlibrary', 'dnb', 'dnb']);
    expect(coverKacheln().map((k) => k.querySelector('img')!.getAttribute('src'))).toEqual([png(1000, 1500, 4), png(800, 1200, 3), png(800, 1200, 2), png(400, 600, 1)]);
  });

  it('[REQ-130/AK-4] Gleichstand: gleiche Fläche → abwechselnd DNB, Open Library, Google Books', async () => {
    const h = http((u) => {
      if (istDnb(u)) return dnbXml([dnbSatz('D1', isbn13(1)), dnbSatz('D2', isbn13(2))]);
      if (istOl(u)) return olJson([olDok('O1', 1001), olDok('O2', 1002)]);
      if (istGoogleSuche(u)) return gJson([gVol('GgleiA', 'G1'), gVol('GgleiB', 'G2')]);
      return undefined;
    }, [[isbn13(1), png(500, 800, 1)], [isbn13(2), png(500, 800, 2)], ['/1001-', png(500, 800, 3)], ['/1002-', png(500, 800, 4)], ['GgleiA', png(500, 800, 5)], ['GgleiB', png(500, 800, 6)]]);
    expect(titel(await coverSucheMit(h).suchen('X', ['ger']))).toEqual(['D1', 'O1', 'G1', 'D2', 'O2', 'G2']);
  });

  it('[REQ-130/AK-4] Fläche zählt, nicht Breite oder Höhe allein (300×2000 = 600 000 < 700×900 = 630 000)', async () => {
    const h = http((u) => {
      if (istDnb(u)) return dnbXml([dnbSatz('D1', isbn13(1))]);
      if (istOl(u)) return olJson([olDok('O1', 1001)]);
      if (istGoogleSuche(u)) return gJson([]);
      return undefined;
    }, [[isbn13(1), png(300, 2000, 1)], ['/1001-', png(700, 900, 2)]]);
    expect(titel(await coverSucheMit(h).suchen('X', ['ger']))).toEqual(['O1', 'D1']);
  });

  it('[REQ-130/AK-4] Bild mit unlesbaren Maßen (Fläche 0) steht hinter allen messbaren', async () => {
    const h = http((u) => {
      if (istDnb(u)) return dnbXml([dnbSatz('D1', isbn13(1))]);
      if (istOl(u)) return olJson([olDok('O1', 1001)]);
      if (istGoogleSuche(u)) return gJson([]);
      return undefined;
    }, [[isbn13(1), 'data:image/jpeg;base64,AAAA'], ['/1001-', png(10, 10, 2)]]);
    expect(titel(await coverSucheMit(h).suchen('X', ['ger']))).toEqual(['O1', 'D1']);
  });

  it('[REQ-130/AK-4] Google Books: das größte angebotene Bild wird angefordert (Auslegung)', async () => {
    const gross = 'https://books.google.com/books/content?id=GgrossX&printsec=frontcover&img=1&zoom=6';
    const h = http(
      (u) => {
        if (istDnb(u)) return dnbXml([]);
        if (istOl(u)) return olJson([]);
        if (istGoogleSuche(u)) return gJson([gVol('GgrossX', 'G1')]);
        if (istGoogleVolume(u))
          return JSON.stringify({ id: 'GgrossX', volumeInfo: { title: 'G1', language: 'de', imageLinks: { thumbnail: gBild('GgrossX'), medium: gBild('GgrossX', 'm'), extraLarge: gross } } });
        return undefined;
      },
      [['zoom=6', png(1280, 2000, 9)]],
    );
    const t = await coverSucheMit(h).suchen('X', ['ger']);
    expect(t.map((x) => x.angaben.cover)).toEqual([png(1280, 2000, 9)]);
    const vol = textUrls(h).filter(istGoogleVolume);
    expect(vol).toHaveLength(1);
    expect(new URL(vol[0]).pathname).toBe('/books/v1/volumes/GgrossX');
    expect(new URL(vol[0]).search).toBe('');
  });

  it('[REQ-130/AK-4] Fehler bei der Einzelabfrage des Volumes → Bild aus der Suche', async () => {
    const h = http((u) => {
      if (istDnb(u)) return dnbXml([]);
      if (istOl(u)) return olJson([]);
      if (istGoogleSuche(u)) return gJson([gVol('GfehlX', 'G1')]);
      if (istGoogleVolume(u)) return null;
      return undefined;
    }, [['GfehlX', png(128, 200, 1)]]);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const t = await coverSucheMit(h).suchen('X', ['ger']);
    expect(t.map((x) => x.angaben.cover)).toEqual([png(128, 200, 1)]);
  });

  it('[REQ-130/AK-4] höchstens 15; „Mehr laden“: angezeigte bleiben, nachgeladene nach derselben Regel dahinter', async () => {
    // 3 × 8 = 24 Cover; Fläche steigt mit der Nummer, Google am größten
    const h = http(
      (u) => {
        if (istDnb(u)) return dnbXml(Array.from({ length: 8 }, (_, i) => dnbSatz(`D${i + 1}`, isbn13(i + 1))));
        if (istOl(u)) return olJson(Array.from({ length: 8 }, (_, i) => olDok(`O${i + 1}`, 2001 + i)));
        if (istGoogleSuche(u)) return gJson(Array.from({ length: 8 }, (_, i) => gVol(`Gmehr${i + 1}`, `G${i + 1}`)));
        return undefined;
      },
      Array.from({ length: 8 }, (_, i) => [
        [isbn13(i + 1), png(100 + i, 100, 10 + i)],
        [`/${2001 + i}-`, png(200 + i, 100, 30 + i)],
        [`Gmehr${i + 1}&`, png(300 + i, 100, 50 + i)],
      ] as [string, string][]).flat(),
    );
    const lauf = coverSucheMit(h).starten('X', ['ger']);
    const s1 = await lauf.naechste();
    expect(s1.treffer).toHaveLength(15);
    expect(s1.weitere).toBe(true);
    expect(titel(s1.treffer)).toEqual(['G8', 'G7', 'G6', 'G5', 'G4', 'G3', 'G2', 'G1', 'O8', 'O7', 'O6', 'O5', 'O4', 'O3', 'O2']);
    const s2 = await lauf.naechste();
    expect(titel(s2.treffer)).toEqual(['O1', 'D8', 'D7', 'D6', 'D5', 'D4', 'D3', 'D2', 'D1']);
    expect(s2.weitere).toBe(false);
    const alle = [...titel(s1.treffer), ...titel(s2.treffer)];
    expect(new Set(alle).size).toBe(24);
  });
});

// ===========================================================================
describe('REQ-130 AK-5 Beschriftung und Duplikate', () => {
  const O1_BILD = png(600, 900, 7);
  const welt = () =>
    http(
      (u) => {
        if (istDnb(u)) return dnbXml([]);
        if (istOl(u)) return olJson([olDok('O1', 1001)]);
        if (istGoogleSuche(u)) return gJson([gVol('GbesA1', 'G1'), gVol('GbesA2', 'G2', { subtitle: 'Hardcover' }), gVol('GbesA3', 'G3')]);
        return undefined;
      },
      [
        ['/1001-', O1_BILD],
        ['GbesA1', png(500, 800, 1)],
        ['GbesA2', png(500, 800, 2)],
        ['GbesA3', O1_BILD], // byteidentisch mit O1
      ],
    );

  it('[REQ-130/AK-5] UI: unter G1 „Google Books“, unter G2 „Hardcover · Google Books“; von O1/G3 genau ein Cover', async () => {
    await coverSuchen(welt());
    await vi.waitFor(() => expect(coverKacheln()).toHaveLength(3), W);
    const k = coverKacheln();
    const text = (i: number) => norm(k[i].querySelector('[data-treffer-quelle]')?.textContent);
    const srcs = k.map((x) => x.querySelector('img')!.getAttribute('src'));
    expect(srcs.filter((s) => s === O1_BILD)).toHaveLength(1);
    expect(text(srcs.indexOf(png(500, 800, 1)))).toBe('Google Books');
    expect(text(srcs.indexOf(png(500, 800, 2)))).toBe('Hardcover · Google Books');
  });

  it('[REQ-130/AK-5] byteidentisch über Quellen: es bleibt das zuerst eingeordnete (O1 vor G3)', async () => {
    const t = await coverSucheMit(welt()).suchen('X', ['ger']);
    expect(titel(t)).toEqual(['O1', 'G1', 'G2']);
  });

  it('[REQ-130/AK-5] gleiche Volume-Kennung aus ISBN- und Titel-Suche erscheint nur einmal', async () => {
    const h = http((u) => {
      if (istDnb(u)) return dnbXml([]);
      if (istOl(u)) return olJson([]);
      if (istGoogleSuche(u)) return gJson([gVol('GdoppX', 'Harry', { isbn: ISBN }), ...(u.includes('isbn') ? [] : [gVol('GandrY', 'Anderes')])]);
      return undefined;
    });
    const t = await coverSucheMit(h).suchen(ISBN, ['ger'], { titel: 'Harry Potter', autor: 'Rowling' });
    expect(textUrls(h).filter(istGoogleSuche)).toHaveLength(2);
    expect(titel(t).filter((x) => x === 'Harry')).toHaveLength(1);
    expect(titel(t)).toContain('Anderes');
  });

  it('[REQ-130/AK-5] Negativfall: gleich groß, aber nicht byteidentisch → beide bleiben', async () => {
    const h = http((u) => {
      if (istDnb(u)) return dnbXml([]);
      if (istOl(u)) return olJson([olDok('O1', 1001)]);
      if (istGoogleSuche(u)) return gJson([gVol('GnichtA', 'G1')]);
      return undefined;
    }, [['/1001-', png(600, 900, 1)], ['GnichtA', png(600, 900, 2)]]);
    expect(titel(await coverSucheMit(h).suchen('X', ['ger']))).toEqual(['O1', 'G1']);
  });

  it('[REQ-130/AK-5] Duplikat zählt nicht gegen die 15: Ersatz rückt nach', async () => {
    const gleich = png(300, 400, 99);
    const h = http(
      (u) => {
        if (istDnb(u)) return dnbXml(Array.from({ length: 10 }, (_, i) => dnbSatz(`D${i + 1}`, isbn13(i + 1))));
        if (istOl(u)) return olJson([]);
        if (istGoogleSuche(u)) return gJson(Array.from({ length: 10 }, (_, i) => gVol(`Gdupl${i + 1}`, `G${i + 1}`)));
        return undefined;
      },
      [[isbn13(1), gleich], ['Gdupl1&', gleich]],
    );
    const t = await coverSucheMit(h).suchen('X', ['ger']);
    expect(t).toHaveLength(15);
    expect(t.filter((x) => x.angaben.cover === gleich)).toHaveLength(1);
  });
});

// ===========================================================================
describe('REQ-130 AK-6 Ausfall von Google Books', () => {
  const welt = (google: Antwort) =>
    http((u) => {
      if (istDnb(u)) return dnbXml([dnbSatz('D1', isbn13(1))]);
      if (istOl(u)) return olJson([olDok('O1', 1001)]);
      if (istGoogleSuche(u) || istGoogleVolume(u)) return google;
      return undefined;
    });

  it.each([
    ['HTTP 500', { status: 500, text: 'Server Error' }],
    ['HTTP 429 (Kontingent)', { status: 429, text: '{"error":{"code":429}}' }],
    ['nicht erreichbar', null],
    ['unlesbare Antwort', '<<<kein json'],
  ] as [string, Antwort][])('[REQ-130/AK-6] Google %s: „Online suchen“ zeigt DNB- und OL-Treffer ohne Hinweis', async (_n, google) => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await onlineSuchen(welt(google));
    await vi.waitFor(() => expect(onlineKacheln()).toHaveLength(2), W);
    expect(onlineKacheln().map((k) => k.getAttribute('data-quelle'))).toEqual(['dnb', 'openlibrary']);
    expect(document.querySelector('[data-online-suche-hinweis]')).toBeNull();
    expect(norm(onlineFenster()!.textContent)).not.toMatch(/Internetverbindung|Fehler|Google/);
  });

  it('[REQ-130/AK-6] Google nicht erreichbar: „Cover online suchen“ zeigt DNB- und OL-Cover ohne Hinweis', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await coverSuchen(welt(null));
    await vi.waitFor(() => expect(coverKacheln()).toHaveLength(2), W);
    expect(document.querySelector('[data-cover-suche-hinweis]')).toBeNull();
  });

  it('[REQ-130/AK-6] Google mit Fehler: Barcode-Scan liefert DNB- und OL-Treffer, kein Fehler', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const h = http((u) => {
      if (u.includes('dnb.de') && !u.includes('/mvb/')) return dnbXml([dnbSatz('D1', ISBN)]);
      if (u.includes('openlibrary')) return JSON.stringify({ [`ISBN:${ISBN}`]: { title: 'O1' } });
      if (u.includes('googleapis')) return { status: 503, text: '' };
      return undefined;
    });
    const t = await isbnSucheMit(h).suchen(ISBN);
    expect(t.map((x) => x.quelle).sort()).toEqual(['dnb', 'openlibrary']);
  });

  it('[REQ-130/AK-6] Grenzfall: alle drei Quellen nicht erreichbar → weiterhin „Keine Quelle erreichbar“ (Fehler)', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const h = http(() => null);
    await expect(onlineSucheMit(h).suchen('X', ['ger'])).rejects.toThrow();
    await expect(isbnSucheMit(h).suchen(ISBN)).rejects.toThrow();
  });
});
