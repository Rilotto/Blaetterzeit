import { describe, expect, it } from 'vitest';
import { autorText } from '@/domain/autor';
import { neuesBuch, type Buch } from '@/domain/buch';
import { aktiveFilter, filterAnwenden, filterAnzahl, filteroptionen, filterUmschalten, LEERER_FILTER, ohneWarnungsangabe, type Buchfilter } from '@/domain/buchfilter';
import { standardKatalog } from '@/domain/katalog';

const b = (titel: string, extra: Partial<Buch> = {}): Buch => ({ ...neuesBuch({ titel, status: 'ungelesen' }), ...extra });
const mit = (f: Partial<Buchfilter>): Buchfilter => ({ ...LEERER_FILTER, ...f });
const titel = (buecher: Buch[], f: Partial<Buchfilter>) => filterAnwenden(buecher, mit(f)).map((x) => x.titel).join('');
const KATALOGE = { genres: standardKatalog('genres'), tropes: standardKatalog('tropes'), inhaltswarnungen: standardKatalog('inhaltswarnungen') };
const optionen = (buecher: Buch[], f: Partial<Buchfilter> = {}) => filteroptionen(buecher, mit(f), KATALOGE, (a) => autorText(a));
const texte = (o: { text: string }[]) => o.map((x) => x.text);

describe('Wirkung (REQ-188)', () => {
  it('Eigenschaften mit UND, Werte mit ODER, Tropes müssen alle passen; andere Schreibweisen zählen', () => {
    const liste = [
      b('A', { genres: ['Fantasy'], format: 'print', unterformat: 'taschenbuch', tropes: ['Dragons', 'slow-burn'] }),
      b('B', { genres: ['Krimi'], format: 'print', unterformat: 'taschenbuch', tropes: ['Dragons'] }),
      b('C', { genres: ['Fantasy'], format: 'print' }),
      b('D', { format: 'ebook' }),
    ];
    expect(titel(liste, {})).toBe('ABCD');
    expect(titel(liste, { genres: ['fantasy', 'Krimi'], formate: ['taschenbuch'] })).toBe('AB');
    expect(titel(liste, { tropes: ['Dragons', 'Slow burn'] })).toBe('A');
    expect(titel(liste, { formate: ['print'] })).toBe('ABC');
  });

  it('Seitenzahl einschließlich der Grenzen, vertauscht, einzeln; ohne Angabe nie', () => {
    const liste = [b('A', { seitenanzahl: 150 }), b('B', { seitenanzahl: 200 }), b('C', { seitenanzahl: 400 }), b('D')];
    expect(titel(liste, { seitenVon: 200 })).toBe('BC');
    expect(titel(liste, { seitenBis: 200 })).toBe('AB');
    expect(titel(liste, { seitenVon: 400, seitenBis: 200 })).toBe('BC');
  });

  it('Jahre, Autor, Verlag, Sterne, Sonderausgabe', () => {
    const a = b('A', { beendetAm: '2026-01-01', erscheinungsdatum: '01.02.2019', vorname: 'Anna', nachname: 'Zett', verlag: 'dtv', bewertungen: { sterne: 4 }, sonderausgabe: 'farbschnitt', format: 'print' });
    const liste = [a, b('B', { beendetAm: '2025-12-31', erscheinungsjahr: 2020, nachname: 'Zett', verlag: 'Piper', bewertungen: { sterne: 5 } }), b('C')];
    for (const f of [{ beendetJahre: [2026] }, { erscheinungsjahre: [2019] }, { autoren: ['Zett, Anna'] }, { verlage: ['DTV'] }, { sterne: [4] }, { sonderausgaben: ['farbschnitt'] }]) {
      expect(titel(liste, f), JSON.stringify(f)).toBe('A');
    }
  });

  it('Inhaltswarnungen schließen aus, ohne Angabe bleibt sichtbar', () => {
    const liste = [b('A', { inhaltswarnungen: ['Animal death', 'War'] }), b('B', { inhaltswarnungen: ['War'] }), b('C'), b('D', { keineWarnungen: true })];
    expect(titel(liste, { ohneWarnungen: ['Animal death'] })).toBe('BCD');
    expect(ohneWarnungsangabe(liste)).toBe(1);
  });

  it('1000 Bücher: Filtern und Zählen bleibt schnell', () => {
    const viele = Array.from({ length: 1000 }, (_, i) =>
      b(`B${i}`, { genres: ['Fantasy', `G${i % 40}`], tropes: Array.from({ length: 20 }, (_, k) => `Trope ${(i + k) % 200}`), vorname: 'V', nachname: `N${i}`, inhaltswarnungen: ['War'] }),
    );
    const start = performance.now();
    filterAnwenden(viele, mit({ genres: ['Fantasy'], tropes: ['Trope 5', 'Trope 6'], ohneWarnungen: ['Animal death'] }));
    const gefiltert = performance.now();
    expect(optionen(viele).autoren).toHaveLength(1000);
    expect(gefiltert - start).toBeLessThan(200);
    expect(performance.now() - gefiltert).toBeLessThan(1000);
  });
});

