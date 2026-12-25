import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { standardRepository } from '@/buecher/buchQuelle';
import { ZEILEN_RASTER } from '@/profil/SortierListe';
import { InMemoryEinstellungRepository } from '@/storage';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import BuecherAnsicht from '@/views/BuecherAnsicht';
import BuchDetails from '@/views/BuchDetails';
import type { Buch } from '@/domain/buch';

afterEach(cleanup);
const $ = (s: string) => document.querySelector<HTMLElement>(s);
const werte = (attr: string) => Array.from(document.querySelectorAll(`[${attr}]`)).map((e) => e.getAttribute(attr));
const ruhe = () => act(async () => void (await new Promise((r) => setTimeout(r, 60))));
const klick = async (s: string) => {
  fireEvent.click($(s)!);
  await ruhe();
};
const menue = async (name: string) => {
  const knopf = Array.from(document.querySelectorAll('nav button')).find((b) => b.textContent === name || b.getAttribute('aria-label') === name)!;
  fireEvent.click(knopf);
  await ruhe();
};
const ziehe = (griff: string, plaetze: number) => {
  const g = $(griff)!;
  fireEvent.pointerDown(g, { pointerId: 1, clientY: 300, button: 0 });
  fireEvent.pointerMove(g, { pointerId: 1, clientY: 300 + plaetze * ZEILEN_RASTER });
  fireEvent.pointerUp(g, { pointerId: 1, clientY: 300 + plaetze * ZEILEN_RASTER });
};
const wunsch = (id: string, titel: string, seit?: string): Buch => ({ id, titel, status: 'wunschliste', ...(seit ? { wunschlisteSeit: seit } : {}) });

describe('„Deine Startseite“ (REQ-178) und Wunschliste (REQ-179) in der App', () => {
  it('Speichern wirkt, ✕ verwirft; „Alle ansehen“ führt in „Bücher“ und Zurück zur Startseite', async () => {
    const buecher = await standardRepository();
    for (const b of await buecher.list()) await buecher.remove(b.id);
    await buecher.save(wunsch('17900000-0000-4000-8000-00000000000a', 'Berta', '2026-12-22T10:00:00.000Z'));
    await buecher.save(wunsch('17900000-0000-4000-8000-00000000000b', 'Anton', '2026-12-20T10:00:00.000Z'));
    const repo = new InMemoryEinstellungRepository();
    await repo.speichern('zuletztGeseheneVersion', '9.9.9');
    render(<App einstellungRepository={repo} />);
    await ruhe();
    expect(werte('data-start-abschnitt')).toEqual(['lesen', 'wunschliste', 'woche', 'jahresziel', 'bingo', 'zitat']);

    await menue('Profil');
    for (const speichern of [false, true]) {
      await klick('[data-profil-zeile="deine-startseite"]');
      expect(werte('data-startseite-zeile')).toEqual(['lesen', 'wunschliste', 'woche', 'jahresziel', 'bingo', 'zitat']);
      ziehe('[data-startseite-griff="jahresziel"]', -3);
      await klick('[data-startseite-bereich="woche"]');
      await klick('[data-wunsch-sortierung="az"]');
      expect(werte('data-startseite-zeile')[0]).toBe('jahresziel');
      await klick(speichern ? '[data-startseite-speichern]' : '[data-startseite-schliessen]');
      expect($('[data-blatt-startseite]')).toBeNull();
    }
    await menue('Start');
    expect(werte('data-start-abschnitt')).toEqual(['jahresziel', 'lesen', 'wunschliste', 'bingo', 'zitat']);
    const titel = (s: string) => Array.from(document.querySelectorAll(`${s} [data-buchtitel]`)).map((t) => t.textContent);
    expect(titel('[data-start-abschnitt="wunschliste"]')).toEqual(['Anton', 'Berta']);

    await klick('[data-wunschliste-alle]');
    expect($('[data-uebersicht="wunschliste"]')).not.toBeNull();
    expect(titel('[data-uebersicht="wunschliste"]')).toEqual(['Anton', 'Berta']);
    expect($('[data-sortierknopf]')!.textContent).toBe('A–Z');
    await klick('[data-sortierknopf]');
    expect(titel('[data-uebersicht="wunschliste"]')).toEqual(['Berta', 'Anton']);
    expect(await repo.lesen('wunschlisteSortierung')).toBe('neueste');
    await act(async () => window.history.back());
    await ruhe();
    expect(titel('[data-start-abschnitt="wunschliste"]')).toEqual(['Berta', 'Anton']);

    // Nach einer angetippten Pille führt Zurück nicht mehr zur Startseite.
    await klick('[data-wunschliste-alle]');
    await klick('[data-filter="alle"]');
    act(() => void window.dispatchEvent(new PopStateEvent('popstate')));
    await ruhe();
    expect($('[data-uebersicht="alle"]')).not.toBeNull();
  });

  it('Statusmenü der Buchdetails setzt und löscht den Zeitpunkt, andere Änderungen nicht', async () => {
    const repo = new InMemoryBookRepository();
    const b: Buch = { id: '17900000-0000-4000-8000-00000000000c', titel: 'C', status: 'ungelesen' };
    await repo.save(b);
    render(<BuchDetails buchId={b.id} buch={b} repository={repo} jetzt={() => new Date('2026-12-24T08:00:00Z')} onZurueck={vi.fn()} />);
    await ruhe();
    const waehle = async (name: string) => {
      await klick('[data-statuspille], [aria-haspopup]');
      fireEvent.click(Array.from(document.querySelectorAll('[role^="menuitem"], [role="option"]')).find((e) => e.textContent === name)!);
      await ruhe();
    };
    await waehle('Wunschliste');
    expect((await repo.get(b.id))!.wunschlisteSeit).toBe('2026-12-24T08:00:00.000Z');
    await waehle('ungelesen');
    expect(await repo.get(b.id)).not.toHaveProperty('wunschlisteSeit');
  });
});

describe('Pillen (REQ-180) und leere Übersicht (REQ-179)', () => {
  it('Ziehen gilt sofort, Haken bleiben Entwurf; leerer Hinweis nur ohne Suche', async () => {
    const repo = new InMemoryEinstellungRepository();
    render(<BuecherAnsicht buecher={[{ id: 'a', titel: 'A', status: 'ungelesen' }]} einstellungRepository={repo} />);
    await ruhe();
    fireEvent.click($('[aria-label="Filter und Einstellungen"]')!);
    await klick('[data-fuer-dich-abschnitt="sagas"]');
    await klick('[data-fuer-dich-reiter="pillen"]');
    ziehe('[data-pillen-griff="wunschliste"]', -4);
    const soll = ['wunschliste', 'alle', 'fuer_dich', 'gerade_am_lesen', 'noch_zu_lesen'];
    expect(werte('data-pillen-zeile')).toEqual(soll);
    expect(werte('data-filter')).toEqual(soll);
    expect($('[data-filter="fuer_dich"]')!.getAttribute('aria-pressed')).toBe('true');
    await klick('[data-fuer-dich-speichern]');
    expect($('[data-abschnitt="sagas"]')).toBeNull();
    expect(JSON.parse((await repo.lesen('filterReihenfolge'))!)).toEqual(soll);

    await klick('[data-filter="wunschliste"]');
    expect($('[data-wunschliste-leer]')!.textContent).toBe('Du hast aktuell keine Bücher auf deiner Wunschliste');
  });
});
