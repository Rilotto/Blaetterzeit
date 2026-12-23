// Fehlende Angaben neuer Bücher ergänzen (REQ-175).
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ERGAENZEN_FRIST_MS, trefferErgaenzen } from '@/barcode/ergaenzen';
import type { HttpClient } from '@/barcode/http';
import { isbn13 } from '@/barcode/isbn';
import { isbnSucheMit, onlineSucheMit, type OnlineSuche } from '@/barcode/suche';
import type { Treffer } from '@/barcode/treffer';
import { buchAusEingaben, eingabenAusVorbelegung } from '@/buchanlegen/eingabe';
import Suchfenster from '@/onlinesuche/Suchfenster';

const ISBN = '9783551551672';
const ISBN10 = '3551551677';
const tr = (quelle: Treffer['quelle'], angaben: Treffer['angaben'] = {}, extra: Partial<Treffer> = {}): Treffer => ({ quelle, angaben: { titel: 'T', isbn: ISBN, ...angaben }, ...extra });

const google = (id: string, isbn: string | undefined, info: object = {}) => ({
  id,
  volumeInfo: { title: 'G', ...(isbn ? { industryIdentifiers: [{ type: isbn.length === 10 ? 'ISBN_10' : 'ISBN_13', identifier: isbn }] } : {}), ...info },
});
const masse = { dimensions: { height: '22.00 cm', width: '13.50 cm', thickness: '3.20 cm' }, description: '<p>A</p><p>B</p>' };

/** `null` = antwortet nie, `undefined` = Fehler. */
function httpFake(antwort: (url: string) => string | null | undefined): HttpClient & { urls: string[] } {
  const urls: string[] = [];
  return {
    urls,
    text: (url) => {
      urls.push(url);
      const a = antwort(url);
      return a === null ? new Promise(() => {}) : a === undefined ? Promise.reject(new Error('Fehler')) : Promise.resolve({ status: 200, text: a });
    },
    bild: async () => null,
  };
}
const dienste = (o: { ol?: object; liste?: object[]; einzeln?: Record<string, object | null> }) => (url: string) => {
  const id = /\/volumes\/([^?]+)$/.exec(url)?.[1];
  if (id) return o.einzeln?.[id] === null ? null : o.einzeln?.[id] ? JSON.stringify(o.einzeln[id]) : undefined;
  if (url.includes('/volumes?')) return JSON.stringify({ items: o.liste ?? [] });
  if (url.includes('openlibrary')) return JSON.stringify(o.ol ? { [`ISBN:${ISBN}`]: { details: o.ol } } : {});
  return '<x/>';
};

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it('isbn13', () => {
  expect([isbn13(ISBN10), isbn13(ISBN), isbn13('123'), isbn13(undefined)]).toEqual([ISBN, ISBN, null, null]);
});

describe('trefferErgaenzen', () => {
  it('Vorrang des Treffers, Reihenfolge der Quellen, nur dieselbe ISBN und andere Quellen', () => {
    const dnb = tr('dnb', { format: 'print', unterformat: 'hardcover' });
    const ol = tr('openlibrary', { format: 'print', unterformat: 'paperback', dickeMm: 20, breiteMm: 130, worumGehtEs: 'O', isbn: ISBN10 });
    const g = tr('google', { dickeMm: 30, hoeheMm: 220, worumGehtEs: 'G' });
    expect(trefferErgaenzen(g, [ol, dnb]).angaben).toMatchObject({ unterformat: 'hardcover', dickeMm: 30, breiteMm: 130, hoeheMm: 220, worumGehtEs: 'G' });
    expect(trefferErgaenzen(dnb, [ol, g]).angaben).toMatchObject({ dickeMm: 20, hoeheMm: 220, worumGehtEs: 'G' });
    expect(trefferErgaenzen(dnb, [ol]).angaben.worumGehtEs).toBe('O');
    const andere = tr('dnb', { isbn: '9783551551689' });
    for (const [ziel, quelle] of [[andere, g], [tr('dnb', { isbn: undefined }), g], [tr('google'), g], [tr('dnb'), { ...g, isbnAngenommen: true as const }]] as const)
      expect(trefferErgaenzen(ziel, [quelle])).toEqual(ziel);
  });
  it('Einzelabruf desselben Volumes ersetzt die Beschreibung, auch ohne ISBN', () => {
    const liste = tr('google', { isbn: undefined, worumGehtEs: 'A B', dickeMm: 10 }, { ausgabe: 'vol1' });
    const einzeln = tr('google', { isbn: undefined, worumGehtEs: 'A\n\nB', dickeMm: 20, hoeheMm: 200 }, { ausgabe: 'vol1' });
    expect(trefferErgaenzen(liste, [einzeln]).angaben).toMatchObject({ worumGehtEs: 'A\n\nB', dickeMm: 10, hoeheMm: 200 });
  });
  it.each([[200, 'paperback'], [199, 'taschenbuch']])('weicher Einband mit ergänzter Höhe %s mm → %s', (hoeheMm, unterformat) => {
    const weich = tr('dnb', { format: 'print', unterformat: 'taschenbuch' }, { formatOhneHoehe: true });
    expect(trefferErgaenzen(weich, [tr('google', { hoeheMm })]).angaben.unterformat).toBe(unterformat);
    expect(trefferErgaenzen(tr('dnb', { hoeheMm }), [{ ...weich, quelle: 'openlibrary' }]).angaben.unterformat).toBe(unterformat);
    const fest = tr('dnb', { format: 'print', unterformat: 'taschenbuch' });
    expect(trefferErgaenzen(fest, [tr('google', { hoeheMm })]).angaben.unterformat).toBe('taschenbuch');
  });
});

