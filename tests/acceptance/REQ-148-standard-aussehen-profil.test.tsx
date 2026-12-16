/**
 * Akzeptanztests REQ-148 – Standard-Aussehen neuer Bibliotheken im Profil (Fenster „Regalbretter“ → „Bibliothek“).
 * Abgeleitet aus dem REQ-Text (Sprint 16 Teil C). Profil über ProfilAnsicht mit EinstellungRepository; Wirkung über
 * BibliothekRegal mit den Repositories der App (fake-indexeddb, Einstellungen in localStorage) und `neueBibliothekAusstatten`.
 * data-Attribute des Entwicklers: [data-bibliothek-anzeige], [data-standard-aussehen], [data-standard-wand],
 * [data-standard-brett] (je [data-aktiv]), [data-regalbretter-zurueck], [data-haken].
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { neueBibliothekAusstatten } from '@/bibliothek/aussehen';
import type { Buch } from '@/domain/buch';
import type { Liste } from '@/domain/listen';
import type { Regal } from '@/domain/regal';
import StartAnsicht from '@/start/StartAnsicht';
import {
  InMemoryAnsichtRepository,
  InMemoryEinstellungRepository,
  InMemoryListenRepository,
  InMemoryProfilRepository,
  InMemoryRegalRepository,
  InMemoryZitatRepository,
} from '@/storage';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import { InMemoryImageStore } from '@/storage/InMemoryImageStore';
import { rubrikFarbe } from '@/theme';
import ProfilAnsicht from '@/views/ProfilAnsicht';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));
beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('IDBKeyRange', IDBKeyRange);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  localStorage.clear();
});

const W = { timeout: 3000 };
const norm = (t: string | null | undefined) => (t ?? '').replace(/[\s  ]+/g, ' ').trim();
const q = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const qa = (s: string, r: ParentNode = document) => [...r.querySelectorAll<HTMLElement>(s)];
async function warte(ms = 30) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}
async function tippe(el: Element | null | undefined) {
  expect(el).toBeTruthy();
  await act(async () => {
    fireEvent.click(el!);
    await new Promise((r) => setTimeout(r, 20));
  });
}
const zeile = () => q('[data-profil-zeile="regalbretter"]');
const fenster = () => q('[data-fenster-regalbretter]');
const titel = () => norm(fenster() ? within(fenster()!).getByRole('heading').textContent : '');
const zeilenNamen = () => qa('[data-regalbretter-zeile]', fenster()!).map((z) => norm(q('[data-zeile-bezeichnung]', z)?.textContent));
const wertRechts = (id: string) => {
  const z = q(`[data-regalbretter-zeile="${id}"]`, fenster()!)!;
  return norm(z.textContent).replace(norm(q('[data-zeile-bezeichnung]', z)?.textContent), '').trim();
};
const varianten = () => qa('[data-regal-variante]', fenster()!);
const variante = (v: string) => q(`[data-regal-variante="${v}"]`, fenster()!)!;
const hatHaken = (v: string) => q('[data-haken]', variante(v)) !== null;

async function profil(repo = new InMemoryEinstellungRepository()) {
  render(<ProfilAnsicht profilRepository={new InMemoryProfilRepository()} repository={new InMemoryBookRepository()} einstellungRepository={repo} />);
  await vi.waitFor(() => expect(zeile()).not.toBeNull(), W);
  await warte();
  return repo;
}
async function oeffneRegalbretter() {
  await tippe(zeile());
  await vi.waitFor(() => expect(fenster()).not.toBeNull(), W);
}
async function oeffneBuecherziel() {
  await oeffneRegalbretter();
  await tippe(q('[data-regalbretter-zeile="buecherziel"]', fenster()!));
  await vi.waitFor(() => expect(fenster()!.getAttribute('data-stufe')).toBe('buecherziel'), W);
}
/** Startseite mit Ziel und einem beendeten Buch, Variante aus `repo`. */
async function startseite(repo: InMemoryEinstellungRepository) {
  const buecher = new InMemoryBookRepository();
  const b: Buch = { id: crypto.randomUUID(), titel: 'A', status: 'gelesen', beendetAm: '2026-03-03' };
  await buecher.save(b);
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

void [zeilenNamen, varianten, hatHaken, oeffneBuecherziel, titel];

const fensterTitel = () => norm(within(fenster()!).getAllByRole('heading')[0]?.textContent);
async function oeffneBibliothek() {
  await oeffneRegalbretter();
  await tippe(q('[data-regalbretter-zeile="bibliothek"]', fenster()!));
  await vi.waitFor(() => expect(q('[data-standard-aussehen]')).not.toBeNull(), W);
}
const wandEintrag = (id: string) => q(`[data-standard-wand="${id}"]`, fenster()!);
const brettEintragEl = (id: string) => q(`[data-standard-brett="${id}"]`, fenster()!);
const haken = (el: HTMLElement | null) => (el ? q('[data-haken]', el) !== null : false);

// ---------------------------------------------------------------- Reiter „Bibliothek“ mit den Repositories der App
type Komp = ComponentType<Record<string, unknown>>;
async function app() {
  vi.resetModules();
  const st = (await import('@/storage')) as typeof import('@/storage');
  const Regal = (await import('@/bibliothek/BibliothekRegal')).default as unknown as Komp;
  return { repo: st.createBookRepository(), listen: st.createListenRepository(), regale: st.createRegalRepository(), einst: st.createEinstellungRepository(), Regal };
}
async function zeigeRegal(R: Komp) {
  render(<R bildspeicher={new InMemoryImageStore()} />);
  await vi.waitFor(() => expect(norm(q('[data-regal-name]')?.textContent)).not.toBe(''), W);
  await vi.waitFor(() => expect(qa('[data-brett]').length).toBeGreaterThan(0), W);
  await warte(40);
}
const varianteImRegal = () => qa('[data-brett]').map((b) => b.getAttribute('data-brett-variante'));

describe('REQ-148 Standard-Aussehen im Profil', () => {
  beforeEach(() => vi.stubGlobal('innerWidth', 412));

  describe('AK-1 Zeile „Bibliothek“ zeigt das Standard-Aussehen', () => {
    it('[REQ-148/AK-1] ohne gespeicherte Wahl: „Helles Holz · Schlicht ›“', async () => {
      await profil();
      await oeffneRegalbretter();
      expect(wertRechts('bibliothek')).toBe('Helles Holz · Schlicht ›');
      expect(norm(q('[data-bibliothek-anzeige]', fenster()!)?.textContent)).toContain('Helles Holz · Schlicht');
    });

    it('[REQ-148/AK-1] gespeicherte Wahl wird angezeigt; ungültige Werte fallen auf den Standard zurück', async () => {
      const repo = new InMemoryEinstellungRepository();
      await repo.speichern('bibliothekStandardBrett', 'filigran');
      await profil(repo);
      await oeffneRegalbretter();
      expect(wertRechts('bibliothek')).toBe('Helles Holz · Filigran ›');
      cleanup();
      const kaputt = new InMemoryEinstellungRepository();
      await kaputt.speichern('bibliothekStandardWand', 'eigenes-bild');
      await kaputt.speichern('bibliothekStandardBrett', 'gibt-es-nicht');
      await profil(kaputt);
      await oeffneRegalbretter();
      expect(wertRechts('bibliothek')).toBe('Helles Holz · Schlicht ›');
    });
  });

  describe('AK-2 Fenster „Bibliothek“', () => {
    it('[REQ-148/AK-2] kein Hinweis, Fenster mit Titel, X, Zurück; Gruppe Wand (Helles Holz ✓) über Gruppe Regalbrett (Schlicht ✓, Filigran, Ohne Halterung), Vorschau links, Name rechts; kein „Eigenes Bild“', async () => {
      await profil();
      await oeffneBibliothek();
      expect(screen.queryByText('Diese Funktion ist noch nicht umgesetzt')).toBeNull();
      expect(fensterTitel()).toBe('Bibliothek');
      expect(within(fenster()!).getByRole('button', { name: 'Schließen' })).toBeInTheDocument();
      expect(q('[data-regalbretter-zurueck]', fenster()!)).not.toBeNull();
      const gruppen = qa('[role="radiogroup"]', fenster()!);
      expect(gruppen.map((g) => g.getAttribute('aria-label'))).toEqual(['Wand', 'Regalbrett']);
      expect(norm(gruppen[0].textContent)).toContain('Wand');
      expect(qa('[data-standard-wand]', fenster()!).map((e) => e.getAttribute('data-standard-wand'))).toEqual(['helles-holz']);
      expect(qa('[data-standard-brett]', fenster()!).map((e) => e.getAttribute('data-standard-brett'))).toEqual(['schlicht', 'filigran', 'ohne']);
      expect(gruppen[0].compareDocumentPosition(gruppen[1]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      for (const [el, name] of [
        [wandEintrag('helles-holz')!, 'Helles Holz'],
        [brettEintragEl('schlicht')!, 'Schlicht'],
        [brettEintragEl('filigran')!, 'Filigran'],
        [brettEintragEl('ohne')!, 'Ohne Halterung'],
      ] as const) {
        expect(gruppen.some((g) => g.contains(el))).toBe(true);
        const n = within(el).getByText(name);
        const vorschau = el.firstElementChild!;
        expect(vorschau).not.toBe(n);
        expect(vorschau.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      }
      expect(q('[data-regal-winkel="filigran"]', brettEintragEl('filigran')!)).not.toBeNull();
      expect(haken(wandEintrag('helles-holz'))).toBe(true);
      expect(haken(brettEintragEl('schlicht'))).toBe(true);
      expect(haken(brettEintragEl('filigran'))).toBe(false);
      expect(haken(brettEintragEl('ohne'))).toBe(false);
      // Kopfschrift (REQ-151) gehört nicht zum Standard-Aussehen
      expect(within(fenster()!).queryByText('Kopfschrift')).toBeNull();
      expect(q<HTMLElement>('[data-haken]', brettEintragEl('schlicht')!)!.style.backgroundColor).toBe(rubrikFarbe('primaer'));
      expect(within(fenster()!).queryByText('Eigenes Bild')).toBeNull();
      expect(q('[data-standard-wand="eigenes-bild"]')).toBeNull();
    });
  });

  describe('AK-3 Antippen übernimmt sofort und dauerhaft', () => {
    it('[REQ-148/AK-3] Filigran: Haken wechselt, gespeichert, nach Zurück „Helles Holz · Filigran ›“, auch nach Neustart', async () => {
      const repo = await profil();
      await oeffneBibliothek();
      await tippe(brettEintragEl('filigran'));
      expect(haken(brettEintragEl('filigran'))).toBe(true);
      expect(haken(brettEintragEl('schlicht'))).toBe(false);
      expect(haken(wandEintrag('helles-holz'))).toBe(true);
      await vi.waitFor(async () => expect(await repo.lesen('bibliothekStandardBrett')).toBe('filigran'), W);
      expect(q('[data-aussehen-sichern], [data-sichern]', fenster()!)).toBeNull();
      await tippe(q('[data-regalbretter-zurueck] button', fenster()!) ?? q('[data-regalbretter-zurueck]', fenster()!));
      expect(fensterTitel()).toBe('Regalbretter');
      expect(wertRechts('bibliothek')).toBe('Helles Holz · Filigran ›');
      cleanup();
      await profil(repo);
      await oeffneRegalbretter();
      expect(wertRechts('bibliothek')).toBe('Helles Holz · Filigran ›');
      await tippe(q('[data-regalbretter-zeile="bibliothek"]', fenster()!));
      expect(haken(brettEintragEl('filigran'))).toBe(true);
    });

    it('[REQ-148/AK-3] ganze Kette mit dem Standardspeicher der App: Wahl bleibt nach Neustart (Module neu geladen)', async () => {
      const w = await app();
      await profil(w.einst as InMemoryEinstellungRepository);
      await oeffneBibliothek();
      await tippe(brettEintragEl('filigran'));
      await warte(40);
      cleanup();
      const w2 = await app();
      await profil(w2.einst as InMemoryEinstellungRepository);
      await oeffneRegalbretter();
      expect(wertRechts('bibliothek')).toBe('Helles Holz · Filigran ›');
    });
  });

  describe('AK-4 Neue Bibliotheken übernehmen den Standard, bestehende nicht', () => {
    it('[REQ-148/AK-4] „Neue Bibliothek“ im Bibliotheksmenü: Helles Holz + Filigran; „Zuhause“ bleibt Schlicht', async () => {
      const w = await app();
      const zuhause: Liste = { id: crypto.randomUUID(), art: 'bibliothek', name: 'Zuhause' };
      await w.listen.listeSpeichern(zuhause);
      const r: Regal = { listeId: zuhause.id, einstellungen: { brettabstandCm: 30, wand: 'helles-holz', brett: 'schlicht' }, bretter: [{ id: 'b1', name: '', gesperrt: false }], objekte: [] };
      await w.regale.regalSpeichern(r);
      await w.einst.speichern('bibliothekZuletzt', zuhause.id);
      // im Profil danach „Filigran“ wählen
      await profil(w.einst as InMemoryEinstellungRepository);
      await oeffneBibliothek();
      await tippe(brettEintragEl('filigran'));
      await warte(40);
      cleanup();
      await zeigeRegal(w.Regal);
      expect(varianteImRegal()).toEqual(['schlicht']);
      await tippe(q('[data-regal-titel]'));
      await tippe(q('[data-bibliothek-neu]'));
      await warte(80);
      const neu = (await w.listen.listen()).find((l) => l.art === 'bibliothek' && l.id !== zuhause.id)!;
      expect(neu).toBeTruthy();
      const rn = (await w.regale.regal(neu.id))!;
      expect(rn.einstellungen.wand).toBe('helles-holz');
      expect(rn.einstellungen.brett).toBe('filigran');
      // die neue Bibliothek ist geöffnet (ggf. mit Namensfeld, REQ-133) und zeigt „Filigran“
      await vi.waitFor(() => expect(varianteImRegal().length > 0 && varianteImRegal().every((v) => v === 'filigran')).toBe(true), W);
      expect(q('[data-wand]')).toHaveAttribute('data-wand', 'helles-holz');
      expect((await w.regale.regal(zuhause.id))!.einstellungen.brett).toBe('schlicht');
    });

    it('[REQ-148/AK-4] alle Wege zum Anlegen: `neueBibliothekAusstatten` legt das Regal mit dem Standard an, vorhandenes bleibt', async () => {
      const einst = new InMemoryEinstellungRepository();
      const regale = new InMemoryRegalRepository();
      await einst.speichern('bibliothekStandardBrett', 'filigran');
      await neueBibliothekAusstatten('neu', regale, einst);
      expect((await regale.regal('neu'))!.einstellungen).toMatchObject({ wand: 'helles-holz', brett: 'filigran' });
      await einst.speichern('bibliothekStandardBrett', 'schlicht');
      await neueBibliothekAusstatten('neu', regale, einst);
      expect((await regale.regal('neu'))!.einstellungen.brett).toBe('filigran');
    });

    it('[REQ-148/AK-4] bestehende Bibliothek behält ihr Aussehen, wenn sich der Standard danach ändert', async () => {
      const w = await app();
      await w.einst.speichern('bibliothekStandardBrett', 'filigran');
      await zeigeRegal(w.Regal); // legt die Sammelbibliothek „Alle Bücher“ mit Filigran an (seit 0.17.2, REQ-162)
      expect(varianteImRegal().every((v) => v === 'filigran')).toBe(true);
      cleanup();
      await w.einst.speichern('bibliothekStandardBrett', 'schlicht');
      const w2 = await app();
      await zeigeRegal(w2.Regal);
      expect(varianteImRegal().every((v) => v === 'filigran')).toBe(true);
    });
  });

  describe('AK-5 Automatisch angelegte erste Bibliothek', () => {
    // Seit 0.17.2 ist die automatisch angelegte erste Bibliothek die Sammelbibliothek „Alle Bücher“ (REQ-131, REQ-162).
    it('[REQ-148/AK-5] keine Bibliothek, Profil „Filigran“: „Alle Bücher“ zeigt Helles Holz und Filigran', async () => {
      const w = await app();
      await profil(w.einst as InMemoryEinstellungRepository);
      await oeffneBibliothek();
      await tippe(brettEintragEl('filigran'));
      await warte(40);
      cleanup();
      await zeigeRegal(w.Regal);
      expect(norm(q('[data-regal-name]')?.textContent)).toBe('Alle Bücher');
      expect(q('[data-wand]')).toHaveAttribute('data-wand', 'helles-holz');
      expect(varianteImRegal().length).toBeGreaterThan(0);
      expect(varianteImRegal().every((v) => v === 'filigran')).toBe(true);
      const meine = (await w.listen.listen()).find((l) => l.art === 'bibliothek')!;
      expect((await w.regale.regal(meine.id))!.einstellungen.brett).toBe('filigran');
    });
  });

  describe('AK-6 Unabhängig vom Bücherziel', () => {
    it('[REQ-148/AK-6] „Filigran“ unter „Bibliothek“: „Bücherziel“ zeigt weiterhin „Schlicht ›“, Jahresziel-Kachel „Schlicht“', async () => {
      const repo = new InMemoryEinstellungRepository();
      await repo.speichern('regalBuecherziel', 'schlicht');
      await profil(repo);
      await oeffneBibliothek();
      await tippe(brettEintragEl('filigran'));
      await tippe(q('[data-regalbretter-zurueck] button', fenster()!) ?? q('[data-regalbretter-zurueck]', fenster()!));
      expect(wertRechts('buecherziel')).toBe('Schlicht ›');
      expect(wertRechts('bibliothek')).toBe('Helles Holz · Filigran ›');
      expect(await repo.lesen('regalBuecherziel')).toBe('schlicht');
      cleanup();
      expect(await startseite(repo)).toBe('schlicht');
    });

    it('[REQ-148/AK-6] umgekehrt: Bücherziel „Filigran“ ändert den Bibliotheks-Standard nicht', async () => {
      const repo = await profil();
      await oeffneBuecherziel();
      await tippe(variante('filigran'));
      await tippe(q('[data-buecherziel-zurueck] button', fenster()!) ?? q('[data-buecherziel-zurueck]', fenster()!));
      expect(wertRechts('bibliothek')).toBe('Helles Holz · Schlicht ›');
      expect(await repo.lesen('bibliothekStandardBrett')).toBeUndefined();
    });
  });

  describe('AK-7 Schließen und Zurück', () => {
    it('[REQ-148/AK-7] Zurück-Pfeil: Fenster „Regalbretter“, „Filigran“ bleibt aktiv', async () => {
      const repo = await profil();
      await oeffneBibliothek();
      await tippe(brettEintragEl('filigran'));
      await tippe(q('[data-regalbretter-zurueck] button', fenster()!) ?? q('[data-regalbretter-zurueck]', fenster()!));
      expect(fenster()).not.toBeNull();
      expect(fensterTitel()).toBe('Regalbretter');
      expect(fenster()!.getAttribute('data-stufe')).toBe('regalbretter');
      await tippe(q('[data-regalbretter-zeile="bibliothek"]', fenster()!));
      expect(haken(brettEintragEl('filigran'))).toBe(true);
      expect(await repo.lesen('bibliothekStandardBrett')).toBe('filigran');
    });

    it('[REQ-148/AK-7] X schließt beide Fenster: Seite „Profil“, „Filigran“ bleibt aktiv', async () => {
      const repo = await profil();
      await oeffneBibliothek();
      await tippe(brettEintragEl('filigran'));
      await tippe(within(fenster()!).getByRole('button', { name: 'Schließen' }));
      await warte(40);
      expect(fenster()).toBeNull();
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(zeile()).not.toBeNull();
      expect(await repo.lesen('bibliothekStandardBrett')).toBe('filigran');
      await oeffneRegalbretter();
      expect(wertRechts('bibliothek')).toBe('Helles Holz · Filigran ›');
    });

    it('[REQ-148/AK-7] Android-Zurück auf der Stufe „Bibliothek“ führt zu „Regalbretter“', async () => {
      await profil();
      await oeffneBibliothek();
      await act(async () => {
        window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
        await new Promise((r) => setTimeout(r, 40));
      });
      expect(fenster()).not.toBeNull();
      expect(fensterTitel()).toBe('Regalbretter');
    });
  });
});
