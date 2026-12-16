/**
 * Akzeptanztests REQ-138 – Bearbeitungsleiste: Lage, Mehr, Platzhalter, „Sichern“ und „✕“.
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

// ----------------------------------------------------------------------------- Editor und Ziehen
/** Finger mittig im Fach von Brett `nr` (1 = oberstes) bzw. waagerecht bei `mitteCm` vom linken Brettende. */
/** Zielpunkt-Versatz (REQ-135): Zielpunkt 64 dp oberhalb des Fingers. Zielpunkt mittig im Fach von Brett `nr` → Finger VERSATZ darunter. */
const VERSATZ = 64;
const fingerY = (nr: number) => OBEN + (nr - 1) * fachHoehe() + (abstandCm() * S) / 2 + VERSATZ - (regalEl()?.scrollTop ?? 0);
const fingerX = (mitteCm: number) => LINKS + mitteCm * S;
let letzter = { clientX: 0, clientY: 0 };
async function editor() {
  await tippe(q('[data-kopf-zauberstab]'));
  expect(q('[data-bibliothek-regal]')!.dataset.editor).toBe('an');
}
async function greife(b: Buch) {
  if (!buchEl(b)!.hasAttribute('data-ausgewaehlt')) await tippe(buchEl(b));
  const el = buchEl(b)!;
  letzter = { clientX: 200, clientY: 300 };
  await act(async () => {
    fireEvent.pointerDown(el, letzter);
    await schlaf(470);
  });
  expect(q(`[data-gegriffen="${b.id}"]`), 'gegriffen').not.toBeNull();
}
async function zieheXY(x: number, y: number) {
  letzter = { clientX: x, clientY: y };
  await act(async () => {
    fireEvent.pointerMove(window, letzter);
  });
}
const ziehe = (nr: number, mitteCm: number) => zieheXY(fingerX(mitteCm), fingerY(nr));
async function loslassen() {
  await act(async () => {
    fireEvent.pointerUp(window, letzter);
    await schlaf(30);
  });
}
const rahmen = () => q('[data-zielrahmen]');
const rahmenX = () => Number(rahmen()?.dataset.zielX);
const rahmenBrett = () => Number(rahmen()?.closest('[data-brett]')?.getAttribute('data-brett-nr') ?? NaN);
const rahmenBreiteCm = () => px(rahmen()?.style.width) / S;
const rueckfrage = () => q('[data-rueckfrage-fenster="verwerfen"]');
void [ziehe, zieheXY, loslassen, rahmenX, rahmenBrett, rahmenBreiteCm, rueckfrage, editor, greife];

/** „Alpha“ 15 × 22 × 3 bei 10,0–13,0 auf Brett 1, „Beta“ 13,0–16,0, links „Links“ 7,0–10,0. */
async function grund(o: { alphaX?: number; mitBeta?: boolean; abstand?: number; lage?: Lage } = {}) {
  const w = await welt();
  const alpha = buch('Alpha', [15, 22, 3]);
  const beta = buch('Beta', [15, 22, 3]);
  const links = buch('Links', [15, 22, 3]);
  const plaetze: Platz[] = [[alpha, 1, o.alphaX ?? 10, o.lage]];
  if (o.mitBeta !== false) plaetze.push([beta, 1, 13], [links, 1, 7]);
  const { liste } = await bibliothek(w, 'Zuhause', { plaetze, abstand: o.abstand, zuletzt: true });
  await zeige(w);
  await editor();
  await tippe(buchEl(alpha));
  return { w, alpha, beta, links, liste };
}
const reiter = (id: string) => q(`[data-bearbeitungsleiste] [data-leiste-reiter="${id}"]`);
const lageKnopf = (l: string) => q(`[data-bearbeitungsleiste] [data-lage="${l}"]`);
const breiteCm = (b: Buch) => px(buchEl(b)!.style.width) / S;
const hoeheCm = (b: Buch) => px(buchEl(b)!.style.height) / S;

