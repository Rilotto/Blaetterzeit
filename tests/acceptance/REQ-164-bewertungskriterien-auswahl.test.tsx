/**
 * Akzeptanztests REQ-164 – Blatt „Bewertungskriterien“ über das Filtersymbol im Bereich „Bewertung“:
 * Kriterien je Buch ein-/ausblenden und ordnen, erst mit „Speichern“ wirksam.
 * Abgeleitet aus dem REQ-Text. Erwartete Haken (angelehnt an REQ-044, REQ-114, REQ-155):
 *  - Filtersymbol [data-bewertung-filter] im Bereich [data-bereich-bewertung]; Kriterien [data-kriterium=id][data-wert],
 *    Name [data-kriterium-name], Stufentext [data-stufentext] (wie REQ-044/REQ-048)
 *  - Blatt: role=dialog, aria-label „Bewertungskriterien“, Überschrift mit genau diesem Text
 *  - „✕“: button aria-label „Schließen“, im Kopf links (im DOM vor der Überschrift); „Speichern“: button mit Namen „Speichern“
 *  - je Kriterium ein role=checkbox mit aria-checked und Namen = Kriteriumname (in Reihenfolge des Blatts)
 *  - Griff: role=button „„<Name>“ verschieben“ mit svg[data-symbol="griff"] oder Text „≡“; nicht bei „Sterne“
 *  - Ziehen: pointerDown/Move/Up mit clientY am Griff (wie REQ-155); Ziehgriff [data-ziehgriff];
 *    Hintergrund [data-bewertungskriterien-hintergrund]; Android-Zurück per popstate
 *  - Speicher: über die Repository-Schnittstellen, die BuchDetails erhält (BookRepository/EinstellungRepository)
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { CSSProperties } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import type { ImageStore } from '@/storage';
import { InMemoryEinstellungRepository } from '@/storage';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import { farbVariablen } from '@/theme';
import BuchDetails from '@/views/BuchDetails';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));

beforeEach(() => localStorage.clear());
afterEach(async () => {
  cleanup();
  localStorage.clear();
  // verspätetes popstate eines geschlossenen Blatts abwarten
  await new Promise((r) => setTimeout(r, 50));
});

const TITEL = 'Bewertungskriterien';
const STANDARD = ['Sterne', 'Tempo', 'Weltenbau', 'Spice', 'Spannung', 'Action', 'Hauptfiguren', 'Nebenfiguren', 'Plot Twist', 'Tränen', 'Romantik', 'Humor', 'Grusel', 'Dialoge'];
const ohne = (...weg: string[]) => STANDARD.filter((n) => !weg.includes(n));
/** Standardreihenfolge mit `name` an zweiter Stelle. */
const anZweiter = (name: string, liste = STANDARD) => ['Sterne', name, ...liste.filter((n) => n !== 'Sterne' && n !== name)];
const WEIT = 10000;

const bilder = { get: async () => undefined, put: async () => {}, remove: async () => {} } as unknown as ImageStore;
const buch = (f: Partial<Buch> = {}): Buch => ({ id: crypto.randomUUID(), titel: 'Testbuch', status: 'ungelesen', ...f });

interface Umgebung {
  repo: InMemoryBookRepository;
  einst: InMemoryEinstellungRepository;
}
const umgebung = (): Umgebung => ({ repo: new InMemoryBookRepository(), einst: new InMemoryEinstellungRepository() });

async function warte(ms = 20) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}
async function tippe(el: Element) {
  await act(async () => {
    fireEvent.click(el);
    await new Promise((r) => setTimeout(r, 10));
  });
}

const details = () => screen.getByRole('region', { name: 'Buchdetails' });
const bereich = () => details().querySelector<HTMLElement>('[data-bereich-bewertung]')!;
const bereichNamen = () =>
  [...bereich().querySelectorAll<HTMLElement>('[data-kriterium]')].map((z) => z.querySelector('[data-kriterium-name]')?.textContent?.trim());
const kriteriumZeile = (id: string) => bereich().querySelector<HTMLElement>(`[data-kriterium="${id}"]`);

