/** Akzeptanztests REQ-205 – Startseite im Stil „Elixier“. */
import '@testing-library/jest-dom/vitest';
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import Lesebrett from '@/elixier/Lesebrett';
import { q, qa, starte, tippe, W } from './fensterplatzHilfen';

const T = vi.hoisted(() => {
  const s = (tag: number, seite: number) => ({ zeitpunkt: new Date(2026, 11, tag, 9, 0).toISOString(), seite });
  const b = (n: number, titel: string, rest: object = {}) => ({ id: `20500000-0000-4000-8000-00000000000${n}`, titel, status: 'am_lesen', seitenanzahl: 300, aktuelleSeite: 120, ...rest });
  // Sonntag, 27.12.2026: gelesen am Mittwoch, heute nicht.
  return { buecher: [b(1, 'Momo', { sitzungen: [s(23, 120)] }), b(2, 'Krabat'), b(3, 'Emma'), b(4, 'Dracula'), b(5, 'Jane Eyre', { status: 'gelesen', beendetAm: '2026-05-02' })] };
});
vi.mock('@/buecher/demodaten', () => ({ demoBuecher: T.buecher }));
beforeEach(() => localStorage.clear());
afterEach(cleanup);

const brett = () => vi.waitFor(() => expect(q('[data-lesebrett]')).not.toBeNull(), W);

describe('REQ-205 Startseite „Elixier“', () => {
  it('[REQ-205/AK-1] ohne Ziel „Ziel festlegen“, mit Ziel „1 von 40 Büchern“', async () => {
    await starte({ stil: 'elixier' });
    await brett();
    await vi.waitFor(() => expect(q('[data-jahreselixier]')).toHaveTextContent('Zielfestlegen'), W);
    await tippe(q('[data-jahreselixier]'));
    const feld = q<HTMLInputElement>('[role="dialog"] input')!;
    expect(feld).not.toBeNull();
    const { fireEvent } = await import('@testing-library/react');
    fireEvent.change(feld, { target: { value: '40' } });
    await tippe([...qa('[role="dialog"] button')].find((k) => k.textContent === 'Sichern')!);
    await vi.waitFor(() => expect(q('[data-jahreselixier]')).toHaveTextContent('1 von 40Büchern'), W);
    // Kein Balken, kein Füllstand nach dem Stand.
    expect(q('[data-jahresziel-linie]')).toBeNull();
  });

  it('[REQ-205/AK-2] Prozentzahl öffnet „Aktuelle Seite“, Cover die Buchdetails; darunter nur der Titel', async () => {
    await starte({ stil: 'elixier' });
    await brett();
    const id = q('[data-lesestand]')!.dataset.lesestand!;
    expect(q('[data-lesestand]')).toHaveTextContent('40 %');
    expect(q('[data-lesebrett]')!.textContent).not.toMatch(/Seite|Weiterlesen/);
    await tippe(q('[data-lesestand]'));
    expect(q('[aria-label="Fortschrittsmodus"]')).not.toBeNull();
    cleanup();
    await starte({ stil: 'elixier' });
    await brett();
    await tippe(q(`[data-lesebrett] [data-start-lesekarte="${id}"]`));
    await vi.waitFor(() => expect(q('[data-buchdarstellung]')).not.toBeNull(), W);
  });

  it('[REQ-205/AK-2] Titel öffnet die Buchdetails, ohne Seitenanzahl steht „Seiten?“ am Schild', () => {
    const onBuch = vi.fn();
    const onFortschritt = vi.fn();
    render(<Lesebrett buecher={[{ id: 'a', titel: 'Momo', status: 'am_lesen' } as Buch]} frontcover={{}} onBuch={onBuch} onFortschritt={onFortschritt} />);
    q('[data-buchtitel]')!.click();
    expect(onBuch).toHaveBeenCalledTimes(1);
    expect(q('[data-lesestand]')).toHaveTextContent('Seiten?');
    q('[data-lesestand]')!.click();
    expect(onFortschritt).toHaveBeenCalledTimes(1);
  });

  it('[REQ-205/AK-3] drei Bücher auf dem Brett, das erste in der Mitte, das vierte als Zeile mit Fortschritt', async () => {
    await starte({ stil: 'elixier' });
    await brett();
    expect(q('[data-lesebrett]')).toHaveAttribute('data-lesebrett', '3');
    const zeilen = qa('li[data-start-lesekarte]');
    expect(zeilen).toHaveLength(1);
    expect(zeilen[0].querySelector('[data-fortschritt]')).not.toBeNull();
  });

  it('[REQ-205/AK-4] Lesetag leuchtet, heute steht ein leeres Fläschchen', async () => {
    await starte({ stil: 'elixier' });
    await vi.waitFor(() => expect(q('[data-wochenbrett] [data-kalender-tag="2026-12-23"]')).toHaveAttribute('data-gelesen', 'true'), W);
    expect(q('[data-kalender-tag="2026-12-23"] [data-lichtschein="gelesen"]')).not.toBeNull();
    expect(q('[data-kalender-tag="2026-12-27"] [data-leerer-flakon]')).not.toBeNull();
  });
});
