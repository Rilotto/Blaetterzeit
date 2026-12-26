import { describe, expect, it } from 'vitest';
import { leuchtdichte } from '@/domain/buchfarbe';
import { KARTENSTILE } from '@/domain/figuren';
import { kartenAkzent } from '@/figuren/stile/gemeinsam';
import { rufname } from '@/figuren/stile/Reisetagebuch';
import { farbdesignReihenfolge, farbdesigns, kartenFarben, kartenNameGroesse } from '@/theme';

const kontrast = (a: string, b: string) => {
  const [x, y] = [leuchtdichte(a), leuchtdichte(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

describe('Kartenstile (REQ-195)', () => {
  it('Akzent hat in jedem Farbdesign und Stil mindestens 4,5 : 1; „Primär“ bleibt, wo es reicht', () => {
    for (const d of farbdesignReihenfolge)
      for (const s of KARTENSTILE) expect(kontrast(kartenAkzent(s, d), s === 'sammelkarte' ? farbdesigns[d].werte.hintergrund : kartenFarben[s].vergleich), `${s} ${d}`).toBeGreaterThanOrEqual(4.5);
    expect(kartenAkzent('reisetagebuch', 'raureif')).toBe(farbdesigns.raureif.werte.primaer);
    expect(kartenAkzent('reisetagebuch', 'nachtlektuere')).toBe(kartenFarben.reisetagebuch.akzent);
    expect(kartenAkzent('filmplakat', 'klassisch')).toBe(kartenFarben.filmplakat.akzent);
  });

  it('Bildunterschrift nimmt den Vornamen, bei Anrede oder Artikel den ganzen Namen', () => {
    expect(rufname('Mira Falkenrath')).toBe('Mira');
    expect(rufname('Dr. Otto')).toBe('Dr. Otto');
    expect(rufname('Die Herrin')).toBe('Die Herrin');
  });

  it('lange Namen werden kleiner gesetzt', () => {
    expect(kartenNameGroesse('filmplakat', 'Mira')).toMatch(/53px\)$/);
    expect(kartenNameGroesse('filmplakat', 'x'.repeat(60))).toMatch(/38px\)$/);
  });
});
