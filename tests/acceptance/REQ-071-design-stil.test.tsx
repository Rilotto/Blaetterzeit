/**
 * Akzeptanztests REQ-071 – Fenster „Design“: dritte Pille „Stil“ mit „Klassisch“ und „Fensterplatz“.
 * Abgeleitet aus dem REQ-Text. Schnittstellen laut Entwickler (Sprint 07):
 *  - [data-design-reiter="stil"], [data-design-liste="stil"], button[data-stil-zeile=klassisch|fensterplatz][aria-checked][data-aktiv]
 *    mit [data-stil-name], [data-stil-satz], [data-haken]/[data-kreis]; Skizzen [data-stil-skizze] mit [data-skizze-*]
 *  - Profilzeile [data-design-anzeige]; Wurzel [data-app-wurzel] und <html> tragen data-stil
 *  - Fensterplatz-Regeln in <style data-stil-regeln>, greifen über data-stil-rolle; getComputedStyle wertet sie aus
 *  - Speicher: EinstellungRepository, Schlüssel „stil“
 * Konkrete Strichstärken sind kein AK; geprüft wird „dünn“ (≤ 3 px) bzw. das Vorhandensein von Linie/Unterstrich.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { InMemoryEinstellungRepository, type EinstellungRepository, type EinstellungSchluessel } from '@/storage';
import { APP_VERSION } from '@/plattform/version';

/** Laufende Version gilt als gesehen: sonst läge das Update-Fenster (REQ-165, dort geprüft) über der App. */
function gesehen<R extends { speichern(k: 'zuletztGeseheneVersion', w: string): Promise<void> }>(repo: R): R {
  void repo.speichern('zuletztGeseheneVersion', APP_VERSION);
  return repo;
}

const T = vi.hoisted(() => ({
  buecher: [
    { id: '71000000-0000-4000-8000-000000000001', titel: 'Momo', vorname: 'Michael', nachname: 'Ende', status: 'am_lesen' as const, seitenanzahl: 300, aktuelleSeite: 120 },
    { id: '71000000-0000-4000-8000-000000000002', titel: 'Krabat', vorname: 'Otfried', nachname: 'Preußler', status: 'ungelesen' as const },
  ],
}));
vi.mock('@/buecher/demodaten', () => ({ demoBuecher: T.buecher }));
beforeEach(() => localStorage.clear());
afterEach(async () => {
  cleanup();
  localStorage.clear();
  await new Promise((r) => setTimeout(r, 50));
});

const W = { timeout: 4000 };
const nav = () => screen.getByRole('navigation', { name: 'Hauptnavigation' });
const wurzel = () => document.querySelector<HTMLElement>('[data-app-wurzel]')!;
const fenster = () => screen.queryByRole('dialog', { name: 'Design' });
const stilZeile = (id: string) => fenster()!.querySelector<HTMLElement>(`button[data-stil-zeile="${id}"]`)!;
const hatHaken = (id: string) => stilZeile(id).querySelector('[data-haken]') !== null && stilZeile(id).querySelector('[data-kreis]') === null;
const hatKreis = (id: string) => stilZeile(id).querySelector('[data-kreis]') !== null && stilZeile(id).querySelector('[data-haken]') === null;
const norm = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim();
const cs = (e: Element) => getComputedStyle(e);
async function tippe(el: Element) {
  await act(async () => {
    fireEvent.click(el);
    await new Promise((r) => setTimeout(r, 15));
  });
}
async function starte(werte: Record<string, string> = {}, repo: EinstellungRepository = gesehen(new InMemoryEinstellungRepository())) {
  localStorage.clear();
  for (const [k, v] of Object.entries(werte)) await repo.speichern(k as EinstellungSchluessel, v);
  render(<App einstellungRepository={repo} />);
  await screen.findByRole('navigation', { name: 'Hauptnavigation' }, W);
  if (werte.stil) await vi.waitFor(() => expect(wurzel()).toHaveAttribute('data-stil', werte.stil), W);
  await zuBuecher();
  return repo;
}
async function profil() {
  await tippe(within(nav()).getByRole('button', { name: 'Profil' }));
  return vi.waitFor(() => {
    const z = document.querySelector<HTMLElement>('[data-profil-zeile="design"]');
    expect(z).not.toBeNull();
    return z!;
  }, W);
}
async function oeffneDesign() {
  await tippe(await profil());
  return screen.findByRole('dialog', { name: 'Design' }, W);
}
async function oeffneStil() {
  const f = await oeffneDesign();
  await tippe(f.querySelector('[data-design-reiter="stil"]')!);
  await vi.waitFor(() => expect(f.querySelector('[data-design-liste="stil"]')).not.toBeNull(), W);
  return f;
}
async function schliesseDesign() {
  await tippe(fenster()!.querySelector('[data-design-schliessen]')!);
  await vi.waitFor(() => expect(fenster()).toBeNull(), W);
}
async function zuBuecher() {
  await tippe(within(nav()).getByRole('button', { name: 'Bücher' }));
  await screen.findByRole('heading', { name: 'Deine Bücher' }, W);
}
async function zuBuchdetails(titel = 'Momo') {
  await vi.waitFor(() => expect(screen.getAllByText(titel).length).toBeGreaterThan(0), W);
  await tippe(screen.getAllByText(titel)[0]);
  const d = await screen.findByRole('region', { name: 'Buchdetails' }, W);
  await vi.waitFor(() => expect(d.querySelector('[data-reiter="details"]')).not.toBeNull(), W);
  return d;
}
/**
 * Dünne sichtbare Linie an einer Seite in der Farbe `f` – technikneutral (F8): entweder ein durchgezogener Rahmen
 * oder ein innenliegender Schatten ohne Unschärfe.
 */