describe('REQ-138 Bearbeitungsleiste – Grundversion', () => {
  describe('AK-1 Aufbau', () => {
    it('[REQ-138/AK-1] „Alpha“ antippen: Leiste mit „Sichern“, „✕“, Reitern Maße, Lage, Farbe, Foto, Mehr; „Lage“ aktiv mit Cover vorn, Rücken vorn (markiert), Schnitt vorn, Liegend', async () => {
      await grund();
      const leiste = q('[data-bearbeitungsleiste]')!;
      expect(leiste).not.toBeNull();
      expect(norm(q('[data-auswahl-sichern]', leiste)?.textContent)).toBe('Sichern');
      expect(q('[data-auswahl-verwerfen]', leiste)).not.toBeNull();
      expect(alle('[data-leiste-reiter]', leiste).map((e) => [e.dataset.leisteReiter, norm(e.textContent)])).toEqual([
        ['masse', 'Maße'],
        ['lage', 'Lage'],
        ['farbe', 'Farbe'],
        ['foto', 'Foto'],
        ['mehr', 'Mehr'],
      ]);
      expect(reiter('lage')).toHaveAttribute('aria-selected', 'true');
      expect(alle('[data-leiste-reiter][aria-selected="true"]', leiste)).toHaveLength(1);
      expect(alle('[data-lage]', leiste).map((e) => norm(e.textContent))).toEqual(['Cover vorn', 'Rücken vorn', 'Schnitt vorn', 'Liegend']);
      expect(lageKnopf('ruecken')).toHaveAttribute('aria-pressed', 'true');
      for (const l of ['cover', 'schnitt', 'liegend']) expect(lageKnopf(l)).toHaveAttribute('aria-pressed', 'false');
    });
  });

  describe('AK-2 Lage wechseln und sichern', () => {
    it('[REQ-138/AK-2] „Cover vorn“ + „Sichern“: „Alpha“ Cover vorn 10,0–25,0, „Beta“ 25,0–28,0; nach „Fertig“ auch nach Neustart', async () => {
      const { alpha, beta, links } = await grund();
      await tippe(lageKnopf('cover'));
      expect(buchEl(alpha)!.dataset.lage).toBe('cover');
      expect(lageKnopf('cover')).toHaveAttribute('aria-pressed', 'true');
      await tippe(q('[data-auswahl-sichern]'));
      expect(q('[data-bearbeitungsleiste]')).toBeNull();
      expect(buchEl(alpha)).not.toHaveAttribute('data-ausgewaehlt');
      expect([xVon(alpha), breiteCm(alpha)]).toEqual([10, expect.closeTo(15, 2)]);
      expect(xVon(beta)).toBeCloseTo(25, 2);
      expect(xVon(links)).toBeCloseTo(7, 2); // linker Nachbar bleibt
      await tippe(q('[data-editor-fertig]'));
      await warte(80);
      await neustart();
      expect(buchEl(alpha)!.dataset.lage).toBe('cover');
      expect(xVon(alpha)).toBeCloseTo(10, 2);
      expect(xVon(beta)).toBeCloseTo(25, 2);
    });

    it('[REQ-138/AK-2] anderes Buch antippen wirkt wie „Sichern“', async () => {
      const { alpha, beta } = await grund();
      await tippe(lageKnopf('cover'));
      await tippe(buchEl(beta));
      expect(buchEl(alpha)!.dataset.lage).toBe('cover');
      expect(buchEl(beta)).toHaveAttribute('data-ausgewaehlt');
      await tippe(q('[data-auswahl-verwerfen]')); // ✕ bei Beta setzt nur Beta zurück
      expect(buchEl(alpha)!.dataset.lage).toBe('cover');
    });
  });

  describe('AK-3 „Liegend“', () => {
    it('[REQ-138/AK-3] rechts frei, „Liegend“: 22,0 cm breit, 3,0 cm hoch bei 10,0–32,0', async () => {
      const { alpha } = await grund({ mitBeta: false });
      await tippe(lageKnopf('liegend'));
      expect(buchEl(alpha)!.dataset.lage).toBe('liegend');
      expect(xVon(alpha)).toBeCloseTo(10, 2);
      expect(breiteCm(alpha)).toBeCloseTo(22, 2);
      expect(hoeheCm(alpha)).toBeCloseTo(3, 2);
      expect(q('[data-flaeche="ruecken"]', buchEl(alpha)!)).toHaveAttribute('data-gedreht');
    });
  });

  describe('AK-4 Lage nicht möglich', () => {
    it('[REQ-138/AK-4] „Alpha“ bei 60,0–63,0 (Brett 64,4), „Cover vorn“: „Das Buch passt hier nicht aufs Brett“, bleibt Rücken vorn bei 60,0–63,0', async () => {
      const { alpha } = await grund({ alphaX: 60, mitBeta: false });
      await tippe(lageKnopf('cover'));
      expect(hinweis()).toBe('Das Buch passt hier nicht aufs Brett');
      expect(buchEl(alpha)!.dataset.lage).toBe('ruecken');
      expect(lageKnopf('ruecken')).toHaveAttribute('aria-pressed', 'true');
      expect(xVon(alpha)).toBeCloseTo(60, 2);
      expect(breiteCm(alpha)).toBeCloseTo(3, 2);
    });

    it('[REQ-138/AK-4] Grenzfall Höhe: liegend bei 20 cm Brettabstand, „Rücken vorn“ (22 cm hoch): „Regalabstand für dieses Buch zu gering“, bleibt liegend', async () => {
      const { alpha } = await grund({ mitBeta: false, abstand: 20, lage: 'liegend' });
      await tippe(lageKnopf('ruecken'));
      expect(hinweis()).toBe('Regalabstand für dieses Buch zu gering');
      expect(buchEl(alpha)!.dataset.lage).toBe('liegend');
    });

    it('[REQ-138/AK-4] Grenzfall Nachbarn: rechte Nachbarn können nicht weiter ausweichen → „Auf diesem Brett ist nicht genug Platz“, Lage und Nachbarn unverändert', async () => {
      const w = await welt();
      const alpha = buch('Alpha', [15, 22, 3]);
      const rechts = buch('Rechts', [15, 22, 50]);
      await bibliothek(w, 'Zuhause', { plaetze: [[alpha, 1, 10], [rechts, 1, 13]], zuletzt: true });
      await zeige(w);
      await editor();
      await tippe(buchEl(alpha));
      await tippe(lageKnopf('cover'));
      expect(hinweis()).toBe('Auf diesem Brett ist nicht genug Platz');
      expect(buchEl(alpha)!.dataset.lage).toBe('ruecken');
      expect(xVon(rechts)).toBeCloseTo(13, 2);
    });
  });

  describe('AK-5 „✕“ setzt zurück', () => {
    it('[REQ-138/AK-5] ausgewählt, Cover vorn, auf Brett 2 verschoben, „✕“: wieder Rücken vorn auf Brett 1 am Platz, Nachbarn wie vorher, Leiste zu', async () => {
      const { alpha, beta, links } = await grund();
      await tippe(lageKnopf('cover'));
      expect(xVon(beta)).toBeCloseTo(25, 2);
      await greife(alpha);
      await ziehe(2, 30);
      await loslassen();
      expect(brettVon(alpha)).toBe(2);
      await tippe(q('[data-auswahl-verwerfen]'));
      expect(q('[data-bearbeitungsleiste]')).toBeNull();
      expect(buchEl(alpha)).not.toHaveAttribute('data-ausgewaehlt');
      expect([brettVon(alpha), xVon(alpha), buchEl(alpha)!.dataset.lage]).toEqual([1, 10, 'ruecken']);
      expect([brettVon(beta), xVon(beta)]).toEqual([1, 13]);
      expect([brettVon(links), xVon(links)]).toEqual([1, 7]);
      // nichts mehr geändert → „✕“ des Editors ohne Rückfrage
      await tippe(q('[data-editor-abbrechen]'));
      expect(q('[data-rueckfrage-fenster="verwerfen"]')).toBeNull();
    });
  });

  describe('AK-6 Aus der Bibliothek entfernen', () => {
    it('[REQ-138/AK-6] „Mehr“ → „Aus der Bibliothek entfernen“ (rot): weder Regal noch Liste, Anzahl − 1, Leiste zu; nach „Fertig“ auch nach Neustart', async () => {
      const { alpha, liste } = await grund();
      expect(norm(q('[data-regal-anzahl]')?.textContent)).toBe('3 Bücher');
      await tippe(reiter('mehr'));
      const k = q('[data-auswahl-entfernen]')!;
      expect(norm(k.textContent)).toBe('Aus der Bibliothek entfernen');
      const { bibliothekFarbe } = await import('@/theme/farben');
      // Farbrolle „entfernen“ (Warnfarbe), auf Zuruf änderbar
      expect(k.getAttribute('style')).toContain(bibliothekFarbe('entfernen' as never));
      await tippe(k);
      expect(buchEl(alpha)).toBeNull();
      expect(norm(q('[data-regal-anzahl]')?.textContent)).toBe('2 Bücher');
      expect(q('[data-bearbeitungsleiste]')).toBeNull();
      expect(q('[data-rueckfrage-fenster]')).toBeNull();
      await tippe(q('[data-editor-fertig]'));
      await warte(80);
      const w2 = await neustart();
      expect(buchEl(alpha)).toBeNull();
      expect((await w2.listen.zugehoerigkeiten()).some((z) => z.listeId === liste.id && z.buchId === alpha.id)).toBe(false);
    });

    it('[REQ-138/AK-6] nach „✕“ des Editors und „Verwerfen“ ist „Alpha“ wieder da', async () => {
      const { alpha } = await grund();
      await tippe(reiter('mehr'));
      await tippe(q('[data-auswahl-entfernen]'));
      await tippe(q('[data-editor-abbrechen]'));
      await tippe(q('[data-verwerfen]'));
      expect(buchEl(alpha)).not.toBeNull();
      expect(xVon(alpha)).toBeCloseTo(10, 2);
      expect(norm(q('[data-regal-anzahl]')?.textContent)).toBe('3 Bücher');
    });
  });

  describe('AK-7 Kein Platzhalter-Reiter mehr', () => {
    it('[REQ-138/AK-7] kein Reiter zeigt „später“: „Maße“ Lineal, „Farbe“ Farbauswahl, „Foto“ „Bei Thalia ansehen“; bloßes Wechseln ändert am Buch nichts', async () => {
      const { alpha } = await grund();
      const vorher = buchEl(alpha)!.outerHTML;
      await tippe(reiter('masse'));
      expect(reiter('masse')).toHaveAttribute('aria-selected', 'true');
      expect(q('[data-bearbeitungsleiste] [data-platzhalter="masse"]')).toBeNull();
      expect(document.body.textContent).not.toContain('kommt in Teil B');
      expect(q('[data-bearbeitungsleiste] [data-lineal]')).not.toBeNull();
      expect(buchEl(alpha)!.outerHTML).toBe(vorher); // Öffnen des Lineals ändert nichts
      await tippe(reiter('farbe'));
      expect(q('[data-bearbeitungsleiste] [data-farbe-feld]')).not.toBeNull();
      expect(q('[data-bearbeitungsleiste]')!.textContent).not.toContain('später');
      await tippe(reiter('foto'));
      expect(norm(q('[data-bearbeitungsleiste]')!.textContent)).toContain('Bei Thalia ansehen');
      expect(q('[data-bearbeitungsleiste]')!.textContent).not.toContain('später');
      expect(buchEl(alpha)!.outerHTML).toBe(vorher);
    });
  });
});
