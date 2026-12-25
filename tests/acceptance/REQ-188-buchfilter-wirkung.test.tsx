/**
 * Akzeptanztests REQ-188 – Buchfilter: Zusammenwirken, aktive Filter, Ergebnis und Dauer.
 * Abgeleitet aus dem REQ-Text; Kennungen laut sprints/sprint-18/plan-0.18.7.md (Schnittstellen-Absprache).
 * Ganze App auf dem Standardspeicher (fake-indexeddb, localStorage); „Neustart“ = Module neu laden, derselbe Speicher.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import { APP_VERSION } from '@/plattform/version';
import { rubrikFarbe } from '@/theme';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('IDBKeyRange', IDBKeyRange);
  localStorage.clear();
  localStorage.setItem('blaetterzeit.einstellung.zuletztGeseheneVersion', APP_VERSION);
});
afterEach(async () => {
  cleanup();
  // verspätetes popstate eines geschlossenen Fensters abwarten
  await new Promise((r) => setTimeout(r, 50));
  vi.unstubAllGlobals();
  localStorage.clear();
});

const W = { timeout: 4000 };
const norm = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim();
const q = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const qa = (s: string, r: ParentNode = document) => Array.from(r.querySelectorAll<HTMLElement>(s));
const wird = (f: () => unknown, soll: unknown) => vi.waitFor(() => expect(f()).toEqual(soll), W);
async function warte(ms = 40) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}
async function tippe(el: Element | null | undefined) {
  expect(el, 'Element zum Antippen').toBeTruthy();
  await act(async () => {
    fireEvent.click(el!);
    await new Promise((r) => setTimeout(r, 20));
  });
}
async function eingeben(feld: Element | null, wert: string) {
  expect(feld, 'Eingabefeld').not.toBeNull();
  await act(async () => {
    fireEvent.change(feld!, { target: { value: wert } });
    await new Promise((r) => setTimeout(r, 10));
  });
}

const buch = (titel: string, f: Partial<Buch> = {}): Buch => ({ id: crypto.randomUUID(), titel, status: 'ungelesen', ...f });
const tb: Partial<Buch> = { format: 'print', unterformat: 'taschenbuch' };

/** Startet die ganze App (neu) auf dem bestehenden Speicher, vorher werden `buecher` gespeichert. */
async function starte(buecher: Buch[] = [], vorher?: (st: typeof import('@/storage')) => Promise<void>) {
  vi.resetModules();
  const st = await import('@/storage');
  const repo = st.createBookRepository();
  for (const b of buecher) await repo.save(b);
  await vorher?.(st);
  const App = (await import('@/App')).default as unknown as ComponentType;
  render(<App />);
  await screen.findByRole('navigation', { name: 'Hauptnavigation' }, W);
  await vi.waitFor(() => expect(q('[data-startseite]')).not.toBeNull(), W);
  await warte();
  return repo;
}
async function menue(name: string) {
  await tippe(within(screen.getByRole('navigation', { name: 'Hauptnavigation' })).getByRole('button', { name }));
  await warte();
}
type Uebersicht = 'alle' | 'noch_zu_lesen' | 'gerade_am_lesen' | 'wunschliste';
const PILLE: Record<Uebersicht, string> = { alle: 'Alle', noch_zu_lesen: 'Noch zu lesen', gerade_am_lesen: 'Gerade am Lesen', wunschliste: 'Wunschliste' };
const uebersicht = () => q('[data-uebersicht]');
/** Tippt auf die Pille der Filterleiste und wartet auf die Übersicht. „Noch zu lesen“ öffnet aus der Seite „Bücher“ nur über „Alle“. */
async function pille(u: Uebersicht) {
  const leiste = () => within(screen.getByRole('group', { name: 'Filter' }));
  if (!uebersicht()) await tippe(leiste().getByRole('button', { name: 'Alle' }));
  await tippe(leiste().getByRole('button', { name: PILLE[u] }));
  await vi.waitFor(() => {
    expect(uebersicht()?.getAttribute('data-uebersicht')).toBe(u);
    expect(uebersicht()!.getAttribute('data-ansicht')).toMatch(/^(raster|liste)$/);
  }, W);
  await warte();
}
async function oeffneUebersicht(u: Uebersicht) {
  await menue('Bücher');
  await pille(u);
}
const titelIn = (el: ParentNode | null) => (el ? qa('li [data-buchtitel]', el).map((t) => norm(t.textContent)) : undefined);
const titel = () => titelIn(uebersicht());
const zahl = () => norm(q('[data-buecherzahl]', uebersicht()!)?.textContent);
const suchfeld = () => q<HTMLInputElement>('[data-suchfeld]', uebersicht()!)!;

