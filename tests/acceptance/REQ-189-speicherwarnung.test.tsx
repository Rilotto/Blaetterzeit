/**
 * Akzeptanztests REQ-189 – Speicherwarnung, wenn die gespeicherten Daten nicht geöffnet werden können.
 * Abgeleitet aus dem REQ-Text; Schnittstellen laut sprints/sprint-18/plan-0.18.7.md: App-Eigenschaft `speicherOeffnen`,
 * [data-speicherwarnung], [data-speicher-erneut].
 * Zwei Aufbauten:
 *  - „Oberfläche“: ganze App mit übergebenem `speicherOeffnen`, Daten auf fake-indexeddb.
 *  - „Android“: Capacitor meldet „nativ“, das SQLite-Plugin ist durch node:sqlite ersetzt. Der Ersatz bildet das Plugin
 *    nach: Verbindungen je SQLiteConnection-Objekt, eine zweite Verbindung zur selben Datenbank wird abgelehnt.
 */
import '@testing-library/jest-dom/vitest';
import { Capacitor } from '@capacitor/core';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { StrictMode, type ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import { farbdesigns, farbVariablen, schriften, type FarbdesignId } from '@/theme';

type Zeile = Record<string, unknown>;
type Anweisung = { run(...p: unknown[]): unknown; all(...p: unknown[]): Zeile[] };
type SqlDatei = { exec(s: string): void; prepare(s: string): Anweisung };
type Stelle = 'verbinden' | 'oeffnen' | 'migrieren' | 'lesen';

const T = vi.hoisted(() => ({
  /** Datenbankdatei auf dem „Gerät“; übersteht Neustarts. */
  datei: undefined as unknown,
  /** So viele Öffnungsversuche scheitern noch, und an welcher Stelle. */
  fehler: 0,
  stelle: 'oeffnen' as string,
  gescheitert: 0,
  /** Stelle „abbruch“: so viele Anweisungen laufen noch, danach scheitert alles bis zum Neustart. */
  bisAbbruch: 0,
  /** Hält das Öffnen an, bis das Versprechen erfüllt ist. */
  halt: undefined as Promise<void> | undefined,
  geoeffnet: 0,
  anweisungen: [] as string[],
  geloescht: 0,
  verbunden: new Set<string>(),
}));

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));
vi.mock('@capacitor-community/sqlite', () => {
  const scheitern = (stelle: string) => {
    if (T.stelle !== stelle || T.fehler <= 0) return;
    T.fehler -= 1;
    T.gescheitert += 1;
    throw new Error(`Test: ${stelle} fehlgeschlagen`);
  };
  class Verbindung {
    offen = false;
    async open() {
      scheitern('oeffnen');
      await T.halt;
      this.offen = true;
      T.geoeffnet += 1;
    }
    async close() {
      this.offen = false;
    }
    async isDBOpen() {
      return { result: this.offen };
    }
    private vorbereitet(s: string) {
      if (!this.offen) throw new Error('Database not opened');
      scheitern('migrieren');
      if (/\bFROM\s+buch\b/i.test(s)) scheitern('lesen');
      if (T.stelle === 'abbruch' && T.bisAbbruch-- <= 0) scheitern('abbruch');
      T.anweisungen.push(s);
      return (T.datei as SqlDatei).prepare(s);
    }
    async run(s: string, p: unknown[] = []) {
      this.vorbereitet(s).run(...p);
      return { changes: { changes: 1 } };
    }
    async query(s: string, p: unknown[] = []) {
      return { values: this.vorbereitet(s).all(...p).map((z) => ({ ...z })) };
    }
    async execute(s: string) {
      if (!this.offen) throw new Error('Database not opened');
      scheitern('migrieren');
      T.anweisungen.push(s);
      (T.datei as SqlDatei).exec(s);
      return { changes: { changes: 0 } };
    }
    async delete() {
      T.geloescht += 1;
    }
  }
  class SQLiteConnection {
    private eigene = new Map<string, Verbindung>();
    async checkConnectionsConsistency() {
      // Wie das Plugin: Kennt die Seite keine Verbindung, schließt das Gerät seine eigenen.
      const gleich = this.eigene.size > 0 && [...this.eigene.keys()].every((k) => T.verbunden.has(k)) && this.eigene.size === T.verbunden.size;
      if (!gleich) {
        this.eigene.clear();
        T.verbunden.clear();
      }
      return { result: gleich };
    }
    async isConnection(n: string) {
      return { result: this.eigene.has(n) };
    }
    async retrieveConnection(n: string) {
      const v = this.eigene.get(n);
      if (!v) throw new Error(`Connection ${n} does not exist`);
      return v;
    }
    async createConnection(n: string) {
      scheitern('verbinden');
      if (T.verbunden.has(n)) throw new Error(`Connection ${n} already exists`);
      const v = new Verbindung();
      this.eigene.set(n, v);
      T.verbunden.add(n);
      return v;
    }
    async closeConnection(n: string) {
      if (!this.eigene.delete(n)) throw new Error(`Connection ${n} does not exist`);
      T.verbunden.delete(n);
    }
    async closeAllConnections() {
      this.eigene.clear();
      T.verbunden.clear();
    }
    async deleteDatabase() {
      T.geloescht += 1;
    }
    async deleteOldDatabases() {
      T.geloescht += 1;
    }
  }
  return { CapacitorSQLite: {}, SQLiteConnection };
});

