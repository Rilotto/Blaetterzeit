/**
 * Akzeptanztests REQ-129 – Buchdetails: Frontcover über das Auswahlmenü des Bereichs „Cover“ in die Galerie speichern.
 * Abgeleitet aus dem REQ-Text. Schnittstellen laut Entwickler (Sprint 15, Paket B):
 *  - Menüeintrag [data-menue-aktion="galerie-speichern"] „Cover in Galerie speichern“ direkt über „Foto entfernen“.
 *  - BuchDetails-Prop galerieSpeicher={{ speichern(bild, dateiname) }}; Fehler (verweigert) = Promise rejected.
 *  - Hinweis [data-hinweis-galerie]: „Cover in der Galerie gespeichert“ / „Cover konnte nicht gespeichert werden“.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import { InMemoryEinstellungRepository, type BookRepository, type ImageStore } from '@/storage';
import BuchDetails from '@/views/BuchDetails';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const W = { timeout: 4000 };
const b64 = (bytes: number[]) => btoa(String.fromCharCode(...bytes));
const u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const png = (w: number, h: number, kenn = 0) =>
  `data:image/png;base64,${b64([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, ...u32(w), ...u32(h), 8, 2, 0, 0, 0, kenn])}`;
/** Breite × Höhe aus dem PNG-Kopf einer Data-URL. */
function masse(dataUrl: string) {
  const bin = atob(dataUrl.split(',')[1]);
  const z = (i: number) => ((bin.charCodeAt(i) << 24) >>> 0) + (bin.charCodeAt(i + 1) << 16) + (bin.charCodeAt(i + 2) << 8) + bin.charCodeAt(i + 3);
  return [z(16), z(20)];
}

const COVER = png(600, 950, 1);
const RUECKEN = png(60, 950, 2);
const A: Buch = { id: '12900000-0000-4000-8000-00000000000a', titel: 'Fourth Wing', vorname: 'Rebecca', nachname: 'Yarros', status: 'ungelesen' };
const B: Buch = { id: '12900000-0000-4000-8000-00000000000b', titel: 'Ohne Cover', status: 'ungelesen' };

function repoFake(start: Buch[]) {
  const daten = new Map(start.map((b) => [b.id, structuredClone(b)]));
  const r = {
    daten,
    list: vi.fn(async () => [...daten.values()].map((b) => structuredClone(b))),
    get: vi.fn(async (id: string) => (daten.has(id) ? structuredClone(daten.get(id)!) : undefined)),
    save: vi.fn(async (b: Buch) => void daten.set(b.id, structuredClone(b))),
    remove: vi.fn(async (id: string) => void daten.delete(id)),
  };
  return r as typeof r & BookRepository;
}
function speicherFake(start: Record<string, string> = {}) {
  const daten = new Map<string, string>(Object.entries(start));
  const s = {
    daten,
    get: vi.fn(async (id: string, b: string) => daten.get(`${id}|${b}`)),
    put: vi.fn(async (id: string, b: string, d: string) => void daten.set(`${id}|${b}`, d)),
    remove: vi.fn(async (id: string, b: string) => void daten.delete(`${id}|${b}`)),
  };
  return s as typeof s & ImageStore;
}
function galerieFake(fehler?: Error) {
  const bilder: { bild: string; dateiname: string }[] = [];
  return {
    bilder,
    speichern: vi.fn(async (bild: string, dateiname: string) => {
      if (fehler) throw fehler;
      bilder.push({ bild, dateiname });
    }),
  };
}
async function warte(ms = 30) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}
async function tippe(el: Element) {
  await act(async () => {
    fireEvent.click(el);
    await new Promise((r) => setTimeout(r, 20));
  });
}
const menue = () => screen.queryByRole('menu', { name: 'Bild hinzufügen' });
const namen = () => within(menue()!).getAllByRole('menuitem').map((e) => e.textContent?.replace(/\s+/g, ' ').trim());
const hinweis = () => document.querySelector<HTMLElement>('[data-hinweis-galerie]');

