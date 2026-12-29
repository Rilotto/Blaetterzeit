/** Akzeptanztests REQ-208 – Buchdetails, Profil und Unterseiten im Stil „Elixier“. */
import '@testing-library/jest-dom/vitest';
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Exlibris from '@/elixier/Exlibris';
import { q, starte, tippe, W, zu } from './fensterplatzHilfen';

const T = vi.hoisted(() => ({ buecher: [{ id: '20800000-0000-4000-8000-000000000001', titel: 'Momo', status: 'am_lesen', seitenanzahl: 300, aktuelleSeite: 120 }] }));
vi.mock('@/buecher/demodaten', () => ({ demoBuecher: T.buecher }));
beforeEach(() => localStorage.clear());
afterEach(cleanup);

const listenuebersicht = async (stil: string) => {
  await starte({ stil });
  await zu('Bücher');
  await vi.waitFor(() => expect(q('[data-abschnitt="sagas"] [data-alle-ansehen]')).not.toBeNull(), W);
  await tippe(q('[data-abschnitt="sagas"] [data-alle-ansehen]'));
  await vi.waitFor(() => expect(q('[data-listenuebersicht="saga"]')).not.toBeNull(), W);
};

describe('REQ-208 „Elixier“ durchgängig', () => {
  it('[REQ-208/AK-1] Buch auf dem Brett, Schild „40 %“ statt Balken, Statistik in Seiten', async () => {
    await starte({ stil: 'elixier' });
    await vi.waitFor(() => expect(q('[data-lesebrett] [data-start-lesekarte]')).not.toBeNull(), W);
    await tippe(q('[data-lesebrett] [data-start-lesekarte]'));
    await vi.waitFor(() => expect(q('[data-szenenkopf="hoch"] [data-buchdarstellung]')).not.toBeNull(), W);
    expect(q('[data-szenenkopf] [data-lesestand]')).toHaveTextContent('40 %');
    expect(q('[data-fortschritt]')).toBeNull();
    expect(q('[data-statistik]')).toHaveAttribute('data-pergament');
    expect(q('[data-statistik] [data-prozent]')).toHaveTextContent('120von 300 Seiten');
    expect(q('[data-statistik] [data-flamme]')).not.toBeNull();
    await tippe(q('[data-szenenkopf] [data-lesestand]'));
    expect(q('[aria-label="Fortschrittsmodus"]')).not.toBeNull();
  });

  it('[REQ-208/AK-2] Name auf dem Exlibris, ohne Namen „Blätterzeit“; nur in „Elixier“', async () => {
    const { rerender } = render(<Exlibris name="Christine" />);
    expect(q('[data-exlibris-name]')).toHaveTextContent('Christine');
    rerender(<Exlibris />);
    expect(q('[data-exlibris-name]')).toHaveTextContent('Blätterzeit');
    cleanup();
    await starte({ stil: 'elixier' });
    await zu('Profil');
    expect(q('[data-profil-exlibris]')).not.toBeNull();
    expect(q('[data-profil-karte-bibliothek]')).toHaveAttribute('data-pergament');
  });

  it('[REQ-208/AK-3] Listenübersicht mit Brett und Kerzen, in „Klassisch“ ohne', async () => {
    await listenuebersicht('elixier');
    expect(q('[data-szenenkopf]')).toHaveTextContent('Sagas');
    cleanup();
    await listenuebersicht('klassisch');
    expect(q('[data-szenenkopf]')).toBeNull();
  });
});
