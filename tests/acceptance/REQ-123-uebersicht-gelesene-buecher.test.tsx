/**
 * Akzeptanztests REQ-123 – Übersicht „Gelesen <Jahr>“: im laufenden Jahr beendete Bücher, geöffnet über die
 * Jahresziel-Kachel. Abgeleitet aus dem REQ-Text (Sprint 14, Paket C).
 * Schnittstellen laut Entwickler: Kachel [data-start-jahresziel], Übersicht [data-gelesen-uebersicht][data-sortierung],
 * [data-gelesen-titel], [data-beendet-am], [data-sortierknopf], [data-buecherzahl], [data-suchfeld], Zurück-Pfeil
 * button[aria-label="Zurück"]. Startseite mit In-Memory-Repositories und fester Uhr (30.11.2026).
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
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

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));
afterEach(cleanup);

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
const buch = (titel: string, f: Partial<Buch> = {}): Buch => ({ id: crypto.randomUUID(), titel, nachname: 'Autorin', status: 'gelesen', ...f });

async function start(o: { buecher?: Buch[]; ziel?: number; ansicht?: InMemoryAnsichtRepository } = {}) {
  const repo = new InMemoryBookRepository();
  for (const b of o.buecher ?? []) await repo.save(b);
  const profil = new InMemoryProfilRepository();
  if (o.ziel !== undefined) await profil.jahreszielSpeichern(2026, o.ziel);
  render(
    <StartAnsicht
      repository={repo}
      bildspeicher={new InMemoryImageStore()}
      listenRepository={new InMemoryListenRepository()}
      zitatRepository={new InMemoryZitatRepository()}
      profilRepository={profil}
      einstellungRepository={new InMemoryEinstellungRepository()}
      ansichtRepository={o.ansicht ?? new InMemoryAnsichtRepository()}
      jetzt={() => new Date(2026, 10, 30, 14, 5)}
    />,
  );
  await vi.waitFor(() => expect(q('[data-jahresziel-text]')).not.toBeNull(), W);
  await warte(40);
  return { repo, profil };
}
const kachelText = () => norm(q('[data-jahresziel-text]')?.textContent);
/** Kachel außerhalb des Regals antippen (Titel). */
async function kachelAntippen() {
  await tippe(q('[data-jahresziel-text]'));
  await warte(40);
}
const uebersicht = () => q('[data-gelesen-uebersicht]');
/** Titel der Bücher in Anzeigereihenfolge (Raster oder Liste). */
const titel = () => qa('[data-gelesen-uebersicht] [data-buecher] > li').map((li) => norm(q('[data-buchtitel]', li)?.textContent ?? li.textContent));
const anzahl = () => norm(q('[data-gelesen-uebersicht] [data-buecherzahl]')?.textContent);
async function ansicht(art: 'raster' | 'liste') {
  await tippe(within(uebersicht()!).getByRole('button', { name: art === 'raster' ? 'Rasteransicht' : 'Listenansicht' }));
  await warte();
}

