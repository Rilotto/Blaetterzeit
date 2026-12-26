import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { figurenKoppeln } from '@/buecher/buchQuelle';
import { InMemoryFigurenRepository, InMemoryListenRepository, InMemoryZitatRepository, type ImageStore } from '@/storage';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import BuchDetails from '@/views/BuchDetails';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const bilder = { get: async () => undefined, put: async () => {}, remove: async () => {} } as unknown as ImageStore;
const q = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const warte = (ms = 30) => act(async () => void (await new Promise((r) => setTimeout(r, ms))));
async function tippe(s: string) {
  act(() => void fireEvent.click(q(s)));
  await warte();
}

async function neueFigur(name: string) {
  const [repo, listen, figuren] = [new InMemoryBookRepository(), new InMemoryListenRepository(), new InMemoryFigurenRepository()];
  figurenKoppeln(listen, figuren);
  const id = crypto.randomUUID();
  await repo.save({ id, titel: 'Rabenruf', status: 'am_lesen' });
  render(<BuchDetails buchId={id} repository={repo} bildspeicher={bilder} listenRepository={listen} zitatRepository={new InMemoryZitatRepository()} startReiter="figuren" onZurueck={() => {}} />);
  await vi.waitFor(() => expect(q('[data-karte-neu="figur"]')).toBeEnabled());
  await tippe('[data-karte-neu="figur"]');
  act(() => void fireEvent.change(q('[data-feld="name"]'), { target: { value: name } }));
  return figuren;
}

describe('Blatt „Neue Figur“ (REQ-191)', () => {
  it('Speicherfehler: Hinweis, Eingaben bleiben; danach lässt sich sichern', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const figuren = await neueFigur('Mira');
    vi.spyOn(figuren, 'speichernKarte').mockRejectedValueOnce(new Error('voll'));
    await tippe('[data-sichern]');
    expect(q('[data-figuren-fehler]')).toHaveTextContent('Deine Eingaben sind noch da');
    expect(q('[data-feld="name"]')).toHaveValue('Mira');
    await tippe('[data-sichern]');
    expect(q('[data-blatt-figur]')).toBeNull();
    expect(q('[data-karte]')).toHaveTextContent('Mira');
  });

  it('Doppeltippen auf „Sichern“ speichert einmal', async () => {
    const figuren = await neueFigur('Mira');
    const speichern = vi.spyOn(figuren, 'speichernKarte');
    act(() => {
      fireEvent.click(q('[data-sichern]'));
      fireEvent.click(q('[data-sichern]'));
    });
    await warte();
    expect(speichern).toHaveBeenCalledTimes(1);
    expect(await figuren.alleKarten()).toHaveLength(1);
  });

  it('leere eigene Rolle stellt die bisherige Wahl wieder her', async () => {
    await neueFigur('Mira');
    await tippe('[data-rolle="Hauptfigur"]');
    await tippe('[data-rolle="eigene"]');
    act(() => void fireEvent.blur(q('[data-feld="rolle"]')));
    expect(q('[data-rolle="Hauptfigur"]')).toHaveAttribute('aria-pressed', 'true');
  });
});
