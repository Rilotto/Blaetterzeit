/**
 * Akzeptanztests REQ-165 – Update-Fenster „Hey <Name>, das ist neu:“ nach einem Update.
 * Abgeleitet aus dem REQ-Text. Schnittstellen laut Absprache (sprints/sprint-18/plan-0.18.1.md):
 *  - [data-update-fenster] (role=dialog), [data-update-titel], [data-update-inhalt], [data-update-version="x.y.z"],
 *    [data-update-punkt] mit [data-update-stichwort], Knopf „Alles klar“; Komponente src/aenderungen/UpdateFenster.tsx
 *  - src/domain/aenderungen.ts: AENDERUNGEN (neueste zuerst), versionVergleichen, aenderungenSeit
 *  - Einstellung „zuletztGeseheneVersion“
 * Die ganze App läuft auf dem Standardspeicher (fake-indexeddb, localStorage). „Neustart“ = Module neu laden auf
 * demselben Speicher. Die laufende Version wird über @/plattform/version ersetzt, die Einträge durch Ändern der Liste.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { VersionsAenderungen } from '@/domain/aenderungen';
import type { Buch } from '@/domain/buch';

const stand = vi.hoisted(() => ({ version: '0.18.1', demo: [] as unknown[] }));
vi.mock('@/buecher/demodaten', () => ({
  get demoBuecher() {
    return stand.demo;
  },
}));
vi.mock('@/plattform/version', async (original) => {
  const echt = await original<typeof import('@/plattform/version')>();
  return {
    ...echt,
    get APP_VERSION() {
      return stand.version;
    },
  };
});

beforeEach(() => {
  stand.version = '0.18.1';
  stand.demo = [];
  localStorage.clear();
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('IDBKeyRange', IDBKeyRange);
});
afterEach(async () => {
  cleanup();
  // verspätetes popstate eines geschlossenen Fensters abwarten
  await new Promise((r) => setTimeout(r, 50));
  localStorage.clear();
  vi.unstubAllGlobals();
});

const W = { timeout: 4000 };
const norm = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim();
const p = (stichwort: string, text: string) => ({ stichwort, text });
const V0181: VersionsAenderungen = { version: '0.18.1', punkte: [p('Alt', 'Text aus 0.18.1.')] };
const V0182: VersionsAenderungen = { version: '0.18.2', punkte: [p('Mitte', 'Text aus 0.18.2.'), p('Zwei', 'Noch ein Punkt.')] };
const V0190: VersionsAenderungen = { version: '0.19.0', punkte: [p('Neu', 'Text aus 0.19.0.')] };
const BESTAETIGT = [
  'Update-Fenster: Nach jedem Update siehst du hier kurz, was sich geändert hat.',
  'Versionsinfo: Alle Änderungen kannst du jederzeit im Profil nachlesen.',
  'Gelesen: Fertige Bücher stehen jetzt automatisch auf 100 %.',
  'Beendet am: Du wirst gefragt, wann du das Buch beendet hast. Ungefähr reicht auch.',
];

async function warte(ms = 30) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}
async function tippe(el: Element) {
  await act(async () => {
    fireEvent.click(el);
    await new Promise((r) => setTimeout(r, 30));
  });
}

interface StartOptionen {
  version?: string;
  /** Ersetzt die Änderungseinträge; ohne Angabe die echten. */
  eintraege?: VersionsAenderungen[];
  /** Läuft vor dem Start der App auf dem Standardspeicher. */
  vorher?: (h: Speicher) => Promise<void>;
}
async function speicher() {
  const quelle = await import('@/buecher/buchQuelle');
  return { buecher: await quelle.standardRepository(), einst: quelle.standardEinstellungRepository(), profil: quelle.standardProfilRepository() };
}
type Speicher = Awaited<ReturnType<typeof speicher>>;
const neuesBuch = (): Buch => ({ id: crypto.randomUUID(), titel: 'Momo', status: 'ungelesen' });
const mitBuch = async (s: Speicher) => s.buecher.save(neuesBuch());
const gesehen = (v: string) => async (s: Speicher) => {
  await s.buecher.save(neuesBuch());
  await s.einst.speichern('zuletztGeseheneVersion', v);
};

