import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import App from '@/App';
import { InMemoryEinstellungRepository } from '@/storage';
import { appSchrift, schrift, schriftAnzeige, schriftAusAlterWahl, schriften, schriftenJeBereich, schriftReihenfolge, schriftVariable, schriftVariablen, standardSchrift } from '@/theme';

afterEach(cleanup);

describe('App-Schrift (REQ-003, REQ-065, REQ-069)', () => {
  it('Standard ist die Systemschrift; Listen je Bereich; jede Schriftfolge endet mit einer generischen Ersatzschrift (REQ-158)', () => {
    expect(standardSchrift).toBe('system');
    expect(appSchrift).toBe(schriften.system.folge);
    expect(schriftReihenfolge.map((id) => schriften[id].name)).toEqual(['Systemschrift', 'Fraunces', 'Great Vibes', 'Work Sans', 'EB Garamond']);
    expect(schriftenJeBereich.text).not.toContain('greatvibes');
    for (const id of schriftReihenfolge) expect(schriften[id].folge.trim()).toMatch(/(serif|sans-serif|cursive)$/);
    expect(schriftVariablen()[schriftVariable]).toBe(appSchrift);
    expect(schriftVariablen('fraunces', 'greatvibes')).toEqual({
      [schriftVariable]: schriften.fraunces.folge,
      '--bz-schrift-ueberschrift': schriften.greatvibes.folge,
      '--bz-ueberschrift-faktor': '1.3',
      '--bz-schrift-zahl': schriften.fraunces.folge,
      '--bz-ueberschrift-versalien': 'none',
      '--bz-ueberschrift-sperrung': 'normal',
    });
    expect(schriftVariablen('system', 'worksans')['--bz-schrift-zahl']).toBe(schriften.worksans.folge);
    expect(schriftVariablen('system', 'worksans')['--bz-ueberschrift-versalien']).toBe('uppercase');
    expect(schrift).toBe('var(--bz-schrift)');
  });

  it('Migration und Anzeige (REQ-158 AK-3, AK-9)', () => {
    expect(schriftAusAlterWahl('fraunces')).toBe('fraunces');
    expect(schriftAusAlterWahl('system')).toBe('system');
    expect(schriftAusAlterWahl(undefined)).toBe('system');
    expect(schriftAnzeige('fraunces', 'fraunces')).toBe('Fraunces');
    expect(schriftAnzeige('greatvibes', 'ebgaramond')).toBe('Great Vibes / EB Garamond');
  });

  it('bindet Fraunces lokal ein und liefert die Lizenz mit', async () => {
    const main = Object.values(import.meta.glob('/src/main.tsx', { query: '?raw', import: 'default', eager: true }))[0] as string;
    expect(main).toContain("@fontsource-variable/fraunces/opsz.css");
    expect(main).not.toMatch(/https?:\/\//);
    const lizenz = Object.keys(import.meta.glob('/public/lizenzen/Fraunces-OFL.txt', { query: '?raw' }));
    expect(lizenz).toEqual(['/public/lizenzen/Fraunces-OFL.txt']);
  });

  it('setzt --bz-schrift an der App-Wurzel und verwendet sie als Schrift', () => {
    const { container } = render(<App einstellungRepository={new InMemoryEinstellungRepository()} />);
    const wurzel = container.firstElementChild as HTMLElement;
    expect(wurzel.style.getPropertyValue('--bz-schrift')).toBe(appSchrift);
    expect(wurzel.style.fontFamily).toBe('var(--bz-schrift)');
  });
});

describe('Farbreferenzen der Hauptnavigation (REQ-002)', () => {
  it('referenziert Farben nur über --bz-nav-Variablen', () => {
    const { container } = render(<App einstellungRepository={new InMemoryEinstellungRepository()} />);
    const nav = container.querySelector('nav') as HTMLElement;
    expect(nav.style.backgroundColor).toBe('var(--bz-nav-navigationshintergrund)');
    for (const button of nav.querySelectorAll('button')) {
      const aktiv = button.getAttribute('aria-current') === 'page';
      const rolle = aktiv ? 'aktivfarbe' : 'inaktivfarbe';
      const icon = button.querySelector('[data-icon]') as HTMLElement;
      const label = button.lastElementChild as HTMLElement;
      expect(icon.style.backgroundColor).toBe(`var(--bz-nav-${rolle})`);
      expect(label.style.color).toBe(`var(--bz-nav-${rolle})`);
    }
  });
});
