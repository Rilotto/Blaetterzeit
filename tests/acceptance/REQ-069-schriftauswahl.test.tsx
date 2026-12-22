/**
 * Akzeptanztests REQ-069 – Schrift auswählen (Systemschrift, Fraunces).
 * Abgeleitet aus dem REQ-Text. Schnittstellen laut Entwickler (Sprint 06 Teil C): `schriften` (src/theme/schrift.ts),
 * App-Prop `einstellungRepository`, button[data-schrift-zeile] mit [data-schrift-beispiel], [data-haken]/[data-kreis],
 * Wurzel und <html> mit data-schrift; App-Schrift als Variable --bz-schrift.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { InMemoryEinstellungRepository, type EinstellungRepository } from '@/storage';
import { schriften } from '@/theme';
import { APP_VERSION } from '@/plattform/version';

/** Laufende Version gilt als gesehen: sonst läge das Update-Fenster (REQ-165, dort geprüft) über der App. */
function gesehen<R extends { speichern(k: 'zuletztGeseheneVersion', w: string): Promise<void> }>(repo: R): R {
  void repo.speichern('zuletztGeseheneVersion', APP_VERSION);
  return repo;
}

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));
beforeEach(() => localStorage.clear());
afterEach(async () => {
  cleanup();
  localStorage.clear();
  await new Promise((r) => setTimeout(r, 50));
});