/** Startet die App (neu) auf dem bestehenden Speicher; ein laufender Stand wird vorher ohne Schließen beendet. */
async function starte({ version = '0.18.1', eintraege, vorher }: StartOptionen = {}) {
  cleanup();
  await warte(60);
  stand.version = version;
  vi.resetModules();
  const { AENDERUNGEN } = await import('@/domain/aenderungen');
  if (eintraege) AENDERUNGEN.splice(0, AENDERUNGEN.length, ...eintraege);
  if (vorher) await vorher(await speicher());
  const App = (await import('@/App')).default as ComponentType;
  render(<App />);
  await screen.findByRole('navigation', { name: 'Hauptnavigation' }, W);
}
const fenster = () => document.querySelector<HTMLElement>('[data-update-fenster]');
async function offen() {
  return vi.waitFor(() => {
    const f = fenster();
    expect(f, 'Update-Fenster').not.toBeNull();
    return f!;
  }, W);
}
async function keinFenster() {
  await warte(300);
  expect(fenster(), 'kein Update-Fenster').toBeNull();
}
/** Dauerhaft gespeicherter Wert: neue Speicherinstanz, damit kein flüchtiger Stand der laufenden mitgelesen wird. */
const gespeicherteVersion = async () => (await import('@/storage')).createEinstellungRepository().lesen('zuletztGeseheneVersion');
const titel = (f: HTMLElement) => norm(f.querySelector('[data-update-titel]')?.textContent);
const versionen = (f: HTMLElement) => [...f.querySelectorAll('[data-update-version]')].map((e) => e.getAttribute('data-update-version'));
/** Text eines Punkts ohne ein eventuell als Zeichen gesetztes Aufzählungssymbol. */
const punktText = (e: Element) => norm(e.textContent).replace(/^[•·–-] ?/, '');
const punkte = (f: Element) => [...f.querySelectorAll('[data-update-punkt]')].map(punktText);

const WEGE: [string, (f: HTMLElement) => Promise<void>][] = [
  ['„Alles klar“', async (f) => tippe(within(f).getByRole('button', { name: 'Alles klar' }))],
  [
    'Android-Zurück',
    async () => {
      await act(async () => {
        window.dispatchEvent(new PopStateEvent('popstate'));
        await new Promise((r) => setTimeout(r, 30));
      });
    },
  ],
  [
    'Tippen außerhalb',
    async (f) => {
      const aussen = document.querySelector('[data-update-hintergrund], [data-rueckfrage-hintergrund]') ?? f.previousElementSibling ?? f.parentElement!;
      expect(f.contains(aussen)).toBe(false);
      await tippe(aussen);
    },
  ],
];

/** Berechnete Farbe eines CSS-Ausdrucks im Kontext von `ctx`. */
function farbe(ctx: Element, ausdruck: string) {
  const s = document.createElement('span');
  s.style.color = ausdruck;
  ctx.appendChild(s);
  const w = getComputedStyle(s).color;
  s.remove();
  return w;
}
function istFett(e: HTMLElement) {
  for (let n: HTMLElement | null = e; n; n = n.parentElement) {
    if (n.style.fontWeight) return n.style.fontWeight === 'bold' || Number(n.style.fontWeight) >= 600;
    if (/^(STRONG|B)$/.test(n.tagName)) return true;
  }
  return false;
}

