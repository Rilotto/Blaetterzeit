/** Gemeinsamer Aufbau der Akzeptanztests REQ-198 bis REQ-202 (Stil „Fensterplatz“): ganze App mit fester Uhr. */
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { vi } from 'vitest';
import App from '@/App';
import type { Buch } from '@/domain/buch';
import { APP_VERSION } from '@/plattform/version';
import { InMemoryEinstellungRepository, type EinstellungSchluessel } from '@/storage';

export const W = { timeout: 4000 };
export const LESEND = '19800000-0000-4000-8000-000000000001';
const sitzung = (tag: number, seite: number) => ({ zeitpunkt: new Date(2026, 11, tag, 9, 0).toISOString(), seite });

/** Sonntag, 27.12.2026: gelesen am Mi 23., Do 24., Sa 26.; heute (So) noch nicht. */
export const buecher: Buch[] = [
  { id: LESEND, titel: 'Momo', vorname: 'Michael', nachname: 'Ende', status: 'am_lesen', seitenanzahl: 300, aktuelleSeite: 120, sitzungen: [sitzung(23, 40), sitzung(24, 80), sitzung(26, 120)] } as Buch,
  { id: '19800000-0000-4000-8000-000000000002', titel: 'Krabat', vorname: 'Otfried', nachname: 'Preußler', status: 'ungelesen' } as Buch,
];

export const um = (h: number, m = 0) => new Date(2026, 11, 27, h, m);
export const q = <E extends Element = HTMLElement>(s: string) => document.querySelector<E>(s);
export const qa = (s: string) => Array.from(document.querySelectorAll<HTMLElement>(s));
export const wurzel = () => q('[data-app-wurzel]')!;
export const variable = (name: string) => wurzel().style.getPropertyValue(name).trim().toUpperCase();

export async function tippe(el: Element | null) {
  if (!el) throw new Error('Element fehlt');
  await act(async () => {
    fireEvent.click(el);
    await new Promise((r) => setTimeout(r, 15));
  });
}

export async function starte(werte: Partial<Record<EinstellungSchluessel, string>> = {}, uhr: () => Date = () => um(18, 24), repo = new InMemoryEinstellungRepository()) {
  await repo.speichern('zuletztGeseheneVersion', APP_VERSION);
  for (const [k, v] of Object.entries(werte)) await repo.speichern(k as EinstellungSchluessel, v);
  const { unmount } = render(<App einstellungRepository={repo} jetzt={uhr} />);
  await screen.findByRole('navigation', { name: 'Hauptnavigation' }, W);
  if (werte.stil) await vi.waitFor(() => { if (wurzel().dataset.stil !== werte.stil) throw new Error('Stil fehlt'); }, W);
  return { repo, unmount };
}

export const zu = (name: string) => tippe(within(screen.getByRole('navigation', { name: 'Hauptnavigation' })).getByRole('button', { name }));

export async function oeffneDesign(reiter: 'farben' | 'schriftart' | 'stil') {
  await zu('Profil');
  await tippe(q('[data-profil-zeile="design"]'));
  await tippe(q(`[data-design-reiter="${reiter}"]`));
}
