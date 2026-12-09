import { describe, expect, it } from 'vitest';
import { buchschattenAusGespeichert } from '@/design/designwahl';
import {
  BUCHSCHATTEN_STANDARD,
  buchEcken,
  buchEckenPx,
  buchschattenBereinigen,
  buchschattenCss,
  buchschattenVariablen,
  schattenSchichten,
} from '@/theme';

describe('Buchschatten (REQ-157)', () => {
  it('Standard = heutiger Cover-Schatten und 6 px Ecken bei 112 px', () => {
    expect(BUCHSCHATTEN_STANDARD).toEqual({ schatten: 25, ecken: 6 });
    expect(buchschattenCss(25, false)).toBe('0 2px 6px color-mix(in srgb, var(--bz-farbe-dunkelbraun) 25%, transparent)');
    expect(buchEckenPx(6, 112)).toBe(6);
    expect(buchEckenPx(6, 56)).toBe(3);
  });

  it('Regler „Schatten“: Aus → heute → Papier → Schwebend, stufenlos', () => {
    expect(buchschattenCss(0, false)).toBe('none');
    const halbHeute = schattenSchichten(12.5)[0];
    expect(halbHeute.deckkraft).toBeCloseTo(0.125);
    expect(schattenSchichten(50)).toEqual([
      { y: 2, blur: 4, deckkraft: 0.2 },
      { y: 6, blur: 14, deckkraft: 0.14 },
    ]);
    expect(schattenSchichten(100)[1]).toEqual({ y: 12, blur: 26, deckkraft: 0.28 });
    const mitte = schattenSchichten(75)[1];
    expect(mitte.y).toBeCloseTo(9);
    expect(mitte.deckkraft).toBeCloseTo(0.21);
  });

  it('dunkle Designs: schwarz und kräftiger', () => {
    const css = buchschattenCss(25, true);
    expect(css).toContain('#000000');
    expect(css).toContain('40%');
  });

  it('Variablen, Ecken proportional, Bereinigen und Lesen gespeicherter Werte', () => {
    const v = buchschattenVariablen({ schatten: 100, ecken: 0 }, false);
    expect(v['--bz-buch-ecken']).toBe('0');
    expect(buchEcken(112)).toBe('calc(var(--bz-buch-ecken) * 112px)');
    expect(buchschattenBereinigen({ schatten: 200, ecken: -3 })).toEqual({ schatten: 100, ecken: 0 });
    expect(buchschattenAusGespeichert('{"schatten":60,"ecken":9}')).toEqual({ schatten: 60, ecken: 9 });
    expect(buchschattenAusGespeichert('kaputt')).toBeUndefined();
    expect(buchschattenAusGespeichert(undefined)).toBeUndefined();
  });
});
