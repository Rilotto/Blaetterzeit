/**
 * Akzeptanztests REQ-174 – „Nichts, wovor zu warnen ist“ bei Inhaltswarnungen.
 * Abgeleitet aus dem REQ-Text; Kennungen laut sprints/sprint-18/plan-0.18.3.md (Schnittstellen-Absprache).
 * „Neustart“ = neue Ansicht auf denselben Speichern, einmal zusätzlich eine neue Speicherinstanz auf derselben IndexedDB.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import { katalogAusText, type Katalog } from '@/domain/katalog';
import { InMemoryEinstellungRepository, InMemoryListenRepository, InMemoryZitatRepository, createBookRepository } from '@/storage';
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
const ARTEN: Art[] = ['genres', 'tropes', 'inhaltswarnungen'];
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
const hinzuZeile = (d: HTMLElement) => {
  const z = d.querySelector<HTMLElement>('[data-auswahl-hinzufuegen]');
  return sichtbar(z) ? z : null;
};
/** Gibt `text` ins Suchfeld ein und tippt in der Zeile „‚…‘ hinzufügen“ auf „+“. */
async function hinzufuegen(d: HTMLElement, text: string) {
  await tippeText(suchfeld(d), text);
  const z = hinzuZeile(d);
  expect(z, `Zeile für ${text}`).not.toBeNull();
  await tippe(z!.tagName === 'BUTTON' ? z : z!.querySelector('button'));
  await warte(40);
}
const formular = (titel: string) => screen.findByRole('dialog', { name: titel }, W);

const TEXT = 'Nichts, wovor zu warnen ist';
const nichts = (d: HTMLElement) => d.querySelector<HTMLElement>('[data-keine-warnungen]')!;
const stand = async (w: Welt, id: string) => {
  const g = (await w.repo.get(id))!;
  return { warnungen: g.inhaltswarnungen ?? [], keine: g.keineWarnungen };
};