async function zeige(buch: Buch, bilder: Record<string, string> = {}, galerie = galerieFake()) {
  const s = speicherFake(Object.fromEntries(Object.entries(bilder).map(([b, d]) => [`${buch.id}|${b}`, d])));
  const repo = repoFake([buch]);
  render(
    <BuchDetails
      buchId={buch.id}
      repository={repo}
      bildquelle={{ scannen: vi.fn(async () => null), galerie: vi.fn(async () => null) }}
      bildspeicher={s}
      galerieSpeicher={galerie}
      einstellungRepository={new InMemoryEinstellungRepository()}
      onZurueck={() => {}}
    />,
  );
  await screen.findByRole('region', { name: 'Buchdetails' }, W);
  await vi.waitFor(() => expect(document.querySelectorAll('[data-bereich]')).toHaveLength(3), W);
  await warte(40);
  return { s, repo, galerie };
}
async function oeffne(bereich: string) {
  fireEvent.click(document.querySelector<HTMLElement>(`[data-bereich="${bereich}"]`)!);
  return screen.findByRole('menu', { name: 'Bild hinzufügen' }, W);
}
async function schliesseMenue() {
  fireEvent.click(document.querySelector('[data-menue-hintergrund]')!);
  await vi.waitFor(() => expect(menue()).toBeNull(), W);
}
async function speichereCover() {
  const m = await oeffne('cover');
  await tippe(within(m).getByRole('menuitem', { name: 'Cover in Galerie speichern' }));
}

// ===========================================================================
describe('REQ-129 AK-1 Option nur mit Frontcover', () => {
  it('[REQ-129/AK-1] Buch A mit Frontcover: „Cover in Galerie speichern“ direkt über „Foto entfernen“', async () => {
    await zeige(A, { cover: COVER });
    const m = await oeffne('cover');
    const n = namen();
    const i = n.indexOf('Cover in Galerie speichern');
    expect(i).toBeGreaterThanOrEqual(0);
    expect(n[i + 1]).toBe('Foto entfernen');
    expect(n.filter((x) => x === 'Cover in Galerie speichern')).toHaveLength(1);
    expect(m.querySelector('[data-menue-aktion="galerie-speichern"]')).not.toBeNull();
    expect(within(m).getByRole('menuitem', { name: 'Cover in Galerie speichern' }).querySelector('[data-icon]')).not.toBeNull();
  });

  it('[REQ-129/AK-1] Buch B ohne Frontcover: Option fehlt', async () => {
    await zeige(B);
    await oeffne('cover');
    expect(namen()).not.toContain('Cover in Galerie speichern');
  });

  it('[REQ-129/AK-1] nur Buchrücken bzw. Schnitt mit Bild (kein Frontcover): Option fehlt auch im Cover-Menü', async () => {
    await zeige(B, { ruecken: RUECKEN, schnitt: RUECKEN });
    await oeffne('cover');
    expect(namen()).not.toContain('Cover in Galerie speichern');
  });

  it.each(['ruecken', 'schnitt'])('[REQ-129/AK-1] Bereich „%s“ (mit Bild, Buch mit Frontcover): Option nie', async (b) => {
    await zeige(A, { cover: COVER, ruecken: RUECKEN, schnitt: RUECKEN });
    await oeffne(b);
    expect(namen()).toContain('Foto entfernen');
    expect(namen()).not.toContain('Cover in Galerie speichern');
    await schliesseMenue();
  });

  it('[REQ-129/AK-1] nach „Foto entfernen“ verschwindet die Option', async () => {
    await zeige(A, { cover: COVER });
    let m = await oeffne('cover');
    await tippe(within(m).getByRole('menuitem', { name: 'Foto entfernen' }));
    await vi.waitFor(() => expect(menue()).toBeNull(), W);
    await warte(40);
    m = await oeffne('cover');
    expect(namen()).not.toContain('Cover in Galerie speichern');
  });
});

