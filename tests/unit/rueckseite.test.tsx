// Rückseite des Buches in den Buchdetails (REQ-168): Wischen, Seitenanzeige, Animation, 3D.
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flaechenInhalte } from '@/buchdetails/ansicht3d/modell';
import { seitenverhaeltnis } from '@/buchdetails/masse';
import { WENDEN_MS, wischrichtung } from '@/buchdetails/wenden';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import { InMemoryImageStore } from '@/storage/InMemoryImageStore';
import BuchDetails from '@/views/BuchDetails';

const PNG = 'data:image/png;base64,AA';
const q = (s: string) => document.querySelector<HTMLElement>(s);

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const warten = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

async function oeffnen(bilder = new InMemoryImageStore()) {
  const buch = { id: 'b', titel: 'Titel', status: 'ungelesen' as const };
  render(
    <BuchDetails buchId="b" buch={buch} repository={new InMemoryBookRepository()} bildspeicher={bilder} bildquelle={{ scannen: async () => PNG, galerie: async () => PNG }} onZurueck={() => {}} />,
  );
  await warten(1);
  return bilder;
}
function ziehen(dx: number, dy: number) {
  const el = q('[data-wendeflaeche] [data-bereich]')!;
  fireEvent.pointerDown(el, { pointerId: 1, clientX: 200, clientY: 200 });
  fireEvent.pointerMove(el, { pointerId: 1, clientX: 200 + dx / 2, clientY: 200 + dy / 2 });
  fireEvent.pointerMove(el, { pointerId: 1, clientX: 200 + dx, clientY: 200 + dy });
  fireEvent.pointerUp(el, { pointerId: 1, clientX: 200 + dx, clientY: 200 + dy });
  if (el.isConnected) fireEvent.click(el);
}

describe('Rückseite (REQ-168)', () => {
  it('Schwelle 40 px, waagerecht überwiegt', () => {
    expect([wischrichtung(-39, 0), wischrichtung(-40, 0), wischrichtung(60, 10), wischrichtung(-60, 60)]).toEqual([null, 'links', 'rechts', null]);
  });

  it('Wischen wendet hin und zurück, ohne Menü oder 3D-Ansicht; senkrecht passiert nichts', async () => {
    await oeffnen();
    ziehen(10, 90);
    ziehen(60, 0);
    await warten(1000);
    expect(q('[data-bereich="cover"]')).toBeTruthy();
    expect(screen.queryByRole('menu')).toBeNull();
    ziehen(-60, 5);
    expect(q('[data-bereich="rueckseite"]')).toBeTruthy();
    expect(q('[data-bereich="cover"]')).toBeNull();
    expect(q('[data-seite="rueckseite"]')).toHaveAttribute('aria-current', 'true');
    expect(q('[data-wendung]')!.querySelectorAll('[inert]')).toHaveLength(1);
    await warten(1000);
    expect(q('[inert]')).toBeNull();
    expect(screen.queryByRole('menu')).toBeNull();
    expect(q('[data-bereich="rueckseite"]')!.textContent).toBe('Rückseite +');
    ziehen(60, 0);
    expect(q('[data-bereich="cover"]')).toBeTruthy();
  });

  it('ein ausstehender Tipp aufs Cover öffnet nach dem Wechsel kein Menü', async () => {
    await oeffnen();
    fireEvent.click(q('[data-bereich="cover"]')!);
    fireEvent.click(q('[data-seite="rueckseite"]')!);
    await warten(1000);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('reduzierte Bewegung: Wechsel ohne Animation', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    await oeffnen();
    fireEvent.click(q('[data-seite="rueckseite"]')!);
    expect(q('[data-bereich="rueckseite"]')).toBeTruthy();
    expect(q('[data-wendung]')).toBeNull();
  });

  it('Foto hinterlegen speichert die Vorlage und bleibt auf der Rückseite; entfernen räumt beides weg', async () => {
    const bilder = await oeffnen();
    fireEvent.click(q('[data-seite="rueckseite"]')!);
    await warten(WENDEN_MS);
    fireEvent.click(q('[data-bereich="rueckseite"]')!);
    await warten(400);
    expect(screen.getAllByRole('menuitem').map((m) => m.textContent)).toEqual(['Scannen', 'Aus Galerie auswählen', 'Bei Thalia ansehen']);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Aus Galerie auswählen' }));
    await warten(1);
    expect(q('[data-startformat="cover"]')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Bestätigen' }));
    await warten(1);
    expect(q('[data-bereich="rueckseite"] img')).toHaveAttribute('src', PNG);
    expect((await bilder.getVorlage('b', 'rueckseite'))?.ecken).toHaveLength(4);
    fireEvent.click(q('[data-bereich="rueckseite"]')!);
    await warten(400);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Foto entfernen' }));
    await warten(1);
    expect(q('[data-bereich="rueckseite"]')!.textContent).toBe('Rückseite +');
    expect(await bilder.getVorlage('b', 'rueckseite')).toBeUndefined();
  });

  it('Format wie Cover, Foto auch auf der 3D-Rückseite', () => {
    const m = { breiteMm: 120, hoeheMm: 180, dickeMm: 20 };
    expect(seitenverhaeltnis('rueckseite', m)).toBe(seitenverhaeltnis('cover', m));
    expect(flaechenInhalte('T', { rueckseite: PNG }).hinten).toEqual({ art: 'bild', bild: PNG });
    expect(flaechenInhalte('T', {}).hinten).toEqual({ art: 'primaer' });
  });
});
