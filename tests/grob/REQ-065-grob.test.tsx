/**
 * Grober Test REQ-065 – Typografie und Proportionen (Fraunces, Schriftgrößenstufen).
 * Aufbau aus dem feinen Test tests/acceptance/REQ-065-typografie-cozy.test.tsx.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import App from '@/App';
import { InMemoryEinstellungRepository, type EinstellungRepository } from '@/storage';
import { schriftstufen, typografieVariablen } from '@/theme';
import { APP_VERSION } from '@/plattform/version';

/** Laufende Version gilt als gesehen: sonst läge das Update-Fenster (REQ-165, dort geprüft) über der App. */
function gesehen<R extends { speichern(k: 'zuletztGeseheneVersion', w: string): Promise<void> }>(repo: R): R {
  void repo.speichern('zuletztGeseheneVersion', APP_VERSION);
  return repo;
}

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));
beforeEach(() => localStorage.clear());
afterEach(async () => {
  cleanup();
  localStorage.clear();
  await new Promise((r) => setTimeout(r, 50));
});

const W = { timeout: 3000 };
const nav = () => screen.getByRole('navigation', { name: 'Hauptnavigation' });
const wurzel = () => document.querySelector<HTMLElement>('[data-app-wurzel]')!;
async function tippe(el: Element) {
  await act(async () => {
    fireEvent.click(el);
    await new Promise((r) => setTimeout(r, 10));
  });
}
function starte(repo: EinstellungRepository = gesehen(new InMemoryEinstellungRepository())) {
  render(<App einstellungRepository={repo} />);
  return repo;
}

// Sprint 17 (REQ-158): Fraunces nur nach ausdrücklicher Wahl (hier für Überschriften und Text gewählt).
it('[REQ-065/GROB] gewählte App-Schrift Fraunces; genau sechs Schriftgrößenstufen; „Deine Bücher“ in Stufe „Seite“', async () => {
  const repo = gesehen(new InMemoryEinstellungRepository());
  await repo.speichern('schriftUeberschrift', 'fraunces');
  await repo.speichern('schriftText', 'fraunces');
  starte(repo);
  await vi.waitFor(() => expect(wurzel().style.getPropertyValue('--bz-schrift')).toMatch(/^\s*['"]?Fraunces/), W);
  const STUFEN = ['abschnitt', 'label', 'meta', 'seite', 'text', 'titel'];
  expect(Object.keys(schriftstufen).sort()).toEqual(STUFEN);
  expect(Object.keys(typografieVariablen()).filter((k) => k.startsWith('--bz-schriftgroesse-')).sort()).toEqual(STUFEN.map((s) => `--bz-schriftgroesse-${s}`));
  await tippe(within(nav()).getByRole('button', { name: 'Bücher' }));
  let n: HTMLElement | null = await screen.findByRole('heading', { name: 'Deine Bücher' }, W);
  expect(getComputedStyle(n).fontFamily).toMatch(/^['"]?Fraunces/);
  while (n && !n.style.fontSize) n = n.parentElement;
  expect(n?.style.fontSize).toBe('calc(var(--bz-schriftgroesse-seite) * var(--bz-ueberschrift-faktor))');
});
