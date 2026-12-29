import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import App from '@/App';
import { InMemoryEinstellungRepository } from '@/storage';
import { istStilId, standardStil, stile, stilRegeln, stilReihenfolge } from '@/theme';

afterEach(() => {
  cleanup();
  delete document.documentElement.dataset.stil;
});

const profilOeffnen = () => fireEvent.click(screen.getByRole('button', { name: /Profil/ }));
const designOeffnen = () => fireEvent.click(document.querySelector('[data-profil-zeile="design"]') as HTMLElement);
const stilReiter = () => fireEvent.click(document.querySelector('[data-design-reiter="stil"]') as HTMLElement);

describe('Stil-Definition (REQ-071)', () => {
  it('genau Klassisch, Fensterplatz (REQ-198) und Elixier (REQ-204), Standard Klassisch', () => {
    expect(stilReihenfolge.map((id) => stile[id].name)).toEqual(['Klassisch', 'Fensterplatz', 'Elixier']);
    expect(stile.klassisch.satz).toBe('Karten, Pillen, weiche Schatten');
    expect(standardStil).toBe('klassisch');
    expect(istStilId('fensterplatz')).toBe(true);
    // Entfernt in 0.19.0 (REQ-071 AK-13).
    expect(istStilId('feuilleton')).toBe(false);
    expect(istStilId('format')).toBe(false);
  });

  it('Regeln für Fensterplatz und Elixier, an data-stil bzw. data-stil-skizze gebunden', () => {
    const css = stilRegeln();
    expect(css).not.toContain('[data-stil="klassisch"]');
    expect(css).toContain('[data-stil="fensterplatz"] [data-stil-rolle~="karte"]');
  });
});

describe('Pille „Stil“ im Fenster Design (REQ-071)', () => {
  it('drei Pillen, Liste mit Skizze, Satz und Haken; Wechsel wirkt sofort und wird gespeichert', async () => {
    const repo = new InMemoryEinstellungRepository();
    const { container } = render(<App einstellungRepository={repo} />);
    profilOeffnen();
    designOeffnen();
    const pillen = [...container.querySelectorAll('[data-design-reiter]')].map((p) => p.textContent);
    expect(pillen).toEqual(['Farben', 'Schriftart', 'Stil']);
    stilReiter();
    const liste = container.querySelector('[data-design-liste="stil"]') as HTMLElement;
    const zeilen = liste.querySelectorAll('[data-stil-zeile]');
    expect([...zeilen].map((z) => z.getAttribute('data-stil-zeile'))).toEqual(['klassisch', 'fensterplatz', 'elixier']);
    expect(zeilen[0].querySelector('[data-stil-skizze="klassisch"] [data-skizze-cover]')).not.toBeNull();
    expect(zeilen[1].querySelector('[data-stil-skizze="fensterplatz"]')).not.toBeNull();
    expect((zeilen[1].querySelector('[data-stil-satz]') as HTMLElement).style.fontStyle).toBe('italic');
    expect(zeilen[0].querySelector('[data-haken]')).not.toBeNull();
    expect(zeilen[1].querySelector('[data-kreis]')).not.toBeNull();

    const wurzel = container.querySelector('[data-app-wurzel]') as HTMLElement;
    expect(wurzel.dataset.stil).toBe('klassisch');
    fireEvent.click(zeilen[1]);
    expect(wurzel.dataset.stil).toBe('fensterplatz');
    await waitFor(() => expect(document.documentElement.dataset.stil).toBe('fensterplatz'));
    expect(within(liste).getByRole('radio', { name: /Fensterplatz/ }).getAttribute('aria-checked')).toBe('true');
    await waitFor(async () => expect(await repo.lesen('stil')).toBe('fensterplatz'));
  });

  it('Profilzeile zeigt Farbdesign · Schrift · Stil', async () => {
    const repo = new InMemoryEinstellungRepository();
    await repo.speichern('farbdesign', 'salbei');
    await repo.speichern('schrift', 'fraunces');
    await repo.speichern('stil', 'fensterplatz');
    await repo.speichern('fensterplatzFarben', 'palette');
    const { container } = render(<App einstellungRepository={repo} />);
    profilOeffnen();
    await waitFor(() =>
      expect((container.querySelector('[data-design-anzeige]') as HTMLElement).textContent).toContain('Salbeigarten · Fraunces · Fensterplatz'),
    );
  });
});
