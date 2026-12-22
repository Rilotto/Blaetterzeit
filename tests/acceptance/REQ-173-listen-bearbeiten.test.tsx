/**
 * Akzeptanztests REQ-173 – Genres, Tropes und Inhaltswarnungen bearbeiten: umbenennen, verschieben, löschen.
 * Abgeleitet aus dem REQ-Text; Kennungen laut sprints/sprint-18/plan-0.18.3.md (Schnittstellen-Absprache).
 * „Neustart“ = neue Ansicht auf denselben Speichern. AK-9 läuft zusätzlich mit einem langsamen Buchspeicher.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import { abschnittHinzufuegen, eintragHinzufuegen, katalogAlsText, katalogAusText, standardKatalog, type Katalog } from '@/domain/katalog';
import { InMemoryEinstellungRepository, InMemoryListenRepository, InMemoryZitatRepository } from '@/storage';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import { InMemoryImageStore } from '@/storage/InMemoryImageStore';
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
/** Texte der Pillen in den Buchdetails, getrennt nach gefüllt und gestrichelt. */
const detailPillen = (art: Art) => {
  const a = document.querySelector(`[data-details-abschnitt="${art}"]`)!;
  const t = (s: string) => [...a.querySelectorAll(s)].map((e) => norm(e.textContent));
  return { gefuellt: t('[data-pille-gefuellt]'), gestrichelt: t('[data-pille-gestrichelt]') };
};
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
const abschnitte = (d: HTMLElement) => [...d.querySelectorAll<HTMLElement>('[data-auswahl-abschnitt]')].filter(sichtbar);
const kopf = (a: HTMLElement) => a.querySelector<HTMLElement>('[aria-expanded]')!;
/** Überschrift eines Abschnitts ohne Pfeil, unabhängig von der Schreibung, z. B. „fantasy · 15“. */
const kopfText = (a: HTMLElement) => norm(kopf(a).textContent).replace(/[⌄⌃▾▴˅˄]/g, '').trim().toLowerCase();
const abschnitt = (d: HTMLElement, name: string) => abschnitte(d).find((a) => kopfText(a).replace(/ ?· ?\d+$/, '') === name.toLowerCase());
const offen = (a: HTMLElement | undefined) => a !== undefined && kopf(a).getAttribute('aria-expanded') === 'true';
async function aufklappen(d: HTMLElement, name: string) {
  const a = () => abschnitt(d, name);
  expect(a(), `Abschnitt ${name}`).toBeDefined();
  if (!offen(a())) await tippe(kopf(a()!));
  expect(offen(a()), `${name} aufgeklappt`).toBe(true);
  return a()!;
}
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
const formular = (titel: string) => screen.findByRole('dialog', { name: titel }, W);
const feld = (d: HTMLElement, name: string) => within(d).getByRole<HTMLInputElement>('textbox', { name });
const abschnittWahl = (d: HTMLElement) => [...d.querySelectorAll<HTMLElement>('button[data-abschnitt-wahl]')];
const wahl = (d: HTMLElement, name: string) => abschnittWahl(d).find((b) => norm(b.textContent) === name);
const gewaehlteAbschnitte = (d: HTMLElement) => abschnittWahl(d).filter(gedrueckt).map((b) => norm(b.textContent));
async function bearbeiten(d: HTMLElement) {
  await tippe(knopf(d, 'Bearbeiten'));
  await vi.waitFor(() => expect(document.querySelector('[data-bearbeiten-fenster] :is([data-bearbeiten-zeile], [data-bearbeiten-abschnitt])')).not.toBeNull(), W);
  await warte(40);
  return dialogVon(document.querySelector<HTMLElement>('[data-bearbeiten-fenster]')!);
}
const zeilen = (d: ParentNode) => [...d.querySelectorAll<HTMLElement>('[data-bearbeiten-zeile]')].filter(sichtbar);
const zeilenNamen = (d: ParentNode) => zeilen(d).map((z) => z.dataset.bearbeitenZeile!);
const bAbschnitte = (d: HTMLElement) => [...d.querySelectorAll<HTMLElement>('[data-bearbeiten-abschnitt]')].filter(sichtbar);
const bAbschnitt = (d: HTMLElement, name: string) => bAbschnitte(d).find((a) => kopfText(a).replace(/ ?· ?\d+$/, '') === name.toLowerCase());
async function bAufklappen(d: HTMLElement, name: string) {
  expect(bAbschnitt(d, name), `Abschnitt ${name}`).toBeDefined();
  if (!offen(bAbschnitt(d, name))) await tippe(kopf(bAbschnitt(d, name)!));
}
const loeschFrage = (art: 'eintrag' | 'abschnitt' = 'eintrag') => document.querySelector<HTMLElement>(`[data-rueckfrage-fenster="${art}-loeschen"]`);
async function loesche(d: HTMLElement, name: string, antwort: 'Löschen' | 'Abbrechen' = 'Löschen', art: 'eintrag' | 'abschnitt' = 'eintrag') {
  await tippe(knopf(d, `${name} löschen`));
  await vi.waitFor(() => expect(loeschFrage(art)).not.toBeNull(), W);
  const text = norm(loeschFrage(art)!.textContent);
  await tippe(within(loeschFrage(art)!).getByRole('button', { name: antwort }));
  await vi.waitFor(() => expect(loeschFrage(art)).toBeNull(), W);
  await warte(60);
  return text;
}
async function benenneUm(d: HTMLElement, alt: string, neu: string, titel: string) {
  await tippe(knopf(d, `${alt} umbenennen`));
  const f = await formular(titel);
  await tippeText(feld(f, 'Name'), neu);
  await sichere(f);
}

