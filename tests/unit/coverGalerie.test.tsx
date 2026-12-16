/**
 * Unit-Tests Sprint 15, Paket B: „Cover in Galerie speichern“ (REQ-129, Hinweis REQ-015).
 */
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  coverDateiname,
  coverInGalerieSpeichern,
  dataUrlTeile,
  GALERIE_FEHLER,
  GALERIE_GESPEICHERT,
  webGalerieSpeicher,
  type GalerieSpeicher,
} from '@/bild/galerie';
import type { Bildquelle } from '@/bild/bildquelle';
import type { Buch } from '@/domain/buch';
import type { ImageStore } from '@/storage/ImageStore';
import BuchDetails from '@/views/BuchDetails';

afterEach(() => cleanup());

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC';
const JETZT = new Date(2026, 10, 30, 14, 25, 1);

describe('Hilfen', () => {
  it('Data-URL, Dateiname', () => {
    expect(dataUrlTeile(PNG)?.mime).toBe('image/png');
    expect(dataUrlTeile('blob:xyz')).toBeUndefined();
    expect(coverDateiname('Fourth Wing – Flammengeküsst', 'image/jpeg', JETZT)).toBe('blaetterzeit-cover-fourth-wing-flammengekusst-20261130-142501.jpg');
    expect(coverDateiname(undefined, 'image/png', JETZT)).toBe('blaetterzeit-cover-20261130-142501.png');
  });
  it('coverInGalerieSpeichern: Erfolg, Fehler, ohne Bild', async () => {
    const ok: GalerieSpeicher = { speichern: vi.fn(async () => {}) };
    expect(await coverInGalerieSpeichern(ok, PNG, 'Momo', JETZT)).toBe(GALERIE_GESPEICHERT);
    expect(ok.speichern).toHaveBeenCalledWith(PNG, 'blaetterzeit-cover-momo-20261130-142501.png');
    const nein: GalerieSpeicher = { speichern: vi.fn(async () => Promise.reject(new Error('verweigert'))) };
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await coverInGalerieSpeichern(nein, PNG, 'Momo')).toBe(GALERIE_FEHLER);
    expect(await coverInGalerieSpeichern(ok, undefined, 'Momo')).toBe(GALERIE_FEHLER);
  });
  it('Web: Download über einen Link mit download-Attribut', async () => {
    const klick = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toBe('x.png');
      expect(this.getAttribute('href')).toBe(PNG);
    });
    await webGalerieSpeicher.speichern(PNG, 'x.png');
    expect(klick).toHaveBeenCalledTimes(1);
    expect(document.querySelector('a[download]')).toBeNull();
    klick.mockRestore();
  });
});

// ------------------------------------------------------------------ Buchdetails
const MOMO: Buch = { id: '12900000-0000-4000-8000-000000000001', titel: 'Momo', status: 'ungelesen' };
function speicher(start: Record<string, string> = {}) {
  const daten = new Map(Object.entries(start));
  const s = {
    daten,
    get: async (buchId: string, bereich: string) => daten.get(`${buchId}|${bereich}`),
    put: vi.fn(async (buchId: string, bereich: string, dataUrl: string) => void daten.set(`${buchId}|${bereich}`, dataUrl)),
    remove: vi.fn(async (buchId: string, bereich: string) => void daten.delete(`${buchId}|${bereich}`)),
  };
  return s as typeof s & ImageStore;
}
const bereich = (b: string) => document.querySelector<HTMLElement>(`[data-bereich="${b}"]`)!;
async function zeige(s: ImageStore, galerie: GalerieSpeicher) {
  const q: Bildquelle = { scannen: vi.fn(async () => null), galerie: vi.fn(async () => null) };
  const coverSuche = { suchen: vi.fn(() => new Promise<never>(() => {})) };
  render(<BuchDetails buchId={MOMO.id} buch={MOMO} bildquelle={q} bildspeicher={s} coverSuche={coverSuche} galerieSpeicher={galerie} onZurueck={() => {}} />);
  await screen.findByRole('region', { name: 'Buchdetails' });
  await vi.waitFor(() => expect(document.querySelectorAll('[data-bereich]')).toHaveLength(3));
  await new Promise((r) => setTimeout(r, 10));
}
async function menue(b: string) {
  fireEvent.click(bereich(b));
  return screen.findByRole('menu', { name: 'Bild hinzufügen' });
}
const namen = (m: HTMLElement) => within(m).getAllByRole('menuitem').map((e) => e.textContent?.trim());

describe('Buchdetails: Option und Wirkung', () => {
  it('mit Frontcover direkt über „Foto entfernen“; Buchrücken nie; Speichern zeigt Hinweis, Cover unverändert', async () => {
    const s = speicher({ [`${MOMO.id}|cover`]: PNG, [`${MOMO.id}|ruecken`]: PNG });
    const galerie: GalerieSpeicher = { speichern: vi.fn(async () => {}) };
    await zeige(s, galerie);
    expect(namen(await menue('ruecken'))).not.toContain('Cover in Galerie speichern');
    fireEvent.click(document.querySelector<HTMLElement>('[data-menue-hintergrund]')!);
    await vi.waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
    const m = await menue('cover');
    expect(namen(m)).toEqual(['Scannen', 'Aus Galerie auswählen', 'Cover online suchen', 'Bei Thalia ansehen', 'Cover in Galerie speichern', 'Foto entfernen']);
    fireEvent.click(within(m).getByRole('menuitem', { name: 'Cover in Galerie speichern' }));
    await vi.waitFor(() => expect(document.querySelector('[data-hinweis-galerie]')).toHaveTextContent('Cover in der Galerie gespeichert'));
    expect(screen.queryByRole('menu')).toBeNull();
    expect(galerie.speichern).toHaveBeenCalledWith(PNG, expect.stringMatching(/^blaetterzeit-cover-momo-\d{8}-\d{6}\.png$/));
    expect(s.daten.get(`${MOMO.id}|cover`)).toBe(PNG);
    expect(s.put).not.toHaveBeenCalled();
    expect(s.remove).not.toHaveBeenCalled();
  });
  it('ohne Frontcover keine Option; Fehler → „Cover konnte nicht gespeichert werden“', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const leer = speicher();
    await zeige(leer, { speichern: vi.fn() });
    expect(namen(await menue('cover'))).not.toContain('Cover in Galerie speichern');
    cleanup();
    const s = speicher({ [`${MOMO.id}|cover`]: PNG });
    await zeige(s, { speichern: vi.fn(async () => Promise.reject(new Error('verweigert'))) });
    fireEvent.click(within(await menue('cover')).getByRole('menuitem', { name: 'Cover in Galerie speichern' }));
    await vi.waitFor(() => expect(document.querySelector('[data-hinweis-galerie]')).toHaveTextContent('Cover konnte nicht gespeichert werden'));
    expect(s.daten.get(`${MOMO.id}|cover`)).toBe(PNG);
  });
});
