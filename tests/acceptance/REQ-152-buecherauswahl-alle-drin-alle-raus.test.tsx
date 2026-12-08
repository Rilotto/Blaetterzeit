/**
 * Akzeptanztests REQ-152 – Bücherauswahl: Umschalter „Alle drin“ / „Alle raus“ für die angezeigten Bücher.
 * Abgeleitet aus dem REQ-Text (Nacharbeit 0.16.1, Paket A). Oberfläche über BibliothekRegal mit den Repositories der
 * App (fake-indexeddb). data-Attribute: [data-buecherauswahl-alle-drin] mit [data-alle-umschalten="drin|raus"],
 * [data-buecherauswahl-fuss], [data-buecherauswahl-aenderungen], [data-buecherauswahl-haken], Pillen, Suche, Schalter.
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

const zeileB = (b: Buch) => q(`[data-buecherauswahl-buch="${b.id}"]`);
const haken = (b: Buch) => q(`[data-buecherauswahl-haken="${b.id}"]`)?.getAttribute('aria-checked') === 'true';
const knopf = () => q('[data-buecherauswahl-alle-drin]');
const beschriftung = () => norm(knopf()?.textContent);
const aenderungen = () => norm(q('[data-buecherauswahl-aenderungen]')?.textContent);
const ids = () => alle('[data-buecherauswahl-buch]').map((e) => e.dataset.buecherauswahlBuch);
async function suche(t: string) {
  await act(async () => {
    fireEvent.change(q('[data-buecherauswahl-suche]')!, { target: { value: t } });
    await schlaf(20);
  });
}
async function auswahlOffen() {
  await tippe(q('[data-kopf-plus]'));
  await vi.waitFor(() => expect(q('[data-buecherauswahl]')).not.toBeNull(), W);
  await warte(20);
}
/** „Alpha“ ausgestellt, „Beta“ nur in der Liste (beide angehakt), „Gamma“ von Rebecca Yarros nicht in der Liste. */
async function grund() {
  const w = await welt();
  const alpha = buch('Alpha', { vorname: 'Anna', nachname: 'Berg' });
  const beta = buch('Beta', { vorname: 'Carl', nachname: 'Zander' });
  const gamma = buch('Gamma', { vorname: 'Rebecca', nachname: 'Yarros' });
  await w.repo.save(gamma);
  const { liste } = await bibliothek(w, { plaetze: [[alpha, 2, 0]], nurListe: [beta] });
  return { w, alpha, beta, gamma, liste };
}

