/**
 * Akzeptanztests REQ-171 – Eigene Genres, Tropes, Inhaltswarnungen und Abschnitte anlegen, mit Duplikatsprüfung.
 * Abgeleitet aus dem REQ-Text; Kennungen laut sprints/sprint-18/plan-0.18.3.md (Schnittstellen-Absprache).
 * „Neustart“ = neue Ansicht auf denselben Speichern.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import { katalogAusText, type Katalog } from '@/domain/katalog';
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
const hinzuZeile = (d: HTMLElement) => {
  const z = d.querySelector<HTMLElement>('[data-auswahl-hinzufuegen]');
  return sichtbar(z) ? z : null;
};
/** Gibt `text` ins Suchfeld ein und tippt in der Zeile „… hinzufügen“ auf „+“. */
async function hinzufuegen(d: HTMLElement, text: string) {
  await tippeText(suchfeld(d), text);
  const z = hinzuZeile(d);
  expect(z, `Zeile für ${text}`).not.toBeNull();
  await tippe(z!.tagName === 'BUTTON' ? z : z!.querySelector('button'));
  await warte(40);
}
const formular = (titel: string) => screen.findByRole('dialog', { name: titel }, W);
const feld = (d: HTMLElement, name: string) => within(d).getByRole<HTMLInputElement>('textbox', { name });
const abschnittWahl = (d: HTMLElement) => [...d.querySelectorAll<HTMLElement>('button[data-abschnitt-wahl]')];
const wahl = (d: HTMLElement, name: string) => abschnittWahl(d).find((b) => norm(b.textContent) === name);
const gewaehlteAbschnitte = (d: HTMLElement) => abschnittWahl(d).filter(gedrueckt).map((b) => norm(b.textContent));
/** Zustand einer Schaltfläche, um „blass“ von „aktiv“ zu unterscheiden. */
const aussehen = (b: HTMLElement) => `${b.getAttribute('style')}|${(b as HTMLButtonElement).disabled}|${b.getAttribute('aria-disabled')}`;

const LANG40 = 'Abcdefghij'.repeat(4);
const NEU_TROPE = 'Neuer Trope';
/** Öffnet „Neuer Trope“ über das Suchfeld. */
async function neuerTrope(d: HTMLElement, name: string) {
  await hinzufuegen(d, name);
  return formular(NEU_TROPE);
}
const zu = (titel: string) => vi.waitFor(() => expect(screen.queryByRole('dialog', { name: titel })).toBeNull(), W);

