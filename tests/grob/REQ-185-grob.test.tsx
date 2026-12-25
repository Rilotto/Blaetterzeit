/**
 * Grober Test REQ-185 – Bereich „Bingo“ auf der Startseite, kompakt und groß.
 * Aufbau aus dem feinen Test tests/acceptance/REQ-185-bingo-startseite.test.tsx.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { BingoKarte } from '@/domain/bingo';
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

const karte = (geschafft: Record<number, string>, jahr = 2027): BingoKarte => ({
  jahr,
  groesse: 3,
  gestartet: true,
  felder: Array.from({ length: 9 }, (_, i) => ({
    text: `Aufgabe ${i}`,
    ...(geschafft[i] ? { geschafft: { buchId: `alt-${i}`, titel: `Titel ${i}`, datum: geschafft[i] } } : {}),
  })),
});

it.each(['kompakt', 'gross'])('[REQ-185/GROB] Ansicht „%s“ zeigt die laufende Karte und öffnet die Bingo-Seite', async (ansicht) => {
  const [repo, einstellungen] = [new InMemoryBingoRepository(), new InMemoryEinstellungRepository()];
  await repo.speichern(karte({ 0: '2027-01-05', 1: '2027-02-05', 2: '2027-03-05', 4: '2027-03-06' }));
  if (ansicht === 'gross') await einstellungen.speichern('startBingoAnsicht', ansicht);
  render(<StartAnsicht repository={new InMemoryBookRepository()} bingoRepository={repo} einstellungRepository={einstellungen} jetzt={() => new Date(2027, 2, 25, 12)} />);
  const bereich = await da('[data-start-abschnitt="bingo"]');
  await vi.waitFor(() => expect(bereich).toHaveAttribute('data-ansicht', ansicht));
  expect(bereich).toHaveTextContent('Bingo 2027');
  if (ansicht === 'kompakt') {
    expect(norm(q('[data-start-bingo-zahl]')?.textContent)).toBe('4 von 9');
    expect(norm(q('[data-start-bingo-stand]')?.textContent)).toBe('1 Reihe geschafft');
  } else {
    expect(bereich.querySelectorAll('[data-bingo-feld][data-zustand="geschafft"]')).toHaveLength(4);
  }
  await tippe('[data-start-bingo="2027"]');
  expect(q('[data-bingo-seite="2027"]')).not.toBeNull();
});
