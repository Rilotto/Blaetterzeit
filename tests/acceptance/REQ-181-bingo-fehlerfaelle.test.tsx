/**
 * Akzeptanztests REQ-181, AK-13 und AK-14 – Bingo lässt sich nicht laden bzw. nicht speichern.
 * Startseite und Bingo-Seite mit einem Speicher, dessen Zugriffe gezielt scheitern; „Neustart“ = neu gezeichnet, derselbe Speicher.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BingoKarte } from '@/domain/bingo';
import type { Buch } from '@/domain/buch';
import StartAnsicht from '@/start/StartAnsicht';
import { InMemoryBingoRepository, InMemoryEinstellungRepository } from '@/storage';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));

const LADEFEHLER = 'Dein Bingo konnte nicht geladen werden';
const SPEICHERFEHLER = 'Konnte nicht gespeichert werden. Bitte versuche es erneut.';
const norm = (t: string | null | undefined) => (t ?? '').replace(/[\s\u00a0\u00ad\u202f]+/g, ' ').trim();
const q = (s: string) => document.querySelector<HTMLElement>(s);
const da = (s: string) => vi.waitFor(() => (expect(q(s), s).not.toBeNull(), q(s)!), { timeout: 3000 });
const ruhe = () => act(async () => void (await new Promise((r) => setTimeout(r, 40))));
async function tippe(s: string) {
  fireEvent.click(await da(s));
  await ruhe();
}
const HAFEN: Buch = { id: '18300000-0000-4000-8000-000000000001', titel: 'Der Hafen', status: 'gelesen', beendetAm: '2027-03-20' };
const karte = (o: { gestartet?: boolean; voll?: number; jahr?: number; geschafft?: number[] } = {}): BingoKarte => ({
  jahr: o.jahr ?? 2027,
  groesse: 3,
  gestartet: o.gestartet ?? true,
  felder: Array.from({ length: 9 }, (_, i) => ({
    text: i < (o.voll ?? 9) ? `Aufgabe ${i}` : '',
    ...(o.geschafft?.includes(i) ? { geschafft: { buchId: `alt-${i}`, titel: `Titel ${i}`, datum: '2027-01-05' } } : {}),
  })),
});
const kaputt = () => Promise.reject(new Error('kaputt'));
type Ansicht = 'kompakt' | 'gross';

let repo: InMemoryBingoRepository;
async function start(o: { ansicht?: Ansicht; jetzt?: Date } = {}) {
  cleanup();
  const [buecher, einstellungen] = [new InMemoryBookRepository(), new InMemoryEinstellungRepository()];
  await buecher.save(HAFEN);
  if (o.ansicht === 'gross') await einstellungen.speichern('startBingoAnsicht', 'gross');
  const jetzt = o.jetzt ?? new Date(2027, 2, 25, 12);
  render(<StartAnsicht repository={buecher} bingoRepository={repo} einstellungRepository={einstellungen} jetzt={() => jetzt} />);
  await da('[data-start-abschnitt="bingo"]');
  await ruhe();
}
const kachel = () => q('[data-start-abschnitt="bingo"]')!;
const seite = () => q('[data-bingo-seite]')!;
const text = (el: Element | null) => norm(el?.textContent);
const knopf = (r: Element, name: string) => [...r.querySelectorAll('button')].find((b) => text(b) === name);
const felder = () => [...document.querySelectorAll('[data-bingo-feld]')].map((f) => (f.getAttribute('data-zustand') === 'leer' ? '' : text(f)));
const zustand = (i: number) => q(`[data-bingo-feld="${i}"]`)?.getAttribute('data-zustand');

beforeEach(() => {
  repo = new InMemoryBingoRepository();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  // „Bewegungen reduzieren“: alles erscheint sofort.
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('REQ-181 Laden schlägt fehl', () => {
  it.each<[string, BingoKarte, Ansicht]>([
    ['laufende Karte, „Kompakt“', karte({ geschafft: [0] }), 'kompakt'],
    ['laufende Karte, „Groß“', karte({ geschafft: [0] }), 'gross'],
    ['Entwurf, „Kompakt“', karte({ gestartet: false, voll: 4 }), 'kompakt'],
  ])('[REQ-181/AK-13] %s: Kachel und Seite melden es, nichts lässt sich anlegen oder ändern, „Erneut versuchen“ bringt die Karte zurück', async (_, k, ansicht) => {
    await repo.speichern(k);
    const lesen = vi.spyOn(repo, 'alle').mockImplementation(kaputt);
    const schreiben = [vi.spyOn(repo, 'speichern'), vi.spyOn(repo, 'loeschen'), vi.spyOn(repo, 'bildSpeichern'), vi.spyOn(repo, 'bildLoeschen')];
    await start({ ansicht });
    expect(text(kachel())).toContain(LADEFEHLER);
    expect(text(kachel())).not.toMatch(/anlegen|ausfüllen|geschafft/);
    expect(knopf(kachel(), 'Erneut versuchen')).toBeEnabled();
    await tippe('[data-start-bingo]');
    expect(text(seite())).toContain(LADEFEHLER);
    // Außer dem Zurück-Knopf bleibt nur „Erneut versuchen“.
    expect([...seite().querySelectorAll('button')].map(text).filter(Boolean)).toEqual(['Erneut versuchen']);
    expect(felder()).toEqual([]);
    fireEvent.click(knopf(seite(), 'Erneut versuchen')!);
    await ruhe();
    expect(text(seite()), 'weiterhin gestört').toContain(LADEFEHLER);
    expect(schreiben.map((s) => s.mock.calls.length), 'kein Schreibzugriff').toEqual([0, 0, 0, 0]);
    expect(await repo.laden(2027)).toEqual(k);
    lesen.mockRestore();
    fireEvent.click(knopf(seite(), 'Erneut versuchen')!);
    await vi.waitFor(() => expect(felder()).toHaveLength(9));
    expect(text(seite())).not.toContain(LADEFEHLER);
    expect(text(q('[data-bingo-feld="1"]'))).toContain('Aufgabe 1');
    expect(await repo.laden(2027)).toEqual(k);
  });

  it('[REQ-181/AK-13] im Dezember lässt sich bei einem Ladefehler auch 2028 nicht anlegen', async () => {
    await repo.speichern(karte());
    vi.spyOn(repo, 'alle').mockImplementation(kaputt);
    await start({ jetzt: new Date(2027, 11, 5, 12) });
    expect(text(kachel())).toContain(LADEFEHLER);
    await tippe('[data-start-bingo]');
    expect(q('[data-bingo-jahr]')).toBeNull();
    expect(felder()).toEqual([]);
  });

  it('[REQ-181/AK-13] gelingt der zweite Versuch, erscheint die Karte ohne Meldung', async () => {
    await repo.speichern(karte({ geschafft: [0] }));
    vi.spyOn(repo, 'alle').mockImplementationOnce(kaputt);
    await start();
    expect(text(kachel())).toContain('1 von 9');
    expect(text(kachel())).not.toContain(LADEFEHLER);
  });

  it.each(['loeschen', 'bildListe', 'bildLoeschen'] as const)('[REQ-181/AK-13] scheitert beim Aufräumen „%s“, erscheint die Karte und lässt sich ändern', async (stelle) => {
    await repo.speichern(karte({ geschafft: [0] }));
    await repo.speichern(karte({ jahr: 2026, gestartet: false }));
    await repo.bildSpeichern('data:image/png;base64,AAAA');
    const spion = vi.spyOn(repo, stelle).mockImplementation(kaputt);
    await start();
    expect(spion, 'Aufräumen wurde versucht').toHaveBeenCalled();
    expect(text(kachel())).toContain('1 von 9');
    expect(text(kachel())).not.toContain(LADEFEHLER);
    await tippe('[data-start-bingo]');
    await tippe('[data-bingo-feld="4"]');
    await tippe('[data-bingo-geschafft]');
    expect((await repo.laden(2027))!.felder.map((f) => !!f.geschafft)).toEqual([true, false, false, false, true, false, false, false, false]);
  });
});

describe('REQ-181 Speichern schlägt fehl', () => {
  it.each<[string, number, () => Promise<void>]>([
    ['Feld ausfüllen', 4, async () => {
      await tippe('[data-bingo-feld="0"]');
      fireEvent.change(await da('textarea[data-bingo-text]'), { target: { value: 'Neu' } });
      await tippe('[data-bingo-uebernehmen]');
    }],
    ['„Leeren“', 4, async () => {
      await tippe('[data-bingo-feld="0"]');
      await tippe('[data-bingo-leeren]');
    }],
    ['Größe ändern', 4, () => tippe('[data-bingo-groesse="5"]')],
    ['„Rest würfeln“', 4, () => tippe('[data-bingo-rest-wuerfeln]')],
    ['„Bingo starten“', 9, async () => {
      await tippe('[data-bingo-starten]');
      await tippe('[data-rueckfrage-ja]');
    }],
  ])('[REQ-181/AK-14] Entwurf, %s: Meldung und letzter gespeicherter Stand; der nächste Versuch gelingt', async (_, voll, aendern) => {
    const k = karte({ gestartet: false, voll });
    await repo.speichern(k);
    await start();
    await tippe('[data-start-bingo]');
    const vorher = felder();
    const spion = vi.spyOn(repo, 'speichern').mockImplementationOnce(kaputt);
    await aendern();
    expect(text(seite())).toContain(SPEICHERFEHLER);
    expect(text(q('[data-bingo-titel]'))).toBe('Neues Bingo');
    expect(felder()).toEqual(vorher);
    expect(await repo.laden(2027)).toEqual(k);
    await aendern();
    expect(spion).toHaveBeenCalledTimes(2);
    expect(text(seite())).not.toContain(SPEICHERFEHLER);
    expect(await repo.laden(2027)).not.toEqual(k);
  });

  it('[REQ-181/AK-14] „Karte löschen“ scheitert: Meldung auf der Startseite, die Karte bleibt', async () => {
    const k = karte({ geschafft: [0] });
    await repo.speichern(k);
    await start();
    await tippe('[data-start-bingo]');
    vi.spyOn(repo, 'loeschen').mockImplementationOnce(kaputt);
    await tippe('[data-bingo-loeschen]');
    await tippe('[data-rueckfrage-ja]');
    await vi.waitFor(() => expect(text(kachel())).toContain(SPEICHERFEHLER));
    expect(text(kachel())).toContain('1 von 9');
    expect(await repo.laden(2027)).toEqual(k);
  });

  it.each<Ansicht>(['kompakt', 'gross'])('[REQ-181/AK-14] laufende Karte (Startseite „%s“): letztes Feld einer Reihe scheitert, keine Feier; danach gelingt es mit Feier', async (ansicht) => {
    const k = karte({ geschafft: [0, 1] });
    await repo.speichern(k);
    await start({ ansicht });
    // „Groß“ spielt auf der Startseite, „Kompakt“ auf der Bingo-Seite.
    if (ansicht === 'kompakt') await tippe('[data-start-bingo]');
    const ort = () => (ansicht === 'kompakt' ? seite() : kachel());
    const schaffen = async () => {
      await tippe('[data-bingo-feld="2"]');
      await tippe('[data-bingo-geschafft]');
    };
    vi.spyOn(repo, 'speichern').mockImplementationOnce(kaputt);
    await schaffen();
    expect(text(ort())).toContain(SPEICHERFEHLER);
    expect(zustand(2)).toBe('offen');
    for (const s of ['[data-bingo-stempel]', '[data-bingo-ring]', '[data-bingo-eintrag]']) expect(q(s), s).toBeNull();
    expect(await repo.laden(2027)).toEqual(k);
    await schaffen();
    expect(text(ort())).not.toContain(SPEICHERFEHLER);
    expect(zustand(2)).toBe('geschafft');
    expect(text(q('[data-bingo-stempel]'))).toContain('BINGO!');
    expect((await repo.laden(2027))!.felder[2].geschafft?.titel).toBe('Der Hafen');
  });

  it('[REQ-181/AK-14] „Nicht geschafft“ scheitert: Feld und Reihe bleiben, ohne Stempel', async () => {
    const k = karte({ geschafft: [0, 1, 2] });
    await repo.speichern(k);
    await start();
    await tippe('[data-start-bingo]');
    vi.spyOn(repo, 'speichern').mockImplementationOnce(kaputt);
    await tippe('[data-bingo-feld="2"]');
    await tippe('[data-bingo-nicht-geschafft]');
    expect(text(seite())).toContain(SPEICHERFEHLER);
    expect(zustand(2)).toBe('geschafft');
    expect(q('[data-bingo-eintrag]')).toHaveTextContent('Zeile 1 horizontal');
    expect(q('[data-bingo-stempel]')).toBeNull();
    expect(await repo.laden(2027)).toEqual(k);
  });
});
