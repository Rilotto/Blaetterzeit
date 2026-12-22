import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import { InMemoryEinstellungRepository } from '@/storage';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import { InMemoryImageStore } from '@/storage/InMemoryImageStore';
import BuchDetails from '@/views/BuchDetails';

afterEach(cleanup);

const A: Buch = { id: 'a0000000-0000-4000-8000-000000000001', titel: 'A', status: 'ungelesen', genres: ['Drama', 'Chick-Lit'] };
const B: Buch = { id: 'a0000000-0000-4000-8000-000000000002', titel: 'B', status: 'ungelesen', genres: ['Chick-Lit', 'Krimi'] };
const warte = (ms = 0) => act(() => new Promise<void>((r) => setTimeout(r, ms)));
const q = (sel: string) => document.querySelector<HTMLElement>(sel);
const tippe = async (el: Element) => {
  fireEvent.click(el);
  await warte();
};
const knopf = (fenster: string, name: string | RegExp) => within(q(fenster)!).getByRole('button', { name });
const pillenGewaehlt = () => [...document.querySelectorAll('[data-auswahl-fenster] [data-auswahl-bereich="alle"] [data-auswahl-pille][aria-pressed="true"]')].map((p) => p.textContent);
const zurueckTaste = async () => {
  act(() => window.history.back());
  await warte(60);
};

async function oeffne() {
  const repo = new InMemoryBookRepository();
  const einstellungen = new InMemoryEinstellungRepository();
  for (const b of [A, B]) await repo.save(b);
  render(<BuchDetails buchId={A.id} buch={A} repository={repo} einstellungRepository={einstellungen} bildspeicher={new InMemoryImageStore()} onZurueck={() => {}} />);
  await warte();
  await tippe(q('[data-reiter="details"]')!);
  return { repo, einstellungen };
}
async function angabeAendern(feld: 'verlag' | 'band', wert: string) {
  await tippe(q(`[data-ausgabe-zeile="${feld}"]`)!);
  fireEvent.change(q(`[data-blatt-feld="${feld}"]`)!, { target: { value: wert } });
  await tippe(q(`[data-blatt-sichern="${feld}"]`)!);
}

