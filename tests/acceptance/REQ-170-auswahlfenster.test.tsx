/**
 * Akzeptanztests REQ-170 – Auswahlfenster für Genres, Tropes und Inhaltswarnungen.
 * Abgeleitet aus dem REQ-Text; Kennungen laut sprints/sprint-18/plan-0.18.3.md (Schnittstellen-Absprache).
 * „Neustart“ = neue Ansicht auf denselben Speichern, einmal zusätzlich auf IndexedDB und localStorage.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import { katalogAlsText, katalogAusText, standardKatalog, type Katalog } from '@/domain/katalog';
import { InMemoryEinstellungRepository, InMemoryListenRepository, InMemoryZitatRepository, createBookRepository, createEinstellungRepository } from '@/storage';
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
/** Zustand einer Schaltfläche, um „blass“ von „aktiv“ zu unterscheiden. */
const aussehen = (b: HTMLElement) => `${b.getAttribute('style')}|${(b as HTMLButtonElement).disabled}|${b.getAttribute('aria-disabled')}`;

const GENRES =
  'Romanze, Romantasy, Dark Romance, Romantische Komödie, Sports Romance, Historischer Liebesroman, New Adult, Chick-Lit, Fantasy, Cozy Fantasy, Paranormal, Science-Fiction, Dystopie, Thriller, Psychothriller, Krimi, Cozy Crime, Horror, Gothic, Belletristik, Literarische Fiktion, Zeitgenössisch, Historisch, Young Adult, LGBTQ+, Klassiker, Drama, Lyrik, Comics & Manga, Sachbuch, Memoiren, Ratgeber, True Crime'.split(', ');
const TROPES: Record<string, string> = {
  Romanze:
    'Enemies to lovers, Friends to lovers, Slow burn, Forced proximity, Only one bed, Fake dating, Marriage of convenience, Second chance, Forbidden love, Grumpy × sunshine, Age gap, Love triangle, He falls first, Touch her and die, Morally grey, Secret identity, Why choose, Small town, Workplace romance, Single parent',
  Ton: 'Dark, Spicy, Cozy, Tearjerker, Funny, Slow paced, Fast paced',
  Fantasy:
    'Found family, Chosen one, Dragons, Fae, Magic academy, Tournament, Heist, Quest, Hidden royalty, Portal, Dark academia, Vampires, Witches, Retelling, Villain romance',
  'Science-Fiction':
    'Space opera, First contact, Aliens, Alien romance, Alien invasion, Artificial intelligence, Robots & androids, Clones, Cyberpunk, Time loop, Multiverse, Generation ship, Space colonization, Post-apocalyptic, Rebellion, Hard sci-fi',
  Horror: 'Haunted house, Small town evil, Cursed object, Isolation, Descent into madness, Cosmic horror, Body horror, Possession, Final girl, Childhood friends',
  'Thriller & Krimi': 'Unreliable narrator, Twist ending, Cat and mouse, Serial killer, Locked room, Missing person, Cold case, Domestic thriller, Revenge, Captivity',
  Allgemein: 'Coming of age, Family saga, Dual timeline, Multiple POV, Grief, Road trip, Time travel, Survival, War, Epistolary',
};
const WARNUNGEN: Record<string, string> = {
  'Sexuelle Inhalte': 'Sexual violence, Dubious consent, Non-consent, Trafficking',
  Missbrauch: 'Domestic abuse, Emotional abuse, Child abuse, Stalking, Kidnapping, Cheating',
  Gewalt: 'Violence, Blood and injury, Torture, Murder, Gun violence, War, Genocide',
  'Tod und Krankheit': 'Death of a parent, Death of a child, Pregnancy loss, Abortion, Infertility, Terminal illness',
  'Psychische Gesundheit': 'Suicide, Suicidal thoughts, Self-harm, Eating disorder, Addiction, Depression',
  Hass: 'Racism, Homophobia, Transphobia, Misogyny, Ableism, Slavery',
  Tiere: 'Animal death, Animal cruelty',
};
const flach = (l: Record<string, string>) => Object.values(l).flatMap((t) => t.split(', '));

