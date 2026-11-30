/**
 * Unit-Tests Sprint 14, Paket B: zentrale Formatzuordnung (REQ-062 AK-10, REQ-118 AK-23), Zusatzsuche (AK-18),
 * alle Ausgaben bei Open Library (AK-19), Sprachklassen (AK-20, REQ-119 AK-8), Duplikate (AK-21),
 * „Mehr laden“ (AK-22) und Beschriftung (AK-7/AK-23).
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { coverFormatAus, formatAus, formatZuordnen } from '@/barcode/formatzuordnung';
import { coverSucheMit, coverSuchtexte, type CoverSuche } from '@/barcode/suche';
import { coverReihenfolge, dnbTrefferLesen, duplikateEntfernen, openLibraryAusgabenLesen, type Treffer } from '@/barcode/treffer';
import CoverSuchfenster, { coverBeschriftung, zusatzFuer } from '@/onlinesuche/CoverSuchfenster';
import { InMemoryEinstellungRepository } from '@/storage';

afterEach(cleanup);

const ISBN = '9783551551672';
const bild = (u: string) => `data:image/png;base64,${encodeURIComponent(u)}`;
const tr = (quelle: Treffer['quelle'], titel: string, extra: Partial<Treffer> = {}): Treffer => ({
  quelle,
  angaben: { titel },
  coverUrl: `https://cover/${quelle}/${titel}`,
  sprachen: ['ger'],
  ...extra,
});
const titel = (t: Treffer[]) => t.map((x) => x.angaben.titel);

describe('Formatzuordnung (zentral)', () => {
  it.each([
    ['Hardcover', undefined, 'hardcover', 'hardcover'],
    ['hardcover', undefined, 'hardcover', 'hardcover'],
    ['geb.', undefined, 'hardcover', 'hardcover'],
    ['gebunden', undefined, 'hardcover', 'hardcover'],
    ['Paperback', undefined, 'paperback', 'paperback'],
    ['Mass Market Paperback', undefined, 'taschenbuch', 'taschenbuch'],
    ['Taschenbuch', undefined, 'taschenbuch', 'taschenbuch'],
    ['kart.', 210, 'paperback', 'paperback'],
    ['kartoniert', 200, 'paperback', 'paperback'],
    ['kart.', 199, 'taschenbuch', 'taschenbuch'],
    ['Broschur', 180, 'taschenbuch', 'taschenbuch'],
    ['kart.', undefined, 'taschenbuch', undefined],
    ['Broschur', undefined, 'taschenbuch', undefined],
    ['Audio CD', undefined, undefined, undefined],
  ] as const)('„%s“ (Höhe %s mm) → Scan %s, Cover %s', (angabe, hoehe, scan, cover) => {
    expect(formatAus(angabe, hoehe).unterformat).toBe(scan);
    expect(coverFormatAus(angabe, hoehe)).toBe(cover);
  });
  it('nichts → nichts', () => {
    expect(formatZuordnen(undefined)).toBeUndefined();
    expect(formatAus('')).toEqual({});
  });
});

describe('DNB: Format mit Höhe und Datensatz-Kennung', () => {
  const rec = (idn: string, bezug: string, hoehe?: string) => `
    <record xmlns="http://www.loc.gov/MARC21/slim">
      <controlfield tag="001">${idn}</controlfield>
      <datafield tag="020" ind1=" " ind2=" "><subfield code="a">${ISBN}</subfield><subfield code="c">${bezug}</subfield></datafield>
      <datafield tag="245" ind1="1" ind2="0"><subfield code="a">T${idn}</subfield></datafield>
      ${hoehe ? `<datafield tag="300" ind1=" " ind2=" "><subfield code="a">300 S.</subfield><subfield code="c">${hoehe}</subfield></datafield>` : ''}
    </record>`;
  it('kart. 21 cm → Paperback, 18 cm → Taschenbuch, ohne Höhe: Scan Taschenbuch, Cover ohne Format', () => {
    const t = dnbTrefferLesen(`<r>${rec('1', 'kart. : EUR 12.00', '21 cm')}${rec('2', 'kart.', '18 cm')}${rec('3', 'kart.')}${rec('4', 'geb.')}</r>`);
    expect(t.map((x) => x.angaben.unterformat)).toEqual(['paperback', 'taschenbuch', 'taschenbuch', 'hardcover']);
    expect(t.map((x) => x.coverFormat)).toEqual(['paperback', 'taschenbuch', undefined, 'hardcover']);
    expect(t.map((x) => x.ausgabe)).toEqual(['1', '2', '3', '4']);
  });
});

describe('Beschriftung „<Format> · <Quelle>“', () => {
  it('mit und ohne Format', () => {
    expect(coverBeschriftung({ quelle: 'dnb', coverFormat: 'hardcover' })).toBe('Hardcover · DNB');
    expect(coverBeschriftung({ quelle: 'openlibrary', coverFormat: 'paperback' })).toBe('Paperback · Open Library');
    expect(coverBeschriftung({ quelle: 'openlibrary', coverFormat: 'taschenbuch' })).toBe('Taschenbuch · Open Library');
    expect(coverBeschriftung({ quelle: 'dnb' })).toBe('DNB');
  });
});

describe('Suchtexte (AK-18)', () => {
  it('ISBN + Titel Autor; ohne Autor nur Titel; ohne Titel nur ISBN; Freitext unverändert', () => {
    expect(coverSuchtexte(ISBN, { titel: 'HP', autor: 'JKR' })).toEqual([ISBN, 'HP JKR']);
    expect(coverSuchtexte('978-3-551-55167-2', { titel: 'HP' })).toEqual([ISBN, 'HP']);
    expect(coverSuchtexte(ISBN, { titel: '  ', autor: 'JKR' })).toEqual([ISBN]);
    expect(coverSuchtexte('Fourth Wing', { titel: 'X' })).toEqual(['Fourth Wing']);
    expect(coverSuchtexte('   ')).toEqual([]);
    expect(zusatzFuer('Fourth Wing', { titel: 'X' })).toBeUndefined();
    expect(zusatzFuer(ISBN, { titel: 'X' })).toEqual({ titel: 'X' });
  });
});

describe('Reihenfolge und Duplikate', () => {
  it('passende Sprache zuerst abwechselnd, dann ohne Sprachangabe, andere entfallen (AK-20)', () => {
    const d = [tr('dnb', 'D1'), tr('dnb', 'D2', { sprachen: undefined })];
    const o = [tr('openlibrary', 'O1'), tr('openlibrary', 'O2', { sprachen: undefined }), tr('openlibrary', 'O3', { sprachen: ['eng'] })];
    expect(titel(coverReihenfolge(d, o, ['ger']))).toEqual(['D1', 'O1', 'D2', 'O2']);
    expect(titel(coverReihenfolge(d, o))).toEqual(['D1', 'O1', 'D2', 'O2', 'O3']);
  });
  it('gleiche Ausgabe bzw. gleiche Bild-URL nur einmal, der erste bleibt (AK-21)', () => {
    const t = duplikateEntfernen([
      tr('openlibrary', 'E1', { ausgabe: 'OL1M' }),
      tr('openlibrary', 'E1b', { ausgabe: 'OL1M' }),
      tr('openlibrary', 'E2', { coverUrl: 'https://same' }),
      tr('openlibrary', 'E3', { coverUrl: 'https://same' }),
      tr('dnb', 'X', { ausgabe: 'OL1M' }),
    ]);
    expect(titel(t)).toEqual(['E1', 'E2', 'X']);
  });
  it('Ausgaben eines Werks: nur mit Cover, Sprache, Format, Kennung', () => {
    const json = JSON.stringify({
      entries: [
        { key: '/books/OL1M', covers: [11], languages: [{ key: '/languages/ger' }], physical_format: 'Hardcover' },
        { key: '/books/OL2M', covers: [-1] },
        { key: '/books/OL3M', covers: [33], physical_format: 'Audio CD' },
      ],
    });
    expect(openLibraryAusgabenLesen(json, '/works/OL9W')).toEqual([
      { quelle: 'openlibrary', angaben: {}, coverUrl: 'https://covers.openlibrary.org/b/id/11-L.jpg', sprachen: ['ger'], ausgabe: 'OL1M', coverFormat: 'hardcover', werk: '/works/OL9W' },
      { quelle: 'openlibrary', angaben: {}, coverUrl: 'https://covers.openlibrary.org/b/id/33-L.jpg', ausgabe: 'OL3M', werk: '/works/OL9W' },
    ]);
    expect(openLibraryAusgabenLesen('kaputt')).toEqual([]);
  });
});

// ------------------------------------------------------------------ Datenebene mit Fake-HTTP
/** Prüfziffer-gültige ISBN-13 aus laufender Nummer. */
function isbn13(n: number) {
  const k = `978300${String(n).padStart(6, '0')}`;
  const s = [...k].reduce((a, c, i) => a + Number(c) * (i % 2 ? 3 : 1), 0);
  return k + ((10 - (s % 10)) % 10);
}
const dnbXml = (n: number, start = 1) =>
  `<r>${Array.from({ length: n }, (_, i) => {
    const k = start + i;
    return `<record xmlns="http://www.loc.gov/MARC21/slim"><controlfield tag="001">D${k}</controlfield>
      <datafield tag="020" ind1=" " ind2=" "><subfield code="a">${isbn13(k)}</subfield></datafield>
      <datafield tag="041" ind1=" " ind2=" "><subfield code="a">ger</subfield></datafield>
      <datafield tag="245" ind1="1" ind2="0"><subfield code="a">D${k}</subfield></datafield></record>`;
  }).join('')}</r>`;