describe('REQ-071 Stil', () => {
  it('[REQ-071/AK-1] Umschaltpille zeigt „Farben“, „Schriftart“, „Stil“; „Stil“ antippen zeigt die Stil-Liste', async () => {
    await starte();
    const f = await oeffneDesign();
    const reiter = Array.from(f.querySelectorAll('[data-design-reiter]'));
    expect(reiter.map((r) => r.getAttribute('data-design-reiter'))).toEqual(['farben', 'schriftart', 'stil']);
    expect(reiter.map((r) => norm(r.textContent))).toEqual(['Farben', 'Schriftart', 'Stil']);
    expect(f.querySelector('[data-design-liste="stil"]')).toBeNull();
    await tippe(f.querySelector('[data-design-reiter="stil"]')!);
    expect(f.querySelector('[data-design-liste="stil"]')).not.toBeNull();
    expect(f.querySelector('[data-design-liste="farben"]')).toBeNull();
    expect(f.querySelector('[data-design-reiter="stil"]')).toHaveAttribute('aria-selected', 'true');
  });

  it('[REQ-071/AK-2] Liste: „Klassisch“, „Fensterplatz“ und „Elixier“ mit kursivem Satz, Mini-Skizze links; Häkchen/Kreis', async () => {
    await starte();
    const f = await oeffneStil();
    const zeilen = Array.from(f.querySelectorAll<HTMLElement>('button[data-stil-zeile]'));
    expect(zeilen.map((z) => z.getAttribute('data-stil-zeile'))).toEqual(['klassisch', 'fensterplatz', 'elixier']);
    const soll = [
      ['Klassisch', 'Karten, Pillen, weiche Schatten'],
      // Seit 0.19.0; Aussehen prüft REQ-198.
      ['Fensterplatz', 'Fenster, Kerzen und ein Himmel, der mit dem Tag geht'],
      // Seit 0.19.1; Aussehen prüft REQ-204.
      ['Elixier', 'Alte Steine, Efeu und Elixiere im Kerzenlicht'],
    ];
    zeilen.forEach((z, i) => {
      expect(norm(z.querySelector('[data-stil-name]')?.textContent)).toBe(soll[i][0]);
      const satz = z.querySelector<HTMLElement>('[data-stil-satz]')!;
      expect(norm(satz.textContent)).toBe(soll[i][1]);
      expect(cs(satz).fontStyle).toBe('italic');
      const skizze = z.querySelector<HTMLElement>('[data-stil-skizze]')!;
      expect(skizze).not.toBeNull();
      expect(skizze.compareDocumentPosition(z.querySelector('[data-stil-name]')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      if (i < 1) for (const teil of ['filter', 'eintrag', 'cover', 'balken']) expect(skizze.querySelector(`[data-skizze-${teil}]`), teil).not.toBeNull();
    });
    expect(hatHaken('klassisch')).toBe(true);
    expect(hatKreis('fensterplatz')).toBe(true);
  });

  it('[REQ-071/AK-3] nie gewählt: „Klassisch“ aktiv (Wurzel und html), Häkchen bei „Klassisch“', async () => {
    const repo = await starte();
    expect(wurzel()).toHaveAttribute('data-stil', 'klassisch');
    expect(document.documentElement).toHaveAttribute('data-stil', 'klassisch');
    await oeffneStil();
    expect(stilZeile('klassisch')).toHaveAttribute('aria-checked', 'true');
    expect(stilZeile('fensterplatz')).toHaveAttribute('aria-checked', 'false');
    expect(await repo.lesen('stil')).toBeUndefined();
  });

  it('[REQ-071/AK-3] „Klassisch“ sieht aus wie bisher: die Stilregeln ändern keinen berechneten Wert', async () => {
    await starte();
    await zuBuchdetails();
    await tippe(document.querySelector('[data-reiter="details"]')!);
    const els = Array.from(document.querySelectorAll<HTMLElement>('[data-stil-rolle]'));
    expect(els.length).toBeGreaterThan(5);
    const props = ['backgroundColor', 'borderTopStyle', 'borderBottomStyle', 'borderBottomWidth', 'borderRadius', 'boxShadow', 'color', 'fontWeight', 'fontSize', 'height', 'display'] as const;
    const aufnahme = () => els.map((e) => props.map((p) => cs(e)[p]).join('|'));
    const mit = aufnahme();
    const regeln = document.querySelector('style[data-stil-regeln]')!;
    expect(regeln).not.toBeNull();
    const text = regeln.textContent;
    regeln.textContent = '';
    try {
      expect(aufnahme()).toEqual(mit);
    } finally {
      regeln.textContent = text;
    }
  });

  it('[REQ-071/AK-4] „Fensterplatz“ antippen: sofort aktiv (ohne Neustart), Häkchen wechselt, gespeichert', async () => {
    const repo = await starte();
    await oeffneStil();
    await tippe(stilZeile('fensterplatz'));
    expect(hatHaken('fensterplatz')).toBe(true);
    expect(hatKreis('klassisch')).toBe(true);
    expect(stilZeile('fensterplatz')).toHaveAttribute('aria-checked', 'true');
    expect(wurzel()).toHaveAttribute('data-stil', 'fensterplatz');
    expect(document.documentElement).toHaveAttribute('data-stil', 'fensterplatz');
    await vi.waitFor(async () => expect(await repo.lesen('stil')).toBe('fensterplatz'), W);
  });

  it('[REQ-071/AK-5] „Fensterplatz“ gewählt: nach Neustart (neue App-Instanz, selber Speicher) weiterhin aktiv', async () => {
    const repo = await starte();
    await oeffneStil();
    await tippe(stilZeile('fensterplatz'));
    cleanup();
    render(<App einstellungRepository={repo} />);
    await vi.waitFor(() => expect(wurzel()).toHaveAttribute('data-stil', 'fensterplatz'), W);
    await oeffneStil();
    expect(hatHaken('fensterplatz')).toBe(true);
  });

  it('[REQ-071/AK-5] dauerhaft im Standardspeicher: neu geladene App (Module neu) zeigt „Fensterplatz“', async () => {
    vi.resetModules();
    const A1 = (await import('@/App')).default as ComponentType;
    render(<A1 />);
    await screen.findByRole('navigation', { name: 'Hauptnavigation' }, W);
    await oeffneStil();
    await tippe(stilZeile('fensterplatz'));
    await schliesseDesign();
    cleanup();
    await new Promise((r) => setTimeout(r, 50));
    vi.resetModules();
    const A2 = (await import('@/App')).default as ComponentType;
    render(<A2 />);
    await vi.waitFor(() => expect(wurzel()).toHaveAttribute('data-stil', 'fensterplatz'), W);
  });

  it('[REQ-071/AK-13] der entfernte Stil „Feuilleton“ war gewählt: „Klassisch“ gilt, die Liste hat nur die übrigen Stile', async () => {
    const repo = gesehen(new InMemoryEinstellungRepository());
    await repo.speichern('stil', 'feuilleton');
    await repo.speichern('farbdesign', 'salbei');
    render(<App einstellungRepository={repo} />);
    await vi.waitFor(() => expect(wurzel()).toHaveAttribute('data-farbdesign', 'salbei'), W);
    expect(wurzel()).toHaveAttribute('data-stil', 'klassisch');
    const f = await oeffneStil();
    expect(f.querySelectorAll('button[data-stil-zeile]')).toHaveLength(3);
    expect(hatHaken('klassisch')).toBe(true);
  });

  it('[REQ-071/AK-5] ungültiger gespeicherter Wert gilt als „Klassisch“', async () => {
    const repo = gesehen(new InMemoryEinstellungRepository());
    await repo.speichern('stil', 'barock');
    render(<App einstellungRepository={repo} />);
    await screen.findByRole('navigation', { name: 'Hauptnavigation' }, W);
    await new Promise((r) => setTimeout(r, 50));
    expect(wurzel()).toHaveAttribute('data-stil', 'klassisch');
  });

  it('[REQ-071/AK-6] Fensterplatz + anderes Farbdesign/andere Schrift: Stil bleibt, Farben/Schrift wechseln; Skizzen in aktuellen Farben', async () => {
    const repo = await starte({ stil: 'fensterplatz', farbdesign: 'klassisch', schrift: 'fraunces' });
    const f = await oeffneDesign();
    await tippe(f.querySelector('button[data-farbdesign="salbei"]')!);
    expect(wurzel()).toHaveAttribute('data-farbdesign', 'salbei');
    expect(wurzel()).toHaveAttribute('data-stil', 'fensterplatz');
    await tippe(f.querySelector('[data-design-reiter="schriftart"]')!);
    // Sprint 17 (REQ-158): Text-Schrift im Bereich „Text“ wählen.
    await tippe(f.querySelector('[data-design-schriftbereich="text"]')!);
    await tippe(f.querySelector('button[data-schrift-zeile="system"]')!);
    expect(wurzel()).toHaveAttribute('data-schrift', 'system');
    expect(wurzel()).toHaveAttribute('data-stil', 'fensterplatz');
    expect(await repo.lesen('stil')).toBe('fensterplatz');
    await tippe(f.querySelector('[data-design-reiter="stil"]')!);
    // Skizzen-Farben folgen den App-Farben (Variablen), nicht festen Werten
    const aktivFilter = stilZeile('klassisch').querySelector('[data-skizze-filter="aktiv"]')!;
    expect(aktivFilter).not.toBeNull();
    // Die Skizze „Fensterplatz“ zeigt fest den Abend (REQ-198), „Elixier“ seine festen Farben (REQ-204).
    const htmlSkizzen = Array.from(f.querySelectorAll('[data-stil-skizze]:not([data-stil-skizze="fensterplatz"], [data-stil-skizze="elixier"])')).map((s) => s.outerHTML).join('');
    expect(htmlSkizzen).toContain('var(--bz-farbe-');
    expect(htmlSkizzen).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(/i);
  });




  // Sprint 17 (REQ-158, REQ-160): neue Namen und Standard „Pergament · Systemschrift“.
  it.each([
    [{}, 'Pergament · Systemschrift · Klassisch'],
    [{ farbdesign: 'salbei', schrift: 'fraunces', stil: 'fensterplatz', fensterplatzFarben: 'palette' }, 'Salbeigarten · Fraunces · Fensterplatz'],
    [{ farbdesign: 'nachtlektuere', schrift: 'system', stil: 'klassisch' }, 'Nachtwald · Systemschrift · Klassisch'],
  ])('[REQ-071/AK-10] Zeile „Design“ zeigt Farbdesign · Schrift · Stil (%j)', async (w, soll) => {
    await starte(w as Record<string, string>);
    await profil();
    await vi.waitFor(() => expect(norm(document.querySelector('[data-design-anzeige]')?.textContent).replace(/\s*›$/, '')).toBe(soll), W);
  });

  it('[REQ-071/AK-10] nach Stilwahl im Fenster zeigt die Zeile ohne Neustart den neuen Stil', async () => {
    await starte({ farbdesign: 'salbei', schrift: 'fraunces' });
    await oeffneStil();
    await tippe(stilZeile('fensterplatz'));
    await schliesseDesign();
    await vi.waitFor(() => expect(norm(document.querySelector('[data-design-anzeige]')?.textContent)).toBe('Fraunces · Fensterplatz ›'), W);
  });
});
