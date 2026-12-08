/**
 * Akzeptanztests REQ-153 – Regalbrett-Variante „Ohne Halterung“ (Bücherziel, Aussehen der Bibliothek, Standard-Aussehen).
 * Abgeleitet aus dem REQ-Text (Nacharbeit 0.16.1, Paket A). data-Attribute: [data-regal-variante="ohne"],
 * [data-brett-option="ohne"], [data-standard-brett="ohne"], [data-regal-winkel], [data-brett-variante].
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
import StartAnsicht from '@/start/StartAnsicht';
import {
  InMemoryAnsichtRepository,
  InMemoryEinstellungRepository,
  InMemoryListenRepository,
  InMemoryProfilRepository,
  InMemoryZitatRepository,
} from '@/storage';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import { MIGRATIONEN, migrieren } from '@/storage/sqlite/migrationen';
import { SqliteRegalRepository } from '@/storage/SqliteRegalRepository';
import type { SqlVerbindung, SqlWert } from '@/storage/sqlite/SqlVerbindung';
import ProfilAnsicht from '@/views/ProfilAnsicht';

const fenster = () => q('[data-fenster-regalbretter]');
const wertRechts = (id: string) => {
  const z = q(`[data-regalbretter-zeile="${id}"]`, fenster()!)!;
  return norm(z.textContent).replace(norm(q('[data-zeile-bezeichnung]', z)?.textContent), '').trim();
};
async function profil(repo: EinstellungRepository = new InMemoryEinstellungRepository()) {
  render(<ProfilAnsicht profilRepository={new InMemoryProfilRepository()} repository={new InMemoryBookRepository()} einstellungRepository={repo} />);
  await vi.waitFor(() => expect(q('[data-profil-zeile="regalbretter"]')).not.toBeNull(), W);
  await warte();
  return repo;
}
async function oeffneRegalbretter() {
  await tippe(q('[data-profil-zeile="regalbretter"]'));
  await vi.waitFor(() => expect(fenster()).not.toBeNull(), W);
}
async function oeffne(zeile: 'buecherziel' | 'bibliothek') {
  await oeffneRegalbretter();
  await tippe(q(`[data-regalbretter-zeile="${zeile}"]`, fenster()!));
  await warte(30);
}
const zurueck = async (sel: string) => tippe(q(`${sel} button`, fenster()!) ?? q(sel, fenster()!));
/** Startseite mit Jahresziel; liefert die Variante der Kachel. */
async function startseite(repo: EinstellungRepository) {
  const buecher = new InMemoryBookRepository();
  await buecher.save({ id: crypto.randomUUID(), titel: 'A', status: 'gelesen', beendetAm: '2026-03-03' });
  const p = new InMemoryProfilRepository();
  await p.jahreszielSpeichern(2026, 20);
  render(
    <StartAnsicht
      repository={buecher}
      bildspeicher={new InMemoryImageStore()}
      listenRepository={new InMemoryListenRepository()}
      zitatRepository={new InMemoryZitatRepository()}
      profilRepository={p}
      einstellungRepository={repo}
      ansichtRepository={new InMemoryAnsichtRepository()}
      jetzt={() => new Date(2026, 10, 30, 12)}
    />,
  );
  await vi.waitFor(() => expect(q('[data-start-jahresziel] [data-regal]')).not.toBeNull(), W);
  await warte(40);
  return q('[data-start-jahresziel] [data-regal]')!.getAttribute('data-variante');
}
const OHNE_TEILE = '[data-regal-winkel], [data-regal-strebe], [data-regal-ranke], [data-regal-zierkugel]';
const bretterVariante = () => alle('[data-brett]').map((b) => b.getAttribute('data-brett-variante'));
const keineWinkelImRegal = () => alle('[data-brett]').every((b) => alle(OHNE_TEILE, b).length === 0);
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

