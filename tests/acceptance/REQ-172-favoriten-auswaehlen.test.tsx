/**
 * Akzeptanztests REQ-172 – Fenster „Favoriten auswählen“.
 * Abgeleitet aus dem REQ-Text; Kennungen laut sprints/sprint-18/plan-0.18.3.md (Schnittstellen-Absprache).
 * Der Stern hat keine Kennung: geprüft wird „★“ oder ein zusätzliches Element in der Pille.
 * „Neustart“ = neue Ansicht auf denselben Speichern.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import { katalogAlsText, katalogAusText, standardKatalog, type Katalog } from '@/domain/katalog';
import { InMemoryEinstellungRepository, InMemoryListenRepository, InMemoryZitatRepository } from '@/storage';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import { InMemoryImageStore } from '@/storage/InMemoryImageStore';
import { rubrikFarbe } from '@/theme';
import BuchDetails from '@/views/BuchDetails';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));
afterEach(async () => {
  cleanup();
  // verspätetes popstate eines geschlossenen Fensters abwarten
  await new Promise((r) => setTimeout(r, 50));
  vi.unstubAllGlobals();
});

const W = { timeout: 4000 };
const norm = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim();
type Art = 'genres' | 'tropes' | 'inhaltswarnungen';
const SCHLUESSEL = { genres: 'katalogGenres', tropes: 'katalogTropes', inhaltswarnungen: 'katalogInhaltswarnungen' } as const;
async function warte(ms = 30) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}
async function tippe(el: Element | null | undefined) {
  expect(el, 'Element zum Antippen').toBeTruthy();
  await act(async () => {
    fireEvent.click(el!);
    await new Promise((r) => setTimeout(r, 25));
  });
}
async function tippeText(eingabe: Element | null, text: string) {
  expect(eingabe, 'Eingabefeld').not.toBeNull();
  await act(async () => {
    fireEvent.change(eingabe!, { target: { value: text } });
    await new Promise((r) => setTimeout(r, 25));
  });
}
/** Im DOM und nicht über hidden, aria-hidden oder display:none ausgeblendet. */
const sichtbar = (e: Element | null | undefined): e is HTMLElement => {
  if (!e?.isConnected) return false;
  for (let x: Element | null = e; x; x = x.parentElement)
    if (x.hasAttribute('hidden') || x.getAttribute('aria-hidden') === 'true' || (x as HTMLElement).style.display === 'none') return false;
  return true;
};
interface Welt {
  repo: InMemoryBookRepository;
  einst: InMemoryEinstellungRepository;
}
const buch = (f: Partial<Buch> = {}): Buch => ({ id: crypto.randomUUID(), titel: 'Momo', status: 'ungelesen', ...f });
async function welt(...buecher: Buch[]): Promise<Welt> {
  const w = { repo: new InMemoryBookRepository(), einst: new InMemoryEinstellungRepository() };
  for (const b of buecher) await w.repo.save(b);
  return w;
}
/** Legt eine Liste vor dem Öffnen an: mitgelieferte Begriffe, geändert durch `f`. */
const katalogSetzen = (w: Welt, art: Art, f: (k: Katalog) => Katalog) => w.einst.speichern(SCHLUESSEL[art], katalogAlsText(f(standardKatalog(art))));
const katalog = async (w: Welt, art: Art): Promise<Katalog> => katalogAusText(art, await w.einst.lesen(SCHLUESSEL[art]));
const alleNamen = async (w: Welt, art: Art) => (await katalog(w, art)).abschnitte.flatMap((a) => a.eintraege);
/** Öffnet die Buchdetails im Reiter „Details“; erneut aufgerufen auf denselben Speichern = Neustart. */
async function details(w: Welt, id: string) {
  cleanup();
  await warte(40);
  render(
    <BuchDetails
      buchId={id}
      repository={w.repo}
      einstellungRepository={w.einst}
      bildspeicher={new InMemoryImageStore()}
      listenRepository={new InMemoryListenRepository()}
      zitatRepository={new InMemoryZitatRepository()}
      bildquelle={{ scannen: async () => null, galerie: async () => null }}
      onZurueck={() => {}}
    />,
  );
  await screen.findByRole('region', { name: 'Buchdetails' }, W);
  await vi.waitFor(() => expect(document.querySelector('[data-reiter="details"]')).not.toBeNull(), W);
  await reiter('details');
}
async function reiter(name: 'details' | 'rezension') {
  await tippe(document.querySelector(`[data-reiter="${name}"]`));
  await vi.waitFor(() => expect(document.querySelector(`[data-reiter-bereich="${name}"]`)).not.toBeNull(), W);
}
const dialogVon = (el: HTMLElement) => el.closest<HTMLElement>('[role="dialog"]') ?? el;
const fenster = (art: Art) => document.querySelector<HTMLElement>(`[data-auswahl-fenster="${art}"]`);
/** Das offene, sichtbare Auswahlfenster der Liste. */
const auswahl = (art: Art) => {
  const f = fenster(art);
  expect(sichtbar(f), `Auswahlfenster ${art} offen`).toBe(true);
  return dialogVon(f!);
};
async function oeffneAuswahl(art: Art) {
  await tippe(document.querySelector(`[data-details-bearbeiten="${art}"]`));
  await vi.waitFor(() => {
    expect(fenster(art)).not.toBeNull();
    expect(auswahl(art).querySelector('[data-auswahl-pille], [data-auswahl-abschnitt]')).not.toBeNull();
  }, W);
  await warte(40);
  return auswahl(art);
}
async function zeige(w: Welt, id: string, art: Art) {
  await details(w, id);
  return oeffneAuswahl(art);
}
/** Schaltfläche dieses Fensters (nicht eines darin liegenden weiteren Fensters). */
const knopf = (d: HTMLElement, name: string | RegExp) => {
  const treffer = within(d).getAllByRole('button', { name, hidden: true }).filter((b) => dialogVon(b) === d || dialogVon(b) === b);
  expect(treffer.length, `Schaltfläche ${name}`).toBeGreaterThan(0);
  return treffer[0];
};
const suchfeld = (d: HTMLElement) => d.querySelector<HTMLInputElement>('input');
const bereich = (d: HTMLElement, name: 'favoriten' | 'haeufig' | 'alle' | 'treffer') => d.querySelector<HTMLElement>(`[data-auswahl-bereich="${name}"]`);
const pillen = (d: ParentNode | null) => (d ? [...d.querySelectorAll<HTMLElement>('button[data-auswahl-pille]')].filter(sichtbar) : []);
const namen = (d: ParentNode | null) => pillen(d).map((p) => p.dataset.auswahlPille!);
/** Alle sichtbaren Pillen dieses Namens (Favoriten, Häufig genutzt, Alle). */
const pille = (d: ParentNode, name: string) => pillen(d).filter((p) => p.dataset.auswahlPille === name);
const gedrueckt = (e: Element | null | undefined) => e?.getAttribute('aria-pressed') === 'true';
const gewaehlt = (d: ParentNode) => [...new Set(pillen(d).filter(gedrueckt).map((p) => p.dataset.auswahlPille!))];
const zaehler = (d: HTMLElement) => norm(d.querySelector('[data-auswahl-zaehler]')?.textContent);
const farbe = (wert: string) => {
  const e = document.createElement('i');
  e.style.color = wert;
  return e.style.color;
};
/** Fläche „Primär“, Schrift „Hintergrund“ (REQ-170). */
const vollfarbig = (e: HTMLElement) =>
  e.style.backgroundColor === farbe(rubrikFarbe('primaer')) && e.style.color === farbe(rubrikFarbe('hintergrund'));
