// Notizbuch-Texte (REQ-176) und Text auf der Rückseite (REQ-177) in den Buchdetails.
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Ansicht3d from '@/buchdetails/ansicht3d/Ansicht3d';
import type { Buch } from '@/domain/buch';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import { InMemoryImageStore } from '@/storage/InMemoryImageStore';
import { InMemoryZitatRepository } from '@/storage/InMemoryZitatRepository';
import BuchDetails from '@/views/BuchDetails';

const q = (s: string) => document.querySelector<HTMLElement>(s);
const ruhe = () => act(async () => void (await new Promise((r) => setTimeout(r, 0))));
afterEach(cleanup);

async function oeffnen(extra: Partial<Buch> = {}) {
  const buch: Buch = { id: 'b', titel: 'Titel', status: 'ungelesen', ...extra };
  const repository = new InMemoryBookRepository();
  await repository.save(buch);
  render(<BuchDetails buchId="b" buch={buch} repository={repository} bildspeicher={new InMemoryImageStore()} zitatRepository={new InMemoryZitatRepository()} startReiter="notizbuch" onZurueck={() => {}} />);
  await ruhe();
  return repository;
}
const kopf = (id: string) => q(`[data-notizbuch-abschnitt="${id}"] [aria-expanded]`)!;

describe('Notizbuch-Texte', () => {
  it('eintragen, ändern, verwerfen und leeren; Rückseite folgt sofort', async () => {
    const repo = await oeffnen({ klappentext: 'Innen' });
    expect([...document.querySelectorAll('[data-notizbuch-abschnitt]')].map((s) => s.getAttribute('data-notizbuch-abschnitt'))).toEqual(['zitate', 'worum', 'klappentext']);
    expect(kopf('worum')).toHaveAttribute('aria-expanded', 'false');
    expect(q('[data-buchtext]')).toBeNull();
    fireEvent.click(kopf('worum'));
    expect(kopf('klappentext')).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(q('[data-buchtext-hinzufuegen="worum"]')!);
    fireEvent.change(q('[data-buchtext-feld]')!, { target: { value: '  Eins\n\nZwei \n' } });
    fireEvent.click(q('[data-blatt-sichern="buchtext"]')!);
    await ruhe();
    expect(await repo.get('b')).toMatchObject({ worumGehtEs: 'Eins\n\nZwei', klappentext: 'Innen' });
    expect(q('[data-buchtext="worum"]')!.textContent).toBe('Eins\n\nZwei');

    fireEvent.click(q('[data-seite="rueckseite"]')!);
    const text = q('[data-bereich="rueckseite"] [data-rueckseitentext]')!;
    expect(text.querySelectorAll('[data-absatz]')).toHaveLength(2);
    expect(text).toHaveAttribute('data-schrift', '14');
    expect(q('[data-bereich="rueckseite"]')!.style.border).not.toMatch(/dashed/);
    expect(q('[data-bereich="rueckseite"]')).toHaveAttribute('data-buch-form');

    fireEvent.click(q('[data-buchtext="worum"]')!);
    fireEvent.change(q('[data-buchtext-feld]')!, { target: { value: 'Verworfen' } });
    fireEvent.click(q('[data-blatt-hintergrund]')!);
    expect(q('[data-buchtext="worum"]')!.textContent).toBe('Eins\n\nZwei');
    fireEvent.click(q('[data-buchtext="worum"]')!);
    fireEvent.change(q('[data-buchtext-feld]')!, { target: { value: ' \n ' } });
    fireEvent.click(q('[data-blatt-sichern="buchtext"]')!);
    await ruhe();
    expect(await repo.get('b')).not.toHaveProperty('worumGehtEs');
    expect(q('[data-bereich="rueckseite"]')!.textContent).toBe('Rückseite +');
  });
});

it('3D-Modell: Foto vor Text vor leerer Fläche', () => {
  const inhalt = (worumGehtEs?: string, rueckseite?: string) => {
    cleanup();
    render(<Ansicht3d buch={{ titel: 'T', worumGehtEs, buchfarbe: '#1A6B3C' }} bilder={rueckseite ? { rueckseite } : {}} onSchliessen={vi.fn()} onBearbeiten={vi.fn()} />);
    return q('[data-flaeche="hinten"]')!;
  };
  expect(inhalt().dataset.inhalt).toBe('primaer');
  expect(inhalt('Text', 'data:image/png;base64,AA').dataset.inhalt).toBe('bild');
  const f = inhalt('Text');
  expect([f.dataset.inhalt, f.textContent, f.style.backgroundColor]).toEqual(['text', 'Text', 'var(--bz-farbe-ghost)']);
});
