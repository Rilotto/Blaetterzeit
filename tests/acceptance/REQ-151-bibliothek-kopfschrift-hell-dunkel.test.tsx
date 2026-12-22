/**
 * Akzeptanztests REQ-151 – Kopfschrift „Hell“/„Dunkel“ pro Bibliothek (Fenster „Aussehen“), Standard „Dunkel“.
 * Abgeleitet aus dem REQ-Text (Nacharbeit 0.16.1, Paket A). Oberfläche über BibliothekRegal mit den Repositories der
 * App (fake-indexeddb, „Neustart“ = Module neu laden). data-Attribute des Entwicklers: [data-kopfschrift] am Kopf,
 * [data-kopfschrift-option] (je [data-aktiv]), [data-regal-pfeil], [data-aussehen-reiter="kopfschrift"].
 * Farbrolle „Kopfschrift hell“ = bibliothekFesteFarbe('kopfschriftHell') (Wert auf Zuruf, nur die Rolle wird geprüft).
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
import { bibliothekFesteFarbe, rubrikFarbe } from '@/theme';
import { MIGRATIONEN, migrieren } from '@/storage/sqlite/migrationen';
import { SqliteRegalRepository } from '@/storage/SqliteRegalRepository';
import type { SqlVerbindung, SqlWert } from '@/storage/sqlite/SqlVerbindung';

/** Farbwert so normiert, wie jsdom ihn in style ablegt. */
const farbNorm = (v: string) => {
  const p = document.createElement('div');
  p.style.color = v;
  return p.style.color;
};
const HELL = () => farbNorm(bibliothekFesteFarbe('kopfschriftHell'));
/** Wirksame Vordergrundfarbe eines Kopfelements: Masken-Icon ([data-icon]) bzw. nächste gesetzte Schriftfarbe. */
function vordergrund(el: HTMLElement | null): string {
  expect(el).not.toBeNull();
  const icon = q('[data-icon]', el!);
  if (icon) return farbNorm(icon.style.backgroundColor);
  let e: HTMLElement | null = el;
  while (e) {
    if (e.style.color) return farbNorm(e.style.color);
    e = e.parentElement;
  }
  return '';
}
const KOPF_NORMAL = ['[data-regal-name]', '[data-regal-anzahl]', '[data-regal-pfeil]', '[data-kopf-lupe]', '[data-kopf-plus]', '[data-kopf-zauberstab]'];
const KOPF_EDITOR = ['[data-regal-name]', '[data-regal-anzahl]', '[data-editor-abbrechen]', '[data-editor-fertig]'];
const farben = (sel: string[]) => sel.map((s) => [s, vordergrund(q(s))]);
const alleHell = (sel: string[]) => sel.map((s) => [s, HELL()]);
const kopf = () => q('[data-regal-kopf]')!.getAttribute('data-kopfschrift');
const aktiv = (s: string) => q(s)?.getAttribute('data-aktiv');

/** SQLite im Test (node:sqlite, In-Memory). */
async function nodeSqlite(): Promise<SqlVerbindung> {
  const modul = 'node:sqlite';
  type Anw = { run(...p: SqlWert[]): unknown; all(...p: SqlWert[]): Record<string, unknown>[] };
  const { DatabaseSync } = (await import(/* @vite-ignore */ modul)) as { DatabaseSync: new (pfad: string) => { prepare(sql: string): Anw } };
  const db = new DatabaseSync(':memory:');
  return {
    async ausfuehren(sql, parameter = []) {
      db.prepare(sql).run(...parameter);
    },
    async abfragen<T extends Record<string, unknown>>(sql: string, parameter: SqlWert[] = []) {
      return db.prepare(sql).all(...parameter).map((z) => ({ ...z }) as T);
    },
  };
}

