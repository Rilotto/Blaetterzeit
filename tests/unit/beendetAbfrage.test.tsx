import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { statusSetzen, ungefaehresDatum, type Buch } from '@/domain/buch';
import { anzeigeProzent, anzeigeStand, fortschrittSichern, fortschrittText } from '@/domain/fortschritt';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import { InMemoryImageStore } from '@/storage/InMemoryImageStore';
import BuchDetails from '@/views/BuchDetails';

afterEach(cleanup);

const ID = '7d3e2a10-5b4c-4d6e-8f70-9a8b7c6d5e4f';
const jetzt = () => new Date(2026, 11, 22, 20, 0);
const buch = (extra: Partial<Buch> = {}): Buch => ({ id: ID, titel: 'Momo', status: 'am_lesen', ...extra });

describe('Fachlogik (REQ-167)', () => {
  it('ungefähres Datum: drei Formate, leer, ungültig und Zukunft', () => {
    const p = (t: string) => ungefaehresDatum(t, jetzt());
    expect(p('14.03.2024')).toEqual({ ok: true, datum: '2024-03-14' });
    expect(p(' 03.2024 ')).toEqual({ ok: true, datum: '2024-03-01' });
    expect(p('2024')).toEqual({ ok: true, datum: '2024-01-01' });
    expect(p('  ')).toEqual({ ok: true });
    for (const t of ['22.12.2026', '12.2026', '2026']) expect(p(t).ok).toBe(true);
    for (const t of ['31.02.2024', '13.2024', '0000', '1.3.2024', 'letztes Jahr', '23.12.2026', '01.2027', '2027']) expect(p(t)).toEqual({ ok: false });
  });

  it('Anzeige 100 % nur bei gelesen, gespeicherter Stand und Sitzungen bleiben', () => {
    const b = buch({ seitenanzahl: 400, aktuelleSeite: 120 });
    const g = statusSetzen(b, 'gelesen');
    expect(g).toEqual({ ...b, status: 'gelesen' });
    expect(fortschrittText(anzeigeStand(g))).toBe('400 / 400');
    expect(fortschrittText(anzeigeStand({ ...g, fortschrittsmodus: 'prozent', fortschrittProzent: 30 }))).toBe('100 %');
    expect(anzeigeProzent(buch({ status: 'gelesen' }))).toBe(100);
    expect(anzeigeProzent(b)).toBe(30);
    // Sichern im Menü „Aktuelle Seite“ rechnet mit dem echten Lesestand: Erhöhung ergibt weiter eine Sitzung.
    expect(fortschrittSichern(g, 'seite', 200, jetzt()).sitzungen).toHaveLength(1);
  });
});

describe('Abfrage in den Buchdetails (REQ-167)', () => {
  async function zeige(b: Buch) {
    const repo = new InMemoryBookRepository();
    await repo.save(b);
    render(<BuchDetails buchId={b.id} buch={b} repository={repo} bildspeicher={new InMemoryImageStore()} jetzt={jetzt} onZurueck={() => {}} />);
    await act(async () => {});
    return repo;
  }
  const tippe = async (el: Element) => {
    fireEvent.click(el);
    await act(async () => void (await new Promise((r) => setTimeout(r, 20))));
  };
  const status = async (name: string) => {
    await tippe(document.querySelector('[data-statuspille]')!);
    await tippe(within(screen.getByRole('menu', { name: 'Status wählen' })).getByRole('menuitem', { name }));
  };
  const frage = (k: string) => document.querySelector<HTMLElement>(`[data-rueckfrage-fenster="${k}"]`);
  const knopf = (k: string, name: string) => within(frage(k)!).getByRole('button', { name });

  it('„Nein“: ungültige Eingabe hebt hervor, gültige speichert Status und Datum gemeinsam', async () => {
    const repo = await zeige(buch({ seitenanzahl: 400, aktuelleSeite: 120 }));
    await status('gelesen');
    expect(document.querySelector('[data-fortschritt-text]')).toHaveTextContent('400 / 400');
    expect(document.querySelector('[data-prozent]')).toHaveTextContent('100 %');
    await tippe(knopf('beendet-heute', 'Nein'));
    expect(frage('beendet-heute')).toBeNull();
    const feld = screen.getByLabelText('Wann hast du es ungefähr beendet?');
    fireEvent.change(feld, { target: { value: '2027' } });
    await tippe(knopf('beendet-ungefaehr', 'Sichern'));
    expect(feld).toHaveAttribute('aria-invalid', 'true');
    expect((await repo.get(ID))?.beendetAm).toBeUndefined();
    fireEvent.change(feld, { target: { value: '03.2024' } });
    expect(feld).not.toHaveAttribute('aria-invalid');
    await tippe(knopf('beendet-ungefaehr', 'Sichern'));
    expect(frage('beendet-ungefaehr')).toBeNull();
    expect(await repo.get(ID)).toMatchObject({ status: 'gelesen', beendetAm: '2024-03-01', aktuelleSeite: 120 });
    await status('am lesen');
    expect(document.querySelector('[data-fortschritt-text]')).toHaveTextContent('120 / 400');
    // Datum schon vorhanden: keine Abfrage, Datum bleibt.
    await status('gelesen');
    expect(document.querySelector('[data-rueckfrage-fenster]')).toBeNull();
    expect((await repo.get(ID))?.beendetAm).toBe('2024-03-01');
  });

  it('Schließen ohne Antwort und leeres Feld: gelesen ohne Datum, kein erneutes Fragen', async () => {
    const repo = await zeige(buch());
    await status('gelesen');
    await tippe(document.querySelector('[data-rueckfrage-hintergrund]')!);
    expect(document.querySelector('[data-rueckfrage-fenster]')).toBeNull();
    await status('gelesen');
    expect(document.querySelector('[data-rueckfrage-fenster]')).toBeNull();
    await status('ungelesen');
    await status('gelesen');
    await tippe(knopf('beendet-heute', 'Nein'));
    await tippe(knopf('beendet-ungefaehr', 'Sichern'));
    expect(document.querySelector('[data-rueckfrage-fenster]')).toBeNull();
    const b = await repo.get(ID);
    expect(b?.status).toBe('gelesen');
    expect(b?.beendetAm).toBeUndefined();
  });
});
