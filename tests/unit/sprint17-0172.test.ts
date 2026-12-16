import { describe, expect, it } from 'vitest';
import { hexEingabePruefen, hexZuHsv, hsvZuHex, kontrastArt, lieblingsplaetzeAusText, lieblingsplatzSetzen } from '@/domain/buchfarbe';
import { thaliaAdresse, thaliaSuchbegriff } from '@/domain/thalia';
import { standardRegal } from '@/domain/regal';
import { bestandEinraeumen, nachEintragung } from '@/bibliothek/sammelbibliothek';
import { brettbreiteCm } from '@/bibliothek/konstanten';

describe('Buchfarbe (REQ-163), reine Logik', () => {
  it('Hex-Eingabe: mit/ohne #, Groß-/Kleinschreibung; ungültig → null', () => {
    expect(hexEingabePruefen('1a6b3c')).toBe('#1A6B3C');
    expect(hexEingabePruefen(' #1A6b3C ')).toBe('#1A6B3C');
    expect(hexEingabePruefen('12345')).toBeNull();
    expect(hexEingabePruefen('#GG0000')).toBeNull();
  });
  it('HSV ↔ Hex', () => {
    expect(hsvZuHex({ h: 240, s: 1, v: 1 })).toBe('#0000FF');
    expect(hsvZuHex({ h: 0, s: 0, v: 1 })).toBe('#FFFFFF');
    for (const hex of ['#1A6B3C', '#7B2D3A', '#FF0000', '#000000']) expect(hsvZuHex(hexZuHsv(hex))).toBe(hex);
  });
  it('Kontrast: dunkel auf hell, hell auf dunkel', () => {
    expect(kontrastArt('#FFFFFF', 0.179)).toBe('dunkel');
    expect(kontrastArt('#1A6B3C', 0.179)).toBe('hell');
  });
  it('Lieblingsplätze: vier, Ungültiges leer', () => {
    expect(lieblingsplaetzeAusText('["#FF0000","x"]')).toEqual(['#FF0000', null, null, null]);
    expect(lieblingsplatzSetzen([null, null, null, null], 2, '#1A6B3C')).toEqual([null, null, '#1A6B3C', null]);
  });
});

describe('Thalia (REQ-161)', () => {
  it('ISBN ohne Trennzeichen, sonst Titel + Autor, ohne Autor nur Titel', () => {
    expect(thaliaSuchbegriff({ isbn: '978-3-551-55167-2', titel: 'X' })).toBe('9783551551672');
    expect(thaliaSuchbegriff({ titel: 'Fourth Wing', vorname: 'Rebecca', nachname: 'Yarros' })).toBe('Fourth Wing Rebecca Yarros');
    expect(thaliaSuchbegriff({ titel: 'Fourth Wing' })).toBe('Fourth Wing');
    expect(new URL(thaliaAdresse({ titel: 'Fourth Wing' })).hostname).toMatch(/thalia\.de$/);
  });
});

describe('Sammelbibliothek (REQ-162), reine Logik', () => {
  it('Reihenfolge nach Eintragungsdatum, dann Titel', () => {
    const b = (titel: string, d?: string) => ({ id: titel, titel, ...(d ? { eingetragenAm: d } : {}) });
    expect(nachEintragung([b('C', '2026-03-01'), b('b', '2026-01-01'), b('a', '2026-01-01'), b('ohne')]).map((x) => x.id)).toEqual(['ohne', 'a', 'b', 'C']);
  });
  it('50 Bücher à 3 cm: 21 / 21 / 8 auf drei Brettern, zu hohes übersprungen', () => {
    const ids = Array.from({ length: 50 }, (_, i) => `b${i}`);
    let n = 0;
    const r = bestandEinraeumen(standardRegal('l', () => `id${n++}`), [...ids, 'riese'], {
      brettbreiteCm: brettbreiteCm(412),
      masse: (id) => (id === 'riese' ? { breite: 15, hoehe: 28, dicke: 3 } : { breite: 15, hoehe: 22, dicke: 3 }),
    });
    expect(r.regal.bretter).toHaveLength(3);
    expect(r.regal.bretter.map((br) => r.regal.objekte.filter((o) => o.brettId === br.id).length)).toEqual([21, 21, 8]);
    expect(r.nichtAusgestellt).toEqual(['riese']);
  });
});