const GESEHEN = 'blaetterzeit.einstellung.zuletztGeseheneVersion';
let version = '';
beforeEach(async () => {
  const modul = 'node:sqlite';
  const { DatabaseSync } = (await import(/* @vite-ignore */ modul)) as { DatabaseSync: new (p: string) => SqlDatei };
  Object.assign(T, { datei: new DatabaseSync(':memory:'), fehler: 0, stelle: 'oeffnen', gescheitert: 0, bisAbbruch: 0, halt: undefined, geoeffnet: 0, anweisungen: [], geloescht: 0, verbunden: new Set<string>() });
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('IDBKeyRange', IDBKeyRange);
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  version = (await import('@/plattform/version')).APP_VERSION;
  localStorage.clear();
  localStorage.setItem(GESEHEN, version);
});
afterEach(async () => {
  cleanup();
  vi.useRealTimers();
  await new Promise((r) => setTimeout(r, 50));
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

const W = { timeout: 4000 };
const norm = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim();
const q = <E extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<E>(s);
const qa = (s: string, r: ParentNode = document) => Array.from(r.querySelectorAll<HTMLElement>(s));
async function warte(ms = 60) {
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
const buch = (titel: string, f: Partial<Buch> = {}): Buch => ({ id: crypto.randomUUID(), titel, status: 'ungelesen', ...f });
const warnung = () => q('[data-speicherwarnung]');
const knopf = () => q<HTMLButtonElement>('[data-speicher-erneut]')!;
const nav = () => screen.queryByRole('navigation', { name: 'Hauptnavigation' });
const updateFenster = () => q('[data-update-fenster]');
const nativ = () => vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);

type AppEigenschaften = { speicherOeffnen?: () => Promise<void> };
/** Startet die App (neu) auf dem bestehenden Speicher, wartet aber auf nichts. */
async function starte(eigenschaften: AppEigenschaften = {}) {
  cleanup();
  vi.resetModules();
  // Neustart: die Verbindungen der vorigen App gibt es nicht mehr.
  T.verbunden.clear();
  const App = (await import('@/App')).default as unknown as ComponentType<AppEigenschaften>;
  render(<App {...eigenschaften} />);
  await warte();
}
const warnungDa = () => vi.waitFor(() => expect(warnung()).not.toBeNull(), W);
async function appDa() {
  await vi.waitFor(() => {
    expect(nav()).not.toBeNull();
    expect(q('[data-startseite]')).not.toBeNull();
  }, W);
  expect(warnung()).toBeNull();
}
async function alleTitel() {
  await tippe(within(nav()!).getByRole('button', { name: 'Bücher' }));
  await tippe(within(screen.getByRole('group', { name: 'Filter' })).getByRole('button', { name: 'Alle' }));
  await warte();
  return qa('[data-uebersicht] li [data-buchtitel]').map((t) => norm(t.textContent));
}
/** Speichert Bücher im Speicher der Plattform (Web bzw. Android). */
async function speichern(...buecher: Buch[]) {
  vi.resetModules();
  T.verbunden.clear();
  const repo = (await import('@/storage')).createBookRepository();
  for (const b of buecher) await repo.save(b);
  T.anweisungen = [];
}
/** Steuerbares Öffnen: jeder Aufruf wartet auf ok() bzw. fehler(). */
function gesteuert() {
  const offen: { ok: () => void; fehler: () => void }[] = [];
  const speicherOeffnen = vi.fn(() => new Promise<void>((ok, f) => void offen.push({ ok, fehler: () => f(new Error('Test')) })));
  const erledige = async (art: 'ok' | 'fehler') => {
    expect(offen.length, 'laufender Versuch').toBeGreaterThan(0);
    await act(async () => {
      offen.shift()![art]();
      await new Promise((r) => setTimeout(r, 30));
    });
  };
  /** Lässt alle Versuche scheitern, bis keiner mehr läuft. */
  const alleScheitern = async () => {
    while (offen.length) await erledige('fehler');
  };
  return { speicherOeffnen, erledige, alleScheitern };
}
const TEXTE = [
  'Deine Bücher konnten nicht geladen werden',
  'An deinen gespeicherten Daten wurde nichts geändert.',
  'Erneut versuchen',
  'Hilft das nicht? Starte dein Handy neu und öffne die App noch einmal. Bitte die App nicht deinstallieren, sonst gehen deine Daten verloren.',
];

describe('REQ-189 Start in der Android-App', () => {
  it.each(['verbinden', 'oeffnen', 'migrieren'] as Stelle[])('[REQ-189/AK-1] erster Fehler (%s) wird still behoben: App startet normal mit den Büchern, die Warnung erscheint nie', async (stelle) => {
    nativ();
    await speichern(buch('Momo'));
    T.fehler = 1;
    T.stelle = stelle;
    let gesehen = false;
    const beobachter = new MutationObserver(() => (gesehen ||= warnung() !== null));
    beobachter.observe(document.body, { childList: true, subtree: true });
    await starte();
    await appDa();
    beobachter.disconnect();
    expect(gesehen).toBe(false);
    expect(T.gescheitert).toBe(1);
    expect(await alleTitel()).toEqual(['Momo']);
  });

  it.each(['verbinden', 'oeffnen', 'migrieren'] as Stelle[])('[REQ-189/AK-2] zwei Fehler (%s): genau zwei Versuche, dann die Warnung ohne Hauptnavigation', async (stelle) => {
    nativ();
    T.fehler = 99;
    T.stelle = stelle;
    await starte();
    await warnungDa();
    await warte(200);
    expect(T.gescheitert).toBe(2);
    expect(nav()).toBeNull();
    expect(q('main nav, [data-startseite]')).toBeNull();
  });

  it('[REQ-189/AK-7] mehrfach gescheitert, auch über „Erneut versuchen“ und einen Neustart: alle Bücher unverändert, nichts gelöscht oder neu angelegt', async () => {
    nativ();
    const bestand = [buch('Momo', { genres: ['Fantasy'], seitenanzahl: 300 }), buch('Krabat', { status: 'gelesen', beendetAm: '2026-03-01' })];
    await speichern(...bestand);
    const inhalt = () => {
      const db = T.datei as SqlDatei;
      const tabellen = db.prepare("SELECT name, sql FROM sqlite_master WHERE type = 'table' ORDER BY name").all();
      return JSON.stringify(tabellen.map((t) => [t.sql, db.prepare(`SELECT * FROM "${String(t.name)}"`).all()]));
    };
    const vorher = inhalt();
    for (const stelle of ['oeffnen', 'verbinden', 'migrieren'] as Stelle[]) {
      T.fehler = 99;
      T.stelle = stelle;
      await starte();
      await warnungDa();
      await tippe(knopf());
      await vi.waitFor(() => expect(knopf()).toBeEnabled(), W);
      expect(inhalt(), stelle).toBe(vorher);
    }
    expect(T.anweisungen.filter((s) => /^\s*(DROP|DELETE|CREATE|INSERT|UPDATE|REPLACE|ALTER)\b/i.test(s) && !/IF NOT EXISTS/i.test(s))).toEqual([]);
    T.fehler = 0;
    await starte();
    await appDa();
    const repo = (await import('@/storage')).createBookRepository();
    expect((await repo.list()).sort((a, b) => a.titel.localeCompare(b.titel))).toEqual([...bestand].sort((a, b) => a.titel.localeCompare(b.titel)));
    expect(T.geloescht).toBe(0);
  });

  it('[REQ-189/AK-5] Android: nach der Warnung „Erneut versuchen“ → App startet mit den vorher gespeicherten Büchern', async () => {
    nativ();
    await speichern(buch('Momo'));
    T.fehler = 2;
    await starte();
    await warnungDa();
    await tippe(knopf());
    await appDa();
    expect(await alleTitel()).toEqual(['Momo']);
  });

  it('[REQ-189/AK-8] Android ohne Datenbank: kein Datenbank-Speicher weicht auf den Arbeitsspeicher aus, jeder Zugriff scheitert', async () => {
    nativ();
    T.fehler = Infinity;
    vi.resetModules();
    const st = await import('@/storage');
    const zugriffe: [string, () => Promise<unknown>][] = [
      ['Bücher lesen', () => st.createBookRepository().list()],
      ['Bücher speichern', () => st.createBookRepository().save(buch('X'))],
      ['Bilder', () => st.createImageStore().get('x', 'cover')],
      ['Listen', () => st.createListenRepository().listen()],
      ['Zitate', () => st.createZitatRepository().alle()],
      ['Profil', () => st.createProfilRepository().nameLesen()],
      ['Regale', () => st.createRegalRepository().regale()],
      ['Bingo', () => st.createBingoRepository().alle()],
    ];
    for (const [name, f] of zugriffe) await expect(f(), name).rejects.toBeDefined();
  });
});

describe('REQ-189 Start: Versuche und Geräteeinstellungen', () => {
  it('[REQ-189/AK-6] Android: ein Tipp auf „Erneut versuchen“ ist genau ein Versuch', async () => {
    nativ();
    T.fehler = 99;
    await starte();
    await warnungDa();
    expect(T.gescheitert).toBe(2);
    for (const n of [3, 4]) {
      await tippe(knopf());
      await vi.waitFor(() => expect(knopf()).toBeEnabled(), W);
      await warte(100);
      expect(T.gescheitert).toBe(n);
    }
  });

  it('[REQ-189/AK-1] gelingt das Öffnen, bleibt es bei einem Versuch, auch bei doppelt laufenden Effekten (StrictMode) und erneutem Zeichnen', async () => {
    vi.resetModules();
    const App = (await import('@/App')).default as unknown as ComponentType<AppEigenschaften>;
    const speicherOeffnen = vi.fn(() => new Promise<void>((ok) => void setTimeout(ok, 30)));
    const el = () => (
      <StrictMode>
        <App speicherOeffnen={() => speicherOeffnen()} />
      </StrictMode>
    );
    const { rerender } = render(el());
    rerender(el());
    await appDa();
    rerender(el());
    await warte(100);
    expect(speicherOeffnen).toHaveBeenCalledTimes(1);
    expect(nav()).not.toBeNull();
  });

  it.each(['lesen', 'speichern', 'lesen und speichern', 'ansprechen'])('[REQ-189/AK-8] Android, localStorage lässt sich nicht %s: App startet ohne Warnung, Seiten und Bücher sind da; Einstellungen und Ansichten gelten bis zum Beenden', async (art) => {
    nativ();
    await speichern(buch('Momo'));
    const gesperrt = () => {
      throw new DOMException('gesperrt', 'SecurityError');
    };
    if (art.includes('lesen')) vi.spyOn(Storage.prototype, 'getItem').mockImplementation(gesperrt);
    if (art.includes('speichern')) vi.spyOn(Storage.prototype, 'setItem').mockImplementation(gesperrt);
    const eigenschaft = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')!;
    if (art === 'ansprechen') Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: gesperrt });
    try {
      await starte();
      await appDa();
      for (const r of ['Bibliothek', 'Statistik', 'Profil', 'Start']) {
        await tippe(within(nav()!).getByRole('button', { name: r }));
        await warte();
        expect(norm(q('main')!.textContent).length, r).toBeGreaterThan(10);
      }
      expect(await alleTitel()).toEqual(['Momo']);
      const ansicht = () => q('[data-uebersicht]')!.getAttribute('data-ansicht');
      const vorher = ansicht();
      const andere = vorher === 'liste' ? 'raster' : 'liste';
      await tippe(q(`[data-ansicht-wahl="${andere}"]`));
      expect(ansicht()).toBe(andere);
      // Die Wahl hält über einen Seitenwechsel …
      await tippe(within(nav()!).getByRole('button', { name: 'Statistik' }));
      expect(await alleTitel()).toEqual(['Momo']);
      expect(ansicht()).toBe(andere);
      const e = (await import('@/storage')).createEinstellungRepository();
      await e.speichern('stil', 'fensterplatz');
      expect(await e.lesen('stil')).toBe('fensterplatz');
      // … aber nicht über das Beenden der App.
      await starte();
      await appDa();
      expect(await alleTitel()).toEqual(['Momo']);
      expect(ansicht()).toBe(vorher);
    } finally {
      Object.defineProperty(globalThis, 'localStorage', eigenschaft);
    }
  });

  it('[REQ-189/AK-8] Android, nur eine Einstellung nicht lesbar: die übrige Designwahl bleibt, Gespeichertes wird nicht verändert', async () => {
    nativ();
    const id = (Object.keys(farbdesigns) as FarbdesignId[]).find((d) => farbdesigns[d].name === 'Nachtwald')!;
    localStorage.setItem('blaetterzeit.einstellung.farbdesign', id);
    localStorage.setItem('blaetterzeit.einstellung.stil', 'fensterplatz');
    const lesen = Storage.prototype.getItem;
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(function (this: Storage, k: string) {
      if (k.endsWith('.stil')) throw new Error('gesperrt');
      return lesen.call(this, k);
    });
    await starte();
    await appDa();
    const wurzel = q('[data-app-wurzel]')!;
    for (const [n, w] of Object.entries(farbVariablen(id)).filter(([k]) => k.startsWith('--bz-farbe-'))) expect(wurzel.style.getPropertyValue(n).trim(), n).toBe(w);
    vi.restoreAllMocks();
    expect(localStorage.getItem('blaetterzeit.einstellung.stil')).toBe('fensterplatz');
  });
});