/** Zeigt die Buchdetails von `b` (Reiter „Rezension“ ist Standard laut REQ-044-Tests). */
async function zeige(u: Umgebung, b: Buch, speichern = true) {
  if (speichern) await u.repo.save(b);
  render(
    <div style={farbVariablen() as CSSProperties}>
      <BuchDetails
        buchId={b.id}
        repository={u.repo}
        einstellungRepository={u.einst}
        bildspeicher={bilder}
        bildquelle={{ scannen: async () => null, galerie: async () => null }}
        onZurueck={() => {}}
      />
    </div>,
  );
  await screen.findByRole('region', { name: 'Buchdetails' });
  await waitFor(() => expect(details().querySelector('[data-bereich-bewertung]')).not.toBeNull());
  await warte(30);
}
/** Verlassen der Buchdetails bzw. Neustart: alles abbauen, mit denselben Repositories neu anzeigen. */
async function neuZeigen(u: Umgebung, b: Buch) {
  await warte(30);
  cleanup();
  await warte(60);
  await zeige(u, b, false);
}

const blatt = () => screen.queryByRole('dialog', { name: TITEL });
const haken = (name: string) => within(blatt()!).getByRole('checkbox', { name });
const hakenAn = (name: string) => haken(name).getAttribute('aria-checked');
const blattFolge = () =>
  within(blatt()!)
    .getAllByRole('checkbox')
    .map((c) => {
      const t = (c.getAttribute('aria-label') ?? c.textContent ?? '').trim();
      return STANDARD.find((n) => n === t) ?? STANDARD.find((n) => t.includes(n)) ?? t;
    });
const griff = (name: string) => within(blatt()!).queryByRole('button', { name: `„${name}“ verschieben` });

async function oeffne() {
  await tippe(bereich().querySelector('[data-bewertung-filter]')!);
  await waitFor(() => expect(blatt()).not.toBeNull());
  await warte();
}
async function speichern() {
  await tippe(within(blatt()!).getByRole('button', { name: 'Speichern' }));
  await waitFor(() => expect(blatt()).toBeNull());
  await warte(30);
}
async function schliessenX() {
  await tippe(within(blatt()!).getByRole('button', { name: 'Schließen' }));
  await waitFor(() => expect(blatt()).toBeNull());
}
async function androidZurueck() {
  await act(async () => {
    window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
    await new Promise((r) => setTimeout(r, 20));
  });
  await waitFor(() => expect(blatt()).toBeNull());
}
async function herunterziehen() {
  const g = blatt()!.querySelector<HTMLElement>('[data-ziehgriff]')!;
  await act(async () => {
    fireEvent.pointerDown(g, { clientY: 100, pointerId: 1 });
    fireEvent.pointerMove(g, { clientY: 200, pointerId: 1 });
    fireEvent.pointerMove(g, { clientY: 400, pointerId: 1 });
    fireEvent.pointerUp(g, { clientY: 400, pointerId: 1 });
    await new Promise((r) => setTimeout(r, 20));
  });
  await waitFor(() => expect(blatt()).toBeNull());
}
async function aussenTippen() {
  await tippe(document.querySelector('[data-bewertungskriterien-hintergrund]')!);
  await waitFor(() => expect(blatt()).toBeNull());
}
/** Zieht die Zeile `name` am Griff um `dy` px (negativ = nach oben) und lässt los. */
async function ziehe(name: string, dy: number, el: HTMLElement = griff(name)!) {
  await act(async () => {
    fireEvent.pointerDown(el, { clientY: 400, pointerId: 7, button: 0 });
    fireEvent.pointerMove(el, { clientY: 400 + dy / 2, pointerId: 7 });
    fireEvent.pointerMove(el, { clientY: 400 + dy, pointerId: 7 });
    fireEvent.pointerUp(el, { clientY: 400 + dy, pointerId: 7 });
    await new Promise((r) => setTimeout(r, 10));
  });
}
/** Stand aus AK-8: „Spice“ ausgeblendet, „Dialoge“ an zweiter Stelle, gespeichert. */
async function standBuchA() {
  await oeffne();
  await tippe(haken('Spice'));
  await ziehe('Dialoge', -WEIT);
  await speichern();
}
const STAND_A = anZweiter('Dialoge', ohne('Spice'));

