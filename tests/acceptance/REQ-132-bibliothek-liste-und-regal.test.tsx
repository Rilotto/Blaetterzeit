/**
 * Akzeptanztests REQ-132 – Bibliothek: Liste und Regal sind eine Einheit, „nicht ausgestellt“, höchstens einmal, Speicherung.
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

// ----------------------------------------------------------------------------- Buchdetails / Listen (REQ-095–098)
const HEUTE = () => new Date(2026, 11, 1, 12, 0, 0);
const quelle = { scannen: async () => null, galerie: async () => null };
/** Buchdetails mit den Repositories der App, Reiter „Details“ aktiv. */
async function details(id: string) {
  const BD = (await import('@/views/BuchDetails')).default as unknown as Komp;
  render(<BD buchId={id} jetzt={HEUTE} bildspeicher={bilder} bildquelle={quelle} onZurueck={() => {}} />);
  const d = await screen.findByRole('region', { name: 'Buchdetails' }, W);
  await warte(60);
  const r = within(d).queryByRole('tab', { name: 'Details' }) ?? within(d).getAllByRole('button', { name: 'Details' })[0];
  await tippe(r);
  await vi.waitFor(() => expect(within(d).getByRole('heading', { name: 'Sagas, Sammlungen und Bibliotheken' })).toBeInTheDocument(), W);
  return d;
}
/** Kleinstes Element, das mit `text` beginnt und `enthaelt` enthält. */
function kleinstes(root: HTMLElement, pruef: (t: string) => boolean) {
  const k = alle('*', root).filter((e) => pruef(norm(e.textContent)));
  return k.find((c) => !k.some((o) => o !== c && c.contains(o)));
}
const zeileInBibliotheken = (d: HTMLElement) => kleinstes(d, (t) => t.startsWith('In Bibliotheken') && t.includes('›'));
const hakenVon = (name: string) => screen.getByRole('checkbox', { name: new RegExp(name) });
const angehakt = (cb: HTMLElement) => (cb as HTMLInputElement).checked === true || cb.getAttribute('aria-checked') === 'true';
const zugVon = async (w: Welt, listeId: string) => (await w.listen.zugehoerigkeiten()).filter((z) => z.listeId === listeId).map((z) => z.buchId).sort();
const objekteVon = async (w: Welt, listeId: string) => (await w.regale.regal(listeId))?.objekte ?? [];