describe('REQ-189 Bücher nicht lesbar', () => {
  it('[REQ-189/AK-11] Datenbank öffnet sich, Lesen der Bücher scheitert: Warnung nach genau zwei Versuchen; „Erneut versuchen“ bringt die Bücher zurück', async () => {
    nativ();
    await speichern(buch('Momo'));
    T.fehler = 99;
    T.stelle = 'lesen';
    await starte();
    await warnungDa();
    await warte(200);
    expect(T.gescheitert).toBe(2);
    expect(T.geoeffnet, 'je Versuch neu geöffnet').toBeGreaterThanOrEqual(2);
    for (const t of TEXTE) expect(norm(warnung()!.textContent).replace(/\s/g, '')).toContain(t.replace(/\s/g, ''));
    expect([nav(), q('[data-startseite]')]).toEqual([null, null]);
    T.fehler = 0;
    await tippe(knopf());
    await appDa();
    expect(await alleTitel()).toEqual(['Momo']);
    expect(T.geloescht).toBe(0);
  });

  it('[REQ-189/AK-11] Lesen gelingt beim zweiten Versuch: App startet normal, die Warnung erscheint nie', async () => {
    nativ();
    await speichern(buch('Momo'));
    T.fehler = 1;
    T.stelle = 'lesen';
    let gesehen = false;
    const beobachter = new MutationObserver(() => (gesehen ||= warnung() !== null));
    beobachter.observe(document.body, { childList: true, subtree: true });
    await starte();
    await appDa();
    beobachter.disconnect();
    expect([gesehen, T.gescheitert]).toEqual([false, 1]);
    expect(await alleTitel()).toEqual(['Momo']);
  });

  it.each([
    ['unbekannter Lesestatus', "status = 'kaputt'", ['Krabat', 'Momo']],
    ['unlesbare Zusatzangaben', "genres = '{kaputt', bewertungen = '[', sitzungen = 'x'", ['Defekt', 'Krabat', 'Momo']],
  ])('[REQ-189/AK-11] eine einzelne fehlerhafte Zeile (%s): App startet ohne Warnung mit den übrigen Büchern, die Zeile bleibt gespeichert', async (_, aenderung, erwartet) => {
    nativ();
    const defekt = buch('Defekt');
    await speichern(buch('Momo'), defekt, buch('Krabat'));
    const db = T.datei as SqlDatei;
    db.exec(`UPDATE buch SET ${aenderung} WHERE id = '${defekt.id}'`);
    const zeile = () => JSON.stringify(db.prepare('SELECT * FROM buch WHERE id = ?').all(defekt.id));
    const vorher = zeile();
    await starte();
    await appDa();
    expect((await alleTitel()).sort()).toEqual(erwartet);
    for (const r of ['Bibliothek', 'Statistik', 'Profil', 'Start']) {
      await tippe(within(nav()!).getByRole('button', { name: r }));
      await warte();
      expect(warnung(), r).toBeNull();
      expect(norm(q('main')!.textContent).length, r).toBeGreaterThan(10);
    }
    expect(zeile()).toBe(vorher);
  });
});

