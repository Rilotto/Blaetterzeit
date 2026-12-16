/**
 * Akzeptanztests REQ-133 – Reiter „Bibliothek“, normale Ansicht: Kopf, Bibliotheksmenü, Buch antippen.
 * Abgeleitet aus dem REQ-Text. Kopf wie REQ-131 (data-Attribute des Entwicklers, Repositories der App über
 * fake-indexeddb, „Neustart“ = Module neu laden; Bretter-Layout per getBoundingClientRect gemockt).
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import type { Liste } from '@/domain/listen';
import type { Lage, Regal } from '@/domain/regal';
import type { BookRepository, EinstellungRepository, ImageStore, ListenRepository, RegalRepository } from '@/storage';

// ----------------------------------------------------------------------------- gemeinsamer Kopf Regal (REQ-131–139)
vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));
const S = 5.9;
const LINKS = 16;
const OBEN = 100;
const UNTEN = 800;
const W = { timeout: 4000 };
const original = Element.prototype.getBoundingClientRect;
const originalScroll = Element.prototype.scrollIntoView;
const regalEl = () => document.querySelector<HTMLElement>('[data-regal]');
const abstandCm = () => Number(regalEl()?.dataset.brettabstandCm ?? 30);
const fachHoehe = () => abstandCm() * S + 9;
beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('IDBKeyRange', IDBKeyRange);
  vi.stubGlobal('innerWidth', 412);
  Element.prototype.scrollIntoView = vi.fn();
  Element.prototype.getBoundingClientRect = function (this: Element) {
    const el = this as HTMLElement;
    const nr = Number(el.dataset?.brettNr);
    const breite = window.innerWidth - 2 * LINKS;
    if (nr) {
      const h = fachHoehe();
      const top = OBEN + (nr - 1) * h - (regalEl()?.scrollTop ?? 0);
      return { top, bottom: top + h, left: LINKS, right: LINKS + breite, width: breite, height: h, x: LINKS, y: top, toJSON() {} } as DOMRect;
    }
    if (el.dataset?.regal !== undefined) return { top: OBEN, bottom: UNTEN, left: 0, right: window.innerWidth, width: window.innerWidth, height: UNTEN - OBEN, x: 0, y: OBEN, toJSON() {} } as DOMRect;
    return original.call(this);
  };
});
afterEach(() => {
  cleanup();
  Element.prototype.getBoundingClientRect = original;
  Element.prototype.scrollIntoView = originalScroll;
  vi.unstubAllGlobals();
});
type Komp = ComponentType<Record<string, unknown>>;
type Welt = { repo: BookRepository; listen: ListenRepository; regale: RegalRepository; einst: EinstellungRepository; Regal: Komp };
const bilder = { get: async () => undefined, put: async () => {}, remove: async () => {} } as unknown as ImageStore;
async function welt(): Promise<Welt> {
  vi.resetModules();
  const st = (await import('@/storage')) as typeof import('@/storage');
  const Regal = (await import('@/bibliothek/BibliothekRegal')).default as unknown as Komp;
  return { repo: st.createBookRepository(), listen: st.createListenRepository(), regale: st.createRegalRepository(), einst: st.createEinstellungRepository(), Regal };
}
const q = (s: string, r: ParentNode = document) => r.querySelector<HTMLElement>(s);
const alle = (s: string, r: ParentNode = document) => [...r.querySelectorAll<HTMLElement>(s)];
const norm = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim();
const schlaf = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function warte(ms = 30) {
  await act(async () => {
    await schlaf(ms);
  });
}
async function tippe(el: Element | null) {
  expect(el).not.toBeNull();
  await act(async () => {
    fireEvent.click(el!);
    await schlaf(20);
  });
}
/** Buch mit Maßen in cm (Breite × Höhe × Dicke). */
const buch = (titel: string, cm: [number, number, number] = [15, 22, 3], f: Partial<Buch> = {}): Buch => ({
  id: crypto.randomUUID(),
  titel,
  status: 'ungelesen',
  breiteMm: Math.round(cm[0] * 10),
  hoeheMm: Math.round(cm[1] * 10),
  dickeMm: Math.round(cm[2] * 10),
  ...f,
});
type Platz = [Buch, number, number, Lage?];
/** Bibliothek mit Regal: `plaetze` = [Buch, Brett-Nr (1 = oberstes), x in cm, Lage]; `nurListe` = nicht ausgestellt. */
async function bibliothek(w: Welt, name: string, o: { bretter?: number; abstand?: number; plaetze?: Platz[]; nurListe?: Buch[]; zuletzt?: boolean } = {}) {
  const liste: Liste = { id: crypto.randomUUID(), art: 'bibliothek', name };
  await w.listen.listeSpeichern(liste);
  const bretter = Array.from({ length: o.bretter ?? 2 }, () => ({ id: crypto.randomUUID(), name: '', gesperrt: false }));
  const regal: Regal = {
    listeId: liste.id,
    einstellungen: { brettabstandCm: o.abstand ?? 30, wand: 'helles-holz', brett: 'walnuss' },
    bretter,
    objekte: (o.plaetze ?? []).map(([b, nr, x, lage]) => ({ id: crypto.randomUUID(), art: 'buch' as const, buchId: b.id, brettId: bretter[nr - 1].id, xCm: x, lage: lage ?? 'ruecken', liegtAuf: null, fixiert: false })),
  };
  for (const b of [...(o.plaetze ?? []).map((p) => p[0]), ...(o.nurListe ?? [])]) {
    if (!(await w.repo.get(b.id))) await w.repo.save(b);
    await w.listen.zuordnen({ listeId: liste.id, buchId: b.id });
  }
  await w.regale.regalSpeichern(regal);
  if (o.zuletzt) await w.einst.speichern('bibliothekZuletzt', liste.id);
  return { liste, regal };
}
async function speichern(w: Welt, ...bs: Buch[]) {
  for (const b of bs) await w.repo.save(b);
}
/** Reiter „Bibliothek“ allein anzeigen (Repositories der App) und warten, bis das Regal steht. */
async function zeige(w: Welt, props: Record<string, unknown> = {}) {
  const R = w.Regal;
  render(<R bildspeicher={bilder} {...props} />);
  await bereit();
}
async function bereit() {
  await vi.waitFor(() => expect(norm(q('[data-regal-name]')?.textContent)).not.toBe(''), W);
  await vi.waitFor(() => expect(alle('[data-brett]').length).toBeGreaterThan(0), W);
  await warte(40);
}
async function neustart(props: Record<string, unknown> = {}) {
  cleanup();
  const w = await welt();
  await zeige(w, props);
  return w;
}
const buchEl = (b: Buch) => q(`[data-regal-buch="${b.id}"]`);
const brettVon = (b: Buch) => Number(buchEl(b)?.closest('[data-brett]')?.getAttribute('data-brett-nr') ?? NaN);
const xVon = (b: Buch) => Number(buchEl(b)?.dataset.xCm);
const px = (v: string | undefined) => parseFloat(v ?? 'NaN');
const hinweis = () => norm(q('[data-hinweis]')?.textContent);
void [screen, within, speichern, neustart, brettVon, xVon, hinweis, tippe, px];
// ----------------------------------------------------------------------------- Ende Kopf