describe('REQ-164 Blatt „Bewertungskriterien“', () => {
  // ---------------------------------------------------------------- AK-1
  describe('AK-1 Filtersymbol öffnet das Blatt', () => {
    it('[REQ-164/AK-1] ohne eigene Auswahl: Blatt „Bewertungskriterien“ mit „✕“ links, „Speichern“, 14 Kriterien in Standardreihenfolge, alle angehakt', async () => {
      await zeige(umgebung(), buch());
      expect(blatt()).toBeNull();
      await oeffne();
      const b = blatt()!;
      expect(b).toHaveAttribute('aria-modal', 'true');
      const titel = within(b).getByRole('heading', { name: TITEL });
      expect(titel.textContent?.trim()).toBe(TITEL);
      const x = within(b).getByRole('button', { name: 'Schließen' });
      // „✕“ links im Kopf: im DOM vor dem Titel
      expect(x.compareDocumentPosition(titel) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(within(b).getByRole('button', { name: 'Speichern' })).toBeInTheDocument();
      expect(b.querySelector('[data-ziehgriff]')).not.toBeNull();
      expect(within(b).getAllByRole('checkbox')).toHaveLength(14);
      expect(blattFolge()).toEqual(STANDARD);
      for (const n of STANDARD) expect(hakenAn(n)).toBe('true');
    });

    it('[REQ-164/AK-1] Bereich „Bewertung“ zeigt ohne eigene Auswahl alle 14 Kriterien; Öffnen allein speichert und ändert nichts', async () => {
      const u = umgebung();
      const b = buch({ bewertungen: { sterne: 3 } } as Partial<Buch>);
      await zeige(u, b);
      expect(bereichNamen()).toEqual(STANDARD);
      const spy = vi.spyOn(u.repo, 'save');
      await oeffne();
      expect(bereichNamen()).toEqual(STANDARD);
      await schliessenX();
      expect(spy).not.toHaveBeenCalled();
      expect(bereichNamen()).toEqual(STANDARD);
    });
  });

  // ---------------------------------------------------------------- AK-2
  describe('AK-2 „Sterne“ fest oben', () => {
    it('[REQ-164/AK-2] „Sterne“ zuerst ohne Griff; jede der 13 übrigen Zeilen hat einen Griff „≡“ vor dem Namen', async () => {
      await zeige(umgebung(), buch());
      await oeffne();
      expect(blattFolge()[0]).toBe('Sterne');
      expect(griff('Sterne')).toBeNull();
      expect(within(blatt()!).queryAllByRole('button', { name: /verschieben/ })).toHaveLength(13);
      for (const n of STANDARD.slice(1)) {
        const g = griff(n);
        expect(g, n).not.toBeNull();
        const istGriffSymbol = g!.querySelector('svg[data-symbol="griff"]') !== null || g!.textContent?.includes('≡');
        expect(istGriffSymbol, n).toBe(true);
        expect(g!.compareDocumentPosition(haken(n)) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      }
    });

    it('[REQ-164/AK-2] Antippen von Haken bzw. Name bei „Sterne“ (mehrfach) ändert nichts, auch nicht nach „Speichern“', async () => {
      await zeige(umgebung(), buch());
      await oeffne();
      await tippe(haken('Sterne'));
      expect(hakenAn('Sterne')).toBe('true');
      const name = within(haken('Sterne')).queryByText('Sterne') ?? within(blatt()!).getByText('Sterne');
      await tippe(name);
      await tippe(name);
      await tippe(haken('Sterne'));
      expect(hakenAn('Sterne')).toBe('true');
      expect(blattFolge()).toEqual(STANDARD);
      await speichern();
      expect(bereichNamen()).toEqual(STANDARD);
      await oeffne();
      expect(hakenAn('Sterne')).toBe('true');
    });

    it('[REQ-164/AK-2] Grenzfall keine Mindestanzahl: alle 13 übrigen abgewählt → nur „Sterne“ bleibt im Bereich', async () => {
      await zeige(umgebung(), buch());
      await oeffne();
      for (const n of STANDARD.slice(1)) await tippe(haken(n));
      for (const n of STANDARD.slice(1)) expect(hakenAn(n)).toBe('false');
      expect(hakenAn('Sterne')).toBe('true');
      await speichern();
      expect(bereichNamen()).toEqual(['Sterne']);
    });
  });

  // ---------------------------------------------------------------- AK-3
  describe('AK-3 Ausblenden mit „Speichern“', () => {
    it('[REQ-164/AK-3] Haken bei „Spice“ und „Grusel“ weg, „Speichern“: Blatt zu, 12 Kriterien, Rest in Reihenfolge', async () => {
      await zeige(umgebung(), buch());
      await oeffne();
      await tippe(haken('Spice'));
      await tippe(haken('Grusel'));
      expect(hakenAn('Spice')).toBe('false');
      expect(hakenAn('Grusel')).toBe('false');
      await speichern();
      expect(blatt()).toBeNull();
      expect(bereichNamen()).toEqual(ohne('Spice', 'Grusel'));
      expect(bereichNamen()).toHaveLength(12);
    });

    it('[REQ-164/AK-3] vor „Speichern“ ändert Haken-Umschalten den Bereich „Bewertung“ nicht; doppelt Umschalten = an', async () => {
      await zeige(umgebung(), buch());
      await oeffne();
      await tippe(haken('Spice'));
      expect(bereichNamen()).toEqual(STANDARD);
      await tippe(haken('Tempo'));
      await tippe(haken('Tempo'));
      expect(hakenAn('Tempo')).toBe('true');
      await speichern();
      expect(bereichNamen()).toEqual(ohne('Spice'));
    });

    it('[REQ-164/AK-3] Antippen des Namens schaltet den Haken ebenfalls um', async () => {
      await zeige(umgebung(), buch());
      await oeffne();
      const name = within(haken('Humor')).queryByText('Humor') ?? within(blatt()!).getByText('Humor');
      await tippe(name);
      expect(hakenAn('Humor')).toBe('false');
      expect(blattFolge()).toEqual(STANDARD);
      await speichern();
      expect(bereichNamen()).toEqual(ohne('Humor'));
    });

    it('[REQ-164/AK-3] gespeicherte Auswahl wird im Blatt beim erneuten Öffnen angezeigt und lässt sich wieder einblenden', async () => {
      await zeige(umgebung(), buch());
      await oeffne();
      await tippe(haken('Spice'));
      await speichern();
      await oeffne();
      expect(hakenAn('Spice')).toBe('false');
      expect(blattFolge()).toEqual(STANDARD);
      await tippe(haken('Spice'));
      await speichern();
      expect(bereichNamen()).toEqual(STANDARD);
    });
  });

  // ---------------------------------------------------------------- AK-4
  describe('AK-4 Reihenfolge mit „Speichern“', () => {
    it('[REQ-164/AK-4] „Dialoge“ an zweite Stelle: Blatt neu, Bereich erst nach „Speichern“', async () => {
      await zeige(umgebung(), buch());
      await oeffne();
      await ziehe('Dialoge', -WEIT);
      expect(blatt()).not.toBeNull();
      expect(blattFolge()).toEqual(anZweiter('Dialoge'));
      expect(bereichNamen()).toEqual(STANDARD);
      await speichern();
      expect(bereichNamen()).toEqual(anZweiter('Dialoge'));
    });

    it('[REQ-164/AK-4] ohne „Speichern“ nicht dauerhaft: Ziehen, Buchdetails verlassen → Standardreihenfolge (Abweichung zu REQ-155)', async () => {
      const u = umgebung();
      const b = buch();
      await zeige(u, b);
      await oeffne();
      await ziehe('Dialoge', -WEIT);
      expect(blattFolge()).toEqual(anZweiter('Dialoge'));
      await neuZeigen(u, b);
      expect(bereichNamen()).toEqual(STANDARD);
      await oeffne();
      expect(blattFolge()).toEqual(STANDARD);
    });

    it('[REQ-164/AK-4] während des Ziehens: Reihenfolge erst beim Loslassen neu, gezogene Zeile wird mitgeführt', async () => {
      await zeige(umgebung(), buch());
      await oeffne();
      const g = griff('Dialoge')!;
      await act(async () => {
        fireEvent.pointerDown(g, { clientY: 400, pointerId: 3, button: 0 });
        fireEvent.pointerMove(g, { clientY: 300, pointerId: 3 });
      });
      expect(blattFolge()).toEqual(STANDARD);
      let el: HTMLElement | null = g;
      let mitgefuehrt = false;
      while (el && el !== blatt()) {
        if (/translateY\(-?\d/.test(el.style.transform) && el.style.transform !== 'translateY(0px)') mitgefuehrt = true;
        el = el.parentElement;
      }
      expect(mitgefuehrt).toBe(true);
      await act(async () => {
        fireEvent.pointerUp(g, { clientY: 400 - WEIT, pointerId: 3 });
        await new Promise((r) => setTimeout(r, 10));
      });
      expect(blattFolge()[1]).toBe('Dialoge');
    });

    it('[REQ-164/AK-4] Grenzfall: „Tempo“ ganz nach unten → letzte Stelle; zurück nach oben → wieder Standard', async () => {
      await zeige(umgebung(), buch());
      await oeffne();
      await ziehe('Tempo', WEIT);
      expect(blattFolge()).toEqual([...STANDARD.filter((n) => n !== 'Tempo'), 'Tempo']);
      expect(blatt()).not.toBeNull();
      await ziehe('Tempo', -WEIT);
      expect(blattFolge()).toEqual(STANDARD);
      await ziehe('Grusel', WEIT);
      await speichern();
      expect(bereichNamen()).toEqual([...STANDARD.filter((n) => n !== 'Grusel'), 'Grusel']);
    });

    it('[REQ-164/AK-4] Negativfall: Ziehen am Haken statt am Griff ändert die Reihenfolge nicht', async () => {
      await zeige(umgebung(), buch());
      await oeffne();
      await ziehe('Dialoge', -WEIT, haken('Dialoge'));
      expect(blattFolge()).toEqual(STANDARD);
    });
  });

  // ---------------------------------------------------------------- AK-5
  describe('AK-5 Nicht vor „Sterne“', () => {
    it('[REQ-164/AK-5] „Humor“ über „Sterne“ hinaus ganz nach oben: „Sterne“ erste, „Humor“ zweite Stelle', async () => {
      await zeige(umgebung(), buch());
      await oeffne();
      await ziehe('Humor', -WEIT);
      expect(blattFolge()).toEqual(anZweiter('Humor'));
      await speichern();
      expect(bereichNamen()).toEqual(anZweiter('Humor'));
    });

    it('[REQ-164/AK-5] Grenzfall: „Tempo“ (schon zweite Stelle) nach oben bleibt zweite; „Sterne“ hat keinen Griff zum Herunterziehen', async () => {
      await zeige(umgebung(), buch());
      await oeffne();
      await ziehe('Tempo', -WEIT);
      expect(blattFolge()).toEqual(STANDARD);
      expect(griff('Sterne')).toBeNull();
      // Ziehen an der Zeile „Sterne“ (ohne Griff) verschiebt nichts
      await ziehe('Sterne', WEIT, haken('Sterne'));
      expect(blattFolge()[0]).toBe('Sterne');
    });
  });

  // ---------------------------------------------------------------- AK-6
  describe('AK-6 „✕“ verwirft alles', () => {
    const wege: [string, () => Promise<void>][] = [
      ['„✕“', schliessenX],
      ['Android-Zurück-Taste', androidZurueck],
      ['Herunterziehen am Ziehgriff', herunterziehen],
      ['Tippen außerhalb', aussenTippen],
    ];
    for (const [weg, schliessen] of wege) {
      it(`[REQ-164/AK-6] Tempo ab, Dialoge an zweite Stelle, ${weg}: Bereich Standard, erneutes Öffnen zeigt gespeicherten Stand`, async () => {
        const u = umgebung();
        const b = buch();
        await zeige(u, b);
        const spy = vi.spyOn(u.repo, 'save');
        await oeffne();
        await tippe(haken('Tempo'));
        await ziehe('Dialoge', -WEIT);
        await schliessen();
        expect(blatt()).toBeNull();
        expect(bereichNamen()).toEqual(STANDARD);
        expect(spy).not.toHaveBeenCalled();
        await warte(60);
        await oeffne();
        expect(hakenAn('Tempo')).toBe('true');
        expect(blattFolge()).toEqual(STANDARD);
        expect(blattFolge()[13]).toBe('Dialoge');
        // auch nach Verlassen der Buchdetails nichts gespeichert
        await schliessenX();
        await neuZeigen(u, b);
        expect(bereichNamen()).toEqual(STANDARD);
      });
    }

    it('[REQ-164/AK-6] mit gespeicherter Auswahl: „✕“ verwirft nur die neuen Änderungen, gespeicherte bleibt', async () => {
      await zeige(umgebung(), buch());
      await standBuchA();
      expect(bereichNamen()).toEqual(STAND_A);
      await oeffne();
      await tippe(haken('Spice'));
      await tippe(haken('Romantik'));
      await ziehe('Humor', -WEIT);
      await schliessenX();
      expect(bereichNamen()).toEqual(STAND_A);
      await warte(60);
      await oeffne();
      expect(hakenAn('Spice')).toBe('false');
      expect(hakenAn('Romantik')).toBe('true');
      expect(blattFolge()).toEqual(anZweiter('Dialoge'));
    });
  });

  // ---------------------------------------------------------------- AK-7
  describe('AK-7 Wert bleibt beim Ausblenden erhalten', () => {
    it('[REQ-164/AK-7] „Spice“ = 4 ausblenden, speichern, wieder anhaken, speichern: Wert 4 mit „Ziemlich heiß“, zwischendurch unverändert', async () => {
      const u = umgebung();
      const b = buch({ bewertungen: { spice: 4, sterne: 2 } } as Partial<Buch>);
      await zeige(u, b);
      expect(kriteriumZeile('spice')).toHaveAttribute('data-wert', '4');
      await oeffne();
      await tippe(haken('Spice'));
      await speichern();
      expect(kriteriumZeile('spice')).toBeNull();
      expect((await u.repo.get(b.id))?.bewertungen).toEqual({ spice: 4, sterne: 2 });
      await oeffne();
      await tippe(haken('Spice'));
      await speichern();
      const z = kriteriumZeile('spice')!;
      expect(z).toHaveAttribute('data-wert', '4');
      expect(z.querySelector('[data-stufentext]')?.textContent?.trim()).toBe('Ziemlich heiß');
      expect([...z.querySelectorAll('[data-symbol-nr]')].map((s) => s.getAttribute('data-voll'))).toEqual(['true', 'true', 'true', 'true', 'false']);
      expect((await u.repo.get(b.id))?.bewertungen).toEqual({ spice: 4, sterne: 2 });
    });

    it('[REQ-164/AK-7] während „Spice“ ausgeblendet ist: andere Bewertung ändern und Neustart lassen „Spice“ = 4 unberührt', async () => {
      const u = umgebung();
      const b = buch({ bewertungen: { spice: 4 } } as Partial<Buch>);
      await zeige(u, b);
      await oeffne();
      await tippe(haken('Spice'));
      await speichern();
      await tippe(within(kriteriumZeile('sterne')!).getByRole('button', { name: 'Sterne 5' }));
      await warte(30);
      expect((await u.repo.get(b.id))?.bewertungen).toEqual({ spice: 4, sterne: 5 });
      await neuZeigen(u, b);
      expect(kriteriumZeile('spice')).toBeNull();
      expect((await u.repo.get(b.id))?.bewertungen?.spice).toBe(4);
      await oeffne();
      await tippe(haken('Spice'));
      await speichern();
      expect(kriteriumZeile('spice')).toHaveAttribute('data-wert', '4');
      expect(kriteriumZeile('spice')!.querySelector('[data-stufentext]')?.textContent?.trim()).toBe('Ziemlich heiß');
      expect(kriteriumZeile('sterne')).toHaveAttribute('data-wert', '5');
    });

    it('[REQ-164/AK-7] Speichern einer Auswahl verändert keine Buchdaten außer der Auswahl (Titel, Bewertungen, Rezension bleiben)', async () => {
      const u = umgebung();
      const b = buch({ titel: 'Werte', bewertungen: { grusel: 1, dialoge: 5 }, rezension: 'Text' } as Partial<Buch>);
      await zeige(u, b);
      await oeffne();
      await tippe(haken('Grusel'));
      await tippe(haken('Dialoge'));
      await ziehe('Tempo', WEIT);
      await speichern();
      const gespeichert = (await u.repo.get(b.id))!;
      expect(gespeichert.titel).toBe('Werte');
      expect(gespeichert.bewertungen).toEqual({ grusel: 1, dialoge: 5 });
      expect(gespeichert.rezension).toBe('Text');
    });
  });

  // ---------------------------------------------------------------- AK-8
  describe('AK-8 Pro Buch getrennt', () => {
    it('[REQ-164/AK-8] Auswahl von Buch A wirkt nicht auf Buch B; Buch A behält seine Auswahl', async () => {
      const u = umgebung();
      const a = buch({ titel: 'Buch A' });
      const b = buch({ titel: 'Buch B' });
      await u.repo.save(b);
      await zeige(u, a);
      await standBuchA();
      expect(bereichNamen()).toEqual(STAND_A);
      await neuZeigen(u, b);
      expect(bereichNamen()).toEqual(STANDARD);
      await oeffne();
      expect(blattFolge()).toEqual(STANDARD);
      for (const n of STANDARD) expect(hakenAn(n)).toBe('true');
      await schliessenX();
      await neuZeigen(u, a);
      expect(bereichNamen()).toEqual(STAND_A);
    });

    it('[REQ-164/AK-8] neu angelegtes Buch (nach der Auswahl von A gespeichert) übernimmt keine Auswahl; Auswahl von B wirkt nicht auf A', async () => {
      const u = umgebung();
      const a = buch({ titel: 'Buch A' });
      await zeige(u, a);
      await standBuchA();
      const neu = buch({ titel: 'Neues Buch' });
      await u.repo.save(neu);
      await neuZeigen(u, neu);
      expect(bereichNamen()).toEqual(STANDARD);
      await oeffne();
      await tippe(haken('Tempo'));
      await speichern();
      expect(bereichNamen()).toEqual(ohne('Tempo'));
      await neuZeigen(u, a);
      expect(bereichNamen()).toEqual(STAND_A);
    });
  });

  // ---------------------------------------------------------------- AK-9
  describe('AK-9 Dauerhaft gespeichert', () => {
    it('[REQ-164/AK-9] nach Neustart: „Spice“ fehlt, „Dialoge“ zweite Stelle; im Blatt Haken „Spice“ aus, „Dialoge“ zweite', async () => {
      const u = umgebung();
      const a = buch({ titel: 'Buch A' });
      await zeige(u, a);
      await standBuchA();
      await neuZeigen(u, a);
      await waitFor(() => expect(bereichNamen()).toEqual(STAND_A));
      expect(bereichNamen()).not.toContain('Spice');
      expect(bereichNamen()[1]).toBe('Dialoge');
      await oeffne();
      expect(hakenAn('Spice')).toBe('false');
      expect(blattFolge()).toEqual(anZweiter('Dialoge'));
      expect(blattFolge()[1]).toBe('Dialoge');
    });

    it('[REQ-164/AK-9] mehrfach speichern: nach Neustart gilt der zuletzt gespeicherte Stand', async () => {
      const u = umgebung();
      const a = buch();
      await zeige(u, a);
      await standBuchA();
      await oeffne();
      await tippe(haken('Spice'));
      await tippe(haken('Action'));
      await ziehe('Romantik', -WEIT);
      await speichern();
      const erwartet = anZweiter('Romantik', anZweiter('Dialoge')).filter((n) => n !== 'Action');
      expect(bereichNamen()).toEqual(erwartet);
      await neuZeigen(u, a);
      await waitFor(() => expect(bereichNamen()).toEqual(erwartet));
    });
  });

  // ---------------------------------------------------------------- AK-10
  describe('AK-10 Ausgeblendetes Kriterium behält seinen Platz', () => {
    it('[REQ-164/AK-10] „Tempo“ ausgeblendet; „Dialoge“ an zweite Stelle, „Tempo“ anhaken, speichern → Sterne, Dialoge, Tempo, Weltenbau …', async () => {
      await zeige(umgebung(), buch());
      await oeffne();
      await tippe(haken('Tempo'));
      await speichern();
      expect(bereichNamen()).toEqual(ohne('Tempo'));
      await oeffne();
      expect(blattFolge()).toEqual(STANDARD);
      expect(hakenAn('Tempo')).toBe('false');
      await ziehe('Dialoge', -WEIT);
      expect(blattFolge()).toEqual(anZweiter('Dialoge'));
      await tippe(haken('Tempo'));
      await speichern();
      expect(bereichNamen()).toEqual(anZweiter('Dialoge'));
      expect(bereichNamen().slice(0, 4)).toEqual(['Sterne', 'Dialoge', 'Tempo', 'Weltenbau']);
    });

    it('[REQ-164/AK-10] ausgeblendetes Kriterium selbst verschiebbar: „Tempo“ (aus) nach unten, speichern, später anhaken → letzte Stelle', async () => {
      const u = umgebung();
      const b = buch();
      await zeige(u, b);
      await oeffne();
      await tippe(haken('Tempo'));
      await ziehe('Tempo', WEIT);
      expect(hakenAn('Tempo')).toBe('false');
      expect(blattFolge()[13]).toBe('Tempo');
      await speichern();
      expect(bereichNamen()).toEqual(ohne('Tempo'));
      await neuZeigen(u, b);
      await oeffne();
      expect(blattFolge()[13]).toBe('Tempo');
      await tippe(haken('Tempo'));
      await speichern();
      expect(bereichNamen()).toEqual([...ohne('Tempo'), 'Tempo']);
    });
  });

  // ---------------------------------------------------------------- AK-11
  describe('AK-11 Ziehgriff antippen schließt nicht', () => {
    it('[REQ-164/AK-11] Ziehgriff nur antippen (ohne Strecke, auch mehrfach): Blatt bleibt offen, Entwurf bleibt erhalten', async () => {
      await zeige(umgebung(), buch());
      await oeffne();
      await tippe(haken('Spice'));
      const g = blatt()!.querySelector<HTMLElement>('[data-ziehgriff]')!;
      for (let i = 0; i < 2; i++) {
        await act(async () => {
          fireEvent.pointerDown(g, { clientY: 100, pointerId: 1 });
          fireEvent.pointerUp(g, { clientY: 100, pointerId: 1 });
          fireEvent.click(g);
          await new Promise((r) => setTimeout(r, 20));
        });
      }
      expect(blatt()).not.toBeNull();
      expect(hakenAn('Spice')).toBe('false');
    });

    it('[REQ-164/AK-11] Griff „≡“ einer Zeile nur antippen: Blatt bleibt offen, weder Haken noch Reihenfolge ändern sich', async () => {
      await zeige(umgebung(), buch());
      await oeffne();
      await ziehe('Spannung', 0);
      await tippe(griff('Spannung')!);
      expect(blatt()).not.toBeNull();
      expect(hakenAn('Spannung')).toBe('true');
      expect(blattFolge()).toEqual(STANDARD);
    });
  });
});
