/**
 * Akzeptanztests REQ-125 – Profil: Zeile „Regalbretter“, Fenster „Regalbretter“ (Bibliothek, Bücherziel) und
 * Varianten „Schlicht“/„Filigran“. Abgeleitet aus dem REQ-Text (Sprint 14, Paket C).
 * Schnittstellen laut Entwickler: [data-profil-zeile="regalbretter"], Fenster [data-fenster-regalbretter][data-stufe]
 * (role=dialog), [data-fenster-buecherziel], [data-regalbretter-zeile=bibliothek|buecherziel], [data-buecherziel-anzeige],
 * [data-regal-variante][data-aktiv], [data-regal-vorschau], [data-buecherziel-zurueck],
 * [data-regalbretter-schliessen], [data-ziehgriff]. Speicher: EinstellungRepository (ADR-0002).
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import StartAnsicht from '@/start/StartAnsicht';
import {
  InMemoryAnsichtRepository,
  InMemoryEinstellungRepository,
  InMemoryListenRepository,
  InMemoryProfilRepository,
  InMemoryZitatRepository,
} from '@/storage';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import { InMemoryImageStore } from '@/storage/InMemoryImageStore';
import { rubrikFarbe } from '@/theme';
import { holzFarben } from '@/theme/farben';
import ProfilAnsicht from '@/views/ProfilAnsicht';
import { APP_VERSION } from '@/plattform/version';

/** Laufende Version gilt als gesehen: sonst läge das Update-Fenster (REQ-165, dort geprüft) über der App. */
function gesehen<R extends { speichern(k: 'zuletztGeseheneVersion', w: string): Promise<void> }>(repo: R): R {
  void repo.speichern('zuletztGeseheneVersion', APP_VERSION);
  return repo;
}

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

