// Gemeinsame Warteschlange für Bildänderungen je Speicher und Buch (REQ-169, AK-6).
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { bilderNeuZuschneiden } from '@/buchdetails/automatischerZuschnitt';
import { bildAenderungEinreihen, wartendeBuecher } from '@/buchdetails/bildWarteschlange';
import { buchLoeschen } from '@/buchdetails/buchLoeschen';
import type { Buch } from '@/domain/buch';
import { InMemoryListenRepository, InMemoryZitatRepository } from '@/storage';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import { InMemoryImageStore } from '@/storage/InMemoryImageStore';
import BuchDetails from '@/views/BuchDetails';

/** Dauer je Zuschnitt in Reihenfolge der Aufrufe (ms). */
const dauer = vi.hoisted(() => [] as number[]);
vi.mock('@/bild/bildverarbeitung', async (o) => {
  const fertig = async (bild: string, v: number) => {
    await new Promise((r) => setTimeout(r, dauer.shift() ?? 0));
    return `${bild}|${v.toFixed(4)}`;
  };
  return {
    ...(await o<typeof import('@/bild/bildverarbeitung')>()),
    mittigZuschneiden: fertig,
    zuschneiden: (bild: string, _e: unknown, v: number) => fertig(bild, v),
  };
});

afterEach(() => {
  cleanup();
  dauer.length = 0;
});

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
const maße = (breiteMm: number) => ({ breiteMm, hoeheMm: 200, dickeMm: 20 });

describe('bildAenderungEinreihen', () => {
  it('hält die Reihenfolge je Buch ein, andere Bücher und Speicher warten nicht, Einträge werden aufgeräumt', async () => {
    const [s, s2] = [new InMemoryImageStore(), new InMemoryImageStore()];
    const folge: string[] = [];
    const aufgabe = (name: string, ms: number) => async () => {
      folge.push(`${name}+`);
      await pause(ms);
      folge.push(`${name}-`);
      return name;
    };
    const laeufe = [
      bildAenderungEinreihen(s, 'a', aufgabe('1', 40)),
      bildAenderungEinreihen(s, 'a', aufgabe('2', 0)),
      bildAenderungEinreihen(s, 'b', aufgabe('b', 0)),
      bildAenderungEinreihen(s2, 'a', aufgabe('s2', 0)),
    ];
    expect(wartendeBuecher(s)).toBe(2);
    expect(await Promise.all(laeufe)).toEqual(['1', '2', 'b', 's2']);
    expect(folge.filter((f) => /^[12]/.test(f))).toEqual(['1+', '1-', '2+', '2-']);
    expect(folge.indexOf('b-')).toBeLessThan(folge.indexOf('1-'));
    expect(folge.indexOf('s2-')).toBeLessThan(folge.indexOf('1-'));
    await pause(0);
    expect(wartendeBuecher(s)).toBe(0);
  });

  it('ein Fehler geht an den Aufrufer und blockiert die Kette nicht', async () => {
    const s = new InMemoryImageStore();
    const kaputt = bildAenderungEinreihen(s, 'a', async () => {
      throw new Error('voll');
    });
    const danach = bildAenderungEinreihen(s, 'a', async () => 'ok');
    await expect(kaputt).rejects.toThrow('voll');
    expect(await danach).toBe('ok');
    await pause(0);
    expect(wartendeBuecher(s)).toBe(0);
  });
});

describe('Neuzuschnitt in der Warteschlange', () => {
  it('zwei schnelle Neuzuschnitte: das zuletzt gesicherte Seitenverhältnis gewinnt, auch wenn der erste länger dauert', async () => {
    const s = new InMemoryImageStore();
    await s.put('b', 'cover', 'alt', { bild: 'V' });
    dauer.push(40, 0);
    await Promise.all([bilderNeuZuschneiden(s, 'b', maße(120), maße(140)), bilderNeuZuschneiden(s, 'b', maße(140), maße(160))]);
    expect(await s.get('b', 'cover')).toBe('V|0.8000');
  });

  it('Buch während des Neuzuschnitts gelöscht: weder der laufende noch ein späterer legt das Bild wieder an', async () => {
    const s = new InMemoryImageStore();
    const repository = new InMemoryBookRepository();
    await repository.save({ id: 'b', titel: 'T', status: 'ungelesen' });
    await s.put('b', 'cover', 'alt', { bild: 'V' });
    dauer.push(40);
    const erster = bilderNeuZuschneiden(s, 'b', maße(120), maße(140));
    const loeschen = buchLoeschen('b', {
      repository,
      bildspeicher: s,
      listenRepository: new InMemoryListenRepository(),
      zitatRepository: new InMemoryZitatRepository(),
    });
    await loeschen;
    await Promise.all([erster, bilderNeuZuschneiden(s, 'b', maße(140), maße(160))]);
    expect(await s.get('b', 'cover')).toBeUndefined();
    expect(await s.getVorlage('b', 'cover')).toBeUndefined();
    expect(await repository.get('b')).toBeUndefined();
  });

  it('Maße in einer anderen Ansicht geändert: das neue Foto erhält das Seitenverhältnis des gespeicherten Buchs', async () => {
    const s = new InMemoryImageStore();
    const repository = new InMemoryBookRepository();
    const buch: Buch = { id: 'b', titel: 'T', status: 'ungelesen', ...maße(120) };
    await repository.save(buch);
    render(<BuchDetails buchId="b" repository={repository} bildspeicher={s} bildquelle={{ scannen: async () => 'F', galerie: async () => 'F' }} onZurueck={() => {}} />);
    const warte = (ms = 20) => act(async () => void (await pause(ms)));
    await warte();
    await repository.save({ ...buch, ...maße(160) });
    fireEvent.click(document.querySelector('[data-bereich="cover"]')!);
    await warte(350);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Aus Galerie auswählen' }));
    await warte();
    fireEvent.click(screen.getByRole('button', { name: 'Bestätigen' }));
    await warte(50);
    expect(await s.get('b', 'cover')).toBe('F|0.8000');
  });
});