const quelle = { scannen: async () => null, galerie: async () => null };
const kopfText = () => ({
  titel: norm(q('[data-regal-name]')?.textContent),
  anzahl: norm(q('[data-regal-anzahl]')?.textContent),
  lupe: !!q('[data-kopf-lupe]'),
  plus: !!q('[data-kopf-plus]'),
  stab: !!q('[data-kopf-zauberstab]'),
});
async function umbenennenMit(wert: string, art: 'enter' | 'daneben') {
  const feld = await vi.waitFor(() => q('[data-regal-titel-eingabe]') as HTMLInputElement, W);
  await act(async () => {
    fireEvent.change(feld, { target: { value: wert } });
    if (art === 'enter') fireEvent.keyDown(feld, { key: 'Enter', code: 'Enter' });
    else {
      fireEvent.pointerDown(regalEl()!);
      fireEvent.blur(feld);
      fireEvent.click(regalEl()!);
    }
    await schlaf(100);
  });
}

/** Einträge ohne die Sammelbibliothek „Alle Bücher“ (REQ-162, seit 0.17.2 immer vorhanden). */
const ohneSammel = (t: string) => !t.startsWith('Alle Bücher');

describe('REQ-133 Reiter „Bibliothek“ – normale Ansicht', () => {
  describe('AK-1 Kopf der normalen Ansicht', () => {
    it('[REQ-133/AK-1] „Zuhause“ mit 3 Büchern (2 ausgestellt): Kopf zeigt „Zuhause“, „3 Bücher“, Lupe, Plus, Zauberstab', async () => {
      const w = await welt();
      const [a, b, c] = [buch('A'), buch('B'), buch('C')];
      await bibliothek(w, 'Zuhause', { plaetze: [[a, 1, 0], [b, 1, 5]], nurListe: [c], zuletzt: true });
      await zeige(w);
      expect(kopfText()).toEqual({ titel: 'Zuhause', anzahl: '3 Bücher', lupe: true, plus: true, stab: true });
      expect(q('[data-editor-fertig]')).toBeNull();
      expect(q('[data-editor-abbrechen]')).toBeNull();
    });

    it('[REQ-133/AK-1] Grenzfälle: ein Buch „1 Buch“, kein Buch „0 Bücher“', async () => {
      const w = await welt();
      await bibliothek(w, 'Eins', { nurListe: [buch('A')], zuletzt: true });
      await zeige(w);
      expect(kopfText().anzahl).toBe('1 Buch');
      cleanup();
      const w2 = await welt();
      await bibliothek(w2, 'Leer', { zuletzt: true });
      await zeige(w2);
      expect(kopfText().anzahl).toBe('0 Bücher');
    });
  });

  describe('AK-2 Lupe ist Platzhalter', () => {
    it('[REQ-133/AK-2] Lupe: kurz „Diese Funktion ist noch nicht umgesetzt“, sonst ändert sich nichts', async () => {
      const w = await welt();
      const a = buch('A');
      await bibliothek(w, 'Zuhause', { plaetze: [[a, 1, 7]], zuletzt: true });
      await zeige(w);
      const vorher = document.querySelector('[data-regal]')!.innerHTML;
      await tippe(q('[data-kopf-lupe]'));
      expect(hinweis()).toBe('Diese Funktion ist noch nicht umgesetzt');
      expect(q('[data-bibliothek-regal]')!.dataset.editor).toBe('aus');
      expect(document.querySelector('[data-regal]')!.innerHTML).toBe(vorher);
      // „kurz“: verschwindet wieder
      await vi.waitFor(() => expect(q('[data-hinweis]')).toBeNull(), { timeout: 4000 });
    });
  });

  describe('AK-3 Bibliotheksmenü und Wechseln', () => {
    it('[REQ-133/AK-3] Menü zeigt „Büro · 1 Buch“, „Zuhause · 3 Bücher“ (A–Z) mit Haken bei „Zuhause“, „Neue Bibliothek“, „Umbenennen“; „Büro“ antippen wechselt', async () => {
      const w = await welt();
      const { liste: zuhause } = await bibliothek(w, 'Zuhause', { nurListe: [buch('A'), buch('B'), buch('C')], zuletzt: true });
      const { liste: buero } = await bibliothek(w, 'Büro', { nurListe: [buch('D')] });
      await zeige(w);
      await tippe(q('[data-regal-titel]'));
      const eintraege = alle('[data-bibliothek-eintrag]');
      // Seit 0.17.2 steht dort zusätzlich die Sammelbibliothek „Alle Bücher“ (REQ-162); hier nicht Gegenstand.
      expect(eintraege.map((e) => norm(e.textContent)).filter(ohneSammel)).toEqual(['Büro · 1 Buch', 'Zuhause · 3 Bücher']);
      const z = q(`[data-bibliothek-eintrag="${zuhause.id}"]`)!;
      const b = q(`[data-bibliothek-eintrag="${buero.id}"]`)!;
      expect(z.hasAttribute('data-aktiv') || z.getAttribute('aria-checked') === 'true').toBe(true);
      expect(b.hasAttribute('data-aktiv') || b.getAttribute('aria-checked') === 'true').toBe(false);
      expect(norm(q('[data-bibliothek-neu]')?.textContent)).toBe('Neue Bibliothek');
      expect(norm(q('[data-bibliothek-umbenennen]')?.textContent)).toBe('Umbenennen');
      await tippe(b);
      await vi.waitFor(() => expect(kopfText().titel).toBe('Büro'), W);
      expect(q('[data-bibliotheksmenue]')).toBeNull();
      expect(kopfText().anzahl).toBe('1 Buch');
      // als zuletzt gewählte gemerkt (REQ-131)
      await neustart();
      expect(kopfText().titel).toBe('Büro');
    });

    it('[REQ-133/AK-3] Antippen außerhalb des Menüs schließt es ohne Änderung', async () => {
      const w = await welt();
      await bibliothek(w, 'Zuhause', { zuletzt: true });
      await bibliothek(w, 'Büro');
      await zeige(w);
      await tippe(q('[data-regal-titel]'));
      expect(q('[data-bibliotheksmenue]')).not.toBeNull();
      await tippe(q('[data-bibliotheksmenue-aussen]'));
      expect(q('[data-bibliotheksmenue]')).toBeNull();
      expect(kopfText().titel).toBe('Zuhause');
    });
  });

  describe('AK-4 Neue Bibliothek', () => {
    it('[REQ-133/AK-4] „Neue Bibliothek“, „Urlaub“ + Enter: leere „Urlaub“ mit zwei Brettern, „0 Bücher“, im Menü und in der Listenübersicht, auch nach Neustart', async () => {
      const w = await welt();
      await bibliothek(w, 'Zuhause', { nurListe: [buch('A')], zuletzt: true });
      await zeige(w);
      await tippe(q('[data-regal-titel]'));
      await tippe(q('[data-bibliothek-neu]'));
      const feld = await vi.waitFor(() => q('[data-regal-titel-eingabe]') as HTMLInputElement, W);
      expect(feld.value).toBe('Neue Bibliothek');
      await umbenennenMit('Urlaub', 'enter');
      await vi.waitFor(() => expect(kopfText().titel).toBe('Urlaub'), W);
      expect(kopfText().anzahl).toBe('0 Bücher');
      expect(alle('[data-brett]')).toHaveLength(2);
      expect(abstandCm()).toBe(30);
      expect(q('[data-wand="helles-holz"]')).not.toBeNull();
      await tippe(q('[data-regal-titel]'));
      expect(alle('[data-bibliothek-eintrag]').map((e) => norm(e.textContent)).filter(ohneSammel)).toEqual(['Urlaub · 0 Bücher', 'Zuhause · 1 Buch']);
      await neustart();
      expect(kopfText().titel).toBe('Urlaub');
      cleanup();
      const BIB = (await import('@/views/BibliothekAnsicht')).default as unknown as Komp;
      render(<BIB bildspeicher={bilder} bildquelle={quelle} />);
      await vi.waitFor(() => expect(screen.getAllByText(/Urlaub/).length).toBeGreaterThan(0), W);
    });

    it('[REQ-133/AK-4] Grenzfall: „Neue Bibliothek“ gibt es schon → Vorbelegung „Neue Bibliothek 2“', async () => {
      const w = await welt();
      await bibliothek(w, 'Neue Bibliothek', { zuletzt: true });
      await zeige(w);
      await tippe(q('[data-regal-titel]'));
      await tippe(q('[data-bibliothek-neu]'));
      const feld = await vi.waitFor(() => q('[data-regal-titel-eingabe]') as HTMLInputElement, W);
      expect(feld.value).toBe('Neue Bibliothek 2');
    });
  });

  describe('AK-5 Umbenennen', () => {
    it('[REQ-133/AK-5] „Umbenennen“, „Wohnzimmer“, daneben tippen: Titel „Wohnzimmer“, auch nach Neustart; leerer Name + Enter: bleibt „Wohnzimmer“', async () => {
      const w = await welt();
      await bibliothek(w, 'Zuhause', { zuletzt: true });
      await zeige(w);
      await tippe(q('[data-regal-titel]'));
      await tippe(q('[data-bibliothek-umbenennen]'));
      expect(q('[data-bibliotheksmenue]')).toBeNull();
      expect((q('[data-regal-titel-eingabe]') as HTMLInputElement).value).toBe('Zuhause');
      await umbenennenMit('Wohnzimmer', 'daneben');
      await vi.waitFor(() => expect(kopfText().titel).toBe('Wohnzimmer'), W);
      await neustart();
      expect(kopfText().titel).toBe('Wohnzimmer');
      await tippe(q('[data-regal-titel]'));
      await tippe(q('[data-bibliothek-umbenennen]'));
      await umbenennenMit('', 'enter');
      await vi.waitFor(() => expect(q('[data-regal-titel-eingabe]')).toBeNull(), W);
      expect(kopfText().titel).toBe('Wohnzimmer');
      await umbenennenMit2Leerzeichen();
      await neustart();
      expect(kopfText().titel).toBe('Wohnzimmer');
    });
  });

  describe('AK-6 Tipp auf ein Buch öffnet die 3D-Ansicht', () => {
    it('[REQ-133/AK-6] Taschenbuch „Alpha“ antippen: 3D-Ansicht mit Titel, Autor, „Bearbeiten“; ✕ zurück, Regal unverändert', async () => {
      const w = await welt();
      const alpha = buch('Alpha', [12, 19, 2.5], { vorname: 'Anna', nachname: 'Autor', format: 'print', unterformat: 'taschenbuch' } as Partial<Buch>);
      const beta = buch('Beta');
      await bibliothek(w, 'Zuhause', { plaetze: [[alpha, 1, 4], [beta, 2, 20]], zuletzt: true });
      await zeige(w);
      const vorher = alle('[data-regal-buch]').map((e) => [e.dataset.regalBuch, e.dataset.xCm, e.dataset.lage, e.closest('[data-brett]')?.getAttribute('data-brett-nr')]);
      await tippe(buchEl(alpha));
      const d = await vi.waitFor(() => q('[data-ansicht3d]')!, W);
      expect(norm(q('[data-ansicht3d-titel]', d)?.textContent)).toBe('Alpha');
      expect(norm(q('[data-ansicht3d-autor]', d)?.textContent)).toContain('Anna Autor');
      expect(norm(q('[data-ansicht3d-bearbeiten]', d)?.textContent)).toBe('Bearbeiten');
      expect(q('[data-bibliothek-regal]')).not.toBeNull(); // Regal bleibt als (verschwommener) Hintergrund
      await tippe(q('[data-ansicht3d-schliessen]'));
      await vi.waitFor(() => expect(q('[data-ansicht3d]')).toBeNull(), W);
      expect(alle('[data-regal-buch]').map((e) => [e.dataset.regalBuch, e.dataset.xCm, e.dataset.lage, e.closest('[data-brett]')?.getAttribute('data-brett-nr')])).toEqual(vorher);
      expect(q('[data-bibliothek-regal]')!.dataset.editor).toBe('aus');
    });

    it('[REQ-133/AK-6] normale Ansicht: Gedrückthalten und Ziehen verschiebt kein Buch', async () => {
      const w = await welt();
      const alpha = buch('Alpha');
      await bibliothek(w, 'Zuhause', { plaetze: [[alpha, 1, 4]], zuletzt: true });
      await zeige(w);
      await act(async () => {
        fireEvent.pointerDown(buchEl(alpha)!, { clientX: 50, clientY: 250 });
        await schlaf(480);
        fireEvent.pointerMove(window, { clientX: 300, clientY: 400 });
        fireEvent.pointerUp(window, { clientX: 300, clientY: 400 });
        await schlaf(20);
      });
      expect(q('[data-gegriffen]')).toBeNull();
      expect(xVon(alpha)).toBeCloseTo(4, 2);
      expect(brettVon(alpha)).toBe(1);
    });
  });

  describe('AK-7 „Bearbeiten“ führt zu den Buchdetails', () => {
    it('[REQ-133/AK-7] „Bearbeiten“: Buchdetails von „Alpha“ mit Reiter „Details“; Zurück-Pfeil führt zum Regal', async () => {
      const w = await welt();
      const alpha = buch('Alpha', [12, 19, 2.5], { vorname: 'Anna', nachname: 'Autor' });
      await bibliothek(w, 'Zuhause', { plaetze: [[alpha, 1, 4]], zuletzt: true });
      await zeige(w, { bildquelle: quelle });
      await tippe(buchEl(alpha));
      await tippe(await vi.waitFor(() => q('[data-ansicht3d-bearbeiten]')!, W));
      const det = await screen.findByRole('region', { name: 'Buchdetails' }, W);
      await vi.waitFor(() => expect(q('[data-reiter="details"]', det)?.getAttribute('data-aktiv')).toBe('true'), W);
      expect(within(det).getAllByText('Alpha').length).toBeGreaterThan(0);
      await tippe(within(det).getAllByRole('button', { name: 'Zurück' })[0]);
      await bereit();
      expect(buchEl(alpha)).not.toBeNull();
      expect(screen.queryByRole('region', { name: 'Buchdetails' })).toBeNull();
    });
  });

  describe('AK-8 Hörbuch', () => {
    it('[REQ-133/AK-8] Hörbuch antippen: Buchdetails, keine 3D-Ansicht', async () => {
      const w = await welt();
      const hb: Buch = { id: crypto.randomUUID(), titel: 'Hörstück', status: 'ungelesen', format: 'hoerbuch' } as Buch;
      await bibliothek(w, 'Zuhause', { plaetze: [[hb, 1, 4]], zuletzt: true });
      await zeige(w, { bildquelle: quelle });
      await tippe(buchEl(hb));
      await screen.findByRole('region', { name: 'Buchdetails' }, W);
      expect(q('[data-ansicht3d]')).toBeNull();
    });
  });

  describe('AK-9 Plus und Zauberstab', () => {
    it('[REQ-133/AK-9] Zauberstab: Editor-Modus ohne Bücherauswahl', async () => {
      const w = await welt();
      await bibliothek(w, 'Zuhause', { zuletzt: true });
      await zeige(w);
      await tippe(q('[data-kopf-zauberstab]'));
      expect(q('[data-bibliothek-regal]')!.dataset.editor).toBe('an');
      expect(q('[data-buecherauswahl]')).toBeNull();
    });

    it('[REQ-133/AK-9] Plus: Editor-Modus mit geöffneter Bücherauswahl', async () => {
      const w = await welt();
      await bibliothek(w, 'Zuhause', { zuletzt: true });
      await zeige(w);
      await tippe(q('[data-kopf-plus]'));
      expect(q('[data-bibliothek-regal]')!.dataset.editor).toBe('an');
      expect(q('[data-buecherauswahl]')).not.toBeNull();
    });
  });
});

/** Nur Leerzeichen gelten ebenfalls als leer (Auslegung wie REQ-098). */
async function umbenennenMit2Leerzeichen() {
  await tippe(q('[data-regal-titel]'));
  await tippe(q('[data-bibliothek-umbenennen]'));
  await umbenennenMit('   ', 'enter');
  await vi.waitFor(() => expect(q('[data-regal-titel-eingabe]')).toBeNull(), W);
  expect(kopfText().titel).toBe('Wohnzimmer');
}
