/**
 * Grober Test REQ-183 – Feld einer laufenden Karte mit Buch und Datum als geschafft markieren und zurücknehmen.
 * Aufbau aus dem feinen Test tests/acceptance/REQ-183-bingo-spielen.test.tsx.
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

it('[REQ-183/GROB] „Der Hafen“ schafft Feld 1 am 20.03.2027; „Nicht geschafft“ öffnet es wieder', async () => {
  const [repo, buecher] = [new InMemoryBingoRepository(), new InMemoryBookRepository()];
  await repo.speichern(karte({}));
  await buecher.save(HAFEN);
  render(<StartAnsicht repository={buecher} bingoRepository={repo} einstellungRepository={new InMemoryEinstellungRepository()} jetzt={() => new Date(2027, 2, 25, 12)} />);
  await ruhe();
  await tippe('[data-start-bingo="2027"]');
  await tippe('[data-bingo-feld="0"]');
  await tippe(`[data-bingo-buch="${HAFEN.id}"]`);
  await tippe('[data-bingo-geschafft]');
  expect(q('[data-bingo-feld="0"]')).toHaveAttribute('data-zustand', 'geschafft');
  expect(norm(q('[data-bingo-feld="0"]')?.textContent)).toContain('20.03.27');
  expect((await repo.laden(2027))!.felder[0].geschafft).toEqual({ buchId: HAFEN.id, titel: 'Der Hafen', datum: '2027-03-20' });
  await tippe('[data-bingo-feld="0"]');
  await tippe('[data-bingo-nicht-geschafft]');
  expect((await repo.laden(2027))!.felder[0].geschafft).toBeUndefined();
});
