/**
 * Akzeptanztests REQ-160 – Farbdesigns nach Sprint 17: „Pergament“, „Salbeigarten“, „Nachtwald“, neu „Teerose“,
 * „Elfenbein“, „Rauchquarz“, „Gothic Romance“; Migration der Auswahl. Abgeleitet aus dem REQ-Text (Sprint 17).
 * Konkrete Farbwerte sind nicht eingefroren: geprüft werden Namen, Gruppen, Reihenfolge, Vollständigkeit, Migration,
 * und dass die App die Werte des gewählten Designs aus der zentralen Definition anwendet.
 * Schnittstellen (bestehend, REQ-068/REQ-110/REQ-071): `farbdesigns` (Record mit name, dunkel, werte), `farbrubriken`,
 * `designVorschauRubriken` aus @/theme; button[data-farbdesign] mit [data-farbkreis][data-farbwert], [data-haken]/[data-kreis];
 * Pillen „Hell“/„Dunkel“ über Rolle + Name; Wurzel [data-app-wurzel] mit CSS-Variablen --bz-farbe-<rubrik>;
 * Profilzeile [data-profil-zeile="design"] mit [data-design-anzeige].
 * Migration (AK-4): Die alte Kennung wird im Schlüssel „farbdesign“ des EinstellungRepository vorbelegt
 * (Stand 0.16.1: klassisch, salbei, nachtlektuere). Ob die Kennung migriert wird, entscheidet der Entwickler –
 * die Tests prüfen deshalb nur über Namen und angewendete Werte.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { EinstellungSchluessel } from '@/storage';
import { designVorschauRubriken, farbdesigns, farbrubriken } from '@/theme';
import { APP_VERSION } from '@/plattform/version';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));
beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('IDBKeyRange', IDBKeyRange);
});
/** Laufende Version gilt als gesehen: sonst läge das Update-Fenster (REQ-165, dort geprüft) über der App. */
beforeEach(() => localStorage.setItem('blaetterzeit.einstellung.zuletztGeseheneVersion', APP_VERSION));
afterEach(async () => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
  await new Promise((r) => setTimeout(r, 50));
});

type Komp = ComponentType<Record<string, unknown>>;
const W = { timeout: 4000 };
const HELL = ['Pergament', 'Salbeigarten', 'Raureif', 'Minztraube', 'Teerose', 'Elfenbein'];
const DUNKEL = ['Nachtwald', 'Polarnacht', 'Traubennacht', 'Gothic Romance', 'Rauchquarz'];
const norm = (t: string | null | undefined) => (t ?? '').replace(/[\s  ]+/g, ' ').trim();
const nav = () => screen.getByRole('navigation', { name: 'Hauptnavigation' });
const wurzel = () => document.querySelector<HTMLElement>('[data-app-wurzel]')!;
const fenster = () => screen.queryByRole('dialog', { name: 'Design' });
async function warte(ms = 30) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}
async function tippe(el: Element | null | undefined) {
  expect(el).toBeTruthy();
  await act(async () => {
    fireEvent.click(el!);
    await new Promise((r) => setTimeout(r, 20));
  });
}
function sichtbar(e: Element | null): boolean {
  for (let n: Element | null = e; n; n = n.parentElement) {
    if (n.hasAttribute('hidden') || n.getAttribute('aria-hidden') === 'true') return false;
    const st = getComputedStyle(n);
    if (st.display === 'none' || st.visibility === 'hidden') return false;
  }
  return true;
}
/** Design aus der zentralen Definition über seinen Namen (Kennung frei wählbar). */
function designNamens(name: string) {
  const e = Object.entries(farbdesigns).find(([, d]) => d.name === name);
  expect(e, `Farbdesign „${name}“ in der zentralen Definition`).toBeDefined();
  return { id: e![0], ...e![1] };
}
const pillen = (name: string) => (['tab', 'radio', 'button'] as const).flatMap((r) => within(fenster()!).queryAllByRole(r, { name }).filter(sichtbar));
function pille(name: 'Hell' | 'Dunkel') {
  const p = pillen(name);
  expect(p, `Pille „${name}“`).toHaveLength(1);
  return p[0];
}
const istAktiv = (e: Element) => ['aria-selected', 'aria-pressed', 'aria-checked'].some((a) => e.getAttribute(a) === 'true');
const aktivePille = () => (['Hell', 'Dunkel'] as const).filter((n) => istAktiv(pille(n)));
const zeilen = () => Array.from(fenster()!.querySelectorAll<HTMLElement>('button[data-farbdesign]')).filter(sichtbar);
const zeilenText = () => zeilen().map((z) => norm(z.textContent));
function zeile(name: string) {
  const z = zeilen().filter((e) => norm(e.textContent) === name);
  expect(z, `Zeile „${name}“`).toHaveLength(1);
  return z[0];
}
const hatHaken = (z: Element) => z.querySelector('[data-haken]') !== null && z.querySelector('[data-kreis]') === null;
const hatKreis = (z: Element) => z.querySelector('[data-kreis]') !== null && z.querySelector('[data-haken]') === null;
const gehakt = () => zeilen().filter(hatHaken).map((z) => norm(z.textContent));

