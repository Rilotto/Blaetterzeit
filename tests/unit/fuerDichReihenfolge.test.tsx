import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { buecherAbschnitte, geordneteAbschnitte, reihenfolgeLesen, verschieben, zielIndex, type AbschnittDefinition } from '@/buecher/abschnitte';
import { FUER_DICH_ZEILEN_RASTER } from '@/buecher/BlattFuerDich';
import { InMemoryEinstellungRepository } from '@/storage/InMemoryEinstellungRepository';
import BuecherAnsicht from '@/views/BuecherAnsicht';

afterEach(cleanup);

const R = FUER_DICH_ZEILEN_RASTER;
const seite = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[data-seite="buecher"] > section')).map((s) => s.getAttribute('aria-label'));
const blatt = () => screen.queryByRole('dialog', { name: '„Für dich“ anpassen' });
const blattZeilen = () => Array.from(document.querySelectorAll('[data-fuer-dich-zeile]')).map((z) => z.getAttribute('data-fuer-dich-zeile'));
const oeffnen = () => fireEvent.click(screen.getByRole('button', { name: 'Filter und Einstellungen' }));
const ziehe = (id: string, dy: number) => {
  const g = document.querySelector(`[data-fuer-dich-griff="${id}"]`)!;
  fireEvent.pointerDown(g, { pointerId: 1, clientY: 300, button: 0 });
  fireEvent.pointerMove(g, { pointerId: 1, clientY: 300 + dy / 2 });
  fireEvent.pointerMove(g, { pointerId: 1, clientY: 300 + dy });
  fireEvent.pointerUp(g, { pointerId: 1, clientY: 300 + dy });
};

