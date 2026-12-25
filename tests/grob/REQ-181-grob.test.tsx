/**
 * Grober Test REQ-181 – Bingokarte anlegen, ausfüllen, würfeln und starten; der Stand ist gespeichert.
 * Aufbau aus dem feinen Test tests/acceptance/REQ-181-bingokarte-anlegen.test.tsx.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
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

it('[REQ-181/GROB] eigenes Feld, „Rest würfeln“ und „Bingo starten“ ergeben eine gespeicherte, feste Karte 2027', async () => {
  const repo = new InMemoryBingoRepository();
  render(<StartAnsicht repository={new InMemoryBookRepository()} bingoRepository={repo} einstellungRepository={new InMemoryEinstellungRepository()} jetzt={() => new Date(2027, 2, 10, 12)} />);
  await tippe('[data-start-bingo="2027"]');
  expect(norm(q('[data-bingo-titel]')?.textContent)).toBe('Neues Bingo');
  expect(document.querySelectorAll('[data-bingo-feld]')).toHaveLength(25);
  await tippe('[data-bingo-feld="0"]');
  fireEvent.change(await da('textarea[data-bingo-text]'), { target: { value: 'Cover mit Blumen' } });
  await tippe('[data-bingo-uebernehmen]');
  await tippe('[data-bingo-rest-wuerfeln]');
  await tippe('[data-bingo-starten]');
  await tippe('[data-rueckfrage-ja]');
  await vi.waitFor(() => expect(norm(q('[data-bingo-titel]')?.textContent)).toBe('Bingo 2027'));
  expect(q('[data-bingo-mischen]')).toBeNull();
  const k = (await repo.laden(2027))!;
  expect([k.gestartet, k.felder[0].text, new Set(k.felder.map((f) => f.text)).size]).toEqual([true, 'Cover mit Blumen', 25]);
});