describe('REQ-151 Kopfschrift „Hell“/„Dunkel“', () => {
  describe('AK-1 Bereich „Kopfschrift“', () => {
    it('[REQ-151/AK-1] ohne gespeicherte Wahl: unter „Regalbrett“ der Bereich „Kopfschrift“ mit „Dunkel“ (markiert) und „Hell“', async () => {
      const w = await welt();
      await bibliothek(w);
      await zeige(w);
      await palette();
      const a = q('[data-aussehen]')!;
      const bereiche = alle('[data-aussehen-reiter]', a);
      expect(bereiche.map((b) => b.getAttribute('data-aussehen-reiter'))).toEqual(['wand', 'brett', 'kopfschrift']);
      const k = q('[data-aussehen-reiter="kopfschrift"]', a)!;
      expect(k.getAttribute('aria-label')).toBe('Kopfschrift');
      expect(norm(k.textContent)).toMatch(/^KOPFSCHRIFT/i);
      expect(alle('[data-kopfschrift-option]', k).map((e) => norm(e.textContent))).toEqual(['Dunkel', 'Hell']);
      expect(aktiv('[data-kopfschrift-option="dunkel"]')).toBe('true');
      expect(aktiv('[data-kopfschrift-option="hell"]')).toBe('false');
      expect(q('[data-kopfschrift-option="dunkel"]')).toHaveAttribute('aria-checked', 'true');
    });

    it('[REQ-151/AK-1] gespeicherte Wahl „Hell“ ist beim Öffnen markiert', async () => {
      const w = await welt();
      await bibliothek(w, { kopfschrift: 'hell' });
      await zeige(w);
      await palette();
      expect(aktiv('[data-kopfschrift-option="hell"]')).toBe('true');
      expect(aktiv('[data-kopfschrift-option="dunkel"]')).toBe('false');
    });
  });

  describe('AK-2 „Hell“ wählen, sichern, speichern', () => {
    it('[REQ-151/AK-2] „Hell“ + „Sichern“: ✕, Fertig, Titel, Anzahl hell; erst „Fertig“ speichert; normale Ansicht alle sechs Elemente hell, auch nach Neustart', async () => {
      const w = await welt();
      const { liste } = await bibliothek(w, { plaetze: [[buch('A'), 1, 0]] });
      await zeige(w);
      expect(kopf()).toBe('dunkel');
      await palette();
      await tippe(q('[data-kopfschrift-option="hell"]'));
      expect(aktiv('[data-kopfschrift-option="hell"]')).toBe('true');
      // Vorschau muss die Kopfschrift nicht zeigen; der Kopf ändert sich erst mit „Sichern“
      expect(kopf()).toBe('dunkel');
      await tippe(q('[data-aussehen-sichern]'));
      expect(q('[data-aussehen]')).toBeNull();
      expect(kopf()).toBe('hell');
      expect(farben(KOPF_EDITOR)).toEqual(alleHell(KOPF_EDITOR));
      // Im Editor-Kopf gibt es kein Pfeilchen (AK-2, geändert 0.16.1); es folgt nur in der normalen Ansicht der Kopfschrift.
      expect(q('[data-regal-pfeil]')).toBeNull();
      // vor „Fertig“ noch nicht gespeichert
      expect((await w.regale.regal(liste.id))!.einstellungen.kopfschrift).not.toBe('hell');
      await fertig();
      expect((await w.regale.regal(liste.id))!.einstellungen.kopfschrift).toBe('hell');
      expect(kopf()).toBe('hell');
      expect(farben(KOPF_NORMAL)).toEqual(alleHell(KOPF_NORMAL));
      await neustart();
      expect(kopf()).toBe('hell');
      expect(farben(KOPF_NORMAL)).toEqual(alleHell(KOPF_NORMAL));
    });

    it('[REQ-151/AK-2] Grenzfall: „Dunkel“ zeigt keines der Kopfelemente in „Kopfschrift hell“ (Darstellung wie bis 0.16.0)', async () => {
      const w = await welt();
      await bibliothek(w);
      await zeige(w);
      expect(kopf()).toBe('dunkel');
      expect(vordergrund(q('[data-regal-name]'))).toBe(farbNorm(bibliothekFesteFarbe('wandTitel')));
      expect(vordergrund(q('[data-regal-anzahl]'))).toBe(farbNorm(bibliothekFesteFarbe('wandText')));
      expect(vordergrund(q('[data-kopf-lupe]'))).toBe(farbNorm(bibliothekFesteFarbe('kopfIcon')));
      await editor();
      expect(vordergrund(q('[data-editor-fertig]'))).not.toBe(HELL());
    });

    it('[REQ-151/AK-2] Grenzfall: „Hell“ → später wieder „Dunkel“ gesichert und gespeichert, auch nach Neustart', async () => {
      const w = await welt();
      const { liste } = await bibliothek(w, { kopfschrift: 'hell' });
      await zeige(w);
      expect(kopf()).toBe('hell');
      await palette();
      await tippe(q('[data-kopfschrift-option="dunkel"]'));
      await tippe(q('[data-aussehen-sichern]'));
      expect(kopf()).toBe('dunkel');
      await fertig();
      expect((await w.regale.regal(liste.id))!.einstellungen.kopfschrift ?? 'dunkel').toBe('dunkel');
      await neustart();
      expect(kopf()).toBe('dunkel');
      expect(vordergrund(q('[data-regal-name]'))).not.toBe(HELL());
    });
  });

  describe('AK-3 Verwerfen', () => {
    it('[REQ-151/AK-3] „Hell“ gesichert, Editor-„✕“ → „Verwerfen“: Kopf wieder „Dunkel“, nichts gespeichert', async () => {
      const w = await welt();
      const { liste } = await bibliothek(w);
      await zeige(w);
      await palette();
      await tippe(q('[data-kopfschrift-option="hell"]'));
      await tippe(q('[data-aussehen-sichern]'));
      expect(kopf()).toBe('hell');
      await tippe(q('[data-editor-abbrechen]'));
      expect(q('[data-rueckfrage-fenster="verwerfen"]')).not.toBeNull();
      await tippe(q('[data-verwerfen]'));
      await warte(60);
      expect(editorAn()).toBe(false);
      expect(kopf()).toBe('dunkel');
      expect(farben(KOPF_NORMAL).every(([, f]) => f !== HELL())).toBe(true);
      expect((await w.regale.regal(liste.id))!.einstellungen.kopfschrift).toBeUndefined();
      await neustart();
      expect(kopf()).toBe('dunkel');
    });

    it('[REQ-151/AK-3] „Hell“ wählen und in „Aussehen“ „✕“: Kopf bleibt „Dunkel“, beim erneuten Öffnen ist „Dunkel“ markiert', async () => {
      const w = await welt();
      await bibliothek(w);
      await zeige(w);
      await palette();
      await tippe(q('[data-kopfschrift-option="hell"]'));
      await tippe(q('[data-aussehen-verwerfen]'));
      expect(q('[data-aussehen]')).toBeNull();
      expect(kopf()).toBe('dunkel');
      expect(vordergrund(q('[data-regal-name]'))).not.toBe(HELL());
      await tippe(q('[data-werkzeug="palette"]'));
      expect(aktiv('[data-kopfschrift-option="dunkel"]')).toBe('true');
    });
  });

  describe('AK-4 Pro Bibliothek', () => {
    it('[REQ-151/AK-4] „Zuhause“ hell, „Büro“ ohne Wahl: Wechsel zu „Büro“ dunkel, zurück zu „Zuhause“ hell', async () => {
      const w = await welt();
      const { liste: zuhause } = await bibliothek(w, { name: 'Zuhause', kopfschrift: 'hell' });
      const { liste: buero } = await bibliothek(w, { name: 'Büro', zuletzt: false });
      await zeige(w);
      expect(norm(q('[data-regal-name]')?.textContent)).toBe('Zuhause');
      expect(kopf()).toBe('hell');
      await tippe(q('[data-regal-titel]'));
      await tippe(q(`[data-bibliothek-eintrag="${buero.id}"]`));
      await vi.waitFor(() => expect(norm(q('[data-regal-name]')?.textContent)).toBe('Büro'), W);
      expect(kopf()).toBe('dunkel');
      expect(farben(KOPF_NORMAL).every(([, f]) => f !== HELL())).toBe(true);
      await tippe(q('[data-regal-titel]'));
      await tippe(q(`[data-bibliothek-eintrag="${zuhause.id}"]`));
      await vi.waitFor(() => expect(norm(q('[data-regal-name]')?.textContent)).toBe('Zuhause'), W);
      expect(kopf()).toBe('hell');
      expect(farben(KOPF_NORMAL)).toEqual(alleHell(KOPF_NORMAL));
    });

    it('[REQ-151/AK-4] „Hell“ in „Zuhause“ gespeichert ändert „Büro“ nicht', async () => {
      const w = await welt();
      const { liste: zuhause } = await bibliothek(w, { name: 'Zuhause' });
      const { liste: buero } = await bibliothek(w, { name: 'Büro', zuletzt: false });
      await zeige(w);
      await palette();
      await tippe(q('[data-kopfschrift-option="hell"]'));
      await tippe(q('[data-aussehen-sichern]'));
      await fertig();
      expect((await w.regale.regal(zuhause.id))!.einstellungen.kopfschrift).toBe('hell');
      expect((await w.regale.regal(buero.id))!.einstellungen.kopfschrift).toBeUndefined();
    });
  });

  describe('AK-5 Standard immer „Dunkel“', () => {
    it('[REQ-151/AK-5] Profil-Standard „Helles Holz · Filigran“: neue Bibliothek aus dem Bibliotheksmenü hat „Dunkel“', async () => {
      const w = await welt();
      await w.einst.speichern('bibliothekStandardBrett', 'filigran');
      await bibliothek(w, { name: 'Zuhause', kopfschrift: 'hell' });
      await zeige(w);
      await tippe(q('[data-regal-titel]'));
      await tippe(q('[data-bibliothek-neu]'));
      await warte(80);
      const neu = (await w.listen.listen()).find((l) => l.art === 'bibliothek' && l.name !== 'Zuhause')!;
      expect(neu).toBeTruthy();
      const r = (await w.regale.regal(neu.id))!;
      expect(r.einstellungen.brett).toBe('filigran');
      expect(r.einstellungen.kopfschrift ?? 'dunkel').toBe('dunkel');
      await vi.waitFor(() => expect(kopf()).toBe('dunkel'), W);
    });

    it('[REQ-151/AK-5] erste Bibliothek (automatisch angelegt) hat „Dunkel“', async () => {
      const w = await welt();
      await zeige(w);
      expect(kopf()).toBe('dunkel');
      // Seit 0.17.2 ist die automatisch angelegte erste Bibliothek die Sammelbibliothek (REQ-131, REQ-162): genau ihr Regal prüfen.
      const regale = await w.regale.regale();
      expect(regale).toHaveLength(1);
      const r = regale[0];
      expect(r.einstellungen.kopfschrift ?? 'dunkel').toBe('dunkel');
    });

    it('[REQ-151/AK-5] Profil › Regalbretter › „Bibliothek“ enthält keinen Bereich „Kopfschrift“', async () => {
      const { default: ProfilAnsicht } = await import('@/views/ProfilAnsicht');
      const st = await import('@/storage');
      const { InMemoryBookRepository } = await import('@/storage/InMemoryBookRepository');
      render(<ProfilAnsicht profilRepository={new st.InMemoryProfilRepository()} repository={new InMemoryBookRepository()} einstellungRepository={new st.InMemoryEinstellungRepository()} />);
      await vi.waitFor(() => expect(q('[data-profil-zeile="regalbretter"]')).not.toBeNull(), W);
      await tippe(q('[data-profil-zeile="regalbretter"]'));
      await vi.waitFor(() => expect(q('[data-regalbretter-zeile="bibliothek"]')).not.toBeNull(), W);
      expect(norm(q('[data-regalbretter-zeile="bibliothek"]')?.textContent)).not.toMatch(/Dunkel|Hell\b/);
      await tippe(q('[data-regalbretter-zeile="bibliothek"]'));
      await vi.waitFor(() => expect(q('[data-standard-aussehen]')).not.toBeNull(), W);
      const f = q('[data-fenster-regalbretter]')!;
      expect(norm(f.textContent)).not.toMatch(/Kopfschrift/i);
      expect(q('[data-kopfschrift-option]')).toBeNull();
    });

    it('[REQ-151/AK-5] Grenzfall bestehende Bibliotheken: SQLite v16 → v17 ergibt „Dunkel“, ungültige Werte gelten als „Dunkel“', async () => {
      const db = await nodeSqlite();
      await migrieren(db, MIGRATIONEN.filter((m) => m.version <= 16));
      await db.ausfuehren("INSERT INTO regal (liste_id, brettabstand_cm, wand, brett, wand_bild, geaendert) VALUES ('b1', 30, 'helles-holz', 'filigran', NULL, 'x')");
      await migrieren(db);
      const repo = new SqliteRegalRepository(db);
      const r = (await repo.regal('b1'))!;
      expect(r.einstellungen.brett).toBe('filigran');
      expect(r.einstellungen.kopfschrift ?? 'dunkel').toBe('dunkel');
      await repo.regalSpeichern({ ...r, einstellungen: { ...r.einstellungen, kopfschrift: 'hell' } });
      expect((await new SqliteRegalRepository(db).regal('b1'))!.einstellungen.kopfschrift).toBe('hell');
      // ungültiger Wert im Speicher (z. B. aus einer späteren Version) → „Dunkel“
      await db.ausfuehren("UPDATE regal SET kopfschrift = 'gelb' WHERE liste_id = 'b1'");
      expect((await new SqliteRegalRepository(db).regal('b1'))!.einstellungen.kopfschrift ?? 'dunkel').toBe('dunkel');
    });

    it('[REQ-151/AK-5] Grenzfall: ungültiger gespeicherter Wert in der App (IndexedDB) zeigt „Dunkel“', async () => {
      const w = await welt();
      await bibliothek(w, { kopfschrift: 'HELL' });
      await zeige(w);
      expect(kopf()).toBe('dunkel');
      await palette();
      expect(aktiv('[data-kopfschrift-option="dunkel"]')).toBe('true');
    });
  });

  describe('AK-6 Unabhängig vom Farbdesign', () => {
    it('[REQ-151/AK-6] helles und dunkles Farbdesign: Kopfelemente jeweils in derselben Farbe „Kopfschrift hell“ (fester Wert, keine Designvariable)', async () => {
      expect(bibliothekFesteFarbe('kopfschriftHell')).not.toMatch(/var\(/);
      const ergebnisse: string[][] = [];
      for (const design of ['klassisch', 'nachtlektuere']) {
        cleanup();
        const w = await welt();
        await bibliothek(w, { kopfschrift: 'hell' });
        await w.einst.speichern('farbdesign', design);
        const App = (await import('@/App')).default;
        render(<App bildspeicher={bilder} />);
        const nav = await screen.findByRole('navigation', { name: 'Hauptnavigation' }, W);
        await tippe(within(nav).getByRole('button', { name: 'Bibliothek' }));
        await bereit();
        expect(q('[data-app-wurzel]')).toHaveAttribute('data-farbdesign', design);
        expect(kopf()).toBe('hell');
        const f = farben(KOPF_NORMAL).map(([, c]) => c);
        expect(f.every((c) => c === HELL())).toBe(true);
        ergebnisse.push(f);
      }
      expect(ergebnisse[0]).toEqual(ergebnisse[1]);
      // Gegencheck: die Designfarbe „Primär“ ist eine Designvariable, die Kopfschrift nicht
      expect(rubrikFarbe('primaer')).toMatch(/var\(/);
    });
  });
});
