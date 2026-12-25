import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useBingo } from '@/bingo/useBingo';
import { feldSetzen, geschafftSetzen, neueKarte, restWuerfeln, starten, type BingoKarte } from '@/domain/bingo';
import StartAnsicht from '@/start/StartAnsicht';
import { InMemoryBingoRepository, InMemoryEinstellungRepository } from '@/storage';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';

const PNG = 'data:image/png;base64,AAAA';
const LADEFEHLER = 'Dein Bingo konnte nicht geladen werden';
const SPEICHERFEHLER = 'Konnte nicht gespeichert werden. Bitte versuche es erneut.';
const $ = (s: string) => document.querySelector<HTMLElement>(s);
const ruhe = (ms = 40) => act(async () => void (await new Promise((r) => setTimeout(r, ms))));
const klick = async (s: string) => {
  expect($(s), s).not.toBeNull();
  fireEvent.click($(s)!);
  await ruhe();
};
const kaputt = () => Promise.reject(new Error('kaputt'));

let repo: InMemoryBingoRepository;
let jetzt: Date;
const uhr = () => jetzt;
const hook = async () => {
  const h = renderHook(() => useBingo(repo, uhr));
  await ruhe();
  return h.result;
};
const start = async (gross = false) => {
  const einst = new InMemoryEinstellungRepository();
  if (gross) await einst.speichern('startBingoAnsicht', 'gross');
  render(<StartAnsicht repository={new InMemoryBookRepository()} bingoRepository={repo} einstellungRepository={einst} jetzt={uhr} />);
  await ruhe();
};
/** Laufende Karte 2027 mit einem Bild. */
const laufende = async (): Promise<BingoKarte> => {
  const bildId = await repo.bildSpeichern(PNG);
  const karte = starten(feldSetzen(restWuerfeln(neueKarte(2027, 3), () => 0), 0, { text: 'Meer', deko: { art: 'bild', bildId } }));
  await repo.speichern(karte);
  return karte;
};

beforeEach(() => {
  repo = new InMemoryBingoRepository();
  jetzt = new Date(2027, 2, 10, 12);
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Laden scheitert', () => {
  it.each(['alle', 'unlesbareJahre', 'bildListe', 'bildLoeschen', 'loeschen'] as const)('ein einmaliger Fehler von %s lässt die laufende Karte stehen', async (stelle) => {
    const karte = await laufende();
    await repo.bildSpeichern(`${PNG}WAISE`);
    await repo.speichern(neueKarte(2026));
    vi.spyOn(repo, stelle).mockImplementationOnce(kaputt);
    const h = await hook();
    expect(h.current.karten).toEqual([karte]);
    expect(h.current.ladefehler).toBe(false);
  });

  it('dauerhafter Fehler: nichts lässt sich ändern, anlegen oder löschen; „Erneut versuchen“ lädt die Karte', async () => {
    const karte = await laufende();
    const alle = vi.spyOn(repo, 'alle').mockImplementation(kaputt);
    const h = await hook();
    expect(alle).toHaveBeenCalledTimes(2);
    expect(h.current.karten).toBeUndefined();
    await act(async () => {
      h.current.aendern(2027, (k) => feldSetzen(k, 0, { text: 'X' }));
      h.current.loeschen(2027);
      expect(await h.current.feldMitBild(2027, 0, 'X', 'bild', PNG)).toBe(false);
    });
    expect(await repo.laden(2027)).toEqual(karte);
    expect(await repo.bildListe()).toHaveLength(1);

    cleanup();
    await start();
    const kachel = () => $('[data-start-abschnitt="bingo"]')!;
    expect(kachel()).toHaveTextContent(LADEFEHLER);
    expect(kachel()).not.toHaveTextContent('anlegen');
    await klick('[data-start-bingo]');
    expect($('[data-bingo-seite]')).toHaveTextContent(LADEFEHLER);
    for (const s of ['[data-bingo-feld]', '[data-bingo-groesse]', '[data-bingo-starten]', '[data-bingo-loeschen]']) expect($(s), s).toBeNull();
    alle.mockRestore();
    await klick('[data-bingo-erneut]');
    expect($('[data-bingo-ladefehler]')).toBeNull();
    expect($('[data-bingo-feld="0"]')).toHaveTextContent('Meer');
  });

  it('unlesbare Karte: kein Bild wird aufgeräumt, ihr Jahr ist gesperrt, andere Jahre nicht', async () => {
    jetzt = new Date(2027, 11, 5);
    const bild = await repo.bildSpeichern(PNG);
    vi.spyOn(repo, 'unlesbareJahre').mockResolvedValue([2027]);
    await start();
    expect(await repo.bildListe()).toEqual([bild]);
    expect($('[data-start-abschnitt="bingo"]')).toHaveTextContent(LADEFEHLER);
    await klick('[data-start-bingo="2027"]');
    expect($('[data-bingo-feld]')).toBeNull();
    await klick('[data-bingo-jahr="2028"]');
    await klick('[data-bingo-groesse="3"]');
    expect((await repo.alle()).map((k) => k.jahr)).toEqual([2028]);
  });
});

