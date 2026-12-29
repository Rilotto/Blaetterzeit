/** Akzeptanztests REQ-206 – Sagas, Sammlungen und Bibliothek im Stil „Elixier“. */
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { waendeFuer, wandEintragFuer } from '@/bibliothek/aussehen';
import type { Buch } from '@/domain/buch';
import type { Liste, Zugehoerigkeit } from '@/domain/listen';
import { Glocken, Schubladen } from '@/elixier/Listen';
import { q } from './fensterplatzHilfen';

afterEach(cleanup);
const liste = { id: 's1', art: 'saga', name: 'Moonfall' } as Liste;
const buecher = [
  { id: 'b2', titel: 'Zweites', bandnummer: 2, status: 'ungelesen', cover: 'data:zwei' },
  { id: 'b1', titel: 'Erstes', bandnummer: 1, status: 'gelesen' },
] as Buch[];
const zug = [{ listeId: 's1', buchId: 'b2' }, { listeId: 's1', buchId: 'b1' }] as Zugehoerigkeit[];
const grund = { titel: 'Sagas', listen: [liste], zug, buecher };

describe('REQ-206 Bücher und Bibliothek in „Elixier“', () => {
  it('[REQ-206/AK-1] Cover von Band 1 im Rahmen, „1 von 2“ am Schild, Antippen öffnet die Saga', () => {
    const onAntippen = vi.fn();
    render(<Glocken {...grund} frontcover={{ b1: 'data:eins' }} listenbilder={{}} onAntippen={onAntippen} />);
    expect(q('[data-listenbild]')).toHaveAttribute('src', 'data:eins');
    expect(q('[data-listentitel]')).toHaveTextContent('Moonfall');
    expect(q('[data-saga-stand]')).toHaveTextContent('1 von 2');
    fireEvent.click(q('[data-listeneintrag="s1"]')!);
    expect(onAntippen).toHaveBeenCalledWith(liste);
  });

  it('[REQ-206/AK-2] eigenes Saga-Bild hat Vorrang; ohne Bild und Cover bleibt der Rahmen leer', () => {
    const { rerender } = render(<Glocken {...grund} frontcover={{ b1: 'data:eins' }} listenbilder={{ s1: 'data:saga' }} onAntippen={() => {}} />);
    expect(q('[data-listenbild]')).toHaveAttribute('src', 'data:saga');
    rerender(<Glocken {...grund} frontcover={{}} listenbilder={{}} onAntippen={() => {}} />);
    expect(q('[data-listenbild]')).toBeNull();
  });

  it('[REQ-206/AK-3] Sammlung als Schublade mit Name und Anzahl', () => {
    render(<Schubladen {...grund} titel="Sammlungen" frontcover={{}} listenbilder={{}} onAntippen={() => {}} />);
    expect(q('[data-schubladen] [data-listeneintrag]')).toHaveTextContent('Moonfall2');
  });

  it('[REQ-206/AK-4] Standardwand heißt nur in „Elixier“ „Alchemistennische“ und behält ihre Kennung', () => {
    expect(waendeFuer(false, undefined, true).map((w) => w.name)).toEqual(['Alchemistennische', 'Eigenes Bild']);
    expect(wandEintragFuer('helles-holz', false, true)).toMatchObject({ id: 'helles-holz', name: 'Alchemistennische' });
    expect(wandEintragFuer('helles-holz', false).name).toBe('Helles Holz');
    expect(wandEintragFuer('eigenes-bild', false, true).name).toBe('Eigenes Bild');
  });
});