// ---------------------------------------------------------------- Trichter und Blatt „Filter“
type Abschnitt = 'status' | 'genres' | 'tropes' | 'format' | 'sterne' | 'weitere' | 'warnungen' | 'seiten' | 'beendet' | 'autor' | 'erschienen' | 'verlag' | 'sonderausgabe';
const UNTER: Abschnitt[] = ['warnungen', 'seiten', 'beendet', 'autor', 'erschienen', 'verlag', 'sonderausgabe'];
const trichter = () => q('[data-filter-trichter]');
const anzahl = () => Number(trichter()?.getAttribute('data-anzahl') || 0);
const blatt = () => q('[data-blatt-filter]');
const abschnitt = (id: Abschnitt) => q(`[data-filter-abschnitt="${id}"]`, blatt()!);
const kopf = (id: Abschnitt) => q('button', abschnitt(id)!)!;
const offen = (id: Abschnitt) => kopf(id).getAttribute('aria-expanded') === 'true';
async function oeffneBlatt() {
  await tippe(trichter());
  await vi.waitFor(() => expect(blatt()).not.toBeNull(), W);
  await warte();
}
async function aufklappen(id: Abschnitt) {
  if (UNTER.includes(id) && !offen('weitere')) await tippe(kopf('weitere'));
  await vi.waitFor(() => expect(abschnitt(id), `Abschnitt ${id}`).not.toBeNull(), W);
  if (!offen(id)) await tippe(kopf(id));
  expect(offen(id), `${id} aufgeklappt`).toBe(true);
}
const wert = (id: Abschnitt, w: string) => q(`[data-filter-wert="${CSS.escape(w)}"]`, abschnitt(id)!);
/** Wählt einen Wert an oder ab. */
async function waehle(id: Abschnitt, w: string) {
  await aufklappen(id);
  await tippe(wert(id, w));
}
const seitenfeld = (s: 'von' | 'bis') => q<HTMLInputElement>(`input[data-filter-seiten="${s}"]`, blatt()!)!;
async function seiten(von: string | undefined, bis: string | undefined) {
  await aufklappen('seiten');
  if (von !== undefined) await eingeben(seitenfeld('von'), von);
  if (bis !== undefined) await eingeben(seitenfeld('bis'), bis);
}
async function anwenden() {
  await tippe(q('[data-filter-anwenden]', blatt()!));
  await vi.waitFor(() => expect(blatt()).toBeNull(), W);
  await warte();
}
/** Öffnet das Blatt, wählt die Werte und übernimmt sie. */
async function filtere(...werte: [Abschnitt, string][]) {
  await oeffneBlatt();
  for (const [id, w] of werte) await waehle(id, w);
  await anwenden();
}
/** Texte der aktiven Filter unter der Suche, ohne „✕“. */
const aktive = () => qa('[data-aktive-filter] [data-filter-pille]').map((p) => norm(norm(p.textContent).replace(/[✕×✖]/g, '')));

const details = () => screen.queryByRole('region', { name: 'Buchdetails' });
const hinweis = () => (q('[data-filter-hinweis]') ? norm(q('[data-filter-hinweis]')!.textContent) : null);
const leer = () => q('[data-filter-leer]');
const LEER = 'Kein Buch passt zu deinen Filtern';
const LEER_WUNSCH = 'Du hast aktuell keine Bücher auf deiner Wunschliste';
const F = { genres: ['Fantasy'] };
const K = { genres: ['Krimi'] };