// ===========================================================================
describe('REQ-129 AK-2 Speichern', () => {
  it('[REQ-129/AK-2] neues Bild mit genau diesem Cover (600 × 950); Hinweis; Menü zu; Buch und Cover unverändert', async () => {
    const { s, repo, galerie } = await zeige(A, { cover: COVER });
    await speichereCover();
    expect(menue()).toBeNull();
    await vi.waitFor(() => expect(galerie.bilder).toHaveLength(1), W);
    expect(galerie.bilder[0].bild).toBe(COVER);
    expect(masse(galerie.bilder[0].bild)).toEqual([600, 950]);
    expect(galerie.bilder[0].dateiname).toMatch(/\.png$/i);
    await vi.waitFor(() => expect(hinweis()).toHaveTextContent('Cover in der Galerie gespeichert'), W);
    expect(s.daten.get(`${A.id}|cover`)).toBe(COVER);
    expect(s.put).not.toHaveBeenCalled();
    expect(s.remove).not.toHaveBeenCalled();
    expect(repo.save).not.toHaveBeenCalled();
    expect(document.querySelector('[data-bereich="cover"] img')?.getAttribute('src')).toBe(COVER);
  });

  it('[REQ-129/AK-2] zweimal speichern → zwei neue Bilder (jeweils neu, nicht überschrieben)', async () => {
    const { galerie } = await zeige(A, { cover: COVER });
    await speichereCover();
    await vi.waitFor(() => expect(galerie.bilder).toHaveLength(1), W);
    await warte(1100); // anderer Zeitstempel im Dateinamen
    await speichereCover();
    await vi.waitFor(() => expect(galerie.bilder).toHaveLength(2), W);
    expect(galerie.bilder[1].bild).toBe(COVER);
    expect(galerie.bilder[1].dateiname).not.toBe(galerie.bilder[0].dateiname);
  });

  it('[REQ-129/AK-2] Hinweis ist nur kurz sichtbar', async () => {
    await zeige(A, { cover: COVER });
    await speichereCover();
    await vi.waitFor(() => expect(hinweis()).not.toBeNull(), W);
    await vi.waitFor(() => expect(hinweis()).toBeNull(), { timeout: 8000 });
  }, 12000);
});

// ===========================================================================
describe('REQ-129 AK-3 Fehler', () => {
  it('[REQ-129/AK-3] Galeriezugriff verweigert: „Cover konnte nicht gespeichert werden“, Buch unverändert', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { s, repo, galerie } = await zeige(A, { cover: COVER }, galerieFake(new Error('Permission denied')));
    await speichereCover();
    await vi.waitFor(() => expect(hinweis()).toHaveTextContent('Cover konnte nicht gespeichert werden'), W);
    expect(hinweis()).not.toHaveTextContent('Cover in der Galerie gespeichert');
    expect(galerie.speichern).toHaveBeenCalledTimes(1);
    expect(s.daten.get(`${A.id}|cover`)).toBe(COVER);
    expect(s.put).not.toHaveBeenCalled();
    expect(s.remove).not.toHaveBeenCalled();
    expect(repo.save).not.toHaveBeenCalled();
    expect(menue()).toBeNull();
    // „nichts weiter tun“: kein Dialog, Buchdetails bleiben
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('region', { name: 'Buchdetails' })).toBeInTheDocument();
  });

  it('[REQ-129/AK-3] Speichern schlägt sonst fehl (z. B. Speicher voll): gleicher Fehlerhinweis', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await zeige(A, { cover: COVER }, galerieFake(new Error('ENOSPC')));
    await speichereCover();
    await vi.waitFor(() => expect(hinweis()).toHaveTextContent('Cover konnte nicht gespeichert werden'), W);
  });
});
