/**
 * Akzeptanztest REQ-131 AK-10 – Sicherer Bereich am unteren Rand (Nacharbeit 0.16.1, Punkt 8).
 * Abgeleitet aus dem REQ-Text. jsdom kennt kein Layout und keine Geräte-Insets; geprüft wird deshalb die ganze App
 * strukturell: Jedes Fenster bzw. jede Leiste und jedes ihrer bedienbaren Elemente ist entweder
 *  (a) selbst bzw. über einen Vorfahren mit `safe-area-inset-bottom` (Fallback 0) unten abgesetzt, oder
 *  (b) liegt ohne fixierten Vorfahren im Inhaltsbereich <main> oberhalb der Hauptnavigation, die den sicheren
 *      Bereich freihält, oder
 *  (c) ist ein mittig fixiertes Fenster (Rückfrage).
 * Die tatsächliche Lage auf dem Gerät (48 dp) prüft der CEO in der APK.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import type { Liste } from '@/domain/listen';
import type { Kopfschrift, Regal } from '@/domain/regal';
import type { BookRepository, EinstellungRepository, ImageStore, ListenRepository, RegalRepository } from '@/storage';
import { InMemoryImageStore } from '@/storage/InMemoryImageStore';
import { APP_VERSION } from '@/plattform/version';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));

// ============================================================================ Oberfläche (Kopf wie REQ-147)
const S = 5.9;
const LINKS = 16;
const OBEN = 100;
const UNTEN = 800;
const W = { timeout: 4000 };
const original = Element.prototype.getBoundingClientRect;
const originalScroll = Element.prototype.scrollIntoView;
const regalEl = () => document.querySelector<HTMLElement>('[data-regal]');
beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('IDBKeyRange', IDBKeyRange);
  vi.stubGlobal('innerWidth', 412);
  Element.prototype.scrollIntoView = vi.fn();
  Element.prototype.getBoundingClientRect = function (this: Element) {
    const el = this as HTMLElement;
    const nr = Number(el.dataset?.brettNr);
    const breite = window.innerWidth - 2 * LINKS;
    if (nr) {
      const h = 30 * S + 9;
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
  localStorage.clear();
});
type Komp = ComponentType<Record<string, unknown>>;
type Welt = { repo: BookRepository; listen: ListenRepository; regale: RegalRepository; einst: EinstellungRepository; Regal: Komp };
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
const buch = (titel: string, f: Partial<Buch> = {}): Buch => ({ id: crypto.randomUUID(), titel, status: 'ungelesen', breiteMm: 150, hoeheMm: 220, dickeMm: 30, ...f });
/** [Buch, Brett-Nr, x in cm] */
type Platz = [Buch, number, number];
interface BibOpt {
  name?: string;
  bretter?: number;
  plaetze?: Platz[];
  nurListe?: Buch[];
  brett?: string;
  kopfschrift?: Kopfschrift | string;
  zuletzt?: boolean;
}
async function bibliothek(w: Welt, o: BibOpt = {}) {
  const liste: Liste = { id: crypto.randomUUID(), art: 'bibliothek', name: o.name ?? 'Zuhause' };
  await w.listen.listeSpeichern(liste);
  const bretter = Array.from({ length: o.bretter ?? 2 }, () => ({ id: crypto.randomUUID(), name: '', gesperrt: false }));
  const regal: Regal = {
    listeId: liste.id,
    einstellungen: { brettabstandCm: 30, wand: 'helles-holz', brett: o.brett ?? 'schlicht', ...(o.kopfschrift ? { kopfschrift: o.kopfschrift as Kopfschrift } : {}) },
    bretter,
    objekte: (o.plaetze ?? []).map(([b, nr, x]) => ({ id: crypto.randomUUID(), art: 'buch' as const, buchId: b.id, brettId: bretter[nr - 1].id, xCm: x, lage: 'ruecken' as const, liegtAuf: null, fixiert: false })),
  };
  for (const b of [...(o.plaetze ?? []).map((p) => p[0]), ...(o.nurListe ?? [])]) {
    if (!(await w.repo.get(b.id))) await w.repo.save(b);
    await w.listen.zuordnen({ listeId: liste.id, buchId: b.id });
  }
  await w.regale.regalSpeichern(regal);
  if (o.zuletzt !== false) await w.einst.speichern('bibliothekZuletzt', liste.id);
  return { liste, bretter };
}
const bilder: ImageStore = new InMemoryImageStore();
async function bereit() {
  await vi.waitFor(() => expect(norm(q('[data-regal-name]')?.textContent)).not.toBe(''), W);
  await vi.waitFor(() => expect(alle('[data-brett]').length).toBeGreaterThan(0), W);
  await warte(40);
}
async function zeige(w: Welt, props: Record<string, unknown> = {}) {
  const R = w.Regal;
  render(<R bildspeicher={bilder} zufall={() => 0} {...props} />);
  await bereit();
}
async function neustart(props: Record<string, unknown> = {}) {
  cleanup();
  const w = await welt();
  await zeige(w, props);
  return w;
}
const editorAn = () => q('[data-bibliothek-regal]')?.dataset.editor === 'an';
async function editor() {
  await tippe(q('[data-kopf-zauberstab]'));
  expect(editorAn()).toBe(true);
}
async function palette() {
  if (!editorAn()) await editor();
  await tippe(q('[data-werkzeug="palette"]'));
  expect(q('[data-aussehen]')).not.toBeNull();
}
async function fertig() {
  await tippe(q('[data-editor-fertig]'));
  await warte(80);
  expect(editorAn()).toBe(false);
}
void [screen, within, neustart, palette, fertig];
// ============================================================================ Ende Kopf