describe('REQ-132 Bibliothek – Liste und Regal', () => {
  describe('AK-1 Über die Buchdetails aufgenommen: nicht ausgestellt', () => {
    it('[REQ-132/AK-1] „Alpha“ in keiner Bibliothek, Pille „+ Zu einer Bibliothek hinzufügen“, im Blatt „Zuhause“ übernommen: in der Liste („1 Buch“), nicht im Regal, Kennzeichnung „Nicht ausgestellt“', async () => {
      const w = await welt();
      const alpha = buch('Alpha');
      await speichern(w, alpha);
      const { liste: zuhause } = await bibliothek(w, 'Zuhause', { zuletzt: true });
      const d = await details(alpha.id);
      // Buch in keiner Bibliothek: nur die Pille, keine Zeile „In Bibliotheken“ (REQ-095)
      expect(zeileInBibliotheken(d)).toBeFalsy();
      await tippe(kleinstes(d, (t) => t === '+ Zu einer Bibliothek hinzufügen')!);
      await vi.waitFor(() => expect(screen.queryAllByRole('dialog').length).toBeGreaterThan(0), W);
      const bl = screen.getAllByRole('dialog').at(-1)!;
      await tippe(within(bl).getByRole('checkbox', { name: /Zuhause/ }));
      await tippe(within(bl).getByRole('button', { name: 'Sichern' }));
      await warte(80);
      expect(await zugVon(w, zuhause.id)).toEqual([alpha.id]);
      expect(await objekteVon(w, zuhause.id)).toEqual([]);
      cleanup();
      await zeige(w);
      expect(norm(q('[data-regal-name]')?.textContent)).toBe('Zuhause');
      expect(norm(q('[data-regal-anzahl]')?.textContent)).toBe('1 Buch');
      expect(buchEl(alpha)).toBeNull();
      await tippe(q('[data-kopf-plus]'));
      const zeileA = await vi.waitFor(() => {
        const z = q(`[data-buecherauswahl-buch="${alpha.id}"]`);
        expect(z).not.toBeNull();
        return z!;
      }, W);
      expect(norm(q('[data-buecherauswahl-kennzeichnung]', zeileA)?.textContent)).toBe('Nicht ausgestellt');
    });

    it('[REQ-132/AK-1] Negativfall: Blatt ohne „Sichern“ geschlossen bzw. „Zuhause“ nicht gewählt: „Alpha“ nicht in der Liste', async () => {
      const w = await welt();
      const alpha = buch('Alpha');
      await speichern(w, alpha);
      const { liste: zuhause } = await bibliothek(w, 'Zuhause', { zuletzt: true });
      await bibliothek(w, 'Büro');
      const d = await details(alpha.id);
      await tippe(kleinstes(d, (t) => t === '+ Zu einer Bibliothek hinzufügen')!);
      await vi.waitFor(() => expect(screen.queryAllByRole('dialog').length).toBeGreaterThan(0), W);
      const bl = screen.getAllByRole('dialog').at(-1)!;
      await tippe(within(bl).getByRole('checkbox', { name: /Büro/ }));
      await tippe(within(bl).getByRole('button', { name: 'Sichern' }));
      await warte(80);
      expect(await zugVon(w, zuhause.id)).toEqual([]);
      expect(await objekteVon(w, zuhause.id)).toEqual([]);
    });

    it('[REQ-132/AK-1] Variante: Häkchen bei „Zuhause“ in der Listenübersicht der Buchdetails (Buch schon in „Büro“): ebenfalls nicht ausgestellt', async () => {
      const w = await welt();
      const alpha = buch('Alpha');
      await speichern(w, alpha);
      const { liste: zuhause } = await bibliothek(w, 'Zuhause', { zuletzt: true });
      await bibliothek(w, 'Büro', { nurListe: [alpha] });
      const d = await details(alpha.id);
      await tippe(zeileInBibliotheken(d)!);
      await vi.waitFor(() => expect(hakenVon('Zuhause')).toBeInTheDocument(), W);
      expect(angehakt(hakenVon('Zuhause'))).toBe(false);
      await tippe(hakenVon('Zuhause'));
      await warte(80);
      expect(await zugVon(w, zuhause.id)).toEqual([alpha.id]);
      expect(await objekteVon(w, zuhause.id)).toEqual([]);
    });
  });

  describe('AK-2 Aus der Liste genommen: auch aus dem Regal', () => {
    it('[REQ-132/AK-2] Häkchen bei „Zuhause“ entfernt: „Alpha“ weder in Liste noch Regal, „Beta“ unverändert am Platz', async () => {
      const w = await welt();
      const alpha = buch('Alpha');
      const beta = buch('Beta');
      const { liste: zuhause } = await bibliothek(w, 'Zuhause', { plaetze: [[alpha, 1, 10], [beta, 1, 13]], zuletzt: true });
      const d = await details(alpha.id);
      await tippe(zeileInBibliotheken(d)!);
      await vi.waitFor(() => expect(angehakt(hakenVon('Zuhause'))).toBe(true), W);
      await tippe(hakenVon('Zuhause'));
      await warte(80);
      expect(await zugVon(w, zuhause.id)).toEqual([beta.id]);
      const obj = await objekteVon(w, zuhause.id);
      expect(obj.map((o) => o.buchId)).toEqual([beta.id]);
      expect(obj[0].xCm).toBeCloseTo(13, 5);
      cleanup();
      await zeige(w);
      expect(buchEl(alpha)).toBeNull();
      expect(xVon(beta)).toBeCloseTo(13, 2);
      expect(brettVon(beta)).toBe(1);
    });
  });

  describe('AK-3 Buch löschen', () => {
    it('[REQ-132/AK-3] „Alpha“ in „Zuhause“ und „Büro“ ausgestellt, gelöscht: in keiner Liste und keinem Regal, auch nach Neustart', async () => {
      const w = await welt();
      const alpha = buch('Alpha');
      const beta = buch('Beta');
      const { liste: zuhause } = await bibliothek(w, 'Zuhause', { plaetze: [[alpha, 1, 0], [beta, 1, 20]], zuletzt: true });
      const { liste: buero } = await bibliothek(w, 'Büro', { plaetze: [[alpha, 2, 5]] });
      await details(alpha.id);
      await tippe(q('[data-buch-loeschen]'));
      await vi.waitFor(() => expect(q('[data-rueckfrage-fenster="buch-loeschen"]')).not.toBeNull(), W);
      await tippe(q('[data-buch-loeschen-bestaetigen]'));
      await warte(120);
      cleanup();
      const w2 = await welt();
      expect(await w2.repo.get(alpha.id)).toBeUndefined();
      expect((await w2.listen.zugehoerigkeiten()).filter((z) => z.buchId === alpha.id)).toEqual([]);
      for (const r of await w2.regale.regale()) expect(r.objekte.some((o) => o.buchId === alpha.id)).toBe(false);
      expect((await objekteVon(w2, zuhause.id)).map((o) => o.buchId)).toEqual([beta.id]);
      expect(await objekteVon(w2, buero.id)).toEqual([]);
      await zeige(w2);
      expect(buchEl(alpha)).toBeNull();
      expect(norm(q('[data-regal-anzahl]')?.textContent)).toBe('1 Buch');
    });
  });

  describe('AK-4 Höchstens einmal pro Bibliothek, mehrere Bibliotheken erlaubt', () => {
    it('[REQ-132/AK-4] „Alpha“ ein zweites Mal ausstellen (Bücherauswahl): weiterhin genau einmal; in „Büro“ zusätzlich mit eigenem Platz und eigener Lage', async () => {
      const w = await welt();
      const alpha = buch('Alpha');
      const { liste: zuhause } = await bibliothek(w, 'Zuhause', { plaetze: [[alpha, 1, 10, 'cover']], zuletzt: true });
      const { liste: buero } = await bibliothek(w, 'Büro');
      await zeige(w);
      await tippe(q('[data-kopf-plus]'));
      const zeileA = await vi.waitFor(() => q(`[data-buecherauswahl-buch="${alpha.id}"]`)!, W);
      // Gedrückt halten → „steht schon“, kein Greifen
      await act(async () => {
        fireEvent.pointerDown(zeileA, { clientX: 100, clientY: 500 });
        await schlaf(480);
      });
      expect(q('[data-gegriffen]')).toBeNull();
      expect(hinweis()).toBe('Dieses Buch steht schon in dieser Bibliothek');
      await act(async () => {
        fireEvent.pointerUp(zeileA, { clientX: 100, clientY: 500 });
        fireEvent.click(zeileA);
        await schlaf(20);
      });
      // Seit REQ-152: Alpha ist schon angehakt, also heißt der Umschalter „Alle raus“; es gibt nichts hinzuzufügen.
      expect(norm(q('[data-buecherauswahl-alle-drin]')?.textContent)).toBe('Alle raus');
      expect(q('[data-buecherauswahl-hinzufuegen]')).toBeDisabled();
      await tippe(q('[data-buecherauswahl-schliessen]'));
      await tippe(q('[data-editor-fertig]'));
      await warte(80);
      expect(alle(`[data-regal-buch="${alpha.id}"]`)).toHaveLength(1);
      expect(await zugVon(w, zuhause.id)).toEqual([alpha.id]);
      expect((await objekteVon(w, zuhause.id)).filter((o) => o.buchId === alpha.id)).toHaveLength(1);
      // in „Büro“ ausstellen
      await tippe(q('[data-regal-titel]'));
      await tippe(q(`[data-bibliothek-eintrag="${buero.id}"]`));
      await vi.waitFor(() => expect(norm(q('[data-regal-name]')?.textContent)).toBe('Büro'), W);
      await tippe(q('[data-kopf-plus]'));
      await tippe(await vi.waitFor(() => q(`[data-buecherauswahl-buch="${alpha.id}"]`)!, W));
      await tippe(q('[data-buecherauswahl-hinzufuegen]'));
      await tippe(q('[data-editor-fertig]'));
      await warte(80);
      const imBuero = await objekteVon(w, buero.id);
      const zuhauseObj = await objekteVon(w, zuhause.id);
      expect(imBuero.map((o) => o.buchId)).toEqual([alpha.id]);
      expect(imBuero[0].lage).toBe('ruecken');
      expect(zuhauseObj[0].lage).toBe('cover');
      expect(zuhauseObj[0].xCm).toBeCloseTo(10, 5);
      expect(await zugVon(w, buero.id)).toEqual([alpha.id]);
    });

    it('[REQ-132/AK-4] Logik: automatisches Platzieren stellt ein bereits ausgestelltes Buch nicht ein zweites Mal aus', async () => {
      const { automatischPlatzieren } = await import('@/bibliothek/logik');
      const regal: Regal = {
        listeId: 'l',
        einstellungen: { brettabstandCm: 30, wand: 'helles-holz', brett: 'walnuss' },
        bretter: [{ id: 'b1', name: '', gesperrt: false }],
        objekte: [{ id: 'o1', art: 'buch', buchId: 'alpha', brettId: 'b1', xCm: 0, lage: 'ruecken', liegtAuf: null, fixiert: false }],
      };
      const ctx = { brettbreiteCm: 64.4, masse: () => ({ breite: 15, hoehe: 22, dicke: 3 }) };
      const r = automatischPlatzieren(regal, ['alpha', 'alpha'], ctx);
      expect(r.regal.objekte.filter((o) => o.buchId === 'alpha')).toHaveLength(1);
    });
  });

  describe('AK-5 Bibliothek löschen', () => {
    it('[REQ-132/AK-5] „Büro“ (zwei Bücher, drei Bretter) über „Liste löschen“ gelöscht: Liste und Regal weg, Bücher bleiben; neue Bibliothek hat zwei leere Bretter und 30 cm', async () => {
      const w = await welt();
      const a = buch('Alpha');
      const b = buch('Beta');
      await bibliothek(w, 'Zuhause', { zuletzt: true });
      const { liste: buero } = await bibliothek(w, 'Büro', { bretter: 3, abstand: 35, plaetze: [[a, 1, 0], [b, 3, 10]] });
      const BIB = (await import('@/views/BibliothekAnsicht')).default as unknown as Komp;
      render(<BIB bildspeicher={bilder} bildquelle={quelle} jetzt={HEUTE} />);
      const name = await vi.waitFor(() => {
        const e = kleinstes(document.body, (t) => t === 'Büro');
        expect(e).toBeDefined();
        return e!;
      }, W);
      await tippe(name);
      const h = await vi.waitFor(() => screen.getAllByRole('heading', { name: 'Büro' }).at(-1)!, W);
      await warte(40);
      let stift: HTMLElement | undefined;
      for (let n = h.parentElement; n && !stift; n = n.parentElement) {
        const k = within(n).queryAllByRole('button').filter((x) => !h.contains(x));
        stift = k.find((x) => /bearbeit|umbenenn|ändern|stift/i.test(x.getAttribute('aria-label') ?? norm(x.textContent))) ?? k[0];
      }
      await tippe(stift!);
      await tippe(within(screen.getAllByRole('dialog').at(-1)!).getByRole('button', { name: /Liste löschen/ }));
      const rf = [...screen.queryAllByRole('alertdialog'), ...screen.queryAllByRole('dialog')].at(-1)!;
      await tippe(within(rf).getAllByRole('button').find((x) => /^(Löschen|Ja|Bestätigen|Liste löschen|Ja, löschen)$/.test(norm(x.textContent)))!);
      await warte(120);
      cleanup();
      const w2 = await welt();
      expect((await w2.listen.listen()).some((l) => l.id === buero.id)).toBe(false);
      expect(await w2.regale.regal(buero.id)).toBeUndefined();
      expect((await w2.regale.regale()).some((r) => r.listeId === buero.id)).toBe(false);
      expect((await w2.repo.list()).map((x) => x.titel).sort()).toEqual(['Alpha', 'Beta']);
      // neue Bibliothek
      await zeige(w2);
      await tippe(q('[data-regal-titel]'));
      await tippe(q('[data-bibliothek-neu]'));
      await warte(80);
      expect(alle('[data-brett]')).toHaveLength(2);
      expect(alle('[data-regal-buch]')).toHaveLength(0);
      expect(abstandCm()).toBe(30);
    });

    it('[REQ-132/AK-5] gelöschte Bibliothek war die zuletzt gewählte: Reiter zeigt eine andere Bibliothek', async () => {
      const w = await welt();
      await bibliothek(w, 'Zuhause');
      const { liste: buero } = await bibliothek(w, 'Büro', { zuletzt: true });
      await w.listen.listeEntfernen(buero.id);
      await w.regale.regalEntfernen(buero.id);
      await zeige(w);
      expect(norm(q('[data-regal-name]')?.textContent)).toBe('Zuhause');
    });
  });

  describe('AK-6 Umbenennen gilt überall', () => {
    it('[REQ-132/AK-6] „Zuhause“ im Regal in „Wohnzimmer“ umbenannt: Kopf, Bibliotheksmenü, Listenübersicht und Buchdetails zeigen „Wohnzimmer“', async () => {
      const w = await welt();
      const alpha = buch('Alpha');
      const { liste } = await bibliothek(w, 'Zuhause', { nurListe: [alpha], zuletzt: true });
      await zeige(w);
      await tippe(q('[data-regal-titel]'));
      await tippe(q('[data-bibliothek-umbenennen]'));
      const feld = q('[data-regal-titel-eingabe]') as HTMLInputElement;
      await act(async () => {
        fireEvent.change(feld, { target: { value: 'Wohnzimmer' } });
        fireEvent.keyDown(feld, { key: 'Enter', code: 'Enter' });
        await schlaf(80);
      });
      await vi.waitFor(() => expect(norm(q('[data-regal-name]')?.textContent)).toBe('Wohnzimmer'), W);
      await tippe(q('[data-regal-titel]'));
      expect(norm(q(`[data-bibliothek-eintrag="${liste.id}"]`)?.textContent)).toMatch(/^Wohnzimmer/);
      expect((await w.listen.listen()).find((l) => l.id === liste.id)?.name).toBe('Wohnzimmer');
      cleanup();
      const BIB = (await import('@/views/BibliothekAnsicht')).default as unknown as Komp;
      render(<BIB bildspeicher={bilder} bildquelle={quelle} jetzt={HEUTE} />);
      await vi.waitFor(() => expect(kleinstes(document.body, (t) => t === 'Wohnzimmer')).toBeDefined(), W);
      expect(kleinstes(document.body, (t) => t === 'Zuhause')).toBeUndefined();
      cleanup();
      const d = await details(alpha.id);
      await vi.waitFor(() => expect(norm(zeileInBibliotheken(d)?.textContent)).toContain('Wohnzimmer'), W);
    });
  });

  describe('AK-7 Dauerhafte Speicherung', () => {
    it('[REQ-132/AK-7] drei Bretter, 35 cm, „Alpha“ auf Brett 2 bei 12,0 cm mit Cover vorn, „Fertig“: nach Neustart genau dieser Stand', async () => {
      const w = await welt();
      const alpha = buch('Alpha');
      await speichern(w, alpha);
      const { liste } = await bibliothek(w, 'Zuhause', { zuletzt: true });
      await zeige(w);
      // Editor: Brett hinzufügen, Abstand 35 cm, Alpha hinzufügen, auf Brett 2 bei 12,0 cm (Mitte 19,5) mit Cover vorn
      await tippe(q('[data-kopf-zauberstab]'));
      await tippe(q('[data-plus-brett]'));
      await tippe(q('[data-werkzeug="bretter"]'));
      await act(async () => {
        fireEvent.change(q('[data-brettabstand-regler]')!, { target: { value: '35' } });
      });
      await tippe(q('[data-werkzeug="hand"]'));
      await tippe(q('[data-buecher-hinzufuegen]'));
      await tippe(await vi.waitFor(() => q(`[data-buecherauswahl-buch="${alpha.id}"]`)!, W));
      await tippe(q('[data-buecherauswahl-hinzufuegen]'));
      await tippe(buchEl(alpha));
      await tippe(q('[data-lage="cover"]'));
      // Cover vorn ganz rechts passt nicht → bleibt Rücken; daher erst verschieben, dann Lage
      const el = buchEl(alpha)!;
      await act(async () => {
        fireEvent.pointerDown(el, { clientX: 300, clientY: 500 });
        await schlaf(480);
      });
      const h = fachHoehe();
      await act(async () => {
        fireEvent.pointerMove(window, { clientX: LINKS + 13.5 * S, clientY: OBEN + h + h / 2 });
      });
      await act(async () => {
        fireEvent.pointerUp(window, { clientX: LINKS + 13.5 * S, clientY: OBEN + h + h / 2 });
        await schlaf(20);
      });
      expect(brettVon(alpha)).toBe(2);
      expect(xVon(alpha)).toBeCloseTo(12, 2);
      await tippe(q('[data-lage="cover"]'));
      expect(buchEl(alpha)!.dataset.lage).toBe('cover');
      expect(xVon(alpha)).toBeCloseTo(12, 2);
      await tippe(q('[data-auswahl-sichern]'));
      await tippe(q('[data-editor-fertig]'));
      await warte(100);
      await neustart();
      expect(alle('[data-brett]')).toHaveLength(3);
      expect(abstandCm()).toBe(35);
      expect(brettVon(alpha)).toBe(2);
      expect(xVon(alpha)).toBeCloseTo(12, 2);
      expect(buchEl(alpha)!.dataset.lage).toBe('cover');
      const w2 = await welt();
      const r = (await w2.regale.regal(liste.id))!;
      expect(r.bretter).toHaveLength(3);
      expect(r.einstellungen.brettabstandCm).toBe(35);
      expect(r.objekte).toMatchObject([{ buchId: alpha.id, brettId: r.bretter[1].id, lage: 'cover' }]);
      expect(r.objekte[0].xCm).toBeCloseTo(12, 5);
    });
  });
});
