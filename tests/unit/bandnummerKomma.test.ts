/** Unit-Tests REQ-150: Bandnummer mit einer Nachkommastelle (Prüfung, Anzeige, Übernahme aus Treffern, Sortierung). */
import { describe, expect, it } from 'vitest';
import { bandAus, openLibraryTrefferLesen } from '@/barcode/treffer';
import { bandText, buchAusDaten, istBandnummer, type Buch } from '@/domain/buch';
import { bandPruefen, sagaZeileText } from '@/domain/listen';

describe('Bandnummer mit Komma (REQ-150)', () => {
  it.each([
    ['3,5', 3.5],
    ['3.5', 3.5],
    [' 12,1 ', 12.1],
    ['4,0', 4],
    ['1', 1],
  ])('gültig: „%s“ → %s', (e, w) => expect(bandPruefen(e)).toEqual({ ok: true, band: w }));

  it.each(['3,55', '0,5', '0', '-1', 'abc', '3,', ',5', '3,5,1'])('ungültig: „%s“', (e) => expect(bandPruefen(e)).toEqual({ ok: false }));

  it('leer entfernt die Bandnummer', () => expect(bandPruefen('  ')).toEqual({ ok: true }));

  it('Anzeige mit Komma, ganze Zahlen ohne „,0“', () => {
    expect(bandText(3.5)).toBe('3,5');
    expect(bandText(4)).toBe('4');
    expect(bandText(12.1)).toBe('12,1');
    expect(sagaZeileText('The Empyrean', 1.5)).toBe('Band 1,5 · The Empyrean');
  });

  it('istBandnummer: höchstens eine Nachkommastelle, ≥ 1', () => {
    expect(istBandnummer(3.5)).toBe(true);
    expect(istBandnummer(3.25)).toBe(false);
    expect(istBandnummer(0.5)).toBe(false);
    expect(buchAusDaten({ id: 'x', titel: 'x', status: 'ungelesen', bandnummer: 3.5 } as Buch).bandnummer).toBe(3.5);
    expect(buchAusDaten({ id: 'x', titel: 'x', status: 'ungelesen', bandnummer: 3.25 } as Buch).bandnummer).toBeUndefined();
  });

  it.each([
    ['3.5', 3.5],
    ['Bd. 3,5', 3.5],
    ['The Empyrean ; 2', 2],
    ['#4', 4],
    ['3.25', undefined],
    ['II', undefined],
    ['Band 3.25', undefined],
  ])('Übernahme aus Treffern: „%s“ → %s', (e, w) => expect(bandAus(e)).toBe(w));
});

describe('Open Library: Komma in der Bandangabe (REQ-150, AK-6)', () => {
  it.each([
    ['The Empyrean ; 3,5', 3.5],
    ['The Empyrean ; 3.5', 3.5],
    ['The Empyrean ; 3,25', undefined],
    ['The Empyrean, 2', 2],
  ])('„%s“ → %s', (series, band) => {
    const json = JSON.stringify({ 'ISBN:9781649374042': { bib_key: 'ISBN:9781649374042', details: { title: 'T', series: [series], isbn_13: ['9781649374042'] } } });
    const [t] = openLibraryTrefferLesen(json, '9781649374042');
    expect(t.angaben.reihe).toBe('The Empyrean');
    expect(t.angaben.bandnummer).toBe(band);
  });
});
