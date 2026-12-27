import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const plugin = vi.hoisted(() => ({ nativ: false, oeffnenFehler: 0, sqlFehler: 0, leseFehler: 0, zeilen: [] as object[], protokoll: [] as string[] }));
vi.mock('@capacitor/core', async (original) => ({
  ...(await original<object>()),
  Capacitor: { isNativePlatform: () => plugin.nativ, getPlatform: () => (plugin.nativ ? 'android' : 'web') },
}));
/** Verhält sich wie das Plugin: Eine angelegte Verbindung bleibt nativ bestehen, bis sie geschlossen oder abgeglichen wird. */
vi.mock('@capacitor-community/sqlite', () => {
  const nativ = new Set<string>();
  class SQLiteConnection {
    async checkConnectionsConsistency() {
      nativ.clear();
      return { result: false };
    }
    async isConnection() {
      return { result: false };
    }
    async createConnection(name: string) {
      if (nativ.has(name)) throw new Error(`Connection ${name} already exists`);
      nativ.add(name);
      plugin.protokoll.push('anlegen');
      return {
        open: async () => {
          plugin.protokoll.push('öffnen');
          if (plugin.oeffnenFehler-- > 0) throw new Error('unable to open database file');
        },
        run: async () => {
          if (plugin.sqlFehler-- > 0) throw new Error('disk I/O error');
        },
        query: async (sql: string) => {
          if (!/FROM buch\b/.test(sql)) return { values: [{ version: 999 }] };
          if (plugin.leseFehler-- > 0) throw new Error('database disk image is malformed');
          return { values: plugin.zeilen };
        },
      };
    }
    async closeConnection(name: string) {
      plugin.protokoll.push('schließen');
      if (!nativ.delete(name)) throw new Error('No available connection');
    }
  }
  return { CapacitorSQLite: {}, SQLiteConnection };
});

beforeEach(() => {
  vi.resetModules();
  Object.assign(plugin, { nativ: false, oeffnenFehler: 0, sqlFehler: 0, leseFehler: 0, zeilen: [], protokoll: [] });
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});

const q = (s: string) => document.querySelector<HTMLElement>(s);
const warte = () => act(() => new Promise<void>((r) => setTimeout(r, 20)));
const zeige = async (speicherOeffnen?: () => Promise<void>) => {
  const { default: App } = await import('@/App');
  return render(<App speicherOeffnen={speicherOeffnen} />);
};

describe('Datenbank öffnen (Android)', () => {
  it('nach einem Fehler beginnt der nächste Aufruf von vorn, die halb offene Verbindung wird geschlossen', async () => {
    const { sqliteOeffnen } = await import('@/storage/sqlite/capacitorSqlite');
    plugin.oeffnenFehler = 1;
    const [a, b] = [sqliteOeffnen(), sqliteOeffnen()];
    expect(a).toBe(b);
    await expect(a).rejects.toThrow('unable to open');
    plugin.sqlFehler = 1;
    await expect(sqliteOeffnen()).rejects.toThrow('disk I/O');
    const v = await sqliteOeffnen();
    expect(await sqliteOeffnen()).toBe(v);
    expect(plugin.protokoll).toEqual(['anlegen', 'öffnen', 'schließen', 'anlegen', 'öffnen', 'schließen', 'anlegen', 'öffnen']);
  });

  it('kein Speicher weicht auf den Arbeitsspeicher aus; danach geht es ohne Neustart weiter', async () => {
    plugin.nativ = true;
    plugin.oeffnenFehler = 1000;
    const st = await import('@/storage');
    const buecher = st.createBookRepository();
    const zugriffe = [
      () => buecher.list(),
      () => st.createImageStore().get('x', 'cover'),
      () => st.createListenRepository().listen(),
      () => st.createZitatRepository().alle(),
      () => st.createProfilRepository().nameLesen(),
      () => st.createRegalRepository().regale(),
      () => st.createBingoRepository().alle(),
    ];
    for (const z of zugriffe) await expect(z(), String(z)).rejects.toThrow('unable to open');
    plugin.oeffnenFehler = 0;
    await expect(st.speicherOeffnen()).resolves.toBeUndefined();
    await expect(buecher.remove('x')).resolves.toBeUndefined();
  });
});

describe('Bücher lesen gehört zum Öffnen (Android)', () => {
  it('nicht lesbar: nicht geöffnet, Verbindung geschlossen, nächster Aufruf öffnet neu', async () => {
    const { sqliteOeffnen } = await import('@/storage/sqlite/capacitorSqlite');
    plugin.leseFehler = 1;
    await expect(sqliteOeffnen()).rejects.toThrow('malformed');
    expect(plugin.protokoll).toEqual(['anlegen', 'öffnen', 'schließen']);
    await expect(sqliteOeffnen()).resolves.toBeDefined();
  });

  it('dauerhaft nicht lesbar: Warnung nach zwei Versuchen; wieder lesbar: App startet', async () => {
    plugin.nativ = true;
    plugin.leseFehler = 2;
    await zeige();
    await warte();
    expect(plugin.leseFehler).toBe(0);
    expect(q('nav')).toBeNull();
    fireEvent.click(q('[data-speicher-erneut]')!);
    await warte();
    expect(q('[data-speicherwarnung]')).toBeNull();
    expect(q('nav')).not.toBeNull();
  });

  it('eine inhaltlich ungültige Zeile sperrt die App nicht', async () => {
    plugin.zeilen = [{ id: 'x', titel: null, status: 'unbekannt' }];
    const { sqliteOeffnen } = await import('@/storage/sqlite/capacitorSqlite');
    await expect(sqliteOeffnen()).resolves.toBeDefined();
  });
});

