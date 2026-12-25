import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { BuchfilterAnbieter } from '@/buecher/buchfilterStand';
import { neuesBuch, type Buch } from '@/domain/buch';
import { InMemoryAnsichtRepository } from '@/storage/InMemoryAnsichtRepository';
import { InMemoryImageStore } from '@/storage/InMemoryImageStore';
import BuecherAnsicht from '@/views/BuecherAnsicht';

afterEach(cleanup);
beforeEach(() => window.history.replaceState(null, ''));

const b = (titel: string, extra: Partial<Buch> = {}): Buch => ({ ...neuesBuch({ titel, status: 'ungelesen' }), ...extra });
const FANTASY = { genres: ['Fantasy'] };
const BUECHER = [
  b('Rabenherz', { ...FANTASY, seitenanzahl: 300 }),
  b('Glasherz', { ...FANTASY, inhaltswarnungen: ['War'] }),
  b('Rabenzeit', { status: 'gelesen', genres: ['Krimi'], verlag: 'dtv', tropes: ['Dragons'] }),
];
const q = (s: string) => document.querySelector<HTMLElement>(s);
const alle = (s: string) => [...document.querySelectorAll(s)].map((e) => e.textContent);
const trichter = () => q('[data-filter-trichter]')!;
const blatt = () => q('[data-blatt-filter]');
const wert = (w: string) => q(`[data-filter-wert="${w}"]`)!;
const titel = () => alle('[data-uebersicht] [data-buchtitel]');
const klapp = (id: string) => q(`[data-filter-abschnitt="${id}"] button`)!;
const tippe = (e: HTMLElement) => act(async () => void fireEvent.click(e));

const speicher = { bildspeicher: new InMemoryImageStore(), ansichtRepository: new InMemoryAnsichtRepository() };
function Seite({ buecher = BUECHER, reiter = 'buecher' }: { buecher?: Buch[]; reiter?: string }) {
  return <BuchfilterAnbieter>{reiter === 'buecher' ? <BuecherAnsicht buecher={buecher} {...speicher} /> : null}</BuchfilterAnbieter>;
}
const pille = (name: string) => within(screen.getByRole('group', { name: 'Filter' })).getByRole('button', { name });
const uebersicht = async (name = 'Alle') => {
  await tippe(pille(name));
  await waitFor(() => expect(q('[data-uebersicht]')?.getAttribute('data-ansicht')).toBe('raster'));
};

it('wählen, zählen, übernehmen; der Stand überlebt Pille und Reiter, nicht aber den Neustart', async () => {
  const { rerender } = render(<Seite />);
  await uebersicht();
  fireEvent.change(q('[data-suchfeld]')!, { target: { value: 'raben' } });
  expect(trichter().dataset.anzahl).toBe('0');
  await tippe(trichter());
  expect(q('[data-filter-anwenden]')!.textContent).toBe('2 Bücher anzeigen');
  await tippe(wert('Fantasy'));
  expect(q('[data-filter-anwenden]')!.textContent).toBe('1 Buch anzeigen');
  expect(q('[data-filter-aktiv]')!.textContent).toBe('1 Filter aktiv');
  expect(titel()).toHaveLength(2);
  await tippe(q('[data-filter-anwenden]')!);
  expect(blatt()).toBeNull();
  expect(titel()).toEqual(['Rabenherz']);
  expect(q('[data-filter-plakette]')!.textContent).toBe('1');
  await uebersicht('Noch zu lesen');
  expect(titel()).toEqual(['Glasherz', 'Rabenherz']);
  rerender(<Seite reiter="start" />);
  rerender(<Seite />);
  await uebersicht();
  expect(titel()).toEqual(['Glasherz', 'Rabenherz']);
  expect(alle('[data-filter-pille]')).toEqual(['Fantasy']);
  cleanup();
  render(<Seite />);
  await uebersicht();
  expect(titel()).toHaveLength(3);
});

