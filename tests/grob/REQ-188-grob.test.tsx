/**
 * Grober Test REQ-188 – Buchfilter: Verknüpfung der Eigenschaften, Inhaltswarnungen, Pillen, leeres Ergebnis.
 * Fein: tests/acceptance/REQ-188-buchfilter-wirkung.test.tsx und REQ-188-buchfilter-fachlogik.test.ts.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import { filterAnwenden, LEERER_FILTER, type Buchfilter } from '@/domain/buchfilter';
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

const BUECHER: Buch[] = [
  { id: 'a', titel: 'A', status: 'ungelesen', genres: ['Fantasy'], tropes: ['Dragons', 'Slow burn'], inhaltswarnungen: ['War'], format: 'ebook' },
  { id: 'b', titel: 'B', status: 'ungelesen', genres: ['Krimi'], tropes: ['Dragons'] },
  { id: 'c', titel: 'C', status: 'gelesen' },
];

it('[REQ-188/GROB] innerhalb einer Eigenschaft reicht ein Treffer, bei Tropes müssen alle passen, Warnungen blenden aus', () => {
  const treffer = (f: Partial<Buchfilter>) => filterAnwenden(BUECHER, { ...LEERER_FILTER, ...f }).map((b) => b.titel).join('');
  expect(treffer({})).toBe('ABC');
  expect(treffer({ genres: ['Fantasy', 'Krimi'] })).toBe('AB');
  expect(treffer({ genres: ['Fantasy', 'Krimi'], formate: ['ebook'] })).toBe('A');
  expect(treffer({ tropes: ['Dragons', 'Slow burn'] })).toBe('A');
  expect(treffer({ ohneWarnungen: ['War'] })).toBe('BC');
});

it('[REQ-188/GROB] Filter wirkt in der Übersicht, zeigt Pille und Plakette; ohne Treffer hilft „Filter zurücksetzen“', async () => {
  render(<BuecherAnsicht buecher={BUECHER} />);
  const pille = (name: string) => within(screen.getByRole('group', { name: 'Filter' })).getByRole('button', { name });
  await tippe(pille('Alle'));
  await tippe(await da('[data-filter-trichter]'));
  await tippe(await da('[data-filter-wert="gelesen"]'));
  await tippe(q('[data-filter-anwenden]')!);
  expect([titel(), norm(q('[data-filter-pille]')?.textContent), q('[data-filter-trichter]')!.dataset.anzahl]).toEqual([['C'], 'gelesen', '1']);
  await tippe(pille('Noch zu lesen'));
  expect(norm(q('[data-filter-leer]')?.textContent)).toContain('Kein Buch passt zu deinen Filtern');
  await tippe(q('[data-filter-leer-zuruecksetzen]')!);
  expect([titel(), q('[data-filter-pille]')]).toEqual([['A', 'B'], null]);
});
