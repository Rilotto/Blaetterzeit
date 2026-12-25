/**
 * Akzeptanztests REQ-180 – Blatt „„Für dich“ anpassen“: Umschaltung „Abschnitte | Pillen“, Reihenfolge der Filterpillen.
 * Abgeleitet aus dem REQ-Text; Kennungen und Schlüssel laut sprints/sprint-18/plan-0.18.5.md (Schnittstellen-Absprache).
 * jsdom kennt kein Layout: Zeilen des Blatts und die Filterleiste (AK-5) bekommen eine nachgebildete Geometrie.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { APP_VERSION } from '@/plattform/version';
import { InMemoryEinstellungRepository } from '@/storage';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));

const R = 52;
const echtesRechteck = HTMLElement.prototype.getBoundingClientRect;
beforeEach(() => {
  localStorage.clear();
  HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
    for (const s of ['data-pillen-zeile', 'data-fuer-dich-zeile']) {
      if (this.hasAttribute(s)) return new DOMRect(0, Array.from(document.querySelectorAll(`[${s}]`)).indexOf(this) * R, 300, R - 8);
    }
    return echtesRechteck.call(this);
  };
});
afterEach(async () => {
  cleanup();
  HTMLElement.prototype.getBoundingClientRect = echtesRechteck;
  localStorage.clear();
  await new Promise((r) => setTimeout(r, 50));
});

const NAME: Record<string, string> = {
  alle: 'Alle',
  fuer_dich: 'Für dich',
  gerade_am_lesen: 'Gerade am Lesen',
  noch_zu_lesen: 'Noch zu lesen',
  wunschliste: 'Wunschliste',
};
const STANDARD = ['alle', 'fuer_dich', 'gerade_am_lesen', 'noch_zu_lesen', 'wunschliste'];
const WUNSCH_VORN = ['wunschliste', 'alle', 'fuer_dich', 'gerade_am_lesen', 'noch_zu_lesen'];
const ABSCHNITTE = ['Noch zu lesen', 'Sagas', 'Sammlungen', 'Alle Bücher'];
const OHNE_SAGAS = ['Noch zu lesen', 'Sammlungen', 'Alle Bücher'];

async function warte(ms = 20) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}
async function tippe(el: Element | null | undefined) {
  expect(el, 'Element zum Antippen').toBeTruthy();
  await act(async () => {
    fireEvent.click(el!);
    await new Promise((r) => setTimeout(r, 10));
  });
}
const blatt = () => document.querySelector<HTMLElement>('[data-blatt-fuer-dich]');
const reiter = (id: 'abschnitte' | 'pillen') => blatt()!.querySelector<HTMLElement>(`[data-fuer-dich-reiter="${id}"]`)!;
const zeilen = () => Array.from(blatt()!.querySelectorAll<HTMLElement>('[data-pillen-zeile]'));
const zeilenIds = () => zeilen().map((z) => z.getAttribute('data-pillen-zeile'));
const griff = (id: string) => blatt()!.querySelector<HTMLElement>(`[data-pillen-griff="${id}"]`)!;
const leiste = () => screen.getByRole('group', { name: 'Filter' });
const pillen = () => Array.from(leiste().querySelectorAll<HTMLElement>('[data-filter]'));
const pillenIds = () => pillen().map((p) => p.getAttribute('data-filter'));
const pille = (id: string) => leiste().querySelector<HTMLElement>(`[data-filter="${id}"]`)!;
const aktiv = () => pillen().filter((p) => p.getAttribute('aria-pressed') === 'true').map((p) => p.getAttribute('data-filter'));
const abschnitte = () => Array.from(document.querySelectorAll<HTMLElement>('[data-seite="buecher"] > section')).map((s) => s.getAttribute('aria-label'));
const uebersicht = () => document.querySelector<HTMLElement>('[data-uebersicht]');
const menue = (name: string) => tippe(within(screen.getByRole('navigation', { name: 'Hauptnavigation' })).getByRole('button', { name }));

async function starte(repo = new InMemoryEinstellungRepository()) {
  await repo.speichern('zuletztGeseheneVersion', APP_VERSION);
  render(<App einstellungRepository={repo} />);
  await menue('Bücher');
  await warte(30);
  return repo;
}
async function neustart(repo: InMemoryEinstellungRepository) {
  await warte(30);
  cleanup();
  await starte(repo);
}
async function oeffne(ansicht: 'abschnitte' | 'pillen' = 'abschnitte') {
  await tippe(screen.getByRole('button', { name: 'Filter und Einstellungen' }));
  await waitFor(() => expect(blatt()).not.toBeNull());
  if (ansicht === 'pillen') await tippe(reiter('pillen'));
}
async function schliessenX() {
  await tippe(within(blatt()!).getByRole('button', { name: 'Schließen' }));
  await waitFor(() => expect(blatt()).toBeNull());
}
const speichern = () => tippe(blatt()!.querySelector('[data-fuer-dich-speichern]'));
const sagas = () => blatt()!.querySelector<HTMLElement>('[data-fuer-dich-abschnitt="sagas"]')!;
async function ziehe(id: string, plaetze: number) {
  const g = griff(id);
  const dy = plaetze * R;
  fireEvent.pointerDown(g, { clientY: 400, pointerId: 7, button: 0 });
  fireEvent.pointerMove(g, { clientY: 400 + dy / 2, pointerId: 7 });
  fireEvent.pointerMove(g, { clientY: 400 + dy, pointerId: 7 });
  fireEvent.pointerUp(g, { clientY: 400 + dy, pointerId: 7 });
  await warte(10);
}

describe('REQ-180 Reihenfolge der Filterpillen', () => {
  describe('AK-1 Umschaltung „Abschnitte | Pillen“', () => {
    it('[REQ-180/AK-1] unter dem Titel zwei Reiter; nach Schließen mit „Pillen“ öffnet das Blatt wieder mit „Abschnitte“ (Griff und Haken wie bisher)', async () => {
      await starte();
      await oeffne();
      const tabs = within(blatt()!).getAllByRole('tab');
      expect(tabs.map((t) => t.textContent?.trim())).toEqual(['Abschnitte', 'Pillen']);
      expect(tabs).toEqual([reiter('abschnitte'), reiter('pillen')]);
      const titel = within(blatt()!).getByRole('heading', { level: 2 });
      expect(titel.textContent).toBe('„Für dich“ anpassen');
      expect(titel.compareDocumentPosition(tabs[0]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      await tippe(reiter('pillen'));
      expect(reiter('pillen')).toHaveAttribute('aria-selected', 'true');
      expect(reiter('abschnitte')).toHaveAttribute('aria-selected', 'false');
      expect(blatt()!.querySelector('[data-fuer-dich-zeile]')).toBeNull();
      await schliessenX();
      await oeffne();
      expect(reiter('abschnitte')).toHaveAttribute('aria-selected', 'true');
      expect(reiter('pillen')).toHaveAttribute('aria-selected', 'false');
      expect(zeilen()).toHaveLength(0);
      const a = Array.from(blatt()!.querySelectorAll<HTMLElement>('[data-fuer-dich-zeile]'));
      expect(a.map((z) => z.querySelector('[data-fuer-dich-name]')?.textContent)).toEqual(ABSCHNITTE);
      for (const z of a) {
        expect(z.querySelector('[data-fuer-dich-griff]')).not.toBeNull();
        expect(within(z).getByRole('checkbox')).toHaveAttribute('aria-checked', 'true');
      }
    });

    it('[REQ-180/AK-1] auch nach „Speichern“ unter „Pillen“ öffnet das Blatt mit „Abschnitte“', async () => {
      await starte();
      await oeffne('pillen');
      await speichern();
      await oeffne();
      expect(reiter('abschnitte')).toHaveAttribute('aria-selected', 'true');
    });
  });

  describe('AK-2 Liste der Pillen', () => {
    it('[REQ-180/AK-2] fünf Pillen in Standardreihenfolge, je mit Griff „≡“ und ohne Haken, darunter „Speichern“', async () => {
      await starte();
      await oeffne('pillen');
      expect(zeilenIds()).toEqual(STANDARD);
      for (const z of zeilen()) {
        const id = z.getAttribute('data-pillen-zeile')!;
        expect(z.textContent?.trim()).toBe(NAME[id]);
        expect(z.contains(griff(id))).toBe(true);
        expect(griff(id).querySelector('svg[data-symbol="griff"]')).not.toBeNull();
      }
      expect(within(blatt()!).queryAllByRole('checkbox')).toHaveLength(0);
      const s = within(blatt()!).getByRole('button', { name: 'Speichern' });
      expect(zeilen()[4].compareDocumentPosition(s) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });
  });

  describe('AK-3 Ziehen gilt sofort und überall', () => {
    it('[REQ-180/AK-3] „Wunschliste“ nach vorn, „✕“: Seite „Bücher“ und alle Übersichten, auch nach Neustart', async () => {
      const repo = await starte();
      expect(pillenIds()).toEqual(STANDARD);
      await oeffne('pillen');
      await ziehe('wunschliste', -4);
      // sofort, noch bei offenem Blatt
      expect(zeilenIds()).toEqual(WUNSCH_VORN);
      expect(pillenIds()).toEqual(WUNSCH_VORN);
      await waitFor(async () => expect(JSON.parse((await repo.lesen('filterReihenfolge')) ?? '[]')).toEqual(WUNSCH_VORN));
      await schliessenX();
      expect(pillenIds()).toEqual(WUNSCH_VORN);
      expect(pillen().map((p) => p.textContent?.trim())).toEqual(WUNSCH_VORN.map((id) => NAME[id]));
      for (const id of ['wunschliste', 'alle', 'gerade_am_lesen', 'noch_zu_lesen']) {
        await tippe(pille(id));
        await waitFor(() => expect(aktiv()).toEqual([id]));
        expect(pillenIds(), `nach Antippen von ${id}`).toEqual(WUNSCH_VORN);
      }
      expect(uebersicht()).not.toBeNull();
      await neustart(repo);
      await waitFor(() => expect(pillenIds()).toEqual(WUNSCH_VORN));
      await tippe(pille('alle'));
      expect(uebersicht()).not.toBeNull();
      expect(pillenIds()).toEqual(WUNSCH_VORN);
      await oeffne('pillen');
      expect(zeilenIds()).toEqual(WUNSCH_VORN);
    });

    it('[REQ-180/AK-3] mehrere Züge, über den Rand und per Pfeiltasten: der letzte Stand gilt nach Neustart', async () => {
      const repo = await starte();
      await oeffne('pillen');
      await ziehe('alle', 9);
      expect(zeilenIds()).toEqual(['fuer_dich', 'gerade_am_lesen', 'noch_zu_lesen', 'wunschliste', 'alle']);
      for (const [id, key] of [
        ['alle', 'ArrowDown'],
        ['fuer_dich', 'ArrowUp'],
        ['wunschliste', 'ArrowUp'],
      ]) {
        fireEvent.keyDown(griff(id), { key });
        await warte(10);
      }
      const soll = ['fuer_dich', 'gerade_am_lesen', 'wunschliste', 'noch_zu_lesen', 'alle'];
      expect(zeilenIds()).toEqual(soll);
      await neustart(repo);
      await waitFor(() => expect(pillenIds()).toEqual(soll));
    });

    it('[REQ-180/AK-3] die Reihenfolge der Abschnitte bleibt vom Ziehen der Pillen unberührt', async () => {
      const repo = await starte();
      await oeffne('pillen');
      await ziehe('wunschliste', -4);
      expect(abschnitte()).toEqual(ABSCHNITTE);
      expect(await repo.lesen('fuerDichReihenfolge')).toBeUndefined();
    });
  });

  describe('AK-4 Haken und Pillen unabhängig', () => {
    it.each([
      ['„Speichern“', speichern, OHNE_SAGAS],
      ['„✕“', schliessenX, ABSCHNITTE],
    ] as [string, () => Promise<void>, string[]][])('[REQ-180/AK-4] Haken „Sagas“ weg, „Wunschliste“ nach vorn, dann unter „Pillen“ %s', async (_, schliesse, soll) => {
      const repo = await starte();
      await oeffne();
      await tippe(sagas());
      await tippe(reiter('pillen'));
      await ziehe('wunschliste', -4);
      // Umschalten verwirft den Entwurf der Haken nicht (Auslegung im REQ).
      await tippe(reiter('abschnitte'));
      expect(sagas()).toHaveAttribute('aria-checked', 'false');
      await tippe(reiter('pillen'));
      await schliesse();
      await waitFor(() => expect(blatt()).toBeNull());
      expect(abschnitte()).toEqual(soll);
      expect(pillenIds()).toEqual(WUNSCH_VORN);
      await neustart(repo);
      await waitFor(() => expect(pillenIds()).toEqual(WUNSCH_VORN));
      await waitFor(() => expect(abschnitte()).toEqual(soll));
    });
  });

  describe('AK-5 „Für dich“ bleibt aktiv und sichtbar', () => {
    const BREITE = 300;
    const SCHRITT = 120;
    const PILLE = 110;
    const RAND = 16;
    const zurueck: (() => void)[] = [];
    /** Filterleiste 300 px breit, Pillen je 110 px im Abstand von 120 px; Scrollen verschiebt sie wie im Browser. */
    beforeEach(() => {
      const p = HTMLElement.prototype;
      const istLeiste = (e: Element) => e.getAttribute('role') === 'group' && e.getAttribute('aria-label') === 'Filter';
      const index = (e: Element) => Array.from(e.parentElement!.querySelectorAll('[data-filter]')).indexOf(e);
      const links = (e: Element) => RAND + index(e) * SCHRITT;
      const inhalt = (e: Element) => 2 * RAND + e.querySelectorAll('[data-filter]').length * SCHRITT;
      const stand = new WeakMap<Element, number>();
      const setze = (e: Element, x: number) => stand.set(e, Math.max(0, Math.min(x, inhalt(e) - BREITE)));
      const ersetze = (name: string, d: PropertyDescriptor) => {
        const alt = Object.getOwnPropertyDescriptor(p, name);
        Object.defineProperty(p, name, { configurable: true, ...d });
        zurueck.push(() => (alt ? Object.defineProperty(p, name, alt) : delete (p as unknown as Record<string, unknown>)[name]));
      };
      ersetze('scrollLeft', {
        get(this: HTMLElement) { return stand.get(this) ?? 0; },
        set(this: HTMLElement, x: number) { if (istLeiste(this)) setze(this, x); },
      });
      ersetze('clientWidth', { get(this: HTMLElement) { return istLeiste(this) ? BREITE : 0; } });
      ersetze('scrollWidth', { get(this: HTMLElement) { return istLeiste(this) ? inhalt(this) : 0; } });
      ersetze('offsetWidth', { get(this: HTMLElement) { return istLeiste(this) ? BREITE : this.hasAttribute('data-filter') ? PILLE : 0; } });
      ersetze('offsetLeft', { get(this: HTMLElement) { return this.hasAttribute('data-filter') ? links(this) : 0; } });
      const rechteck = p.getBoundingClientRect;
      ersetze('getBoundingClientRect', {
        writable: true,
        value(this: HTMLElement) {
          if (istLeiste(this)) return new DOMRect(0, 0, BREITE, 30);
          if (this.hasAttribute('data-filter')) return new DOMRect(links(this) - (stand.get(this.parentElement!) ?? 0), 0, PILLE, 30);
          return rechteck.call(this);
        },
      });
      ersetze('scrollIntoView', {
        writable: true,
        value(this: HTMLElement) {
          if (!this.hasAttribute('data-filter')) return;
          const l = this.parentElement!;
          const x = stand.get(l) ?? 0;
          if (links(this) < x) setze(l, links(this));
          else if (links(this) + PILLE > x + BREITE) setze(l, links(this) + PILLE - BREITE);
        },
      });
      const scrolle = (relativ: boolean) =>
        function (this: HTMLElement, a: ScrollToOptions | number) {
          const x = typeof a === 'number' ? a : a?.left;
          if (istLeiste(this) && x !== undefined) setze(this, x + (relativ ? (stand.get(this) ?? 0) : 0));
        };
      ersetze('scrollTo', { writable: true, value: scrolle(false) });
      ersetze('scroll', { writable: true, value: scrolle(false) });
      ersetze('scrollBy', { writable: true, value: scrolle(true) });
    });
    afterEach(() => {
      while (zurueck.length) zurueck.pop()!();
    });
    const sichtbar = (id: string) => {
      const r = pille(id).getBoundingClientRect();
      return r.left >= 0 && r.right <= BREITE;
    };

    it('[REQ-180/AK-5] „Für dich“ an letzter Stelle: beim Öffnen der Seite aktiv und vollständig sichtbar, auch nach Neustart und Seitenwechsel', async () => {
      const repo = new InMemoryEinstellungRepository();
      await repo.speichern('filterReihenfolge', JSON.stringify(['alle', 'gerade_am_lesen', 'noch_zu_lesen', 'wunschliste', 'fuer_dich']));
      await starte(repo);
      await waitFor(() => expect(pillenIds().at(-1)).toBe('fuer_dich'));
      expect(aktiv()).toEqual(['fuer_dich']);
      await waitFor(() => expect(sichtbar('fuer_dich')).toBe(true));
      // Gegenprobe der Nachbildung: Die erste Pille ist dafür hinausgescrollt.
      expect(sichtbar('alle')).toBe(false);
      await menue('Profil');
      await menue('Bücher');
      await waitFor(() => expect(aktiv()).toEqual(['fuer_dich']));
      await waitFor(() => expect(sichtbar('fuer_dich')).toBe(true));
    });

    it('[REQ-180/AK-5] auch in einer Übersicht ist die aktive Pille vollständig sichtbar', async () => {
      await starte();
      expect(sichtbar('wunschliste')).toBe(false);
      await tippe(pille('wunschliste'));
      expect(uebersicht()).not.toBeNull();
      await waitFor(() => expect(aktiv()).toEqual(['wunschliste']));
      await waitFor(() => expect(sichtbar('wunschliste')).toBe(true));
    });
  });

  describe('AK-6 Neue und unbekannte Pillen', () => {
    it('[REQ-180/AK-6] „Wunschliste“ fehlt in der gespeicherten Reihenfolge, eine Kennung ist unbekannt: neue am Ende, unbekannte ignoriert', async () => {
      const repo = new InMemoryEinstellungRepository();
      await repo.speichern('filterReihenfolge', JSON.stringify(['noch_zu_lesen', 'gibt_es_nicht', 'alle', 'fuer_dich', 'gerade_am_lesen']));
      await starte(repo);
      const soll = ['noch_zu_lesen', 'alle', 'fuer_dich', 'gerade_am_lesen', 'wunschliste'];
      await waitFor(() => expect(pillenIds()).toEqual(soll));
      expect(aktiv()).toEqual(['fuer_dich']);
      await oeffne('pillen');
      expect(zeilenIds()).toEqual(soll);
      expect(document.body.textContent).not.toContain('gibt_es_nicht');
    });

    it('[REQ-180/AK-6] unlesbarer gespeicherter Wert: Reihenfolge der Filterkonfiguration', async () => {
      const repo = new InMemoryEinstellungRepository();
      await repo.speichern('filterReihenfolge', '{kaputt');
      await starte(repo);
      expect(pillenIds()).toEqual(STANDARD);
    });
  });
});