describe('REQ-171 Eigene Einträge', () => {
  // =========================================================================== AK-1
  it('[REQ-171/AK-1] „ test “: Zeile zum Hinzufügen von „test“, „+“ legt an und wählt aus, kein weiteres Fenster', async () => {
    const b = buch({ genres: ['Krimi'] });
    const w = await welt(b);
    const d = await zeige(w, b.id, 'genres');
    await tippeText(suchfeld(d), ' test ');
    expect(norm(hinzuZeile(d)?.textContent)).toContain('„test“ hinzufügen');
    const dialoge = document.querySelectorAll('[role="dialog"]').length;
    await hinzufuegen(d, ' test ');
    expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(dialoge);
    expect(suchfeld(d)!.value).toBe('');
    expect(namen(bereich(d, 'alle')).at(-1)).toBe('test');
    expect(gewaehlt(d).sort()).toEqual(['Krimi', 'test']);
    expect(zaehler(d)).toBe('2 von 10');
    await sichere(d);
    expect((await w.repo.get(b.id))!.genres).toEqual(['Krimi', 'test']);
  });

  // =========================================================================== AK-2
  it.each<[Art, string, string]>([
    ['genres', 'science fiction', 'Science-Fiction'],
    ['genres', 'CHICKLIT', 'Chick-Lit'],
    ['genres', ' chick - lit ', 'Chick-Lit'],
    ['tropes', 'slow-burn', 'Slow burn'],
    ['tropes', 'hardscifi', 'Hard sci-fi'],
  ])('[REQ-171/AK-2] %s „%s“: vorhandener Eintrag „%s“ statt der Zeile', async (art, text, soll) => {
    const b = buch();
    const d = await zeige(await welt(b), b.id, art);
    await tippeText(suchfeld(d), text);
    expect(namen(d)).toEqual([soll]);
    expect(hinzuZeile(d)).toBeNull();
  });

  it('[REQ-171/AK-2] Teiltreffer „Slow“: beide Einträge und die Zeile', async () => {
    const b = buch();
    const d = await zeige(await welt(b), b.id, 'tropes');
    await tippeText(suchfeld(d), 'Slow');
    expect(namen(d).sort()).toEqual(['Slow burn', 'Slow paced']);
    expect(norm(hinzuZeile(d)?.textContent)).toContain('„Slow“ hinzufügen');
  });

  it('[REQ-171/AK-2] Listen getrennt geprüft und eigene Einträge zählen mit', async () => {
    const b = buch();
    const w = await welt(b);
    const d = await zeige(w, b.id, 'genres');
    // „Murder“ gibt es nur bei den Inhaltswarnungen
    await hinzufuegen(d, 'Murder');
    expect(gewaehlt(d)).toEqual(['Murder']);
    await tippeText(suchfeld(d), 'MUR-DER');
    expect(namen(d)).toEqual(['Murder']);
    expect(hinzuZeile(d)).toBeNull();
  });

  // =========================================================================== AK-3
  it('[REQ-171/AK-3] „Neuer Trope“ mit Name und Vorauswahl „Allgemein“, angelegt am Ende von „Romanze“', async () => {
    const b = buch();
    const w = await welt(b);
    const d = await zeige(w, b.id, 'tropes');
    const f = await neuerTrope(d, 'Bodyguard romance');
    expect(document.querySelector('[data-eintrag-fenster]')).not.toBeNull();
    expect(feld(f, 'Name').value).toBe('Bodyguard romance');
    expect(abschnittWahl(f).map((x) => norm(x.textContent))).toEqual(['Romanze', 'Ton', 'Fantasy', 'Science-Fiction', 'Horror', 'Thriller & Krimi', 'Allgemein']);
    expect(gewaehlteAbschnitte(f)).toEqual(['Allgemein']);
    await tippe(wahl(f, 'Romanze'));
    expect(gewaehlteAbschnitte(f)).toEqual(['Romanze']);
    await tippe(knopf(f, 'Hinzufügen'));
    await zu(NEU_TROPE);
    await warte(40);
    expect(suchfeld(d)!.value).toBe('');
    expect(offen(abschnitt(d, 'Romanze'))).toBe(true);
    expect(namen(abschnitt(d, 'Romanze')!).at(-1)).toBe('Bodyguard romance');
    expect(gewaehlt(d)).toEqual(['Bodyguard romance']);
    expect(zaehler(d)).toBe('1 von 20');
  });

  // =========================================================================== AK-4
  it('[REQ-171/AK-4] neuer Abschnitt „Western“ vor „Allgemein“ mit „Cowboy“, auch nach Neustart', async () => {
    const b = buch();
    const w = await welt(b);
    let d = await zeige(w, b.id, 'tropes');
    const f = await neuerTrope(d, 'Cowboy');
    await tippe(f.querySelector('[data-abschnitt-neu]'));
    expect(gewaehlteAbschnitte(f)).toEqual([]);
    await tippeText(feld(f, 'Name des neuen Abschnitts'), ' Western ');
    await tippe(knopf(f, 'Hinzufügen'));
    await zu(NEU_TROPE);
    await warte(40);
    const pruefe = () => {
      expect(abschnitte(d).map((a) => kopfText(a).replace(/ · \d+$/, '')).slice(-2)).toEqual(['western', 'allgemein']);
      expect(offen(abschnitt(d, 'Western'))).toBe(true);
      expect(namen(abschnitt(d, 'Western')!)).toEqual(['Cowboy']);
      expect(gewaehlt(d)).toEqual(['Cowboy']);
    };
    pruefe();
    await sichere(d);
    d = await zeige(w, b.id, 'tropes');
    pruefe();
  });

  // =========================================================================== AK-5
  it.each([
    ['Name „slow burn“', 'slow burn', null],
    ['Name „SLOWBURN“', 'SLOWBURN', null],
    ['Abschnitt „ALLGEMEIN“', 'Cowboy', 'ALLGEMEIN'],
    ['Abschnitt „science fiction“', 'Cowboy', 'science fiction'],
  ] as [string, string, string | null][])('[REQ-171/AK-5] %s: „Gibt es schon“, Fenster bleibt offen, nichts angelegt', async (_n, name, neuerAbschnitt) => {
    const b = buch();
    const w = await welt(b);
    const d = await zeige(w, b.id, 'tropes');
    const vorher = await katalog(w, 'tropes');
    const f = await neuerTrope(d, 'Cowboy');
    expect(norm(f.textContent)).not.toContain('Gibt es schon');
    await tippeText(feld(f, 'Name'), name);
    if (neuerAbschnitt) {
      await tippe(f.querySelector('[data-abschnitt-neu]'));
      await tippeText(feld(f, 'Name des neuen Abschnitts'), neuerAbschnitt);
    }
    await tippe(knopf(f, 'Hinzufügen'));
    await warte(60);
    expect(norm(f.textContent).match(/Gibt es schon/g)).toHaveLength(1);
    expect(sichtbar(screen.queryByRole('dialog', { name: NEU_TROPE }))).toBe(true);
    // am betroffenen Feld: nach dem Namensfeld und vor bzw. nach der Abschnittswahl
    const meldung = [...f.querySelectorAll('*')].filter((e) => norm(e.textContent) === 'Gibt es schon').at(-1)!;
    const nachWahl = Boolean(abschnittWahl(f)[0].compareDocumentPosition(meldung) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(nachWahl).toBe(neuerAbschnitt !== null);
    expect(await katalog(w, 'tropes')).toEqual(vorher);
    expect(zaehler(d)).toBe('0 von 20');
  });

  // =========================================================================== AK-6
  it('[REQ-171/AK-6] „Allgemein“ erscheint bei Inhaltswarnungen erst mit „Clowns“', async () => {
    const b = buch();
    const w = await welt(b);
    let d = await zeige(w, b.id, 'inhaltswarnungen');
    expect(abschnitt(d, 'Allgemein')).toBeUndefined();
    await hinzufuegen(d, 'Clowns');
    const f = await formular('Neue Warnung');
    expect(gewaehlteAbschnitte(f)).toEqual(['Allgemein']);
    await tippe(knopf(f, 'Hinzufügen'));
    await zu('Neue Warnung');
    await warte(40);
    expect(namen(abschnitt(d, 'Allgemein')!)).toEqual(['Clowns']);
    expect(gewaehlt(d)).toEqual(['Clowns']);
    expect(zaehler(d)).toBe('1 ausgewählt');
    d = await zeige(w, b.id, 'inhaltswarnungen');
    expect(kopfText(abschnitt(d, 'Allgemein')!)).toBe('allgemein · 1');
  });

  // =========================================================================== AK-7
  it('[REQ-171/AK-7] ohne „Sichern“ bleibt „test“ in der Liste, aber nicht beim Buch', async () => {
    const b = buch({ genres: ['Krimi'] });
    const w = await welt(b);
    let d = await zeige(w, b.id, 'genres');
    await hinzufuegen(d, 'test');
    await schliesse(d);
    expect(fenster('genres')).toBeNull();
    d = await oeffneAuswahl('genres');
    const pruefe = async () => {
      expect(namen(bereich(d, 'alle')).at(-1)).toBe('test');
      expect(gewaehlt(d)).toEqual(['Krimi']);
      expect((await w.repo.get(b.id))!.genres).toEqual(['Krimi']);
    };
    await pruefe();
    d = await zeige(w, b.id, 'genres');
    await pruefe();
  });

  // =========================================================================== AK-8
  it('[REQ-171/AK-8] Grenze erreicht: „test“ angelegt, aber nicht ausgewählt', async () => {
    const zehn = 'Romanze, Romantasy, Fantasy, Krimi, Horror, Gothic, Drama, Lyrik, Sachbuch, Ratgeber'.split(', ');
    const b = buch({ genres: zehn });
    const d = await zeige(await welt(b), b.id, 'genres');
    expect(zaehler(d)).toBe('10 von 10');
    await hinzufuegen(d, 'test');
    expect(namen(bereich(d, 'alle')).at(-1)).toBe('test');
    expect(gewaehlt(d)).not.toContain('test');
    expect(zaehler(d)).toBe('10 von 10');
  });

  it('[REQ-171/AK-8] Grenzfall 9 gewählt: der neue Eintrag wird noch ausgewählt', async () => {
    const neun = 'Romanze, Romantasy, Fantasy, Krimi, Horror, Gothic, Drama, Lyrik, Sachbuch'.split(', ');
    const b = buch({ genres: neun });
    const d = await zeige(await welt(b), b.id, 'genres');
    await hinzufuegen(d, 'test');
    expect(gewaehlt(d)).toContain('test');
    expect(zaehler(d)).toBe('10 von 10');
  });

  // =========================================================================== AK-9
  it('[REQ-171/AK-9] Suchfeld: 40 Zeichen gehen, 41 ergeben keinen längeren Namen, nur Leerzeichen keine Zeile', async () => {
    const b = buch();
    const w = await welt(b);
    const d = await zeige(w, b.id, 'genres');
    await tippeText(suchfeld(d), '   ');
    expect(hinzuZeile(d)).toBeNull();
    await tippeText(suchfeld(d), `${LANG40}X`);
    const z = hinzuZeile(d);
    if (z) await tippe(z.tagName === 'BUTTON' ? z : z.querySelector('button'));
    await warte(40);
    expect((await alleNamen(w, 'genres')).filter((n) => n.length > 40)).toEqual([]);
    expect(namen(d).filter((n) => n.length > 40)).toEqual([]);
    if (!(await alleNamen(w, 'genres')).includes(LANG40)) await hinzufuegen(d, LANG40);
    expect(await alleNamen(w, 'genres')).toContain(LANG40);
  });

  it('[REQ-171/AK-9] „Neuer Trope“: 41 Zeichen in beiden Feldern ergeben keine längeren Namen', async () => {
    const b = buch();
    const w = await welt(b);
    const d = await zeige(w, b.id, 'tropes');
    const f = await neuerTrope(d, 'Cowboy');
    await tippeText(feld(f, 'Name'), `${LANG40}X`);
    await tippe(f.querySelector('[data-abschnitt-neu]'));
    await tippeText(feld(f, 'Name des neuen Abschnitts'), `${LANG40}Y`);
    await tippe(knopf(f, 'Hinzufügen'));
    await warte(60);
    const k = await katalog(w, 'tropes');
    expect(k.abschnitte.flatMap((a) => [a.name, ...a.eintraege]).filter((n) => n.length > 40)).toEqual([]);
  });

  it.each(['Name', 'Name des neuen Abschnitts'])('[REQ-171/AK-9] Feld „%s“ nur mit Leerzeichen: „Hinzufügen“ blass und wirkungslos', async (welches) => {
    const b = buch();
    const w = await welt(b);
    const d = await zeige(w, b.id, 'tropes');
    const vorher = await katalog(w, 'tropes');
    const f = await neuerTrope(d, 'Cowboy');
    const aktiv = aussehen(knopf(f, 'Hinzufügen'));
    if (welches !== 'Name') await tippe(f.querySelector('[data-abschnitt-neu]'));
    await tippeText(feld(f, welches), '   ');
    expect(aussehen(knopf(f, 'Hinzufügen'))).not.toBe(aktiv);
    await tippe(knopf(f, 'Hinzufügen'));
    await warte(60);
    expect(sichtbar(screen.queryByRole('dialog', { name: NEU_TROPE }))).toBe(true);
    expect(await katalog(w, 'tropes')).toEqual(vorher);
  });

  // =========================================================================== AK-10
  it.each(WEGE)('[REQ-171/AK-10] %s schließt nur „Neuer Trope“, nichts angelegt, „Dragons“ bleibt gewählt', async (weg) => {
    const b = buch();
    const w = await welt(b);
    const d = await zeige(w, b.id, 'tropes');
    await aufklappen(d, 'Fantasy');
    await tippe(pille(d, 'Dragons')[0]);
    const vorher = await katalog(w, 'tropes');
    const f = await neuerTrope(d, 'Cowboy');
    await schliesse(f, weg);
    await zu(NEU_TROPE);
    expect(await katalog(w, 'tropes')).toEqual(vorher);
    const a = auswahl('tropes');
    expect(zaehler(a)).toBe('1 von 20');
    await tippeText(suchfeld(a), '');
    expect(gewaehlt(a)).toEqual(['Dragons']);
    await sichere(a);
    expect((await w.repo.get(b.id))!.tropes).toEqual(['Dragons']);
  });
});
