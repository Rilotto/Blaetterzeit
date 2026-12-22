/**
 * Akzeptanztests REQ-134 – Editor-Modus: Betreten, Werkzeugleiste, „Fertig“ speichert, „✕“/Zurück fragt „Änderungen verwerfen?“.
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
import { APP_VERSION } from '@/plattform/version';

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
/** Laufende Version gilt als gesehen: sonst läge das Update-Fenster (REQ-165, dort geprüft) über der App. */
beforeEach(() => localStorage.setItem('blaetterzeit.einstellung.zuletztGeseheneVersion', APP_VERSION));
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

const zurueckTaste = async () => {
  await act(async () => {
    window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
    await schlaf(40);
  });
};
/** Alpha (Brett 1, 10,0 cm) und Beta (nicht in der Liste) – Grundlage der meisten Fälle. */
async function grundstand() {
  const w = await welt();
  const alpha = buch('Alpha');
  const beta = buch('Beta');
  await speichern(w, beta);
  const { liste } = await bibliothek(w, 'Zuhause', { plaetze: [[alpha, 1, 10]], zuletzt: true });
  return { w, alpha, beta, liste };
}
async function alphaAufBrett2(alpha: Buch) {
  await greife(alpha);
  await ziehe(2, 21.5);
  await loslassen();
  expect(brettVon(alpha)).toBe(2);
}

