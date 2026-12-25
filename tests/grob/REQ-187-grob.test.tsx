/**
 * Grober Test REQ-187 – Trichter und Blatt „Filter“: auswählen, mitzählen, verwerfen, übernehmen.
 * Fein: tests/acceptance/REQ-187-buchfilter-auswaehlen.test.tsx.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import BuecherAnsicht from '@/views/BuecherAnsicht';

afterEach(cleanup);
const norm = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim();
const q = (s: string) => document.querySelector<HTMLElement>(s);
const da = (s: string) => vi.waitFor(() => (expect(q(s), s).not.toBeNull(), q(s)!), { timeout: 3000 });
async function tippe(el: Element) {
  fireEvent.click(el);
  await act(async () => void (await new Promise((r) => setTimeout(r, 40))));
}
const titel = () => [...document.querySelectorAll('[data-uebersicht] li [data-buchtitel]')].map((e) => norm(e.textContent));

it('[REQ-187/GROB] Trichter öffnet das Blatt, der Knopf zählt mit; „✕“ verwirft, der Knopf übernimmt', async () => {
  const buecher: Buch[] = [
    { id: 'a', titel: 'Rabenherz', status: 'ungelesen', genres: ['Fantasy'] },
    { id: 'b', titel: 'Glasherz', status: 'gelesen', genres: ['Krimi'] },
  ];
  render(<BuecherAnsicht buecher={buecher} />);
  await tippe(within(screen.getByRole('group', { name: 'Filter' })).getByRole('button', { name: 'Alle' }));
  const waehlen = async () => {
    await tippe(await da('[data-filter-trichter]'));
    await tippe(await da('[data-filter-abschnitt="genres"] [data-filter-wert="Fantasy"]'));
    expect([norm(q('[data-filter-aktiv]')?.textContent), norm(q('[data-filter-anwenden]')?.textContent)]).toEqual(['1 Filter aktiv', '1 Buch anzeigen']);
  };
  await waehlen();
  await tippe(screen.getByRole('button', { name: 'Schließen' }));
  expect([q('[data-blatt-filter]'), titel()]).toEqual([null, ['Glasherz', 'Rabenherz']]);
  await waehlen();
  await tippe(q('[data-filter-anwenden]')!);
  expect([q('[data-blatt-filter]'), titel()]).toEqual([null, ['Rabenherz']]);
});
