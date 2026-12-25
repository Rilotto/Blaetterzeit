import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Bildquelle } from '@/bild/bildquelle';
import { feldSetzen, neueKarte, restWuerfeln, type BingoKarte } from '@/domain/bingo';
import StartAnsicht from '@/start/StartAnsicht';
import { InMemoryBingoRepository } from '@/storage';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';

const $ = (s: string) => document.querySelector<HTMLElement>(s);
const $$ = (s: string) => Array.from(document.querySelectorAll<HTMLElement>(s));
const ruhe = (ms = 40) => act(async () => void (await new Promise((r) => setTimeout(r, ms))));
const klick = async (s: string) => {
  expect($(s), s).not.toBeNull();
  fireEvent.click($(s)!);
  await ruhe();
};
const feld = (i: number) => $(`[data-bingo-feld="${i}"]`)!;
const text = (i: number) => feld(i).querySelector('[data-bingo-aufgabe]')?.textContent ?? '';
const tippe = (wert: string) => fireEvent.change($('[data-bingo-text]')!, { target: { value: wert } });

const PNG = 'data:image/png;base64,AAAA';
let repo: InMemoryBingoRepository;
const galerie = vi.fn<() => Promise<string | null>>();
const bildquelle: Bildquelle = { scannen: async () => null, galerie };
const start = async (heute = new Date(2027, 2, 10, 12)) => {
  render(<StartAnsicht repository={new InMemoryBookRepository()} bingoRepository={repo} bildquelle={bildquelle} jetzt={() => heute} />);
  await ruhe();
};
const neustart = async () => {
  cleanup();
  await start();
  await klick('[data-start-bingo]');
};
const mitTexten = (k: BingoKarte, texte: Record<number, string>) => Object.entries(texte).reduce((x, [i, t]) => feldSetzen(x, Number(i), { text: t }), k);

beforeEach(() => {
  repo = new InMemoryBingoRepository();
  galerie.mockReset();
});
afterEach(cleanup);

describe('Bingo anlegen (REQ-181)', () => {
  it('neue Karte: ausfüllen, verwerfen, leeren, Neustart, zurück', async () => {
    await start();
    expect($('[data-start-abschnitt="bingo"]')!.textContent).toBe('Bingo 2027 anlegen');
    await klick('[data-start-bingo]');
    expect($('[data-bingo-titel]')!.textContent).toBe('Neues Bingo');
    expect($$('[data-bingo-feld][data-zustand="leer"]')).toHaveLength(25);
    expect($('[data-bingo-loeschen]')).toBeNull();
    await klick('[data-bingo-groesse="4"]');
    expect($$('[data-bingo-feld]')).toHaveLength(16);

    await klick('[data-bingo-feld="2"]');
    expect($('[data-bingo-uebernehmen]')).toBeDisabled();
    tippe('   ');
    expect($('[data-bingo-uebernehmen]')).toBeDisabled();
    tippe('x'.repeat(41));
    expect(($('[data-bingo-text]') as HTMLTextAreaElement).value).toHaveLength(40);
    act(() => void window.dispatchEvent(new PopStateEvent('popstate')));
    await ruhe();
    expect($('[data-blatt-bingofeld]')).toBeNull();
    expect($('[data-bingo-seite]')).not.toBeNull();
    expect(feld(2).dataset.zustand).toBe('leer');

    await klick('[data-bingo-feld="2"]');
    tippe('Cover mit Blumen');
    await klick('[data-bingo-uebernehmen]');
    expect(text(2)).toBe('Cover mit Blumen');
    await neustart();
    expect($('[data-bingo-groesse="4"]')).toHaveAttribute('aria-pressed', 'true');
    expect(text(2)).toBe('Cover mit Blumen');
    await klick('[data-bingo-feld="2"]');
    await klick('[data-bingo-leeren]');
    expect(feld(2).textContent).toBe('+');
    await klick('[data-bingo-schliessen]');
    expect($('[data-start-bingo]')!.textContent).toBe('Bingo 2027 weiter ausfüllen0 von 16 Feldern ausgefüllt');
  });

  it('würfeln, tauschen, Größe mit Rückfrage, starten, löschen', async () => {
    await repo.speichern(mitTexten(neueKarte(2027, 4), { 1: 'Drachen', 7: 'Hörbuch' }));
    await start();
    await klick('[data-start-bingo]');
    // Tastatur und langes Drücken
    fireEvent.keyDown(feld(1), { key: 'ArrowRight', shiftKey: true });
    await ruhe();
    expect([text(1), text(2)]).toEqual(['', 'Drachen']);
    fireEvent.pointerDown(feld(2), { pointerId: 1, button: 0, clientX: 5, clientY: 5 });
    await ruhe(450);
    fireEvent.pointerMove(feld(7), { pointerId: 1, clientX: 60, clientY: 60 });
    fireEvent.pointerUp(feld(7), { pointerId: 1, clientX: 60, clientY: 60 });
    fireEvent.click(feld(7));
    await ruhe(80);
    expect([text(2), text(7)]).toEqual(['Hörbuch', 'Drachen']);
    expect($('[data-blatt-bingofeld]')).toBeNull();

    expect($('[data-bingo-starten]')).toBeDisabled();
    await klick('[data-bingo-rest-wuerfeln]');
    expect($$('[data-bingo-feld][data-zustand="offen"]')).toHaveLength(16);
    expect(text(7)).toBe('Drachen');
    await klick('[data-bingo-groesse="3"]');
    await klick('[data-rueckfrage-nein]');
    expect($$('[data-bingo-feld]')).toHaveLength(16);
    await klick('[data-bingo-groesse="3"]');
    await klick('[data-rueckfrage-ja]');
    expect($$('[data-bingo-feld]')).toHaveLength(9);

    await klick('[data-bingo-starten]');
    expect($('[data-bingo-rueckfrage]')!.textContent).toContain('fest');
    await klick('[data-rueckfrage-ja]');
    expect($('[data-bingo-titel]')!.textContent).toBe('Bingo 2027');
    for (const s of ['[data-bingo-groesse]', '[data-bingo-mischen]', '[data-bingo-rest-wuerfeln]', '[data-bingo-starten]']) expect($(s)).toBeNull();
    await neustart();
    expect((await repo.laden(2027))!.gestartet).toBe(true);
    await klick('[data-bingo-loeschen]');
    await klick('[data-rueckfrage-ja]');
    expect(await repo.laden(2027)).toBeUndefined();
    expect($('[data-start-bingo]')!.textContent).toBe('Bingo 2027 anlegen');
  });
});

