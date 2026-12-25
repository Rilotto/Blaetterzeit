/**
 * Unit-Tests Sprint 15, Paket B: Google Books als dritte Quelle (REQ-130), Bildmaße, Qualitätsordnung.
 */
import { describe, expect, it, vi } from 'vitest';
import { bildFlaeche, bildMasse } from '@/barcode/bildmasse';
import {
  googleBildUrl,
  googleBooksIsbnUrl,
  googleBooksSucheUrl,
  googleBooksTrefferLesen,
  googleSprache,
  googleVolumeBild,
  groesstesBild,
} from '@/barcode/googlebooks';
import { coverSucheMit, isbnSucheMit, onlineSucheMit } from '@/barcode/suche';
import { coverReihenfolge, nachQualitaet, quellenMischen, trefferMischen, type Treffer } from '@/barcode/treffer';
import { coverBeschriftung } from '@/onlinesuche/CoverSuchfenster';

const ISBN = '9783551551672';
const b64 = (bytes: number[]) => btoa(String.fromCharCode(...bytes));
const u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
/** Minimaler PNG-Kopf (Signatur + IHDR) mit Breite/Höhe und Kennbyte, damit Bilder byteverschieden sind. */
const png = (w: number, h: number, kenn = 0) =>
  `data:image/png;base64,${b64([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, ...u32(w), ...u32(h), 8, 2, 0, 0, 0, kenn & 255])}`;
const jpeg = (w: number, h: number) =>
  `data:image/jpeg;base64,${b64([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xc0, 0, 11, 8, h >> 8, h & 255, w >> 8, w & 255, 3, 0, 0, 0])}`;

const titel = (t: Treffer[]) => t.map((x) => x.angaben.titel);
const tr = (quelle: Treffer['quelle'], t: string, extra: Partial<Treffer> = {}): Treffer => ({ quelle, angaben: { titel: t }, sprachen: ['ger'], ...extra });

const vol = (id: string, info: Record<string, unknown>) => ({ id, volumeInfo: { language: 'de', ...info } });
const gJson = (items: object[]) => JSON.stringify({ kind: 'books#volumes', totalItems: items.length, items });

describe('Bildmaße', () => {
  it('PNG und JPEG; unlesbar → 0', () => {
    expect(bildMasse(png(600, 950))).toEqual({ breite: 600, hoehe: 950 });
    expect(bildMasse(jpeg(400, 600))).toEqual({ breite: 400, hoehe: 600 });
    expect(bildFlaeche(png(1000, 1500))).toBe(1_500_000);
    expect(bildFlaeche('data:image/png;base64,%%%')).toBe(0);
    expect(bildFlaeche('kein bild')).toBe(0);
  });
});

