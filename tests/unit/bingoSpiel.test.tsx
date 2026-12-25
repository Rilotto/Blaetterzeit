import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bingoFeier, geschafftSetzen, reihenText, vergangeneKarten, type BingoKarte } from '@/domain/bingo';
import StartAnsicht from '@/start/StartAnsicht';
import { InMemoryBingoRepository, InMemoryEinstellungRepository } from '@/storage';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';

const karte = (jahr: number, geschafft: number[], gestartet = true): BingoKarte => ({
  jahr,
  groesse: 3,
  gestartet,
  felder: Array.from({ length: 9 }, (_, i) => ({ text: `A${i}`, ...(geschafft.includes(i) ? { geschafft: { buchId: `b${i}`, titel: `T${i}`, datum: `${jahr}-01-0${i + 1}` } } : {}) })),
});
const dazu = (k: BingoKarte, i: number) => geschafftSetzen(k, i, { buchId: 'neu', titel: 'Neu', datum: `${k.jahr}-02-01` });

describe('Feier (REQ-184)', () => {
  it('ohne neue Reihe keine; zwei Reihen laufen gemeinsam; nur neue Rahmen', () => {
    expect(bingoFeier(karte(2027, [0]), dazu(karte(2027, [0]), 1))).toBeUndefined();
    const vorher = karte(2027, [1, 2, 3, 4, 5, 6]);
    const f = bingoFeier(vorher, dazu(vorher, 0))!;
    expect(f.ganzeKarte).toBe(false);
    expect([...f.abfolge].sort()).toEqual([[0, 0], [1, 1], [2, 2], [3, 1], [6, 2]]);
    expect([...f.neueRahmen].sort()).toEqual([0, 1]);
  });
  it('ganze Karte: alle Felder, von links oben nach rechts unten', () => {
    const vorher = karte(2027, [0, 1, 2, 3, 4, 5, 6, 7]);
    const f = bingoFeier(vorher, dazu(vorher, 8))!;
    expect(f.ganzeKarte).toBe(true);
    expect([...f.abfolge.keys()]).toEqual([0, 1, 3, 2, 4, 6, 5, 7, 8]);
  });
  it('reihenText und vergangeneKarten', () => {
    expect([[], [0, 1, 2], [0, 1, 2, 3, 6]].map((g) => reihenText(karte(2027, g)))).toEqual(['0 Reihen geschafft', '1 Reihe geschafft', '2 Reihen geschafft']);
    expect(vergangeneKarten([karte(2025, []), karte(2026, [], false), karte(2026, []), karte(2027, [])], new Date(2027, 0, 1)).map((k) => k.jahr)).toEqual([2026, 2025]);
  });
});

const $ = (s: string) => document.querySelector<HTMLElement>(s);
const ruhe = (ms = 40) => act(async () => void (await new Promise((r) => setTimeout(r, ms))));
const klick = async (s: string) => {
  expect($(s), s).not.toBeNull();
  fireEvent.click($(s)!);
  await ruhe();
};

describe('Spielen (REQ-183 bis REQ-186)', () => {
  let bingo: InMemoryBingoRepository;
  let buecher: InMemoryBookRepository;
  beforeEach(async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    bingo = new InMemoryBingoRepository();
    buecher = new InMemoryBookRepository();
    await buecher.save({ id: '18600000-0000-4000-8000-000000000001', titel: 'Der Hafen', status: 'gelesen', beendetAm: '2027-03-20' });
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });
  const start = async (heute: Date, gross = false) => {
    const einst = new InMemoryEinstellungRepository();
    if (gross) await einst.speichern('startBingoAnsicht', 'gross');
    render(<StartAnsicht repository={buecher} bingoRepository={bingo} einstellungRepository={einst} jetzt={() => heute} />);
    await ruhe();
  };

  it('Android-Zurück beim „Ändern“ führt zur Feldansicht, ein weiteres schließt; nichts ändert sich', async () => {
    await bingo.speichern(karte(2027, [0]));
    await start(new Date(2027, 2, 25), true);
    await klick('[data-bingo-feld="0"]');
    await klick('[data-bingo-aendern]');
    expect($('[data-bingo-buch="b0"]')).toHaveAttribute('aria-pressed', 'true');
    const zurueck = async () => {
      act(() => void window.dispatchEvent(new PopStateEvent('popstate')));
      await ruhe();
    };
    await zurueck();
    expect($('[data-bingo-nicht-geschafft]')).not.toBeNull();
    await zurueck();
    expect($('[data-bingo-gross]')).toBeNull();
    expect(await bingo.laden(2027)).toEqual(karte(2027, [0]));
  });

  it('ein Datum in der Zukunft wird beim Vorbelegen auf heute begrenzt', async () => {
    await bingo.speichern(karte(2027, []));
    await start(new Date(2027, 2, 10), true);
    await klick('[data-bingo-feld="4"]');
    expect($('[data-bingo-datum]')).toHaveValue('2027-03-10');
    expect($('[data-bingo-geschafft]')).toBeEnabled();
  });

  it('vorbereitete Karte: Feld vergrößerbar, statt der Bücher „Spielbar ab …“', async () => {
    await bingo.speichern(karte(2028, []));
    await start(new Date(2027, 11, 5));
    await klick('[data-start-bingo]');
    await klick('[data-bingo-feld="4"]');
    expect($('[data-bingo-gross]')!.textContent).toBe('A4Spielbar ab 01.01.2028');
  });
});
