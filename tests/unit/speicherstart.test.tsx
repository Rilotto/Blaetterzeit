import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const plugin = vi.hoisted(() => ({ nativ: false, oeffnenFehler: 0, sqlFehler: 0, protokoll: [] as string[] }));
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
        query: async () => ({ values: [{ version: 999 }] }),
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
  Object.assign(plugin, { nativ: false, oeffnenFehler: 0, sqlFehler: 0, protokoll: [] });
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
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('voll');
    });
    await expect(st.createEinstellungRepository().speichern('stil', 'feuilleton')).rejects.toThrow('voll');
    plugin.oeffnenFehler = 0;
    await expect(st.speicherOeffnen()).resolves.toBeUndefined();
    await expect(buecher.remove('x')).resolves.toBeUndefined();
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