describe('Google Books: Adressen und Parser', () => {
  it('ISBN-Anfrage nur mit ISBN, ohne Schlüssel; Suche mit Sprache', () => {
    const u = googleBooksIsbnUrl(ISBN);
    expect(decodeURIComponent(u)).toBe(`https://www.googleapis.com/books/v1/volumes?q=isbn:${ISBN}`);
    expect(u).not.toMatch(/key=/);
    expect(googleBooksSucheUrl('Fourth Wing', 15, ['ger'])).toMatch(/langRestrict=de/);
    expect(googleBooksSucheUrl('Fourth Wing', 15, ['eng'])).toMatch(/langRestrict=en/);
    expect(googleBooksSucheUrl('Fourth Wing', 15, ['ger', 'eng'])).not.toMatch(/langRestrict/);
    expect(decodeURIComponent(googleBooksSucheUrl('978-3-551-55167-2', 50))).toMatch(/q=isbn:9783551551672&maxResults=40/);
  });
  it('Sprache, Bildadresse, größtes Bild', () => {
    expect(googleSprache('de')).toBe('ger');
    expect(googleSprache('en-GB')).toBe('eng');
    expect(googleSprache('fr')).toBe('fre');
    expect(googleSprache('xx')).toBe('mis');
    expect(googleSprache(undefined)).toBeUndefined();
    expect(googleBildUrl('http://books.google.com/books/content?id=A&zoom=1&edge=curl&source=gbs_api')).toBe(
      'https://books.google.com/books/content?id=A&zoom=1&source=gbs_api',
    );
    expect(googleBildUrl('https://evil.example/x.jpg')).toBeUndefined();
    expect(groesstesBild({ thumbnail: 'http://books.google.com/t', large: 'http://books.google.com/l' })).toBe('https://books.google.com/l');
    expect(googleVolumeBild(JSON.stringify({ volumeInfo: { imageLinks: { medium: 'https://books.google.com/m' } } }))).toBe('https://books.google.com/m');
    expect(googleVolumeBild('kaputt')).toBeUndefined();
  });
  it('Volume → Treffer: Angaben, Format nur bei zuordenbarer Angabe, Kennung', () => {
    const [a, b, c] = googleBooksTrefferLesen(
      gJson([
        vol('VOL1aaaa', {
          title: 'Fourth Wing',
          authors: ['Rebecca Yarros'],
          publisher: 'dtv',
          publishedDate: '2023-10-12',
          pageCount: 704,
          industryIdentifiers: [{ type: 'ISBN_10', identifier: '3423283141' }, { type: 'ISBN_13', identifier: ISBN }],
          imageLinks: { thumbnail: 'http://books.google.com/books/content?id=VOL1aaaa&zoom=1' },
        }),
        vol('VOL2bbbb', { title: 'Onyx Storm', subtitle: 'Hardcover' }),
        vol('VOL3cccc', { title: 'Onyx Storm (Audio CD)', language: 'en' }),
        { id: 'x', volumeInfo: { subtitle: 'ohne Titel' } },
      ]),
    );
    expect(a).toMatchObject({
      quelle: 'google',
      ausgabe: 'VOL1aaaa',
      sprachen: ['ger'],
      coverUrl: 'https://books.google.com/books/content?id=VOL1aaaa&zoom=1',
      angaben: { titel: 'Fourth Wing', vorname: 'Rebecca', nachname: 'Yarros', verlag: 'dtv', erscheinungsjahr: 2023, seitenanzahl: 704, isbn: ISBN },
    });
    expect(a.angaben.format).toBeUndefined();
    expect(a.coverFormat).toBeUndefined();
    expect(b.coverFormat).toBe('hardcover');
    expect(b.angaben).toMatchObject({ format: 'print', unterformat: 'hardcover' });
    expect(c.coverFormat).toBeUndefined();
    expect(c.sprachen).toEqual(['eng']);
    expect(googleBooksTrefferLesen('kaputt')).toEqual([]);
    expect(googleBooksTrefferLesen('{}')).toEqual([]);
  });
  it('Beschriftung „Google Books“ bzw. „Hardcover · Google Books“ (REQ-130 AK-5)', () => {
    expect(coverBeschriftung({ quelle: 'google' })).toBe('Google Books');
    expect(coverBeschriftung({ quelle: 'google', coverFormat: 'hardcover' })).toBe('Hardcover · Google Books');
  });
});

describe('Mischen und Qualität', () => {
  it('drei Quellen abwechselnd mit Auffüllen (REQ-130 AK-1)', () => {
    const d = [tr('dnb', 'D1'), tr('dnb', 'D2')];
    const o = [tr('openlibrary', 'O1'), tr('openlibrary', 'O2')];
    const g = [tr('google', 'G1'), tr('google', 'G2'), tr('google', 'G3')];
    expect(titel(quellenMischen([d, o, g]))).toEqual(['D1', 'O1', 'G1', 'D2', 'O2', 'G2', 'G3']);
    expect(titel(trefferMischen(d, o, 15, g))).toEqual(['D1', 'O1', 'G1', 'D2', 'O2', 'G2', 'G3']);
    expect(titel(trefferMischen(d, o))).toEqual(['D1', 'O1', 'D2', 'O2']);
    expect(titel(coverReihenfolge(d, o, ['ger'], g))).toEqual(['D1', 'O1', 'G1', 'D2', 'O2', 'G2', 'G3']);
  });
  it('nachQualitaet: Fläche absteigend, Gleichstand stabil, ohne Sprachangabe hinten', () => {
    const l = [
      { treffer: tr('dnb', 'D1'), flaeche: 10 },
      { treffer: tr('openlibrary', 'O1'), flaeche: 40 },
      { treffer: tr('google', 'Gohne', { sprachen: undefined }), flaeche: 99 },
      { treffer: tr('google', 'G1'), flaeche: 40 },
      { treffer: tr('dnb', 'D2'), flaeche: 50 },
    ];
    expect(nachQualitaet(l, ['ger']).map((x) => x.treffer.angaben.titel)).toEqual(['D2', 'O1', 'G1', 'D1', 'Gohne']);
  });
});