describe('REQ-134 Editor-Modus – Grundlagen', () => {
  describe('AK-1 Editor-Modus betreten', () => {
    it('[REQ-134/AK-1] Zauberstab: Kopf „Zuhause“, Anzahl, „✕“ und „Fertig“, keine Lupe/Plus/Zauberstab; Werkzeugleiste „Verschieben“, „Einräumen“, „Deko“, „Aussehen“, „Bretter“, „Verschieben“ aktiv', async () => {
      const { w } = await grundstand();
      await zeige(w);
      await editor();
      expect(norm(q('[data-regal-name]')?.textContent)).toBe('Zuhause');
      expect(norm(q('[data-regal-anzahl]')?.textContent)).toBe('1 Buch');
      expect(q('[data-editor-abbrechen]')).not.toBeNull();
      expect(norm(q('[data-editor-fertig]')?.textContent)).toBe('Fertig');
      expect(q('[data-kopf-lupe]')).toBeNull();
      expect(q('[data-kopf-plus]')).toBeNull();
      expect(q('[data-kopf-zauberstab]')).toBeNull();
      expect(alle('[data-werkzeug]').map((e) => e.dataset.werkzeug)).toEqual(['hand', 'funkeln', 'blatt', 'palette', 'bretter']);
      expect(q('[data-werkzeug="hand"]')).toHaveAttribute('aria-pressed', 'true');
      for (const x of ['funkeln', 'blatt', 'palette', 'bretter']) expect(q(`[data-werkzeug="${x}"]`)).toHaveAttribute('aria-pressed', 'false');
      // Beschriftungen seit 0.16.1 (REQ-154): Hand = „Verschieben“, Funkeln = „Einräumen“, Blatt = „Deko“, Palette = „Aussehen“
      expect(alle('[data-werkzeug]').map((e) => norm(q('[data-werkzeug-beschriftung]', e)?.textContent))).toEqual(['Verschieben', 'Einräumen', 'Deko', 'Aussehen', 'Bretter']);
      expect(q('[data-werkzeug="hand"] [data-sekundaer-pille]')).toHaveAttribute('data-sekundaer-pille', 'aktiv');
      // Werkzeugleiste steht unten (nach dem Regal)
      const leiste = q('[data-werkzeug="hand"]')!;
      expect(regalEl()!.compareDocumentPosition(leiste) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });
  });

  describe('AK-2 Tipp auf ein Buch im Editor öffnet keine 3D-Ansicht', () => {
    it('[REQ-134/AK-2] im Editor „Alpha“ antippen: keine 3D-Ansicht, „Alpha“ ausgewählt', async () => {
      const { w, alpha } = await grundstand();
      await zeige(w);
      await editor();
      await tippe(buchEl(alpha));
      await warte(60);
      expect(q('[data-ansicht3d]')).toBeNull();
      expect(buchEl(alpha)).toHaveAttribute('data-ausgewaehlt');
    });
  });

  describe('AK-3 Platzhalter-Werkzeug „Blatt“', () => {
    it('[REQ-134/AK-3] „Deko“ (Blatt) zeigt „Diese Funktion ist noch nicht umgesetzt“, Regal unverändert, „✕“ ohne Rückfrage', async () => {
      const { w, alpha } = await grundstand();
      await zeige(w);
      await editor();
      const vorher = regalEl()!.innerHTML;
      // „Deko“ (Blatt), Name seit REQ-154
      expect(norm(q('[data-werkzeug="blatt"] [data-werkzeug-beschriftung]')?.textContent)).toBe('Deko');
      await tippe(q('[data-werkzeug="blatt"]'));
      expect(norm(q('[data-platzhalter="werkzeug"]')?.textContent)).toBe('Diese Funktion ist noch nicht umgesetzt');
      expect(q('[data-werkzeug="blatt"]')).toHaveAttribute('aria-pressed', 'true');
      // Ein Tipp auf ein Buch wählt in diesem Werkzeug nichts aus und verschiebt nichts
      await tippe(buchEl(alpha));
      expect(regalEl()!.innerHTML).toBe(vorher);
      await tippe(q('[data-editor-abbrechen]'));
      expect(rueckfrage()).toBeNull();
      expect(q('[data-bibliothek-regal]')!.dataset.editor).toBe('aus');
    });

    it('[REQ-134/AK-3] Funkeln und Palette sind keine Platzhalter mehr (REQ-145, REQ-147)', async () => {
      const { w } = await grundstand();
      await zeige(w);
      await editor();
      await tippe(q('[data-werkzeug="funkeln"]'));
      expect(q('[data-platzhalter="werkzeug"]')).toBeNull();
      expect(q('[data-einraeumen]')).not.toBeNull();
      await tippe(q('[data-werkzeug="palette"]'));
      expect(q('[data-platzhalter="werkzeug"]')).toBeNull();
      expect(q('[data-aussehen]')).not.toBeNull();
    });
  });

  describe('AK-4 „Fertig“ speichert dauerhaft', () => {
    it('[REQ-134/AK-4] „Alpha“ von Brett 1 auf Brett 2 verschoben, „Fertig“: normale Ansicht mit „Alpha“ auf Brett 2, auch nach Neustart', async () => {
      const { w, alpha, liste } = await grundstand();
      await zeige(w);
      await editor();
      await alphaAufBrett2(alpha);
      // vor „Fertig“ ist noch nichts gespeichert (Entwurf)
      const r0 = (await w.regale.regal(liste.id))!;
      expect(r0.objekte[0].brettId).toBe(r0.bretter[0].id);
      await tippe(q('[data-editor-fertig]'));
      await warte(80);
      expect(q('[data-bibliothek-regal]')!.dataset.editor).toBe('aus');
      expect(brettVon(alpha)).toBe(2);
      const r1 = (await w.regale.regal(liste.id))!;
      expect(r1.objekte[0].brettId).toBe(r1.bretter[1].id);
      await neustart();
      expect(brettVon(alpha)).toBe(2);
      expect(xVon(alpha)).toBeCloseTo(20, 2);
    });

    it('[REQ-134/AK-4] Grenzfall: Entwurf wird ohne „Fertig“ nicht gespeichert (Neustart mitten im Editor)', async () => {
      const { w, alpha, beta, liste } = await grundstand();
      await zeige(w);
      await editor();
      await alphaAufBrett2(alpha);
      await tippe(q('[data-auswahl-sichern]'));
      await tippe(q('[data-buecher-hinzufuegen]'));
      await tippe(await vi.waitFor(() => q(`[data-buecherauswahl-buch="${beta.id}"]`)!, W));
      await tippe(q('[data-buecherauswahl-hinzufuegen]'));
      expect(buchEl(beta)).not.toBeNull();
      expect(norm(q('[data-regal-anzahl]')?.textContent)).toBe('2 Bücher');
      await warte(60);
      const w2 = await neustart();
      expect(brettVon(alpha)).toBe(1);
      expect(buchEl(beta)).toBeNull();
      expect((await w2.listen.zugehoerigkeiten()).filter((z) => z.listeId === liste.id).map((z) => z.buchId)).toEqual([alpha.id]);
    });
  });

  describe('AK-5 „✕“ ohne Änderungen', () => {
    it('[REQ-134/AK-5] nichts geändert, „✕“: keine Rückfrage, normale Ansicht', async () => {
      const { w, alpha } = await grundstand();
      await zeige(w);
      await editor();
      await tippe(buchEl(alpha)); // nur auswählen ist keine Änderung
      await tippe(q('[data-auswahl-sichern]'));
      await tippe(q('[data-editor-abbrechen]'));
      expect(rueckfrage()).toBeNull();
      expect(q('[data-bibliothek-regal]')!.dataset.editor).toBe('aus');
      expect(q('[data-kopf-zauberstab]')).not.toBeNull();
    });
  });

  describe('AK-6 „✕“ mit Änderungen: Verwerfen und Weiter bearbeiten', () => {
    it('[REQ-134/AK-6] „Alpha“ verschoben, „Beta“ hinzugefügt: Rückfrage; „Weiter bearbeiten“ behält den Entwurf; „Verwerfen“ stellt den alten Stand her, auch nach Neustart', async () => {
      const { w, alpha, beta, liste } = await grundstand();
      await zeige(w);
      await editor();
      await alphaAufBrett2(alpha);
      await tippe(q('[data-auswahl-sichern]'));
      await tippe(q('[data-buecher-hinzufuegen]'));
      await tippe(await vi.waitFor(() => q(`[data-buecherauswahl-buch="${beta.id}"]`)!, W));
      await tippe(q('[data-buecherauswahl-hinzufuegen]'));
      await tippe(q('[data-editor-abbrechen]'));
      expect(norm(rueckfrage()?.textContent)).toContain('Änderungen verwerfen?');
      expect(norm(q('[data-verwerfen]')?.textContent)).toBe('Verwerfen');
      expect(norm(q('[data-weiter-bearbeiten]')?.textContent)).toBe('Weiter bearbeiten');
      await tippe(q('[data-weiter-bearbeiten]'));
      expect(rueckfrage()).toBeNull();
      expect(q('[data-bibliothek-regal]')!.dataset.editor).toBe('an');
      expect(brettVon(alpha)).toBe(2);
      expect(buchEl(beta)).not.toBeNull();
      await tippe(q('[data-editor-abbrechen]'));
      await tippe(q('[data-verwerfen]'));
      expect(q('[data-bibliothek-regal]')!.dataset.editor).toBe('aus');
      expect(brettVon(alpha)).toBe(1);
      expect(xVon(alpha)).toBeCloseTo(10, 2);
      expect(buchEl(beta)).toBeNull();
      expect(norm(q('[data-regal-anzahl]')?.textContent)).toBe('1 Buch');
      await warte(60);
      const w2 = await neustart();
      expect(brettVon(alpha)).toBe(1);
      expect(buchEl(beta)).toBeNull();
      expect((await w2.listen.zugehoerigkeiten()).filter((z) => z.listeId === liste.id).map((z) => z.buchId)).toEqual([alpha.id]);
    });
  });

  describe('AK-7 Android-Zurück wie „✕“', () => {
    it('[REQ-134/AK-7] mit Änderung: Zurück-Taste zeigt „Änderungen verwerfen?“', async () => {
      const { w, alpha } = await grundstand();
      await zeige(w);
      await editor();
      await alphaAufBrett2(alpha);
      await tippe(q('[data-auswahl-sichern]'));
      await zurueckTaste();
      expect(norm(rueckfrage()?.textContent)).toContain('Änderungen verwerfen?');
      expect(q('[data-bibliothek-regal]')!.dataset.editor).toBe('an');
    });

    it('[REQ-134/AK-7] ohne Änderung: Zurück-Taste führt direkt zur normalen Ansicht', async () => {
      const { w } = await grundstand();
      await zeige(w);
      await editor();
      await zurueckTaste();
      expect(rueckfrage()).toBeNull();
      expect(q('[data-bibliothek-regal]')!.dataset.editor).toBe('aus');
    });

    it('[REQ-134/AK-7] offene Bücherauswahl: Zurück schließt zuerst das Fenster, der Editor bleibt', async () => {
      const { w } = await grundstand();
      await zeige(w);
      await tippe(q('[data-kopf-plus]'));
      expect(q('[data-buecherauswahl]')).not.toBeNull();
      await zurueckTaste();
      expect(q('[data-buecherauswahl]')).toBeNull();
      expect(q('[data-bibliothek-regal]')!.dataset.editor).toBe('an');
    });
  });

  describe('AK-8 Verlassen über die Hauptnavigation', () => {
    it('[REQ-134/AK-8] mit Änderung „Start“ antippen: Rückfrage; „Verwerfen“ zeigt die Startseite, „Alpha“ am alten Platz', async () => {
      const { w, alpha } = await grundstand();
      const App = (await import('@/App')).default;
      render(<App bildspeicher={bilder} />);
      const nav = await screen.findByRole('navigation', { name: 'Hauptnavigation' }, W);
      await tippe(within(nav).getByRole('button', { name: 'Bibliothek' }));
      await bereit();
      await editor();
      await alphaAufBrett2(alpha);
      await tippe(within(nav).getByRole('button', { name: 'Start' }));
      expect(norm(rueckfrage()?.textContent)).toContain('Änderungen verwerfen?');
      expect(q('[data-bibliothek-regal]')).not.toBeNull();
      // Weiter bearbeiten bleibt im Editor
      await tippe(q('[data-weiter-bearbeiten]'));
      expect(q('[data-bibliothek-regal]')!.dataset.editor).toBe('an');
      await tippe(within(nav).getByRole('button', { name: 'Start' }));
      await tippe(q('[data-verwerfen]'));
      await vi.waitFor(() => expect(q('[data-bibliothek-regal]')).toBeNull(), W);
      expect(within(nav).getByRole('button', { name: 'Start' }).getAttribute('aria-current') ?? 'page').toBeTruthy();
      await tippe(within(nav).getByRole('button', { name: 'Bibliothek' }));
      await bereit();
      expect(brettVon(alpha)).toBe(1);
      expect(xVon(alpha)).toBeCloseTo(10, 2);
      void w;
    });

    it('[REQ-134/AK-8] ohne Änderung: „Start“ wechselt ohne Rückfrage', async () => {
      await grundstand();
      const App = (await import('@/App')).default;
      render(<App bildspeicher={bilder} />);
      const nav = await screen.findByRole('navigation', { name: 'Hauptnavigation' }, W);
      await tippe(within(nav).getByRole('button', { name: 'Bibliothek' }));
      await bereit();
      await editor();
      await tippe(within(nav).getByRole('button', { name: 'Start' }));
      expect(rueckfrage()).toBeNull();
      await vi.waitFor(() => expect(q('[data-bibliothek-regal]')).toBeNull(), W);
    });
  });

  describe('AK-9 Zurück an den Ausgangsplatz ist keine Änderung', () => {
    it('[REQ-134/AK-9] „Alpha“ verschoben und an genau den Ausgangsplatz zurückgezogen: „✕“ ohne Rückfrage', async () => {
      const { w, alpha } = await grundstand();
      await zeige(w);
      await editor();
      await alphaAufBrett2(alpha);
      await greife(alpha);
      await ziehe(1, 11.5); // Mitte des Ausgangsplatzes 10,0–13,0
      await loslassen();
      expect(brettVon(alpha)).toBe(1);
      expect(xVon(alpha)).toBeCloseTo(10, 2);
      await tippe(q('[data-auswahl-sichern]'));
      await tippe(q('[data-editor-abbrechen]'));
      expect(rueckfrage()).toBeNull();
      expect(q('[data-bibliothek-regal]')!.dataset.editor).toBe('aus');
    });

    it('[REQ-134/AK-9] Gegenfall: 0,5 cm daneben ist eine Änderung → Rückfrage', async () => {
      const { w, alpha } = await grundstand();
      await zeige(w);
      await editor();
      await greife(alpha);
      await ziehe(1, 12.0);
      await loslassen();
      await tippe(q('[data-auswahl-sichern]'));
      await tippe(q('[data-editor-abbrechen]'));
      expect(rueckfrage()).not.toBeNull();
    });

    it('[REQ-134/AK-9] Logik: regaleGleich erkennt gleichen Stand, unterscheidet Brett, Lage, Position und Abstand', async () => {
      const { regaleGleich } = await import('@/bibliothek/logik');
      const basis: Regal = {
        listeId: 'l',
        einstellungen: { brettabstandCm: 30, wand: 'helles-holz', brett: 'walnuss' },
        bretter: [{ id: 'b1', name: '', gesperrt: false }, { id: 'b2', name: '', gesperrt: false }],
        objekte: [{ id: 'o1', art: 'buch', buchId: 'a', brettId: 'b1', xCm: 10, lage: 'ruecken', liegtAuf: null, fixiert: false }],
      };
      const mit = (f: (r: Regal) => void) => {
        const r = structuredClone(basis);
        f(r);
        return r;
      };
      expect(regaleGleich(basis, mit(() => {}))).toBe(true);
      expect(regaleGleich(basis, mit((r) => (r.objekte[0].id = 'neu')))).toBe(true); // gleiches Buch, neue Objekt-ID
      expect(regaleGleich(basis, mit((r) => (r.objekte[0].brettId = 'b2')))).toBe(false);
      expect(regaleGleich(basis, mit((r) => (r.objekte[0].lage = 'cover')))).toBe(false);
      expect(regaleGleich(basis, mit((r) => (r.objekte[0].xCm = 10.5)))).toBe(false);
      expect(regaleGleich(basis, mit((r) => (r.einstellungen.brettabstandCm = 30.5)))).toBe(false);
      expect(regaleGleich(basis, mit((r) => r.bretter.push({ id: 'b3', name: '', gesperrt: false })))).toBe(false);
      expect(regaleGleich(basis, mit((r) => (r.objekte = [])))).toBe(false);
    });
  });
});