describe('REQ-189 Abgebrochene Einrichtung oder Migration', () => {
  /** Startet nach einem Abbruch neu; liefert, ob die Einrichtung vorher überhaupt abgebrochen wurde. */
  async function abbrechen(n: number) {
    vi.resetModules();
    T.verbunden.clear();
    Object.assign(T, { stelle: 'abbruch', bisAbbruch: n, fehler: Infinity, gescheitert: 0 });
    const ok = await (await import('@/storage')).speicherOeffnen().then(
      () => true,
      () => false,
    );
    Object.assign(T, { stelle: 'oeffnen', fehler: 0 });
    return !ok;
  }
  async function neueDatei(vorbereiten?: (db: SqlDatei) => void) {
    const modul = 'node:sqlite';
    const { DatabaseSync } = (await import(/* @vite-ignore */ modul)) as { DatabaseSync: new (p: string) => SqlDatei };
    const db = new DatabaseSync(':memory:');
    vorbereiten?.(db);
    T.datei = db;
    return db;
  }
  /** Bestand einer frühen Fassung (Schemaversion 2): zwei Bücher, eines mit Autor im alten Feld. */
  const anweisungenBis2 = async () => (await import('@/storage/sqlite/migrationen')).MIGRATIONEN.filter((m) => m.version <= 2).flatMap((m) => m.anweisungen);
  const schema = (db: SqlDatei) => JSON.stringify(db.prepare('SELECT type, name, sql FROM sqlite_master ORDER BY type, name').all());

  it.each(['neue Datenbank', 'Bestand mit Büchern'])('[REQ-189/AK-12] %s: Abbruch an jeder Stelle, der nächste Start läuft vollständig durch, alle Bücher sind da', async (art) => {
    nativ();
    const sql = await anweisungenBis2();
    const anlegen = () =>
      neueDatei(
        art === 'neue Datenbank'
          ? undefined
          : (db) => {
              for (const s of [...sql, 'CREATE TABLE schema_version (version INTEGER NOT NULL)']) db.exec(s);
              db.exec('INSERT INTO schema_version VALUES (1), (2)');
              db.exec("INSERT INTO buch (id, titel, status, autor, seitenanzahl, geaendert) VALUES ('m', 'Momo', 'ungelesen', 'Michael Ende', 300, 't'), ('k', 'Krabat', 'gelesen', NULL, NULL, 't')");
              db.exec("INSERT INTO buch_bild VALUES ('m', 'cover', 'm.jpg', 'k', 1, 't')");
            },
      );
    const lesen = async () => {
      vi.resetModules();
      T.verbunden.clear();
      const st = await import('@/storage');
      await st.speicherOeffnen();
      return st.createBookRepository().list();
    };
    const ungestoert = await anlegen();
    const soll = await lesen();
    expect(soll.map((b) => [b.titel, b.nachname, b.seitenanzahl])).toEqual(art === 'neue Datenbank' ? [] : [['Momo', 'Ende', 300], ['Krabat', undefined, undefined]]);
    let stellen = 0;
    for (let n = 0; ; n++) {
      const db = await anlegen();
      if (!(await abbrechen(n))) break;
      stellen += 1;
      expect(await lesen(), `Abbruch nach ${n} Anweisungen`).toEqual(soll);
      expect(schema(db), `Schema nach ${n} Anweisungen`).toBe(schema(ungestoert));
      if (art !== 'neue Datenbank') expect(db.prepare('SELECT datei FROM buch_bild').all().map((z) => z.datei)).toEqual(['m.jpg']);
    }
    expect(stellen).toBeGreaterThan(40);
    expect(T.geloescht).toBe(0);
  }, 60_000);

  it('[REQ-189/AK-12] ganze App: Abbruch mitten in der Migration, der nächste Start zeigt ohne Warnung die Bücher', async () => {
    nativ();
    await speichern(buch('Momo'));
    // Migrationen ab 3 stehen wieder aus, ihre Spalten und Tabellen gibt es schon.
    const db = T.datei as SqlDatei;
    db.exec('DELETE FROM schema_version WHERE version >= 3');
    await starte();
    await appDa();
    expect(T.gescheitert).toBe(0);
    expect(await alleTitel()).toEqual(['Momo']);
  });
});