const W = { timeout: 3000 };
const BEISPIEL = 'Deine Bücher warten auf dich …';
const nav = () => screen.getByRole('navigation', { name: 'Hauptnavigation' });
async function tippe(el: Element) {
  await act(async () => {
    fireEvent.click(el);
    await new Promise((r) => setTimeout(r, 10));
  });
}
const ohneQuotes = (s: string) => s.replace(/["']/g, '').replace(/\s*,\s*/g, ',').trim();
const wurzel = () => document.querySelector<HTMLElement>('[data-app-wurzel]')!;
const fenster = () => screen.queryByRole('dialog', { name: 'Design' });
const zeile = (id: string) => fenster()!.querySelector<HTMLElement>(`button[data-schrift-zeile="${id}"]`)!;
const hatHaken = (id: string) => zeile(id).querySelector('[data-haken]') !== null && zeile(id).querySelector('[data-kreis]') === null;
const hatKreis = (id: string) => zeile(id).querySelector('[data-kreis]') !== null && zeile(id).querySelector('[data-haken]') === null;
/** Berechnete Schrift eines Navigationstexts (außerhalb der Schriftliste). */
const navSchrift = () => ohneQuotes(getComputedStyle(within(nav()).getByText('Bücher')).fontFamily);

async function starte(repo: EinstellungRepository = gesehen(new InMemoryEinstellungRepository()), A: ComponentType<{ einstellungRepository?: EinstellungRepository }> = App) {
  render(<A einstellungRepository={repo} />);
  return repo;
}
async function oeffneSchriftart() {
  await tippe(within(nav()).getByRole('button', { name: 'Profil' }));
  const z = await vi.waitFor(() => {
    const e = document.querySelector<HTMLElement>('[data-profil-zeile="design"]');
    expect(e).not.toBeNull();
    return e!;
  }, W);
  await tippe(z);
  const f = await screen.findByRole('dialog', { name: 'Design' }, W);
  await tippe(f.querySelector('[data-design-reiter="schriftart"]')!);
  return f;
}
/** Sprint 17 (REQ-158, REQ-159): Bereich „Text“ der Leiste „Überschriften | Text“ wählen. */
async function zuText() {
  await tippe(fenster()!.querySelector('[data-design-schriftbereich="text"]')!);
}

describe('REQ-069 Schriftauswahl', () => {
  // Sprint 17 (REQ-158): Liste unter „Überschriften“ mit fünf Schriften.
  it('[REQ-069/AK-1] Liste unter „Überschriften“: Systemschrift, Fraunces, Great Vibes, Work Sans, EB Garamond, je mit dem Beispielsatz', async () => {
    await starte();
    const f = await oeffneSchriftart();
    const ids = Array.from(f.querySelectorAll('button[data-schrift-zeile]')).map((z) => z.getAttribute('data-schrift-zeile'));
    expect(ids).toEqual(['system', 'fraunces', 'greatvibes', 'worksans', 'ebgaramond']);
    expect(zeile('system')).toHaveTextContent('Systemschrift');
    expect(zeile('fraunces')).toHaveTextContent('Fraunces');
    for (const id of ids) expect(zeile(id!).querySelector('[data-schrift-beispiel]')).toHaveTextContent(BEISPIEL);
  });

  it.each(['system', 'fraunces'] as const)('[REQ-069/AK-1] Zeile „%s“: Name und Beispielsatz in genau dieser Schrift', async (id) => {
    await starte();
    await oeffneSchriftart();
    const soll = ohneQuotes(schriften[id].folge);
    const beispiel = zeile(id).querySelector<HTMLElement>('[data-schrift-beispiel]')!;
    const name = within(zeile(id)).getByText(schriften[id].name);
    expect(ohneQuotes(getComputedStyle(beispiel).fontFamily)).toBe(soll);
    expect(ohneQuotes(getComputedStyle(name).fontFamily)).toBe(soll);
  });

  it('[REQ-069/AK-1] auch bei aktiver Systemschrift erscheint die Zeile „Fraunces“ in Fraunces (Ausnahme Schriftliste)', async () => {
    await starte();
    await oeffneSchriftart();
    await zuText();
    await tippe(zeile('system'));
    expect(ohneQuotes(getComputedStyle(zeile('fraunces').querySelector('[data-schrift-beispiel]')!).fontFamily)).toBe(ohneQuotes(schriften.fraunces.folge));
  });

  // Sprint 17 (REQ-158): Standard Systemschrift in beiden Bereichen.
  it('[REQ-069/AK-2] nie gewählt: Texte in der Systemschrift, in beiden Bereichen „Systemschrift“ mit Häkchen, alle anderen mit leerem Kreis', async () => {
    await starte();
    expect(wurzel()).toHaveAttribute('data-schrift', 'system');
    expect(ohneQuotes(wurzel().style.getPropertyValue('--bz-schrift'))).toBe(ohneQuotes(schriften.system.folge));
    expect(navSchrift()).toBe(ohneQuotes(schriften.system.folge));
    await oeffneSchriftart();
    for (const bereich of ['ueberschrift', 'text']) {
      if (bereich === 'text') await zuText();
      expect(hatHaken('system')).toBe(true);
      expect(hatKreis('fraunces')).toBe(true);
      expect(zeile('system')).toHaveAttribute('aria-checked', 'true');
    }
  });

  // Sprint 17 (REQ-158): Fraunces für beide Bereiche aktiv, unter „Text“ „Systemschrift“ antippen.
  it('[REQ-069/AK-3] unter „Text“ „Systemschrift“ antippen: Texte außerhalb der Liste sofort in Systemschrift, Häkchen wechselt', async () => {
    const repo = gesehen(new InMemoryEinstellungRepository());
    await repo.speichern('schriftUeberschrift', 'fraunces');
    await repo.speichern('schriftText', 'fraunces');
    await starte(repo);
    await vi.waitFor(() => expect(wurzel()).toHaveAttribute('data-schrift', 'fraunces'), W);
    await oeffneSchriftart();
    await zuText();
    await tippe(zeile('system'));
    expect(hatHaken('system')).toBe(true);
    expect(hatKreis('fraunces')).toBe(true);
    expect(wurzel()).toHaveAttribute('data-schrift', 'system');
    expect(document.documentElement).toHaveAttribute('data-schrift', 'system');
    expect(navSchrift()).toBe(ohneQuotes(schriften.system.folge));
    const titel = within(fenster()!).getByRole('heading', { name: 'Design' });
    expect(ohneQuotes(getComputedStyle(titel).fontFamily)).toBe(ohneQuotes(schriften.system.folge));
    expect(await repo.lesen('schriftText')).toBe('system');
    expect(wurzel()).toHaveAttribute('data-schrift-ueberschrift', 'fraunces');
  });

  // Sprint 17 (REQ-158): Standard ist Systemschrift; geprüft wird deshalb die Wahl „Fraunces“ unter „Text“.
  it('[REQ-069/AK-4] „Fraunces“ für Text gewählt: nach Neustart (neue App-Instanz, selber Speicher) weiterhin aktiv', async () => {
    const repo = await starte();
    await oeffneSchriftart();
    await zuText();
    await tippe(zeile('fraunces'));
    cleanup();
    await starte(repo);
    await vi.waitFor(() => expect(wurzel()).toHaveAttribute('data-schrift', 'fraunces'), W);
    expect(navSchrift()).toBe(ohneQuotes(schriften.fraunces.folge));
  });

  it('[REQ-069/AK-4] dauerhaft im Standardspeicher: neu geladene App (Module neu) zeigt „Fraunces“ für Text', async () => {
    vi.resetModules();
    const A1 = (await import('@/App')).default as ComponentType<{ einstellungRepository?: EinstellungRepository }>;
    render(<A1 />);
    await oeffneSchriftart();
    await zuText();
    await tippe(zeile('fraunces'));
    await tippe(fenster()!.querySelector('[data-design-schliessen]')!);
    cleanup();
    await new Promise((r) => setTimeout(r, 50));
    vi.resetModules();
    const A2 = (await import('@/App')).default as ComponentType<{ einstellungRepository?: EinstellungRepository }>;
    render(<A2 />);
    await vi.waitFor(() => expect(wurzel()).toHaveAttribute('data-schrift', 'fraunces'), W);
  });

  // Sprint 17 (REQ-158, REQ-160): Kennung "nachtlektuere" = „Nachtwald“, "salbei" = „Salbeigarten“; alte Wahl „fraunces“ migriert.
  it('[REQ-069/AK-5] Nachtwald + Fraunces → unter „Text“ Systemschrift wählen: Nachtwald bleibt; danach Salbeigarten wählen: Systemschrift bleibt', async () => {
    const repo = gesehen(new InMemoryEinstellungRepository());
    await repo.speichern('farbdesign', 'nachtlektuere');
    await repo.speichern('schrift', 'fraunces');
    await starte(repo);
    await vi.waitFor(() => expect(wurzel()).toHaveAttribute('data-farbdesign', 'nachtlektuere'), W);
    await vi.waitFor(() => expect(wurzel()).toHaveAttribute('data-schrift', 'fraunces'), W);
    const f = await oeffneSchriftart();
    await zuText();
    await tippe(zeile('system'));
    expect(wurzel()).toHaveAttribute('data-farbdesign', 'nachtlektuere');
    expect(wurzel()).toHaveAttribute('data-schrift', 'system');
    await tippe(f.querySelector('[data-design-reiter="farben"]')!);
    // Nachtlektüre aktiv → Pille „Dunkel“ (REQ-110); Salbei steht unter „Hell“
    await tippe(within(f).getByRole('tab', { name: 'Hell' }));
    await tippe(f.querySelector('button[data-farbdesign="salbei"]')!);
    expect(wurzel()).toHaveAttribute('data-farbdesign', 'salbei');
    expect(wurzel()).toHaveAttribute('data-schrift', 'system');
    expect(await repo.lesen('farbdesign')).toBe('salbei');
    expect(await repo.lesen('schriftText')).toBe('system');
  });
});