describe('Speichern scheitert', () => {
  it('nimmt die Anzeige zurück, meldet es, und die nächste Änderung wird gespeichert', async () => {
    const karte = feldSetzen(neueKarte(2027, 3), 0, { text: 'Alt' });
    await repo.speichern(karte);
    const h = await hook();
    vi.spyOn(repo, 'speichern').mockImplementationOnce(kaputt);
    const text = (i: number, t: string) => act(async () => h.current.aendern(2027, (k) => feldSetzen(k, i, { text: t })));
    await text(0, 'Neu');
    expect(h.current.karten).toEqual([karte]);
    expect(h.current.speicherfehler).toBe(true);
    await text(1, 'Zweites');
    expect(h.current.speicherfehler).toBe(false);
    expect((await repo.laden(2027))!.felder.slice(0, 2).map((f) => f.text)).toEqual(['Alt', 'Zweites']);
    expect(h.current.karten).toEqual(await repo.alle());
  });

  it('feldMitBild meldet den Fehler und hinterlässt weder Feld noch Bild', async () => {
    const h = await hook();
    vi.spyOn(repo, 'speichern').mockImplementationOnce(kaputt);
    await act(async () => expect(await h.current.feldMitBild(2027, 0, 'Meer', 'bild', PNG)).toBe(false));
    expect(h.current.karten).toEqual([]);
    expect(await repo.bildListe()).toEqual([]);
    await act(async () => expect(await h.current.feldMitBild(2027, 0, 'Meer', 'bild', PNG)).toBe(true));
    expect((await repo.laden(2027))!.felder[0].text).toBe('Meer');
  });

  it('scheitert das Löschen, erscheint die Karte wieder', async () => {
    const karte = await laufende();
    const h = await hook();
    vi.spyOn(repo, 'loeschen').mockImplementationOnce(kaputt);
    await act(async () => h.current.loeschen(2027));
    expect(h.current.karten).toEqual([karte]);
    expect(h.current.speicherfehler).toBe(true);
    await act(async () => h.current.loeschen(2027));
    expect(h.current.karten).toEqual([]);
    expect(await repo.alle()).toEqual([]);
  });

  it('zeigt den Hinweis beim Ausfüllen und nach dem Zurück auf der Startseite', async () => {
    await start();
    await klick('[data-start-bingo]');
    vi.spyOn(repo, 'speichern').mockImplementationOnce(kaputt);
    await klick('[data-bingo-rest-wuerfeln]');
    expect($('[data-bingo-speicherfehler]')).toHaveTextContent(SPEICHERFEHLER);
    expect($('[data-bingo-feld="0"]')!.dataset.zustand).toBe('leer');
    await klick('[data-bingo-schliessen]');
    expect($('[data-start-abschnitt="bingo"]')).toHaveTextContent(SPEICHERFEHLER);
  });

  it('beim Spielen: kein Stempel für eine Reihe, die nicht gespeichert ist', async () => {
    let karte = await laufende();
    for (const i of [0, 1]) karte = geschafftSetzen(karte, i, { buchId: `b${i}`, titel: 'T', datum: '2027-01-02' });
    await repo.speichern(karte);
    const buecher = new InMemoryBookRepository();
    await buecher.save({ id: '18600000-0000-4000-8000-000000000001', titel: 'Der Hafen', status: 'gelesen', beendetAm: '2027-03-01' });
    const einst = new InMemoryEinstellungRepository();
    await einst.speichern('startBingoAnsicht', 'gross');
    render(<StartAnsicht repository={buecher} bingoRepository={repo} einstellungRepository={einst} jetzt={uhr} />);
    await ruhe();
    await klick('[data-bingo-feld="2"]');
    await klick('[data-bingo-buch]');
    vi.spyOn(repo, 'speichern').mockImplementationOnce(kaputt);
    await klick('[data-bingo-geschafft]');
    await ruhe(400);
    expect($('[data-bingo-speicherfehler]')).toHaveTextContent(SPEICHERFEHLER);
    expect($('[data-bingo-feld="2"]')!.dataset.zustand).toBe('offen');
    expect($('[data-start-abschnitt="bingo"]')!.textContent).not.toContain('BINGO!');
  });
});

describe('Bingo-Seite über Neujahr offen (REQ-186, AK-1)', () => {
  it('nach der Rückkehr in die App gilt das neue Jahr; eine offene Rückfrage entfällt', async () => {
    jetzt = new Date(2027, 11, 31, 23, 59);
    const entwurf = restWuerfeln(neueKarte(2027, 3), () => 0);
    await repo.speichern(entwurf);
    await start();
    await klick('[data-start-bingo]');
    await klick('[data-bingo-starten]');
    jetzt = new Date(2028, 0, 1, 0, 1);
    // Noch vor dem nächsten Takt: Der alte Entwurf startet nicht mehr.
    await klick('[data-rueckfrage-ja]');
    expect((await repo.laden(2027))!.gestartet).toBe(false);
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    await ruhe();
    expect($('[data-bingo-seite="2028"]')).not.toBeNull();
    expect($('[data-bingo-stand]')).toHaveTextContent('Für 2028 · 0 von 25');
  });

  it('„Karte löschen“ für das alte Jahr trifft nicht das neue', async () => {
    jetzt = new Date(2027, 11, 31, 23, 59);
    await laufende();
    await start();
    await klick('[data-start-bingo]');
    await klick('[data-bingo-loeschen]');
    jetzt = new Date(2028, 0, 1, 0, 1);
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    await ruhe();
    expect($('[data-bingo-rueckfrage]')).toBeNull();
    expect($('[data-bingo-seite="2028"]')).not.toBeNull();
    expect((await repo.alle()).map((k) => k.jahr)).toEqual([2027]);
  });
});