const SAFE = /safe-area-inset-bottom/;
/** Ausdruck mit sicherem Bereich hat einen Rückfall 0 (ohne gemeldete Navigationsleiste wie bisher am Rand). */
const mitRueckfallNull = (v: string) => /safe-area-inset-bottom\s*,\s*0(px)?\s*\)/.test(v);
const untenStile = (e: HTMLElement) => [e.style.paddingBottom, e.style.padding, e.style.bottom, e.style.marginBottom, e.style.inset].join(' ');
type Art = 'eigen' | 'navigation' | 'mitte' | 'ungeschuetzt';
function schutz(el: HTMLElement): Art {
  let e: HTMLElement | null = el;
  while (e && e !== document.body) {
    const u = untenStile(e);
    if (SAFE.test(u)) {
      expect(mitRueckfallNull(u), `Rückfall 0: ${u}`).toBe(true);
      return 'eigen';
    }
    if (e.style.position === 'fixed') return e.style.top === '50%' && /translate/.test(e.style.transform) ? 'mitte' : 'ungeschuetzt';
    if (e.tagName === 'MAIN') {
      const nav = document.querySelector<HTMLElement>('nav[aria-label="Hauptnavigation"]')!;
      const nachMain = e.compareDocumentPosition(nav) & Node.DOCUMENT_POSITION_FOLLOWING;
      return nachMain && SAFE.test(untenStile(nav)) && mitRueckfallNull(nav.style.paddingBottom) ? 'navigation' : 'ungeschuetzt';
    }
    e = e.parentElement;
  }
  return 'ungeschuetzt';
}
/** Element und alle bedienbaren Elemente darin geschützt? Liefert die ungeschützten. */
function pruefe(name: string, wurzel: HTMLElement | null) {
  expect(wurzel, name).not.toBeNull();
  const teile = [wurzel!, ...alle('button, input, [role="button"], [role="menuitem"], [role="menuitemradio"]', wurzel!)];
  return teile.filter((t) => schutz(t) === 'ungeschuetzt').map((t) => `${name}: ${t.outerHTML.slice(0, 70)}`);
}