describe('REQ-152 „Alle drin“ / „Alle raus“', () => {
  describe('AK-1 „Alle drin“ wird zu „Alle raus“', () => {
    it('[REQ-152/AK-1] Alpha, Beta angehakt, Gamma nicht: „Alle drin“ hakt alle drei an, Umschalter heißt „Alle raus“', async () => {
      const { w, alpha, beta, gamma } = await grund();
      await zeige(w);
      await auswahlOffen();
      expect(q('[data-buecherauswahl-pille="buecher"]')).toHaveAttribute('aria-pressed', 'true');
      expect([haken(alpha), haken(beta), haken(gamma)]).toEqual([true, true, false]);
      expect(beschriftung()).toBe('Alle drin');
      expect(knopf()).toHaveAttribute('data-alle-umschalten', 'drin');
      await tippe(knopf());
      expect([haken(alpha), haken(beta), haken(gamma)]).toEqual([true, true, true]);
      expect(beschriftung()).toBe('Alle raus');
      expect(knopf()).toHaveAttribute('data-alle-umschalten', 'raus');
      expect(aenderungen()).toBe('1 Änderung');
      expect(q('[data-buecherauswahl-fuss]')).toContainElement(q('[data-buecherauswahl-aenderungen]'));
    });

    it('[REQ-152/AK-1] Beschriftung folgt einzelnen Haken sofort: letzten fehlenden Haken setzen → „Alle raus“, einen entfernen → „Alle drin“', async () => {
      const { w, alpha, gamma } = await grund();
      await zeige(w);
      await auswahlOffen();
      await tippe(zeileB(gamma));
      expect(beschriftung()).toBe('Alle raus');
      await tippe(q(`[data-buecherauswahl-haken="${alpha.id}"]`));
      expect(haken(alpha)).toBe(false);
      expect(beschriftung()).toBe('Alle drin');
    });
  });

  describe('AK-2 „Alle raus“ entfernt die Haken', () => {
    it('[REQ-152/AK-2] nach AK-1 „Alle raus“: kein Haken, Umschalter „Alle drin“, Fußzeile „2 Änderungen“', async () => {
      const { w, alpha, beta, gamma } = await grund();
      await zeige(w);
      await auswahlOffen();
      await tippe(knopf());
      await tippe(knopf());
      expect([haken(alpha), haken(beta), haken(gamma)]).toEqual([false, false, false]);
      expect(beschriftung()).toBe('Alle drin');
      expect(aenderungen()).toBe('2 Änderungen');
      expect(q('[data-buecherauswahl-hinzufuegen]')).not.toBeDisabled();
      // nochmal „Alle drin“: Ausgangsstand plus Gamma → wieder 1 Änderung
      await tippe(knopf());
      expect(aenderungen()).toBe('1 Änderung');
    });
  });

  describe('AK-3 Nur die angezeigten Bücher', () => {
    it('[REQ-152/AK-3] Suche „yarros“: „Alle drin“ → „Alle raus“; „Alle raus“, Suche leeren: Alpha und Beta weiter angehakt, Gamma nicht, „Alle drin“', async () => {
      const { w, alpha, beta, gamma } = await grund();
      await zeige(w);
      await auswahlOffen();
      await suche('yarros');
      expect(ids()).toEqual([gamma.id]);
      expect(beschriftung()).toBe('Alle drin');
      await tippe(knopf());
      expect(beschriftung()).toBe('Alle raus');
      expect(haken(gamma)).toBe(true);
      await tippe(knopf());
      expect(haken(gamma)).toBe(false);
      await suche('');
      expect(ids().length).toBe(3);
      expect([haken(alpha), haken(beta), haken(gamma)]).toEqual([true, true, false]);
      expect(beschriftung()).toBe('Alle drin');
      expect(aenderungen()).toBe('Noch keine Änderungen');
    });

    it('[REQ-152/AK-3] Grenzfall Suche: „Alle raus“ bei „alpha“ entfernt nur Alphas Haken; Beta bleibt angehakt', async () => {
      const { w, alpha, beta } = await grund();
      await zeige(w);
      await auswahlOffen();
      await suche('alpha');
      expect(ids()).toEqual([alpha.id]);
      expect(beschriftung()).toBe('Alle raus');
      await tippe(knopf());
      await suche('');
      expect([haken(alpha), haken(beta)]).toEqual([false, true]);
      expect(aenderungen()).toBe('1 Änderung');
    });

    it('[REQ-152/AK-3] Grenzfall Sammlung: wirkt nur auf die geöffnete Sammlung; in der Übersicht der Sammlungen nicht bedienbar', async () => {
      const { w, alpha, beta, gamma } = await grund();
      const samm: Liste = { id: crypto.randomUUID(), art: 'sammlung', name: 'Lieblinge' };
      await w.listen.listeSpeichern(samm);
      await w.listen.zuordnen({ listeId: samm.id, buchId: gamma.id });
      await w.listen.zuordnen({ listeId: samm.id, buchId: beta.id });
      await zeige(w);
      await auswahlOffen();
      await tippe(q('[data-buecherauswahl-pille="sammlungen"]'));
      expect(q(`[data-buecherauswahl-sammlung="${samm.id}"]`)).not.toBeNull();
      if (knopf()) expect(knopf()).toBeDisabled();
      await tippe(q(`[data-buecherauswahl-sammlung="${samm.id}"]`));
      expect(ids().sort()).toEqual([beta.id, gamma.id].sort());
      expect(beschriftung()).toBe('Alle drin');
      expect(knopf()).not.toBeDisabled();
      await tippe(knopf());
      expect(beschriftung()).toBe('Alle raus');
      await tippe(knopf());
      await tippe(q('[data-buecherauswahl-zurueck-sammlungen]'));
      await tippe(q('[data-buecherauswahl-pille="buecher"]'));
      expect([haken(alpha), haken(beta), haken(gamma)]).toEqual([true, false, false]);
      expect(aenderungen()).toBe('1 Änderung');
    });
  });

  describe('AK-4 Pille und Schalter', () => {
    it('[REQ-152/AK-4] Pille „Nicht ausgestellt“: nur Beta (angehakt) → „Alle raus“; Pille „Bücher“ + Schalter ausblenden + „Alle drin“: nur Gamma neu angehakt', async () => {
      const { w, alpha, beta, gamma } = await grund();
      await zeige(w);
      await auswahlOffen();
      expect(beschriftung()).toBe('Alle drin');
      await tippe(q('[data-buecherauswahl-pille="nicht"]'));
      expect(ids()).toEqual([beta.id]);
      expect(beschriftung()).toBe('Alle raus');
      await tippe(q('[data-buecherauswahl-pille="buecher"]'));
      expect(beschriftung()).toBe('Alle drin');
      await tippe(q('[data-buecherauswahl-ausblenden]'));
      expect(ids()).toEqual([gamma.id]);
      expect(beschriftung()).toBe('Alle drin');
      await tippe(knopf());
      expect(beschriftung()).toBe('Alle raus');
      await tippe(q('[data-buecherauswahl-ausblenden]'));
      expect([haken(alpha), haken(beta), haken(gamma)]).toEqual([true, true, true]);
      expect(aenderungen()).toBe('1 Änderung');
      expect(beschriftung()).toBe('Alle raus');
    });

    it('[REQ-152/AK-4] Grenzfall: „Alle raus“ bei „Nicht ausgestellt“ lässt das ausgestellte Alpha angehakt', async () => {
      const { w, alpha, beta } = await grund();
      await zeige(w);
      await auswahlOffen();
      await tippe(q('[data-buecherauswahl-pille="nicht"]'));
      await tippe(knopf());
      expect(haken(beta)).toBe(false);
      await tippe(q('[data-buecherauswahl-pille="buecher"]'));
      expect([haken(alpha), haken(beta)]).toEqual([true, false]);
    });
  });

  describe('AK-5 Erst „Hinzufügen“ wirkt', () => {
    async function zweiInListe() {
      const w = await welt();
      const alpha = buch('Alpha');
      const beta = buch('Beta');
      const { liste } = await bibliothek(w, { plaetze: [[alpha, 1, 0], [beta, 1, 20]] });
      await zeige(w);
      return { w, alpha, beta, liste };
    }
    const imRegal = (b: Buch) => q(`[data-regal-buch="${b.id}"]`) !== null;

    it('[REQ-152/AK-5] „Alle raus“, dann „✕“: Alpha und Beta weiter in Liste und Regal', async () => {
      const { w, alpha, beta, liste } = await zweiInListe();
      await auswahlOffen();
      expect(beschriftung()).toBe('Alle raus');
      await tippe(knopf());
      await tippe(q('[data-buecherauswahl-schliessen]'));
      expect(q('[data-buecherauswahl]')).toBeNull();
      expect([imRegal(alpha), imRegal(beta)]).toEqual([true, true]);
      if (editorAn()) await tippe(q('[data-editor-abbrechen]'));
      const zug = (await w.listen.zugehoerigkeiten()).filter((z) => z.listeId === liste.id).map((z) => z.buchId);
      expect(zug.sort()).toEqual([alpha.id, beta.id].sort());
    });

    it('[REQ-152/AK-5] „Alle raus“ außerhalb antippen verwirft ebenfalls', async () => {
      const { alpha, beta } = await zweiInListe();
      await auswahlOffen();
      await tippe(knopf());
      await tippe(q('[data-buecherauswahl-aussen]'));
      expect(q('[data-buecherauswahl]')).toBeNull();
      expect([imRegal(alpha), imRegal(beta)]).toEqual([true, true]);
    });

    it('[REQ-152/AK-5] „Alle raus“, dann „Hinzufügen“: beide verlassen Liste und Regal (Entwurf, gespeichert mit „Fertig“)', async () => {
      const { w, alpha, beta, liste } = await zweiInListe();
      await auswahlOffen();
      await tippe(knopf());
      await tippe(q('[data-buecherauswahl-hinzufuegen]'));
      expect(q('[data-buecherauswahl]')).toBeNull();
      expect([imRegal(alpha), imRegal(beta)]).toEqual([false, false]);
      // Entwurf: vor „Fertig“ noch in der Liste
      expect((await w.listen.zugehoerigkeiten()).filter((z) => z.listeId === liste.id)).toHaveLength(2);
      await fertig();
      expect((await w.listen.zugehoerigkeiten()).filter((z) => z.listeId === liste.id)).toHaveLength(0);
      expect((await w.regale.regal(liste.id))!.objekte).toHaveLength(0);
    });
  });

  describe('AK-6 Leere Liste', () => {
    it('[REQ-152/AK-6] Suche findet nichts: „Alle drin“, nicht bedienbar; Antippen ändert nichts', async () => {
      const { w } = await grund();
      await zeige(w);
      await auswahlOffen();
      await suche('gibtsnicht');
      expect(norm(q('[data-buecherauswahl-leer]')?.textContent)).toBe('Keine Bücher gefunden');
      expect(beschriftung()).toBe('Alle drin');
      expect(knopf()).toBeDisabled();
      await act(async () => {
        fireEvent.click(knopf()!);
        await schlaf(20);
      });
      expect(aenderungen()).toBe('Noch keine Änderungen');
    });

    it('[REQ-152/AK-6] Grenzfall: Bibliothek ohne Bücher in der App: Umschalter „Alle drin“, nicht bedienbar', async () => {
      const w = await welt();
      await bibliothek(w);
      await zeige(w);
      await auswahlOffen();
      expect(beschriftung()).toBe('Alle drin');
      expect(knopf()).toBeDisabled();
    });
  });
});
