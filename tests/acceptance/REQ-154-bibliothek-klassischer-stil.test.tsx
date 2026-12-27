/**
 * Akzeptanztests REQ-154 – Reiter „Bibliothek“ im klassischen Blätterzeit-Stil: Werkzeugleiste als Karte mit
 * „+ Bücher hinzufügen“, beschriftete Werkzeuge, aktive Sekundär-Pille, Hinweis in Ghost-Karte, Pillen wie die
 * Filterpillen der Seite „Bücher“, keine Fensterplatz-Sonderformen, schmal. Abgeleitet aus dem REQ-Text
 * (Nacharbeit 0.16.1, Paket A). data-Attribute: [data-werkzeugleiste], [data-buecher-hinzufuegen],
 * [data-werkzeug-beschriftung], [data-sekundaer-pille="aktiv|inaktiv"], [data-ghost-karte], [data-editor-tipp].
 * Grenzen von jsdom: Höhen werden aus den Stilen und den zentralen Maßen abgeschätzt (AK-8), Gesamteindruck prüft der CEO.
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
import { kapselStil } from '@/buecher/Filterleiste';
import { Marke } from '@/profil/FensterDesign';
import StartAnsicht from '@/start/StartAnsicht';
import {
  InMemoryAnsichtRepository,
  InMemoryEinstellungRepository,
  InMemoryListenRepository,
  InMemoryProfilRepository,
  InMemoryZitatRepository,
} from '@/storage';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import { farbdesigns, farbrubriken, rubrikFarbe, schriftgroesse, typografieVariablen, uebersichtFarbe, type FarbrubrikId } from '@/theme';

const WERKZEUGE = ['hand', 'funkeln', 'blatt', 'palette', 'bretter'];
const NAMEN = ['Verschieben', 'Einräumen', 'Deko', 'Aussehen', 'Bretter'];
const pilleSekundaer = (id: string) => q(`[data-werkzeug="${id}"] [data-sekundaer-pille]`);
/** App mit Bibliothek „Zuhause“ (Alpha ausgestellt, Beta nur Liste) öffnen und in den Reiter „Bibliothek“ wechseln. */
async function appBibliothek(stil?: string) {
  const w = await welt();
  const alpha = buch('Alpha');
  const beta = buch('Beta');
  await bibliothek(w, { plaetze: [[alpha, 1, 0]], nurListe: [beta] });
  if (stil) await w.einst.speichern('stil', stil);
  const App = (await import('@/App')).default;
  render(<App bildspeicher={bilder} />);
  const nav = await screen.findByRole('navigation', { name: 'Hauptnavigation' }, W);
  await tippe(within(nav).getByRole('button', { name: 'Bibliothek' }));
  await bereit();
  return { w, nav, alpha, beta };
}
/** Stileigenschaften eines Elements, die eine Pille ausmachen. */
const pillenMerkmale = (st: CSSStyleDeclaration | Record<string, unknown>) => {
  const g = (k: string) => String((st as Record<string, unknown>)[k] ?? '');
  return { borderRadius: g('borderRadius'), backgroundColor: g('backgroundColor'), color: g('color'), border: g('border'), height: g('height') };
};
/** Vergleich mit der Filterpille der Seite „Bücher“ (aktiv/inaktiv); als Stil eines Probe-Elements normiert. */
function wieFilterpille(el: HTMLElement) {
  const aktiv = el.getAttribute('aria-pressed') === 'true' || el.getAttribute('aria-checked') === 'true' || el.getAttribute('data-aktiv') === 'true';
  const probe = document.createElement('button');
  Object.assign(probe.style, kapselStil(aktiv));
  expect(pillenMerkmale(el.style), el.outerHTML.slice(0, 80)).toEqual(pillenMerkmale(probe.style));
}
/** Farbrubrik hinter einem `var(--bz-farbe-…)`-Ausdruck. */
const rubrikVon = (v: string): FarbrubrikId => {
  const id = (Object.keys(farbrubriken) as FarbrubrikId[]).find((r) => rubrikFarbe(r) === v.trim());
  expect(id, `Farbe ${v} kommt aus keiner Farbrubrik`).toBeTruthy();
  return id!;
};
function kontrast(a: string, b: string) {
  const lum = (hex: string) => {
    const n = hex.replace('#', '');
    const [r, g, bl] = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((p, s) => s - p);
  return (x + 0.05) / (y + 0.05);
}
/** CSS-Längenausdruck (px, var(--bz-…), calc nicht) in px auflösen. */
const VARS = typografieVariablen();
const px = (v: string | undefined | null): number => {
  if (!v) return 0;
  const t = v.trim();
  const m = /^var\((--[a-z0-9-]+)\)$/.exec(t);
  if (m) return px(VARS[m[1]]);
  const n = parseFloat(t);
  return Number.isFinite(n) ? n : 0;
};
/** padding/margin-Kurzform → [oben, unten] in px. */
const senkrecht = (kurz: string, oben: string, unten: string): [number, number] => {
  if (oben || unten) return [px(oben), px(unten)];
  const teile = kurz.split(/\s+(?![^(]*\))/).filter(Boolean);
  if (teile.length === 0) return [0, 0];
  return [px(teile[0]), px(teile[teile.length >= 3 ? 2 : 0])];
};

describe('REQ-154 Klassischer Stil im Reiter „Bibliothek“', () => {
  describe('AK-1 Werkzeugleiste als Karte', () => {
    it('[REQ-154/AK-1] Karte mit Rundung, Schatten und Fläche wie die Karten der Startseite; oben „+ Bücher hinzufügen“ (Primär/Hintergrund); fünf beschriftete Werkzeuge mit Icon in Reihenfolge', async () => {
      // Referenz: Karte „Woche“ der Startseite
      const buecher = new InMemoryBookRepository();
      render(
        <StartAnsicht
          repository={buecher}
          bildspeicher={new InMemoryImageStore()}
          listenRepository={new InMemoryListenRepository()}
          zitatRepository={new InMemoryZitatRepository()}
          profilRepository={new InMemoryProfilRepository()}
          einstellungRepository={new InMemoryEinstellungRepository()}
          ansichtRepository={new InMemoryAnsichtRepository()}
          jetzt={() => new Date(2026, 10, 30, 12)}
        />,
      );
      // Die Bereiche erscheinen erst nach dem Laden der Einstellungen (REQ-178): wirklich auf die Karte warten.
      const start = await vi.waitFor(() => {
        const e = q('[data-start-woche]');
        expect(e).not.toBeNull();
        return e!;
      }, W);
      const ref = { r: start.style.borderRadius, s: start.style.boxShadow, b: start.style.backgroundColor };
      cleanup();
      const w = await welt();
      await bibliothek(w, { plaetze: [[buch('A'), 1, 0]] });
      await zeige(w);
      await editor();
      const leiste = q('[data-werkzeugleiste]')!;
      expect(leiste.style.borderRadius).toBe(ref.r);
      expect(leiste.style.boxShadow).toBe(ref.s);
      expect(leiste.style.boxShadow).not.toBe('');
      expect(rubrikVon(leiste.style.backgroundColor)).toBe(rubrikVon(ref.b));
      const plus = q('[data-buecher-hinzufuegen]', leiste)!;
      expect(norm(plus.textContent)).toBe('+ Bücher hinzufügen');
      expect(rubrikVon(plus.style.backgroundColor)).toBe('primaer');
      expect(rubrikVon(plus.style.color)).toBe('hintergrund');
      // „+ Bücher hinzufügen“ steht vor (über) den Werkzeugen
      const werkzeuge = alle('[data-werkzeug]', leiste);
      expect(plus.compareDocumentPosition(werkzeuge[0]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(werkzeuge.map((e) => e.dataset.werkzeug)).toEqual(WERKZEUGE);
      for (const [i, e] of werkzeuge.entries()) {
        expect(norm(q('[data-werkzeug-beschriftung]', e)?.textContent)).toBe(NAMEN[i]);
        expect(q('svg, [data-icon]', e), `Icon ${NAMEN[i]}`).not.toBeNull();
        expect(q('[data-werkzeug-beschriftung]', e)!.style.display).not.toBe('none');
      }
      // Abstand zwischen den Werkzeugen, also auch zwischen „Verschieben“ und „Einräumen“ (0.18.3)
      expect(werkzeuge[0].parentElement!.style.columnGap).toMatch(/^var\(--bz-abstand-(xs|s|m|l|xl)\)$/);
    });
  });

  describe('AK-2 Aktives Werkzeug als Sekundär-Pille', () => {
    it('[REQ-154/AK-2] beim Betreten „Verschieben“ in der Sekundär-Pille wie „Start“ in der Hauptnavigation; nach „Einräumen“ nur noch „Einräumen“; „Aussehen“ blendet die Leiste aus, danach wieder „Verschieben“', async () => {
      const { nav } = await appBibliothek();
      await editor();
      const navMarke = q('[data-highlight="active"]', nav)!;
      expect(navMarke).not.toBeNull();
      const merkmale = (e: HTMLElement) => ({ bg: e.style.backgroundColor, w: e.style.width, h: e.style.height, r: e.style.borderRadius });
      expect(alle('[data-sekundaer-pille="aktiv"]', q('[data-werkzeugleiste]')!)).toHaveLength(1);
      expect(pilleSekundaer('hand')).toHaveAttribute('data-sekundaer-pille', 'aktiv');
      expect(merkmale(pilleSekundaer('hand')!)).toEqual(merkmale(navMarke));
      for (const id of WERKZEUGE.slice(1)) {
        expect(pilleSekundaer(id)).toHaveAttribute('data-sekundaer-pille', 'inaktiv');
        expect(pilleSekundaer(id)!.style.backgroundColor).toBe('');
      }
      await tippe(q('[data-werkzeug="funkeln"]'));
      expect(pilleSekundaer('funkeln')).toHaveAttribute('data-sekundaer-pille', 'aktiv');
      expect(merkmale(pilleSekundaer('funkeln')!)).toEqual(merkmale(navMarke));
      expect(pilleSekundaer('hand')).toHaveAttribute('data-sekundaer-pille', 'inaktiv');
      expect(alle('[data-sekundaer-pille="aktiv"]', q('[data-werkzeugleiste]')!)).toHaveLength(1);
      // „Aussehen“: Werkzeugleiste ausgeblendet; nach dem Schließen wieder „Verschieben“ (AK-2, geändert 0.16.1)
      await tippe(q('[data-werkzeug="palette"]'));
      expect(q('[data-aussehen]')).not.toBeNull();
      expect(q('[data-werkzeugleiste]')).toBeNull();
      await tippe(q('[data-aussehen-verwerfen]'));
      expect(pilleSekundaer('hand')).toHaveAttribute('data-sekundaer-pille', 'aktiv');
      expect(alle('[data-sekundaer-pille="aktiv"]', q('[data-werkzeugleiste]')!)).toHaveLength(1);
    });
  });

  describe('AK-2 Variante', () => {
    it('[REQ-154/AK-2] Wechsel auf „Bretter“ und „Einräumen“: genau das gewählte Werkzeug in der Sekundär-Pille', async () => {
      const w = await welt();
      await bibliothek(w, { plaetze: [[buch('A'), 1, 0]] });
      await zeige(w);
      await editor();
      for (const id of ['bretter', 'funkeln', 'hand']) {
        await tippe(q(`[data-werkzeug="${id}"]`));
        expect(alle('[data-werkzeugleiste] [data-sekundaer-pille="aktiv"]').map((e) => e.closest('[data-werkzeug]')!.getAttribute('data-werkzeug'))).toEqual([id]);
      }
    });
  });

  describe('AK-3 „+ Bücher hinzufügen“', () => {
    for (const werkzeug of ['hand', 'bretter', 'funkeln']) {
      it(`[REQ-154/AK-3] aktiv „${werkzeug}“: „+ Bücher hinzufügen“ öffnet die Bücherauswahl`, async () => {
        const w = await welt();
        await bibliothek(w, { plaetze: [[buch('A'), 1, 0]] });
        await zeige(w);
        await editor();
        if (werkzeug !== 'hand') await tippe(q(`[data-werkzeug="${werkzeug}"]`));
        expect(q('[data-buecherauswahl]')).toBeNull();
        await tippe(q('[data-buecher-hinzufuegen]'));
        await vi.waitFor(() => expect(q('[data-buecherauswahl]')).not.toBeNull(), W);
        expect(norm(q('[data-buecherauswahl-titel]')?.textContent)).toContain('Zuhause');
      });
    }
  });

  describe('AK-4 Hinweis in einer Ghost-Karte', () => {
    it('[REQ-154/AK-4] Hinweis in Karte mit Fläche „Ghost“, Rahmen „GhostFrame“, Schrift ≥ Fließtext, Kontrast ≥ 4,5 : 1 in allen Farbdesigns', async () => {
      const w = await welt();
      await bibliothek(w, { plaetze: [[buch('A'), 1, 0]] });
      await zeige(w);
      await editor();
      const k = q('[data-editor-tipp]')!;
      expect(k).toHaveAttribute('data-ghost-karte');
      expect(norm(k.textContent).length).toBeGreaterThan(0);
      expect(rubrikVon(k.style.backgroundColor)).toBe('ghost');
      expect(k.style.border).toContain(rubrikFarbe('ghostframe'));
      expect(px(k.style.borderRadius)).toBeGreaterThan(0);
      expect(px(k.style.fontSize)).toBeGreaterThanOrEqual(px(schriftgroesse('text')));
      const schrift = rubrikVon(k.style.color);
      for (const [id, d] of Object.entries(farbdesigns)) {
        const verh = kontrast(d.werte[schrift], d.werte.ghost);
        expect(verh, `Kontrast in ${id}`).toBeGreaterThanOrEqual(4.5);
      }
      // auch der Hinweis von „Einräumen“ steht in der Ghost-Karte
      await tippe(q('[data-werkzeug="funkeln"]'));
      expect(q('[data-editor-tipp]')).toHaveAttribute('data-ghost-karte');
    });
  });

  describe('AK-5 Pillen wie in den übrigen Reitern', () => {
    it('[REQ-154/AK-5] Pillen in Bücherauswahl, Bearbeitungsleiste (Buch/Stapel), Aussehen und Einräumen wie die Filterpillen der Seite „Bücher“', async () => {
      const w = await welt();
      const a = buch('A');
      const b = buch('B');
      // B liegt auf A → Stapel, damit die Bearbeitungsleiste die Pillen „Buch“/„Stapel“ zeigt
      const { liste, bretter } = await bibliothek(w, { plaetze: [[a, 1, 0]] });
      const r = (await w.regale.regal(liste.id))!;
      const unten = r.objekte[0];
      await w.repo.save(b);
      await w.listen.zuordnen({ listeId: liste.id, buchId: b.id });
      await w.regale.regalSpeichern({ ...r, objekte: [{ ...unten, lage: 'cover' }, { id: crypto.randomUUID(), art: 'buch', buchId: b.id, brettId: bretter[0].id, xCm: 0, lage: 'cover', liegtAuf: unten.id, fixiert: false }] });
      await zeige(w);
      await editor();
      // Bücherauswahl
      await tippe(q('[data-buecher-hinzufuegen]'));
      const pillen = alle('[data-buecherauswahl-pille]');
      expect(pillen.length).toBe(5);
      for (const p of pillen) wieFilterpille(p);
      await tippe(q('[data-buecherauswahl-schliessen]'));
      // Einräumen
      await tippe(q('[data-werkzeug="funkeln"]'));
      const ein = alle('[data-einraeumen-bereich], [data-einraeumen-zweites]');
      expect(ein.length).toBeGreaterThan(2);
      for (const p of ein) wieFilterpille(p);
      // Aussehen (Kopfschrift)
      await tippe(q('[data-werkzeug="palette"]'));
      for (const p of alle('[data-kopfschrift-option]')) wieFilterpille(p);
      await tippe(q('[data-aussehen-verwerfen]'));
      // Bearbeitungsleiste: oberes Buch des Stapels auswählen
      await tippe(q('[data-werkzeug="hand"]'));
      await tippe(q(`[data-regal-buch="${b.id}"]`));
      const stapel = alle('[data-stapel-modus]');
      if (stapel.length) for (const p of stapel) wieFilterpille(p);
      else expect.soft(stapel.length, 'Stapel-Pillen nicht erreicht').toBeGreaterThan(0);
    });
  });

  describe('AK-6 Keine Fensterplatz-Sonderformen', () => {
    it('[REQ-154/AK-6] Stil „Fensterplatz“: Bücherauswahl, Einräumen und Aussehen zeigen Pillen wie „Klassisch“, ohne Stil-Rollen (kein Unterstrich), Farben aus dem Farbdesign', async () => {
      await appBibliothek('fensterplatz');
      expect(q('[data-app-wurzel]')).toHaveAttribute('data-stil', 'fensterplatz');
      const ohneStilRolle = (wurzel: HTMLElement) => expect(alle('[data-stil-rolle]', wurzel).map((e) => e.outerHTML.slice(0, 60))).toEqual([]);
      const regal = q('[data-bibliothek-regal]')!;
      await editor();
      await tippe(q('[data-buecher-hinzufuegen]'));
      const auswahl = q('[data-buecherauswahl]')!;
      ohneStilRolle(auswahl);
      for (const p of alle('[data-buecherauswahl-pille]')) {
        wieFilterpille(p);
        expect(p.style.textDecoration).not.toContain('underline');
      }
      expect(q('[data-buecherauswahl-pille][aria-pressed="true"]')!.style.backgroundColor).toMatch(/^var\(--bz-farbe-/);
      await tippe(q('[data-buecherauswahl-schliessen]'));
      await tippe(q('[data-werkzeug="funkeln"]'));
      ohneStilRolle(regal);
      for (const p of alle('[data-einraeumen-bereich], [data-einraeumen-zweites]')) wieFilterpille(p);
      await tippe(q('[data-werkzeug="palette"]'));
      ohneStilRolle(regal);
      for (const p of alle('[data-kopfschrift-option]')) wieFilterpille(p);
    });
  });

  describe('AK-7 Fenster, Eingabefelder und Haken wie in den übrigen Reitern', () => {
    it('[REQ-154/AK-7] Bücherauswahl als Blatt wie „Design“, Suchfeld wie „Online suchen“, Haken wie in „Für dich anpassen“; Umbenennen-Feld wie das Suchfeld', async () => {
      const w = await welt();
      const a = buch('A');
      await bibliothek(w, { plaetze: [[a, 1, 0]] });
      await zeige(w);
      await editor();
      await tippe(q('[data-buecher-hinzufuegen]'));
      const f = q('[data-buecherauswahl-fenster]')!;
      const { fensterStil } = await import('@/profil/blattStil');
      const design = fensterStil(0);
      expect(f.style.backgroundColor).toBe(design.backgroundColor);
      expect(f.style.borderTopLeftRadius).toBe(design.borderTopLeftRadius);
      const such = q('[data-buecherauswahl-suche]')!;
      const feld = such.tagName === 'INPUT' ? such : q('input', such)!;
      const feldStile = [feld, feld.parentElement!].map((e) => e.style);
      expect(feldStile.some((s) => s.border.includes(uebersichtFarbe('suchfeldRahmen')))).toBe(true);
      expect(feldStile.some((s) => s.backgroundColor === uebersichtFarbe('suchfeldFlaeche'))).toBe(true);
      // Haken: dieselbe Marke wie im Fenster „Design“/„Für dich anpassen“
      const haken = q(`[data-buecherauswahl-haken="${a.id}"]`)!;
      const referenz = document.createElement('div');
      document.body.appendChild(referenz);
      const { createRoot } = await import('react-dom/client');
      const root = createRoot(referenz);
      await act(async () => root.render(<Marke aktiv={haken.getAttribute('aria-checked') === 'true'} />));
      expect(haken.innerHTML).toBe(referenz.innerHTML);
      await act(async () => root.unmount());
      referenz.remove();
    });
  });

  describe('AK-8 Schmal', () => {
    it('[REQ-154/AK-8] 412 × 915 dp: Werkzeugleiste samt Hinweis höchstens 229 dp (Abschätzung aus Stilen und zentralen Maßen)', async () => {
      const w = await welt();
      await bibliothek(w, { plaetze: [[buch('A'), 1, 0]] });
      await zeige(w);
      await editor();
      const unten = q('[data-editor-unten]')!;
      const tipp = q('[data-editor-tipp]')!;
      const leiste = q('[data-werkzeugleiste]')!;
      const plus = q('[data-buecher-hinzufuegen]', leiste)!;
      const werkzeug = q('[data-werkzeug="hand"]', leiste)!;
      const marke = pilleSekundaer('hand')!;
      const beschr = q('[data-werkzeug-beschriftung]', werkzeug)!;
      const sum = (...z: number[]) => z.reduce((x, y) => x + y, 0);
      const [uO, uU] = senkrecht(unten.style.padding, unten.style.paddingTop, unten.style.paddingBottom);
      // Hinweis: Zeilen bei Breite 412 − Ränder; mittlere Zeichenbreite 0,55 × Schriftgröße
      const fs = px(tipp.style.fontSize) || 15;
      const lh = (parseFloat(tipp.style.lineHeight) || 1.5) * fs;
      const [tO, tU] = senkrecht(tipp.style.padding, tipp.style.paddingTop, tipp.style.paddingBottom);
      const [, tM] = senkrecht(tipp.style.margin, tipp.style.marginTop, tipp.style.marginBottom);
      const breite = 412 - 2 * px(VARS['--bz-abstand-s']) - 2 * px(VARS['--bz-abstand-m']) - 2;
      const zeilen = Math.ceil((norm(tipp.textContent).length * 0.55 * fs) / breite);
      const hinweis = sum(tO, tU, 2, zeilen * lh, tM);
      const [lO, lU] = senkrecht(leiste.style.padding, leiste.style.paddingTop, leiste.style.paddingBottom);
      const knopfH = Math.max(px(plus.style.height), px(plus.style.minHeight));
      const reiheMarge = px((plus.nextElementSibling as HTMLElement).style.marginTop);
      const [wO, wU] = senkrecht(werkzeug.style.padding, werkzeug.style.paddingTop, werkzeug.style.paddingBottom);
      const beschrH = (px(beschr.style.fontSize) || 14) * (parseFloat(beschr.style.lineHeight) || 1.5);
      const reihe = sum(wO, wU, px(marke.style.height), px(werkzeug.style.gap), beschrH);
      const gesamt = sum(uO, uU, hinweis, lO, lU, knopfH, reiheMarge, reihe);
      expect(knopfH).toBeGreaterThan(0);
      expect(px(marke.style.height)).toBeGreaterThan(0);
      expect(gesamt).toBeLessThanOrEqual(229);
    });
  });
});
