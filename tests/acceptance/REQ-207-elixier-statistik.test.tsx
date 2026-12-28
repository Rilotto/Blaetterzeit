/** Akzeptanztests REQ-207 – Statistik im Stil „Elixier“. */
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { q, qa, starte, tippe, W, zu } from './fensterplatzHilfen';

const T = vi.hoisted(() => {
  const s = (tag: number, seite: number) => ({ zeitpunkt: new Date(2026, 11, tag, 9, 0).toISOString(), seite });
  return { buecher: [{ id: '20700000-0000-4000-8000-000000000001', titel: 'Momo', status: 'am_lesen', seitenanzahl: 300, aktuelleSeite: 80, sitzungen: [s(23, 40), s(24, 80)] }] };
});
vi.mock('@/buecher/demodaten', () => ({ demoBuecher: T.buecher }));
// Die Statistik nimmt den heutigen Tag aus der Systemzeit: Sonntag, 27.12.2026.
beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 27, 18, 24) });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const statistik = async (stil: string) => {
  await starte({ stil });
  await zu('Statistik');
  await vi.waitFor(() => expect(q('[data-balken="2"]')).toHaveAttribute('data-wert', '40'), W);
};

describe('REQ-207 Statistik „Elixier“', () => {
  it('[REQ-207/AK-1] Kacheln auf Pergament ohne große Zahl, in „Klassisch“ mit', async () => {
    await statistik('elixier');
    expect(q('[data-kacheln]')).toHaveAttribute('data-pergament');
    expect(q('[data-kennzahl]')).toBeNull();
    cleanup();
    await statistik('klassisch');
    expect(q('[data-kacheln]')).not.toHaveAttribute('data-pergament');
    expect(q('[data-kennzahl]')).not.toBeNull();
  });

  it('[REQ-207/AK-2] violetter Lederrücken für Seiten aus Sessions, Wert wie bisher', async () => {
    await statistik('elixier');
    expect(q('[data-balken="2"] [data-lederruecken="violett"]')).not.toBeNull();
    expect(q('[data-balken="2"] [data-lederruecken="petrol"]')).toBeNull();
    expect(q('[data-balken="2"] [data-ruecken-zahl]')).toHaveTextContent('40');
  });

  it('[REQ-207/AK-3] Dezember 2026 als Setzkasten mit fünf Reihen und 31 Fächern', async () => {
    await statistik('elixier');
    await tippe(q('[data-zeitraum-pille="monat"]'));
    expect(q('[data-setzkasten]')).toHaveAttribute('data-setzkasten', '5');
    expect(qa('[data-setzkasten] [data-kalender-tag] [data-kalender-tagzahl]')).toHaveLength(31);
    expect(q('[data-setzkasten] [data-kalender-tag="2026-12-24"] [data-lichtschein]')).not.toBeNull();
  });
});