describe('REQ-189 Hinweis bei langem Öffnen', () => {
  const HINWEIS = 'Einen Moment, deine Bücher werden vorbereitet …';
  const bild = () => norm(document.body.textContent);
  const weiter = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
  async function zeichne(eigenschaften: AppEigenschaften = {}) {
    vi.resetModules();
    T.verbunden.clear();
    const App = (await import('@/App')).default as unknown as ComponentType<AppEigenschaften>;
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] });
    render(<App {...eigenschaften} />);
  }

  it('[REQ-189/AK-13] Android: bis 2 Sekunden nur der Hintergrund, danach mittig der Hinweis; er verschwindet, sobald das Öffnen gelingt', async () => {
    nativ();
    await speichern(buch('Momo'));
    let ok = () => {};
    T.halt = new Promise<void>((r) => (ok = r));
    await zeichne();
    for (const ms of [0, 1000, 990]) {
      await weiter(ms);
      expect(bild()).toBe('');
      expect(q('[data-app-wurzel]')!.style.backgroundColor).not.toBe('');
    }
    await weiter(20);
    expect(bild()).toBe(HINWEIS);
    expect([nav(), warnung(), q('button')]).toEqual([null, null, null]);
    let mittig = false;
    for (let e = screen.getByText(HINWEIS).parentElement; e && e !== document.body; e = e.parentElement)
      mittig ||= (e.style.alignItems === 'center' && e.style.justifyContent === 'center') || e.style.placeItems === 'center' || e.style.margin === 'auto';
    expect(mittig, 'mittig').toBe(true);
    await weiter(30_000);
    expect(bild()).toBe(HINWEIS);
    ok();
    await weiter(50);
    vi.useRealTimers();
    await appDa();
    expect(screen.queryByText(HINWEIS)).toBeNull();
    expect(await alleTitel()).toEqual(['Momo']);
  });

  it('[REQ-189/AK-13] beide Versuche zählen zusammen; mit der Warnung verschwindet der Hinweis und kommt bei „Erneut versuchen“ nicht wieder', async () => {
    const offen: (() => void)[] = [];
    const speicherOeffnen = () => new Promise<void>((_, f) => void offen.push(() => f(new Error('Test'))));
    const scheitere = async () => {
      expect(offen).toHaveLength(1);
      offen.shift()!();
      await weiter(1);
    };
    await zeichne({ speicherOeffnen });
    await weiter(1500);
    await scheitere();
    expect(bild()).toBe('');
    await weiter(600);
    expect(bild()).toBe(HINWEIS);
    await scheitere();
    expect(warnung()).not.toBeNull();
    expect(bild()).not.toContain(HINWEIS);
    await act(async () => void fireEvent.click(knopf()));
    await weiter(5000);
    expect(warnung()).not.toBeNull();
    expect(bild()).not.toContain(HINWEIS);
  });

  it('[REQ-189/AK-13] Öffnen gelingt vor Ablauf von 2 Sekunden: der Hinweis erscheint nie', async () => {
    await zeichne({ speicherOeffnen: () => new Promise<void>((ok) => void setTimeout(ok, 1900)) });
    await weiter(1890);
    expect(bild()).toBe('');
    for (let i = 0; i < 10; i++) {
      await weiter(300);
      expect(bild()).not.toContain(HINWEIS);
    }
    expect(nav()).not.toBeNull();
  });

  it('[REQ-189/AK-13] Web-Prototyp: der Hinweis erscheint nie', async () => {
    await zeichne();
    for (let i = 0; i < 10; i++) {
      expect(bild()).not.toContain(HINWEIS);
      expect(nav()).not.toBeNull();
      await weiter(500);
    }
  });
});