describe('Auswahlfenster in den Buchdetails', () => {
  it.each([
    ['Umbenennen', ['Drama', 'Frauenroman'], ['Frauenroman', 'Krimi']],
    ['Löschen', ['Drama'], ['Krimi']],
  ])('%s bei noch laufendem Speichern: weder die frühere noch eine währenddessen gemachte Änderung stellt den alten Stand her', async (was, genresA, genresB) => {
    const { repo } = await oeffne();
    await tippe(q('[data-details-bearbeiten="genres"]')!);
    await tippe(knopf('[data-auswahl-fenster]', 'Bearbeiten'));
    // Ab jetzt speichert das Repository langsam.
    const save = repo.save.bind(repo);
    repo.save = async (b) => {
      await new Promise((r) => setTimeout(r, 30));
      await save(b);
    };
    await tippe(knopf('[data-bearbeiten-fenster]', was === 'Löschen' ? 'Chick-Lit löschen' : 'Chick-Lit umbenennen'));
    // Unmittelbar vorher eine andere Angabe, ihr Speichern läuft noch.
    await angabeAendern('band', '3');
    if (was === 'Löschen') fireEvent.click(knopf('[data-rueckfrage-fenster="eintrag-loeschen"]', 'Löschen'));
    else {
      fireEvent.change(within(q('[data-eintrag-fenster]')!).getByLabelText('Name'), { target: { value: 'Frauenroman' } });
      fireEvent.click(knopf('[data-eintrag-fenster]', 'Sichern'));
    }
    await warte(5);
    // Während die Bücher umgeschrieben werden, ändert sich hinter den Fenstern eine weitere Angabe.
    await angabeAendern('verlag', 'Neuer Verlag');
    await warte(250);
    expect(await repo.get(A.id)).toEqual({ ...A, genres: genresA, bandnummer: 3, verlag: 'Neuer Verlag' });
    expect((await repo.get(B.id))?.genres).toEqual(genresB);
    expect([...document.querySelectorAll('[data-pillen="genres"] [data-pille-gefuellt]')].map((p) => p.textContent)).toEqual(genresA);
    await angabeAendern('verlag', 'Noch einer');
    await warte(80);
    expect(await repo.get(A.id)).toEqual({ ...A, genres: genresA, bandnummer: 3, verlag: 'Noch einer' });
    expect(q('[data-bearbeiten-zeile="Chick-Lit"]')).toBeNull();
  });

  it('nach dem Umbenennen neu angelegter alter Name bleibt beim Sichern erhalten', async () => {
    const { repo } = await oeffne();
    await tippe(q('[data-details-bearbeiten="genres"]')!);
    await tippe(knopf('[data-auswahl-fenster]', 'Bearbeiten'));
    await tippe(knopf('[data-bearbeiten-fenster]', 'Chick-Lit umbenennen'));
    fireEvent.change(within(q('[data-eintrag-fenster]')!).getByLabelText('Name'), { target: { value: 'Neu' } });
    await tippe(knopf('[data-eintrag-fenster]', 'Sichern'));
    await tippe(knopf('[data-bearbeiten-fenster]', 'Schließen'));
    fireEvent.change(q('[data-auswahl-suche]')!, { target: { value: 'Chick-Lit' } });
    await tippe(within(q('[data-auswahl-hinzufuegen]')!).getByRole('button'));
    await tippe(knopf('[data-auswahl-fenster]', 'Sichern'));
    await warte(20);
    expect((await repo.get(A.id))?.genres).toEqual(['Drama', 'Neu', 'Chick-Lit']);
  });

  it('schlägt das Speichern eines Buches fehl, bleibt alles beim Alten und das Fenster offen', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { repo, einstellungen } = await oeffne();
    await tippe(q('[data-details-bearbeiten="genres"]')!);
    await tippe(knopf('[data-auswahl-fenster]', 'Bearbeiten'));
    await tippe(knopf('[data-bearbeiten-fenster]', 'Chick-Lit löschen'));
    const save = repo.save.bind(repo);
    repo.save = async (b) => {
      if (b.id === B.id) throw new Error('voll');
      await save(b);
    };
    await tippe(knopf('[data-rueckfrage-fenster]', 'Löschen'));
    await warte(20);
    expect(q('[data-rueckfrage-fenster]')).toHaveTextContent('Konnte nicht gelöscht werden');
    expect(await repo.list()).toEqual([A, B]);
    expect(await einstellungen.lesen('katalogGenres')).toBeUndefined();
    expect(q('[data-bearbeiten-zeile="Chick-Lit"]')).toHaveTextContent('in 2 Büchern');
  });

  it('abgebrochenes Umbenennen (ein Buch schon geändert, Liste noch nicht) lässt sich wiederholen', async () => {
    const { repo, einstellungen } = await oeffne();
    await repo.save({ ...B, genres: ['Frauenroman', 'Krimi'] });
    await tippe(q('[data-details-bearbeiten="genres"]')!);
    await tippe(knopf('[data-auswahl-fenster]', 'Bearbeiten'));
    await tippe(knopf('[data-bearbeiten-fenster]', 'Chick-Lit umbenennen'));
    const name = within(q('[data-eintrag-fenster]')!).getByLabelText('Name');
    // Ein Name der gespeicherten Liste bleibt ein Duplikat.
    fireEvent.change(name, { target: { value: 'krimi' } });
    await tippe(knopf('[data-eintrag-fenster]', 'Sichern'));
    expect(q('[data-eintrag-fenster]')).toHaveTextContent('Gibt es schon');
    fireEvent.change(name, { target: { value: 'Frauenroman' } });
    await tippe(knopf('[data-eintrag-fenster]', 'Sichern'));
    await warte(20);
    expect(q('[data-eintrag-fenster]')).toBeNull();
    expect((await repo.list()).map((b) => b.genres)).toEqual([['Drama', 'Frauenroman'], ['Frauenroman', 'Krimi']]);
    expect(await einstellungen.lesen('katalogGenres')).toContain('Frauenroman');
    expect(document.querySelectorAll('[data-bearbeiten-zeile="Frauenroman"]')).toHaveLength(1);
    expect(q('[data-bearbeiten-zeile="Chick-Lit"]')).toBeNull();
  });

  it('„A–Z“ schnell doppelt angetippt ist wieder aus, auch gespeichert', async () => {
    const { einstellungen } = await oeffne();
    await tippe(q('[data-details-bearbeiten="genres"]')!);
    fireEvent.click(q('[data-auswahl-az]')!);
    fireEvent.click(q('[data-auswahl-az]')!);
    await warte(20);
    expect(q('[data-auswahl-az]')).toHaveAttribute('aria-pressed', 'false');
    expect(JSON.parse((await einstellungen.lesen('katalogGenres'))!).az).toBe(false);
  });

  it('Android-Zurück schließt nur das oberste von drei Fenstern, die Auswahl bleibt', async () => {
    await oeffne();
    await tippe(q('[data-details-bearbeiten="genres"]')!);
    await tippe(q('[data-auswahl-bereich="alle"] [data-auswahl-pille="Fantasy"]')!);
    await tippe(knopf('[data-auswahl-fenster]', 'Bearbeiten'));
    await tippe(knopf('[data-bearbeiten-fenster]', 'Krimi umbenennen'));
    await warte(20);
    await zurueckTaste();
    expect(q('[data-eintrag-fenster]')).toBeNull();
    expect(q('[data-bearbeiten-fenster]')).not.toBeNull();
    await zurueckTaste();
    expect(q('[data-bearbeiten-fenster]')).toBeNull();
    expect(pillenGewaehlt()).toEqual(['Chick-Lit', 'Fantasy', 'Drama']);
    await zurueckTaste();
    expect(q('[data-auswahl-fenster]')).toBeNull();
  });
});
