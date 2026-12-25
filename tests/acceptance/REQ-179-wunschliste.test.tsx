/**
 * Akzeptanztests REQ-179 – Wunschliste: Bereich auf der Startseite, Filterpille, Übersicht, Sortierung, Zeitpunkt.
 * Abgeleitet aus dem REQ-Text; Namen, Kennungen und Schlüssel laut sprints/sprint-18/plan-0.18.5.md (Schnittstellen-Absprache).
 * Ganze App auf dem Standardspeicher (fake-indexeddb, localStorage); „Neustart“ = Module neu laden, derselbe Speicher.
 * Vorbelegung: Bücher werden zu ihrem Zeitpunkt (gestellte Uhr) gespeichert. Bestand vor 0.18.5 (ohne Zeitpunkt) wird
 * danach direkt im Datensatz bereinigt, weil jeder neue Speicherweg einen Zeitpunkt setzen darf.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Buch, LesestatusId } from '@/domain/buch';
import { wunschlisteSortiert, wunschZeitpunktSetzen } from '@/domain/wunschliste';
import { APP_VERSION } from '@/plattform/version';
import { DB_NAME, STORE_BUECHER } from '@/storage/indexedDb';
import { SqliteBookRepository } from '@/storage/SqliteBookRepository';
import { MIGRATIONEN, migrieren } from '@/storage/sqlite/migrationen';
import type { SqlVerbindung, SqlWert } from '@/storage/sqlite/SqlVerbindung';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));

const tag = (t: number, h = 12) => new Date(2026, 11, t, h);
const iso = (t: number, h = 12) => tag(t, h).toISOString();
/** Zeitpunkt auf die Minute genau (die gestellte Uhr läuft während der Bedienung weiter). */
const minute = (zeitpunkt: string | undefined) => zeitpunkt?.slice(0, 16);
beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('IDBKeyRange', IDBKeyRange);
  localStorage.clear();
  localStorage.setItem('blaetterzeit.einstellung.zuletztGeseheneVersion', APP_VERSION);
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(tag(25));
});
afterEach(async () => {
  cleanup();
  await new Promise((r) => setTimeout(r, 50));
  vi.useRealTimers();
  vi.unstubAllGlobals();
  localStorage.clear();
});

const W = { timeout: 4000 };
const LEER = 'Du hast aktuell keine Bücher auf deiner Wunschliste';
const norm = (t: string | null | undefined) => (t ?? '').replace(/[\s  ]+/g, ' ').trim();
const q = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const qa = (s: string, r: ParentNode = document) => Array.from(r.querySelectorAll<HTMLElement>(s));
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
async function androidZurueck() {
  await act(async () => {
    window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
    await new Promise((r) => setTimeout(r, 40));
  });
}

let nr = 0;
const buch = (titel: string, status: LesestatusId = 'wunschliste', f: Partial<Buch> = {}): Buch => ({
  id: `17900000-0000-4000-8000-${String(++nr).padStart(12, '0')}`,
  titel,
  status,
  ...f,
});
const am = (titel: string, t: number) => buch(titel, 'wunschliste', { wunschlisteSeit: iso(t) });