/** App wie nach einem Update starten: Einstellungen aus 0.16.1 im Standardspeicher vorbelegen. */
async function starte(alt: Partial<Record<EinstellungSchluessel, string>> = {}) {
  vi.resetModules();
  const st = (await import('@/storage')) as typeof import('@/storage');
  const einst = st.createEinstellungRepository();
  for (const [k, v] of Object.entries(alt)) await einst.speichern(k as EinstellungSchluessel, v!);
  const App = (await import('@/App')).default as unknown as Komp;
  render(<App />);
  await screen.findByRole('navigation', { name: 'Hauptnavigation' }, W);
  await warte(60);
  return einst;
}
async function neustart() {
  cleanup();
  await warte(50);
  vi.resetModules();
  const App = (await import('@/App')).default as unknown as Komp;
  render(<App />);
  await screen.findByRole('navigation', { name: 'Hauptnavigation' }, W);
  await warte(60);
}
async function profil() {
  await tippe(within(nav()).getByRole('button', { name: 'Profil' }));
  return vi.waitFor(() => {
    const e = document.querySelector<HTMLElement>('[data-profil-zeile="design"]');
    expect(e).not.toBeNull();
    return e!;
  }, W);
}
async function oeffne() {
  await tippe(await profil());
  await screen.findByRole('dialog', { name: 'Design' }, W);
  await vi.waitFor(() => expect(zeilen().length).toBeGreaterThan(0), W);
}
async function schliesse() {
  await tippe(fenster()!.querySelector('[data-design-schliessen]'));
  await vi.waitFor(() => expect(fenster()).toBeNull(), W);
}
/** App-Wurzel trägt die Werte des Designs mit diesem Namen. */
async function appIn(name: string) {
  const d = designNamens(name);
  await vi.waitFor(() => {
    for (const r of designVorschauRubriken) expect(wurzel().style.getPropertyValue(`--bz-farbe-${r}`).toLowerCase(), `${name}/${r}`).toBe(d.werte[r].toLowerCase());
  }, W);
}

