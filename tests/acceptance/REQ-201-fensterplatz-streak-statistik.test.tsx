/** Akzeptanztests REQ-201 – Lesetage als Fenster mit Cover und Kerze, Balken als Häuser. */
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LESEND, q, qa, starte, tippe, W, zu } from './fensterplatzHilfen';

const T = vi.hoisted(() => {
  const s = (tag: number, seite: number) => ({ zeitpunkt: new Date(2026, 11, tag, 9, 0).toISOString(), seite });
  // Gelesen am Mi 23., Do 24., Fr 25. und Sa 26.; heute, So 27., noch nicht.
  return { buecher: [{ id: '19800000-0000-4000-8000-000000000001', titel: 'Momo', status: 'am_lesen', seitenanzahl: 300, aktuelleSeite: 150, sitzungen: [s(23, 40), s(24, 80), s(25, 120), s(26, 150)] }] };
});
vi.mock('@/buecher/demodaten', () => ({ demoBuecher: T.buecher }));
beforeEach(() => localStorage.clear());
afterEach(cleanup);

const tag = (d: number) => q(`[data-kalender-tag="2026-12-${d}"]`)!;
const wocheDa = () => vi.waitFor(() => expect(tag(23)).toHaveAttribute('data-gelesen', 'true'), W);

describe('REQ-201 Streak und Statistik', () => {
  it('[REQ-201/AK-1] Lesetag: Cover und brennende Kerze, Fensterbank „Mi 23“; ohne Lesen leeres Fenster', async () => {
    await starte({ stil: 'fensterplatz' });
    await wocheDa();
    expect(tag(23)).toHaveAttribute('data-buch-id', LESEND);
    expect(tag(23).querySelector('[data-kerze="an"]')).not.toBeNull();
    expect(tag(23).querySelector('[data-kalender-tagzahl]')).toHaveTextContent('Mi 23');
    expect(tag(21).querySelector('[data-kerze="aus"]')).not.toBeNull();
    expect(tag(21).querySelector('[data-kalender-cover], [data-kalender-cover-platzhalter]')).toBeNull();
  });

  it('[REQ-201/AK-2] heute erst nach dem Eintragen mit Cover und brennender Kerze', async () => {
    await starte({ stil: 'fensterplatz' });
    await wocheDa();
    expect(tag(27)).toHaveAttribute('data-heute', 'true');
    expect(tag(27).querySelector('[data-kerze="aus"]')).not.toBeNull();
    expect(tag(27)).not.toHaveAttribute('data-buch-id');
    expect(q('[data-start-serientext]')).toHaveTextContent('4 Tage in Folge');
    expect(q('[data-serienkerze]')).toHaveAttribute('data-serienkerze', 'ausgegraut');
    await tippe(q('[data-start-weiterlesen]'));
    const feld = q<HTMLInputElement>('[data-blatt-unten] input')!;
    fireEvent.change(feld, { target: { value: '180' } });
    await tippe(screen.getByRole('button', { name: 'Sichern' }));
    await vi.waitFor(() => expect(tag(27).querySelector('[data-kerze="an"]')).not.toBeNull(), W);
    expect(tag(27)).toHaveAttribute('data-buch-id', LESEND);
    expect(q('[data-start-serientext]')).toHaveTextContent('5 Tage in Folge');
    expect(q('[data-serienkerze]')).toHaveAttribute('data-serienkerze', 'aktiv');
  });

  it('[REQ-201/AK-3] Statistik: Fenster in Woche und Monat, Häuser mit denselben Werten wie in „Klassisch“', async () => {
    const werte = async (stil: string) => {
      const { unmount } = await starte({ stil });
      await zu('Statistik');
      await vi.waitFor(() => expect(q('[data-balken="2"]')).toHaveAttribute('data-wert', '40'), W);
      const w = qa('[data-balken]').map((e) => e.dataset.wert);
      return { w, unmount };
    };
    const klassisch = await werte('klassisch');
    expect(q('[data-stadt]')).toBeNull();
    klassisch.unmount();
    const fenster = await werte('fensterplatz');
    expect(fenster.w).toEqual(klassisch.w);
    expect(q('[data-stadt]')).not.toBeNull();
    expect(qa('[data-hauszahl]').map((e) => e.textContent)).toEqual(klassisch.w.filter((x) => x !== '0'));
    expect(qa('[data-fenstertage] [data-kalender-tag]')).toHaveLength(7);
    await tippe(q('[data-zeitraum-pille="monat"]'));
    expect(qa('[data-fenstertage] [data-kalender-tag]')).toHaveLength(31);
    expect(tag(23).querySelector('[data-kalender-tagzahl]')).toHaveTextContent(/^23$/);
  });
});
