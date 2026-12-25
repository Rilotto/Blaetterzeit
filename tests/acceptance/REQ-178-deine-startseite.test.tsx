/**
 * Akzeptanztests REQ-178 – Profil „Deine Startseite“: Bereiche der Startseite sortieren und ein-/ausblenden.
 * Abgeleitet aus dem REQ-Text; Namen, Kennungen und Schlüssel laut sprints/sprint-18/plan-0.18.5.md (Schnittstellen-Absprache).
 * Ganze App auf dem Standardspeicher (fake-indexeddb, localStorage); „Neustart“ = Module neu laden, derselbe Speicher.
 * jsdom kennt kein Layout: Die Zeilen des Blatts bekommen ein festes Raster R (getBoundingClientRect), das Ziehen rechnet damit.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SCHREIBFENSTER_ZUG_SCHWELLE } from '@/buchdetails/reiter/rezension';
import { STARTBEREICHE, startbereicheOrdnen } from '@/domain/startbereiche';
import { APP_VERSION } from '@/plattform/version';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));

const R = 52;
const echtesRechteck = HTMLElement.prototype.getBoundingClientRect;
beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('IDBKeyRange', IDBKeyRange);
  localStorage.clear();
  localStorage.setItem('blaetterzeit.einstellung.zuletztGeseheneVersion', APP_VERSION);
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 25, 15, 0));
  HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
    if (!this.hasAttribute('data-startseite-zeile')) return echtesRechteck.call(this);
    const i = Array.from(document.querySelectorAll('[data-startseite-zeile]')).indexOf(this);
    return new DOMRect(0, i * R, 300, R - 8);
  };
});
afterEach(async () => {
  cleanup();
  HTMLElement.prototype.getBoundingClientRect = echtesRechteck;
  // verspätetes popstate eines geschlossenen Blatts abwarten
  await new Promise((r) => setTimeout(r, 50));
  vi.useRealTimers();
  vi.unstubAllGlobals();
  localStorage.clear();
});

const W = { timeout: 4000 };
const HINWEIS = 'Mindestens ein Abschnitt muss sichtbar sein';
const NAMEN: Record<string, string> = {
  lesen: 'Gerade am Lesen',
  wunschliste: 'Wunschliste',
  woche: 'Diese Woche',
  jahresziel: 'Jahresziel',
  bingo: 'Bingo',
  zitat: 'Zitat des Tages',
};
/** Seit 0.18.6 mit „Bingo“ hinter „Jahresziel“ (REQ-185). */
const STANDARD = ['lesen', 'wunschliste', 'woche', 'jahresziel', 'bingo', 'zitat'];
/** Stand nach AK-3 (Reihenfolge im Blatt bzw. auf der Startseite). */
const AK3_BLATT = ['jahresziel', 'lesen', 'wunschliste', 'woche', 'bingo', 'zitat'];
const AK3_START = ['jahresziel', 'lesen', 'wunschliste', 'bingo', 'zitat'];