// ------------------------------------------------------------------ Datenebene mit Fake-HTTP
type Antwort = string | null | undefined; // null = offline, undefined = 404
function httpFake(route: (u: string) => Antwort, bild: (u: string) => string | null) {
  return {
    text: vi.fn(async (u: string) => {
      const a = route(u);
      if (a === null) throw new TypeError('offline');
      return a === undefined ? { status: 404, text: '' } : { status: 200, text: a };
    }),
    bild: vi.fn(async (u: string) => bild(u)),
  };
}
const dnbSatz = (t: string, isbn: string) => `<record xmlns="http://www.loc.gov/MARC21/slim"><controlfield tag="001">${t}</controlfield>
  <datafield tag="020" ind1=" " ind2=" "><subfield code="a">${isbn}</subfield></datafield>
  <datafield tag="041" ind1=" " ind2=" "><subfield code="a">ger</subfield></datafield>
  <datafield tag="245" ind1="1" ind2="0"><subfield code="a">${t}</subfield></datafield></record>`;
function isbn13(n: number) {
  const k = `978300${String(n).padStart(6, '0')}`;
  const s = [...k].reduce((a, c, i) => a + Number(c) * (i % 2 ? 3 : 1), 0);
  return k + ((10 - (s % 10)) % 10);
}

describe('Suchen mit Google Books', () => {
  it('Online suchen: D1, O1, G1, D2, O2, G2, G3; Google-Treffer mit Quelle google (AK-1)', async () => {
    const http = httpFake(
      (u) =>
        u.includes('dnb.de')
          ? `<r>${dnbSatz('D1', isbn13(1))}${dnbSatz('D2', isbn13(2))}</r>`
          : u.includes('openlibrary')
            ? JSON.stringify({ docs: [{ title: 'O1', language: ['ger'] }, { title: 'O2', language: ['ger'] }] })
            : gJson([vol('G1aaaa', { title: 'G1' }), vol('G2aaaa', { title: 'G2' }), vol('G3aaaa', { title: 'G3' })]),
      () => null,
    );
    const t = await onlineSucheMit(http).suchen('Fourth Wing', ['ger']);
    expect(titel(t)).toEqual(['D1', 'O1', 'G1', 'D2', 'O2', 'G2', 'G3']);
    expect(t[2].quelle).toBe('google');
  });
  it('Sprachfilter: englischer Google-Treffer entfällt (AK-3)', async () => {
    const http = httpFake(
      (u) => (u.includes('googleapis') ? gJson([vol('G1aaaa', { title: 'G1' }), vol('G2aaaa', { title: 'G2', language: 'en' })]) : undefined),
      () => null,
    );
    expect(titel(await onlineSucheMit(http).suchen('X', ['ger']))).toEqual(['G1']);
    expect(http.text.mock.calls.map((c) => c[0] as string).find((u) => u.includes('googleapis'))).toMatch(/langRestrict=de/);
  });
  it('Barcode: nur Google liefert; nur ISBN und Google-Kennung gehen an Google (AK-2)', async () => {
    const http = httpFake((u) => (u.includes('googleapis') ? gJson([vol('G1aaaa', { title: 'Nur Google' })]) : undefined), () => null);
    const t = await isbnSucheMit(http).suchen(ISBN);
    expect(t.map((x) => [x.quelle, x.angaben.titel])).toEqual([['google', 'Nur Google']]);
    const g = http.text.mock.calls.map((c) => c[0] as string).filter((u) => u.includes('googleapis'));
    expect(g.map((u) => decodeURIComponent(u))).toEqual([`https://www.googleapis.com/books/v1/volumes?q=isbn:${ISBN}`, 'https://www.googleapis.com/books/v1/volumes/G1aaaa']);
  });
  it('Ausfall von Google Books wird still übergangen; alle aus → Fehler (AK-6)', async () => {
    const http = httpFake((u) => (u.includes('googleapis') ? null : u.includes('dnb.de') ? `<r>${dnbSatz('D1', isbn13(1))}</r>`
      : JSON.stringify({ docs: [{ title: 'O1', language: ['ger'] }] })), () => null);
    expect(titel(await onlineSucheMit(http).suchen('X', ['ger']))).toEqual(['D1', 'O1']);
    expect(titel(await isbnSucheMit(http).suchen(ISBN))).toEqual(['D1']); // Books-API-Format fehlt im Fake
    const aus = httpFake(() => null, () => null);
    await expect(onlineSucheMit(aus).suchen('X', ['ger'])).rejects.toBeTruthy();
    await expect(coverSucheMit(aus).suchen('X', ['ger'])).rejects.toBeTruthy();
    await expect(isbnSucheMit(aus).suchen(ISBN)).rejects.toBeTruthy();
    // DNB und Open Library aus, Google erreichbar ohne Treffer → keine Treffer statt Fehler
    const nurGoogleLeer = httpFake((u) => (u.includes('googleapis') ? gJson([]) : null), () => null);
    await expect(onlineSucheMit(nurGoogleLeer).suchen('X', ['ger'])).resolves.toEqual([]);
    await expect(coverSucheMit(nurGoogleLeer).suchen('X', ['ger'])).resolves.toEqual([]);
    await expect(isbnSucheMit(nurGoogleLeer).suchen(ISBN)).resolves.toEqual([]);
    // Google mit HTTP 429 (Kontingent): still übergangen
    const kontingent = { ...http, text: vi.fn(async (u: string) => (u.includes('googleapis') ? { status: 429, text: '' } : http.text(u))) };
    expect(titel(await onlineSucheMit(kontingent).suchen('X', ['ger']))).toEqual(['D1', 'O1']);
  });
});

