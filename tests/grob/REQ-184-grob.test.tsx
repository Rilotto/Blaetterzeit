/**
 * Grober Test REQ-184 – Eine neue volle Reihe bringt Stempel mit Datum, Rahmen und Eintrag in „Deine Bingos“.
 * Aufbau aus dem feinen Test tests/acceptance/REQ-184-bingo-reihen-feiern.test.tsx.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { BingoKarte } from '@/domain/bingo';
import type { Buch } from '@/domain/buch';
import StartAnsicht from '@/start/StartAnsicht';
import { InMemoryBingoRepository, InMemoryEinstellungRepository } from '@/storage';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));

const norm = (t: string | null | undefined) => (t ?? '').replace(/[\s\u00a0\u00ad\u202f]+/g, ' ').trim();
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

const HAFEN: Buch = { id: '18300000-0000-4000-8000-000000000001', titel: 'Der Hafen', status: 'gelesen', beendetAm: '2027-03-20' };
const karte = (geschafft: Record<number, string>, jahr = 2027): BingoKarte => ({
  jahr,
  groesse: 3,
  gestartet: true,
  felder: Array.from({ length: 9 }, (_, i) => ({
    text: `Aufgabe ${i}`,
    ...(geschafft[i] ? { geschafft: { buchId: `alt-${i}`, titel: `Titel ${i}`, datum: geschafft[i] } } : {}),
  })),
});

it('[REQ-184/GROB] das letzte Feld der Zeile 1 bringt „BINGO!“ 20.03.2027, drei Rahmen und „Zeile 1 horizontal“', async () => {
  const [repo, buecher] = [new InMemoryBingoRepository(), new InMemoryBookRepository()];
  await repo.speichern(karte({ 0: '2027-01-05', 1: '2027-02-05' }));
  await buecher.save(HAFEN);
  render(<StartAnsicht repository={buecher} bingoRepository={repo} einstellungRepository={new InMemoryEinstellungRepository()} jetzt={() => new Date(2027, 2, 25, 12)} />);
  await ruhe();
  await tippe('[data-start-bingo="2027"]');
  expect(q('[data-bingo-stempel]')).toBeNull();
  await tippe('[data-bingo-feld="2"]');
  await tippe('[data-bingo-geschafft]');
  const stempel = norm((await da('[data-bingo-stempel]')).textContent);
  expect(stempel).toContain('BINGO!');
  expect(stempel).toContain('20.03.2027');
  expect(document.querySelectorAll('[data-bingo-feld] [data-bingo-ring]')).toHaveLength(3);
  expect(document.querySelectorAll('[data-bingo-eintrag]')).toHaveLength(1);
  expect(q('[data-bingo-eintrag]')).toHaveTextContent('Zeile 1 horizontal');
});