describe('REQ-188 Zusammenwirken', () => {
  it('[REQ-188/AK-1] Genre „Fantasy“ oder „Krimi“, und Taschenbuch: genau „A“ und „B“', async () => {
    await starte([buch('A', { ...F, ...tb }), buch('B', { ...K, ...tb }), buch('C', { ...F, format: 'print', unterformat: 'hardcover' }), buch('D', tb)]);
    await oeffneUebersicht('alle');
    await filtere(['genres', 'Fantasy'], ['genres', 'Krimi'], ['format', 'taschenbuch']);
    expect([titel(), zahl(), anzahl()]).toEqual([['A', 'B'], '2 Bücher', 3]);
  });

  it('[REQ-188/AK-2] zwei Tropes: nur das Buch mit beiden; mit einem Trope beide Bücher', async () => {
    await starte([buch('A', { tropes: ['Dragons', 'Slow burn'] }), buch('B', { tropes: ['Dragons'] }), buch('C')]);
    await oeffneUebersicht('alle');
    await filtere(['tropes', 'Dragons']);
    expect(titel()).toEqual(['A', 'B']);
    await filtere(['tropes', 'Slow burn']);
    expect(titel()).toEqual(['A']);
  });

  it.each([
    ['status', 'gelesen', { status: 'gelesen' }, { status: 'am_lesen' }],
    ['format', 'ebook', { format: 'ebook' }, { format: 'hoerbuch' }],
    ['sterne', '4', { bewertungen: { sterne: 4 } }, { bewertungen: { sterne: 5 } }],
    ['beendet', '2026', { beendetAm: '2026-01-01' }, { beendetAm: '2025-12-31' }],
    ['autor', 'Adler, Zora', { vorname: 'Zora', nachname: 'Adler' }, { vorname: 'Anna', nachname: 'Adler' }],
    ['erschienen', '2019', { erscheinungsjahr: 2019 }, { erscheinungsjahr: 2020 }],
    ['verlag', 'Nordlicht', { verlag: 'Nordlicht' }, { verlag: 'Südwind' }],
    ['sonderausgabe', 'farbschnitt', { format: 'print', sonderausgabe: 'farbschnitt' }, { format: 'print', sonderausgabe: 'erstausgabe' }],
  ] as [Abschnitt, string, Partial<Buch>, Partial<Buch>][])('[REQ-188/AK-3] %s „%s“: nur das passende Buch', async (id, w, passt, passtNicht) => {
    await starte([buch('Passt', passt), buch('Passt nicht', passtNicht), buch('Ohne Angabe')]);
    await oeffneUebersicht('alle');
    await filtere([id, w]);
    expect(titel()).toEqual(['Passt']);
  });

  it('[REQ-188/AK-3] Seitenzahl ab 200: nur das passende Buch, ohne Angabe passt nicht', async () => {
    await starte([buch('Passt', { seitenanzahl: 200 }), buch('Passt nicht', { seitenanzahl: 199 }), buch('Ohne Angabe')]);
    await oeffneUebersicht('alle');
    await oeffneBlatt();
    await seiten('200', undefined);
    await anwenden();
    expect(titel()).toEqual(['Passt']);
  });
});

describe('REQ-188 Inhaltswarnungen ausschließen', () => {
  const vier = () => [
    buch('A', { inhaltswarnungen: ['Animal death', 'War'] }),
    buch('B', { inhaltswarnungen: ['War'] }),
    buch('C'),
    buch('D', { keineWarnungen: true }),
  ];

  it('[REQ-188/AK-4] „A“ verschwindet; „1 davon ohne Angabe zu Inhaltswarnungen“ direkt unter der Anzahlzeile', async () => {
    await starte(vier());
    await oeffneUebersicht('alle');
    expect(hinweis()).toBeNull();
    await filtere(['warnungen', 'Animal death']);
    expect([titel(), zahl(), hinweis()]).toEqual([['B', 'C', 'D'], '3 Bücher', '1 davon ohne Angabe zu Inhaltswarnungen']);
    const folgt = (a: Node, b: Node) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    const h = q('[data-filter-hinweis]')!;
    expect(folgt(q('[data-sortierknopf]')!, h)).toBe(true);
    expect(folgt(h, q('ul[data-buecher]')!)).toBe(true);
  });

  it('[REQ-188/AK-4] Hinweis zählt nur angezeigte Bücher: mit Suche „B“ fehlt er, mit zweien „2 davon …“', async () => {
    await starte([...vier(), buch('C zwei', { inhaltswarnungen: [] })]);
    await oeffneUebersicht('alle');
    await filtere(['warnungen', 'Animal death']);
    expect(hinweis()).toBe('2 davon ohne Angabe zu Inhaltswarnungen');
    await eingeben(suchfeld(), 'B');
    expect([titel(), hinweis()]).toEqual([['B'], null]);
    await eingeben(suchfeld(), 'zwei');
    expect([titel(), hinweis()]).toEqual([['C zwei'], '1 davon ohne Angabe zu Inhaltswarnungen']);
  });

  it('[REQ-188/AK-4] ohne ausgeschlossene Warnung kein Hinweis, auch bei anderem aktivem Filter; nach Entfernen verschwindet er', async () => {
    await starte([buch('A', { ...F, inhaltswarnungen: ['Animal death'] }), buch('C', F)]);
    await oeffneUebersicht('alle');
    await filtere(['genres', 'Fantasy']);
    expect([titel(), hinweis()]).toEqual([['A', 'C'], null]);
    await filtere(['warnungen', 'Animal death']);
    expect([titel(), hinweis()]).toEqual([['C'], '1 davon ohne Angabe zu Inhaltswarnungen']);
    await tippe(qa('[data-filter-pille]').find((p) => p.textContent?.includes('Animal death')));
    expect([titel(), hinweis()]).toEqual([['A', 'C'], null]);
  });

  it('[REQ-188/AK-4] zwei Warnungen: eine davon im Buch genügt zum Ausblenden', async () => {
    await starte([...vier(), buch('E', { inhaltswarnungen: ['Violence'] })]);
    await oeffneUebersicht('alle');
    await filtere(['warnungen', 'Animal death'], ['warnungen', 'War']);
    expect([titel(), anzahl()]).toEqual([['C', 'D', 'E'], 2]);
  });
});

