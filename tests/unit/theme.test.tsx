import { cleanup, render } from '@testing-library/react';
import type { CSSProperties } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { farbrubriken, farbVariablen, navFarbe, navigationsFarbrollen } from '@/theme';

afterEach(cleanup);

/** Hex -> "rgb(r, g, b)", wie getComputedStyle es liefert. */
const rgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
};

describe('Farbrubriken', () => {
  it('führt die Rubriken mit Namen und Wert', () => {
    expect(Object.keys(farbrubriken).sort()).toEqual(
      [
        'dunkelbraun',
        'flammeorange',
        'flammerot',
        'ghost',
        'ghostframe',
        'hintergrund',
        'kartenflaeche',
        'primaer',
        'sekundaer',
        'tertiaer',
        // REQ-046: Bewertungskriterien
        'sterne',
        'tempo',
        'weltenbau',
        'spice',
        'spannung',
        'action',
        'hauptfiguren',
        'nebenfiguren',
        'plottwist',
        'traenen',
        'romantik',
        'humor',
        'grusel',
        'dialoge',
        // REQ-084: Statistik „aus beendeten Büchern“
        'gold',
      ].sort(),
    );
    for (const r of Object.values(farbrubriken)) {
      expect(r.name).not.toBe('');
      expect(r.wert).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });

  it('leitet die Navigations-Farbrollen aus den Rubriken ab', () => {
    expect(navigationsFarbrollen).toEqual({
      navigationshintergrund: 'hintergrund',
      hervorhebungsfarbe: 'sekundaer',
      aktivfarbe: 'primaer',
      inaktivfarbe: 'tertiaer',
    });
  });

  it('löst die Farbrollen über CSS-Variablen auf den Rubrikwert auf', () => {
    const { getByTestId } = render(
      <div style={farbVariablen() as CSSProperties}>
        {(Object.keys(navigationsFarbrollen) as (keyof typeof navigationsFarbrollen)[]).map((rolle) => (
          <span key={rolle} data-testid={rolle} style={{ color: navFarbe(rolle) }} />
        ))}
      </div>,
    );
    for (const [rolle, rubrik] of Object.entries(navigationsFarbrollen)) {
      expect(getComputedStyle(getByTestId(rolle)).color).toBe(rgb(farbrubriken[rubrik].wert));
    }
  });
});

describe('Fehlerfarbe ungültiger Felder (REQ-064)', () => {
  it('helle Farbdesigns „Primär“, dunkle ein eigenes Rot, für alle Fehler-Rollen', async () => {
    const { farbdesigns, farbVariablen, fehlerFarbe, fehlerRotDunkel, fortschrittFarbe, listenFarbe, detailsFarbe, buchAnlegenFarbe } = await import('@/theme');
    for (const [id, { dunkel }] of Object.entries(farbdesigns)) {
      expect(farbVariablen(id as keyof typeof farbdesigns)['--bz-fehlerfarbe']).toBe(dunkel ? fehlerRotDunkel : 'var(--bz-farbe-primaer)');
    }
    expect([fortschrittFarbe('eingabeFehler'), listenFarbe('fehler'), detailsFarbe('zeileFehler'), buchAnlegenFarbe('fehler')]).toEqual(Array(4).fill(fehlerFarbe));
  });
});

describe('Seitenhintergrund (REQ-002/AK-13)', () => {
  it('rubrikFarbe verweist auf die CSS-Variable der Rubrik', async () => {
    const { rubrikFarbe } = await import('@/theme');
    expect(rubrikFarbe('hintergrund')).toBe('var(--bz-farbe-hintergrund)');
  });

  it('farbVariablenAnwenden setzt die Farbvariablen auf ein Element', async () => {
    const { farbVariablenAnwenden } = await import('@/theme');
    const el = document.createElement('div');
    farbVariablenAnwenden(el);
    expect(el.style.getPropertyValue('--bz-farbe-hintergrund')).toBe(farbrubriken.hintergrund.wert);
    expect(el.style.getPropertyValue('--bz-nav-navigationshintergrund')).toBe('var(--bz-farbe-hintergrund)');
  });

  it('Inhaltsbereich und App-Wurzel nutzen die Rubrik „Hintergrund“', async () => {
    const { default: App } = await import('@/App');
    const { getByRole } = render(<App />);
    const main = getByRole('main');
    expect(main.style.backgroundColor).toBe('var(--bz-farbe-hintergrund)');
    expect((main.parentElement as HTMLElement).style.backgroundColor).toBe('var(--bz-farbe-hintergrund)');
    expect(getComputedStyle(main).backgroundColor).toBe(rgb(farbrubriken.hintergrund.wert));
  });
});

describe('Seitenanzeige unter dem Buch (REQ-168)', () => {
  it('inaktiver Punkt in jedem Farbdesign sichtbar, aber schwächer als die Pille', async () => {
    const { farbdesigns, seitenanzeigePunkt, buchdetailsFarbe } = await import('@/theme');
    expect(buchdetailsFarbe('seitenanzeigeAktiv')).toBe('var(--bz-farbe-primaer)');
    const m = /^color-mix\(in srgb, var\(--bz-farbe-tertiaer\) (\d+)%, transparent\)$/.exec(seitenanzeigePunkt);
    const anteil = Number(m?.[1]) / 100;
    const rgb = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
    const helligkeit = (c: number[]) => {
      const [r, g, b] = c.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const kontrast = (a: number[], b: number[]) => {
      const [h, d] = [helligkeit(a), helligkeit(b)].sort((x, y) => y - x);
      return (h + 0.05) / (d + 0.05);
    };
    for (const { name, werte, dunkel } of Object.values(farbdesigns)) {
      const grund = rgb(werte.hintergrund);
      const punkt = rgb(werte.tertiaer).map((v, i) => v * anteil + grund[i] * (1 - anteil));
      const k = kontrast(punkt, grund);
      expect(k, `${name}: Punkt`).toBeGreaterThanOrEqual(dunkel ? 2 : 3);
      expect(kontrast(rgb(werte.primaer), grund), `${name}: Pille ${k}`).toBeGreaterThan(k * 1.1);
    }
  });
});
