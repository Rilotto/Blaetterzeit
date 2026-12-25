/**
 * Grober Test REQ-189 – Speicherwarnung nach zwei gescheiterten Versuchen, „Erneut versuchen“ startet die App.
 * Fein: tests/acceptance/REQ-189-speicherwarnung.test.tsx.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import App from '@/App';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});

it('[REQ-189/GROB] zwei Versuche, dann nur die Warnung; „Erneut versuchen“ mit Erfolg startet die App', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const fehler = () => Promise.reject(new Error('Test'));
  const oeffnen = vi.fn(() => Promise.resolve()).mockImplementationOnce(fehler).mockImplementationOnce(fehler);
  render(<App speicherOeffnen={oeffnen} />);
  const nav = () => screen.queryByRole('navigation', { name: 'Hauptnavigation' });
  expect(await screen.findByRole('heading', { name: 'Deine Bücher konnten nicht geladen werden' })).toBeInTheDocument();
  expect(oeffnen).toHaveBeenCalledTimes(2);
  expect(document.querySelector('[data-speicherwarnung]')!.textContent).toContain('Bitte die App nicht deinstallieren');
  expect(nav()).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Erneut versuchen' }));
  await vi.waitFor(() => expect(nav()).not.toBeNull());
  expect(oeffnen).toHaveBeenCalledTimes(3);
  expect(document.querySelector('[data-speicherwarnung]')).toBeNull();
});

it('[REQ-189/GROB] solange das Öffnen läuft, startet nichts und es erscheint keine Warnung', async () => {
  let ok = () => {};
  render(<App speicherOeffnen={() => new Promise<void>((r) => (ok = r))} />);
  await act(async () => void (await new Promise((r) => setTimeout(r, 100))));
  expect(document.querySelector('nav, main, [data-speicherwarnung]')).toBeNull();
  await act(async () => ok());
  expect(screen.getByRole('navigation', { name: 'Hauptnavigation' })).toBeInTheDocument();
});