describe('Angebotene Werte (REQ-187)', () => {
  it('nur vorkommende und gewählte Werte in fester Reihenfolge', () => {
    const o = optionen(
      [
        b('A', { status: 'gelesen', genres: ['Krimi', 'Eigenes'], vorname: 'Anna', nachname: 'Zett', beendetAm: '2024-01-01', bewertungen: { sterne: 2 } }),
        b('B', { genres: ['Fantasy'], vorname: 'Zora', nachname: 'Adler', beendetAm: '2026-01-01', bewertungen: { sterne: 5 } }),
      ],
      { verlage: ['Weg'] },
    );
    expect(texte(o.status)).toEqual(['ungelesen', 'gelesen']);
    expect(texte(o.genres)).toEqual(['Fantasy', 'Krimi', 'Eigenes']);
    expect(o.autoren).toEqual([{ wert: 'Adler, Zora', text: 'Zora Adler' }, { wert: 'Zett, Anna', text: 'Anna Zett' }]);
    expect(texte(o.beendetJahre)).toEqual(['2026', '2024']);
    expect(texte(o.sterne)).toEqual(['5', '2']);
    expect(texte(o.verlage)).toEqual(['Weg']);
    expect(o.tropes).toEqual([]);
  });

  it('„Print“ nur mit einem Print-Buch ohne Unterformat', () => {
    const liste = [b('A', { format: 'print', unterformat: 'taschenbuch' }), b('B', { format: 'ebook' })];
    expect(texte(optionen(liste).formate)).toEqual(['Taschenbuch', 'E-Book']);
    expect(texte(optionen([...liste, b('C', { format: 'print' })]).formate)).toEqual(['Print', 'Taschenbuch', 'E-Book']);
  });
});

describe('Aktive Filter (REQ-188)', () => {
  it('Texte, Anzahl und Entfernen', () => {
    const f = mit({ genres: ['Fantasy'], sterne: [5, 1], ohneWarnungen: ['Animal death'], seitenVon: 400, seitenBis: 200, beendetJahre: [2026], autoren: ['van der Berg, Anna Maria', 'Zett, Anna'], erscheinungsjahre: [2019] });
    const buecher = [b('A', { vorname: 'Anna Maria', nachname: 'van der Berg' })];
    const pillen = aktiveFilter(f, buecher, (a) => autorText(a));
    expect(texte(pillen)).toEqual(['Fantasy', '5 Sterne', '1 Stern', 'Ohne: Animal death', '200–400 Seiten', 'Beendet 2026', 'Anna Maria van der Berg', 'Anna Zett', 'Erschienen 2019']);
    expect(filterAnzahl(f)).toBe(pillen.length);
    for (const p of pillen) expect(filterAnzahl(p.ohne)).toBe(pillen.length - 1);
    expect(texte(aktiveFilter(mit({ seitenVon: 200 }), [], () => undefined))).toEqual(['ab 200 Seiten']);
    expect(texte(aktiveFilter(mit({ seitenBis: 400 }), [], () => undefined))).toEqual(['bis 400 Seiten']);
    expect(filterAnzahl(filterUmschalten(filterUmschalten(LEERER_FILTER, 'genres', 'Fantasy'), 'genres', 'fantasy'))).toBe(0);
  });
});