describe('REQ-188 Geltung und Dauer', () => {
  const bestand = () => [buch('F ungelesen', F), buch('F gelesen', { ...F, status: 'gelesen' }), buch('K ungelesen', K), buch('F Wunsch', { ...F, status: 'wunschliste' }), buch('K Wunsch', { ...K, status: 'wunschliste' })];

  it('[REQ-188/AK-5] bleibt über Pille, Buchdetails und Reiter „Start“; „Noch zu lesen“ zeigt nur ungelesene Fantasy', async () => {
    await starte(bestand());
    await oeffneUebersicht('alle');
    await filtere(['genres', 'Fantasy']);
    await pille('noch_zu_lesen');
    expect([aktive(), titel()]).toEqual([['Fantasy'], ['F ungelesen']]);
    await tippe(q('[data-buchtitel]', uebersicht()!));
    await vi.waitFor(() => expect(details()).not.toBeNull(), W);
    await warte();
    await tippe(within(details()!).getByRole('button', { name: 'Zurück' }));
    await wird(titel, ['F ungelesen']);
    expect([aktive(), anzahl()]).toEqual([['Fantasy'], 1]);
    await menue('Start');
    await oeffneUebersicht('wunschliste');
    await wird(titel, ['F Wunsch']);
    expect([aktive(), anzahl()]).toEqual([['Fantasy'], 1]);
    // über „Für dich“ und die übrigen Reiter ebenso
    await tippe(q('[data-filter="fuer_dich"]'));
    for (const r of ['Bibliothek', 'Statistik', 'Profil']) await menue(r);
    await oeffneUebersicht('alle');
    await wird(titel, ['F gelesen', 'F ungelesen', 'F Wunsch']);
  });

  it('[REQ-188/AK-5] gilt auch, wenn die Wunschliste über „Alle ansehen ›“ der Startseite geöffnet wird; der Bereich dort bleibt ungefiltert', async () => {
    await starte(bestand());
    await oeffneUebersicht('alle');
    await filtere(['genres', 'Fantasy']);
    await menue('Start');
    await vi.waitFor(() => expect(titelIn(q('[data-start-abschnitt="wunschliste"]'))?.sort()).toEqual(['F Wunsch', 'K Wunsch']), W);
    await tippe(q('[data-wunschliste-alle]'));
    await wird(titel, ['F Wunsch']);
    expect(aktive()).toEqual(['Fantasy']);
  });

  it('[REQ-188/AK-6] nach Neustart kein Filter aktiv, „Alle“ zeigt alle Bücher; nichts gespeichert', async () => {
    await starte(bestand());
    await oeffneUebersicht('alle');
    const stand = () => JSON.stringify(Object.entries({ ...localStorage }).sort());
    const vorher = stand();
    await filtere(['genres', 'Fantasy'], ['status', 'gelesen']);
    expect(titel()).toEqual(['F gelesen']);
    expect(stand(), 'Einstellungen unverändert').toBe(vorher);
    cleanup();
    await starte();
    await oeffneUebersicht('alle');
    await vi.waitFor(() => expect(titel()).toHaveLength(5), W);
    expect([aktive(), anzahl()]).toEqual([[], 0]);
  });

  it('[REQ-188/AK-7] „Für dich“, geöffnete Liste und „Gelesen <Jahr>“ zeigen dieselben Bücher wie ohne Filter', async () => {
    const jahr = new Date().getFullYear();
    const f = buch('F gelesen', { ...F, status: 'gelesen', beendetAm: `${jahr}-01-01` });
    const k = buch('K gelesen', { ...K, status: 'gelesen', beendetAm: `${jahr}-01-01` });
    const l = { id: crypto.randomUUID(), art: 'sammlung' as const, name: 'Lieblinge' };
    await starte([f, k, buch('F neu', F), buch('K neu', K)], async (st) => {
      const listen = st.createListenRepository();
      await listen.listeSpeichern(l);
      for (const b of [f, k]) await listen.zuordnen({ listeId: l.id, buchId: b.id });
      await st.createProfilRepository().jahreszielSpeichern(jahr, 20);
    });
    await oeffneUebersicht('alle');
    await filtere(['genres', 'Fantasy']);
    expect(titel()).toEqual(['F gelesen', 'F neu']);
    await tippe(q('[data-filter="fuer_dich"]'));
    await vi.waitFor(() => expect(q('[data-seite="buecher"]')).not.toBeNull(), W);
    const sortiert = (s: string) => titelIn(q(s))?.sort();
    await wird(() => sortiert('[data-abschnitt="noch-zu-lesen"]'), ['F neu', 'K neu']);
    expect(sortiert('[data-abschnitt="alle-buecher"]')).toEqual(['F gelesen', 'F neu', 'K gelesen', 'K neu']);
    expect(aktive()).toEqual([]);
    await tippe(q(`[data-listeneintrag="${l.id}"]`));
    await wird(() => sortiert('[data-geoeffnete-liste]'), ['F gelesen', 'K gelesen']);
    expect(q('[data-aktive-filter]')).toBeNull();
    await menue('Start');
    await tippe(q('[data-jahresziel-text]'));
    await wird(() => sortiert('[data-gelesen-uebersicht]'), ['F gelesen', 'K gelesen']);
    expect(q('[data-aktive-filter]')).toBeNull();
  });

  it('[REQ-188/AK-8] Wunschliste: Suche, Anzahl, Sortierung „A–Z“ und beide Ansichten wirken auf das Ergebnis', async () => {
    const w = (t: string, g: Partial<Buch>, tag: number) => buch(t, { ...g, status: 'wunschliste', wunschlisteSeit: new Date(2026, 0, tag).toISOString() });
    await starte([w('Rabenherz', F, 3), w('Glasherz', F, 1), w('Rabenzeit', K, 2)]);
    await oeffneUebersicht('wunschliste');
    await filtere(['genres', 'Fantasy']);
    expect([titel(), zahl()]).toEqual([['Rabenherz', 'Glasherz'], '2 Bücher']);
    await eingeben(suchfeld(), 'raben');
    expect([titel(), zahl()]).toEqual([['Rabenherz'], '1 Buch']);
    await eingeben(suchfeld(), '');
    await tippe(q('[data-sortierknopf]', uebersicht()!));
    for (const a of ['liste', 'raster']) {
      await tippe(q(`[data-ansicht-wahl="${a}"]`, uebersicht()!));
      await vi.waitFor(() => expect(uebersicht()).toHaveAttribute('data-ansicht', a), W);
      expect([titel(), zahl()], a).toEqual([['Glasherz', 'Rabenherz'], '2 Bücher']);
    }
  });
});

