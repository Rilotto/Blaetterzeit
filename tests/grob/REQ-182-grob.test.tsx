/**
 * Grober Test REQ-182 – Feld mit gezeichnetem Sticker statt Emoji gestalten.
 * Aufbau aus dem feinen Test tests/acceptance/REQ-182-bingofelder-gestalten.test.tsx.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { BingoKarte } from '@/domain/bingo';
import StartAnsicht from '@/start/StartAnsicht';
import { InMemoryBingoRepository, InMemoryEinstellungRepository } from '@/storage';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));

const q = (s: string) => document.querySelector<HTMLElement>(s);
const da = (s: string) => vi.waitFor(() => (expect(q(s), s).not.toBeNull(), q(s)!), { timeout: 3000 });
const ruhe = () => act(async () => void (await new Promise((r) => setTimeout(r, 40))));
async function tippe(s: string) {
  fireEvent.click(await da(s));
  await ruhe();
}
beforeEach(() => {
  // „Bewegungen reduzieren“: alles erscheint sofort.
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('[REQ-182/GROB] ein Feld mit Emoji bekommt den Sticker „Drache“: genau eine Gestaltung, gespeichert', async () => {
  const repo = new InMemoryBingoRepository();
  const entwurf: BingoKarte = { jahr: 2027, groesse: 3, gestartet: false, felder: Array.from({ length: 9 }, (_, i) => (i ? { text: '' } : { text: 'Drachen', deko: { art: 'emoji', wert: '🐉' } })) };
  await repo.speichern(entwurf);
  render(<StartAnsicht repository={new InMemoryBookRepository()} bingoRepository={repo} einstellungRepository={new InMemoryEinstellungRepository()} jetzt={() => new Date(2027, 2, 10, 12)} />);
  await tippe('[data-start-bingo="2027"]');
  expect(q('[data-bingo-feld="0"]')).toHaveTextContent('🐉');
  await tippe('[data-bingo-feld="0"]');
  await tippe('[data-bingo-deko="sticker"]');
  await tippe('[data-bingo-sticker][aria-label="Drache"]');
  await tippe('[data-bingo-uebernehmen]');
  const feld = await da('[data-bingo-feld="0"]');
  expect(feld).toHaveTextContent('Drachen');
  expect(feld).not.toHaveTextContent('🐉');
  expect((await repo.laden(2027))!.felder[0]).toMatchObject({ text: 'Drachen', deko: { art: 'sticker' } });
});