/** Entfernt den Zeitpunkt im Datensatz: Bestand, der vor 0.18.5 gespeichert wurde. */
async function alsBestand(ids: string[]) {
  const db = await new Promise<IDBDatabase>((ok, f) => {
    const a = indexedDB.open(DB_NAME);
    a.onsuccess = () => ok(a.result);
    a.onerror = () => f(a.error);
  });
  await new Promise<void>((ok, f) => {
    const tx = db.transaction(STORE_BUECHER, 'readwrite');
    const s = tx.objectStore(STORE_BUECHER);
    for (const id of ids) {
      const a = s.get(id);
      a.onsuccess = () => {
        const satz = a.result as { buch: Buch };
        delete satz.buch.wunschlisteSeit;
        s.put(satz);
      };
    }
    tx.oncomplete = () => ok();
    tx.onerror = () => f(tx.error);
  });
  db.close();
}
async function starte(buecher: Buch[] = []) {
  vi.resetModules();
  const jetzt = new Date();
  const repo = (await import('@/storage')).createBookRepository();
  for (const b of buecher) {
    if (b.wunschlisteSeit) vi.setSystemTime(new Date(b.wunschlisteSeit));
    await repo.save(b);
  }
  vi.setSystemTime(jetzt);
  const bestand = buecher.filter((b) => b.status === 'wunschliste' && !b.wunschlisteSeit).map((b) => b.id);
  if (bestand.length) await alsBestand(bestand);
  const App = (await import('@/App')).default as unknown as ComponentType;
  render(<App />);
  await screen.findByRole('navigation', { name: 'Hauptnavigation' }, W);
  await vi.waitFor(() => expect(bereich()).not.toBeNull(), W);
  await warte(80);
  return repo;
}
async function neustart() {
  await warte();
  cleanup();
  return starte();
}
const nav = () => screen.getByRole('navigation', { name: 'Hauptnavigation' });
const main = () => screen.getByRole('main');
async function menue(name: string) {
  await tippe(within(nav()).getByRole('button', { name }));
  await warte(80);
}
const menueAktiv = (name: string) => expect(within(nav()).getByRole('button', { name })).toHaveAttribute('aria-current', 'page');

const bereich = () => q('[data-start-abschnitt="wunschliste"]');
/** Titel wie in „Noch zu lesen“ (REQ-009): [data-buchtitel] je Eintrag. */
const titelIn = (el: ParentNode | null) => (el ? qa('li [data-buchtitel]', el).map((t) => norm(t.textContent)) : undefined);
const startTitel = () => titelIn(bereich());
const uebersicht = () => q('[data-uebersicht="wunschliste"]');
const uebersichtTitel = () => titelIn(uebersicht());
const sortierknopf = () => q('[data-sortierknopf]', uebersicht()!)!;
const aktivePillen = () => qa('[data-filter][aria-pressed="true"]').map((p) => p.getAttribute('data-filter'));
const wird = (f: () => unknown, soll: unknown) => vi.waitFor(() => expect(f()).toEqual(soll), W);
const aufStart = () => {
  menueAktiv('Start');
  expect(q('[data-startseite]')).not.toBeNull();
  expect(q('[data-uebersicht]')).toBeNull();
};
async function uebersichtUeberPille() {
  await menue('Bücher');
  await tippe(q('[data-filter="wunschliste"]'));
  await vi.waitFor(() => expect(uebersicht()).not.toBeNull(), W);
  await warte(60);
}
const details = () => screen.queryByRole('region', { name: 'Buchdetails' });
async function buchOeffnen(titel: string) {
  await tippe(qa('[data-buchtitel]', main()).find((t) => norm(t.textContent) === titel));
  await vi.waitFor(() => expect(norm(q('[data-buchdetails-titel]', details()!)?.textContent)).toBe(titel), W);
  await warte();
}
async function detailsZurueck() {
  await tippe(within(details()!).getByRole('button', { name: 'Zurück' }));
  await vi.waitFor(() => expect(details()).toBeNull(), W);
  await warte(80);
}
async function status(name: string) {
  await tippe(q('[data-statuspille]', details()!));
  const m = await screen.findByRole('menu', { name: 'Status wählen' }, W);
  await tippe(within(m).getAllByRole('menuitem').find((e) => norm(e.textContent) === name));
  await warte(60);
}
async function titelAendern(neu: string) {
  await tippe(q('[data-buchdetails-titel]', details()!));
  const d = await vi.waitFor(() => screen.getAllByRole('dialog').at(-1)!, W);
  fireEvent.change(q<HTMLInputElement>('input:not([type="hidden"]), textarea', d)!, { target: { value: neu } });
  await tippe(within(d).getByRole('button', { name: 'Sichern' }));
  await vi.waitFor(() => expect(norm(q('[data-buchdetails-titel]', details()!)?.textContent)).toBe(neu), W);
  await warte();
}
const blatt = () => q('[data-blatt-startseite]');
async function blattOeffnen() {
  await menue('Profil');
  await tippe(await vi.waitFor(() => {
    const z = q('[data-profil-zeile="deine-startseite"]');
    expect(z).not.toBeNull();
    return z!;
  }, W));
  await vi.waitFor(() => expect(blatt()).not.toBeNull(), W);
  await warte();
}
const wahl = (s: 'az' | 'neueste') => q(`[data-wunsch-sortierung="${s}"]`, blatt()!)!;
const gewaehlt = () => qa('[data-wunsch-sortierung][aria-pressed="true"]', blatt()!).map((e) => e.getAttribute('data-wunsch-sortierung'));