describe('REQ-188 Anzeige der aktiven Filter', () => {
  it('[REQ-188/AK-9] Plakette „3“, Rahmen und Symbol Primär; ohne Filter weder Plakette noch Primär', async () => {
    await starte([buch('A', { ...F, seitenanzahl: 300 }), buch('B', { ...K, seitenanzahl: 300 })]);
    await oeffneUebersicht('alle');
    const primaer = rubrikFarbe('primaer');
    const symbolstile = () => qa('*', trichter()!).map((e) => e.getAttribute('style') ?? '').join(';') + qa('*', trichter()!).map((e) => `${e.getAttribute('stroke')}${e.getAttribute('fill')}`).join(';');
    const rahmen = () => (trichter()!.getAttribute('style') ?? '').split(';').filter((d) => /^\s*border(?!-radius)/.test(d)).join(';');
    expect(norm(trichter()!.textContent)).toBe('');
    expect(`${trichter()!.getAttribute('style')}${symbolstile()}`).not.toContain(primaer);
    await oeffneBlatt();
    await waehle('genres', 'Fantasy');
    await waehle('genres', 'Krimi');
    await seiten('200', '400');
    await anwenden();
    expect(anzahl()).toBe(3);
    expect(norm(trichter()!.textContent)).toBe('3');
    expect(rahmen()).toContain(primaer);
    expect(`${trichter()!.style.color}${symbolstile()}`).toContain(primaer);
  });

  const zehn = () =>
    buch('A', { ...F, ...tb, tropes: ['Dragons'], bewertungen: { sterne: 5 }, seitenanzahl: 300, beendetAm: '2026-02-01', erscheinungsjahr: 2019, status: 'gelesen', vorname: 'Zora', nachname: 'Adler', verlag: 'Nordlicht', sonderausgabe: 'farbschnitt' });

  it('[REQ-188/AK-10] Pillentexte, je mit „✕“ und „Filter … entfernen“, umbrechend und nicht abgeschnitten, unter der Suche', async () => {
    await starte([zehn(), buch('B', { inhaltswarnungen: ['Animal death'], bewertungen: { sterne: 1 } })]);
    await oeffneUebersicht('alle');
    await oeffneBlatt();
    for (const [id, w] of [['genres', 'Fantasy'], ['sterne', '5'], ['sterne', '1'], ['warnungen', 'Animal death'], ['beendet', '2026'], ['erschienen', '2019']] as [Abschnitt, string][]) await waehle(id, w);
    await seiten('200', '400');
    await anwenden();
    const soll = ['Fantasy', '5 Sterne', '1 Stern', 'Ohne: Animal death', '200–400 Seiten', 'Beendet 2026', 'Erschienen 2019'];
    expect(aktive().sort()).toEqual([...soll].sort());
    expect([anzahl(), titel()]).toEqual([7, ['A']]);
    const box = q('[data-aktive-filter]')!;
    const folgt = (a: Node, b: Node) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(folgt(suchfeld(), box) && folgt(box, q('[data-buecherzahl]')!)).toBe(true);
    const p0 = q('[data-filter-pille]', box)!;
    expect([box, p0.parentElement!, p0.parentElement!.parentElement!].some((e) => e.style.flexWrap === 'wrap'), 'mehrere Zeilen').toBe(true);
    for (const p of qa('[data-filter-pille]', box)) {
      expect(p.tagName).toBe('BUTTON');
      expect(p.getAttribute('aria-label')).toMatch(/^Filter .+ entfernen$/);
      expect(/[✕×✖]/.test(p.textContent ?? '') || q('[data-icon], svg, img', p) !== null, '„✕“').toBe(true);
      for (const e of [p, ...qa('*', p)]) expect(e.style.textOverflow).not.toBe('ellipsis');
    }
  });

  it('[REQ-188/AK-10] übrige Werte mit ihrem Namen: Lesestatus, Trope, Format, Autor, Verlag, Sonderausgabe', async () => {
    await starte([zehn()]);
    await oeffneUebersicht('alle');
    await filtere(['status', 'gelesen'], ['tropes', 'Dragons'], ['format', 'taschenbuch'], ['autor', 'Adler, Zora'], ['verlag', 'Nordlicht'], ['sonderausgabe', 'farbschnitt']);
    expect(aktive().sort()).toEqual(['Dragons', 'Farbschnitt', 'Nordlicht', 'Taschenbuch', 'Zora Adler', 'gelesen'].sort());
  });

  it.each([
    ['200', undefined, 'ab 200 Seiten'],
    [undefined, '400', 'bis 400 Seiten'],
    ['400', '200', '200–400 Seiten'],
  ])('[REQ-188/AK-10] Seitenzahl von %s bis %s → „%s“; Antippen entfernt beide Grenzen', async (von, bis, text) => {
    await starte([buch('A', { seitenanzahl: 300 }), buch('B')]);
    await oeffneUebersicht('alle');
    await oeffneBlatt();
    await seiten(von, bis);
    await anwenden();
    expect([aktive(), titel()]).toEqual([[text], ['A']]);
    await tippe(q('[data-filter-pille]'));
    expect([aktive(), anzahl(), titel()]).toEqual([[], 0, ['A', 'B']]);
  });

  it('[REQ-188/AK-11] Pille „Taschenbuch“ antippen: sofort nur noch „Fantasy“, Bücher, Anzahl, Plakette und Blatt aktuell', async () => {
    await starte([buch('A', { ...F, ...tb }), buch('B', F), buch('C', tb)]);
    await oeffneUebersicht('alle');
    await filtere(['genres', 'Fantasy'], ['format', 'taschenbuch']);
    expect([titel(), zahl(), norm(trichter()!.textContent)]).toEqual([['A'], '1 Buch', '2']);
    await tippe(qa('[data-filter-pille]').find((p) => p.textContent?.includes('Taschenbuch')));
    expect([aktive(), titel(), zahl(), norm(trichter()!.textContent)]).toEqual([['Fantasy'], ['A', 'B'], '2 Bücher', '1']);
    await oeffneBlatt();
    expect(qa('[data-filter-wert][aria-pressed="true"]', blatt()!).map((e) => e.getAttribute('data-filter-wert'))).toEqual(['Fantasy']);
  });
});