const mal = (n: number, f: Partial<Buch>) => Array.from({ length: n }, () => buch(f));
const mitWestern = (w: Welt) =>
  katalogSetzen(w, 'tropes', (k) => {
    const { katalog: mit, id } = abschnittHinzufuegen(k, 'Western');
    return eintragHinzufuegen(mit, 'Cowboy', id);
  });
const inhalt = async (w: Welt, art: Art, name: string) => (await katalog(w, art)).abschnitte.find((a) => a.name === name)?.eintraege;
const ohneAnzahl = (t: string) => t.replace(/ ?· ?\d+$/, '');
/** Schließt „… bearbeiten“ und liefert das Auswahlfenster darunter. */
async function zurueckZurAuswahl(bf: HTMLElement, art: Art) {
  await schliesse(bf);
  await vi.waitFor(() => expect(document.querySelector('[data-bearbeiten-fenster]')).toBeNull(), W);
  return auswahl(art);
}

describe('REQ-173 Listen bearbeiten', () => {
  // =========================================================================== AK-1
  it('[REQ-173/AK-1] Genres A–Z mit Verwendung, Stift und Papierkorb; Suche „krimi“', async () => {
    const [b, ...rest] = [...mal(4, { genres: ['Fantasy'] }), buch({ genres: ['Krimi'] })];
    const w = await welt(b, ...rest);
    const bf = await bearbeiten(await zeige(w, b.id, 'genres'));
    expect(within(bf).getByRole('heading', { name: 'Genres bearbeiten' })).toBeInTheDocument();
    expect([suchfeld(bf)!.placeholder, suchfeld(bf)!.getAttribute('aria-label')]).toContain('Genre suchen');
    const alle = await alleNamen(w, 'genres');
    expect(zeilenNamen(bf)).toEqual([...alle].sort((x, y) => x.localeCompare(y, 'de')));
    for (const z of zeilen(bf)) {
      const knoepfe = [...z.querySelectorAll('button')].map((k) => k.getAttribute('aria-label'));
      for (const was of ['umbenennen', 'löschen']) expect(knoepfe).toContain(`${z.dataset.bearbeitenZeile} ${was}`);
    }
    const text = (n: string) => norm(zeilen(bf).find((z) => z.dataset.bearbeitenZeile === n)!.textContent);
    expect(text('Fantasy')).toMatch(/^Fantasy ?in 4 Büchern$/);
    expect(text('Krimi')).toMatch(/^Krimi ?in 1 Buch$/);
    expect(text('Drama')).toMatch(/^Drama ?nicht verwendet$/);
    await tippeText(suchfeld(bf), 'krimi');
    expect(zeilenNamen(bf)).toEqual(['Krimi']);
  });

  // =========================================================================== AK-2
  it('[REQ-173/AK-2] Tropes: Abschnitte eingeklappt, Stift und Papierkorb außer bei „Allgemein“, „+ Neuer Abschnitt“ am Ende', async () => {
    const b = buch({ tropes: ['Dark'] });
    const w = await welt(b);
    const bf = await bearbeiten(await zeige(w, b.id, 'tropes'));
    const abs = ['Romanze', 'Ton', 'Fantasy', 'Science-Fiction', 'Horror', 'Thriller & Krimi', 'Allgemein'];
    expect(bAbschnitte(bf).map((a) => ohneAnzahl(kopfText(a)))).toEqual(abs.map((a) => a.toLowerCase()));
    expect(bAbschnitte(bf).filter(offen)).toEqual([]);
    expect(zeilen(bf)).toEqual([]);
    for (const was of ['umbenennen', 'löschen']) {
      for (const a of abs.slice(0, -1)) expect(knopf(bf, `${a} ${was}`)).toBeInTheDocument();
      expect(within(bf).queryByRole('button', { name: `Allgemein ${was}` })).toBeNull();
    }
    const neu = knopf(bf, /Neuer Abschnitt/);
    for (const a of bAbschnitte(bf)) expect(a.compareDocumentPosition(neu) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await bAufklappen(bf, 'Ton');
    expect(zeilenNamen(bf)).toEqual(['Cozy', 'Dark', 'Fast paced', 'Funny', 'Slow paced', 'Spicy', 'Tearjerker']);
    for (const z of zeilen(bf)) {
      const n = z.dataset.bearbeitenZeile!;
      expect(norm(z.textContent)).toContain(n === 'Dark' ? 'in 1 Buch' : 'nicht verwendet');
      for (const was of ['umbenennen', 'löschen']) expect(within(z).getByRole('button', { name: `${n} ${was}` })).toBeInTheDocument();
    }
  });

  it('[REQ-173/AK-2] Inhaltswarnungen: ein leeres „Allgemein“ erscheint nicht', async () => {
    const b = buch();
    const bf = await bearbeiten(await zeige(await welt(b), b.id, 'inhaltswarnungen'));
    expect(bAbschnitte(bf)).toHaveLength(7);
    expect(bAbschnitt(bf, 'Allgemein')).toBeUndefined();
  });

  // =========================================================================== AK-3
  it('[REQ-173/AK-3] Umbenennen wirkt in Liste, Favoriten, laufender Auswahl und beiden Büchern, auch nach Neustart', async () => {
    const [b, x, y, fremd] = [
      buch({ genres: ['Krimi'] }),
      buch({ genres: ['Drama', 'Chick-Lit', 'Fantasy'] }),
      buch({ genres: ['Chick-Lit', 'Lyrik'] }),
      buch({ genres: ['Horror'], tropes: ['Chick-Lit'] }),
    ];
    const w = await welt(b, x, y, fremd);
    await katalogSetzen(w, 'genres', (k) => ({ ...k, favoriten: ['Thriller', 'Chick-Lit', 'Krimi'] }));
    const platz = (await alleNamen(w, 'genres')).indexOf('Chick-Lit');
    let d = await zeige(w, b.id, 'genres');
    await tippe(pille(d, 'Chick-Lit')[0]);
    const bf = await bearbeiten(d);
    await benenneUm(bf, 'Chick-Lit', ' Frauenroman ', 'Genre ändern');
    await vi.waitFor(() => expect(screen.queryByRole('dialog', { name: 'Genre ändern' })).toBeNull(), W);
    expect(zeilenNamen(bf)).toContain('Frauenroman');
    expect(zeilenNamen(bf)).not.toContain('Chick-Lit');
    d = await zurueckZurAuswahl(bf, 'genres');
    expect(gewaehlt(d).sort()).toEqual(['Frauenroman', 'Krimi']);
    expect(zaehler(d)).toBe('2 von 10');
    const pruefe = async () => {
      expect(namen(bereich(d, 'favoriten'))).toEqual(['Thriller', 'Frauenroman', 'Krimi']);
      expect(namen(bereich(d, 'alle')).indexOf('Frauenroman')).toBe(platz);
      expect(namen(d)).not.toContain('Chick-Lit');
      expect((await w.repo.get(x.id))!.genres).toEqual(['Drama', 'Frauenroman', 'Fantasy']);
      expect((await w.repo.get(y.id))!.genres).toEqual(['Frauenroman', 'Lyrik']);
    };
    await pruefe();
    expect((await w.repo.get(fremd.id))!).toMatchObject({ genres: ['Horror'], tropes: ['Chick-Lit'] });
    await sichere(d);
    expect((await w.repo.get(b.id))!.genres).toEqual(['Krimi', 'Frauenroman']);
    d = await zeige(w, b.id, 'genres');
    await pruefe();
    expect(gewaehlt(d).sort()).toEqual(['Frauenroman', 'Krimi']);
  });

  // =========================================================================== AK-4
  it.each<[string, Art, string, string, string]>([
    ['Genre', 'genres', 'Krimi', 'thriller', 'Genre ändern'],
    ['Genre mit Bindestrich', 'genres', 'Krimi', 'Chick Lit', 'Genre ändern'],
    ['Abschnitt', 'tropes', 'Ton', 'horror', 'Abschnitt ändern'],
  ])('[REQ-173/AK-4] %s: Duplikat wird mit „Gibt es schon“ abgelehnt, Fenster bleibt offen', async (_n, art, alt, neu, titel) => {
    const b = buch({ genres: ['Krimi'], tropes: ['Dark'] });
    const w = await welt(b);
    const bf = await bearbeiten(await zeige(w, b.id, art));
    const vorher = await katalog(w, art);
    await benenneUm(bf, alt, neu, titel);
    const f = await formular(titel);
    expect(norm(f.textContent)).toContain('Gibt es schon');
    expect(await katalog(w, art)).toEqual(vorher);
    expect(await w.repo.get(b.id)).toMatchObject({ genres: ['Krimi'], tropes: ['Dark'] });
  });

  it.each([
    ['Krimi', 'KRIMI'],
    ['Chick-Lit', 'Chick Lit'],
  ])('[REQ-173/AK-4] der eigene Name zählt nicht als Duplikat: „%s“ → „%s“', async (alt, neu) => {
    const b = buch({ genres: [alt] });
    const w = await welt(b);
    const bf = await bearbeiten(await zeige(w, b.id, 'genres'));
    await benenneUm(bf, alt, neu, 'Genre ändern');
    await vi.waitFor(() => expect(screen.queryByRole('dialog', { name: 'Genre ändern' })).toBeNull(), W);
    expect(await alleNamen(w, 'genres')).toContain(neu);
    expect(await alleNamen(w, 'genres')).not.toContain(alt);
    expect((await w.repo.get(b.id))!.genres).toEqual([neu]);
  });

  // =========================================================================== AK-5
  it('[REQ-173/AK-5] „Small town“ nach „Horror“ verschoben: nur noch dort, drei Bücher behalten den Trope', async () => {
    const dabei = mal(3, { tropes: ['Dark', 'Small town'] });
    const w = await welt(...dabei);
    const bf = await bearbeiten(await zeige(w, dabei[0].id, 'tropes'));
    await bAufklappen(bf, 'Romanze');
    await tippe(knopf(bf, 'Small town umbenennen'));
    const f = await formular('Trope ändern');
    expect(feld(f, 'Name').value).toBe('Small town');
    expect(gewaehlteAbschnitte(f)).toEqual(['Romanze']);
    await tippe(wahl(f, 'Horror'));
    await sichere(f);
    const k = await katalog(w, 'tropes');
    expect(k.abschnitte.filter((a) => a.eintraege.includes('Small town')).map((a) => a.name)).toEqual(['Horror']);
    for (const b of dabei) expect((await w.repo.get(b.id))!.tropes).toEqual(['Dark', 'Small town']);
    const d = await zurueckZurAuswahl(bf, 'tropes');
    await aufklappen(d, 'Horror');
    await aufklappen(d, 'Romanze');
    expect(namen(abschnitt(d, 'Horror')!)).toContain('Small town');
    expect(namen(abschnitt(d, 'Romanze')!)).not.toContain('Small town');
    expect(gewaehlt(d).sort()).toEqual(['Dark', 'Small town']);
  });

  // =========================================================================== AK-6
  it('[REQ-173/AK-6] Löschen: Rückfrage mit Zusatz, danach überall entfernt, auch nach Neustart; „Abbrechen“ ändert nichts', async () => {
    const b = buch({ genres: ['Krimi'] });
    const vier = [...mal(3, { genres: ['Fantasy', 'Chick-Lit', 'Lyrik'] }), buch({ genres: ['Chick-Lit'] })];
    const w = await welt(b, ...vier);
    await katalogSetzen(w, 'genres', (k) => ({ ...k, favoriten: ['Chick-Lit', 'Thriller'] }));
    let d = await zeige(w, b.id, 'genres');
    await tippe(pille(d, 'Chick-Lit')[0]);
    const bf = await bearbeiten(d);
    const vorher = await katalog(w, 'genres');

    const drama = await loesche(bf, 'Drama', 'Abbrechen');
    expect(drama).toContain('„Drama“ wirklich löschen?');
    expect(drama).not.toMatch(/entfernt/);
    const frage = await loesche(bf, 'Chick-Lit', 'Abbrechen');
    expect(frage).toMatch(/„Chick-Lit“ wirklich löschen\? ?Das Genre wird auch bei 4 Büchern entfernt\./);
    expect(await katalog(w, 'genres')).toEqual(vorher);
    expect((await w.repo.get(vier[3].id))!.genres).toEqual(['Chick-Lit']);

    await loesche(bf, 'Chick-Lit');
    expect(zeilenNamen(bf)).not.toContain('Chick-Lit');
    d = await zurueckZurAuswahl(bf, 'genres');
    expect(gewaehlt(d)).toEqual(['Krimi']);
    expect(zaehler(d)).toBe('1 von 10');
    const pruefe = async () => {
      expect(namen(d)).not.toContain('Chick-Lit');
      expect(namen(bereich(d, 'favoriten'))).toEqual(['Thriller']);
      for (const v of vier.slice(0, 3)) expect((await w.repo.get(v.id))!.genres).toEqual(['Fantasy', 'Lyrik']);
      expect((await w.repo.get(vier[3].id))!.genres ?? []).toEqual([]);
    };
    await pruefe();
    d = await zeige(w, b.id, 'genres');
    await pruefe();
  });

  it.each<[Art, Partial<Buch>, string, string, string]>([
    ['tropes', { tropes: ['Dark'] }, 'Ton', 'Dark', 'Der Trope wird auch bei 1 Buch entfernt.'],
    ['inhaltswarnungen', { inhaltswarnungen: ['Murder'] }, 'Gewalt', 'Murder', 'Die Warnung wird auch bei 1 Buch entfernt.'],
  ])('[REQ-173/AK-6] %s: Zusatz mit eigenem Wortlaut und Einzahl', async (art, f, abs, name, zusatz) => {
    const b = buch(f);
    const w = await welt(b);
    const bf = await bearbeiten(await zeige(w, b.id, art));
    await bAufklappen(bf, abs);
    expect(await loesche(bf, name)).toContain(zusatz);
    expect((await w.repo.get(b.id))![art as 'tropes'] ?? []).toEqual([]);
  });

  it.each([
    ['zweites Buch nicht speicherbar', 'buch'],
    ['Liste nicht speicherbar', 'liste'],
  ])('[REQ-173/AK-6] Fehlerfall %s: nichts ist halb gelöscht, ein zweiter Versuch gelingt', async (_n, was) => {
    const dabei = mal(3, { genres: ['Krimi', 'Chick-Lit'] });
    const w = await welt(...dabei);
    await katalogSetzen(w, 'genres', (k) => ({ ...k, favoriten: ['Chick-Lit'] }));
    const vorher = await katalog(w, 'genres');
    const bf = await bearbeiten(await zeige(w, dabei[0].id, 'genres'));
    const echt = w.repo.save.bind(w.repo);
    let nr = 0;
    if (was === 'buch') vi.spyOn(w.repo, 'save').mockImplementation((b) => (++nr === 2 ? Promise.reject(new Error('voll')) : echt(b)));
    else vi.spyOn(w.einst, 'speichern').mockRejectedValueOnce(new Error('voll'));
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await tippe(knopf(bf, 'Chick-Lit löschen'));
    await tippe(within(loeschFrage()!).getByRole('button', { name: 'Löschen' }));
    await warte(80);
    for (const b of dabei) expect((await w.repo.get(b.id))!.genres).toEqual(['Krimi', 'Chick-Lit']);
    expect(await katalog(w, 'genres')).toEqual(vorher);
    expect(zeilenNamen(bf)).toContain('Chick-Lit');
    vi.restoreAllMocks();
    if (loeschFrage()) await tippe(within(loeschFrage()!).getByRole('button', { name: 'Löschen' }));
    else await loesche(bf, 'Chick-Lit');
    await warte(80);
    for (const b of dabei) expect((await w.repo.get(b.id))!.genres).toEqual(['Krimi']);
    expect(await alleNamen(w, 'genres')).not.toContain('Chick-Lit');
  });

  // =========================================================================== AK-7
  it('[REQ-173/AK-7] Abschnitt „Western“ gelöscht: „Cowboy“ in „Allgemein“, Buch und Favorit behalten ihn', async () => {
    const b = buch({ tropes: ['Cowboy'] });
    const w = await welt(b);
    await mitWestern(w);
    const k = await katalog(w, 'tropes');
    await w.einst.speichern('katalogTropes', katalogAlsText({ ...k, favoriten: ['Cowboy'] }));
    const bf = await bearbeiten(await zeige(w, b.id, 'tropes'));
    const text = await loesche(bf, 'Western', 'Löschen', 'abschnitt');
    expect(text).toMatch(/„Western“ wirklich löschen\? ?Seine Einträge kommen nach „Allgemein“\./);
    expect(bAbschnitt(bf, 'Western')).toBeUndefined();
    expect(await inhalt(w, 'tropes', 'Western')).toBeUndefined();
    expect(await inhalt(w, 'tropes', 'Allgemein')).toContain('Cowboy');
    expect((await katalog(w, 'tropes')).favoriten).toEqual(['Cowboy']);
    expect((await w.repo.get(b.id))!.tropes).toEqual(['Cowboy']);
    expect(gewaehlt(await zurueckZurAuswahl(bf, 'tropes'))).toEqual(['Cowboy']);
  });

  // =========================================================================== AK-8
  it('[REQ-173/AK-8] „Ton“ → „Stimmung“, neuer Abschnitt „Western“ leer vor „Allgemein“, nach Neustart, nicht im Auswahlfenster', async () => {
    const b = buch();
    const w = await welt(b);
    const ton = await inhalt(w, 'tropes', 'Ton');
    let bf = await bearbeiten(await zeige(w, b.id, 'tropes'));
    await benenneUm(bf, 'Ton', 'Stimmung', 'Abschnitt ändern');
    await tippe(knopf(bf, /Neuer Abschnitt/));
    const f = await formular('Neuer Abschnitt');
    await tippeText(feld(f, 'Name'), 'Western');
    await tippe(knopf(f, 'Hinzufügen'));
    await vi.waitFor(() => expect(screen.queryByRole('dialog', { name: 'Neuer Abschnitt' })).toBeNull(), W);
    await warte(40);
    const soll = ['romanze', 'stimmung', 'fantasy', 'science-fiction', 'horror', 'thriller & krimi', 'western', 'allgemein'];
    expect(bAbschnitte(bf).map((a) => ohneAnzahl(kopfText(a)))).toEqual(soll);
    bf = await bearbeiten(await zeige(w, b.id, 'tropes'));
    expect(bAbschnitte(bf).map((a) => ohneAnzahl(kopfText(a)))).toEqual(soll);
    expect(await inhalt(w, 'tropes', 'Stimmung')).toEqual(ton);
    expect(await inhalt(w, 'tropes', 'Western')).toEqual([]);
    const d = await zurueckZurAuswahl(bf, 'tropes');
    expect(abschnitte(d).map((a) => ohneAnzahl(kopfText(a)))).toEqual(soll.filter((n) => n !== 'western'));
  });

  it('[REQ-173/AK-8] „+ Neuer Abschnitt“ lehnt Duplikate ab', async () => {
    const b = buch();
    const w = await welt(b);
    const bf = await bearbeiten(await zeige(w, b.id, 'tropes'));
    const vorher = await katalog(w, 'tropes');
    await tippe(knopf(bf, /Neuer Abschnitt/));
    const f = await formular('Neuer Abschnitt');
    await tippeText(feld(f, 'Name'), 'science fiction');
    await tippe(knopf(f, 'Hinzufügen'));
    await warte(40);
    expect(norm((await formular('Neuer Abschnitt')).textContent)).toContain('Gibt es schon');
    expect(await katalog(w, 'tropes')).toEqual(vorher);
  });

  // =========================================================================== AK-9
  describe('AK-9 kein Überschreiben durch die geöffneten Buchdetails', () => {
    /** Buchspeicher, bei dem jedes Speichern erst nach einer Weile wirkt. */
    class Langsam extends InMemoryBookRepository {
      private ms: number;
      constructor(ms: number) {
        super();
        this.ms = ms;
      }
      override async save(b: Buch) {
        const stand = structuredClone(b);
        await new Promise((r) => setTimeout(r, this.ms));
        await super.save(stand);
      }
    }
    const stern = async (kriterium: string, n: number) => {
      await reiter('rezension');
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: `${kriterium} ${n}` }));
      });
    };

    it.each([
      ['umbenennen', 0],
      ['löschen', 0],
      ['umbenennen', 250],
      ['löschen', 250],
    ] as ['umbenennen' | 'löschen', number][])('[REQ-173/AK-9] %s (Speicher braucht %i ms): beide anderen Änderungen und der neue Stand bleiben', async (was, ms) => {
      const b = buch({ genres: ['Krimi', 'Chick-Lit'] });
      const w: Welt = { repo: new Langsam(ms), einst: new InMemoryEinstellungRepository() };
      await w.repo.save(b);
      await details(w, b.id);
      await stern('Sterne', 4);
      await reiter('details');
      const bf = await bearbeiten(await oeffneAuswahl('genres'));
      if (was === 'umbenennen') await benenneUm(bf, 'Chick-Lit', 'Frauenroman', 'Genre ändern');
      else await loesche(bf, 'Chick-Lit');
      await vi.waitFor(() => expect(zeilenNamen(bf)).not.toContain('Chick-Lit'), W);
      await schliesse(await zurueckZurAuswahl(bf, 'genres'));
      expect(fenster('genres')).toBeNull();
      await stern('Tempo', 3);
      await warte(3 * ms + 100);
      const soll = was === 'umbenennen' ? ['Krimi', 'Frauenroman'] : ['Krimi'];
      const g = (await w.repo.get(b.id))!;
      expect(g.genres).toEqual(soll);
      expect(g.bewertungen).toMatchObject({ sterne: 4, tempo: 3 });
      await reiter('details');
      expect(detailPillen('genres').gefuellt).toEqual(soll);
    });

    it.each(['umbenennen', 'löschen'] as const)('[REQ-173/AK-9] Änderung, während das %s noch läuft: neuer Stand und Änderung bleiben', async (was) => {
      const b = buch({ genres: ['Krimi', 'Chick-Lit'] });
      const w: Welt = { repo: new Langsam(700), einst: new InMemoryEinstellungRepository() };
      await w.repo.save(b);
      const bf = await bearbeiten(await zeige(w, b.id, 'genres'));
      if (was === 'umbenennen') {
        await tippe(knopf(bf, 'Chick-Lit umbenennen'));
        const f = await formular('Genre ändern');
        await tippeText(feld(f, 'Name'), 'Frauenroman');
        await tippe(knopf(f, 'Sichern'));
      } else {
        await tippe(knopf(bf, 'Chick-Lit löschen'));
        await tippe(within(loeschFrage()!).getByRole('button', { name: 'Löschen' }));
      }
      // Umbau läuft noch: Der Speicher hat den alten Stand, die Buchdetails auch.
      await stern('Sterne', 4);
      expect((await w.repo.get(b.id))!.genres).toEqual(['Krimi', 'Chick-Lit']);
      await warte(1800);
      const soll = was === 'umbenennen' ? ['Krimi', 'Frauenroman'] : ['Krimi'];
      const g = (await w.repo.get(b.id))!;
      expect(g.genres).toEqual(soll);
      expect(g.bewertungen).toMatchObject({ sterne: 4 });
    });
  });

  // =========================================================================== AK-10
  it('[REQ-173/AK-10] Trope „War“ gelöscht: Inhaltswarnung „War“ bleibt beim Buch und in ihrer Liste', async () => {
    const b = buch({ tropes: ['War'], inhaltswarnungen: ['War'] });
    const w = await welt(b);
    const bf = await bearbeiten(await zeige(w, b.id, 'tropes'));
    await bAufklappen(bf, 'Allgemein');
    await loesche(bf, 'War');
    const g = (await w.repo.get(b.id))!;
    expect(g.tropes ?? []).toEqual([]);
    expect(g.inhaltswarnungen).toEqual(['War']);
    await schliesse(await zurueckZurAuswahl(bf, 'tropes'));
    const d = await oeffneAuswahl('inhaltswarnungen');
    expect(namen(abschnitt(d, 'Gewalt')!)).toContain('War');
    expect(gewaehlt(d)).toEqual(['War']);
  });
});