describe('Cover online suchen: Qualität, Duplikate, größtes Google-Bild', () => {
  // D1 400×600, O1 800×1200, G1 1000×1500, D2 800×1200 → G1, O1, D2, D1 (REQ-130 AK-4)
  const groessen: Record<string, string> = {
    [isbn13(1)]: png(400, 600, 1),
    '/b/id/501-': png(800, 1200, 2),
    G1: png(1000, 1500, 3),
    [isbn13(2)]: png(800, 1200, 4),
  };
  const bildVon = (u: string) => Object.entries(groessen).find(([k]) => u.includes(k))?.[1] ?? null;
  const route = (google: object[], volume?: (u: string) => Antwort) => (u: string) =>
    u.includes('dnb.de')
      ? `<r>${dnbSatz('D1', isbn13(1))}${dnbSatz('D2', isbn13(2))}</r>`
      : u.includes('openlibrary')
        ? JSON.stringify({ docs: [{ title: 'O1', cover_i: 501, language: ['ger'] }] })
        : /volumes\/[A-Za-z0-9_-]+$/.test(u)
          ? volume?.(u)
          : gJson(google);

  it('gemischt nach Bildfläche (AK-4)', async () => {
    const http = httpFake(route([vol('G1aaaa', { title: 'G1', imageLinks: { thumbnail: 'https://books.google.com/G1' } })]), bildVon);
    expect(titel(await coverSucheMit(http).suchen('X', ['ger']))).toEqual(['G1', 'O1', 'D2', 'D1']);
  });

  it('byteidentisches Bild aus Google und Open Library nur einmal (AK-5)', async () => {
    groessen.G3 = groessen['/b/id/501-'];
    const http = httpFake(route([vol('G3aaaa', { title: 'G3', imageLinks: { thumbnail: 'https://books.google.com/G3' } })]), bildVon);
    expect(titel(await coverSucheMit(http).suchen('X', ['ger']))).toEqual(['O1', 'D2', 'D1']);
    delete groessen.G3;
  });

  it('gleiche Volume-Kennung aus ISBN- und Titel-Suche nur einmal', async () => {
    const g = [vol('G1aaaa', { title: 'G1', imageLinks: { thumbnail: 'https://books.google.com/G1' } })];
    const http = httpFake((u) => (u.includes('googleapis') && !/volumes\//.test(u) ? gJson(g) : u.includes('googleapis') ? undefined : null), bildVon);
    expect(titel(await coverSucheMit(http).suchen(ISBN, ['ger'], { titel: 'HP' }))).toEqual(['G1']);
  });

  it('größtes Bild aus dem einzelnen Volume; Fehler → Bild aus der Suche', async () => {
    const g = [
      vol('Gbig1111', { title: 'Groß', imageLinks: { thumbnail: 'https://books.google.com/klein1' } }),
      vol('Gfail222', { title: 'Fehler', imageLinks: { thumbnail: 'https://books.google.com/klein2' } }),
    ];
    const http = httpFake(
      route(g, (u) => (u.endsWith('Gbig1111') ? JSON.stringify({ volumeInfo: { imageLinks: { extraLarge: 'https://books.google.com/riesig' } } }) : null)),
      (u) => (u.endsWith('riesig') ? png(1200, 1800, 9) : u.endsWith('klein2') ? png(128, 190, 8) : u.endsWith('klein1') ? png(128, 190, 7) : bildVon(u)),
    );
    const t = await coverSucheMit(http).suchen('X', ['ger']);
    expect(titel(t)).toEqual(['Groß', 'O1', 'D2', 'D1', 'Fehler']);
    expect(http.bild.mock.calls.map((c) => c[0])).not.toContain('https://books.google.com/klein1');
  });

  it('Mehr laden: Angezeigtes bleibt, nachgeladene dahinter nach derselben Regel', async () => {
    const dnb = `<r>${Array.from({ length: 40 }, (_, i) => dnbSatz(`D${i + 1}`, isbn13(i + 1))).join('')}</r>`;
    const http = httpFake((u) => (u.includes('dnb.de') ? dnb : undefined), (u) => {
      const n = Number(/(\d{6})\d$/.exec(u)?.[1] ?? 0);
      return png(100 + n, 100, n); // spätere Treffer größer
    });
    const lauf = coverSucheMit(http).starten('X', ['ger']);
    const s1 = (await lauf.naechste(15)).treffer;
    const s2 = (await lauf.naechste(15)).treffer;
    const s3 = await lauf.naechste(15);
    // Seite 1: die größten der ersten 30 (D30…D16), Seite 2: die größten aus Rest + D31–D40
    expect(titel(s1)).toEqual(Array.from({ length: 15 }, (_, i) => `D${30 - i}`));
    expect(titel(s2)).toEqual(Array.from({ length: 15 }, (_, i) => `D${40 - i}`).slice(0, 10).concat(['D15', 'D14', 'D13', 'D12', 'D11']));
    expect(titel(s3.treffer)).toEqual(['D10', 'D9', 'D8', 'D7', 'D6', 'D5', 'D4', 'D3', 'D2', 'D1']);
    expect(s3.weitere).toBe(false);
  });

  it('höchstens 10 Volume-Detailabfragen je Ladevorgang; übrige nutzen das Bild aus der Suche', async () => {
    const g = Array.from({ length: 25 }, (_, i) =>
      vol(`Gv${String(i).padStart(4, '0')}`, { title: `G${i}`, imageLinks: { thumbnail: `https://books.google.com/k${i}` } }),
    );
    const http = httpFake(
      (u) => (u.includes('googleapis') && !/volumes\//.test(u) ? gJson(g) : u.includes('googleapis') ? JSON.stringify({ volumeInfo: {} }) : null),
      (u) => png(100 + Number(/k(\d+)$/.exec(u)?.[1] ?? 0), 150, Number(/k(\d+)$/.exec(u)?.[1] ?? 0) + 1),
    );
    const details = () => http.text.mock.calls.map((c) => c[0] as string).filter((u) => /volumes\//.test(u)).length;
    const lauf = coverSucheMit(http).starten('X', ['ger']);
    await lauf.naechste(5);
    expect(details()).toBe(10);
    await lauf.naechste(5);
    expect(details()).toBeLessThanOrEqual(20);
  });
});