describe('REQ-189 Speicherwarnung', () => {
  it('[REQ-189/AK-2] vier Bestandteile im genauen Wortlaut, bildschirmfüllend, „Bitte die App nicht deinstallieren“ hervorgehoben', async () => {
    const speicherOeffnen = vi.fn(() => Promise.reject(new Error('Test')));
    await starte({ speicherOeffnen });
    await warnungDa();
    expect(speicherOeffnen).toHaveBeenCalledTimes(2);
    const w = warnung()!;
    const text = norm(w.textContent).replace(/\s/g, '');
    let ab = 0;
    for (const t of TEXTE) {
      const i = text.indexOf(t.replace(/\s/g, ''), ab);
      expect(i, t).toBeGreaterThanOrEqual(0);
      ab = i + 1;
    }
    expect(text, 'kein weiterer Text').toHaveLength(TEXTE.join('').replace(/\s/g, '').length);
    expect(within(w).getByRole('heading', { name: TEXTE[0] })).toBeInTheDocument();
    expect(within(w).getByRole('button', { name: TEXTE[2] })).toBe(knopf());
    expect(knopf()).toBeEnabled();
    const fett = qa('*', w).filter((e) => norm(e.textContent).replace(/[.,]$/, '') === 'Bitte die App nicht deinstallieren');
    expect(fett.some((e) => /^(STRONG|B)$/.test(e.tagName) || Number(e.style.fontWeight) >= 600 || e.style.fontWeight === 'bold'), 'hervorgehoben').toBe(true);
    // bildschirmfüllend: die Ansicht oder ein umgebendes Element deckt den Bildschirm fest ab
    let voll = false;
    for (let e: HTMLElement | null = w; e && e !== document.body; e = e.parentElement)
      voll ||= (e.style.position === 'fixed' && /^0(px)?$/.test(e.style.inset || e.style.top)) || /^100(d|s|l)?vh$/.test(e.style.minHeight || e.style.height);
    expect(voll, 'bildschirmfüllend').toBe(true);
    expect(nav()).toBeNull();
  });

  it('[REQ-189/AK-3] Silbentrennung in der ganzen Ansicht abgeschaltet, keine weichen Trennstellen', async () => {
    await starte({ speicherOeffnen: () => Promise.reject(new Error('Test')) });
    await warnungDa();
    const trennung = (e: HTMLElement) => e.style.getPropertyValue('hyphens') || (e.style as unknown as Record<string, string>).hyphens || '';
    // Regel am Element selbst oder in einem Stylesheet der App, das genau diese Ansicht trifft
    const module = import.meta.glob('/src/**/*.css', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
    const css = Object.values(module).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
    const regel = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].some(([, s, d]) => /data-speicherwarnung/.test(s) && /(^|[;\s])hyphens\s*:\s*(none|manual)/.test(d));
    expect(trennung(warnung()!) === 'none' || trennung(warnung()!) === 'manual' || regel).toBe(true);
    for (const e of qa('*', warnung()!)) expect(trennung(e), e.outerHTML).not.toBe('auto');
    expect(warnung()!.textContent).not.toContain('\u00AD');
    expect(q('wbr', warnung()!)).toBeNull();
  });

  it.each(['läuft noch', 'ist gescheitert'])('[REQ-189/AK-4] Öffnen %s, Update-Fenster steht an: keine Seite, kein Fenster, nichts gelesen oder gespeichert', async (lage) => {
    await speichern(buch('Momo'));
    localStorage.clear();
    localStorage.setItem(GESEHEN, '0.18.1');
    const oeffnen = vi.spyOn(indexedDB, 'open');
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const stand = JSON.stringify({ ...localStorage });
    const { speicherOeffnen, erledige, alleScheitern } = gesteuert();
    await starte({ speicherOeffnen });
    if (lage === 'ist gescheitert') await alleScheitern();
    await warte(300);
    expect(warnung() !== null).toBe(lage === 'ist gescheitert');
    expect([nav(), updateFenster(), q('[data-startseite]'), screen.queryByRole('dialog')]).toEqual([null, null, null, null]);
    expect(oeffnen, 'Datenbank').not.toHaveBeenCalled();
    expect(setItem, 'Einstellungen').not.toHaveBeenCalled();
    expect(JSON.stringify({ ...localStorage })).toBe(stand);
    // danach startet alles, auch das Update-Fenster
    if (lage === 'ist gescheitert') await tippe(knopf());
    await erledige('ok');
    await appDa();
    await vi.waitFor(() => expect(updateFenster()).not.toBeNull(), W);
  });

  it('[REQ-189/AK-4] Android, gescheitert: keine Anweisung erreicht die Datenbank', async () => {
    nativ();
    await speichern(buch('Momo'));
    localStorage.setItem(GESEHEN, '0.18.1');
    T.fehler = 99;
    await starte();
    await warnungDa();
    await warte(300);
    expect(T.anweisungen).toEqual([]);
    expect([nav(), updateFenster()]).toEqual([null, null]);
    expect(localStorage.getItem(GESEHEN)).toBe('0.18.1');
  });

  it('[REQ-189/AK-5] Knopf während des Versuchs inaktiv (weiteres Antippen löst nichts aus), danach startet die App mit allen Büchern', async () => {
    await speichern(buch('Momo'), buch('Krabat'));
    const { speicherOeffnen, erledige, alleScheitern } = gesteuert();
    await starte({ speicherOeffnen });
    await alleScheitern();
    expect(speicherOeffnen).toHaveBeenCalledTimes(2);
    await tippe(knopf());
    expect(speicherOeffnen).toHaveBeenCalledTimes(3);
    expect(warnung(), 'Warnung bleibt während des Versuchs').not.toBeNull();
    expect(knopf()).toBeDisabled();
    await tippe(knopf());
    expect(speicherOeffnen).toHaveBeenCalledTimes(3);
    await erledige('ok');
    await appDa();
    expect(await alleTitel()).toEqual(['Krabat', 'Momo']);
  });

  it('[REQ-189/AK-6] weiterer Fehler: Warnung bleibt, Knopf wieder aktiv; mehrfach wiederholbar, danach Erfolg', async () => {
    const { speicherOeffnen, erledige, alleScheitern } = gesteuert();
    await starte({ speicherOeffnen });
    await alleScheitern();
    for (let i = 0; i < 3; i++) {
      const vorher = speicherOeffnen.mock.calls.length;
      await tippe(knopf());
      expect(speicherOeffnen.mock.calls.length, `Versuch ${i + 1}`).toBeGreaterThan(vorher);
      expect(knopf()).toBeDisabled();
      await alleScheitern();
      expect(warnung()).not.toBeNull();
      expect(knopf()).toBeEnabled();
      expect(nav()).toBeNull();
    }
    await tippe(knopf());
    await erledige('ok');
    await appDa();
  });

  it('[REQ-189/AK-8] Web-Prototyp mit gesperrtem Browser-Speicher: App startet ohne Warnung und ist bedienbar', async () => {
    vi.stubGlobal('indexedDB', {
      open: () => {
        throw new DOMException('gesperrt', 'SecurityError');
      },
    });
    await starte();
    await appDa();
    await warte(200);
    expect(warnung()).toBeNull();
    expect(await alleTitel()).toEqual([]);
  });

  it('[REQ-189/AK-9] Öffnen dauert 60 Sekunden: keine Warnung, kein zweiter Versuch, danach startet die App normal', async () => {
    await speichern(buch('Momo'));
    vi.resetModules();
    const App = (await import('@/App')).default as unknown as ComponentType<AppEigenschaften>;
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] });
    const speicherOeffnen = vi.fn(() => new Promise<void>((ok) => void setTimeout(ok, 60_000)));
    render(<App speicherOeffnen={speicherOeffnen} />);
    for (let s = 0; s < 59; s++) {
      await act(() => vi.advanceTimersByTimeAsync(1000));
      expect(warnung(), `nach ${s + 1} s`).toBeNull();
      expect(nav()).toBeNull();
    }
    expect(speicherOeffnen).toHaveBeenCalledTimes(1);
    await act(() => vi.advanceTimersByTimeAsync(2000));
    vi.useRealTimers();
    await appDa();
    expect(await alleTitel()).toEqual(['Momo']);
  });

  it('[REQ-189/AK-10] Farben von „Nachtwald“ und Schrift „Work Sans“; ohne eigene Wahl die Standardwerte', async () => {
    const id = (Object.keys(farbdesigns) as FarbdesignId[]).find((d) => farbdesigns[d].name === 'Nachtwald')!;
    /** Wert einer CSS-Variablen, wie ihn die Ansicht erbt. */
    const geerbt = (name: string) => {
      for (let e: HTMLElement | null = warnung(); e; e = e.parentElement) {
        const w = e.style.getPropertyValue(name).trim();
        if (w) return w;
      }
      return '';
    };
    const farben = (d?: FarbdesignId) => Object.entries(farbVariablen(d)).filter(([n]) => n.startsWith('--bz-farbe-'));
    const pruefe = async (d: FarbdesignId | undefined, folge: string) => {
      const soll = farben(d);
      expect(soll.length).toBeGreaterThan(5);
      await starte({ speicherOeffnen: () => Promise.reject(new Error('Test')) });
      await warnungDa();
      await vi.waitFor(() => {
        for (const [n, w] of soll) expect(geerbt(n), n).toBe(w);
        for (const n of ['--bz-schrift', '--bz-schrift-ueberschrift']) expect(geerbt(n), n).toBe(folge);
      }, W);
    };
    await pruefe(undefined, schriften.system.folge);
    localStorage.setItem('blaetterzeit.einstellung.farbdesign', id);
    localStorage.setItem('blaetterzeit.einstellung.schriftText', 'worksans');
    localStorage.setItem('blaetterzeit.einstellung.schriftUeberschrift', 'worksans');
    await pruefe(id, schriften.worksans.folge);
  });
});
