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

  it('„+ Beziehung“ an neuer Figur: während des Sicherns Getipptes bleibt', async () => {
    const figuren = await neueFigur('Mira');
    const speichern = figuren.speichernKarte.bind(figuren);
    let weiter = () => {};
    const sperre = new Promise<void>((r) => (weiter = r));
    vi.spyOn(figuren, 'speichernKarte').mockImplementationOnce(async (k) => {
      await sperre;
      await speichern(k);
    });
    await tippe('[data-aufklappen="beziehungen"]');
    await tippe('[data-beziehung-neu]');
    act(() => void fireEvent.change(q('[data-feld="beinamen"]'), { target: { value: 'Die Rabin' } }));
    weiter();
    await warte();
    expect(await figuren.alleKarten()).toHaveLength(1);
    expect(q('[data-feld="beinamen"]')).toHaveValue('Die Rabin');
    await tippe('[data-sichern]');
    expect(await figuren.alleKarten()).toMatchObject([{ name: 'Mira', beinamen: 'Die Rabin' }]);
  });

  it('nach einem Lesefehler wird das Bild beim nächsten Anzeigen erneut geladen; Schimmer ruht unter Karte und Blatt', async () => {
    const figuren = await neueFigur('Mira');
    await tippe('[data-sichern]');
    const [k] = await figuren.alleKarten();
    const bild = 'data:image/png;base64,AAAA';
    await figuren.speichernKarte({ ...k, liebling: true, bilder: [{ id: await figuren.bildSpeichern(bild), ausschnittId: await figuren.bildSpeichern(bild) }] } as typeof k);
    const laden = vi.spyOn(figuren, 'bildLaden').mockRejectedValueOnce(new Error('Lesefehler'));
    // Neu laden über eine Änderung: ein weiterer Ort.
    await tippe('[data-karte-neu="ort"]');
    act(() => void fireEvent.change(q('[data-feld="name"]'), { target: { value: 'Turm' } }));
    await tippe('[data-sichern]');
    const kachel = `[data-karte="${k.id}"]`;
    expect(laden).toHaveBeenCalledTimes(1);
    expect(q(`${kachel} img`)).toBeNull();
    expect(q(`${kachel} [data-schimmer]`)).toHaveAttribute('data-laeuft', 'true');
    await tippe(kachel);
    expect(q(`${kachel} [data-schimmer]`)).toHaveAttribute('data-laeuft', 'false');
    expect(laden.mock.calls.length).toBeGreaterThan(1);
    await tippe('[data-karte-schliessen]');
    await warte(400);
    expect(q(`${kachel} [data-schimmer]`)).toHaveAttribute('data-laeuft', 'true');
    await tippe('[data-karte-neu="ort"]');
    expect(q(`${kachel} [data-schimmer]`)).toHaveAttribute('data-laeuft', 'false');
  });

  it('leere eigene Rolle stellt die bisherige Wahl wieder her', async () => {
    await neueFigur('Mira');
    await tippe('[data-rolle="Hauptfigur"]');
    await tippe('[data-rolle="eigene"]');
    act(() => void fireEvent.blur(q('[data-feld="rolle"]')));
    expect(q('[data-rolle="Hauptfigur"]')).toHaveAttribute('aria-pressed', 'true');
  });
});
