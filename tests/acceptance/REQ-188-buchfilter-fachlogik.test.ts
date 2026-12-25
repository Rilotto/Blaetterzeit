/**
 * Akzeptanztests REQ-188 – Buchfilter: Fachlogik (filterAnwenden, filterAnzahl, ohneWarnungsangabe).
 * Abgeleitet aus dem REQ-Text; Schnittstellen laut sprints/sprint-18/plan-0.18.7.md.
 */
import { describe, expect, it } from 'vitest';
import type { Buch } from '@/domain/buch';
import { filterAnwenden, filterAnzahl, LEERER_FILTER, ohneWarnungsangabe, type Buchfilter } from '@/domain/buchfilter';

const buch = (titel: string, f: Partial<Buch> = {}): Buch => ({ id: titel, titel, status: 'ungelesen', ...f });
const filter = (f: Partial<Buchfilter>): Buchfilter => ({ ...LEERER_FILTER, ...f });
const treffer = (buecher: Buch[], f: Partial<Buchfilter>) => filterAnwenden(buecher, filter(f)).map((b) => b.titel);

describe('REQ-188 Fachlogik', () => {
  it('[REQ-188/AK-1] leerer Filter: alle Bücher in unveränderter Reihenfolge, Eingabe bleibt unverändert', () => {
    const b = [buch('Z'), buch('A', { genres: ['Krimi'] })];
    const kopie = structuredClone(b);
    expect(filterAnwenden(b, LEERER_FILTER)).toEqual(kopie);
    treffer(b, { genres: ['Krimi'] });
    expect(b).toEqual(kopie);
    expect(filterAnwenden([], filter({ genres: ['Krimi'] }))).toEqual([]);
  });

  it('[REQ-188/AK-1] verschiedene Eigenschaften müssen alle passen, innerhalb reicht ein Treffer', () => {
    const b = [
      buch('A', { genres: ['Fantasy', 'Horror'], bewertungen: { sterne: 5 } }),
      buch('B', { genres: ['Krimi'], bewertungen: { sterne: 4 } }),
      buch('C', { genres: ['Fantasy'] }),
      buch('D', { genres: ['Fantasy'], bewertungen: { sterne: 3 } }),
      buch('E', { bewertungen: { sterne: 5 } }),
    ];
    expect(treffer(b, { genres: ['Fantasy', 'Krimi'], sterne: [4, 5] })).toEqual(['A', 'B']);
    expect(treffer(b, { genres: ['Fantasy', 'Krimi'], sterne: [4, 5], status: ['gelesen'] })).toEqual([]);
  });

  it('[REQ-188/AK-1] Schreibweisen desselben Eintrags (Groß/Klein, Leerzeichen, Bindestrich) zählen als ein Wert', () => {
    const b = [buch('A', { genres: ['science fiction'], tropes: ['slow-burn'], inhaltswarnungen: ['animal death'] }), buch('B', { inhaltswarnungen: ['War'] })];
    expect(treffer(b, { genres: ['Science-Fiction'] })).toEqual(['A']);
    expect(treffer(b, { tropes: ['Slow burn'] })).toEqual(['A']);
    expect(treffer(b, { ohneWarnungen: ['Animal death'] })).toEqual(['B']);
  });

  it('[REQ-188/AK-2] Tropes: alle gewählten; zusätzliche Tropes des Buches stören nicht', () => {
    const b = [buch('A', { tropes: ['Dragons', 'Slow burn', 'Fae'] }), buch('B', { tropes: ['Dragons'] }), buch('C', { tropes: ['Slow burn'] }), buch('D')];
    expect(treffer(b, { tropes: ['Slow burn', 'Dragons'] })).toEqual(['A']);
    expect(treffer(b, { tropes: ['Dragons'] })).toEqual(['A', 'B']);
  });

  it('[REQ-188/AK-3] „Print“ trifft jedes Print-Buch, ein Unterformat nur sich selbst', () => {
    const b = [buch('P', { format: 'print' }), buch('T', { format: 'print', unterformat: 'taschenbuch' }), buch('H', { format: 'print', unterformat: 'hardcover' }), buch('E', { format: 'ebook' }), buch('L', { format: 'hoerbuch' }), buch('O')];
    expect(treffer(b, { formate: ['print'] })).toEqual(['P', 'T', 'H']);
    expect(treffer(b, { formate: ['taschenbuch'] })).toEqual(['T']);
    expect(treffer(b, { formate: ['hardcover', 'ebook'] })).toEqual(['H', 'E']);
    expect(treffer(b, { formate: ['hoerbuch'] })).toEqual(['L']);
  });

  it('[REQ-188/AK-3] Sterne genau dieser Wert, andere Kriterien zählen nicht', () => {
    const b = [buch('4', { bewertungen: { sterne: 4 } }), buch('5', { bewertungen: { sterne: 5 } }), buch('Tempo', { bewertungen: { tempo: 4 } })];
    expect(treffer(b, { sterne: [4] })).toEqual(['4']);
  });

  it('[REQ-188/AK-3] Grenzen der Seitenzahl zählen mit; ohne Angabe passt nicht', () => {
    const b = [...[199, 200, 400, 401].map((n) => buch(String(n), { seitenanzahl: n })), buch('Ohne')];
    expect(treffer(b, { seitenVon: 200 })).toEqual(['200', '400', '401']);
    expect(treffer(b, { seitenBis: 400 })).toEqual(['199', '200', '400']);
    expect(treffer(b, { seitenVon: 200, seitenBis: 400 })).toEqual(['200', '400']);
  });

  it('[REQ-188/AK-3] „Beendet im Jahr“ nach „Beendet am“, unabhängig vom Lesestatus; Jahresgrenzen', () => {
    const b = [
      buch('Neujahr', { beendetAm: '2026-01-01', status: 'gelesen' }),
      buch('Silvester', { beendetAm: '2026-12-31', status: 'abgebrochen' }),
      buch('Vorjahr', { beendetAm: '2025-12-31', status: 'gelesen' }),
      buch('Ohne', { status: 'gelesen' }),
    ];
    expect(treffer(b, { beendetJahre: [2026] })).toEqual(['Neujahr', 'Silvester']);
  });

  it('[REQ-188/AK-3] Erscheinungsjahr aus Jahr oder Erscheinungsdatum', () => {
    const b = [buch('Jahr', { erscheinungsjahr: 2019 }), buch('Datum', { erscheinungsdatum: '03.09.2019' }), buch('Anders', { erscheinungsdatum: '20.01.2020' }), buch('Ohne')];
    expect(treffer(b, { erscheinungsjahre: [2019] })).toEqual(['Jahr', 'Datum']);
  });

  it('[REQ-188/AK-3] Autor: Vor- und Nachname müssen übereinstimmen', () => {
    const b = [buch('A', { vorname: 'Zora', nachname: 'Adler' }), buch('B', { vorname: 'Anna', nachname: 'Adler' }), buch('C', { nachname: 'Adler' }), buch('D')];
    expect(treffer(b, { autoren: ['Adler, Zora'] })).toEqual(['A']);
    expect(treffer(b, { autoren: ['Adler, Zora', 'Adler, Anna'] })).toEqual(['A', 'B']);
  });

  it('[REQ-188/AK-4] eine gewählte Warnung genügt zum Ausblenden; ohne Angabe und „Nichts, wovor zu warnen ist“ bleiben', () => {
    const b = [buch('A', { inhaltswarnungen: ['Animal death', 'War'] }), buch('B', { inhaltswarnungen: ['War'] }), buch('C'), buch('D', { keineWarnungen: true }), buch('E', { inhaltswarnungen: [] })];
    expect(treffer(b, { ohneWarnungen: ['Animal death'] })).toEqual(['B', 'C', 'D', 'E']);
    expect(treffer(b, { ohneWarnungen: ['Animal death', 'War'] })).toEqual(['C', 'D', 'E']);
    expect(ohneWarnungsangabe(b)).toBe(2);
    expect(ohneWarnungsangabe([b[0], b[3]])).toBe(0);
    expect(ohneWarnungsangabe([])).toBe(0);
  });

  it('[REQ-188/AK-9] Anzahl: jeder Wert einzeln, die Seitenzahl als ein Filter', () => {
    expect(filterAnzahl(LEERER_FILTER)).toBe(0);
    expect(filterAnzahl(filter({ genres: ['Fantasy', 'Krimi'], seitenVon: 200, seitenBis: 400 }))).toBe(3);
    expect(filterAnzahl(filter({ seitenVon: 200 }))).toBe(1);
    expect(filterAnzahl(filter({ seitenBis: 400 }))).toBe(1);
    expect(
      filterAnzahl(filter({ status: ['gelesen'], tropes: ['Dragons'], formate: ['ebook'], sterne: [5, 1], ohneWarnungen: ['War'], beendetJahre: [2026], autoren: ['Adler, Zora'], erscheinungsjahre: [2019], verlage: ['Nordlicht'], sonderausgaben: ['farbschnitt'] })),
    ).toBe(11);
  });
});