describe('REQ-131 AK-10 Sicherer Bereich am unteren Rand', () => {
  it('[REQ-131/AK-10] Bücherauswahl, Bearbeitungsleiste, Werkzeugleiste mit Hinweis, Aussehen, Einräumen, Bretter, Bibliotheksmenü und „Änderungen verwerfen?“ liegen über dem sicheren Bereich', async () => {
    const w = await welt();
    const alpha = buch('Alpha');
    await bibliothek(w, { plaetze: [[alpha, 1, 0]], nurListe: [buch('Beta')] });
    const App = (await import('@/App')).default;
    render(<App bildspeicher={bilder} />);
    const nav = await screen.findByRole('navigation', { name: 'Hauptnavigation' }, W);
    await tippe(within(nav).getByRole('button', { name: 'Bibliothek' }));
    await bereit();
    const fehler: string[] = [];
    // Bibliotheksmenü
    await tippe(q('[data-regal-titel]'));
    fehler.push(...pruefe('Bibliotheksmenü', q('[data-bibliotheksmenue]')));
    await tippe(q('[data-bibliotheksmenue-aussen]'));
    await editor();
    // Werkzeugleiste mit Hinweis
    expect(q('[data-editor-tipp]')).not.toBeNull();
    fehler.push(...pruefe('Hinweis', q('[data-editor-tipp]')), ...pruefe('Werkzeugleiste', q('[data-werkzeugleiste]')));
    // Bücherauswahl (inkl. „Hinzufügen“)
    await tippe(q('[data-buecher-hinzufuegen]'));
    fehler.push(...pruefe('Bücherauswahl', q('[data-buecherauswahl-fenster]')), ...pruefe('Hinzufügen', q('[data-buecherauswahl-hinzufuegen]')));
    await tippe(q('[data-buecherauswahl-schliessen]'));
    // Bearbeitungsleiste
    await tippe(q(`[data-regal-buch="${alpha.id}"]`));
    fehler.push(...pruefe('Bearbeitungsleiste', q('[data-bearbeitungsleiste]')));
    await tippe(q('[data-auswahl-verwerfen]'));
    // Einräumen, Bretter, Aussehen
    await tippe(q('[data-werkzeug="funkeln"]'));
    fehler.push(...pruefe('Einräumen', q('[data-einraeumen]')));
    await tippe(q('[data-werkzeug="bretter"]'));
    fehler.push(...pruefe('Bretter', q('[data-bretter-werkzeug]')));
    await tippe(q('[data-bretter-hinzufuegen]'));
    await tippe(q('[data-werkzeug="palette"]'));
    fehler.push(...pruefe('Aussehen', q('[data-aussehen]')));
    await tippe(q('[data-aussehen-verwerfen]'));
    // Rückfrage „Änderungen verwerfen?“ (Brett hinzugefügt = Änderung)
    await tippe(q('[data-editor-abbrechen]'));
    const rf = q('[data-rueckfrage-fenster="verwerfen"]');
    expect(norm(rf?.textContent)).toContain('Änderungen verwerfen?');
    fehler.push(...pruefe('Rückfrage', rf));
    expect(fehler).toEqual([]);
  });

  it('[REQ-131/AK-10] ohne gemeldete Navigationsleiste (0 dp): alle Ausdrücke des sicheren Bereichs fallen auf 0 zurück, keine festen Zusatzabstände', async () => {
    const w = await welt();
    await bibliothek(w, { plaetze: [[buch('Alpha'), 1, 0]] });
    const App = (await import('@/App')).default;
    render(<App bildspeicher={bilder} />);
    const nav = await screen.findByRole('navigation', { name: 'Hauptnavigation' }, W);
    await tippe(within(nav).getByRole('button', { name: 'Bibliothek' }));
    await bereit();
    await editor();
    await tippe(q('[data-buecher-hinzufuegen]'));
    const mitSafe = alle('*').filter((e) => SAFE.test(e.getAttribute('style') ?? ''));
    expect(mitSafe.length).toBeGreaterThan(0);
    for (const e of mitSafe) {
      const st = e.getAttribute('style')!;
      for (const m of st.matchAll(/var\(--safe-area-inset-bottom,\s*env\(safe-area-inset-bottom(,\s*[^)]*)?\)\)/g)) expect(m[1] ?? '', st).toMatch(/,\s*0(px)?/);
    }
  });
});