describe('REQ-165 Update-Fenster', () => {
  describe('AK-1 Erstes Update auf 0.18.1', () => {
    it.each<[string, (s: Speicher) => Promise<void>]>([
      ['ein Buch', mitBuch],
      ['nur eine geänderte Einstellung', async (s) => s.einst.speichern('farbdesign', 'salbei')],
    ])('[REQ-165/AK-1] keine Version gespeichert, aber %s vorhanden: „Version 0.18.1“ mit genau den vier bestätigten Punkten', async (_n, vorher) => {
      await starte({ vorher });
      const f = await offen();
      expect(f).toHaveAttribute('role', 'dialog');
      expect(versionen(f)).toEqual(['0.18.1']);
      expect(norm(f.querySelector('[data-update-version]')!.textContent)).toMatch(/^Version 0\.18\.1/);
      expect(punkte(f)).toEqual(BESTAETIGT);
    });
  });

  describe('AK-2 Neuinstallation', () => {
    it('[REQ-165/AK-2] leere App: kein Fenster, auch nicht beim zweiten Start mit einem Buch; Version sofort als gesehen gespeichert', async () => {
      await starte();
      await keinFenster();
      expect(await gespeicherteVersion()).toBe('0.18.1');
      await starte({ vorher: mitBuch });
      await keinFenster();
    });

    it('[REQ-165/AK-2] Neustart ohne eigene Daten: weiterhin kein Fenster', async () => {
      await starte();
      await keinFenster();
      await starte();
      await keinFenster();
    });

    it('[REQ-165/AK-2] eingespielte Demodaten gelten nicht als Nutzerdaten', async () => {
      stand.demo = [{ id: '16500000-0000-4000-8000-000000000001', titel: 'Demobuch', status: 'ungelesen' }];
      await starte();
      await keinFenster();
      expect(await gespeicherteVersion()).toBe('0.18.1');
    });

    it('[REQ-165/AK-2] das erste Update nach einer Neuinstallation zeigt nur die neuere Version', async () => {
      await starte({ eintraege: [V0181] });
      await keinFenster();
      await starte({ version: '0.18.2', eintraege: [V0182, V0181] });
      expect(versionen(await offen())).toEqual(['0.18.2']);
    });
  });

  describe('AK-3 Übersprungene Versionen', () => {
    it('[REQ-165/AK-3] zuletzt 0.18.1, jetzt 0.19.0: „Version 0.19.0“, darunter „Version 0.18.2“ mit Punkten, nicht 0.18.1', async () => {
      await starte({ version: '0.19.0', eintraege: [V0190, V0182, V0181], vorher: gesehen('0.18.1') });
      const f = await offen();
      expect(versionen(f)).toEqual(['0.19.0', '0.18.2']);
      const [a, b] = [...f.querySelectorAll('[data-update-version]')];
      expect(norm(a.textContent)).toMatch(/^Version 0\.19\.0/);
      expect(norm(b.textContent)).toMatch(/^Version 0\.18\.2/);
      expect(punkte(f)).toEqual(['Neu: Text aus 0.19.0.', 'Mitte: Text aus 0.18.2.', 'Zwei: Noch ein Punkt.']);
      expect(f.textContent).not.toContain('Text aus 0.18.1');
    });

    it('[REQ-165/AK-3] aenderungenSeit: nur neuer als gesehen und höchstens die laufende Version; ohne gesehene Version alle bis zur laufenden', async () => {
      const { aenderungenSeit } = await import('@/domain/aenderungen');
      const liste = [V0190, V0182, V0181];
      const v = (g: string | undefined, a: string) => aenderungenSeit(g, a, liste).map((x) => x.version);
      expect(v('0.18.1', '0.19.0')).toEqual(['0.19.0', '0.18.2']);
      expect(v('0.18.1', '0.18.2')).toEqual(['0.18.2']);
      expect(v('0.17.3', '0.18.1')).toEqual(['0.18.1']);
      expect(v(undefined, '0.18.2')).toEqual(['0.18.2', '0.18.1']);
      expect(v('0.19.0', '0.19.0')).toEqual([]);
      expect(v('0.19.0', '0.18.1')).toEqual([]);
    });

    it.each([
      ['0.18.9', '0.18.10'],
      ['0.9.0', '0.18.1'],
      ['0.19.0', '1.0.0'],
    ])('[REQ-165/AK-3] Versionen werden als Zahlen verglichen: %s ist älter als %s', async (alt, neu) => {
      const { versionVergleichen } = await import('@/domain/aenderungen');
      expect(versionVergleichen(alt, neu)).toBeLessThan(0);
      expect(versionVergleichen(neu, alt)).toBeGreaterThan(0);
      expect(versionVergleichen(neu, neu)).toBe(0);
    });
  });

  describe('AK-4 Kein Update oder kein Eintrag', () => {
    it('[REQ-165/AK-4] installierte Version = zuletzt genutzte: kein Fenster', async () => {
      await starte({ vorher: gesehen('0.18.1') });
      await keinFenster();
    });

    it('[REQ-165/AK-4] neuer, aber ohne Eintrag: kein Fenster, die installierte Version gilt als gesehen', async () => {
      await starte({ version: '0.18.3', eintraege: [V0181], vorher: gesehen('0.18.1') });
      await keinFenster();
      expect(await gespeicherteVersion()).toBe('0.18.3');
    });
  });

  describe('AK-5 Erst nach dem Schließen gesehen', () => {
    it('[REQ-165/AK-5] ohne Schließen beendet: Version nicht gespeichert, Fenster erscheint erneut', async () => {
      await starte({ vorher: mitBuch });
      await offen();
      await warte(100);
      expect(await gespeicherteVersion()).toBeUndefined();
      await starte();
      await offen();
    });

    it.each(WEGE)('[REQ-165/AK-5] Schließen über %s: Fenster zu, Version gespeichert, beim nächsten Start kein Fenster', async (_n, schliessen) => {
      await starte({ vorher: mitBuch });
      await schliessen(await offen());
      await vi.waitFor(() => expect(fenster()).toBeNull(), W);
      await vi.waitFor(async () => expect(await gespeicherteVersion()).toBe('0.18.1'), W);
      await starte();
      await keinFenster();
    });

    it('[REQ-165/AK-5] Tippen in das Fenster schließt es nicht', async () => {
      await starte({ vorher: mitBuch });
      const f = await offen();
      await tippe(f.querySelector('[data-update-punkt]')!);
      await tippe(f);
      expect(fenster()).not.toBeNull();
      expect(await gespeicherteVersion()).toBeUndefined();
    });
  });

  describe('AK-6 Überschrift mit und ohne Namen', () => {
    it.each([
      ['Christine', 'Hey Christine, das ist neu:'],
      [undefined, 'Hey, das ist neu:'],
    ])('[REQ-165/AK-6] Name im Profil: %s → „%s“', async (name, soll) => {
      await starte({
        vorher: async (s) => {
          await mitBuch(s);
          if (name) await s.profil.nameSpeichern(name);
        },
      });
      await offen();
      await vi.waitFor(() => expect(titel(fenster()!)).toBe(soll), W);
    });
  });

  describe('AK-7 Darstellung der Punkte', () => {
    it('[REQ-165/AK-7] Aufzählung untereinander, jeder Punkt beginnt mit fettem Schlüsselwort mit Doppelpunkt in „Primär“', async () => {
      await starte({ vorher: mitBuch });
      const f = await offen();
      const alle = [...f.querySelectorAll<HTMLElement>('[data-update-punkt]')];
      expect(alle).toHaveLength(4);
      for (const e of alle) {
        expect(e.closest('li, [role="listitem"]'), 'Listeneintrag').not.toBeNull();
        expect(getComputedStyle(e).display).not.toMatch(/^inline/);
        const wort = e.querySelector<HTMLElement>('[data-update-stichwort]')!;
        const text = norm(wort.textContent).replace(/:$/, '');
        expect(text).not.toBe('');
        expect(punktText(e).startsWith(`${text}: `)).toBe(true);
        expect(istFett(wort), `„${text}“ fett`).toBe(true);
        expect(getComputedStyle(wort).color).toBe(farbe(f, 'var(--bz-farbe-primaer)'));
      }
    });
  });

  describe('AK-8 Langer Inhalt', () => {
    it('[REQ-165/AK-8] nur der Inhalt scrollt: alle Punkte darin, Überschrift und „Alles klar“ außerhalb, Fensterhöhe begrenzt', async () => {
      const Fenster = (await import('@/aenderungen/UpdateFenster')).default;
      const viele: VersionsAenderungen[] = Array.from({ length: 20 }, (_, i) => ({
        version: `0.${40 - i}.0`,
        punkte: Array.from({ length: 5 }, (_x, j) => p(`Wort ${j}`, 'Ein längerer Text zu dieser Änderung.')),
      }));
      render(<Fenster name="Christine" versionen={viele} onSchliessen={() => {}} />);
      const f = await offen();
      const inhalt = f.querySelector<HTMLElement>('[data-update-inhalt]')!;
      expect(inhalt.querySelectorAll('[data-update-punkt]')).toHaveLength(100);
      expect(f.querySelectorAll('[data-update-punkt]')).toHaveLength(100);
      expect(getComputedStyle(inhalt).overflowY).toMatch(/^(auto|scroll)$/);
      expect(inhalt.contains(f.querySelector('[data-update-titel]'))).toBe(false);
      expect(inhalt.contains(within(f).getByRole('button', { name: 'Alles klar' }))).toBe(false);
      expect(getComputedStyle(f).overflowY).not.toMatch(/^(auto|scroll)$/);
      const begrenzt = [f, f.parentElement!].some((e) => e.style.maxHeight !== '' || e.style.height !== '');
      expect(begrenzt, 'Höhe des Fensters begrenzt').toBe(true);
    });
  });

  describe('AK-9 Immer Pergament-Farben', () => {
    it.each(['nachtlektuere', 'minztraube'] as const)('[REQ-165/AK-9] Farbdesign %s: Fenster in „Pergament“, App dahinter im gewählten Design', async (design) => {
      await starte({
        vorher: async (s) => {
          await mitBuch(s);
          await s.einst.speichern('farbdesign', design);
        },
      });
      const f = await offen();
      const wurzel = document.querySelector<HTMLElement>('[data-app-wurzel]')!;
      await vi.waitFor(() => expect(wurzel).toHaveAttribute('data-farbdesign', design), W);
      const { farbdesigns } = await import('@/theme');
      const rgb = (hex: string) => farbe(document.body, hex);
      const pergament = farbdesigns.klassisch.werte;
      const erlaubt = Object.values(pergament).map(rgb);
      const knopf = within(f).getByRole('button', { name: 'Alles klar' });
      expect([rgb(pergament.hintergrund), rgb(pergament.kartenflaeche)], 'Fläche').toContain(getComputedStyle(f).backgroundColor);
      expect(getComputedStyle(knopf).backgroundColor, 'Knopf').toBe(rgb(pergament.primaer));
      expect(erlaubt, 'Schrift des Knopfs').toContain(getComputedStyle(knopf).color);
      expect(erlaubt, 'Überschrift').toContain(getComputedStyle(f.querySelector('[data-update-titel]')!).color);
      for (const e of f.querySelectorAll('[data-update-punkt]')) {
        expect(erlaubt, 'Schrift der Punkte').toContain(getComputedStyle(e).color);
        expect(getComputedStyle(e.querySelector('[data-update-stichwort]')!).color, 'Schlüsselwort').toBe(rgb(pergament.primaer));
      }
      expect(getComputedStyle(wurzel).backgroundColor, 'App dahinter').toBe(rgb(farbdesigns[design].werte.hintergrund));
    });
  });

  describe('AK-10 Eintrag für jede Version', () => {
    it('[REQ-165/AK-10] für die Version der package.json gibt es genau einen Eintrag mit mindestens einem vollständigen Punkt', async () => {
      const { APP_VERSION } = await vi.importActual<typeof import('@/plattform/version')>('@/plattform/version');
      const { AENDERUNGEN } = await import('@/domain/aenderungen');
      const treffer = AENDERUNGEN.filter((v) => v.version === APP_VERSION);
      expect(treffer, `Änderungseintrag für ${APP_VERSION}`).toHaveLength(1);
      expect(treffer[0].punkte.length).toBeGreaterThan(0);
    });

    it('[REQ-165/AK-10] alle Einträge: x.y.z ab 0.18.1, neueste zuerst, ohne Doppelte, jeder Punkt mit Schlüsselwort und Text', async () => {
      const { AENDERUNGEN, versionVergleichen } = await import('@/domain/aenderungen');
      expect(AENDERUNGEN.at(-1)?.version).toBe('0.18.1');
      AENDERUNGEN.forEach((v, i) => {
        expect(v.version).toMatch(/^\d+\.\d+\.\d+$/);
        if (i > 0) expect(versionVergleichen(AENDERUNGEN[i - 1].version, v.version)).toBeGreaterThan(0);
        expect(v.punkte.length).toBeGreaterThan(0);
        for (const x of v.punkte) {
          expect(x.stichwort.trim()).not.toBe('');
          expect(x.text.trim()).not.toBe('');
        }
      });
    });
  });
});