describe('REQ-160 Farbdesigns nach Sprint 17', () => {
  it('[REQ-160/AK-1] „Hell“: genau Pergament, Salbeigarten, Raureif, Minztraube, Teerose, Elfenbein in dieser Reihenfolge', async () => {
    await starte();
    await oeffne();
    await tippe(pille('Hell'));
    expect(zeilenText()).toEqual(HELL);
  });

  it.each(HELL)('[REQ-160/AK-1] „Hell“ › „%s“: fünf Farbkreise Hintergrund, Primär, Sekundär, Tertiär, Dunkelbraun mit den Werten des Designs', async (name) => {
    await starte();
    await oeffne();
    await tippe(pille('Hell'));
    const d = designNamens(name);
    const kreise = Array.from(zeile(name).querySelectorAll<HTMLElement>('[data-farbkreis]'));
    expect(kreise.map((k) => k.getAttribute('data-farbkreis'))).toEqual(['hintergrund', 'primaer', 'sekundaer', 'tertiaer', 'dunkelbraun']);
    expect(kreise.map((k) => k.getAttribute('data-farbwert')?.toLowerCase())).toEqual(['hintergrund', 'primaer', 'sekundaer', 'tertiaer', 'dunkelbraun'].map((r) => d.werte[r as keyof typeof d.werte].toLowerCase()));
  });

  it('[REQ-160/AK-2] „Dunkel“: genau Nachtwald, Polarnacht, Traubennacht, Gothic Romance, Rauchquarz; je fünf Farbkreise; „Nachtlektüre“ gibt es nicht mehr', async () => {
    await starte();
    await oeffne();
    await tippe(pille('Dunkel'));
    expect(zeilenText()).toEqual(DUNKEL);
    for (const n of DUNKEL) {
      const d = designNamens(n);
      const kreise = Array.from(zeile(n).querySelectorAll<HTMLElement>('[data-farbkreis]'));
      expect(kreise.map((k) => k.getAttribute('data-farbwert')?.toLowerCase()), n).toEqual(['hintergrund', 'primaer', 'sekundaer', 'tertiaer', 'dunkelbraun'].map((r) => d.werte[r as keyof typeof d.werte].toLowerCase()));
    }
    await tippe(pille('Hell'));
    expect(zeilenText()).not.toContain('Nachtlektüre');
    expect(Object.values(farbdesigns).map((d) => d.name)).not.toContain('Nachtlektüre');
    expect(Object.values(farbdesigns).map((d) => d.name)).not.toContain('Salbei');
    expect(Object.values(farbdesigns).map((d) => d.name)).not.toContain('Klassisch');
  });

  it('[REQ-160/AK-3] nie gewählt: App in den Farben von „Pergament“, „Pergament“ trägt den Haken, Pille „Hell“ aktiv, Stil heißt weiterhin „Klassisch“', async () => {
    await starte();
    await appIn('Pergament');
    await oeffne();
    expect(aktivePille()).toEqual(['Hell']);
    expect(gehakt()).toEqual(['Pergament']);
    for (const n of HELL.filter((x) => x !== 'Pergament')) expect(hatKreis(zeile(n)), n).toBe(true);
    await tippe(fenster()!.querySelector('[data-design-reiter="stil"]'));
    const stilNamen = Array.from(fenster()!.querySelectorAll<HTMLElement>('button[data-stil-zeile]')).map((z) => norm(z.textContent));
    expect(stilNamen.some((t) => t.startsWith('Klassisch'))).toBe(true);
    expect(stilNamen.some((t) => t.includes('Pergament'))).toBe(false);
  });

  it.each([
    ['klassisch', 'Pergament', 'Hell'],
    ['salbei', 'Salbeigarten', 'Hell'],
    ['nachtlektuere', 'Nachtwald', 'Dunkel'],
  ] as const)('[REQ-160/AK-4] Update mit gespeichertem „%s“: „%s“ ist aktiv, trägt den Haken, Gruppe „%s“ beim Öffnen', async (alt, neu, gruppe) => {
    await starte({ farbdesign: alt });
    await appIn(neu);
    await oeffne();
    expect(aktivePille()).toEqual([gruppe]);
    expect(gehakt()).toEqual([neu]);
    // auch nach einem weiteren Neustart bleibt die migrierte Wahl erhalten
    await schliesse();
    await neustart();
    await appIn(neu);
  });

  it.each([
    ['raureif', 'Raureif', 'Hell'],
    ['minztraube', 'Minztraube', 'Hell'],
    ['polarnacht', 'Polarnacht', 'Dunkel'],
    ['traubennacht', 'Traubennacht', 'Dunkel'],
  ] as const)('[REQ-160/AK-4] Update mit gespeichertem „%s“: bleibt unverändert „%s“ (Gruppe „%s“)', async (alt, name, gruppe) => {
    await starte({ farbdesign: alt });
    await appIn(name);
    await oeffne();
    expect(aktivePille()).toEqual([gruppe]);
    expect(gehakt()).toEqual([name]);
  });

  it('[REQ-160/AK-4] Negativfall: unbekannte gespeicherte Kennung führt auf „Pergament“', async () => {
    await starte({ farbdesign: 'gibtsnicht' });
    await appIn('Pergament');
    await oeffne();
    expect(gehakt()).toEqual(['Pergament']);
  });

  it('[REQ-160/AK-5] „Teerose“, „Elfenbein“, „Rauchquarz“, „Gothic Romance“ nacheinander: sofort angewendet, Haken wechselt, nach Neustart bleibt das letzte', async () => {
    await starte();
    await oeffne();
    for (const [name, gruppe] of [['Teerose', 'Hell'], ['Elfenbein', 'Hell'], ['Rauchquarz', 'Dunkel'], ['Gothic Romance', 'Dunkel']] as const) {
      await tippe(pille(gruppe));
      await tippe(zeile(name));
      await appIn(name);
      expect(gehakt(), name).toEqual([name]);
    }
    await tippe(pille('Hell'));
    expect(gehakt()).toEqual([]);
    await schliesse();
    await neustart();
    await appIn('Gothic Romance');
    await oeffne();
    expect(aktivePille()).toEqual(['Dunkel']);
    expect(gehakt()).toEqual(['Gothic Romance']);
  });

  it('[REQ-160/AK-6] zentrale Definition: genau elf Designs, jedes mit Wert für jede Farbrubrik und genau einer Gruppe', () => {
    const namen = Object.values(farbdesigns).map((d) => d.name);
    expect([...namen].sort()).toEqual([...HELL, ...DUNKEL].sort());
    for (const [id, d] of Object.entries(farbdesigns)) {
      expect(typeof d.dunkel, id).toBe('boolean');
      expect(d.dunkel, d.name).toBe(DUNKEL.includes(d.name));
      for (const r of Object.keys(farbrubriken)) {
        const w = (d.werte as Record<string, string>)[r];
        expect(typeof w === 'string' && w.trim().length > 0, `${d.name}/${r}`).toBe(true);
      }
    }
  });

  it('[REQ-160/AK-7] Pergament, Fraunces (Überschriften und Text), Stil Klassisch: Zeile „Design“ zeigt „Pergament · Fraunces · Klassisch ›“', async () => {
    // Fraunces ausdrücklich gewählt (Stand 0.16.1) wird für beide Bereiche übernommen (REQ-158 AK-3)
    await starte({ schrift: 'fraunces', stil: 'klassisch' });
    await profil();
    await vi.waitFor(() => expect(norm(document.querySelector('[data-design-anzeige]')?.textContent)).toBe('Pergament · Fraunces · Klassisch ›'), W);
  });

  it('[REQ-160/AK-7] Variante: nach Wahl von „Teerose“ zeigt die Zeile ohne Neustart den neuen Namen', async () => {
    await starte({ schrift: 'fraunces' });
    await oeffne();
    await tippe(pille('Hell'));
    await tippe(zeile('Teerose'));
    await schliesse();
    await vi.waitFor(() => expect(norm(document.querySelector('[data-design-anzeige]')?.textContent)).toBe('Teerose · Fraunces · Klassisch ›'), W);
  });
});
