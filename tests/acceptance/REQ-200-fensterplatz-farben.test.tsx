/** Akzeptanztests REQ-200 – eigene Farben als Standard, alle Farbdesigns wählbar, Texte lesbar. */
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { farbdesignReihenfolge, farbdesigns, FENSTERZEITEN, fensterplatzFarben, fensterVariablen } from '@/theme';
import { oeffneDesign, q, qa, starte, tippe, variable, W, wurzel } from './fensterplatzHilfen';

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const helligkeit = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const kontrast = (a: string, b: string) => {
  const [x, y] = [helligkeit(a), helligkeit(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

describe('REQ-200 Farben', () => {
  it('[REQ-200/AK-1] ohne Wahl gelten die eigenen Farben der Tageszeit', async () => {
    await starte({ stil: 'fensterplatz' });
    await vi.waitFor(() => expect(variable('--bz-farbe-hintergrund')).toBe(fensterplatzFarben.abend.werte.hintergrund), W);
    await oeffneDesign('farben');
    expect(q('[data-fensterfarben="eigene"] [data-haken]')).not.toBeNull();
    expect(qa('button[data-farbdesign][data-aktiv="true"]')).toHaveLength(0);
  });

  it('[REQ-200/AK-2] ein Farbdesign gilt sofort und nach einem Neustart; zurück zu den eigenen Farben bleibt es gespeichert', async () => {
    const { repo, unmount } = await starte({ stil: 'fensterplatz' });
    await oeffneDesign('farben');
    await tippe(q('button[data-farbdesign="salbei"]'));
    expect(variable('--bz-farbe-hintergrund')).toBe(farbdesigns.salbei.werte.hintergrund);
    expect(q('[data-fensterfarben="eigene"] [data-haken]')).toBeNull();
    unmount();
    await starte({}, undefined, repo);
    await vi.waitFor(() => expect(variable('--bz-farbe-hintergrund')).toBe(farbdesigns.salbei.werte.hintergrund), W);
    await oeffneDesign('farben');
    await tippe(q('[data-fensterfarben="eigene"]'));
    expect(variable('--bz-farbe-hintergrund')).toBe(fensterplatzFarben.abend.werte.hintergrund);
    expect(wurzel()).toHaveAttribute('data-farbdesign', 'salbei');
  });

  it('[REQ-200/AK-2] der Himmel wechselt bei jedem Farbdesign mit der Tageszeit, die Oberfläche nicht', () => {
    for (const id of farbdesignReihenfolge) {
      const v = FENSTERZEITEN.map((zeit) => fensterVariablen(id, { farben: 'palette', zeit }));
      expect(new Set(v.map((x) => x['--bz-fenster-himmel1'])).size, id).toBe(4);
      expect(new Set(v.map((x) => x['--bz-farbe-hintergrund'])).size, id).toBe(1);
    }
  });

  it('[REQ-200/AK-3] alle elf Farbdesigns stehen zur Wahl', async () => {
    await starte({ stil: 'fensterplatz' });
    await oeffneDesign('farben');
    const ids: (string | null)[] = [];
    for (const g of ['hell', 'dunkel']) {
      await tippe(q(`[data-design-gruppe="${g}"]`));
      ids.push(...qa('button[data-farbdesign]').map((e) => e.getAttribute('data-farbdesign')));
    }
    expect(ids).toHaveLength(11);
    expect([...ids].sort()).toEqual([...farbdesignReihenfolge].sort());
  });

  it('[REQ-200/AK-4] Haupttext und Gruß haben mindestens 4,5 : 1', () => {
    const schwach: string[] = [];
    for (const zeit of FENSTERZEITEN) {
      const faelle = [{ name: 'eigene', v: fensterVariablen('klassisch', { farben: 'eigene', zeit }) }, ...farbdesignReihenfolge.map((id) => ({ name: id, v: fensterVariablen(id, { farben: 'palette', zeit }) }))];
      for (const { name, v } of faelle) {
        const paare = [
          ['text', v['--bz-farbe-dunkelbraun'], v['--bz-farbe-hintergrund']],
          ['gruss1', v['--bz-fenster-himmelschrift'], v['--bz-fenster-himmel1']],
          ['gruss2', v['--bz-fenster-himmelschrift'], v['--bz-fenster-himmel2']],
          ['unterseite', v['--bz-fenster-himmelschrift'], v['--bz-fenster-himmel3']],
          ['unterzeile2', v['--bz-fenster-himmelnebenschrift'], v['--bz-fenster-himmel2']],
          ['unterzeile3', v['--bz-fenster-himmelnebenschrift'], v['--bz-fenster-himmel3']],
          ['pille', v['--bz-farbe-hintergrund'], v['--bz-farbe-primaer']],
          ['datum', v['--bz-fenster-himmelnebenschrift'], v['--bz-fenster-himmel1']],
        ];
        for (const [was, a, b] of paare) if (kontrast(a, b) < 4.5) schwach.push(`${zeit}/${name}/${was}: ${kontrast(a, b).toFixed(2)}`);
      }
    }
    expect(schwach).toEqual([]);
  });
});
