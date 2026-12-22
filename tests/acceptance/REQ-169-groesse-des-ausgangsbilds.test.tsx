/**
 * Akzeptanztests REQ-169 AK-9 – Größe des gespeicherten Ausgangsbilds.
 * Abgeleitet aus dem REQ-Text. Eigene Datei, weil hier Canvas und Bildladen nachgebildet werden (in jsdom gibt es beides
 * nicht): Die echte Begrenzung (src/bild/bildverarbeitung.ts) läuft, das Bild trägt nur seine Größe. Der Zuschnitt
 * selbst ist ersetzt (Pixel prüft REQ-169-bilder-aus-ausgangsbild-zuschneiden.test.tsx).
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Treffer } from '@/barcode/treffer';
import type { Buch } from '@/domain/buch';
import { InMemoryListenRepository, InMemoryZitatRepository, type Bildbereich } from '@/storage';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import { InMemoryImageStore } from '@/storage/InMemoryImageStore';
import BuchDetails from '@/views/BuchDetails';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));
vi.mock('@/bild/bildverarbeitung', async (o) => ({
  ...(await o<typeof import('@/bild/bildverarbeitung')>()),
  zuschneiden: async (bild: string) => bild,
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const W = { timeout: 4000 };
const q = (s: string, r: ParentNode = document) => r.querySelector<HTMLElement>(s);
async function tippe(el: Element | null | undefined) {
  expect(el).toBeTruthy();
  await act(async () => {
    fireEvent.click(el!);
    await new Promise((r) => setTimeout(r, 20));
  });
}
async function welt() {
  const buch: Buch = { id: crypto.randomUUID(), titel: 'Momo', status: 'ungelesen', format: 'print', unterformat: 'taschenbuch' };
  const w = { buch, repo: new InMemoryBookRepository(), bilder: new InMemoryImageStore(), listen: new InMemoryListenRepository(), zitate: new InMemoryZitatRepository(), online: '' };
  await w.repo.save(buch);
  return w;
}
const sucheVon = (w: { online: string }) => ({ suchen: async (): Promise<Treffer[]> => [{ quelle: 'dnb', angaben: { titel: 'Treffer', cover: w.online }, sprachen: ['ger'] }] });
async function menuePunkt(b: Bildbereich, punkt: string) {
  await tippe(q(`[data-bereich="${b}"]`));
  const m = await screen.findByRole('menu', { name: 'Bild hinzufügen' }, W);
  await tippe(within(m).getByRole('menuitem', { name: punkt }));
}
async function zuschneidenUndBestaetigen() {
  const z = await screen.findByRole('region', { name: 'Zuschnitt' }, W);
  await tippe(within(z).getByRole('button', { name: 'Bestätigen' }));
}

// ============================================================================= AK-9
describe('REQ-169 Größe des Ausgangsbilds', () => {
  /** Nachgebildetes Canvas: Bildgröße steht in der Data-URL („…,G<breite>x<hoehe>“), sonst 4000 × 3000 (das Foto). */
  const groesse = (src: string) => {
    const m = /,G(\d+)x(\d+)/.exec(src);
    return m ? [Number(m[1]), Number(m[2])] : [4000, 3000];
  };
  // Gilt ab dem ersten Test der Datei: canvasVerfuegbar() merkt sich sein Ergebnis.
  beforeEach(() => {
    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue('Testbrowser');
    vi.stubGlobal(
      'Image',
      class {
        onload: (() => void) | null = null;
        onerror: (() => void) | null = null;
        naturalWidth = 0;
        naturalHeight = 0;
        set src(wert: string) {
          [this.naturalWidth, this.naturalHeight] = groesse(wert);
          setTimeout(() => this.onload?.(), 0);
        }
      },
    );
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage() {} } as unknown as null);
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(function (this: HTMLCanvasElement) {
      return `data:image/jpeg;base64,G${this.width}x${this.height}`;
    });
  });

  it('[REQ-169/AK-9] Foto 4000 × 3000 aus der Galerie des Geräts: gespeichertes Ausgangsbild 2000 × 1500', async () => {
    vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(function (this: HTMLInputElement) {
      if (this.type !== 'file') return;
      Object.defineProperty(this, 'files', { value: [new File(['foto'], 'foto.png', { type: 'image/png' })] });
      this.dispatchEvent(new Event('change'));
    });
    const w = await welt();
    render(<BuchDetails buchId={w.buch.id} repository={w.repo} bildspeicher={w.bilder} listenRepository={w.listen} zitatRepository={w.zitate} onZurueck={() => {}} />);
    await screen.findByRole('region', { name: 'Buchdetails' }, W);
    await vi.waitFor(() => expect(q('[data-reiterleiste]')).not.toBeNull(), W);
    await menuePunkt('ruecken', 'Aus Galerie auswählen');
    await zuschneidenUndBestaetigen();
    await vi.waitFor(async () => expect(await w.bilder.getVorlage(w.buch.id, 'ruecken')).toBeDefined(), W);
    expect(groesse((await w.bilder.getVorlage(w.buch.id, 'ruecken'))!.bild)).toEqual([2000, 1500]);
  });

  it.each([
    [4000, 3000, 2000, 1500],
    [1500, 3000, 1000, 2000],
    [2000, 1500, 2000, 1500],
    [800, 600, 800, 600],
  ])('[REQ-169/AK-9] Online-Cover %i × %i: gespeichertes Ausgangsbild %i × %i', async (b, h, sollB, sollH) => {
    const w = await welt();
    w.online = `data:image/png;base64,G${b}x${h}`;
    render(
      <BuchDetails buchId={w.buch.id} repository={w.repo} bildspeicher={w.bilder} listenRepository={w.listen} zitatRepository={w.zitate} coverSuche={sucheVon(w)} onZurueck={() => {}} />,
    );
    await screen.findByRole('region', { name: 'Buchdetails' }, W);
    await vi.waitFor(() => expect(q('[data-reiterleiste]')).not.toBeNull(), W);
    await menuePunkt('cover', 'Cover online suchen');
    await vi.waitFor(() => expect(q('[data-cover-treffer]')).not.toBeNull(), W);
    await tippe(q('[data-cover-treffer]'));
    await vi.waitFor(async () => expect(await w.bilder.getVorlage(w.buch.id, 'cover')).toBeDefined(), W);
    expect(groesse((await w.bilder.getVorlage(w.buch.id, 'cover'))!.bild)).toEqual([sollB, sollH]);
  });
});