describe('REQ-123 Übersicht „Gelesen <Jahr>“', () => {
  describe('AK-1 Kachel mit Ziel öffnet die Übersicht', () => {
    it('[REQ-123/AK-1] Ziel 20: Überschrift „Gelesen 2026“ ohne Stift; Suchfeld, Anzahl, Sortierknopf, Raster/Liste; kein Plus, keine Filterleiste', async () => {
      await start({ ziel: 20, buecher: [buch('A', { beendetAm: '2026-02-03' })] });
      await kachelAntippen();
      const u = uebersicht();
      expect(u, 'Übersicht').not.toBeNull();
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(q('[data-startseite]')).toBeNull();
      const h = q('[data-gelesen-titel]', u!)!;
      expect(norm(h.textContent)).toBe('Gelesen 2026');
      expect(within(u!).getByRole('heading', { name: 'Gelesen 2026' })).toBe(h);
      // kein Stift (Bearbeiten)
      expect(within(u!).queryByRole('button', { name: /bearbeiten|umbenennen|stift/i })).toBeNull();
      expect(q('[data-stift], [data-listenname-bearbeiten]', u!)).toBeNull();
      expect(q('[data-suchfeld]', u!)).not.toBeNull();
      expect(anzahl()).toBe('1 Buch');
      expect(q('[data-sortierknopf]', u!)).not.toBeNull();
      expect(within(u!).getByRole('button', { name: 'Rasteransicht' })).toBeInTheDocument();
      expect(within(u!).getByRole('button', { name: 'Listenansicht' })).toBeInTheDocument();
      expect(within(u!).queryByRole('button', { name: 'Buch hinzufügen' })).toBeNull();
      expect(within(u!).queryByRole('group', { name: 'Filter' })).toBeNull();
      expect(q('[data-filter]', u!)).toBeNull();
      expect(within(u!).getByRole('button', { name: 'Zurück' })).toBeInTheDocument();
    });

    it('[REQ-123/AK-1] Raster zeigt drei Bücher nebeneinander; Umschalten Raster/Liste wirkt', async () => {
      await start({ ziel: 20, buecher: [buch('A', { beendetAm: '2026-02-03' }), buch('B', { beendetAm: '2026-03-03' })] });
      await kachelAntippen();
      await ansicht('raster');
      expect(q('[data-gelesen-uebersicht] [data-raster-spalten]')!.getAttribute('data-raster-spalten')).toBe('3');
      expect(qa('[data-gelesen-uebersicht] [data-rastereintrag]')).toHaveLength(2);
      await ansicht('liste');
      expect(qa('[data-gelesen-uebersicht] [data-rastereintrag]')).toHaveLength(0);
      expect(qa('[data-gelesen-uebersicht] [data-listenkarte]')).toHaveLength(2);
    });

    it('[REQ-123/AK-1] Ziel 20, aber kein Buch beendet: Übersicht öffnet leer mit „0 Bücher“', async () => {
      await start({ ziel: 20, buecher: [buch('Offen', { status: 'am_lesen' })] });
      await kachelAntippen();
      expect(uebersicht()).not.toBeNull();
      expect(anzahl()).toBe('0 Bücher');
      expect(titel()).toEqual([]);
    });
  });

  describe('AK-2 Kachel ohne Ziel öffnet weiterhin das Blatt', () => {
    it('[REQ-123/AK-2] kein Ziel (mit im Jahr beendetem Buch): Blatt „Jahresziel festlegen“, nicht die Übersicht', async () => {
      await start({ buecher: [buch('A', { beendetAm: '2026-02-03' })] });
      expect(kachelText()).toBe('Jahresziel festlegen');
      await kachelAntippen();
      expect(uebersicht()).toBeNull();
      const d = screen.getByRole('dialog');
      expect(q('input', d)).not.toBeNull();
      expect(within(d).getByRole('button', { name: 'Sichern' })).toBeInTheDocument();
    });

    it('[REQ-123/AK-2] kein Ziel, kein Buch: Blatt, keine Übersicht', async () => {
      await start();
      await kachelAntippen();
      expect(uebersicht()).toBeNull();
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });
  });

  describe('AK-3 Inhalt wie die Zählung der Kachel', () => {
    const A = buch('Buch A', { beendetAm: '2026-02-03', sitzungen: [{ zeitpunkt: new Date(2026, 1, 3, 20).toISOString(), seite: 100 }] });
    const B = buch('Buch B', { beendetAm: '2026-11-10' }); // nachgetragen (keine Sitzungen)
    const C = buch('Buch C', { beendetAm: '2025-12-28' });
    const D = buch('Buch D', { status: 'am_lesen' });

    it('[REQ-123/AK-3] genau A und B, Anzahl 2, Kachel „2 von 20 Büchern in 2026“', async () => {
      await start({ ziel: 20, buecher: [A, B, C, D] });
      expect(kachelText()).toBe('2 von 20 Büchern in 2026');
      await kachelAntippen();
      expect([...titel()].sort()).toEqual(['Buch A', 'Buch B']);
      expect(anzahl()).toBe('2 Bücher');
    });

    it('[REQ-123/AK-3] Grenzen und Status: 01.01. und 31.12.2026 zählen; 2027, „abgebrochen“/„am lesen“ mit Datum und „gelesen“ ohne Datum nicht', async () => {
      await start({
        ziel: 5,
        buecher: [
          buch('Neujahr', { beendetAm: '2026-01-01' }),
          buch('Silvester', { beendetAm: '2026-12-31' }),
          buch('Folgejahr', { beendetAm: '2027-01-01' }),
          buch('Abgebrochen', { status: 'abgebrochen', beendetAm: '2026-05-05' }),
          buch('AmLesen', { status: 'am_lesen', beendetAm: '2026-05-05' }),
          buch('Wunsch', { status: 'wunschliste', beendetAm: '2026-05-05' }),
          buch('OhneDatum'),
        ],
      });
      expect(kachelText()).toBe('2 von 5 Büchern in 2026');
      await kachelAntippen();
      expect([...titel()].sort()).toEqual(['Neujahr', 'Silvester']);
      expect(anzahl()).toBe('2 Bücher');
    });
  });

  describe('AK-4 Sortierung', () => {
    const daten = () => [
      buch('Zeta', { beendetAm: '2026-06-05' }),
      buch('Beta', { beendetAm: '2026-06-05' }),
      buch('Alpha', { beendetAm: '2026-03-01' }),
    ];

    it('[REQ-123/AK-4] voreingestellt „Zuletzt beendet“: Beta, Zeta, Alpha; A–Z: Alpha, Beta, Zeta; erneut geöffnet wieder Beta, Zeta, Alpha', async () => {
      await start({ ziel: 20, buecher: daten() });
      await kachelAntippen();
      const knopf = () => q('[data-gelesen-uebersicht] [data-sortierknopf]')!;
      expect(norm(knopf().textContent)).toBe('Zuletzt beendet');
      expect(titel()).toEqual(['Beta', 'Zeta', 'Alpha']);
      await tippe(knopf());
      expect(norm(knopf().textContent)).toBe('A–Z');
      expect(titel()).toEqual(['Alpha', 'Beta', 'Zeta']);
      // zurück zur Startseite, erneut öffnen
      await tippe(within(uebersicht()!).getByRole('button', { name: 'Zurück' }));
      await warte(40);
      expect(uebersicht()).toBeNull();
      await kachelAntippen();
      expect(norm(knopf().textContent)).toBe('Zuletzt beendet');
      expect(titel()).toEqual(['Beta', 'Zeta', 'Alpha']);
    });

    it('[REQ-123/AK-4] gilt in Raster und Liste; zweimal umschalten führt zurück zu „Zuletzt beendet“', async () => {
      await start({ ziel: 20, buecher: daten() });
      await kachelAntippen();
      await ansicht('liste');
      expect(titel()).toEqual(['Beta', 'Zeta', 'Alpha']);
      await ansicht('raster');
      expect(titel()).toEqual(['Beta', 'Zeta', 'Alpha']);
      const knopf = q('[data-gelesen-uebersicht] [data-sortierknopf]')!;
      await tippe(knopf);
      await tippe(knopf);
      expect(titel()).toEqual(['Beta', 'Zeta', 'Alpha']);
    });

    it('[REQ-123/AK-4] „Zuletzt beendet“ vergleicht das Datum, nicht die Eingabereihenfolge (Jahreswechsel der Monate, Tag zweistellig)', async () => {
      await start({
        ziel: 20,
        buecher: [buch('Januar', { beendetAm: '2026-01-31' }), buch('Dezember', { beendetAm: '2026-12-01' }), buch('Oktober', { beendetAm: '2026-10-09' }), buch('Oktober spät', { beendetAm: '2026-10-10' })],
      });
      await kachelAntippen();
      expect(titel()).toEqual(['Dezember', 'Oktober spät', 'Oktober', 'Januar']);
    });
  });

  describe('AK-5 Abschlussdatum bei jedem Buch', () => {
    it('[REQ-123/AK-5] Datum in Raster und Liste im selben Format wie die Zeile „Beendet am“ der Buchdetails', async () => {
      const b = buch('Novemberbuch', { beendetAm: '2026-11-10' });
      await start({ ziel: 20, buecher: [b, buch('Märzbuch', { beendetAm: '2026-03-02' })] });
      await kachelAntippen();
      await ansicht('raster');
      const imRaster = norm(q(`[data-rastereintrag="${b.id}"] [data-beendet-am]`)?.textContent);
      expect(qa('[data-gelesen-uebersicht] [data-rastereintrag]').every((li) => norm(q('[data-beendet-am]', li)?.textContent) !== '')).toBe(true);
      await ansicht('liste');
      const inListe = norm(q(`[data-listenkarte="${b.id}"] [data-beendet-am]`)?.textContent);
      expect(qa('[data-gelesen-uebersicht] [data-listenkarte]').every((li) => norm(q('[data-beendet-am]', li)?.textContent) !== '')).toBe(true);
      // Buchdetails: Reiter „Details“, Zeile „Beendet am“
      await tippe(q(`[data-listenkarte="${b.id}"]`));
      const d = await screen.findByRole('region', { name: 'Buchdetails' }, W);
      await tippe(q('[data-reiter="details"]', d));
      const zeile = await vi.waitFor(() => {
        const z = q('[data-ausgabe-zeile="beendet"]', d);
        expect(z).not.toBeNull();
        return z!;
      }, W);
      const inDetails = norm(q('[data-zeile-wert]', zeile)?.textContent);
      expect(inDetails).not.toBe('');
      expect(inDetails).toMatch(/2026/);
      expect(imRaster).toBe(inDetails);
      expect(inListe).toBe(inDetails);
    });

    it('[REQ-123/AK-5] Datum steht unter dem Titel (zusätzlich zu Titel und Autor)', async () => {
      const b = buch('Mit Autor', { beendetAm: '2026-11-10', vorname: 'Anna', nachname: 'Autorin' });
      await start({ ziel: 20, buecher: [b] });
      await kachelAntippen();
      for (const art of ['raster', 'liste'] as const) {
        await ansicht(art);
        const li = q(`[data-${art === 'raster' ? 'rastereintrag' : 'listenkarte'}="${b.id}"]`)!;
        const t = q('[data-buchtitel]', li)!;
        const d = q('[data-beendet-am]', li)!;
        expect(norm(li.textContent)).toContain('Anna Autorin');
        expect(t.compareDocumentPosition(d) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      }
    });
  });

  describe('AK-6 Buchdetails und zurück', () => {
    it('[REQ-123/AK-6] Buch antippen → Buchdetails dieses Buches; Zurück → Übersicht; Zurück der Übersicht → Startseite', async () => {
      const b = buch('Zielbuch', { beendetAm: '2026-04-04' });
      await start({ ziel: 20, buecher: [buch('Anderes', { beendetAm: '2026-05-05' }), b] });
      await kachelAntippen();
      await ansicht('liste');
      await tippe(q(`[data-listenkarte="${b.id}"]`));
      const d = await screen.findByRole('region', { name: 'Buchdetails' }, W);
      expect(uebersicht()).toBeNull();
      await vi.waitFor(() => expect(norm(d.textContent)).toContain('Zielbuch'), W);
      expect(norm(d.textContent)).not.toContain('Anderes');
      await tippe(within(d).getAllByRole('button', { name: 'Zurück' })[0]);
      await warte(40);
      expect(screen.queryByRole('region', { name: 'Buchdetails' })).toBeNull();
      expect(uebersicht()).not.toBeNull();
      expect(titel()).toEqual(['Anderes', 'Zielbuch']);
      await tippe(within(uebersicht()!).getByRole('button', { name: 'Zurück' }));
      await warte(40);
      expect(uebersicht()).toBeNull();
      expect(q('[data-startseite]')).not.toBeNull();
      expect(kachelText()).toBe('2 von 20 Büchern in 2026');
    });

    it('[REQ-123/AK-6] im Raster: Antippen öffnet ebenfalls die Buchdetails; die Suche bleibt nach Zurück erhalten', async () => {
      const a = buch('Alpha', { beendetAm: '2026-04-04' });
      await start({ ziel: 20, buecher: [a, buch('Beta', { beendetAm: '2026-05-05' })] });
      await kachelAntippen();
      await ansicht('raster');
      await act(async () => {
        fireEvent.change(q('[data-gelesen-uebersicht] [data-suchfeld]')!, { target: { value: 'alp' } });
      });
      await tippe(q(`[data-rastereintrag="${a.id}"]`));
      const d = await screen.findByRole('region', { name: 'Buchdetails' }, W);
      await tippe(within(d).getAllByRole('button', { name: 'Zurück' })[0]);
      await warte(40);
      expect(titel()).toEqual(['Alpha']);
    });
  });

  describe('AK-7 Suche', () => {
    it('[REQ-123/AK-7] „alp“ zeigt nur „Alpha“, Anzahl 1; Leeren zeigt wieder beide', async () => {
      await start({ ziel: 20, buecher: [buch('Alpha', { beendetAm: '2026-03-01' }), buch('Beta', { beendetAm: '2026-06-05' })] });
      await kachelAntippen();
      expect(anzahl()).toBe('2 Bücher');
      const feld = q<HTMLInputElement>('[data-gelesen-uebersicht] [data-suchfeld]')!;
      await act(async () => {
        fireEvent.change(feld, { target: { value: 'alp' } });
      });
      expect(titel()).toEqual(['Alpha']);
      expect(anzahl()).toBe('1 Buch');
      await act(async () => {
        fireEvent.change(feld, { target: { value: '' } });
      });
      expect(titel()).toEqual(['Beta', 'Alpha']);
      expect(anzahl()).toBe('2 Bücher');
    });

    it('[REQ-123/AK-7] Suche findet keine Bücher außerhalb der Auswahl (Vorjahr) und meldet 0', async () => {
      await start({ ziel: 20, buecher: [buch('Alpha', { beendetAm: '2026-03-01' }), buch('Alpenroman', { beendetAm: '2025-03-01' })] });
      await kachelAntippen();
      await act(async () => {
        fireEvent.change(q('[data-gelesen-uebersicht] [data-suchfeld]')!, { target: { value: 'alpen' } });
      });
      expect(titel()).toEqual([]);
      expect(anzahl()).toBe('0 Bücher');
    });
  });
});