it('Klappzustand; Schließen, Abdunklung und Zurück verwerfen; Zurücksetzen erst mit dem Knopf', async () => {
  render(<Seite />);
  await uebersicht();
  await tippe(trichter());
  const offen = () => [...document.querySelectorAll('[data-filter-abschnitt]')].filter((a) => a.querySelector('button')!.getAttribute('aria-expanded') === 'true').map((a) => a.getAttribute('data-filter-abschnitt'));
  // Kein Buch mit Format oder Sternen: Diese Abschnitte fehlen.
  expect(offen()).toEqual(['status', 'genres']);
  await tippe(klapp('weitere'));
  await tippe(klapp('verlag'));
  await tippe(wert('dtv'));
  await tippe(q('[data-filter-anwenden]')!);
  const schliesswege = [
    () => q('[data-blatt-filter] [aria-label="Schließen"]')!.click(),
    () => q('[data-blatt-hintergrund]')!.click(),
    () => window.dispatchEvent(new PopStateEvent('popstate')),
  ];
  for (const schliessen of schliesswege) {
    await tippe(trichter());
    expect(offen()).toEqual(['status', 'genres', 'weitere', 'verlag']);
    await tippe(q('[data-filter-zuruecksetzen]')!);
    expect(q('[data-filter-aktiv]')!.textContent).toBe('0 Filter aktiv');
    await act(async () => {
      schliessen();
      await new Promise((r) => setTimeout(r, 30));
    });
    expect(blatt()).toBeNull();
    expect(alle('[data-filter-pille]')).toEqual(['dtv']);
  }
  await tippe(trichter());
  await tippe(q('[data-filter-zuruecksetzen]')!);
  await tippe(q('[data-filter-anwenden]')!);
  expect(q('[data-aktive-filter]')).toBeNull();
});

it('kein Treffer, Hinweis zu Inhaltswarnungen, Seitenfelder', async () => {
  render(<Seite />);
  await uebersicht();
  await tippe(trichter());
  await tippe(klapp('weitere'));
  await tippe(klapp('warnungen'));
  await tippe(wert('War'));
  expect(wert('War').style.textDecoration).toBe('line-through');
  await tippe(q('[data-filter-anwenden]')!);
  expect(q('[data-filter-hinweis]')!.textContent).toBe('2 davon ohne Angabe zu Inhaltswarnungen');
  await tippe(trichter());
  await tippe(klapp('seiten'));
  fireEvent.change(q('[data-filter-seiten="von"]')!, { target: { value: '9a00' } });
  await tippe(q('[data-filter-anwenden]')!);
  expect(alle('[data-filter-pille]')).toEqual(['Ohne: War', 'ab 900 Seiten']);
  fireEvent.change(q('[data-suchfeld]')!, { target: { value: 'raben' } });
  expect(q('[data-filter-leer]')!.textContent).toContain('Kein Buch passt zu deinen Filtern');
  await tippe(q('[data-filter-leer-zuruecksetzen]')!);
  expect(titel()).toEqual(['Rabenherz', 'Rabenzeit']);
  // Der Filter allein findet etwas, nur der Suchtext nicht: wie bisher ohne Hinweis.
  await tippe(trichter());
  await tippe(wert('Fantasy'));
  await tippe(q('[data-filter-anwenden]')!);
  fireEvent.change(q('[data-suchfeld]')!, { target: { value: 'xyz' } });
  expect(q('[data-filter-leer]')).toBeNull();
  expect(q('[data-buecherzahl]')!.textContent).toBe('0 Bücher');
});

it('ohne Bücher kein Trichter; leere Wunschliste behält ihren Text', async () => {
  const { unmount } = render(<Seite buecher={[]} />);
  await uebersicht();
  expect(q('[data-filter-trichter]')).toBeNull();
  unmount();
  render(<Seite />);
  await uebersicht();
  await tippe(trichter());
  await tippe(wert('Fantasy'));
  await tippe(q('[data-filter-anwenden]')!);
  await tippe(pille('Wunschliste'));
  await waitFor(() => expect(q('[data-wunschliste-leer]')).not.toBeNull());
  expect(q('[data-filter-leer]')).toBeNull();
});