describe('REQ-174 Nichts, wovor zu warnen ist', () => {
  // =========================================================================== AK-1
  it('[REQ-174/AK-1] Knopf nur bei Inhaltswarnungen, direkt unter dem Suchfeld, beim Suchen ausgeblendet', async () => {
    const b = buch();
    await details(await welt(b), b.id);
    for (const art of ARTEN) {
      const d = await oeffneAuswahl(art);
      if (art === 'inhaltswarnungen') {
        expect(norm(nichts(d).textContent)).toBe(TEXT);
        expect(gedrueckt(nichts(d))).toBe(false);
        expect(suchfeld(d)!.compareDocumentPosition(nichts(d)) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(nichts(d).compareDocumentPosition(bereich(d, 'favoriten')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        await tippeText(suchfeld(d), 'war');
        expect(sichtbar(nichts(d))).toBe(false);
      } else {
        expect(nichts(d)).toBeNull();
        expect(norm(d.textContent)).not.toContain(TEXT);
      }
      await schliesse(d);
    }
  });

  // =========================================================================== AK-2
  it('[REQ-174/AK-2] Knopf und Warnungen schließen sich aus', async () => {
    const b = buch({ inhaltswarnungen: ['War', 'Murder'] });
    const d = await zeige(await welt(b), b.id, 'inhaltswarnungen');
    expect(zaehler(d)).toBe('2 ausgewählt');
    await tippe(nichts(d));
    expect([gedrueckt(nichts(d)), vollfarbig(nichts(d))]).toEqual([true, true]);
    expect(gewaehlt(d)).toEqual([]);
    expect(zaehler(d)).toBe('0 ausgewählt');
    await aufklappen(d, 'Gewalt');
    await tippe(pille(d, 'Violence')[0]);
    expect([gedrueckt(nichts(d)), vollfarbig(nichts(d))]).toEqual([false, false]);
    expect(gewaehlt(d)).toEqual(['Violence']);
    expect(zaehler(d)).toBe('1 ausgewählt');
  });

  it('[REQ-174/AK-2] auch eine neu angelegte Warnung hebt den Knopf auf', async () => {
    const b = buch();
    const w = await welt(b);
    const d = await zeige(w, b.id, 'inhaltswarnungen');
    await tippe(nichts(d));
    await hinzufuegen(d, 'Clowns');
    await tippe(knopf(await formular('Neue Warnung'), 'Hinzufügen'));
    await warte(60);
    expect(gedrueckt(nichts(d))).toBe(false);
    expect(gewaehlt(d)).toEqual(['Clowns']);
    await sichere(d);
    expect(await stand(w, b.id)).toEqual({ warnungen: ['Clowns'], keine: undefined });
  });

  // =========================================================================== AK-3
  it('[REQ-174/AK-3] nochmal angetippt und gesichert: aufgehoben, „+ Warnungen markieren“', async () => {
    const b = buch({ keineWarnungen: true });
    const w = await welt(b);
    const d = await zeige(w, b.id, 'inhaltswarnungen');
    expect(gedrueckt(nichts(d))).toBe(true);
    await tippe(nichts(d));
    expect(gedrueckt(nichts(d))).toBe(false);
    await sichere(d);
    expect(detailPillen('inhaltswarnungen')).toEqual({ gefuellt: [], gestrichelt: ['+ Warnungen markieren'] });
    expect(await stand(w, b.id)).toEqual({ warnungen: [], keine: undefined });
  });

  it('[REQ-174/AK-3] vorherige Warnungen kommen beim Aufheben nicht zurück', async () => {
    const b = buch({ inhaltswarnungen: ['War'] });
    const d = await zeige(await welt(b), b.id, 'inhaltswarnungen');
    await tippe(nichts(d));
    await tippe(nichts(d));
    expect(gewaehlt(d)).toEqual([]);
    expect(zaehler(d)).toBe('0 ausgewählt');
  });

  // =========================================================================== AK-4
  it('[REQ-174/AK-4] gesichert: nur „Keine Warnungen“, auch nach Neustart; „War“ nicht mehr gespeichert, Knopf wieder vollfarbig', async () => {
    const b = buch({ inhaltswarnungen: ['War'] });
    const w = await welt(b);
    const d = await zeige(w, b.id, 'inhaltswarnungen');
    await tippe(nichts(d));
    await sichere(d);
    expect(fenster('inhaltswarnungen')).toBeNull();
    const soll = { gefuellt: ['Keine Warnungen'], gestrichelt: [] };
    expect(detailPillen('inhaltswarnungen')).toEqual(soll);
    expect(await stand(w, b.id)).toEqual({ warnungen: [], keine: true });
    await details(w, b.id);
    expect(detailPillen('inhaltswarnungen')).toEqual(soll);
    const neu = await oeffneAuswahl('inhaltswarnungen');
    expect([gedrueckt(nichts(neu)), vollfarbig(nichts(neu))]).toEqual([true, true]);
    expect(zaehler(neu)).toBe('0 ausgewählt');
    // kein Eintrag der Liste
    expect(bereich(neu, 'haeufig')).toBeNull();
    expect(await alleNamen(w, 'inhaltswarnungen')).not.toContain('Keine Warnungen');
  });

  it('[REQ-174/AK-4] dauerhafter Speicher: eine neue Instanz liest die Angabe, Bücher ohne sie bleiben ohne', async () => {
    vi.stubGlobal('indexedDB', new IDBFactory());
    vi.stubGlobal('IDBKeyRange', IDBKeyRange);
    const [mit, ohne] = [buch({ keineWarnungen: true }), buch({ inhaltswarnungen: ['War'] })];
    const alt = createBookRepository();
    await alt.save(mit);
    await alt.save(ohne);
    const neu = createBookRepository();
    expect((await neu.get(mit.id))!.keineWarnungen).toBe(true);
    const o = (await neu.get(ohne.id))!;
    expect(o.keineWarnungen).toBeUndefined();
    expect(o.inhaltswarnungen).toEqual(['War']);
  });

  // =========================================================================== AK-5
  it('[REQ-174/AK-5] wieder eine Warnung: nur „Animal death“, auch nach Neustart', async () => {
    const b = buch({ keineWarnungen: true });
    const w = await welt(b);
    const d = await zeige(w, b.id, 'inhaltswarnungen');
    await aufklappen(d, 'Tiere');
    await tippe(pille(d, 'Animal death')[0]);
    await sichere(d);
    const soll = { gefuellt: ['Animal death'], gestrichelt: [] };
    expect(detailPillen('inhaltswarnungen')).toEqual(soll);
    expect(await stand(w, b.id)).toEqual({ warnungen: ['Animal death'], keine: undefined });
    await details(w, b.id);
    expect(detailPillen('inhaltswarnungen')).toEqual(soll);
  });

  // =========================================================================== AK-6
  it('[REQ-174/AK-6] „✕“ nach dem Antippen des Knopfs: das Buch hat weiterhin „War“', async () => {
    const b = buch({ inhaltswarnungen: ['War'] });
    const w = await welt(b);
    const d = await zeige(w, b.id, 'inhaltswarnungen');
    await tippe(nichts(d));
    await schliesse(d);
    expect(fenster('inhaltswarnungen')).toBeNull();
    expect(await stand(w, b.id)).toEqual({ warnungen: ['War'], keine: undefined });
    expect(detailPillen('inhaltswarnungen').gefuellt).toEqual(['War']);
  });
});