describe('REQ-170 Auswahlfenster', () => {
  // =========================================================================== AK-1
  it.each<[Art, string, string]>([
    ['genres', 'Genres', 'Genre suchen oder hinzufügen'],
    ['tropes', 'Tropes', 'Trope suchen oder hinzufügen'],
    ['inhaltswarnungen', 'Inhaltswarnungen', 'Warnung suchen oder hinzufügen'],
  ])('[REQ-170/AK-1] %s: Aufbau in fester Reihenfolge, kein „Häufig genutzt“', async (art, titel, such) => {
    const b = buch();
    const d = await zeige(await welt(b), b.id, art);
    const feldNamen = [suchfeld(d)!.placeholder, suchfeld(d)!.getAttribute('aria-label')];
    expect(feldNamen).toContain(such);
    const folge: HTMLElement[] = [
      within(d).getByRole('heading', { name: titel }),
      knopf(d, 'Schließen'),
      suchfeld(d)!,
      bereich(d, 'favoriten')!,
      bereich(d, 'alle')!,
      d.querySelector<HTMLElement>('[data-auswahl-zaehler]')!,
      knopf(d, 'Sichern'),
    ];
    folge.forEach((e, i) => {
      expect(sichtbar(e), `Teil ${i} sichtbar`).toBe(true);
      if (i > 0) expect(folge[i - 1].compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING, `Teil ${i} nach ${i - 1}`).toBeTruthy();
    });
    // „Auswählen“ steht zwischen Favoriten und Alle, „A–Z“ und „Bearbeiten“ davor bzw. darin, jedenfalls vor dem Zähler
    const nach = (a: HTMLElement, e: HTMLElement) => Boolean(a.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING);
    const [aus, az, bearb] = [knopf(d, 'Auswählen'), d.querySelector<HTMLElement>('[data-auswahl-az]')!, knopf(d, 'Bearbeiten')];
    expect(norm(az.textContent)).toBe('A–Z');
    for (const [x, y] of [[suchfeld(d)!, aus], [aus, az], [az, bearb], [bearb, folge[5]]]) expect(nach(x, y)).toBe(true);
    expect(norm(bereich(d, 'favoriten')!.textContent)).toMatch(/^Favoriten/i);
    expect(bereich(d, 'haeufig')).toBeNull();
    expect(norm(d.textContent)).not.toMatch(/häufig genutzt/i);
    expect(zaehler(d)).toBe({ genres: '0 von 10', tropes: '0 von 20', inhaltswarnungen: '0 ausgewählt' }[art]);
  });

  it('[REQ-170/AK-1] Genres: genau die 33 Begriffe in Reihenfolge der Vorlage, ohne Abschnitte', async () => {
    const b = buch();
    const d = await zeige(await welt(b), b.id, 'genres');
    expect(GENRES).toHaveLength(33);
    expect(namen(bereich(d, 'alle'))).toEqual(GENRES);
    expect(pillen(d).map((p) => norm(p.textContent))).toEqual(GENRES);
    expect(abschnitte(d).filter((a) => a.querySelector('[aria-expanded]'))).toEqual([]);
  });

  it.each<[Art, Record<string, string>, number]>([
    ['tropes', TROPES, 88],
    ['inhaltswarnungen', WARNUNGEN, 37],
  ])('[REQ-170/AK-1] %s: genau die mitgelieferten Begriffe in 7 Abschnitten', async (art, liste, anzahl) => {
    const b = buch();
    const d = await zeige(await welt(b), b.id, art);
    expect(flach(liste)).toHaveLength(anzahl);
    expect(abschnitte(d).map(kopfText)).toEqual(Object.entries(liste).map(([n, t]) => `${n.toLowerCase()} · ${t.split(', ').length}`));
    expect(pillen(d)).toEqual([]);
    for (const n of Object.keys(liste)) await aufklappen(d, n);
    for (const [n, t] of Object.entries(liste)) expect(namen(abschnitt(d, n)!), n).toEqual(t.split(', '));
  });

  // =========================================================================== AK-2
  it.each([0, 1, 2])('[REQ-170/AK-2] „Fantasy“ an drei Stellen: Tipp auf Pille %i färbt alle, Zähler +1, ohne Nummer; nochmal hebt auf', async (i) => {
    const b = buch({ genres: ['Krimi'] });
    const w = await welt(b, buch({ genres: ['Fantasy'] }));
    await katalogSetzen(w, 'genres', (k) => ({ ...k, favoriten: ['Fantasy'] }));
    const d = await zeige(w, b.id, 'genres');
    for (const n of ['favoriten', 'haeufig', 'alle'] as const) expect(namen(bereich(d, n)), n).toContain('Fantasy');
    expect(pille(d, 'Fantasy')).toHaveLength(3);
    expect(pille(d, 'Fantasy').some((p) => gedrueckt(p) || vollfarbig(p))).toBe(false);
    expect(zaehler(d)).toBe('1 von 10');
    await tippe(pille(d, 'Fantasy')[i]);
    expect(pille(d, 'Fantasy').map((p) => [gedrueckt(p), vollfarbig(p)])).toEqual(Array(3).fill([true, true]));
    expect(zaehler(d)).toBe('2 von 10');
    for (const p of pillen(d)) expect(norm(p.textContent)).toBe(p.dataset.auswahlPille);
    await tippe(pille(d, 'Fantasy')[(i + 1) % 3]);
    expect(pille(d, 'Fantasy').map((p) => [gedrueckt(p), vollfarbig(p)])).toEqual(Array(3).fill([false, false]));
    expect(zaehler(d)).toBe('1 von 10');
  });

  // =========================================================================== AK-3
  it.each<[Art, string[], string, string, string]>([
    ['genres', GENRES, '10 von 10', '9 von 10', 'Lyrik'],
    ['tropes', flach(TROPES), '20 von 20', '19 von 20', 'Dark'],
  ])('[REQ-170/AK-3] %s: an der Grenze ist nichts Weiteres wählbar, nach dem Abwählen wieder', async (art, liste, voll, eins, weiterer) => {
    const max = art === 'genres' ? 10 : 20;
    const start = liste.slice(0, max - 1);
    const letzter = liste[max - 1];
    const b = buch({ [art]: start });
    const w = await welt(b);
    const d = await zeige(w, b.id, art);
    if (art === 'tropes') for (const n of ['Romanze', 'Ton']) await aufklappen(d, n);
    expect(zaehler(d)).toBe(eins);
    // der letzte erlaubte Eintrag geht noch
    await tippe(pille(d, letzter)[0]);
    expect(zaehler(d)).toBe(voll);
    await tippe(pille(d, weiterer)[0]);
    expect(zaehler(d)).toBe(voll);
    expect(gewaehlt(d)).not.toContain(weiterer);
    await tippe(pille(d, start[0])[0]);
    expect(zaehler(d)).toBe(eins);
    await tippe(pille(d, weiterer)[0]);
    expect(zaehler(d)).toBe(voll);
    await sichere(d);
    expect((await w.repo.get(b.id))![art]).toEqual([...start.slice(1), letzter, weiterer]);
  });

  it('[REQ-170/AK-3] Inhaltswarnungen: 21 gewählt, eine weitere geht („22 ausgewählt“)', async () => {
    const b = buch({ inhaltswarnungen: flach(WARNUNGEN).slice(0, 21) });
    const d = await zeige(await welt(b), b.id, 'inhaltswarnungen');
    expect(zaehler(d)).toBe('21 ausgewählt');
    await aufklappen(d, 'Tiere');
    await tippe(pille(d, 'Animal death')[0]);
    expect(zaehler(d)).toBe('22 ausgewählt');
    expect(gewaehlt(d)).toContain('Animal death');
  });

  // =========================================================================== AK-4
  it('[REQ-170/AK-4] „Sichern“ vorher blass und wirkungslos, danach Reihenfolge der Auswahl gespeichert, auch nach Neustart', async () => {
    const b = buch({ genres: ['Krimi', 'Drama'] });
    const w = await welt(b);
    const d = await zeige(w, b.id, 'genres');
    const blass = aussehen(knopf(d, 'Sichern'));
    const vorher = await w.repo.get(b.id);
    await sichere(d);
    expect(sichtbar(fenster('genres')), 'bleibt offen').toBe(true);
    expect(await w.repo.get(b.id)).toEqual(vorher);
    await tippe(pille(d, 'Fantasy')[0]);
    expect(aussehen(knopf(d, 'Sichern'))).not.toBe(blass);
    await tippe(pille(d, 'Belletristik')[0]);
    await tippe(pille(d, 'Krimi')[0]);
    await sichere(d);
    expect(fenster('genres')).toBeNull();
    const soll = ['Drama', 'Fantasy', 'Belletristik'];
    expect((await w.repo.get(b.id))!.genres).toEqual(soll);
    expect(detailPillen('genres').gefuellt).toEqual(soll);
    await details(w, b.id);
    expect(detailPillen('genres').gefuellt).toEqual(soll);
    expect(gewaehlt(await oeffneAuswahl('genres')).sort()).toEqual([...soll].sort());
  });

  it('[REQ-170/AK-4] alles abgewählt und gesichert: gestrichelte Pille, keine Genres gespeichert', async () => {
    const b = buch({ genres: ['Krimi'] });
    const w = await welt(b);
    const d = await zeige(w, b.id, 'genres');
    await tippe(pille(d, 'Krimi')[0]);
    await sichere(d);
    expect((await w.repo.get(b.id))!.genres ?? []).toEqual([]);
    expect(detailPillen('genres')).toEqual({ gefuellt: [], gestrichelt: ['+ Genres hinzufügen'] });
  });

  // =========================================================================== AK-5
  it.each(WEGE)('[REQ-170/AK-5] %s verwirft die Auswahl', async (weg) => {
    const b = buch({ genres: ['Krimi', 'Drama'] });
    const w = await welt(b);
    const d = await zeige(w, b.id, 'genres');
    await tippe(pille(d, 'Fantasy')[0]);
    await tippe(pille(d, 'Krimi')[0]);
    await schliesse(d, weg);
    expect(fenster('genres')).toBeNull();
    expect((await w.repo.get(b.id))!.genres).toEqual(['Krimi', 'Drama']);
    expect(detailPillen('genres').gefuellt).toEqual(['Krimi', 'Drama']);
    expect(gewaehlt(await oeffneAuswahl('genres')).sort()).toEqual(['Drama', 'Krimi']);
  });

  // =========================================================================== AK-6
  it('[REQ-170/AK-6] „Häufig genutzt“: höchstens sechs, meiste zuerst, Gleichstand A–Z, alle auch unter „Alle“', async () => {
    const mal = (g: string, n: number) => Array.from({ length: n }, () => buch({ genres: [g] }));
    const b = buch();
    const w = await welt(b, ...['Thriller', 'Klassiker', 'Horror', 'Fantasy', 'Belletristik'].flatMap((g) => mal(g, 1)), ...mal('Lyrik', 3), ...mal('Drama', 3), ...mal('Krimi', 5));
    const d = await zeige(w, b.id, 'genres');
    const soll = ['Krimi', 'Drama', 'Lyrik', 'Belletristik', 'Fantasy', 'Horror'];
    expect(namen(bereich(d, 'haeufig'))).toEqual(soll);
    expect(namen(bereich(d, 'alle'))).toEqual(GENRES);
  });

  // =========================================================================== AK-7
  it('[REQ-170/AK-7] nur der Abschnitt mit Gewähltem ist offen, leere fehlen, Antippen klappt um', async () => {
    const b = buch({ tropes: ['Dragons'] });
    const w = await welt(b);
    await katalogSetzen(w, 'tropes', (k) => ({ ...k, abschnitte: k.abschnitte.map((a) => (a.name === 'Ton' ? { ...a, eintraege: [] } : a)) }));
    const d = await zeige(w, b.id, 'tropes');
    expect(abschnitte(d).map(kopfText)).toEqual(['romanze · 20', 'fantasy', 'science-fiction · 16', 'horror · 10', 'thriller & krimi · 10', 'allgemein · 10']);
    expect(abschnitte(d).filter(offen).map(kopfText)).toEqual(['fantasy']);
    expect(gewaehlt(abschnitt(d, 'Fantasy')!)).toEqual(['Dragons']);
    expect(namen(abschnitt(d, 'Romanze')!)).toEqual([]);
    await tippe(kopf(abschnitt(d, 'Romanze')!));
    expect(kopfText(abschnitt(d, 'Romanze')!)).toBe('romanze');
    expect(namen(abschnitt(d, 'Romanze')!)).toHaveLength(20);
    await tippe(kopf(abschnitt(d, 'Fantasy')!));
    expect(kopfText(abschnitt(d, 'Fantasy')!)).toBe('fantasy · 15');
    expect(namen(abschnitt(d, 'Fantasy')!)).toEqual([]);
    expect(zaehler(d)).toBe('1 von 20');
  });

  // =========================================================================== AK-8
  it('[REQ-170/AK-8] A–Z sortiert innerhalb der Abschnitte, wird je Liste gemerkt, nochmal stellt die Vorlage her', async () => {
    const b = buch();
    const w = await welt(b);
    let d = await zeige(w, b.id, 'tropes');
    const az = () => d.querySelector<HTMLElement>('[data-auswahl-az]')!;
    await aufklappen(d, 'Ton');
    expect(gedrueckt(az())).toBe(false);
    const reihenfolge = () => abschnitte(d).map((a) => kopfText(a).replace(/ · \d+$/, ''));
    const vorher = reihenfolge();
    await tippe(az());
    const sortiert = ['Cozy', 'Dark', 'Fast paced', 'Funny', 'Slow paced', 'Spicy', 'Tearjerker'];
    expect(gedrueckt(az())).toBe(true);
    expect(namen(abschnitt(d, 'Ton')!)).toEqual(sortiert);
    expect(reihenfolge()).toEqual(vorher);
    // „✕“ ändert daran nichts: die Stellung gehört zur Liste, nicht zum Buch
    await schliesse(d);

    d = await zeige(w, b.id, 'genres');
    expect(gedrueckt(az())).toBe(false);
    expect(namen(bereich(d, 'alle'))).toEqual(GENRES);
    d = await zeige(w, b.id, 'tropes');
    expect(gedrueckt(az())).toBe(true);
    await aufklappen(d, 'Ton');
    expect(namen(abschnitt(d, 'Ton')!)).toEqual(sortiert);
    await tippe(az());
    expect(namen(abschnitt(d, 'Ton')!)).toEqual(TROPES.Ton.split(', '));
  });

  it('[REQ-170/AK-8] Genres A–Z: Umlaute und Sonderzeichen nach deutscher Sortierung', async () => {
    const b = buch();
    const w = await welt(b);
    await katalogSetzen(w, 'genres', (k) => ({ ...k, abschnitte: [{ ...k.abschnitte[0], eintraege: [...GENRES, 'Ägypten'] }] }));
    const d = await zeige(w, b.id, 'genres');
    expect(namen(bereich(d, 'alle')).at(-1)).toBe('Ägypten');
    await tippe(d.querySelector('[data-auswahl-az]'));
    const n = namen(bereich(d, 'alle'));
    expect(n.slice(0, 3)).toEqual(['Ägypten', 'Belletristik', 'Chick-Lit']);
    expect(n.slice(-2)).toEqual(['Young Adult', 'Zeitgenössisch']);
  });

  // =========================================================================== AK-9
  it.each(['SMALLTOWN', 'small-town', 'Small  Town'])('[REQ-170/AK-9] Suche „%s“: genau zwei Treffer als eine Liste, danach alles wieder da', async (text) => {
    const b = buch({ tropes: ['Dragons'] });
    const w = await welt(b);
    await katalogSetzen(w, 'tropes', (k) => ({ ...k, favoriten: ['Small town'] }));
    const d = await zeige(w, b.id, 'tropes');
    await tippeText(suchfeld(d), text);
    expect(namen(d)).toEqual(['Small town', 'Small town evil']);
    expect(namen(bereich(d, 'treffer'))).toEqual(['Small town', 'Small town evil']);
    expect(abschnitte(d)).toEqual([]);
    for (const n of ['favoriten', 'haeufig', 'alle'] as const) expect(sichtbar(bereich(d, n)), n).toBe(false);
    await tippe(pille(d, 'Small town evil')[0]);
    await tippeText(suchfeld(d), '');
    for (const n of ['favoriten', 'haeufig', 'alle'] as const) expect(sichtbar(bereich(d, n)), n).toBe(true);
    expect(abschnitte(d)).toHaveLength(7);
    expect(zaehler(d)).toBe('2 von 20');
    await sichere(d);
    expect((await w.repo.get(b.id))!.tropes).toEqual(['Dragons', 'Small town evil']);
  });

  // =========================================================================== AK-10
  it('[REQ-170/AK-10] Einträge außerhalb der Liste erscheinen gewählt am Ende bzw. in „Allgemein“', async () => {
    const b = buch({ genres: ['Romance'], tropes: ['Cowboy'], inhaltswarnungen: ['Clowns'] });
    const w = await welt(b);
    let d = await zeige(w, b.id, 'genres');
    expect(namen(bereich(d, 'alle'))).toEqual([...GENRES, 'Romance']);
    expect(gewaehlt(bereich(d, 'alle')!)).toEqual(['Romance']);
    await schliesse(d);
    for (const [art, name] of [['tropes', 'Cowboy'], ['inhaltswarnungen', 'Clowns']] as [Art, string][]) {
      d = await oeffneAuswahl(art);
      expect(offen(abschnitt(d, 'Allgemein')), art).toBe(true);
      expect(namen(abschnitt(d, 'Allgemein')!).at(-1)).toBe(name);
      expect(gewaehlt(bereich(d, 'alle')!)).toEqual([name]);
      await schliesse(d);
    }
  });

  it('[REQ-170/AK-10] Trope „War“ gesichert: Inhaltswarnung „War“ ist nicht gewählt', async () => {
    const b = buch();
    const w = await welt(b);
    let d = await zeige(w, b.id, 'tropes');
    await aufklappen(d, 'Allgemein');
    await tippe(pille(d, 'War')[0]);
    await sichere(d);
    d = await oeffneAuswahl('inhaltswarnungen');
    expect(zaehler(d)).toBe('0 ausgewählt');
    await aufklappen(d, 'Gewalt');
    expect(gedrueckt(pille(d, 'War')[0])).toBe(false);
    const g = (await w.repo.get(b.id))!;
    expect(g.tropes).toEqual(['War']);
    expect(g.inhaltswarnungen ?? []).toEqual([]);
  });

  it('[REQ-170/AK-4][REQ-170/AK-8] dauerhafter Speicher: gelöschte mitgelieferte Einträge, A–Z und Auswahl liest auch eine neue Instanz', async () => {
    vi.stubGlobal('indexedDB', new IDBFactory());
    vi.stubGlobal('IDBKeyRange', IDBKeyRange);
    localStorage.clear();
    const [buecher, einst] = [createBookRepository(), createEinstellungRepository()];
    const b = buch({ genres: ['Drama', 'Fantasy'], tropes: ['War'], inhaltswarnungen: ['Murder'] });
    await buecher.save(b);
    const k = standardKatalog('genres');
    const geaendert: Katalog = { abschnitte: [{ ...k.abschnitte[0], eintraege: ['Krimi', 'test'] }], favoriten: ['test'], az: true };
    await einst.speichern('katalogGenres', katalogAlsText(geaendert));
    expect(katalogAusText('genres', await createEinstellungRepository().lesen('katalogGenres'))).toEqual(geaendert);
    expect(katalogAusText('tropes', await createEinstellungRepository().lesen('katalogTropes'))).toEqual(standardKatalog('tropes'));
    expect(await createBookRepository().get(b.id)).toMatchObject({ genres: b.genres, tropes: b.tropes, inhaltswarnungen: b.inhaltswarnungen });
    localStorage.clear();
  });
});
