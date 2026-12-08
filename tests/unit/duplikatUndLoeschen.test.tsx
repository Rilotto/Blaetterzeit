// Ablauf im UI: Rückfrage „Dieses Buch hast du schon“ (REQ-126) und „Buch löschen“ (REQ-127).
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import { InMemoryAnsichtRepository, InMemoryListenRepository, InMemoryZitatRepository } from '@/storage';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import { InMemoryImageStore } from '@/storage/InMemoryImageStore';
import BuchDetails from '@/views/BuchDetails';
import BuecherAnsicht from '@/views/BuecherAnsicht';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));
afterEach(cleanup);

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
const warte = (ms = 30) => act(async () => void (await new Promise((r) => setTimeout(r, ms))));
const q = (s: string) => document.querySelector<HTMLElement>(s);

async function eintragMitVorhandenem(vorhanden: Buch) {
  const repo = new InMemoryBookRepository();
  await repo.save(vorhanden);
  const bilder = new InMemoryImageStore();
  await bilder.put(vorhanden.id, 'cover', PNG);
  render(
    <BuecherAnsicht
      repository={repo}
      bildspeicher={bilder}
      listenRepository={new InMemoryListenRepository()}
      ansichtRepository={new InMemoryAnsichtRepository()}
      bildquelle={{ scannen: async () => PNG, galerie: async () => PNG }}
    />,
  );
  await screen.findByRole('heading', { name: 'Deine Bücher' });
  fireEvent.click(screen.getByRole('button', { name: 'Buch hinzufügen' }));
  const m = await screen.findByRole('menu', { name: 'Buch hinzufügen' });
  fireEvent.click(within(m).getByRole('menuitem', { name: /Von Hand eintragen/ }));
  const blatt = await screen.findByRole('dialog', { name: 'Manueller Eintrag' });
  fireEvent.change(within(blatt).getByLabelText('Titel'), { target: { value: 'fourth-wing' } });
  fireEvent.change(within(blatt).getByLabelText('Nachname'), { target: { value: 'REBECCA  YARROS.' } });
  fireEvent.change(within(blatt).getByLabelText('Seiten'), { target: { value: '500' } });
  await act(async () => {
    fireEvent.click(within(blatt).getByRole('button', { name: 'Hinzufügen' }));
  });
  await warte();
  return repo;
}

const FW: Buch = {
  id: crypto.randomUUID(),
  titel: 'Fourth Wing',
  vorname: 'Rebecca', nachname: 'Yarros',
  isbn: '9781649374042',
  status: 'gelesen',
  format: 'print',
  unterformat: 'hardcover',
  eingetragenAm: '2026-01-01T10:00:00.000Z',
};