function httpFake(antworten: (url: string) => string | null) {
  return {
    text: vi.fn(async (url: string) => {
      const a = antworten(url);
      return a === null ? Promise.reject(new TypeError('offline')) : { status: 200, text: a };
    }),
    bild: vi.fn(async (url: string): Promise<string | null> => bild(url)),
  };
}

describe('coverSucheMit: Zusatzsuche, Ausgaben, Mehr laden', () => {
  it('ISBN mit Titel/Autor: je Quelle ISBN- und Titel-Anfrage; Werk-Ausgaben werden geladen (AK-18/AK-19)', async () => {
    const werk = JSON.stringify({ docs: [{ key: '/works/OL9W', title: 'HP', language: ['ger'], cover_i: 1, cover_edition_key: 'OL1M' }] });
    const ausgaben = JSON.stringify({
      entries: [1, 2, 3, 4, 5].map((n) => ({ key: `/books/OL${n}M`, covers: [n], languages: [{ key: '/languages/ger' }] })),
    });
    const http = httpFake((u) => (u.includes('dnb.de') ? '<r/>' : u.includes('/editions.json') ? ausgaben : werk));
    const t = await coverSucheMit(http).suchen(ISBN, ['ger'], { titel: 'Harry Potter', autor: 'J. K. Rowling' });
    const urls = http.text.mock.calls.map((c) => decodeURIComponent(c[0] as string));
    expect(urls.filter((u) => u.includes('dnb.de') && u.includes(`num=${ISBN}`))).toHaveLength(1);
    expect(urls.filter((u) => u.includes('dnb.de') && u.includes('woe="Harry"') && u.includes('woe="Rowling"'))).toHaveLength(1);
    expect(urls.filter((u) => u.includes('search.json') && u.includes(ISBN))).toHaveLength(1);
    expect(urls.filter((u) => u.includes('search.json') && u.includes('Harry Potter J. K. Rowling'))).toHaveLength(1);
    // Werk nur einmal nachgeladen, obwohl beide Suchen es liefern.
    expect(urls.filter((u) => u === 'https://openlibrary.org/works/OL9W/editions.json?limit=100')).toHaveLength(1);
    // Alle fünf Ausgaben, OL1M (Vertreter und Ausgabe) nur einmal.
    expect(t.map((x) => x.ausgabe)).toEqual(['OL1M', 'OL2M', 'OL3M', 'OL4M', 'OL5M']);
  });

  it('35 Cover: Seiten zu 15, 15, 5; danach keine weiteren (AK-22)', async () => {
    const http = httpFake((u) => (u.includes('dnb.de') ? dnbXml(35) : JSON.stringify({ docs: [] })));
    const lauf = coverSucheMit(http).starten('Harry Potter', ['ger']);
    const s1 = await lauf.naechste(15);
    expect(titel(s1.treffer)).toEqual(Array.from({ length: 15 }, (_, i) => `D${i + 1}`));
    expect(s1.weitere).toBe(true);
    const s2 = await lauf.naechste(15);
    expect(titel(s2.treffer)).toEqual(Array.from({ length: 15 }, (_, i) => `D${i + 16}`));
    const s3 = await lauf.naechste(15);
    expect(s3.treffer).toHaveLength(5);
    expect(s3.weitere).toBe(false);
    expect((await lauf.naechste(15)).treffer).toEqual([]);
  });

  it('Abwechslung läuft über die Seitengrenze fort (D1–D18, O1–O17)', async () => {
    const ol = JSON.stringify({ docs: Array.from({ length: 17 }, (_, i) => ({ title: `O${i + 1}`, cover_i: 1000 + i, language: ['ger'] })) });
    const http = httpFake((u) => (u.includes('dnb.de') ? dnbXml(18) : ol));
    const lauf = coverSucheMit(http).starten('X', ['ger']);
    const s1 = await lauf.naechste(15);
    const s2 = await lauf.naechste(15);
    const s3 = await lauf.naechste(15);
    const soll: string[] = [];
    for (let i = 1; i <= 18; i++) soll.push(`D${i}`, ...(i <= 17 ? [`O${i}`] : []));
    expect(titel([...s1.treffer, ...s2.treffer, ...s3.treffer])).toEqual(soll);
    expect(titel(s2.treffer)[0]).toBe('O8');
    expect(s3.weitere).toBe(false);
  });

  it('editions.json wird mit offset nachgeblättert, erst wenn Cover gebraucht werden', async () => {
    const seite = (offset: number, n: number) =>
      JSON.stringify({ size: 130, entries: Array.from({ length: n }, (_, i) => ({ key: `/books/OL${offset + i + 1}M`, covers: [offset + i + 1], languages: [{ key: '/languages/ger' }] })) });
    const http = httpFake((u) => {
      if (u.includes('dnb.de')) return '<r/>';
      if (u.includes('editions.json')) return u.includes('offset=100') ? seite(100, 30) : seite(0, 100);
      return JSON.stringify({ docs: [{ key: '/works/OL1W', title: 'W', cover_i: 1, language: ['ger'] }] });
    });
    const lauf = coverSucheMit(http).starten('X', ['ger']);
    const ausgabenUrls = () => http.text.mock.calls.map((c) => c[0] as string).filter((u) => u.includes('editions.json'));
    // 75 Cover angezeigt, 90 geladen (Vorrat der Qualitätsordnung, REQ-130): erste Seite der Ausgaben genügt
    for (let i = 0; i < 5; i++) await lauf.naechste(15);
    expect(ausgabenUrls()).toEqual(['https://openlibrary.org/works/OL1W/editions.json?limit=100']);
    const rest: Treffer[] = [];
    for (let i = 0; i < 4; i++) rest.push(...(await lauf.naechste(15)).treffer);
    expect(ausgabenUrls()).toEqual(['https://openlibrary.org/works/OL1W/editions.json?limit=100', 'https://openlibrary.org/works/OL1W/editions.json?limit=100&offset=100']);
    expect(rest.map((t) => t.ausgabe).at(-1)).toBe('OL130M');
    expect(rest).toHaveLength(55);
  });

  it('nicht ladbare Cover werden übersprungen und durch die nächsten ersetzt', async () => {
    const http = httpFake((u) => (u.includes('dnb.de') ? dnbXml(20) : JSON.stringify({ docs: [] })));
    http.bild.mockImplementation(async (u: string) => (u.endsWith(isbn13(2)) || u.endsWith(isbn13(3)) ? null : bild(u)));
    const s = await coverSucheMit(http).starten('X', ['ger']).naechste(15);
    expect(s.treffer).toHaveLength(15);
    expect(titel(s.treffer)).not.toContain('D2');
    expect(titel(s.treffer)).not.toContain('D3');
    expect(titel(s.treffer).at(-1)).toBe('D17');
  });

  it('beide Quellen nicht erreichbar → Fehler', async () => {
    await expect(coverSucheMit(httpFake(() => null)).suchen('X', ['ger'])).rejects.toBeTruthy();
  });
});

