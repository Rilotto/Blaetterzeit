import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import { AENDERUNGEN, aenderungenSeit, versionVergleichen, type VersionsAenderungen } from '@/domain/aenderungen';
import { einstellungsstandLesen, updatePruefen } from '@/aenderungen/updatePruefen';
import { APP_VERSION } from '@/plattform/version';
import { InMemoryEinstellungRepository, type EinstellungRepository } from '@/storage';
import { farbdesigns } from '@/theme';

const DEMO: Buch = { id: '11111111-1111-4111-8111-111111111111', titel: 'Demo', status: 'ungelesen' };
vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [{ id: '11111111-1111-4111-8111-111111111111', titel: 'Demo', status: 'ungelesen' }] }));

const e = (version: string): VersionsAenderungen => ({ version, punkte: [{ stichwort: 'Neu', text: version }] });
const LISTE = [e('0.19.0'), e('0.18.2'), e('0.18.1')];
const versionen = (l: VersionsAenderungen[]) => l.map((v) => v.version);

describe('Änderungseinträge (REQ-165)', () => {
  it('vergleicht zahlenweise und filtert nach zuletzt gesehener und aktueller Version', () => {
    expect(versionVergleichen('0.18.10', '0.18.9')).toBeGreaterThan(0);
    expect(versionVergleichen('0.9.0', '0.18.1')).toBeLessThan(0);
    expect(versionVergleichen('0.18', '0.18.0')).toBe(0);
    expect(versionen(aenderungenSeit('0.18.1', '0.19.0', [...LISTE].reverse()))).toEqual(['0.19.0', '0.18.2']);
    expect(versionen(aenderungenSeit(undefined, '0.18.2', LISTE))).toEqual(['0.18.2', '0.18.1']);
  });

  it('die laufende Version hat einen Eintrag mit Stichwort und Text', () => {
    const eintrag = AENDERUNGEN.find((v) => v.version === APP_VERSION)!;
    expect(eintrag.punkte.length).toBeGreaterThan(0);
    for (const p of eintrag.punkte) expect(p.stichwort.trim() && p.text.trim()).toBeTruthy();
  });
});

describe('updatePruefen', () => {
  const ja = async () => true;
  const nein = async () => false;
  it('Neuinstallation, erstes Update, gleiche Version, Version ohne Eintrag, ältere App', async () => {
    expect(await updatePruefen({ einstellungen: false }, nein, '0.18.1', LISTE)).toEqual({ versionen: [], sofortMerken: true });
    expect(versionen((await updatePruefen({ einstellungen: false }, ja, '0.18.1', LISTE)).versionen)).toEqual(['0.18.1']);
    expect(versionen((await updatePruefen({ einstellungen: true }, nein, '0.18.1', LISTE)).versionen)).toEqual(['0.18.1']);
    expect(await updatePruefen({ gesehen: '0.19.0', einstellungen: true }, ja, '0.19.0', LISTE)).toEqual({ versionen: [], sofortMerken: false });
    expect(await updatePruefen({ gesehen: '0.19.0', einstellungen: true }, ja, '0.19.1', LISTE)).toEqual({ versionen: [], sofortMerken: true });
    expect(await updatePruefen({ gesehen: '0.19.0', einstellungen: true }, ja, '0.18.1', LISTE)).toEqual({ versionen: [], sofortMerken: false });
  });

  it('Einstellungsstand: die gesehene Version allein ist keine Einstellung', async () => {
    const r = new InMemoryEinstellungRepository();
    expect(await einstellungsstandLesen(r)).toEqual({ einstellungen: false });
    await r.speichern('zuletztGeseheneVersion', '0.18.1');
    expect(await einstellungsstandLesen(r)).toEqual({ gesehen: '0.18.1', einstellungen: false });
    await r.speichern('stil', 'fensterplatz');
    expect((await einstellungsstandLesen(r)).einstellungen).toBe(true);
  });
});

describe('Update-Fenster in der App', () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  const fenster = () => document.querySelector<HTMLElement>('[data-update-fenster]');
  const warte = () => act(async () => void (await new Promise((r) => setTimeout(r, 60))));
  // resetModules: jeder Test bekommt eigene Speicher-Instanzen der App.
  async function starte(einst: EinstellungRepository, vorher?: (q: typeof import('@/buecher/buchQuelle')) => Promise<void>) {
    const quelle = await import('@/buecher/buchQuelle');
    await vorher?.(quelle);
    const { default: App } = await import('@/App');
    render(<App einstellungRepository={einst} />);
    await warte();
  }

  it('nur Demodaten: kein Fenster, Version sofort gesehen', async () => {
    const einst = new InMemoryEinstellungRepository();
    await starte(einst);
    expect(fenster()).toBeNull();
    expect(await einst.lesen('zuletztGeseheneVersion')).toBe(APP_VERSION);
  });

  it('eigenes Buch ohne gesehene Version: Fenster mit Name; gesehen erst nach „Alles klar“', async () => {
    const einst = new InMemoryEinstellungRepository();
    await starte(einst, async (q) => {
      await (await q.standardRepository()).save({ ...DEMO, id: '22222222-2222-4222-8222-222222222222', titel: 'Momo' });
      await q.standardProfilRepository().nameSpeichern('Christine');
    });
    expect(fenster()!.querySelector('[data-update-titel]')).toHaveTextContent('Hey Christine, das ist neu:');
    expect([...fenster()!.querySelectorAll('[data-update-version="0.18.1"] [data-update-stichwort]')].map((s) => s.textContent)).toEqual(['Update-Fenster:', 'Versionsinfo:', 'Gelesen:', 'Beendet am:']);
    expect(fenster()!.querySelector('[data-update-version]')).toHaveAttribute('data-update-version', '0.19.1');
    expect(fenster()!.querySelector('[data-update-version="0.18.1"] [data-update-punkt]')).toHaveTextContent('Update-Fenster: Nach jedem Update siehst du hier kurz, was sich geändert hat.');
    expect(await einst.lesen('zuletztGeseheneVersion')).toBeUndefined();
    fireEvent.click(fenster()!.querySelector('[data-update-schliessen]')!);
    await warte();
    expect(fenster()).toBeNull();
    expect(await einst.lesen('zuletztGeseheneVersion')).toBe(APP_VERSION);
  });

  it('Farbdesign „Nachtwald“ gewählt: Fenster in „Pergament“, App bleibt; Android-Zurück schließt', async () => {
    const einst = new InMemoryEinstellungRepository();
    await einst.speichern('farbdesign', 'nachtlektuere');
    await starte(einst);
    expect(fenster()!.style.getPropertyValue('--bz-farbe-primaer')).toBe(farbdesigns.klassisch.werte.primaer);
    expect(document.querySelector<HTMLElement>('[data-app-wurzel]')!.style.getPropertyValue('--bz-farbe-primaer')).toBe(farbdesigns.nachtlektuere.werte.primaer);
    act(() => void window.dispatchEvent(new PopStateEvent('popstate')));
    await warte();
    expect(fenster()).toBeNull();
    expect(await einst.lesen('zuletztGeseheneVersion')).toBe(APP_VERSION);
  });

  it('Einstellungsspeicher nicht lesbar: App startet ohne Fenster und speichert nichts', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const speichern = vi.fn(async () => {});
    await starte({ lesen: async () => Promise.reject(new Error('gesperrt')), speichern });
    expect(document.querySelector('[data-app-wurzel] nav')).not.toBeNull();
    expect(fenster()).toBeNull();
    expect(speichern).not.toHaveBeenCalledWith('zuletztGeseheneVersion', expect.anything());
  });
});