const WEGE = ['✕', 'Abdunklung', 'Android-Zurück'] as const;
/** Schließt genau dieses Fenster über einen der drei Wege. */
async function schliesse(d: HTMLElement, weg: (typeof WEGE)[number] = '✕') {
  if (weg === '✕') await tippe(knopf(d, 'Schließen'));
  else if (weg === 'Abdunklung') {
    const h = '[data-blatt-hintergrund], [data-rueckfrage-hintergrund]';
    const davor = d.previousElementSibling;
    await tippe(davor?.matches(h) ? davor : [...document.querySelectorAll(h)].at(-1));
  } else
    await act(async () => {
      window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
    });
  await warte(60);
}
async function sichere(d: HTMLElement) {
  await tippe(knopf(d, 'Sichern'));
  await warte(60);
}
const hinzuZeile = (d: HTMLElement) => {
  const z = d.querySelector<HTMLElement>('[data-auswahl-hinzufuegen]');
  return sichtbar(z) ? z : null;
};
/** Zustand einer Schaltfläche, um „blass“ von „aktiv“ zu unterscheiden. */
const aussehen = (b: HTMLElement) => `${b.getAttribute('style')}|${(b as HTMLButtonElement).disabled}|${b.getAttribute('aria-disabled')}`;
async function favoritenFenster(d: HTMLElement) {
  await tippe(knopf(d, 'Auswählen'));
  await vi.waitFor(() => expect(document.querySelector('[data-favoriten-fenster] [data-auswahl-pille]')).not.toBeNull(), W);
  await warte(40);
  return dialogVon(document.querySelector<HTMLElement>('[data-favoriten-fenster]')!);
}