const norm = (t: string | null | undefined) => (t ?? '').replace(/[\s  ]+/g, ' ').trim();
const q = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const qa = (s: string, r: ParentNode = document) => Array.from(r.querySelectorAll<HTMLElement>(s));
async function warte(ms = 40) {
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
const nav = () => screen.getByRole('navigation', { name: 'Hauptnavigation' });
const main = () => screen.getByRole('main');
async function menue(name: string) {
  await tippe(within(nav()).getByRole('button', { name }));
  await warte(60);
}
const startFolge = () => qa('[data-start-abschnitt]', main()).map((e) => e.getAttribute('data-start-abschnitt'));
async function startZeigt(soll: string[]) {
  await vi.waitFor(() => expect(startFolge()).toEqual(soll), W);
  await warte(40);
  expect(startFolge()).toEqual(soll);
}
async function starte() {
  vi.resetModules();
  const App = (await import('@/App')).default as unknown as ComponentType;
  render(<App />);
  await screen.findByRole('navigation', { name: 'Hauptnavigation' }, W);
  await warte(80);
}
async function neustart() {
  await warte();
  cleanup();
  await starte();
}
const einstellungen = async () => (await import('@/storage')).createEinstellungRepository();
const gespeichert = async (k: 'startAusgeblendet' | 'startReihenfolge') => {
  const w = await (await einstellungen()).lesen(k);
  return w === undefined ? undefined : (JSON.parse(w) as string[]);
};
const profilZeile = () => q('[data-profil-zeile="deine-startseite"]');
const blatt = () => q('[data-blatt-startseite]');
const blattFolge = () => qa('[data-startseite-zeile]', blatt()!).map((z) => z.getAttribute('data-startseite-zeile'));
const haken = (id: string) => q(`[data-startseite-bereich="${id}"]`, blatt()!)!;
const gesetzt = () => qa('[data-startseite-bereich]', blatt()!).filter((h) => h.getAttribute('aria-checked') === 'true').map((h) => h.getAttribute('data-startseite-bereich'));
const griff = (id: string) => q(`[data-startseite-griff="${id}"]`, blatt()!)!;
async function oeffne() {
  await menue('Profil');
  await vi.waitFor(() => expect(profilZeile()).not.toBeNull(), W);
  await tippe(profilZeile());
  await vi.waitFor(() => expect(blatt()).not.toBeNull(), W);
  await warte();
}
/** Zieht die Zeile am Griff um `plaetze` Zeilen (negativ = nach oben). */
async function ziehe(id: string, plaetze: number) {
  const g = griff(id);
  const dy = plaetze * R;
  fireEvent.pointerDown(g, { clientY: 400, pointerId: 7, button: 0 });
  fireEvent.pointerMove(g, { clientY: 400 + dy / 2, pointerId: 7 });
  fireEvent.pointerMove(g, { clientY: 400 + dy, pointerId: 7 });
  fireEvent.pointerUp(g, { clientY: 400 + dy, pointerId: 7 });
  await warte(10);
}
const speichern = async () => {
  await tippe(q('[data-startseite-speichern]', blatt()!));
  await vi.waitFor(() => expect(blatt()).toBeNull(), W);
};
async function ak3Aenderung() {
  await oeffne();
  await ziehe('jahresziel', -3);
  await tippe(haken('woche'));
  expect(blattFolge()).toEqual(AK3_BLATT);
  expect(gesetzt()).toEqual(AK3_START);
}

const WEGE: [string, () => Promise<void>][] = [
  ['„✕“', () => tippe(q('[data-startseite-schliessen]', blatt()!))],
  // Die Abdunklung liegt wie bei den übrigen Blättern direkt vor dem Blatt.
  ['die Abdunklung', () => tippe(blatt()!.previousElementSibling)],
  [
    'Herunterziehen',
    async () => {
      const g = q('[data-ziehgriff]', blatt()!)!;
      const s = SCHREIBFENSTER_ZUG_SCHWELLE + 40;
      fireEvent.pointerDown(g, { clientY: 100, pointerId: 1 });
      fireEvent.pointerMove(g, { clientY: 100 + s / 2, pointerId: 1 });
      fireEvent.pointerMove(g, { clientY: 100 + s, pointerId: 1 });
      fireEvent.pointerUp(g, { clientY: 100 + s, pointerId: 1 });
      await warte(30);
    },
  ],
  [
    'Android-Zurück',
    async () => {
      await act(async () => {
        window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
        await new Promise((r) => setTimeout(r, 30));
      });
    },
  ],
];

describe('REQ-178 Deine Startseite', () => {
  describe('AK-1 Zeile im Profil', () => {
    it('[REQ-178/AK-1] „Deine Startseite“ mit Pfeil, ohne Wert, direkt zwischen „Buchschatten“ und „Logo“, gestaltet wie „Buchschatten“', async () => {
      await starte();
      await menue('Profil');
      await vi.waitFor(() => expect(profilZeile()).not.toBeNull(), W);
      const z = profilZeile()!;
      expect(q('[data-profil-karte]')!.contains(z)).toBe(true);
      expect(norm(q('[data-zeile-bezeichnung]', z)?.textContent)).toBe('Deine Startseite');
      expect(norm(q('[data-zeile-pfeil]', z)?.textContent)).toBe('›');
      expect(norm(z.textContent).replace(/\s/g, '')).toBe('DeineStartseite›');
      const bs = q('[data-profil-zeile="buchschatten"]')!;
      expect(z.previousElementSibling).toBe(bs);
      expect(z.nextElementSibling).toBe(q('[data-profil-zeile="logo"]'));
      expect(z.style.cssText).toBe(bs.style.cssText);
    });
  });

  describe('AK-2 Blatt mit Standard', () => {
    it('[REQ-178/AK-2] Blatt „Deine Startseite“ mit Ziehgriff, „✕“, „Speichern“; sechs Bereiche in Standardreihenfolge mit Griff und Haken', async () => {
      await starte();
      await menue('Profil');
      expect(blatt()).toBeNull();
      await oeffne();
      const b = blatt()!;
      expect(b).toHaveAttribute('role', 'dialog');
      expect(b.style.position).toBe('fixed');
      expect(b.style.bottom).toBe('0px');
      expect(within(b).getByRole('heading', { name: 'Deine Startseite' })).toBeInTheDocument();
      expect(q('[data-ziehgriff]', b)).not.toBeNull();
      expect(q('[data-startseite-schliessen]', b)).toBe(within(b).getByRole('button', { name: 'Schließen' }));
      expect(q('[data-startseite-speichern]', b)).toBe(within(b).getByRole('button', { name: 'Speichern' }));
      expect(blattFolge()).toEqual(STANDARD);
      for (const id of STANDARD) {
        const z = q(`[data-startseite-zeile="${id}"]`, b)!;
        const h = haken(id);
        const g = griff(id);
        expect(z.contains(h) && z.contains(g)).toBe(true);
        expect(h).toHaveAttribute('role', 'checkbox');
        expect(h).toHaveAttribute('aria-checked', 'true');
        expect(norm(h.textContent) || h.getAttribute('aria-label')).toContain(NAMEN[id]);
        expect(q('svg[data-symbol="griff"]', g), 'Griff „≡“').not.toBeNull();
        expect(g.compareDocumentPosition(h) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      }
    });

    it('[REQ-178/AK-2] Startseite: unter dem Kopf alle sechs Bereiche in Standardreihenfolge; der Kopf steht nicht im Blatt', async () => {
      await starte();
      await startZeigt(STANDARD);
      const text = norm(main().textContent);
      for (const id of STANDARD.filter((i) => i !== 'jahresziel')) expect(text).toContain(NAMEN[id]);
      const kopf = within(main()).getByRole('heading', { level: 1 });
      expect(kopf.textContent).toMatch(/Hallo/);
      expect(kopf.compareDocumentPosition(q('[data-start-abschnitt]', main())!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      await oeffne();
      expect(blatt()!.textContent).not.toMatch(/Hallo|Datum|Gruß|Uhrzeit/);
    });

    it('[REQ-178/AK-2] zentrale Liste: Kennungen und Namen in Standardreihenfolge', () => {
      expect(STARTBEREICHE.map((b) => [b.id, b.name])).toEqual(STANDARD.map((id) => [id, NAMEN[id]]));
      expect(startbereicheOrdnen(undefined)).toEqual(STANDARD);
      expect(startbereicheOrdnen([])).toEqual(STANDARD);
    });
  });

  describe('AK-3 Speichern übernimmt Reihenfolge und Auswahl', () => {
    it('[REQ-178/AK-3] „Jahresziel“ nach oben, „Diese Woche“ ohne Haken, „Speichern“: Blatt zu, Startseite neu, Kopf unverändert', async () => {
      await starte();
      await startZeigt(STANDARD);
      const kopfHtml = () => {
        const c = q('[data-startseite]', main())!.cloneNode(true) as HTMLElement;
        for (const s of qa('[data-start-abschnitt]', c)) s.remove();
        return c.innerHTML;
      };
      const vorher = kopfHtml();
      await ak3Aenderung();
      await speichern();
      expect(profilZeile(), 'weiterhin im Profil').not.toBeNull();
      await menue('Start');
      await startZeigt(AK3_START);
      expect(kopfHtml()).toBe(vorher);
      const kopf = within(main()).getByRole('heading', { level: 1 });
      expect(kopf.compareDocumentPosition(q('[data-start-abschnitt="jahresziel"]', main())!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect((await gespeichert('startReihenfolge'))?.slice(0, 3)).toEqual(['jahresziel', 'lesen', 'wunschliste']);
      expect(await gespeichert('startAusgeblendet')).toEqual(['woche']);
    });

    it('[REQ-178/AK-3] Pfeiltasten am Griff verschieben um einen Platz, am Rand nichts; über den Rand gezogen bleibt am Rand', async () => {
      await starte();
      await oeffne();
      const taste = async (id: string, key: string) => {
        fireEvent.keyDown(griff(id), { key });
        await warte(10);
      };
      await taste('lesen', 'ArrowUp');
      await taste('zitat', 'ArrowDown');
      expect(blattFolge()).toEqual(STANDARD);
      await taste('zitat', 'ArrowUp');
      expect(blattFolge()).toEqual(['lesen', 'wunschliste', 'woche', 'jahresziel', 'zitat', 'bingo']);
      await ziehe('lesen', 9);
      expect(blattFolge()).toEqual(['wunschliste', 'woche', 'jahresziel', 'zitat', 'bingo', 'lesen']);
      await speichern();
      await menue('Start');
      await startZeigt(['wunschliste', 'woche', 'jahresziel', 'zitat', 'bingo', 'lesen']);
    });

    it('[REQ-178/AK-3] Ziehen ändert keinen Haken, Antippen des Hakens keine Reihenfolge; Blatt bleibt dabei offen', async () => {
      await starte();
      await oeffne();
      await ziehe('lesen', 2);
      expect(gesetzt()).toHaveLength(6);
      const folge = blattFolge();
      await tippe(haken('zitat'));
      expect(blattFolge()).toEqual(folge);
      expect(haken('zitat')).toHaveAttribute('aria-checked', 'false');
      await tippe(haken('zitat'));
      expect(haken('zitat')).toHaveAttribute('aria-checked', 'true');
      expect(blatt()).not.toBeNull();
    });
  });

  describe('AK-4 Ohne „Speichern“ ändert sich nichts', () => {
    it.each(WEGE)('[REQ-178/AK-4] Schließen über %s: Startseite und erneut geöffnetes Blatt im Standard, nichts gespeichert', async (_, schliesse) => {
      await starte();
      await ak3Aenderung();
      // Anders als bei „Für dich“ ist auch die Reihenfolge nur ein Entwurf.
      expect(await gespeichert('startReihenfolge')).toBeUndefined();
      await schliesse();
      await vi.waitFor(() => expect(blatt()).toBeNull(), W);
      expect(profilZeile(), 'weiterhin im Profil').not.toBeNull();
      expect(await gespeichert('startReihenfolge')).toBeUndefined();
      expect(await gespeichert('startAusgeblendet')).toBeUndefined();
      await menue('Start');
      await startZeigt(STANDARD);
      await oeffne();
      expect(blattFolge()).toEqual(STANDARD);
      expect(gesetzt()).toEqual(STANDARD);
    });

    it('[REQ-178/AK-4] bei gespeicherter eigener Anordnung bleibt diese erhalten', async () => {
      await starte();
      await ak3Aenderung();
      await speichern();
      await oeffne();
      await ziehe('zitat', -4);
      await tippe(haken('lesen'));
      await tippe(q('[data-startseite-schliessen]', blatt()!));
      await menue('Start');
      await startZeigt(AK3_START);
    });
  });

  describe('AK-5 Mindestens ein Bereich', () => {
    it('[REQ-178/AK-5] nur noch „Gerade am Lesen“: Antippen lässt den Haken gesetzt, der Hinweis erscheint kurz', async () => {
      await starte();
      await oeffne();
      for (const id of ['wunschliste', 'woche', 'jahresziel', 'bingo', 'zitat']) await tippe(haken(id));
      expect(gesetzt()).toEqual(['lesen']);
      expect(blatt()!.textContent).not.toContain(HINWEIS);
      await tippe(haken('lesen'));
      expect(gesetzt()).toEqual(['lesen']);
      expect(within(blatt()!).getByText(HINWEIS)).toBeInTheDocument();
      await vi.waitFor(() => expect(blatt()!.textContent).not.toContain(HINWEIS), { timeout: 9000 });
      await speichern();
      await menue('Start');
      await startZeigt(['lesen']);
    }, 20_000);
  });

  describe('AK-6 Dauerhaft gespeichert', () => {
    it('[REQ-178/AK-6] nach Neustart zeigen Startseite und Blatt weiterhin Reihenfolge und Auswahl', async () => {
      await starte();
      await ak3Aenderung();
      await speichern();
      await neustart();
      await startZeigt(AK3_START);
      await oeffne();
      expect(blattFolge()).toEqual(AK3_BLATT);
      expect(gesetzt()).toEqual(AK3_START);
    });
  });

  describe('AK-7 Ausgeblendete behalten ihren Platz', () => {
    it('[REQ-178/AK-7] „Diese Woche“ ausgeblendet gespeichert, wieder gesetzt: zwischen „Wunschliste“ und „Jahresziel“', async () => {
      await starte();
      await oeffne();
      await tippe(haken('woche'));
      await speichern();
      await menue('Start');
      await startZeigt(['lesen', 'wunschliste', 'jahresziel', 'bingo', 'zitat']);
      await oeffne();
      expect(blattFolge()).toEqual(STANDARD);
      expect(haken('woche')).toHaveAttribute('aria-checked', 'false');
      await tippe(haken('woche'));
      await speichern();
      await menue('Start');
      await startZeigt(STANDARD);
    });
  });

  describe('AK-8 Neue und unbekannte Bereiche', () => {
    const ALT = ['zitat', 'jahresziel', 'gibt-es-nicht', 'lesen', 'woche'];
    const SOLL = ['zitat', 'jahresziel', 'bingo', 'lesen', 'wunschliste', 'woche'];

    it('[REQ-178/AK-8] gespeicherte Reihenfolge ohne „Wunschliste“ und „Bingo“, mit unbekannter Kennung: beide sichtbar hinter ihrem Vorgänger', async () => {
      const e = await einstellungen();
      await e.speichern('startReihenfolge', JSON.stringify(ALT));
      await e.speichern('startAusgeblendet', JSON.stringify(['auch-unbekannt']));
      const fehler = vi.spyOn(console, 'error');
      await starte();
      await startZeigt(SOLL);
      await oeffne();
      expect(blattFolge()).toEqual(SOLL);
      expect(gesetzt()).toEqual(SOLL);
      expect(document.body.textContent).not.toMatch(/gibt-es-nicht|auch-unbekannt/);
      expect(fehler).not.toHaveBeenCalled();
      fehler.mockRestore();
    });

    it.each([
      ['AK-Beispiel', ALT, SOLL],
      ['neuer Bereich hinter ausgeblendetem Vorgänger am Ende', ['woche', 'jahresziel', 'zitat', 'lesen'], ['woche', 'jahresziel', 'bingo', 'zitat', 'lesen', 'wunschliste']],
      ['erster Bereich der Standardreihenfolge fehlt: steht vorn', ['zitat', 'wunschliste', 'woche', 'jahresziel'], ['lesen', 'zitat', 'wunschliste', 'woche', 'jahresziel', 'bingo']],
      ['zwei aufeinanderfolgende fehlen', ['jahresziel', 'lesen', 'zitat'], ['jahresziel', 'bingo', 'lesen', 'wunschliste', 'woche', 'zitat']],
      ['nur Unbekanntes', ['x', 'y'], STANDARD],
      ['doppelte Kennung', ['zitat', 'zitat', 'lesen', 'wunschliste', 'woche', 'jahresziel'], ['zitat', 'lesen', 'wunschliste', 'woche', 'jahresziel', 'bingo']],
    ])('[REQ-178/AK-8] startbereicheOrdnen: %s', (_, alt, soll) => {
      expect(startbereicheOrdnen(alt)).toEqual(soll);
    });

    it('[REQ-178/AK-8] unlesbarer gespeicherter Wert: Standard statt Absturz', async () => {
      const e = await einstellungen();
      await e.speichern('startReihenfolge', '{kaputt');
      await e.speichern('startAusgeblendet', 'null');
      await starte();
      await startZeigt(STANDARD);
    });
  });
});