describe('REQ-153 Regalbrett „Ohne Halterung“', () => {
  describe('AK-1 Bücherziel', () => {
    it('[REQ-153/AK-1] Fenster „Bücherziel“: Schlicht, Filigran, Ohne Halterung; „Ohne Halterung“ antippen: Haken, gespeichert, Zeile „Ohne Halterung ›“', async () => {
      const repo = await profil();
      await oeffne('buecherziel');
      const v = alle('[data-regal-variante]', fenster()!);
      expect(v.map((e) => e.getAttribute('data-regal-variante'))).toEqual(['schlicht', 'filigran', 'ohne']);
      expect(norm(q('[data-regal-variante="ohne"]', fenster()!)?.textContent)).toContain('Ohne Halterung');
      expect(q('[data-regal-vorschau]', q('[data-regal-variante="ohne"]')!)).not.toBeNull();
      await tippe(q('[data-regal-variante="ohne"]', fenster()!));
      expect(q('[data-haken]', q('[data-regal-variante="ohne"]')!)).not.toBeNull();
      expect(q('[data-haken]', q('[data-regal-variante="schlicht"]')!)).toBeNull();
      await vi.waitFor(async () => expect(await repo.lesen('regalBuecherziel')).toBe('ohne'), W);
      await zurueck('[data-buecherziel-zurueck]');
      expect(wertRechts('buecherziel')).toBe('Ohne Halterung ›');
    });

    it('[REQ-153/AK-1] Jahresziel-Kachel zeigt das Brett ohne Wandwinkel, auch nach einem Neustart', async () => {
      const repo = new InMemoryEinstellungRepository();
      await profil(repo);
      await oeffne('buecherziel');
      await tippe(q('[data-regal-variante="ohne"]', fenster()!));
      await warte(40);
      cleanup();
      expect(await startseite(repo)).toBe('ohne');
      const kachel = q('[data-start-jahresziel]')!;
      expect(q('[data-regal-brett]', kachel)).not.toBeNull();
      expect(alle(OHNE_TEILE, kachel)).toHaveLength(0);
      cleanup();
      // „Neustart“: neue Oberfläche, derselbe Speicher
      expect(await startseite(repo)).toBe('ohne');
      expect(alle(OHNE_TEILE, q('[data-start-jahresziel]')!)).toHaveLength(0);
    });

    it('[REQ-153/AK-1] Gegencheck: „Schlicht“ auf der Kachel hat weiter Winkel', async () => {
      const repo = new InMemoryEinstellungRepository();
      expect(await startseite(repo)).toBe('schlicht');
      expect(alle('[data-start-jahresziel] [data-regal-winkel]').length).toBe(2);
    });
  });

  describe('AK-2 Aussehen einer Bibliothek', () => {
    it('[REQ-153/AK-2] „Ohne Halterung“ in „Aussehen“, Sichern, Fertig: alle Bretter ohne Winkel, auch nach Neustart', async () => {
      const w = await welt();
      const { liste } = await bibliothek(w, { bretter: 3, plaetze: [[buch('A'), 1, 0]] });
      await zeige(w);
      expect(bretterVariante()).toEqual(['schlicht', 'schlicht', 'schlicht']);
      await palette();
      expect(alle('[data-brett-option]').map((e) => norm(e.textContent))).toEqual(['Schlicht', 'Filigran', 'Ohne Halterung']);
      await tippe(q('[data-brett-option="ohne"]'));
      expect(q('[data-brett-option="ohne"]')).toHaveAttribute('data-aktiv', 'true');
      const vorschau = q('[data-aussehen-vorschau]')!;
      expect(vorschau).toHaveAttribute('data-brett-variante', 'ohne');
      expect(alle(OHNE_TEILE, vorschau)).toHaveLength(0);
      await tippe(q('[data-aussehen-sichern]'));
      expect(bretterVariante()).toEqual(['ohne', 'ohne', 'ohne']);
      expect(keineWinkelImRegal()).toBe(true);
      expect((await w.regale.regal(liste.id))!.einstellungen.brett).not.toBe('ohne');
      await fertig();
      expect((await w.regale.regal(liste.id))!.einstellungen.brett).toBe('ohne');
      expect(keineWinkelImRegal()).toBe(true);
      await neustart();
      expect(bretterVariante()).toEqual(['ohne', 'ohne', 'ohne']);
      expect(keineWinkelImRegal()).toBe(true);
      expect(q('[data-buecherziel-anzeige], [data-start-jahresziel]')).toBeNull();
    });

    it('[REQ-153/AK-2] Grenzfall: „Ohne Halterung“ in „Aussehen“ ändert das Bücherziel nicht; neues Brett ist ebenfalls ohne Winkel', async () => {
      const w = await welt();
      await bibliothek(w, { brett: 'ohne' });
      await zeige(w);
      expect(await w.einst.lesen('regalBuecherziel')).toBeUndefined();
      await editor();
      await tippe(q('[data-werkzeug="bretter"]'));
      await tippe(q('[data-bretter-hinzufuegen]'));
      expect(bretterVariante().every((v) => v === 'ohne')).toBe(true);
      expect(keineWinkelImRegal()).toBe(true);
    });
  });

  describe('AK-3 Standard-Aussehen', () => {
    it('[REQ-153/AK-3] Profil „Ohne Halterung“: Zeile „Helles Holz · Ohne Halterung ›“; neue Bibliothek zeigt Bretter ohne Winkel', async () => {
      const w = await welt();
      await bibliothek(w, { name: 'Zuhause' });
      await profil(w.einst);
      await oeffne('bibliothek');
      await vi.waitFor(() => expect(q('[data-standard-aussehen]')).not.toBeNull(), W);
      expect(alle('[data-standard-brett]').map((e) => e.getAttribute('data-standard-brett'))).toEqual(['schlicht', 'filigran', 'ohne']);
      await tippe(q('[data-standard-brett="ohne"]'));
      expect(q('[data-haken]', q('[data-standard-brett="ohne"]')!)).not.toBeNull();
      await vi.waitFor(async () => expect(await w.einst.lesen('bibliothekStandardBrett')).toBe('ohne'), W);
      await zurueck('[data-regalbretter-zurueck]');
      expect(wertRechts('bibliothek')).toBe('Helles Holz · Ohne Halterung ›');
      cleanup();
      await zeige(w);
      expect(bretterVariante().every((v) => v === 'schlicht')).toBe(true);
      await tippe(q('[data-regal-titel]'));
      await tippe(q('[data-bibliothek-neu]'));
      await warte(80);
      const neu = (await w.listen.listen()).find((l) => l.art === 'bibliothek' && l.name !== 'Zuhause')!;
      expect((await w.regale.regal(neu.id))!.einstellungen.brett).toBe('ohne');
      await vi.waitFor(() => expect(bretterVariante().length > 0 && bretterVariante().every((v) => v === 'ohne')).toBe(true), W);
      expect(keineWinkelImRegal()).toBe(true);
    });
  });

  describe('AK-4 Bestehende Auswahl bleibt', () => {
    it('[REQ-153/AK-4] Bücherziel „Filigran“, „Zuhause“ „Filigran“, Standard ohne Wahl: Kachel und Zuhause Filigran, Zeile „Helles Holz · Schlicht ›“', async () => {
      const w = await welt();
      await w.einst.speichern('regalBuecherziel', 'filigran');
      await bibliothek(w, { brett: 'filigran' });
      cleanup();
      await zeige(w);
      expect(bretterVariante().every((v) => v === 'filigran')).toBe(true);
      expect(alle('[data-brett]').every((b) => q('[data-regal-winkel="filigran"]', b) !== null)).toBe(true);
      cleanup();
      expect(await startseite(w.einst)).toBe('filigran');
      cleanup();
      await profil(w.einst);
      await oeffneRegalbretter();
      expect(wertRechts('bibliothek')).toBe('Helles Holz · Schlicht ›');
      expect(wertRechts('buecherziel')).toBe('Filigran ›');
    });

    it('[REQ-153/AK-4] Update der Gerätedatenbank (SQLite v16 → aktuell): „Filigran“ bleibt, „Ohne Halterung“ lässt sich danach speichern', async () => {
      const db = await nodeSqlite();
      await migrieren(db, MIGRATIONEN.filter((m) => m.version <= 16));
      await db.ausfuehren("INSERT INTO regal (liste_id, brettabstand_cm, wand, brett, wand_bild, geaendert) VALUES ('b1', 30, 'helles-holz', 'filigran', NULL, 'x')");
      await migrieren(db);
      const r = (await new SqliteRegalRepository(db).regal('b1'))!;
      expect(r.einstellungen.brett).toBe('filigran');
      await new SqliteRegalRepository(db).regalSpeichern({ ...r, einstellungen: { ...r.einstellungen, brett: 'ohne' } });
      expect((await new SqliteRegalRepository(db).regal('b1'))!.einstellungen.brett).toBe('ohne');
    });

    it('[REQ-153/AK-4] ohne gespeicherte Wahl: Bücherziel bleibt „Schlicht“', async () => {
      await profil();
      await oeffneRegalbretter();
      expect(wertRechts('buecherziel')).toBe('Schlicht ›');
    });
  });
});