// ------------------------------------------------------------------ Fenster
async function warte(ms = 30) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

describe('Fenster: „Mehr laden“ und Beschriftung', () => {
  const zeige = (suche: CoverSuche) =>
    render(<CoverSuchfenster suche={suche} vorbelegung="Fourth Wing" einstellungRepository={new InMemoryEinstellungRepository()} onZurueck={() => {}} onWahl={() => {}} />);
  const kacheln = () => document.querySelectorAll('[data-cover-treffer]');
  const mehr = () => screen.queryByRole('button', { name: 'Mehr laden' });

  it('einfache Suche mit 35 Covern: 15, 30, 35; Schaltfläche verschwindet; Angezeigtes bleibt an seinem Platz', async () => {
    const liste = Array.from({ length: 35 }, (_, i) => ({ ...tr('dnb', `D${i + 1}`), angaben: { titel: `D${i + 1}`, cover: bild(`D${i + 1}`) } }));
    zeige({ suchen: vi.fn(async () => liste) });
    await warte();
    expect(kacheln()).toHaveLength(15);
    const erste = Array.from(kacheln()).map((k) => k.querySelector('img')!.getAttribute('src'));
    await act(async () => fireEvent.click(mehr()!));
    expect(kacheln()).toHaveLength(30);
    expect(Array.from(kacheln()).slice(0, 15).map((k) => k.querySelector('img')!.getAttribute('src'))).toEqual(erste);
    expect(mehr()).not.toBeNull();
    await act(async () => fireEvent.click(mehr()!));
    expect(kacheln()).toHaveLength(35);
    expect(mehr()).toBeNull();
  });

  it('Suchlauf: lädt erst beim Antippen nach; nichts Neues → Schaltfläche weg; Beschriftung „<Format> · <Quelle>“', async () => {
    const seite = (n: number, start: number) =>
      Array.from({ length: n }, (_, i) => ({ quelle: 'openlibrary' as const, coverFormat: 'paperback' as const, angaben: { titel: `O${start + i}`, cover: bild(`O${start + i}`) } }));
    const naechste = vi.fn().mockResolvedValueOnce({ treffer: seite(15, 1), weitere: true }).mockResolvedValueOnce({ treffer: [], weitere: false });
    const starten = vi.fn(() => ({ naechste }));
    zeige({ suchen: vi.fn(), starten });
    await warte();
    expect(starten).toHaveBeenCalledWith('Fourth Wing', ['ger']);
    expect(naechste).toHaveBeenCalledTimes(1);
    expect(kacheln()).toHaveLength(15);
    expect(kacheln()[0].querySelector('[data-treffer-quelle]')).toHaveTextContent('Paperback · Open Library');
    await act(async () => fireEvent.click(mehr()!));
    await warte();
    expect(naechste).toHaveBeenCalledTimes(2);
    expect(kacheln()).toHaveLength(15);
    expect(mehr()).toBeNull();
  });

  it('ISBN-Vorbelegung: Zusatz Titel/Autor wird an die Suche übergeben', async () => {
    const suchen = vi.fn(async () => []);
    render(
      <CoverSuchfenster
        suche={{ suchen }}
        vorbelegung={ISBN}
        zusatz={{ titel: 'HP', autor: 'JKR' }}
        einstellungRepository={new InMemoryEinstellungRepository()}
        onZurueck={() => {}}
        onWahl={() => {}}
      />,
    );
    await warte();
    expect(suchen).toHaveBeenCalledWith(ISBN, ['ger'], { titel: 'HP', autor: 'JKR' });
  });
});