const VIER = ['Romantasy', 'Dark Romance', 'Fantasy', 'Thriller'];
const mitFavoriten = (w: Welt, f: string[], art: Art = 'genres') => katalogSetzen(w, art, (k) => ({ ...k, favoriten: f }));
/** Text des Zählers, z. B. „4 Favoriten“. */
const favZaehler = (f: HTMLElement) => norm(f.textContent).match(/\d+ Favorit(en)?/)?.[0];
const favoritenZu = () => vi.waitFor(() => expect(document.querySelector('[data-favoriten-fenster]')).toBeNull(), W);

describe('REQ-172 Favoriten auswählen', () => {
  // =========================================================================== AK-1
  it('[REQ-172/AK-1] Hinweis, Suchfeld, alle Genres, „4 Favoriten“; genau die vier vollfarbig mit Stern', async () => {
    const b = buch();
    const w = await welt(b);
    await mitFavoriten(w, VIER);
    const f = await favoritenFenster(await zeige(w, b.id, 'genres'));
    expect(within(f).getByRole('heading', { name: 'Favoriten auswählen' })).toBeInTheDocument();
    expect(norm(f.textContent)).toContain('Tippe an, was ganz oben stehen soll.');
    expect([suchfeld(f)!.placeholder, suchfeld(f)!.getAttribute('aria-label')]).toContain('Genre suchen');
    expect(namen(f)).toEqual(await alleNamen(w, 'genres'));
    expect(favZaehler(f)).toBe('4 Favoriten');
    expect(gewaehlt(f).sort()).toEqual([...VIER].sort());
    expect(pillen(f).filter(vollfarbig).map((p) => p.dataset.auswahlPille).sort()).toEqual([...VIER].sort());
    const teile = (n: string) => pille(f, n)[0].querySelectorAll('*').length;
    const stern = (n: string) => pille(f, n)[0].textContent!.includes('★') || teile(n) > teile('Krimi');
    expect(namen(f).filter(stern).sort()).toEqual([...VIER].sort());
  });

  // =========================================================================== AK-2
  it.each<Art>(['tropes', 'inhaltswarnungen'])('[REQ-172/AK-2] %s: alle nicht leeren Abschnitte aufgeklappt unter ihrer Überschrift', async (art) => {
    const b = buch();
    const w = await welt(b);
    await katalogSetzen(w, art, (k) => ({ ...k, abschnitte: k.abschnitte.map((a, i) => (i === 1 ? { ...a, eintraege: [] } : a)) }));
    const f = await favoritenFenster(await zeige(w, b.id, art));
    const alle = (await katalog(w, art)).abschnitte;
    const voll = alle.filter((a) => a.eintraege.length > 0);
    expect(namen(f)).toEqual(voll.flatMap((a) => a.eintraege));
    // Text zwischen den Pillen = Überschriften in Reihenfolge
    const text = norm(f.textContent).toLowerCase();
    let ab = 0;
    for (const a of voll) {
      const i = text.indexOf(a.name.toLowerCase(), ab);
      expect(i, a.name).toBeGreaterThanOrEqual(ab);
      const p = text.indexOf(a.eintraege[0].toLowerCase(), i);
      expect(p, `Pillen unter ${a.name}`).toBeGreaterThan(i);
      ab = p;
    }
    const leer = alle.find((a) => a.eintraege.length === 0 && a.id !== 'allgemein')!;
    const texte = [...f.querySelectorAll('*')].map((e) => norm(e.textContent).toLowerCase());
    expect(texte).not.toContain(leer.name.toLowerCase());
  });

  // =========================================================================== AK-3
  it('[REQ-172/AK-3] Sichern: Reihenfolge der Wahl, laufende Auswahl bleibt, dauerhaft und für alle Bücher', async () => {
    const [b, anderes] = [buch(), buch({ titel: 'Anderes' })];
    const w = await welt(b, anderes);
    await mitFavoriten(w, ['War'], 'tropes');
    let d = await zeige(w, b.id, 'genres');
    await tippe(pille(d, 'Krimi')[0]);
    const f = await favoritenFenster(d);
    const blass = aussehen(knopf(f, 'Sichern'));
    await tippe(pille(f, 'Thriller')[0]);
    expect(aussehen(knopf(f, 'Sichern'))).not.toBe(blass);
    await tippe(pille(f, 'Fantasy')[0]);
    await sichere(f);
    await favoritenZu();
    d = auswahl('genres');
    expect(namen(bereich(d, 'favoriten'))).toEqual(['Thriller', 'Fantasy']);
    expect(gewaehlt(d)).toEqual(['Krimi']);
    expect(zaehler(d)).toBe('1 von 10');
    // Favoriten sind keine Auswahl fürs Buch
    expect((await w.repo.get(b.id))!.genres ?? []).toEqual([]);
    d = await zeige(w, anderes.id, 'genres');
    expect(namen(bereich(d, 'favoriten'))).toEqual(['Thriller', 'Fantasy']);
    expect((await katalog(w, 'tropes')).favoriten).toEqual(['War']);
    expect((await katalog(w, 'inhaltswarnungen')).favoriten).toEqual([]);
  });

  it('[REQ-172/AK-3] „Sichern“ ohne Änderung ist wirkungslos', async () => {
    const b = buch();
    const w = await welt(b);
    await mitFavoriten(w, VIER);
    const f = await favoritenFenster(await zeige(w, b.id, 'genres'));
    await sichere(f);
    expect(sichtbar(document.querySelector('[data-favoriten-fenster]'))).toBe(true);
    expect((await katalog(w, 'genres')).favoriten).toEqual(VIER);
  });

  // =========================================================================== AK-4
  it('[REQ-172/AK-4] „1 Favorit“, „0 Favoriten“; danach „Favoriten“ leer, „Auswählen“ sichtbar', async () => {
    const b = buch();
    const w = await welt(b);
    await mitFavoriten(w, ['Thriller', 'Fantasy']);
    const f = await favoritenFenster(await zeige(w, b.id, 'genres'));
    expect(favZaehler(f)).toBe('2 Favoriten');
    await tippe(pille(f, 'Thriller')[0]);
    expect(favZaehler(f)).toBe('1 Favorit');
    await tippe(pille(f, 'Fantasy')[0]);
    expect(favZaehler(f)).toBe('0 Favoriten');
    await sichere(f);
    await favoritenZu();
    const d = auswahl('genres');
    expect(sichtbar(bereich(d, 'favoriten'))).toBe(true);
    expect(namen(bereich(d, 'favoriten'))).toEqual([]);
    expect(sichtbar(knopf(d, 'Auswählen'))).toBe(true);
    expect((await katalog(w, 'genres')).favoriten).toEqual([]);
  });

  // =========================================================================== AK-5
  it.each(WEGE)('[REQ-172/AK-5] %s: Favoriten unverändert, Auswahlfenster mit laufender Auswahl wieder da', async (weg) => {
    const b = buch();
    const w = await welt(b);
    await mitFavoriten(w, ['Thriller']);
    const d = await zeige(w, b.id, 'genres');
    await tippe(pille(d, 'Krimi')[0]);
    const f = await favoritenFenster(d);
    await tippe(pille(f, 'Thriller')[0]);
    await tippe(pille(f, 'Fantasy')[0]);
    await schliesse(f, weg);
    await favoritenZu();
    const a = auswahl('genres');
    expect(namen(bereich(a, 'favoriten'))).toEqual(['Thriller']);
    expect(gewaehlt(a)).toEqual(['Krimi']);
    expect((await katalog(w, 'genres')).favoriten).toEqual(['Thriller']);
    // erneut geöffnet: der verworfene Stand ist weg
    expect(gewaehlt(await favoritenFenster(a))).toEqual(['Thriller']);
  });

  // =========================================================================== AK-6
  it('[REQ-172/AK-6] Suche „crime“: genau zwei; „xyz“ ohne Zeile „hinzufügen“; gesuchte Auswahl bleibt', async () => {
    const b = buch();
    const w = await welt(b);
    const f = await favoritenFenster(await zeige(w, b.id, 'genres'));
    await tippeText(suchfeld(f), 'crime');
    expect(namen(f)).toEqual(['Cozy Crime', 'True Crime']);
    await tippe(pille(f, 'True Crime')[0]);
    await tippeText(suchfeld(f), 'xyz');
    expect(namen(f)).toEqual([]);
    expect(hinzuZeile(f)).toBeNull();
    expect(norm(f.textContent)).not.toMatch(/hinzufügen/i);
    await tippeText(suchfeld(f), '');
    expect(gewaehlt(f)).toEqual(['True Crime']);
    await sichere(f);
    expect((await katalog(w, 'genres')).favoriten).toEqual(['True Crime']);
  });
});