describe('Reihenfolge „Für dich“ (REQ-155)', () => {
  it('geordneteAbschnitte: gespeicherte Reihenfolge, unbekannte IDs fallen weg, Neue ans Ende', () => {
    const neu: AbschnittDefinition = { id: 'neu', titel: 'Neu', darstellen: () => null };
    const ids = geordneteAbschnitte([...buecherAbschnitte, neu], ['alle-buecher', 'weg', 'sagas', 'sagas', 'noch-zu-lesen', 'sammlungen']).map((a) => a.id);
    expect(ids).toEqual(['alle-buecher', 'sagas', 'noch-zu-lesen', 'sammlungen', 'neu']);
    expect(geordneteAbschnitte(buecherAbschnitte, []).map((a) => a.id)).toEqual(buecherAbschnitte.map((a) => a.id));
  });

  it('verschieben und zielIndex', () => {
    expect(verschieben(['a', 'b', 'c', 'd'], 3, 0)).toEqual(['d', 'a', 'b', 'c']);
    expect(verschieben(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
    expect(verschieben(['a', 'b'], 0, 5)).toEqual(['a', 'b']);
    const raster = [R, R, R, R];
    expect(zielIndex(raster, 3, -3 * R)).toBe(0);
    expect(zielIndex(raster, 0, R * 0.4)).toBe(0);
    expect(zielIndex(raster, 0, R * 0.6)).toBe(1);
    expect(zielIndex(raster, 1, 10 * R)).toBe(3);
    expect(zielIndex(raster, 2, 0)).toBe(2);
  });

  it('beschädigte Reihenfolge gilt als keine', async () => {
    const repo = new InMemoryEinstellungRepository();
    await repo.speichern('fuerDichReihenfolge', '{kaputt');
    expect(await reihenfolgeLesen(repo)).toEqual([]);
  });

  it('Ziehen am Griff wirkt sofort, dauerhaft und unabhängig von „Speichern“', async () => {
    const repo = new InMemoryEinstellungRepository();
    render(<BuecherAnsicht buecher={[]} einstellungRepository={repo} />);
    await act(async () => {});
    oeffnen();
    expect(blattZeilen()).toEqual(['noch-zu-lesen', 'sagas', 'sammlungen', 'alle-buecher']);
    expect(document.querySelectorAll('[data-fuer-dich-griff] [data-symbol="griff"]')).toHaveLength(4);

    ziehe('alle-buecher', -3 * R);
    expect(blattZeilen()).toEqual(['alle-buecher', 'noch-zu-lesen', 'sagas', 'sammlungen']);
    expect(seite()).toEqual(['Alle Bücher', 'Noch zu lesen', 'Sagas', 'Sammlungen']);
    await act(async () => {});
    expect(JSON.parse((await repo.lesen('fuerDichReihenfolge'))!)).toEqual(['alle-buecher', 'noch-zu-lesen', 'sagas', 'sammlungen']);

    // Haken entfernen, dann mit X schließen: Haken verworfen, Reihenfolge bleibt.
    fireEvent.click(within(blatt()!).getByRole('checkbox', { name: 'Sagas' }));
    fireEvent.click(within(blatt()!).getByRole('button', { name: 'Schließen' }));
    expect(seite()).toEqual(['Alle Bücher', 'Noch zu lesen', 'Sagas', 'Sammlungen']);
    cleanup();

    // Neustart
    render(<BuecherAnsicht buecher={[]} einstellungRepository={repo} />);
    await act(async () => {});
    expect(seite()).toEqual(['Alle Bücher', 'Noch zu lesen', 'Sagas', 'Sammlungen']);
    oeffnen();
    expect(blattZeilen()).toEqual(['alle-buecher', 'noch-zu-lesen', 'sagas', 'sammlungen']);
  });

  it('Ausgeblendete behalten ihren Platz; kleines Ziehen und Tippen ändern nichts', async () => {
    const repo = new InMemoryEinstellungRepository();
    await repo.speichern('fuerDichAusgeblendet', '["sagas"]');
    render(<BuecherAnsicht buecher={[]} einstellungRepository={repo} />);
    await act(async () => {});
    oeffnen();
    ziehe('sammlungen', R * 0.3);
    expect(blattZeilen()).toEqual(['noch-zu-lesen', 'sagas', 'sammlungen', 'alle-buecher']);
    fireEvent.click(within(blatt()!).getByRole('checkbox', { name: 'Sagas' }));
    expect(blattZeilen()).toEqual(['noch-zu-lesen', 'sagas', 'sammlungen', 'alle-buecher']);
    ziehe('alle-buecher', -3 * R);
    expect(seite()).toEqual(['Alle Bücher', 'Noch zu lesen', 'Sammlungen']);
    fireEvent.click(within(blatt()!).getByRole('button', { name: 'Speichern' }));
    expect(seite()).toEqual(['Alle Bücher', 'Noch zu lesen', 'Sagas', 'Sammlungen']);
  });

  it('Pfeiltasten am Griff verschieben um einen Platz', async () => {
    render(<BuecherAnsicht buecher={[]} einstellungRepository={new InMemoryEinstellungRepository()} />);
    await act(async () => {});
    oeffnen();
    fireEvent.keyDown(document.querySelector('[data-fuer-dich-griff="noch-zu-lesen"]')!, { key: 'ArrowDown' });
    expect(blattZeilen()).toEqual(['sagas', 'noch-zu-lesen', 'sammlungen', 'alle-buecher']);
    fireEvent.keyDown(document.querySelector('[data-fuer-dich-griff="sagas"]')!, { key: 'ArrowUp' });
    expect(blattZeilen()).toEqual(['sagas', 'noch-zu-lesen', 'sammlungen', 'alle-buecher']);
  });
});

describe('Ziehen mit gebündelten Zeigerereignissen (REQ-155)', () => {
  it('Down, Move und Up in einem act() ohne Neuzeichnen dazwischen verschieben trotzdem', async () => {
    const repo = new InMemoryEinstellungRepository();
    render(<BuecherAnsicht buecher={[]} einstellungRepository={repo} />);
    await act(async () => {});
    oeffnen();
    const g = document.querySelector('[data-fuer-dich-griff="alle-buecher"]')!;
    act(() => {
      g.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1, clientY: 300, button: 0 }));
      g.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 1, clientY: 300 - R }));
      g.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 1, clientY: 300 - 3 * R }));
      g.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1, clientY: 300 - 3 * R }));
    });
    expect(blattZeilen()).toEqual(['alle-buecher', 'noch-zu-lesen', 'sagas', 'sammlungen']);
    expect(seite()).toEqual(['Alle Bücher', 'Noch zu lesen', 'Sagas', 'Sammlungen']);
    await act(async () => {});
    expect(JSON.parse((await repo.lesen('fuerDichReihenfolge'))!)).toEqual(['alle-buecher', 'noch-zu-lesen', 'sagas', 'sammlungen']);
  });
});