describe('Abfragen', () => {
  it('Scan: Treffer sind ergänzt, Google-Volumes nur bei gleicher ISBN; Fehler im Einzelabruf still', async () => {
    const liste = [google('fremd1', '9783551551689', { description: 'F' }), google('passt1', ISBN10, { description: 'A B' })];
    const ol = { title: 'O', isbn_13: [ISBN], physical_format: 'kartoniert', description: { value: 'O' } };
    const t = await isbnSucheMit(httpFake(dienste({ ol, liste, einzeln: { passt1: google('passt1', ISBN10, masse) } }))).suchen(ISBN);
    expect(t[0].angaben).toMatchObject({ format: 'print', unterformat: 'paperback', breiteMm: 135, hoeheMm: 220, dickeMm: 32, worumGehtEs: 'O' });
    expect(t[1].angaben).toEqual({ titel: 'G', isbn: '9783551551689', worumGehtEs: 'F' });
    expect(t[2].angaben).toMatchObject({ unterformat: 'paperback', worumGehtEs: 'A\n\nB' });
  });

  it('Online: ohne ISBN nur das eigene Volume, sonst nichts', async () => {
    const http = httpFake(dienste({ einzeln: { eigen1: google('eigen1', undefined, masse) } }));
    const s = onlineSucheMit(http);
    expect((await s.ergaenzen!(tr('google', { isbn: undefined }, { ausgabe: 'eigen1' }))).angaben.hoeheMm).toBe(220);
    expect(http.urls).toEqual(['https://www.googleapis.com/books/v1/volumes/eigen1']);
    const dnb = tr('dnb', { isbn: undefined });
    expect(await s.ergaenzen!(dnb)).toEqual(dnb);
    expect(http.urls).toHaveLength(1);
  });

  it('Online: hängende Quelle hält höchstens bis zur Frist auf, übrige Angaben zählen', async () => {
    vi.useFakeTimers();
    const ol = { title: 'O', isbn_13: [ISBN], physical_format: 'Hardcover' };
    const s = onlineSucheMit(httpFake(dienste({ ol, liste: [google('haengt', ISBN)], einzeln: { haengt: null } })));
    let fertig: Treffer | undefined;
    void s.ergaenzen!(tr('openlibrary')).then((x) => (fertig = x));
    await vi.advanceTimersByTimeAsync(5000);
    expect(fertig).toBeUndefined();
    await vi.advanceTimersByTimeAsync(ERGAENZEN_FRIST_MS - 5001);
    expect(fertig?.angaben.unterformat).toBe('hardcover');
  });
});

describe('Suchfenster', () => {
  async function antippen(ergaenzen: OnlineSuche['ergaenzen']) {
    vi.useFakeTimers();
    const onWahl = vi.fn();
    const onZurueck = vi.fn();
    render(<Suchfenster suche={{ suchen: async () => [tr('dnb')], ergaenzen }} onWahl={onWahl} onZurueck={onZurueck} />);
    await act(async () => void (await vi.advanceTimersByTimeAsync(1)));
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'x' } });
    fireEvent.keyDown(screen.getByRole('searchbox'), { key: 'Enter' });
    await act(async () => void (await vi.advanceTimersByTimeAsync(1)));
    const kachel = document.querySelector('[data-online-treffer]')!;
    fireEvent.click(kachel);
    fireEvent.click(kachel);
    return { onWahl, onZurueck };
  }
  it('Ladeanzeige, ein Aufruf trotz Doppeltipp, nach der Frist ohne Ergänzung weiter', async () => {
    const ergaenzen = vi.fn(() => new Promise<Treffer>(() => {}));
    const { onWahl } = await antippen(ergaenzen);
    expect(document.querySelector('[data-ergaenzen]')).toHaveAttribute('role', 'status');
    expect(ergaenzen).toHaveBeenCalledTimes(1);
    await act(async () => void (await vi.advanceTimersByTimeAsync(ERGAENZEN_FRIST_MS - 1)));
    expect(onWahl).not.toHaveBeenCalled();
    await act(async () => void (await vi.advanceTimersByTimeAsync(1)));
    expect(onWahl.mock.calls).toEqual([[tr('dnb').angaben]]);
  });
  it('Zurück bricht ab', async () => {
    const { onWahl, onZurueck } = await antippen(async (t) => new Promise((ok) => setTimeout(() => ok(t), 100)));
    fireEvent.click(document.querySelector('[data-online-suche-zurueck]')!);
    await act(async () => void (await vi.advanceTimersByTimeAsync(10_000)));
    expect(onZurueck).toHaveBeenCalledTimes(1);
    expect(onWahl).not.toHaveBeenCalled();
  });
});

it('Beschreibung wird mit dem neuen Buch gespeichert, Klappentext bleibt leer', () => {
  const buch = buchAusEingaben({ ...eingabenAusVorbelegung({ titel: 'T', worumGehtEs: ' A\n\nB ' }), seiten: '10' });
  expect(buch.worumGehtEs).toBe('A\n\nB');
  expect(buch).not.toHaveProperty('klappentext');
});