// =========================================================================== Startseite
describe('REQ-179 Bereich auf der Startseite', () => {
  it('[REQ-179/AK-1] genau „Salz im Haar“ und „Winterkinder“ mit Cover und Titel, Überschrift und „Alle ansehen ›“; „Berg“ fehlt', async () => {
    await starte([buch('Salz im Haar'), buch('Winterkinder'), buch('Berg', 'ungelesen')]);
    await vi.waitFor(() => expect(startTitel()?.slice().sort()).toEqual(['Salz im Haar', 'Winterkinder']), W);
    const b = bereich()!;
    for (const li of qa('li', b)) expect(q('img, [data-cover-platzhalter]', li), 'Cover').not.toBeNull();
    const h = within(b).getByRole('heading', { name: 'Wunschliste' });
    const lesen = within(q('[data-start-abschnitt="lesen"]')!).getByRole('heading', { name: 'Gerade am Lesen' });
    expect([h.style.fontSize, h.style.fontFamily, h.style.fontWeight, h.style.color]).toEqual([lesen.style.fontSize, lesen.style.fontFamily, lesen.style.fontWeight, lesen.style.color]);
    expect(norm(q('[data-wunschliste-alle]', b)?.textContent)).toBe('Alle ansehen ›');
    expect(q('[data-wunschliste-leer]', b)).toBeNull();
    expect(q('ul', b)!.style.overflowX, 'waagerecht scrollbar').toMatch(/auto|scroll/);
  });

  it('[REQ-179/AK-1] keine Begrenzung: 25 Wunschbücher stehen alle da', async () => {
    await starte(Array.from({ length: 25 }, (_, i) => buch(`W${i}`)));
    await vi.waitFor(() => expect(startTitel()).toHaveLength(25), W);
  });

  it('[REQ-179/AK-2] Buch antippen öffnet dessen Buchdetails, Zurück führt zur Startseite', async () => {
    await starte([buch('Salz im Haar'), buch('Winterkinder')]);
    await vi.waitFor(() => expect(startTitel()).toHaveLength(2), W);
    await buchOeffnen('Winterkinder');
    await detailsZurueck();
    aufStart();
    // auch über das Cover
    const li = qa('li', bereich()!).find((l) => l.textContent?.includes('Winterkinder'))!;
    await tippe(q('img, [data-cover-platzhalter]', li));
    await vi.waitFor(() => expect(norm(q('[data-buchdetails-titel]', details()!)?.textContent)).toBe('Winterkinder'), W);
  });

  it('[REQ-179/AK-3] leer: Startseite zeigt nur Überschrift und Hinweis ohne Funktion, ohne „Alle ansehen ›“', async () => {
    await starte([buch('Berg', 'ungelesen')]);
    const b = bereich()!;
    await vi.waitFor(() => expect(norm(q('[data-wunschliste-leer]', b)?.textContent)).toBe(LEER), W);
    expect(within(b).getByRole('heading', { name: 'Wunschliste' })).toBeInTheDocument();
    expect(norm(b.textContent).replace(/\s/g, '')).toBe(`Wunschliste${LEER}`.replace(/\s/g, ''));
    expect(q('[data-wunschliste-alle]', b)).toBeNull();
    expect(q('button, a, [role="button"]', b)).toBeNull();
    const vorher = main().innerHTML;
    await tippe(q('[data-wunschliste-leer]', b));
    aufStart();
    expect(main().innerHTML).toBe(vorher);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('[REQ-179/AK-3] leer: Übersicht über die Pille zeigt denselben Hinweis', async () => {
    await starte([buch('Berg', 'ungelesen')]);
    await uebersichtUeberPille();
    expect(norm(uebersicht()!.textContent)).toContain(LEER);
    expect(uebersichtTitel()).toEqual([]);
    expect(norm(q('[data-buecherzahl]', uebersicht()!)?.textContent)).toBe('0 Bücher');
  });

  it('[REQ-179/AK-3] Suche ohne Treffer zeigt den Hinweis nicht; leere andere Übersichten ebenso wenig', async () => {
    await starte([buch('Winterkinder')]);
    await uebersichtUeberPille();
    fireEvent.change(q('[data-suchfeld]', uebersicht()!)!, { target: { value: 'qqq' } });
    await wird(uebersichtTitel, []);
    expect(main().textContent).not.toContain(LEER);
    await tippe(q('[data-filter="gerade_am_lesen"]'));
    expect(main().textContent).not.toContain(LEER);
  });
});

// =========================================================================== Übersicht
describe('REQ-179 Übersicht „Wunschliste“', () => {
  it.each([
    ['Android-Zurück', androidZurueck],
    ['Menüpunkt „Start“', () => menue('Start')],
  ] as [string, () => Promise<void>][])('[REQ-179/AK-4] „Alle ansehen ›“ öffnet die Übersicht im Reiter „Bücher“; %s führt zur Startseite', async (_, zurueck) => {
    await starte([buch('Winterkinder')]);
    await vi.waitFor(() => expect(startTitel()).toHaveLength(1), W);
    await tippe(q('[data-wunschliste-alle]'));
    await vi.waitFor(() => expect(uebersicht()).not.toBeNull(), W);
    await wird(uebersichtTitel, ['Winterkinder']);
    expect(aktivePillen()).toEqual(['wunschliste']);
    menueAktiv('Bücher');
    await zurueck();
    await vi.waitFor(aufStart, W);
    expect(startTitel()).toEqual(['Winterkinder']);
  });

  it('[REQ-179/AK-4] Buch aus der Übersicht öffnen, zurück in die Übersicht, dann Android-Zurück zur Startseite', async () => {
    await starte([buch('Winterkinder')]);
    await vi.waitFor(() => expect(startTitel()).toHaveLength(1), W);
    await tippe(q('[data-wunschliste-alle]'));
    await wird(uebersichtTitel, ['Winterkinder']);
    await buchOeffnen('Winterkinder');
    await detailsZurueck();
    expect(uebersicht()).not.toBeNull();
    await androidZurueck();
    await vi.waitFor(aufStart, W);
  });

  it('[REQ-179/AK-4] danach öffnet der Menüpunkt „Bücher“ wieder die Seite „Bücher“ mit „Für dich“', async () => {
    await starte([buch('Winterkinder')]);
    await vi.waitFor(() => expect(startTitel()).toHaveLength(1), W);
    await tippe(q('[data-wunschliste-alle]'));
    await vi.waitFor(() => expect(uebersicht()).not.toBeNull(), W);
    await menue('Start');
    await menue('Bücher');
    expect(q('[data-seite="buecher"]')).not.toBeNull();
    expect(aktivePillen()).toEqual(['fuer_dich']);
  });

  it('[REQ-179/AK-5] Pille hinter „Noch zu lesen“ öffnet dieselbe Übersicht: zwei Bücher, „2 Bücher“, Suchfeld, Sortierknopf, Raster/Liste', async () => {
    await starte([buch('Salz im Haar'), buch('Winterkinder'), buch('Berg', 'ungelesen')]);
    await menue('Bücher');
    const p = q('[data-filter="wunschliste"]')!;
    expect(norm(p.textContent)).toBe('Wunschliste');
    expect(p.previousElementSibling).toBe(q('[data-filter="noch_zu_lesen"]'));
    await uebersichtUeberPille();
    expect(uebersichtTitel()?.slice().sort()).toEqual(['Salz im Haar', 'Winterkinder']);
    expect(aktivePillen()).toEqual(['wunschliste']);
    const u = uebersicht()!;
    expect(norm(q('[data-buecherzahl]', u)?.textContent)).toBe('2 Bücher');
    const feld = q<HTMLInputElement>('[data-suchfeld]', u)!;
    expect(feld.placeholder).toBe('In Wunschliste suchen');
    expect(sortierknopf()).not.toBeNull();
    for (const a of ['liste', 'raster']) {
      await tippe(q(`[data-ansicht-wahl="${a}"]`, u));
      await vi.waitFor(() => expect(uebersicht()).toHaveAttribute('data-ansicht', a), W);
      expect(uebersichtTitel()).toHaveLength(2);
    }
    fireEvent.change(feld, { target: { value: 'WINTER' } });
    await wird(uebersichtTitel, ['Winterkinder']);
    expect(norm(q('[data-buecherzahl]', uebersicht()!)?.textContent)).toBe('1 Buch');
  });
});

// =========================================================================== Sortierung
describe('REQ-179 „Neueste zuerst“', () => {
  const AK6 = ['Anton', 'Zora', 'Berta', 'Alt 2', 'Alt 1'];

  it('[REQ-179/AK-6] Voreinstellung: „Anton“, „Zora“, „Berta“, „Alt 2“, „Alt 1“ auf Startseite und Übersicht', async () => {
    await starte([buch('Alt 1'), buch('Alt 2'), am('Berta', 20), am('Zora', 22), am('Anton', 22)]);
    await wird(startTitel, AK6);
    await uebersichtUeberPille();
    await wird(uebersichtTitel, AK6);
    expect(norm(sortierknopf().textContent)).toBe('Neueste zuerst');
  });

  it('[REQ-179/AK-6] Fachfunktion: Neueste zuerst, gleicher Zeitpunkt A–Z, ohne Zeitpunkt dahinter; A–Z ohne Groß-/Kleinschreibung; Eingabe unverändert', () => {
    const liste = [buch('Alt 1'), am('Zora', 22), buch('Alt 2'), am('Berta', 20), am('anton', 22), am('Ähre', 21)];
    const kopie = [...liste];
    expect(wunschlisteSortiert(liste, 'neueste').map((b) => b.titel)).toEqual(['anton', 'Zora', 'Ähre', 'Berta', 'Alt 2', 'Alt 1']);
    expect(wunschlisteSortiert(liste, 'az').map((b) => b.titel)).toEqual(['Ähre', 'Alt 1', 'Alt 2', 'anton', 'Berta', 'Zora']);
    expect(liste).toEqual(kopie);
    expect(wunschlisteSortiert([], 'neueste')).toEqual([]);
  });

  it('[REQ-179/AK-6] Android-Speicher (SQLite): Update lässt Bestand ohne Zeitpunkt, neuer Zeitpunkt bleibt gespeichert', async () => {
    const modul = 'node:sqlite';
    type Anw = { run(...p: SqlWert[]): unknown; all(...p: SqlWert[]): Record<string, unknown>[] };
    const { DatabaseSync } = (await import(/* @vite-ignore */ modul)) as { DatabaseSync: new (p: string) => { prepare(s: string): Anw } };
    const sql = new DatabaseSync(':memory:');
    const db: SqlVerbindung = {
      async ausfuehren(s, p = []) {
        sql.prepare(s).run(...p);
      },
      async abfragen<T extends Record<string, unknown>>(s: string, p: SqlWert[] = []) {
        return sql.prepare(s).all(...p).map((z) => ({ ...z }) as T);
      },
    };
    expect(Math.max(...MIGRATIONEN.map((m) => m.version))).toBeGreaterThanOrEqual(24);
    await migrieren(db, MIGRATIONEN.filter((m) => m.version <= 23));
    const alt = buch('Alt 1');
    await db.ausfuehren('INSERT INTO buch (id, titel, status, geaendert) VALUES (?, ?, ?, ?)', [alt.id, alt.titel, alt.status, '2026-12-01T00:00:00.000Z']);
    await migrieren(db);
    expect(await new SqliteBookRepository(db).get(alt.id)).toEqual(alt);
    const neu = am('Berta', 20);
    vi.setSystemTime(tag(20));
    await new SqliteBookRepository(db).save(neu);
    expect((await new SqliteBookRepository(db).get(neu.id))?.wunschlisteSeit).toBe(iso(20));
    expect(await db.abfragen('SELECT wunschliste_seit FROM buch WHERE id = ?', [neu.id])).toEqual([{ wunschliste_seit: iso(20) }]);
  });
});

describe('REQ-179 Zeitpunkt folgt dem Status', () => {
  it('[REQ-179/AK-7] „Berta“ am 23.12. auf ungelesen, am 24.12. zurück: vor „Anton“; Titeländerung an „Anton“ ändert nichts, auch nach Neustart', async () => {
    const [berta, anton] = [am('Berta', 20), am('Anton', 22)];
    vi.setSystemTime(tag(23));
    const repo = await starte([berta, anton]);
    await wird(startTitel, ['Anton', 'Berta']);
    await buchOeffnen('Berta');
    await status('ungelesen');
    await vi.waitFor(async () => expect((await repo.get(berta.id))?.status).toBe('ungelesen'), W);
    expect((await repo.get(berta.id))?.wunschlisteSeit, 'Zeitpunkt entfällt').toBeUndefined();
    await detailsZurueck();
    await wird(startTitel, ['Anton']);
    vi.setSystemTime(tag(24));
    await menue('Bücher');
    await buchOeffnen('Berta');
    await status('Wunschliste');
    await vi.waitFor(async () => expect(minute((await repo.get(berta.id))?.wunschlisteSeit)).toBe(minute(iso(24))), W);
    await menue('Start');
    await wird(startTitel, ['Berta', 'Anton']);
    vi.setSystemTime(tag(25));
    await buchOeffnen('Anton');
    await titelAendern('Anton neu');
    await detailsZurueck();
    await wird(startTitel, ['Berta', 'Anton neu']);
    expect((await repo.get(anton.id))?.wunschlisteSeit).toBe(iso(22));
    await neustart();
    await wird(startTitel, ['Berta', 'Anton neu']);
  });

  it('[REQ-179/AK-7] in derselben Buchansicht hin und zurück: der neue Zeitpunkt gilt', async () => {
    const berta = am('Berta', 20);
    const repo = await starte([berta, am('Anton', 22)]);
    await wird(startTitel, ['Anton', 'Berta']);
    await buchOeffnen('Berta');
    await status('am lesen');
    await status('Wunschliste');
    await detailsZurueck();
    await wird(startTitel, ['Berta', 'Anton']);
    expect(minute((await repo.get(berta.id))?.wunschlisteSeit)).toBe(minute(iso(25)));
  });

  it('[REQ-179/AK-7] Bestand ohne Zeitpunkt: Titel ändern gibt ihm keinen, Reihenfolge bleibt', async () => {
    const alt = buch('Alt 1');
    const repo = await starte([alt, buch('Alt 2'), am('Berta', 20)]);
    await wird(startTitel, ['Berta', 'Alt 2', 'Alt 1']);
    await buchOeffnen('Alt 1');
    await titelAendern('Alt 1b');
    await detailsZurueck();
    await wird(startTitel, ['Berta', 'Alt 2', 'Alt 1b']);
    expect((await repo.get(alt.id))?.wunschlisteSeit).toBeUndefined();
  });

  describe('Fachfunktion wunschZeitpunktSetzen', () => {
    const jetzt = tag(24);
    const seit = am('Berta', 20);
    const ohneFeld = (b: Buch): Buch => {
      const { wunschlisteSeit: _weg, ...rest } = b;
      return rest;
    };

    it('[REQ-179/AK-7] Anlegen mit Status Wunschliste setzt den Zeitpunkt, mit anderem Status nicht', () => {
      expect(wunschZeitpunktSetzen(undefined, buch('Neu'), jetzt).wunschlisteSeit).toBe(iso(24));
      expect(wunschZeitpunktSetzen(undefined, buch('Neu', 'ungelesen'), jetzt).wunschlisteSeit).toBeUndefined();
    });

    it.each(['ungelesen', 'am_lesen', 'gelesen', 'abgebrochen'] as const)('[REQ-179/AK-7] Wechsel zwischen %s und Wunschliste: entfällt bzw. neu', (s) => {
      expect(wunschZeitpunktSetzen(seit, { ...seit, status: s }, jetzt).wunschlisteSeit).toBeUndefined();
      const vorher = ohneFeld({ ...seit, status: s });
      expect(wunschZeitpunktSetzen(vorher, { ...vorher, status: 'wunschliste' }, jetzt).wunschlisteSeit).toBe(iso(24));
      // veralteter Zeitpunkt im neuen Stand wird nicht übernommen
      expect(wunschZeitpunktSetzen(vorher, { ...seit }, jetzt).wunschlisteSeit).toBe(iso(24));
    });

    it('[REQ-179/AK-7] andere Änderungen (Titel, Cover) lassen ihn unverändert, auch wenn der neue Stand ihn nicht kennt', () => {
      expect(wunschZeitpunktSetzen(seit, { ...seit, titel: 'X' }, jetzt).wunschlisteSeit).toBe(iso(20));
      expect(wunschZeitpunktSetzen(seit, { ...ohneFeld(seit), cover: 'data:image/png;base64,AA==' }, jetzt).wunschlisteSeit).toBe(iso(20));
      const bestand = ohneFeld(seit);
      expect(wunschZeitpunktSetzen(bestand, { ...bestand, titel: 'X' }, jetzt).wunschlisteSeit).toBeUndefined();
    });
  });
});

describe('REQ-179 Sortierung wählen', () => {
  const zwei = () => [am('Anton', 20), am('Zora', 22), am('Mia', 21)];
  const NEU = ['Zora', 'Mia', 'Anton'];
  const AZ = ['Anton', 'Mia', 'Zora'];

  it('[REQ-179/AK-8] im Blatt unter „Wunschliste“ bei entferntem Haken „A–Z“ + „Speichern“: Übersicht A–Z, auch nach Neustart', async () => {
    await starte(zwei());
    await blattOeffnen();
    expect(gewaehlt()).toEqual(['neueste']);
    expect([norm(wahl('az').textContent), norm(wahl('neueste').textContent)]).toEqual(['A–Z', 'Neueste zuerst']);
    expect(norm(blatt()!.textContent)).toContain('Sortierung');
    // unter der Zeile „Wunschliste“, vor der nächsten Zeile
    const folgt = (a: Node, b: Node) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(folgt(q('[data-startseite-bereich="wunschliste"]', blatt()!)!, wahl('az'))).toBe(true);
    expect(folgt(wahl('neueste'), q('[data-startseite-bereich="woche"]', blatt()!)!)).toBe(true);
    await tippe(q('[data-startseite-bereich="wunschliste"]', blatt()!));
    await tippe(wahl('az'));
    expect(gewaehlt()).toEqual(['az']);
    expect(q('[data-startseite-bereich="wunschliste"]', blatt()!)).toHaveAttribute('aria-checked', 'false');
    await tippe(q('[data-startseite-speichern]', blatt()!));
    await vi.waitFor(() => expect(blatt()).toBeNull(), W);
    await uebersichtUeberPille();
    await wird(uebersichtTitel, AZ);
    // Neustart ohne den ausgeblendeten Bereich: direkt über die Pille
    await warte();
    cleanup();
    vi.resetModules();
    const App = (await import('@/App')).default as unknown as ComponentType;
    render(<App />);
    await warte(80);
    expect(bereich()).toBeNull();
    await uebersichtUeberPille();
    await wird(uebersichtTitel, AZ);
    expect(norm(sortierknopf().textContent)).toBe('A–Z');
  });

  it('[REQ-179/AK-8] mit „✕“ geschlossen bleibt „Neueste zuerst“', async () => {
    await starte(zwei());
    await blattOeffnen();
    await tippe(wahl('az'));
    await tippe(q('[data-startseite-schliessen]', blatt()!));
    await vi.waitFor(() => expect(blatt()).toBeNull(), W);
    await blattOeffnen();
    expect(gewaehlt()).toEqual(['neueste']);
    await tippe(q('[data-startseite-schliessen]', blatt()!));
    await menue('Start');
    await wird(startTitel, NEU);
    await uebersichtUeberPille();
    await wird(uebersichtTitel, NEU);
  });

  it('[REQ-179/AK-9] Sortierknopf „Neueste zuerst“ → „A–Z“: Übersicht, Startseite und Blatt sofort, auch nach Neustart; erneut antippen schaltet zurück', async () => {
    await starte(zwei());
    await uebersichtUeberPille();
    expect(norm(sortierknopf().textContent)).toBe('Neueste zuerst');
    await wird(uebersichtTitel, NEU);
    await tippe(sortierknopf());
    expect(norm(sortierknopf().textContent)).toBe('A–Z');
    expect(uebersichtTitel()).toEqual(AZ);
    await menue('Start');
    await wird(startTitel, AZ);
    await blattOeffnen();
    expect(gewaehlt()).toEqual(['az']);
    await neustart();
    await wird(startTitel, AZ);
    await uebersichtUeberPille();
    await wird(() => norm(sortierknopf().textContent), 'A–Z');
    await tippe(sortierknopf());
    expect(norm(sortierknopf().textContent)).toBe('Neueste zuerst');
    expect(uebersichtTitel()).toEqual(NEU);
  });

  it('[REQ-179/AK-9] andere Übersichten behalten „Zuletzt“ ohne Funktion und A–Z', async () => {
    await starte(zwei());
    await menue('Bücher');
    await tippe(q('[data-filter="alle"]'));
    const u = await vi.waitFor(() => {
      const e = q('[data-uebersicht="alle"]');
      expect(titelIn(e)).toEqual(AZ);
      return e!;
    }, W);
    const k = q('[data-sortierknopf]', u)!;
    expect(norm(k.textContent)).toBe('Zuletzt');
    await tippe(k);
    expect(norm(k.textContent)).toBe('Zuletzt');
    expect(titelIn(q('[data-uebersicht="alle"]'))).toEqual(AZ);
  });
});

// =========================================================================== Übriges
describe('REQ-179 Übriges unverändert', () => {
  it('[REQ-179/AK-10] Bibliothekswert ohne Wunschliste, „Noch zu lesen“ nur ungelesen; Statistik unabhängig vom Zeitpunkt', async () => {
    const lese = { seitenanzahl: 300, sitzungen: [{ zeitpunkt: iso(24), seite: 120 }] };
    const bestand = (wunsch: Buch) => [
      buch('U', 'ungelesen', { preisCent: 1000 }),
      buch('L', 'am_lesen', { preisCent: 200, aktuelleSeite: 120, ...lese }),
      buch('G', 'gelesen', { preisCent: 30, beendetAm: '2026-12-23', seitenanzahl: 200 }),
      buch('A', 'abgebrochen', { preisCent: 4 }),
      wunsch,
    ];
    const lesen = async (wunsch: Buch) => {
      vi.stubGlobal('indexedDB', new IDBFactory());
      vi.setSystemTime(tag(25));
      await starte(bestand(wunsch));
      await menue('Bücher');
      await vi.waitFor(() => expect(titelIn(q('[data-abschnitt="noch-zu-lesen"]'))).toEqual(['U']), W);
      await menue('Profil');
      await vi.waitFor(() => expect(norm(q('[data-bibliothekswert] [data-zeile-wert]')?.textContent)).toBe('12,34 €'), W);
      await menue('Statistik');
      await warte(80);
      const text = norm(main().textContent);
      cleanup();
      return text;
    };
    const ohne = await lesen(buch('W', 'wunschliste', { preisCent: 9900, seitenanzahl: 500 }));
    const mit = await lesen({ ...am('W', 24), preisCent: 9900, seitenanzahl: 500 });
    expect(ohne).toMatch(/\d/);
    expect(mit).toBe(ohne);
  });
});