describe('Einstellungen und Ansichten bei gesperrtem localStorage', () => {
  it.each([true, false])('halten bis zum Neustart im Arbeitsspeicher, Gespeichertes bleibt lesbar (Android: %s)', async (nativ) => {
    plugin.nativ = nativ;
    localStorage.setItem('blaetterzeit.einstellung.farbdesign', 'nachtwald');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('voll');
    });
    const st = await import('@/storage');
    const e = st.createEinstellungRepository();
    const a = st.createAnsichtRepository();
    await e.speichern('stil', 'fensterplatz');
    await a.speichern('alle', 'liste');
    expect([await e.lesen('stil'), await e.lesen('farbdesign'), await a.lesen('alle')]).toEqual(['fensterplatz', 'nachtwald', 'liste']);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('gesperrt');
    });
    expect([await e.lesen('stil'), await e.lesen('farbdesign'), await a.lesen('alle')]).toEqual(['fensterplatz', undefined, 'liste']);
  });
});

describe('Hinweis bei langem Öffnen', () => {
  const hinweis = () => q('[data-speicher-laedt]');
  afterEach(() => vi.useRealTimers());
  const start = async () => {
    const { default: App } = await import('@/App');
    vi.useFakeTimers();
    const ende: { ok: () => void; fehler: () => void }[] = [];
    render(<App speicherOeffnen={() => new Promise<void>((ok, f) => void ende.push({ ok, fehler: () => f(new Error('zu')) }))} />);
    return { ende, weiter: (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms)) };
  };

  it.each(['ok', 'fehler'] as const)('erst nach 2 Sekunden, verschwindet bei Ausgang „%s“', async (art) => {
    const { ende, weiter } = await start();
    await weiter(1900);
    expect(hinweis()).toBeNull();
    expect(q('[data-app-wurzel]')!.textContent).toBe('');
    await weiter(200);
    expect(hinweis()!.textContent).toBe('Einen Moment, deine Bücher werden vorbereitet …');
    expect(hinweis()!.getAttribute('role')).toBe('status');
    expect(q('nav')).toBeNull();
    while (ende.length > 0) {
      ende.shift()![art]();
      await weiter(1);
    }
    expect(hinweis()).toBeNull();
    expect(q(art === 'ok' ? 'nav' : '[data-speicherwarnung]')).not.toBeNull();
  });

  it('die stille Wiederholung beginnt die 2 Sekunden nicht von vorn', async () => {
    const { ende, weiter } = await start();
    await weiter(1500);
    ende.shift()!.fehler();
    await weiter(600);
    expect(hinweis()).not.toBeNull();
  });

  it('Web: nie', async () => {
    const { default: App } = await import('@/App');
    vi.useFakeTimers();
    render(<App />);
    expect(hinweis()).toBeNull();
    await act(() => vi.advanceTimersByTimeAsync(5000));
    expect(hinweis()).toBeNull();
  });
});

describe('Start der App (REQ-189)', () => {
  it('Web: sofort da, ohne Zwischenzustand', async () => {
    await zeige();
    expect(q('nav')).not.toBeNull();
  });

  it('Android: ein Fehler wird still behoben', async () => {
    plugin.nativ = true;
    plugin.oeffnenFehler = 1;
    await zeige();
    expect(q('nav')).toBeNull();
    await warte();
    expect(q('[data-speicherwarnung]')).toBeNull();
    expect(q('nav')).not.toBeNull();
    expect(plugin.protokoll.filter((p) => p === 'öffnen')).toHaveLength(2);
  });

  it('Warnung nach zwei Fehlern, nichts anderes startet; „Erneut versuchen“ je ein Versuch', async () => {
    let ende: (() => void) | undefined;
    let scheitern = true;
    const oeffnen = vi.fn(() => (scheitern ? Promise.reject(new Error('zu')) : new Promise<void>((r) => (ende = r))));
    const quelle = await import('@/buecher/buchQuelle');
    const spione = [vi.spyOn(quelle, 'standardRepository'), vi.spyOn(quelle, 'standardListenRepository'), vi.spyOn(quelle, 'standardBildspeicher')];
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    await zeige(oeffnen);
    await warte();
    expect(oeffnen).toHaveBeenCalledTimes(2);
    expect(q('[data-speicherwarnung]')!.textContent).toBe(
      'Deine Bücher konnten nicht geladen werdenAn deinen gespeicherten Daten wurde nichts geändert.Erneut versuchen' +
        'Hilft das nicht? Starte dein Handy neu und öffne die App noch einmal. Bitte die App nicht deinstallieren, sonst gehen deine Daten verloren.',
    );
    const knopf = () => q('[data-speicher-erneut]') as HTMLButtonElement;
    fireEvent.click(knopf());
    expect(knopf().disabled).toBe(true);
    await warte();
    expect(oeffnen).toHaveBeenCalledTimes(3);
    expect(knopf().disabled).toBe(false);
    expect(q('nav')).toBeNull();
    for (const s of spione) expect(s).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalled();
    scheitern = false;
    fireEvent.click(knopf());
    await warte();
    expect(knopf().disabled).toBe(true);
    await act(async () => ende!());
    expect(q('[data-speicherwarnung]')).toBeNull();
    expect(q('nav')).not.toBeNull();
  });
});
