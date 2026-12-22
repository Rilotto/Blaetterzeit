/**
 * Akzeptanztests REQ-162 – Sammelbibliothek „Alle Bücher“.
 * Abgeleitet aus dem REQ-Text. Kopf Regal wie REQ-138/REQ-152 (Repositories der App über fake-indexeddb,
 * „Neustart“ = Module neu laden, Bretter-Layout per getBoundingClientRect gemockt, Bildschirm 412 dp → Brett 64,4 cm).
 *
 * Haken/Annahmen für den Entwickler:
 *  - „Start der App“ = `<App>` rendern. Das Anlegen bzw. Übernehmen der Sammelbibliothek muss dabei laufen (nicht nur
 *    in main.tsx), unabhängig vom Reiter „Bibliothek“.
 *  - „Neues Buch anlegen“ = Blatt `ManuellerEintrag` (Barcode und Online-Suche münden dort) mit `vorbelegung` für die
 *    Maße und „Hinzufügen“. Die Aufnahme in die Sammelbibliothek muss also im Anlege-Pfad dieses Blatts (oder tiefer)
 *    stattfinden, nicht erst im Aufrufer.
 *  - Die Sammelbibliothek wird im Test nur über ihr Verhalten erkannt (Name beim Anlegen, fehlendes „Liste löschen“),
 *    nicht über das interne Kennzeichen.
 *  - AK-12 „zuerst angelegt“: Listen haben kein Anlegedatum. Im Test ist A zuerst gespeichert und hat zugleich die
 *    kleinere ID (IndexedDB liefert nach Schlüssel); in SQLite gilt die rowid. Siehe Rückgabe an den Scrum Master.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import type { Liste } from '@/domain/listen';
import type { Lage, Regal, RegalBrett, RegalObjekt } from '@/domain/regal';
import type { BookRepository, EinstellungRepository, ImageStore, ListenRepository, RegalRepository } from '@/storage';
import { InMemoryImageStore } from '@/storage/InMemoryImageStore';
import { APP_VERSION } from '@/plattform/version';

// ----------------------------------------------------------------------------- gemeinsamer Kopf Regal (REQ-131 ff.)
vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));
const S = 5.9;
const LINKS = 16;
const OBEN = 100;
const UNTEN = 800;
const W = { timeout: 5000 };
const LANG = 20000;
const original = Element.prototype.getBoundingClientRect;
const originalScroll = Element.prototype.scrollIntoView;
const regalEl = () => document.querySelector<HTMLElement>('[data-regal]');
const abstandCm = () => Number(regalEl()?.dataset.brettabstandCm ?? 30);
const fachHoehe = () => abstandCm() * S + 9;
beforeEach(() => {
  // Einstellungen (Farbdesign, zuletzt gewählte Bibliothek, Lieblingsplätze) liegen im localStorage: je Test frisch.
  window.localStorage.clear();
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
  vi.restoreAllMocks();
});
type Komp = ComponentType<Record<string, unknown>>;
interface Welt {
  repo: BookRepository;
  listen: ListenRepository;
  regale: RegalRepository;
  einst: EinstellungRepository;
  App: Komp;
  Regal: Komp;
  BIB: Komp;
  ME: Komp;
  BD: Komp;
}
let bilder: ImageStore = new InMemoryImageStore();
beforeEach(() => {
  bilder = new InMemoryImageStore();
});
/** Laufende Version gilt als gesehen: sonst läge das Update-Fenster (REQ-165, dort geprüft) über der App. */
beforeEach(() => localStorage.setItem('blaetterzeit.einstellung.zuletztGeseheneVersion', APP_VERSION));
async function welt(): Promise<Welt> {
  vi.resetModules();
  const st = (await import('@/storage')) as typeof import('@/storage');
  return {
    repo: st.createBookRepository(),
    listen: st.createListenRepository(),
    regale: st.createRegalRepository(),
    einst: st.createEinstellungRepository(),
    App: (await import('@/App')).default as unknown as Komp,
    Regal: (await import('@/bibliothek/BibliothekRegal')).default as unknown as Komp,
    BIB: (await import('@/views/BibliothekAnsicht')).default as unknown as Komp,
    ME: (await import('@/buchanlegen/ManuellerEintrag')).default as unknown as Komp,
    BD: (await import('@/views/BuchDetails')).default as unknown as Komp,
  };
}
const q = (s: string, r: ParentNode = document) => r.querySelector<HTMLElement>(s);
const alle = (s: string, r: ParentNode = document) => [...r.querySelectorAll<HTMLElement>(s)];
const norm = (t: string | null | undefined) => (t ?? '').replace(/[\s  ]+/g, ' ').trim();
const schlaf = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function warte(ms = 30) {
  await act(async () => {
    await schlaf(ms);
  });
}
async function tippe(el: Element | null | undefined) {
  expect(el).toBeTruthy();
  await act(async () => {
    fireEvent.click(el!);
    await schlaf(20);
  });
}
/** Eintragungsdatum: Tag `n` ab 1.1.2026. */
const tag = (n: number) => new Date(Date.UTC(2026, 0, 1 + n, 9, 0, 0)).toISOString();
/** Buch mit Maßen in cm (Breite × Höhe × Dicke). */
const buch = (titel: string, cm: [number, number, number] = [15, 22, 3], f: Partial<Buch> = {}): Buch => ({
  id: crypto.randomUUID(),
  titel,
  status: 'ungelesen',
  seitenanzahl: 200,
  breiteMm: Math.round(cm[0] * 10),
  hoeheMm: Math.round(cm[1] * 10),
  dickeMm: Math.round(cm[2] * 10),
  ...f,
});
/** Bestand aus AK-1. */
const bestandAK1 = () => ({
  alt: buch('Alt', [15, 22, 3], { eingetragenAm: '2026-01-01T10:00:00.000Z' }),
  mittel: buch('Mittel', [15, 22, 2], { eingetragenAm: '2026-02-01T10:00:00.000Z' }),
  neu: buch('Neu', [15, 22, 4], { eingetragenAm: '2026-03-01T10:00:00.000Z' }),
});
async function speichern(w: Welt, ...bs: Buch[]) {
  for (const b of bs) await w.repo.save(b);
}
type Platz = [Buch, number, number, Lage?];
interface BibOpt {
  id?: string;
  bretter?: Partial<RegalBrett>[] | number;
  abstand?: number;
  plaetze?: Platz[];
  nurListe?: Buch[];
  wand?: string;
  wandBild?: string;
  kopfschrift?: 'hell';
  zuletzt?: boolean;
}
/** Normale Bibliothek mit Regal: `plaetze` = [Buch, Brett-Nr (1 = oberstes), x in cm, Lage]; `nurListe` = nicht ausgestellt. */
async function bibliothek(w: Welt, name: string, o: BibOpt = {}) {
  const liste: Liste = { id: o.id ?? crypto.randomUUID(), art: 'bibliothek', name };
  await w.listen.listeSpeichern(liste);
  const vorgabe = typeof o.bretter === 'number' ? Array.from({ length: o.bretter }, () => ({})) : (o.bretter ?? [{}, {}]);
  const bretter: RegalBrett[] = vorgabe.map((b) => ({ id: crypto.randomUUID(), name: '', gesperrt: false, ...b }));
  const regal: Regal = {
    listeId: liste.id,
    einstellungen: {
      brettabstandCm: o.abstand ?? 30,
      wand: o.wand ?? 'helles-holz',
      brett: 'schlicht',
      ...(o.wandBild ? { wandBild: o.wandBild } : {}),
      ...(o.kopfschrift ? { kopfschrift: o.kopfschrift } : {}),
    },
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
const bibliotheken = async (w: Welt) => (await w.listen.listen()).filter((l) => l.art === 'bibliothek');
const mitNamen = async (w: Welt, name: string) => (await bibliotheken(w)).filter((l) => l.name === name);
const mitglieder = async (w: Welt, listeId: string) =>
  (await w.listen.zugehoerigkeiten())
    .filter((z) => z.listeId === listeId)
    .map((z) => z.buchId)
    .sort();
const ids = (...bs: Buch[]) => bs.map((b) => b.id).sort();
/** Position eines Buches im gespeicherten Regal: Brett-Nr (1 = oberstes), x in cm, Lage. */
async function lageIm(w: Welt, listeId: string) {
  const r = (await w.regale.regal(listeId))!;
  expect(r, 'Regal gespeichert').toBeDefined();
  const nr = new Map(r.bretter.map((b, i) => [b.id, i + 1]));
  const pos = new Map<string, { brett: number; x: number; lage: Lage; objekt: RegalObjekt }>();
  for (const o of r.objekte) pos.set(o.buchId, { brett: nr.get(o.brettId)!, x: o.xCm, lage: o.lage, objekt: o });
  return { regal: r, bretter: r.bretter.length, pos };
}

/** App starten (Start nach dem Update bzw. Neuinstallation) und warten, bis eine Bibliothek „name“ existiert. */
async function appStart(w: Welt, name = 'Alle Bücher') {
  const A = w.App;
  render(<A bildspeicher={bilder} />);
  await screen.findByRole('navigation', { name: 'Hauptnavigation' }, W);
  await vi.waitFor(async () => expect((await mitNamen(w, name)).length).toBeGreaterThan(0), W);
  await warte(250);
}
/** Die einzige Bibliothek „Alle Bücher“ nach dem Start. */
async function sammel(w: Welt) {
  const l = await mitNamen(w, 'Alle Bücher');
  expect(l, 'genau eine Bibliothek „Alle Bücher“').toHaveLength(1);
  await vi.waitFor(async () => expect(await w.regale.regal(l[0].id)).toBeDefined(), W);
  return l[0];
}
async function bereit() {
  await vi.waitFor(() => expect(norm(q('[data-regal-name]')?.textContent)).not.toBe(''), W);
  await vi.waitFor(() => expect(alle('[data-brett]').length).toBeGreaterThan(0), W);
  await warte(40);
}
/** Reiter „Bibliothek“ allein mit der zuletzt gewählten Bibliothek `listeId`. */
async function zeigeRegal(w: Welt, listeId?: string, props: Record<string, unknown> = {}) {
  if (listeId) await w.einst.speichern('bibliothekZuletzt', listeId);
  const R = w.Regal;
  render(<R bildspeicher={bilder} zufall={() => 0} {...props} />);
  await bereit();
}
/** Im Bibliotheksmenü eine Bibliothek wählen. */
async function waehleBibliothek(listeId: string) {
  await tippe(q('[data-regal-titel]'));
  await tippe(q(`[data-bibliothek-eintrag="${listeId}"]`));
  await vi.waitFor(() => expect(alle('[data-brett]').length).toBeGreaterThan(0), W);
  await warte(60);
}
async function neustartApp(name = 'Alle Bücher') {
  cleanup();
  const w = await welt();
  await appStart(w, name);
  cleanup();
  return w;
}
const buchEl = (b: Buch) => q(`[data-regal-buch="${b.id}"]`);
const xVon = (b: Buch) => Number(buchEl(b)?.dataset.xCm);
const brettVon = (b: Buch) => Number(buchEl(b)?.closest('[data-brett]')?.getAttribute('data-brett-nr') ?? NaN);
const anzahl = () => norm(q('[data-regal-anzahl]')?.textContent);
const hinweisText = () => alle('[data-hinweis]').map((e) => norm(e.textContent)).filter(Boolean);

/** Neues Buch über „Manueller Eintrag“ anlegen (Maße über die Vorbelegung) und das angelegte Buch liefern. */
async function legeAn(w: Welt, titel: string, cm: [number, number, number] = [15, 22, 2]) {
  const ME = w.ME;
  const angelegt = vi.fn();
  render(
    <ME
      repository={w.repo}
      bildspeicher={bilder}
      onZurueck={() => {}}
      onAngelegt={angelegt}
      vorbelegung={{ titel, seitenanzahl: 120, breiteMm: cm[0] * 10, hoeheMm: cm[1] * 10, dickeMm: cm[2] * 10 }}
    />,
  );
  const d = await screen.findByRole('dialog', { name: 'Manueller Eintrag' }, W);
  await act(async () => {
    fireEvent.click(within(d).getByRole('button', { name: 'Hinzufügen' }));
    await schlaf(60);
  });
  await vi.waitFor(() => expect(angelegt).toHaveBeenCalled(), W);
  await warte(200);
  cleanup();
  const b = (await w.repo.list()).find((x) => x.titel === titel);
  expect(b, `„${titel}“ angelegt`).toBeDefined();
  return b!;
}

// ----------------------------------------------------------------------------- Listenübersicht und Blatt „Liste bearbeiten“ (wie REQ-098)
function sichtbar(el: Element | null): boolean {
  for (let n = el as HTMLElement | null; n; n = n.parentElement) {
    if (n.hidden || n.getAttribute('aria-hidden') === 'true' || n.hasAttribute('inert') || n.style?.display === 'none') return false;
  }
  return true;
}
function textEls(text: string | RegExp, root: ParentNode = document.body): HTMLElement[] {
  const passt = (t: string) => (typeof text === 'string' ? t === text : text.test(t));
  const k = Array.from(root.querySelectorAll<HTMLElement>('*')).filter((e) => passt(norm(e.textContent)) && sichtbar(e));
  return k.filter((c) => !k.some((o) => o !== c && c.contains(o)));
}
const ueberschrift = (name: string) => screen.queryAllByRole('heading', { name }).filter((h) => sichtbar(h)).at(-1);
function stift(name: string) {
  const h = ueberschrift(name)!;
  for (let n = h.parentElement; n; n = n.parentElement) {
    const k = within(n).queryAllByRole('button').filter((b) => !h.contains(b));
    const s = k.find((b) => /bearbeit|umbenenn|ändern|stift/i.test(b.getAttribute('aria-label') ?? norm(b.textContent))) ?? k[0];
    if (s) return s;
  }
  throw new Error('kein Stift');
}
const blatt = () => screen.getAllByRole('dialog').at(-1)!;
/** Listenübersicht „Bibliotheken“ öffnen und die `index`-te Bibliothek mit diesem Namen öffnen. */
async function oeffneListe(w: Welt, name: string, index = 0) {
  const BIB = w.BIB;
  render(<BIB bildspeicher={bilder} />);
  await vi.waitFor(() => expect(textEls(name).length).toBeGreaterThan(index), W);
  await tippe(textEls(name)[index]);
  await vi.waitFor(() => expect(ueberschrift(name)).toBeDefined(), W);
  await warte(40);
}
/** Blatt „Liste bearbeiten“ der geöffneten Liste: [hat Namensfeld, hat „Sichern“, hat „Liste löschen“]. */
async function bearbeitenBlatt(name: string) {
  await tippe(stift(name));
  const bl = blatt();
  const r = [
    within(bl).queryAllByRole('textbox').length > 0,
    within(bl).queryByRole('button', { name: 'Sichern' }) !== null,
    within(bl).queryByRole('button', { name: /Liste löschen/ }) !== null || /Liste löschen/.test(bl.textContent ?? ''),
  ];
  return r;
}
const anzahlTexte = () => textEls(/^(\d+ Bücher|1 Buch)$/).map((e) => norm(e.textContent));

// ============================================================================ Tests
describe('REQ-162 Sammelbibliothek „Alle Bücher“', () => {
  describe('AK-1 Anlegen mit dem Bestand', () => {
    it('[REQ-162/AK-1] nach dem Update: im Bibliotheksmenü „Alle Bücher“ – Alt 0–3, Mittel 3–5, Neu 5–9 Rücken vorn auf Brett 1, Brett 2 leer, „3 Bücher“; „Zuhause“ unverändert', async () => {
      const w = await welt();
      const { alt, mittel, neu } = bestandAK1();
      await speichern(w, alt, mittel, neu);
      const { liste: zuhause, regal: zuhauseRegal } = await bibliothek(w, 'Zuhause', { zuletzt: true });
      await appStart(w);
      const s = await sammel(w);
      // Kontrolle über den Speicher (sofort dauerhaft gespeichert)
      const l = await lageIm(w, s.id);
      expect(l.bretter).toBe(2);
      expect([alt, mittel, neu].map((b) => [l.pos.get(b.id)?.brett, l.pos.get(b.id)?.x, l.pos.get(b.id)?.lage])).toEqual([
        [1, 0, 'ruecken'],
        [1, 3, 'ruecken'],
        [1, 5, 'ruecken'],
      ]);
      expect(await mitglieder(w, s.id)).toEqual(ids(alt, mittel, neu));
      // Zuhause unverändert
      expect(await w.regale.regal(zuhause.id)).toEqual(zuhauseRegal);
      expect(await mitglieder(w, zuhause.id)).toEqual([]);
      // In der App: Menüpunkt „Bibliothek“, im Bibliotheksmenü „Alle Bücher“ wählen
      const nav = screen.getByRole('navigation', { name: 'Hauptnavigation' });
      await tippe(within(nav).getByRole('button', { name: 'Bibliothek' }));
      await bereit();
      expect(norm(q('[data-regal-name]')?.textContent)).toBe('Zuhause');
      await waehleBibliothek(s.id);
      expect(norm(q('[data-regal-name]')?.textContent)).toBe('Alle Bücher');
      expect(anzahl()).toBe('3 Bücher');
      expect(alle('[data-brett]')).toHaveLength(2);
      expect([alt, mittel, neu].map((b) => [brettVon(b), xVon(b), buchEl(b)?.dataset.lage])).toEqual([
        [1, 0, 'ruecken'],
        [1, 3, 'ruecken'],
        [1, 5, 'ruecken'],
      ]);
      expect(alle('[data-regal-buch]', q('[data-brett-nr="2"]')!)).toHaveLength(0);
    }, LANG);

    it('[REQ-162/AK-1] nach Neustart (zweimal) gleicher Stand, keine zweite Sammelbibliothek', async () => {
      const w = await welt();
      const { alt, mittel, neu } = bestandAK1();
      await speichern(w, alt, mittel, neu);
      await bibliothek(w, 'Zuhause', { zuletzt: true });
      await appStart(w);
      const s = await sammel(w);
      const vorher = await w.regale.regal(s.id);
      for (let i = 0; i < 2; i++) {
        const w2 = await neustartApp();
        const s2 = await sammel(w2);
        expect(s2.id).toBe(s.id);
        expect(await w2.regale.regal(s.id)).toEqual(vorher);
        expect(await mitglieder(w2, s.id)).toEqual(ids(alt, mittel, neu));
        expect((await bibliotheken(w2)).map((b) => b.name).sort()).toEqual(['Alle Bücher', 'Zuhause']);
      }
    }, LANG);

    it('[REQ-162/AK-1] bestehende Installation zeigt weiter die zuletzt gewählte Bibliothek; kein „Meine Bibliothek“', async () => {
      const w = await welt();
      await speichern(w, buch('Eins'));
      await bibliothek(w, 'Zuhause', { zuletzt: true });
      await appStart(w);
      cleanup();
      await zeigeRegal(w);
      expect(norm(q('[data-regal-name]')?.textContent)).toBe('Zuhause');
      expect((await bibliotheken(w)).map((b) => b.name)).not.toContain('Meine Bibliothek');
    }, LANG);

    it('[REQ-162/AK-1] Grenzfall gleiches Eintragungsdatum: Titel A–Z ohne Groß-/Kleinschreibung', async () => {
      const w = await welt();
      const gamma = buch('Gamma', [15, 22, 3], { eingetragenAm: tag(0) });
      const klein = buch('beta', [15, 22, 3], { eingetragenAm: tag(5) });
      const gross = buch('Alpha', [15, 22, 3], { eingetragenAm: tag(5) });
      await speichern(w, klein, gamma, gross);
      await appStart(w);
      const l = await lageIm(w, (await sammel(w)).id);
      expect([gamma, gross, klein].map((b) => l.pos.get(b.id)?.x)).toEqual([0, 3, 6]);
    }, LANG);
  });

  describe('AK-2 Großer Bestand', () => {
    it('[REQ-162/AK-2] 50 Bücher à 3,0 cm und „Riese“ (28 cm): 21 / 21 / 8 auf drei Brettern nach Eintragungsdatum, „Riese“ in der Liste, nicht ausgestellt, kein Hinweis', async () => {
      const w = await welt();
      const bs = Array.from({ length: 50 }, (_, i) => buch(`Band ${String(i + 1).padStart(2, '0')}`, [15, 22, 3], { eingetragenAm: tag(i * 2) }));
      const riese = buch('Riese', [20, 28, 3], { eingetragenAm: tag(21) }); // zwischen Band 11 und Band 12
      // in vermischter Reihenfolge speichern: das Datum entscheidet, nicht die Speicherreihenfolge
      await speichern(w, ...[...bs].reverse(), riese);
      await appStart(w);
      const s = await sammel(w);
      const l = await lageIm(w, s.id);
      expect(l.bretter).toBe(3);
      const jeBrett = [1, 2, 3].map((nr) => bs.filter((b) => l.pos.get(b.id)?.brett === nr).length);
      expect(jeBrett).toEqual([21, 21, 8]);
      bs.forEach((b, i) => {
        const p = l.pos.get(b.id);
        expect([p?.brett, p?.x, p?.lage], b.titel).toEqual([Math.floor(i / 21) + 1, expect.closeTo((i % 21) * 3, 5), 'ruecken']);
      });
      expect(l.pos.has(riese.id)).toBe(false);
      expect(await mitglieder(w, s.id)).toEqual(ids(...bs, riese));
      expect(hinweisText()).toEqual([]);
      cleanup();
      await zeigeRegal(w, s.id);
      expect(anzahl()).toBe('51 Bücher');
      expect(alle('[data-brett]')).toHaveLength(3);
      expect(buchEl(riese)).toBeNull();
      expect(hinweisText()).toEqual([]);
      expect(alle('[data-leuchtrahmen]')).toHaveLength(0);
    }, LANG);

    it('[REQ-162/AK-2] Grenzfall: 21 Bücher passen genau auf Brett 1, das 22. öffnet Brett 2, kein drittes Brett', async () => {
      const w = await welt();
      const bs = Array.from({ length: 22 }, (_, i) => buch(`B${String(i).padStart(2, '0')}`, [15, 22, 3], { eingetragenAm: tag(i) }));
      await speichern(w, ...bs);
      await appStart(w);
      const l = await lageIm(w, (await sammel(w)).id);
      expect(l.bretter).toBe(2);
      expect([l.pos.get(bs[20].id)?.brett, l.pos.get(bs[20].id)?.x]).toEqual([1, 60]);
      expect([l.pos.get(bs[21].id)?.brett, l.pos.get(bs[21].id)?.x]).toEqual([2, 0]);
    }, LANG);
  });

  describe('AK-3 Neues Buch unten rechts mit kurzem Leuchten', () => {
    it('[REQ-162/AK-3] „Frisch“ (2,0) über „Manueller Eintrag“, andere Bibliothek gewählt: in der Sammelbibliothek Brett 2 bei 62,4–64,4 mit Leuchtrahmen; nach ~3 s und beim nächsten Öffnen ohne; nicht in „Zuhause“', async () => {
      const w = await welt();
      const { alt, mittel, neu } = bestandAK1();
      await speichern(w, alt, mittel, neu);
      const { liste: zuhause } = await bibliothek(w, 'Zuhause', { zuletzt: true });
      await appStart(w);
      const s = await sammel(w);
      cleanup();
      const frisch = await legeAn(w, 'Frisch', [15, 22, 2]);
      // sofort dauerhaft gespeichert
      expect(await mitglieder(w, s.id)).toEqual(ids(alt, mittel, neu, frisch));
      const l = await lageIm(w, s.id);
      expect([l.pos.get(frisch.id)?.brett, l.pos.get(frisch.id)?.x, l.pos.get(frisch.id)?.lage]).toEqual([2, expect.closeTo(62.4, 1), 'ruecken']);
      expect(await mitglieder(w, zuhause.id)).toEqual([]);
      // Reiter „Bibliothek“: zuletzt gewählt ist „Zuhause“ → dort leuchtet nichts, „Frisch“ ist nicht da
      await zeigeRegal(w);
      expect(norm(q('[data-regal-name]')?.textContent)).toBe('Zuhause');
      expect(buchEl(frisch)).toBeNull();
      await waehleBibliothek(s.id);
      expect([brettVon(frisch), xVon(frisch)]).toEqual([2, expect.closeTo(62.4, 1)]);
      expect(buchEl(frisch)!.dataset.lage).toBe('ruecken');
      expect(buchEl(frisch)).toHaveAttribute('data-leuchtrahmen');
      expect(buchEl(alt)).not.toHaveAttribute('data-leuchtrahmen');
      expect(hinweisText()).toEqual([]);
      await warte(3600);
      expect(buchEl(frisch)).not.toHaveAttribute('data-leuchtrahmen');
      cleanup();
      await zeigeRegal(w, s.id);
      expect(buchEl(frisch)).not.toBeNull();
      expect(buchEl(frisch)).not.toHaveAttribute('data-leuchtrahmen');
    }, LANG);

    it('[REQ-162/AK-3] Leuchten endet auch durch Antippen; nach Neustart kein Leuchten mehr', async () => {
      const w = await welt();
      await speichern(w, ...Object.values(bestandAK1()));
      await appStart(w);
      const s = await sammel(w);
      cleanup();
      const frisch = await legeAn(w, 'Frisch');
      await zeigeRegal(w, s.id);
      expect(buchEl(frisch)).toHaveAttribute('data-leuchtrahmen');
      await tippe(buchEl(frisch));
      expect(buchEl(frisch)).not.toHaveAttribute('data-leuchtrahmen');
      const w2 = await neustartApp();
      await zeigeRegal(w2, s.id);
      expect(buchEl(frisch)).not.toHaveAttribute('data-leuchtrahmen');
    }, LANG);

    it('[REQ-162/AK-3] zwei neue Bücher seit dem letzten Anzeigen: beide leuchten, das zweite steht links vom ersten', async () => {
      const w = await welt();
      await speichern(w, ...Object.values(bestandAK1()));
      await appStart(w);
      const s = await sammel(w);
      cleanup();
      const eins = await legeAn(w, 'Eins', [15, 22, 2]);
      const zwei = await legeAn(w, 'Zwei', [15, 22, 3]);
      const l = await lageIm(w, s.id);
      expect([l.pos.get(eins.id)?.brett, l.pos.get(eins.id)?.x]).toEqual([2, expect.closeTo(62.4, 1)]);
      expect([l.pos.get(zwei.id)?.brett, l.pos.get(zwei.id)?.x]).toEqual([2, expect.closeTo(59.4, 1)]);
      await zeigeRegal(w, s.id);
      expect(buchEl(eins)).toHaveAttribute('data-leuchtrahmen');
      expect(buchEl(zwei)).toHaveAttribute('data-leuchtrahmen');
    }, LANG);
  });

  describe('AK-4 Neues Buch nach Umbenennen und bei vollem Brett', () => {
    it('[REQ-162/AK-4] umbenannt in „Mein Bestand“, unterstes Brett nur 1,0 cm frei: „Frisch“ (2,0) ganz rechts auf einem neuen untersten Brett', async () => {
      const w = await welt();
      await appStart(w);
      const s = await sammel(w);
      cleanup();
      // Brett 2 bis 63,4 cm belegen: vier Bücher Cover vorn (je 15) und eins Rücken vorn (3,4)
      const f = [1, 2, 3, 4].map((i) => buch(`Füll ${i}`, [15, 22, 3]));
      const f5 = buch('Füll 5', [15, 22, 3.4]);
      await speichern(w, ...f, f5);
      const r = (await w.regale.regal(s.id))!;
      const unten = r.bretter[r.bretter.length - 1].id;
      const objekte: RegalObjekt[] = [
        ...f.map((b, i) => ({ id: crypto.randomUUID(), art: 'buch' as const, buchId: b.id, brettId: unten, xCm: i * 15, lage: 'cover' as Lage, liegtAuf: null, fixiert: false })),
        { id: crypto.randomUUID(), art: 'buch', buchId: f5.id, brettId: unten, xCm: 60, lage: 'ruecken', liegtAuf: null, fixiert: false },
      ];
      for (const b of [...f, f5]) await w.listen.zuordnen({ listeId: s.id, buchId: b.id });
      await w.regale.regalSpeichern({ ...r, objekte });
      // Umbenennen über das Bibliotheksmenü (REQ-133)
      await zeigeRegal(w, s.id);
      await tippe(q('[data-regal-titel]'));
      await tippe(q('[data-bibliothek-umbenennen]'));
      const feld = await vi.waitFor(() => q('[data-regal-titel-eingabe]') as HTMLInputElement, W);
      await act(async () => {
        fireEvent.change(feld, { target: { value: 'Mein Bestand' } });
        fireEvent.keyDown(feld, { key: 'Enter', code: 'Enter' });
        await schlaf(100);
      });
      await vi.waitFor(async () => expect((await w.listen.listen()).find((l) => l.id === s.id)?.name).toBe('Mein Bestand'), W);
      cleanup();
      const frisch = await legeAn(w, 'Frisch', [15, 22, 2]);
      const l = await lageIm(w, s.id);
      expect(l.bretter).toBe(r.bretter.length + 1);
      expect([l.pos.get(frisch.id)?.brett, l.pos.get(frisch.id)?.x, l.pos.get(frisch.id)?.lage]).toEqual([l.bretter, expect.closeTo(62.4, 1), 'ruecken']);
      // Bestehende Bücher bleiben stehen
      expect(l.pos.get(f5.id)?.x).toBe(60);
      expect((await mitNamen(w, 'Alle Bücher')).length).toBe(0);
    }, LANG);

    it('[REQ-162/AK-4] Grenzfall: zu hohes neues Buch steht in der Liste, ist nicht ausgestellt; kein neues Brett', async () => {
      const w = await welt();
      await appStart(w);
      const s = await sammel(w);
      cleanup();
      const vorher = (await lageIm(w, s.id)).bretter;
      const riese = await legeAn(w, 'Riese', [20, 28, 3]);
      expect(await mitglieder(w, s.id)).toContain(riese.id);
      const l = await lageIm(w, s.id);
      expect(l.pos.has(riese.id)).toBe(false);
      expect(l.bretter).toBe(vorher);
    }, LANG);
  });

  describe('AK-5 Herausgenommene Bücher bleiben draußen', () => {
    it('[REQ-162/AK-5] „Alt“ über „Aus der Bibliothek entfernen“ + „Fertig“; Titel geändert, Neustart, „Frisch“ angelegt: „Alt“ fehlt, „Frisch“ ist drin; über die Bücherauswahl wieder hinzufügbar', async () => {
      const w = await welt();
      const { alt, mittel, neu } = bestandAK1();
      await speichern(w, alt, mittel, neu);
      await appStart(w);
      const s = await sammel(w);
      cleanup();
      await zeigeRegal(w, s.id);
      await tippe(q('[data-kopf-zauberstab]'));
      await tippe(buchEl(alt));
      await tippe(q('[data-bearbeitungsleiste] [data-leiste-reiter="mehr"]'));
      await tippe(q('[data-auswahl-entfernen]'));
      await tippe(q('[data-editor-fertig]'));
      await warte(100);
      expect(await mitglieder(w, s.id)).toEqual(ids(mittel, neu));
      // Änderung am Buch
      await w.repo.save({ ...(await w.repo.get(alt.id))!, titel: 'Alt (geändert)' });
      const w2 = await neustartApp();
      expect(await mitglieder(w2, s.id)).toEqual(ids(mittel, neu));
      const frisch = await legeAn(w2, 'Frisch');
      expect(await mitglieder(w2, s.id)).toEqual(ids(mittel, neu, frisch));
      const w3 = await neustartApp();
      expect(await mitglieder(w3, s.id)).not.toContain(alt.id);
      // selbst wieder hinzufügen
      await zeigeRegal(w3, s.id);
      await tippe(q('[data-kopf-plus]'));
      await vi.waitFor(() => expect(q('[data-buecherauswahl]')).not.toBeNull(), W);
      await tippe(q(`[data-buecherauswahl-buch="${alt.id}"]`));
      await tippe(q('[data-buecherauswahl-hinzufuegen]'));
      if (q('[data-editor-fertig]')) await tippe(q('[data-editor-fertig]'));
      await warte(100);
      expect(await mitglieder(w3, s.id)).toContain(alt.id);
    }, LANG);
  });

  describe('AK-6 Alle Bücher herausnehmen, Bibliothek bleibt', () => {
    it('[REQ-162/AK-6] „Alle raus“, „Hinzufügen“, „Fertig“: „0 Bücher“, weiter im Bibliotheksmenü und in der Listenübersicht; neues Buch steht wieder darin', async () => {
      const w = await welt();
      await speichern(w, ...Object.values(bestandAK1()));
      await bibliothek(w, 'Zuhause');
      await appStart(w);
      const s = await sammel(w);
      cleanup();
      await zeigeRegal(w, s.id);
      await tippe(q('[data-kopf-plus]'));
      await vi.waitFor(() => expect(q('[data-buecherauswahl]')).not.toBeNull(), W);
      expect(norm(q('[data-buecherauswahl-alle-drin]')?.textContent)).toBe('Alle raus');
      await tippe(q('[data-buecherauswahl-alle-drin]'));
      await tippe(q('[data-buecherauswahl-hinzufuegen]'));
      if (q('[data-editor-fertig]')) await tippe(q('[data-editor-fertig]'));
      await warte(100);
      expect(anzahl()).toBe('0 Bücher');
      expect(await mitglieder(w, s.id)).toEqual([]);
      await tippe(q('[data-regal-titel]'));
      expect(q(`[data-bibliothek-eintrag="${s.id}"]`)).not.toBeNull();
      const w2 = await neustartApp();
      expect((await w2.listen.listen()).some((l) => l.id === s.id)).toBe(true);
      expect(await mitglieder(w2, s.id)).toEqual([]);
      await oeffneListe(w2, 'Alle Bücher');
      cleanup();
      const frisch = await legeAn(w2, 'Frisch');
      expect(await mitglieder(w2, s.id)).toEqual([frisch.id]);
      expect((await lageIm(w2, s.id)).pos.has(frisch.id)).toBe(true);
    }, LANG);
  });

  describe('AK-7 Nicht löschbar', () => {
    it('[REQ-162/AK-7] Sammelbibliothek als Liste, Stift: Namensfeld und „Sichern“, kein „Liste löschen“; bei „Zuhause“ vorhanden', async () => {
      const w = await welt();
      await speichern(w, buch('Eins'));
      await bibliothek(w, 'Zuhause');
      await appStart(w);
      cleanup();
      await oeffneListe(w, 'Alle Bücher');
      expect(await bearbeitenBlatt('Alle Bücher')).toEqual([true, true, false]);
      cleanup();
      await oeffneListe(w, 'Zuhause');
      expect(await bearbeitenBlatt('Zuhause')).toEqual([true, true, true]);
    }, LANG);

    it('[REQ-162/AK-7] auch nach Umbenennen kein „Liste löschen“; die Bibliothek bleibt bestehen', async () => {
      const w = await welt();
      await appStart(w);
      const s = await sammel(w);
      await w.listen.listeSpeichern({ ...s, name: 'Mein Bestand' });
      cleanup();
      await oeffneListe(w, 'Mein Bestand');
      expect((await bearbeitenBlatt('Mein Bestand'))[2]).toBe(false);
      const w2 = await neustartApp('Mein Bestand');
      expect((await bibliotheken(w2)).map((l) => [l.id, l.name])).toEqual([[s.id, 'Mein Bestand']]);
    }, LANG);
  });

  describe('AK-8 Bearbeitbar wie jede Bibliothek', () => {
    it('[REQ-162/AK-8] „Neu“ Cover vorn, eigene Wand, „Fertig“, umbenannt in „Mein Bestand“: gilt auch nach Neustart', async () => {
      const w = await welt();
      const { alt, mittel, neu } = bestandAK1();
      await speichern(w, alt, mittel, neu);
      await appStart(w);
      const s = await sammel(w);
      cleanup();
      const galerie = { galerie: async () => 'data:image/png;base64,QUFB', kamera: async () => null, scannen: async () => null };
      await zeigeRegal(w, s.id, { bildquelle: galerie });
      await tippe(q('[data-kopf-zauberstab]'));
      await tippe(buchEl(neu));
      await tippe(q('[data-bearbeitungsleiste] [data-lage="cover"]'));
      await tippe(q('[data-auswahl-sichern]'));
      await tippe(q('[data-werkzeug="palette"]'));
      await tippe(q('[data-wand-option="eigenes-bild"]'));
      await vi.waitFor(() => expect(q('[data-hintergrund-zuschnitt]')).not.toBeNull(), W);
      await tippe(q('[data-zuschnitt-uebernehmen]'));
      await warte(40);
      await tippe(q('[data-aussehen-sichern]'));
      await tippe(q('[data-editor-fertig]'));
      await warte(100);
      await tippe(q('[data-regal-titel]'));
      await tippe(q('[data-bibliothek-umbenennen]'));
      const feld = await vi.waitFor(() => q('[data-regal-titel-eingabe]') as HTMLInputElement, W);
      await act(async () => {
        fireEvent.change(feld, { target: { value: 'Mein Bestand' } });
        fireEvent.keyDown(feld, { key: 'Enter', code: 'Enter' });
        await schlaf(100);
      });
      const w2 = await neustartApp('Mein Bestand');
      await zeigeRegal(w2, s.id);
      expect(norm(q('[data-regal-name]')?.textContent)).toBe('Mein Bestand');
      expect(buchEl(neu)!.dataset.lage).toBe('cover');
      const r = (await w2.regale.regal(s.id))!;
      expect(r.einstellungen.wand).toBe('eigenes-bild');
      // keine neue „Alle Bücher“ nach dem Umbenennen
      expect(await mitNamen(w2, 'Alle Bücher')).toHaveLength(0);
      expect((await bibliotheken(w2)).map((b) => b.name)).toEqual(['Mein Bestand']);
    }, LANG);
  });

  describe('AK-9 Vorhandene Bibliothek „Alle Bücher“ wird übernommen', () => {
    it('[REQ-162/AK-9] eigene Wand, drei Bretter, „Alt“ Cover vorn 10–25 auf Brett 1: bleibt; „Mittel“ 62,4–64,4 und „Neu“ 58,4–62,4 auf Brett 3; einzige „Alle Bücher“, ohne „Liste löschen“; neues Buch kommt hinein', async () => {
      const w = await welt();
      const { alt, mittel, neu } = bestandAK1();
      await speichern(w, alt, mittel, neu);
      const { liste, regal } = await bibliothek(w, 'Alle Bücher', {
        bretter: [{ name: 'Oben' }, { name: 'Mitte', gesperrt: true }, { name: '' }],
        abstand: 32,
        wand: 'eigenes-bild',
        wandBild: 'wand-1',
        kopfschrift: 'hell',
        plaetze: [[alt, 1, 10, 'cover']],
      });
      await appStart(w);
      const s = await sammel(w);
      expect(s.id).toBe(liste.id);
      const l = await lageIm(w, liste.id);
      expect(l.regal.einstellungen).toEqual(regal.einstellungen);
      expect(l.regal.bretter).toEqual(regal.bretter);
      expect(l.pos.get(alt.id)?.objekt).toEqual(regal.objekte[0]);
      expect([l.pos.get(mittel.id)?.brett, l.pos.get(mittel.id)?.x, l.pos.get(mittel.id)?.lage]).toEqual([3, expect.closeTo(62.4, 1), 'ruecken']);
      expect([l.pos.get(neu.id)?.brett, l.pos.get(neu.id)?.x, l.pos.get(neu.id)?.lage]).toEqual([3, expect.closeTo(58.4, 1), 'ruecken']);
      expect(l.regal.objekte).toHaveLength(3);
      expect(await mitglieder(w, liste.id)).toEqual(ids(alt, mittel, neu));
      cleanup();
      await oeffneListe(w, 'Alle Bücher');
      expect((await bearbeitenBlatt('Alle Bücher'))[2]).toBe(false);
      cleanup();
      const frisch = await legeAn(w, 'Frisch');
      expect(await mitglieder(w, liste.id)).toContain(frisch.id);
      expect((await bibliotheken(w)).map((b) => b.id)).toEqual([liste.id]);
    }, LANG);

    it('[REQ-162/AK-9] voll eingeräumte Bibliothek „Alle Bücher“ (alle Bücher drin, Stapel, fixiert, nicht ausgestellt): nichts wird umgeräumt', async () => {
      const w = await welt();
      const a = buch('A', [15, 22, 3], { eingetragenAm: tag(1) });
      const b = buch('B', [15, 22, 3], { eingetragenAm: tag(2) });
      const c = buch('C', [15, 22, 3], { eingetragenAm: tag(3) });
      const d = buch('D', [15, 22, 3], { eingetragenAm: tag(4) });
      const e = buch('E', [15, 22, 3], { eingetragenAm: tag(5) });
      await speichern(w, a, b, c, d, e);
      const { liste, regal } = await bibliothek(w, 'Alle Bücher', {
        bretter: 2,
        plaetze: [
          [a, 2, 20, 'liegend'],
          [b, 2, 20, 'liegend'],
          [c, 1, 40, 'schnitt'],
        ],
        nurListe: [d, e],
      });
      // B liegt auf A (Stapel), C ist fixiert
      regal.objekte[1].liegtAuf = regal.objekte[0].id;
      regal.objekte[2].fixiert = true;
      await w.regale.regalSpeichern(regal);
      await appStart(w);
      await sammel(w);
      expect(await w.regale.regal(liste.id)).toEqual(regal);
      expect(await mitglieder(w, liste.id)).toEqual(ids(a, b, c, d, e));
    }, LANG);

    it('[REQ-162/AK-9] Namensvergleich exakt: „alle Bücher“ bleibt normal und unverändert, die Sammelbibliothek wird neu angelegt', async () => {
      const w = await welt();
      const eins = buch('Eins');
      await speichern(w, eins);
      const { liste: fremd, regal: fremdRegal } = await bibliothek(w, 'alle Bücher');
      await appStart(w);
      const s = await sammel(w);
      expect(s.id).not.toBe(fremd.id);
      expect(await w.regale.regal(fremd.id)).toEqual(fremdRegal);
      expect(await mitglieder(w, fremd.id)).toEqual([]);
      expect(await mitglieder(w, s.id)).toEqual([eins.id]);
    }, LANG);
  });

  describe('AK-12 Mehrere Bibliotheken „Alle Bücher“', () => {
    it('[REQ-162/AK-12] A (zuerst) und B: A wird Sammelbibliothek (alle Bücher, nicht löschbar), B bleibt normal und löschbar; keine weitere Bibliothek', async () => {
      const w = await welt();
      const { alt, mittel, neu } = bestandAK1();
      await speichern(w, alt, mittel, neu);
      const { liste: a } = await bibliothek(w, 'Alle Bücher', { id: '00000000-0000-4000-8000-00000000000a' });
      const { liste: b, regal: bRegal } = await bibliothek(w, 'Alle Bücher', { id: 'ffffffff-0000-4000-8000-00000000000b', plaetze: [[alt, 1, 0]] });
      await appStart(w);
      await warte(200);
      expect((await bibliotheken(w)).map((l) => l.id).sort()).toEqual([a.id, b.id].sort());
      expect(await mitglieder(w, a.id)).toEqual(ids(alt, mittel, neu));
      expect(await mitglieder(w, b.id)).toEqual([alt.id]);
      expect(await w.regale.regal(b.id)).toEqual(bRegal);
      // Oberfläche: die Bibliothek mit 3 Büchern ist nicht löschbar, die mit 1 Buch schon
      cleanup();
      const befund: [string[], boolean][] = [];
      for (const i of [0, 1]) {
        await oeffneListe(w, 'Alle Bücher', i);
        const n = anzahlTexte();
        befund.push([n, (await bearbeitenBlatt('Alle Bücher'))[2]]);
        cleanup();
      }
      expect(befund.find(([n]) => n.includes('3 Bücher'))?.[1]).toBe(false);
      expect(befund.find(([n]) => n.includes('1 Buch'))?.[1]).toBe(true);
      // neues Buch nur in A
      const frisch = await legeAn(w, 'Frisch');
      expect(await mitglieder(w, a.id)).toContain(frisch.id);
      expect(await mitglieder(w, b.id)).toEqual([alt.id]);
    }, LANG);
  });

  describe('AK-10 Gelöschtes Buch verschwindet', () => {
    it('[REQ-162/AK-10] „Mittel“ löschen (Buchdetails): nicht mehr in der Sammelbibliothek, „Alt“ und „Neu“ bleiben an ihrem Platz', async () => {
      const w = await welt();
      const { alt, mittel, neu } = bestandAK1();
      await speichern(w, alt, mittel, neu);
      await appStart(w);
      const s = await sammel(w);
      cleanup();
      const BD = w.BD;
      render(<BD buchId={mittel.id} repository={w.repo} bildspeicher={bilder} onZurueck={() => {}} />);
      const det = await screen.findByRole('region', { name: 'Buchdetails' }, W);
      const r = await vi.waitFor(() => {
        const k = within(det).queryByRole('tab', { name: 'Details' }) ?? within(det).queryAllByRole('button', { name: 'Details' })[0];
        expect(k, 'Reiter „Details“').toBeTruthy();
        return k!;
      }, W);
      await tippe(r);
      await vi.waitFor(() => expect(q('[data-buch-loeschen]')).not.toBeNull(), W);
      await tippe(q('[data-buch-loeschen]'));
      await vi.waitFor(() => expect(q('[data-buch-loeschen-bestaetigen]')).not.toBeNull(), W);
      await tippe(q('[data-buch-loeschen-bestaetigen]'));
      await warte(150);
      cleanup();
      const w2 = await neustartApp();
      expect(await mitglieder(w2, s.id)).toEqual(ids(alt, neu));
      const l = await lageIm(w2, s.id);
      expect(l.pos.has(mittel.id)).toBe(false);
      expect([l.pos.get(alt.id)?.x, l.pos.get(neu.id)?.x]).toEqual([0, 5]);
      // gelöscht ≠ herausgenommen: es wird nichts nachgetragen
      expect((await w2.repo.list()).map((b) => b.id).sort()).toEqual(ids(alt, neu));
    }, LANG);
  });

  describe('AK-11 Neuinstallation', () => {
    it('[REQ-162/AK-11] ohne Bücher: Reiter „Bibliothek“ zeigt die leere „Alle Bücher“ mit zwei Brettern, kein „Meine Bibliothek“', async () => {
      const w = await welt();
      await appStart(w);
      const nav = screen.getByRole('navigation', { name: 'Hauptnavigation' });
      await tippe(within(nav).getByRole('button', { name: 'Bibliothek' }));
      await bereit();
      expect(norm(q('[data-regal-name]')?.textContent)).toBe('Alle Bücher');
      expect(alle('[data-brett]')).toHaveLength(2);
      expect(alle('[data-regal-buch]')).toHaveLength(0);
      expect(anzahl()).toBe('0 Bücher');
      expect((await bibliotheken(w)).map((l) => l.name)).toEqual(['Alle Bücher']);
      const r = (await w.regale.regal((await sammel(w)).id))!;
      expect(r.einstellungen.brettabstandCm).toBe(30);
      expect(r.bretter).toHaveLength(2);
    }, LANG);

    it('[REQ-162/AK-11] Anlegen auch ohne Öffnen des Reiters „Bibliothek“; danach angelegtes Buch kommt sofort hinein', async () => {
      const w = await welt();
      await appStart(w);
      const s = await sammel(w);
      cleanup();
      const eins = await legeAn(w, 'Eins', [15, 22, 3]);
      const l = await lageIm(w, s.id);
      expect([l.pos.get(eins.id)?.brett, l.pos.get(eins.id)?.x]).toEqual([2, expect.closeTo(61.4, 1)]);
    }, LANG);
  });
});
