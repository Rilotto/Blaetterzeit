/**
 * Grober Test REQ-186 – Eine Karte je Jahr: Umschalter im Dezember, „Vergangene Jahre“ nach dem Jahreswechsel.
 * Aufbau aus dem feinen Test tests/acceptance/REQ-186-bingo-jahre.test.tsx.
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

it('[REQ-186/GROB] Dezember: „2027 läuft | 2028 vorbereiten“; im Januar steht 2027 unter „Vergangene Jahre“, der alte Entwurf ist gelöscht', async () => {
  const repo = new InMemoryBingoRepository();
  await repo.speichern(karte({ 0: '2027-01-05' }));
  const start = async (jetzt: Date) => {
    cleanup();
    render(<StartAnsicht repository={new InMemoryBookRepository()} bingoRepository={repo} einstellungRepository={new InMemoryEinstellungRepository()} jetzt={() => jetzt} />);
    await tippe('[data-start-bingo]');
  };
  await start(new Date(2027, 11, 5, 12));
  expect([...document.querySelectorAll('[data-bingo-jahr]')].map((e) => norm(e.textContent))).toEqual(['2027 läuft', '2028 vorbereiten']);
  await repo.speichern({ ...karte({}, 2026), gestartet: false });
  await start(new Date(2028, 0, 1, 12));
  expect(q('[data-bingo-jahr]')).toBeNull();
  await tippe('[data-bingo-vergangene]');
  expect([...document.querySelectorAll('[data-bingo-vergangen]')].map((e) => e.getAttribute('data-bingo-vergangen'))).toEqual(['2027']);
  expect((await repo.alle()).map((k) => k.jahr)).toEqual([2027]);
});