async function profil(repo = gesehen(new InMemoryEinstellungRepository())) {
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

describe('REQ-125 Profil › Regalbretter', () => {
  describe('AK-1 Zeile „Regalbretter“ zwischen „Hintergrundbild“ und „Charakterkarten“', () => {
    it('[REQ-125/AK-1] Karte „App“: Design, Hintergrundbild, Regalbretter, Charakterkarten, Buchschatten, Logo, Autorennamen, Versionsinfo; „Regalbretter“ mit Pfeil, ohne Wert, gestaltet wie „Design“', async () => {
      await profil();
      const karte = q('[data-profil-karte]')!;
      const namen = (Array.from(karte.children) as HTMLElement[]).map((z) => norm(q('[data-zeile-bezeichnung]', z)?.textContent ?? z.textContent).split(' ')[0]);
      expect(namen).toEqual(['Design', 'Hintergrundbild', 'Regalbretter', 'Charakterkarten', 'Buchschatten', 'Deine', 'Logo', 'Autorennamen', 'Versionsinfo']);
      const z = zeile()!;
      expect(z.previousElementSibling).toBe(q('[data-profil-zeile="hintergrundbild"]'));
      expect(z.nextElementSibling).toBe(q('[data-profil-zeile="charakterkarten"]')); // 0.18.8 (REQ-195)
      expect(norm(q('[data-zeile-bezeichnung]', z)?.textContent)).toBe('Regalbretter');
      expect(q('[data-zeile-pfeil]', z)).not.toBeNull();
      expect(norm(z.textContent).replace(/\s/g, '')).toBe('Regalbretter›');
      expect(norm(q('[data-zeile-wert]', z)?.textContent ?? '')).toBe('');
      const design = q('[data-profil-zeile="design"]')!;
      expect(z.style.cssText).toBe(design.style.cssText);
      expect(q<HTMLElement>('[data-zeile-bezeichnung]', z)!.style.cssText).toBe(q<HTMLElement>('[data-zeile-bezeichnung]', design)!.style.cssText);
    });
  });

  describe('AK-2 Fenster „Regalbretter“', () => {
    it('[REQ-125/AK-2] Blatt mit Ziehgriff, Titel „Regalbretter“, X; Zeilen Bibliothek, Bücherziel; „Schlicht ›“ bzw. „Helles Holz · Schlicht ›“', async () => {
      await profil();
      await oeffneRegalbretter();
      const f = fenster()!;
      expect(f.getAttribute('role')).toBe('dialog');
      expect(q('[data-ziehgriff]', f)).not.toBeNull();
      expect(titel()).toBe('Regalbretter');
      expect(within(f).getByRole('button', { name: 'Schließen' })).toBeInTheDocument();
      expect(zeilenNamen()).toEqual(['Bibliothek', 'Bücherziel']);
      expect(wertRechts('buecherziel')).toBe('Schlicht ›');
      expect(wertRechts('bibliothek')).toBe('Helles Holz · Schlicht ›');
    });
  });

  describe('AK-3 „Bibliothek“ öffnet das Fenster „Bibliothek“', () => {
    it('[REQ-125/AK-3] Antippen öffnet das Fenster „Bibliothek“ (REQ-148), kein Hinweis „noch nicht umgesetzt“, Bücherziel unverändert', async () => {
      const repo = await profil();
      await oeffneRegalbretter();
      await tippe(q('[data-regalbretter-zeile="bibliothek"]', fenster()!));
      const fensterTitel = () => norm(within(fenster()!).getAllByRole('heading')[0]?.textContent);
      await vi.waitFor(() => expect(fensterTitel()).toBe('Bibliothek'), W);
      expect(q('[data-standard-aussehen]')).not.toBeNull();
      expect(screen.queryByText('Diese Funktion ist noch nicht umgesetzt')).toBeNull();
      await warte(200);
      expect(screen.queryByText('Diese Funktion ist noch nicht umgesetzt')).toBeNull();
      expect(await repo.lesen('regalBuecherziel')).toBeUndefined();
      await tippe(q('[data-regalbretter-zurueck] button', fenster()!) ?? q('[data-regalbretter-zurueck]', fenster()!));
      expect(titel()).toBe('Regalbretter');
      expect(wertRechts('buecherziel')).toBe('Schlicht ›');
    });
  });

  describe('AK-4 Fenster „Bücherziel“ mit Varianten', () => {
    it('[REQ-125/AK-4] Schlicht, Filigran, Ohne Halterung untereinander, je Vorschau links und Name rechts; Haken in „Primär“ an „Schlicht“', async () => {
      await profil();
      await oeffneBuecherziel();
      expect(titel()).toBe('Bücherziel');
      expect(within(fenster()!).getByRole('button', { name: 'Schließen' })).toBeInTheDocument();
      expect(q('[data-buecherziel-zurueck]', fenster()!)).not.toBeNull();
      expect(varianten().map((v) => v.getAttribute('data-regal-variante'))).toEqual(['schlicht', 'filigran', 'ohne']);
      for (const [id, name] of [
        ['schlicht', 'Schlicht'],
        ['filigran', 'Filigran'],
        ['ohne', 'Ohne Halterung'],
      ]) {
        const v = variante(id);
        const vorschau = q('[data-regal-vorschau]', v)!;
        expect(vorschau, `Vorschau ${id}`).not.toBeNull();
        expect(q('[data-regal-brett]', vorschau)).not.toBeNull();
        expect(qa('[data-regal-buch]', vorschau).length).toBeGreaterThan(1);
        const n = within(v).getByText(name);
        expect(vorschau.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      }
      expect(hatHaken('schlicht')).toBe(true);
      expect(hatHaken('filigran')).toBe(false);
      expect(hatHaken('ohne')).toBe(false);
      expect(q<HTMLElement>('[data-haken]', variante('schlicht'))!.style.backgroundColor).toBe(rubrikFarbe('primaer'));
    });
  });

  describe('AK-5 Antippen übernimmt sofort und dauerhaft', () => {
    it('[REQ-125/AK-5] „Filigran“ antippen: Haken wechselt, gespeichert; nach Zurück „Filigran ›“; Kachel in „Filigran“, auch nach Neustart', async () => {
      const repo = await profil();
      await oeffneBuecherziel();
      await tippe(variante('filigran'));
      expect(hatHaken('filigran')).toBe(true);
      expect(hatHaken('schlicht')).toBe(false);
      await vi.waitFor(async () => expect(await repo.lesen('regalBuecherziel')).toBe('filigran'), W);
      await tippe(q('[data-buecherziel-zurueck] button', fenster()!) ?? q('[data-buecherziel-zurueck]', fenster()!));
      expect(fenster()!.getAttribute('data-stufe')).toBe('regalbretter');
      expect(wertRechts('buecherziel')).toBe('Filigran ›');
      cleanup();
      expect(await startseite(repo)).toBe('filigran');
      cleanup();
      // „Neustart“: neues Profil mit demselben Speicher zeigt die Wahl
      await profil(repo);
      await oeffneRegalbretter();
      expect(wertRechts('buecherziel')).toBe('Filigran ›');
      cleanup();
      expect(await startseite(repo)).toBe('filigran');
    });

    it('[REQ-125/AK-5] ganze App: Wahl im Profil wirkt ohne Neustart auf die Kachel und bleibt nach Neustart (Standardspeicher)', async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date(2026, 10, 30, 12));
      vi.resetModules();
      const quelle = await import('@/buecher/buchQuelle');
      await (await quelle.standardRepository()).save({ id: 'r125', titel: 'A', status: 'gelesen', beendetAm: '2026-03-03' });
      const st = (await import('@/storage')) as typeof import('@/storage');
      const repo = gesehen(new st.InMemoryEinstellungRepository());
      const App = (await import('@/App')).default as unknown as ComponentType<Record<string, unknown>>;
      const nav = () => screen.getByRole('navigation', { name: 'Hauptnavigation' });
      const regalVariante = async () => {
        await tippe(within(nav()).getByRole('button', { name: 'Start' }));
        return vi.waitFor(() => {
          const r = q('[data-start-jahresziel] [data-regal]');
          expect(r).not.toBeNull();
          return r!.getAttribute('data-variante');
        }, W);
      };
      render(<App einstellungRepository={repo} />);
      await vi.waitFor(() => expect(nav()).toBeInTheDocument(), W);
      expect(await regalVariante()).toBe('schlicht');
      await tippe(within(nav()).getByRole('button', { name: 'Profil' }));
      await vi.waitFor(() => expect(zeile()).not.toBeNull(), W);
      await oeffneBuecherziel();
      await tippe(variante('filigran'));
      await tippe(within(fenster()!).getByRole('button', { name: 'Schließen' }));
      await vi.waitFor(async () => expect(await regalVariante()).toBe('filigran'), W);
      cleanup();
      render(<App einstellungRepository={repo} />);
      await vi.waitFor(() => expect(nav()).toBeInTheDocument(), W);
      await vi.waitFor(async () => expect(await regalVariante()).toBe('filigran'), W);
    });

    it('[REQ-125/AK-5] aktive Variante erneut antippen: bleibt aktiv, Wahl unverändert', async () => {
      const repo = await profil();
      await oeffneBuecherziel();
      await tippe(variante('schlicht'));
      expect(hatHaken('schlicht')).toBe(true);
      expect(await repo.lesen('regalBuecherziel')).not.toBe('filigran');
    });
  });

  describe('AK-6 Schließen und Zurück', () => {
    it('[REQ-125/AK-6] Zurück-Pfeil: Fenster „Regalbretter“, „Filigran“ bleibt aktiv', async () => {
      const repo = await profil();
      await oeffneBuecherziel();
      await tippe(variante('filigran'));
      await tippe(q('[data-buecherziel-zurueck] button', fenster()!) ?? q('[data-buecherziel-zurueck]', fenster()!));
      expect(fenster()).not.toBeNull();
      expect(titel()).toBe('Regalbretter');
      expect(wertRechts('buecherziel')).toBe('Filigran ›');
      await tippe(q('[data-regalbretter-zeile="buecherziel"]', fenster()!));
      expect(hatHaken('filigran')).toBe(true);
      expect(await repo.lesen('regalBuecherziel')).toBe('filigran');
    });

    it('[REQ-125/AK-6] X im Fenster „Bücherziel“ schließt beide Fenster: Seite „Profil“, „Filigran“ bleibt aktiv', async () => {
      const repo = await profil();
      await oeffneBuecherziel();
      await tippe(variante('filigran'));
      await tippe(within(fenster()!).getByRole('button', { name: 'Schließen' }));
      await warte(40);
      expect(fenster()).toBeNull();
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(zeile()).not.toBeNull();
      expect(await repo.lesen('regalBuecherziel')).toBe('filigran');
      await oeffneRegalbretter();
      expect(titel()).toBe('Regalbretter');
      expect(wertRechts('buecherziel')).toBe('Filigran ›');
    });
  });

  describe('AK-7 Bestandteile der Varianten', () => {
    it('[REQ-125/AK-7] „Schlicht“: Brett, zwei Winkel mit Strebe; „Filigran“: Brett, verschnörkelte Winkel mit Zierkugel; Farbrollen aus REQ-124', async () => {
      await profil();
      await oeffneBuecherziel();
      const s = q('[data-regal-vorschau="schlicht"]', fenster()!)!;
      const f = q('[data-regal-vorschau="filigran"]', fenster()!)!;
      for (const v of [s, f]) expect(q('[data-regal-brett]', v)).not.toBeNull();
      const ws = qa('[data-regal-winkel]', s);
      expect(ws).toHaveLength(2);
      for (const w of ws) {
        expect(w.getAttribute('data-regal-winkel')).toBe('schlicht');
        expect(q('[data-regal-strebe]', w)).not.toBeNull();
        expect(q('[data-regal-zierkugel]', w)).toBeNull();
      }
      const wf = qa('[data-regal-winkel]', f);
      expect(wf).toHaveLength(2);
      for (const w of wf) {
        expect(w.getAttribute('data-regal-winkel')).toBe('filigran');
        expect(q('[data-regal-zierkugel]', w)).not.toBeNull();
        expect(qa('[data-regal-ranke]', w).length).toBeGreaterThanOrEqual(2);
      }
      // Farbrollen
      const farben = (r: HTMLElement) =>
        qa('[data-holz], [data-holz] *, [data-eisen] *', r)
          .flatMap((e) => [e.getAttribute('fill'), e.getAttribute('stroke')])
          .filter((v): v is string => !!v && v !== 'none')
          .map((v) => v.toLowerCase());
      const erlaubt = Object.values(holzFarben).map((r) => r.wert.toLowerCase());
      for (const v of [s, f]) {
        const fs = farben(v);
        expect(fs.length).toBeGreaterThan(0);
        for (const c of fs) expect(erlaubt).toContain(c);
        expect(fs).toContain(holzFarben.eisen.wert.toLowerCase());
        expect(fs).toContain(holzFarben.brett.wert.toLowerCase());
      }
      // unterschiedlich dargestellt
      expect(q('[data-regal-winkel]', s)!.innerHTML).not.toBe(q('[data-regal-winkel]', f)!.innerHTML);
      // „Ohne Halterung“ (REQ-153): Brett ohne Winkel, Streben, Ranken, Zierkugel
      const o = q('[data-regal-vorschau="ohne"]', fenster()!)!;
      expect(o).not.toBeNull();
      expect(q('[data-regal-brett]', o)).not.toBeNull();
      expect(qa('[data-regal-winkel], [data-regal-strebe], [data-regal-ranke], [data-regal-zierkugel]', o)).toHaveLength(0);
      const fo = farben(o);
      expect(fo.length).toBeGreaterThan(0);
      for (const c of fo) expect(erlaubt).toContain(c);
      expect(fo).toContain(holzFarben.brett.wert.toLowerCase());
    });

    it('[REQ-125/AK-7] auch auf der Kachel: „Schlicht“ mit Strebe, „Filigran“ mit Zierkugel', async () => {
      const repo = gesehen(new InMemoryEinstellungRepository());
      expect(await startseite(repo)).toBe('schlicht');
      expect(qa('[data-start-jahresziel] [data-regal-strebe]').length).toBe(2);
      cleanup();
      await repo.speichern('regalBuecherziel', 'filigran');
      expect(await startseite(repo)).toBe('filigran');
      expect(qa('[data-start-jahresziel] [data-regal-zierkugel]').length).toBe(2);
      expect(qa('[data-start-jahresziel] [data-regal-strebe]').length).toBe(0);
    });
  });
});