describe('REQ-188 Reihenfolge und geänderte Bücher', () => {
  it('[REQ-188/AK-10] Pillen eines Abschnitts in der Reihenfolge des Antippens, die Abschnitte wie im Blatt', async () => {
    await starte([buch('A', { genres: ['Fantasy', 'Krimi', 'Thriller'], ...tb })]);
    await oeffneUebersicht('alle');
    await filtere(['format', 'taschenbuch'], ['genres', 'Thriller'], ['genres', 'Fantasy'], ['genres', 'Krimi']);
    expect(aktive()).toEqual(['Thriller', 'Fantasy', 'Krimi', 'Taschenbuch']);
    // ab- und wieder angewählt: steht hinten
    await filtere(['genres', 'Thriller'], ['genres', 'Thriller']);
    expect(aktive()).toEqual(['Fantasy', 'Krimi', 'Thriller', 'Taschenbuch']);
  });

  it('[REQ-188/AK-3] Erscheinungsjahr aus dem Erscheinungsdatum: im Blatt angeboten und gefiltert', async () => {
    await starte([buch('Datum', { erscheinungsdatum: '03.09.2019' }), buch('Jahr', { erscheinungsjahr: 2019 }), buch('Anders', { erscheinungsjahr: 2020 })]);
    await oeffneUebersicht('alle');
    await oeffneBlatt();
    await aufklappen('erschienen');
    expect(qa('[data-filter-wert]', abschnitt('erschienen')!).map((e) => norm(e.textContent))).toEqual(['2020', '2019']);
    await waehle('erschienen', '2019');
    await anwenden();
    expect(titel()).toEqual(['Datum', 'Jahr']);
  });

  it('[REQ-188/AK-1] Schreibvarianten in Büchern ergeben einen Wert im Blatt, der alle trifft', async () => {
    await starte([buch('A', { genres: ['fantasy'], verlag: 'dtv' }), buch('B', { genres: ['Fantasy'], verlag: 'DTV' }), buch('C', K)]);
    await oeffneUebersicht('alle');
    await oeffneBlatt();
    await aufklappen('verlag');
    expect(qa('[data-filter-wert]', abschnitt('genres')!).map((e) => norm(e.textContent))).toEqual(['Fantasy', 'Krimi']);
    expect(qa('[data-filter-wert]', abschnitt('verlag')!)).toHaveLength(1);
    await waehle('genres', 'Fantasy');
    await anwenden();
    expect(titel()).toEqual(['A', 'B']);
  });

  it('[REQ-188/AK-5] Buch bei aktivem Filter geändert, umbenannt bzw. gelöscht: Übersicht stimmt, der Filter bleibt und lässt sich entfernen', async () => {
    const [a, b, c] = [buch('A', F), buch('B', F), buch('C', K)];
    const repo = await starte([a, b, c]);
    const neuOeffnen = async () => {
      await menue('Start');
      await oeffneUebersicht('alle');
    };
    await oeffneUebersicht('alle');
    await filtere(['genres', 'Fantasy']);
    await repo.save({ ...a, genres: ['Romantasy'] });
    await neuOeffnen();
    await wird(titel, ['B']);
    await repo.remove(b.id);
    await neuOeffnen();
    await wird(titel, []);
    expect([aktive(), norm(leer()?.textContent).includes(LEER)]).toEqual([['Fantasy'], true]);
    await tippe(q('[data-filter-pille]'));
    expect([aktive(), titel(), leer()]).toEqual([[], ['A', 'C'], null]);
    // letztes Buch weg: weder Trichter noch Pillen noch Absturz
    await filtere(['genres', 'Krimi']);
    for (const x of [a, c]) await repo.remove(x.id);
    await neuOeffnen();
    await wird(zahl, '0 Bücher');
    expect([trichter(), aktive(), leer()]).toEqual([null, [], null]);
  });
});