describe('Rückfrage Duplikat (REQ-126)', () => {
  it('zeigt vorhandenes Buch mit Cover, Titel, Format und drei Knöpfen; nichts angelegt', async () => {
    const repo = await eintragMitVorhandenem(FW);
    const f = q('[data-rueckfrage-fenster="duplikat"]')!;
    expect(f).not.toBeNull();
    expect(q('[data-duplikat-text]')).toHaveTextContent('Dieses Buch hast du schon');
    expect(q('[data-duplikat-cover]')).toHaveAttribute('src', PNG);
    expect(q('[data-duplikat-titel]')).toHaveTextContent('Fourth Wing');
    expect(q('[data-duplikat-format]')).toHaveTextContent('Print · Hardcover');
    expect([...f.querySelectorAll('button')].map((b) => b.textContent)).toEqual(['Trotzdem anlegen', 'Vorhandenes öffnen', 'Abbrechen']);
    expect(await repo.list()).toHaveLength(1);
  });

  it('Abbrechen: Fenster zu, Eingaben bleiben, nichts angelegt', async () => {
    const repo = await eintragMitVorhandenem(FW);
    fireEvent.click(q('[data-duplikat-abbrechen]')!);
    await warte();
    expect(q('[data-rueckfrage-fenster]')).toBeNull();
    const blatt = screen.getByRole('dialog', { name: 'Manueller Eintrag' });
    expect(within(blatt).getByLabelText('Titel')).toHaveValue('fourth-wing');
    expect(await repo.list()).toHaveLength(1);
  });

  it('Android-Zurück schließt nur das Fenster', async () => {
    await eintragMitVorhandenem(FW);
    await act(async () => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await warte();
    expect(q('[data-rueckfrage-fenster]')).toBeNull();
    expect(screen.getByRole('dialog', { name: 'Manueller Eintrag' })).toBeInTheDocument();
  });

  it('Trotzdem anlegen: beide Bücher', async () => {
    const repo = await eintragMitVorhandenem(FW);
    await act(async () => {
      fireEvent.click(q('[data-duplikat-anlegen]')!);
    });
    await warte();
    expect((await repo.list()).map((b) => b.titel).sort()).toEqual(['Fourth Wing', 'fourth-wing']);
    expect(await screen.findByRole('region', { name: 'Buchdetails' })).toBeInTheDocument();
  });

  it('Vorhandenes öffnen: Buchdetails des vorhandenen Buches, nichts angelegt', async () => {
    const repo = await eintragMitVorhandenem(FW);
    await act(async () => {
      fireEvent.click(q('[data-duplikat-oeffnen]')!);
    });
    await warte();
    expect(q('[data-buchdetails-titel]')).toHaveTextContent('Fourth Wing');
    expect(await repo.list()).toHaveLength(1);
  });
});

describe('Buch löschen (REQ-127)', () => {
  async function details() {
    const repository = new InMemoryBookRepository();
    const b: Buch = { id: crypto.randomUUID(), titel: 'Iron Flame', status: 'gelesen' };
    await repository.save(b);
    const bildspeicher = new InMemoryImageStore();
    await bildspeicher.put(b.id, 'cover', PNG);
    const onZurueck = vi.fn();
    render(
      <BuchDetails
        buchId={b.id}
        buch={b}
        repository={repository}
        bildspeicher={bildspeicher}
        listenRepository={new InMemoryListenRepository()}
        zitatRepository={new InMemoryZitatRepository()}
        startReiter="details"
        onZurueck={onZurueck}
      />,
    );
    await warte();
    return { repository, bildspeicher, b, onZurueck };
  }

  it('„Buch löschen“ ist das letzte Element im Reiter „Details“; Rückfrage mit Titel', async () => {
    await details();
    const panel = q('[data-reiter-bereich="details"]')!;
    expect(panel.lastElementChild).toHaveAttribute('data-buch-loeschen');
    expect(panel.lastElementChild).toHaveTextContent('Buch löschen');
    fireEvent.click(panel.lastElementChild!);
    expect(q('[data-loeschen-text]')).toHaveTextContent('‚Iron Flame‘ wirklich löschen? Das lässt sich nicht rückgängig machen.');
  });

  it('Abbrechen lässt das Buch bestehen', async () => {
    const { repository, b, onZurueck } = await details();
    fireEvent.click(q('[data-buch-loeschen]')!);
    fireEvent.click(q('[data-buch-loeschen-abbrechen]')!);
    await warte();
    expect(q('[data-rueckfrage-fenster]')).toBeNull();
    expect(await repository.get(b.id)).toBeDefined();
    expect(onZurueck).not.toHaveBeenCalled();
  });

  it('Löschen entfernt Buch und Bilder und kehrt zurück', async () => {
    const { repository, bildspeicher, b, onZurueck } = await details();
    fireEvent.click(q('[data-buch-loeschen]')!);
    await act(async () => {
      fireEvent.click(q('[data-buch-loeschen-bestaetigen]')!);
    });
    await warte();
    expect(await repository.get(b.id)).toBeUndefined();
    expect(await bildspeicher.get(b.id, 'cover')).toBeUndefined();
    expect(onZurueck).toHaveBeenCalledTimes(1);
  });
});
