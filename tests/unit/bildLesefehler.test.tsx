/** Ein nicht lesbares Bild lässt nur sein eigenes Bild fehlen (Nachtrag 0.18.7). */
import { act, cleanup, render, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { neuesBuch } from '@/domain/buch';
import { neueListe } from '@/domain/listen';
import { useListenbilder } from '@/listen/listenbild';
import type { BookRepository, ImageStore } from '@/storage';
import { InMemoryImageStore } from '@/storage/InMemoryImageStore';
import BuchDetails, { ladeBilder } from '@/views/BuchDetails';
import BuecherAnsicht from '@/views/BuecherAnsicht';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const BILD = 'data:image/png;base64,QUJD';
/** Bildspeicher, in dem genau ein Bild nicht lesbar ist. */
async function speicher(ids: string[], defekt: (id: string, bereich: string) => boolean): Promise<ImageStore> {
  const s = new InMemoryImageStore();
  for (const id of ids) for (const b of ['cover', 'ruecken'] as const) await s.put(id, b, BILD);
  const get = s.get.bind(s);
  vi.spyOn(s, 'get').mockImplementation((id, b) => (defekt(id, b) ? Promise.reject(new Error('defekt')) : get(id, b)));
  return s;
}
const warte = () => act(() => new Promise<void>((r) => setTimeout(r, 20)));

describe('Bild-Lesefehler', () => {
  it('Seite „Bücher“: nur das betroffene Cover fehlt', async () => {
    const buecher = ['A', 'B', 'C'].map((titel) => neuesBuch({ titel, status: 'ungelesen' }));
    const s = await speicher(buecher.map((b) => b.id), (id) => id === buecher[1].id);
    render(<BuecherAnsicht buecher={buecher} bildspeicher={s} />);
    await warte();
    const region = document.querySelector('[aria-label="Noch zu lesen"]')!;
    expect(region.querySelectorAll(`img[src="${BILD}"]`)).toHaveLength(2);
    expect(region.querySelectorAll('[data-cover-platzhalter]')).toHaveLength(1);
  });

  it('Buchdetails: die übrigen Bereiche bleiben', async () => {
    const s = await speicher(['x'], (_, b) => b === 'ruecken');
    expect(await ladeBilder(s, 'x')).toEqual({ cover: BILD });
  });

  it('Listenbilder: nur das betroffene fehlt', async () => {
    const listen = ['A', 'B'].map((n) => neueListe('sammlung', n));
    const s = await speicher(listen.map((l) => l.id), (id) => id === listen[0].id);
    const { result } = renderHook(() => useListenbilder(s, listen));
    await warte();
    expect(result.current).toEqual({ [listen[1].id]: BILD });
  });

  it('Buchdetails: nicht lesbares Buch wird abgefangen', async () => {
    const warnung = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const repository = { get: () => Promise.reject(new Error('defekt')) } as unknown as BookRepository;
    render(<BuchDetails buchId="x" repository={repository} bildspeicher={new InMemoryImageStore()} onZurueck={() => undefined} />);
    await warte();
    expect(warnung).toHaveBeenCalledWith('Buch konnte nicht geladen werden:', expect.any(Error));
  });
});