describe('REQ-188 Kein Treffer', () => {
  it('[REQ-188/AK-12] Filter ohne passendes Buch: „0 Bücher“, Text und „Filter zurücksetzen“; danach Treffer zum stehen gebliebenen Suchtext', async () => {
    await starte([buch('Rabenherz', F), buch('Glasherz', { format: 'hoerbuch' })]);
    await oeffneUebersicht('alle');
    await eingeben(suchfeld(), 'raben');
    await filtere(['genres', 'Fantasy'], ['format', 'hoerbuch']);
    expect([titel(), zahl()]).toEqual([[], '0 Bücher']);
    expect(norm(leer()?.textContent)).toContain(LEER);
    expect(norm(q('[data-filter-leer-zuruecksetzen]', leer()!)?.textContent)).toBe('Filter zurücksetzen');
    await tippe(q('[data-filter-leer-zuruecksetzen]'));
    expect([aktive(), anzahl(), suchfeld().value, titel(), leer()]).toEqual([[], 0, 'raben', ['Rabenherz'], null]);
  });

  it('[REQ-188/AK-12] auch ohne Suchtext und in einer Übersicht, deren Bücher alle nicht passen', async () => {
    await starte([buch('A', { ...F, status: 'gelesen' }), buch('B', K)]);
    await oeffneUebersicht('noch_zu_lesen');
    await filtere(['genres', 'Fantasy']);
    expect([titel(), zahl(), norm(leer()?.textContent).includes(LEER)]).toEqual([[], '0 Bücher', true]);
    await pille('alle');
    expect([titel(), leer()]).toEqual([['A'], null]);
  });

  it('[REQ-188/AK-12] Bücher passen zum Filter, aber nicht zum Suchtext: „0 Bücher“ ohne Hinweis und ohne „Filter zurücksetzen“', async () => {
    await starte([buch('Rabenherz', K), buch('Glasherz', F)]);
    await oeffneUebersicht('alle');
    await filtere(['genres', 'Fantasy']);
    await eingeben(suchfeld(), 'raben');
    expect([titel(), zahl(), leer(), aktive()]).toEqual([[], '0 Bücher', null, ['Fantasy']]);
    expect(uebersicht()!.textContent).not.toMatch(/Kein Buch passt|Filter zurücksetzen/);
  });

  it('[REQ-188/AK-12] leere Wunschliste behält ihren Hinweis bei aktivem Filter, passt nur wegen des Filters nichts, gilt „Kein Buch passt …“', async () => {
    const repo = await starte([buch('A', F)]);
    await oeffneUebersicht('alle');
    await filtere(['genres', 'Fantasy']);
    await pille('wunschliste');
    expect(uebersicht()!.textContent).toContain(LEER_WUNSCH);
    expect(leer()).toBeNull();
    await repo.save(buch('W', { ...K, status: 'wunschliste' }));
    await menue('Start');
    await oeffneUebersicht('wunschliste');
    await vi.waitFor(() => expect(norm(leer()?.textContent)).toContain(LEER), W);
    expect(uebersicht()!.textContent).not.toContain(LEER_WUNSCH);
  });

  it('[REQ-188/AK-12] andere leere Übersicht („Gerade am Lesen“) bleibt bei aktivem Filter ohne Hinweis', async () => {
    await starte([buch('A', F)]);
    await oeffneUebersicht('alle');
    await filtere(['genres', 'Fantasy']);
    await pille('gerade_am_lesen');
    expect([titel(), leer()]).toEqual([[], null]);
  });
});