describe('Felder gestalten (REQ-182)', () => {
  it('Emoji, Sticker, „Ohne“ und Würfel', async () => {
    await start();
    await klick('[data-start-bingo]');
    await klick('[data-bingo-feld="0"]');
    expect($('[data-bingo-deko="ohne"]')).toHaveAttribute('aria-selected', 'true');
    await klick('[data-bingo-wuerfeln]');
    const erster = ($('[data-bingo-text]') as HTMLTextAreaElement).value;
    expect($('[data-bingo-deko="emoji"]')).toHaveAttribute('aria-selected', 'true');
    await klick('[data-bingo-wuerfeln]');
    expect(($('[data-bingo-text]') as HTMLTextAreaElement).value).not.toBe(erster);
    fireEvent.change($('[data-bingo-emoji]')!, { target: { value: 'a⚔️1❤️🏴‍☠️🐉' } });
    expect(($('[data-bingo-emoji]') as HTMLInputElement).value).toBe('⚔️❤️🏴‍☠️');
    await klick('[data-bingo-uebernehmen]');
    expect(feld(0).textContent).toMatch(/^⚔️❤️🏴‍☠️/);
    await klick('[data-bingo-feld="0"]');
    await klick('[data-bingo-deko="sticker"]');
    expect($$('[data-bingo-sticker]')).toHaveLength(24);
    await klick('[data-bingo-sticker="drache"]');
    await klick('[data-bingo-uebernehmen]');
    expect(feld(0).querySelector('[data-bingo-zeichnung="drache"]')).not.toBeNull();
    expect(feld(0).textContent).not.toMatch(/⚔️/);
    await klick('[data-bingo-feld="0"]');
    await klick('[data-bingo-deko="ohne"]');
    await klick('[data-bingo-uebernehmen]');
    expect((await repo.laden(2027))!.felder[0].deko).toBeUndefined();
  });

  it('Bilder: Abbruch, Verwerfen, Ersetzen und Leeren hinterlassen nichts Verwaistes', async () => {
    await repo.speichern(mitTexten(neueKarte(2027), { 0: 'Spielt am Meer' }));
    await repo.bildSpeichern('data:image/png;base64,WAISE');
    await start();
    expect(await repo.bildListe()).toEqual([]);
    await klick('[data-start-bingo]');
    await klick('[data-bingo-feld="0"]');
    await klick('[data-bingo-deko="bild"]');
    galerie.mockResolvedValueOnce(null);
    await klick('[data-bingo-galerie]');
    expect($('[data-bingo-bildfehler]')).toBeNull();
    galerie.mockResolvedValueOnce(PNG);
    await klick('[data-bingo-galerie]');
    expect($('[data-bingo-vorschau] [data-bingo-bild]')).toHaveAttribute('src', PNG);
    await klick('[data-blatt-bingofeld] [aria-label="Schließen"]');
    expect(await repo.bildListe()).toEqual([]);

    const setze = async (art: string, bild: string) => {
      await klick('[data-bingo-feld="0"]');
      await klick(`[data-bingo-deko="${art}"]`);
      galerie.mockResolvedValueOnce(bild);
      await klick('[data-bingo-galerie]');
      await klick('[data-bingo-uebernehmen]');
      expect($('[data-blatt-bingofeld]')).toBeNull();
    };
    await setze('bild', PNG);
    const [erstes] = await repo.bildListe();
    await setze('sticker', `${PNG}BB`);
    expect(await repo.bildListe()).toHaveLength(1);
    expect(await repo.bildListe()).not.toContain(erstes);
    await neustart();
    expect(feld(0).querySelector('[data-bingo-galerie-sticker]')).toHaveAttribute('src', `${PNG}BB`);
    await klick('[data-bingo-feld="0"]');
    await klick('[data-bingo-uebernehmen]');
    expect(await repo.bildListe()).toHaveLength(1);
    await klick('[data-bingo-feld="0"]');
    await klick('[data-bingo-leeren]');
    expect(await repo.bildListe()).toEqual([]);
  });

  it('lässt sich das Bild nicht speichern, bleibt das Blatt offen und das Feld unverändert', async () => {
    await repo.speichern(restWuerfeln(neueKarte(2027, 3), () => 0));
    repo.bildSpeichern = () => Promise.reject(new Error('voll'));
    const warnung = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await start();
    await klick('[data-start-bingo]');
    const vorher = feld(0).innerHTML;
    await klick('[data-bingo-feld="0"]');
    await klick('[data-bingo-deko="bild"]');
    galerie.mockResolvedValueOnce(PNG);
    await klick('[data-bingo-galerie]');
    await klick('[data-bingo-uebernehmen]');
    expect($('[data-bingo-bildfehler]')).not.toBeNull();
    expect(feld(0).innerHTML).toBe(vorher);
    warnung.mockRestore();
  });
});
