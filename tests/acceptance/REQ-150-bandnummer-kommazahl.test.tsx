/**
 * Akzeptanztests REQ-150 – Bandnummer mit einer Nachkommastelle (Zwischenbände wie 3,5): Eingabe mit Komma oder
 * Punkt, Anzeige mit Komma ohne „,0“, numerische Sortierung, Übernahme aus Treffern, Migration ohne Datenverlust.
 *
 * Abgeleitet aus dem REQ-Text. Bedienung wie in den Tests zu REQ-112: Karte „Ausgabe“ [data-ausgabe-zeile] mit
 * [data-zeile-bezeichnung]/[data-zeile-wert], Blatt „Band“ = oberstes role=dialog, Fehler aria-invalid/data-fehler.
 * „Neustart“ = Module neu laden, neue Repository-Instanz auf derselben (fake-)IndexedDB.
 * Sortierung REQ-137/REQ-145 über die öffentlichen Fachfunktionen (`auswahlListe`, `sortieren`/`sortierDatenQuelle`),
 * REQ-098 zusätzlich in der Oberfläche. SQLite über node:sqlite (In-Memory) mit den echten Migrationen.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType, CSSProperties } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bandAus, openLibraryTrefferLesen, type Treffer } from '@/barcode/treffer';
import { auswahlListe } from '@/bibliothek/auswahl';
import { sortieren, sortierDatenQuelle } from '@/bibliothek/einraeumen';
import type { MasseVon } from '@/bibliothek/logik';
import type { Buch } from '@/domain/buch';
import { buecherDerListeSortiert, type Liste, type Zugehoerigkeit } from '@/domain/listen';
import type { BookRepository, ImageStore, ListenRepository } from '@/storage';
import { SqliteBookRepository } from '@/storage/SqliteBookRepository';
import type { SqlVerbindung, SqlWert } from '@/storage/sqlite/SqlVerbindung';
import { MIGRATIONEN, migrieren } from '@/storage/sqlite/migrationen';
import { farbVariablen } from '@/theme';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));
beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('IDBKeyRange', IDBKeyRange);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

type Komp = ComponentType<Record<string, unknown>>;
type Welt = { repo: BookRepository; listen: ListenRepository; BD: Komp; BA: Komp };
const W = { timeout: 4000 };
const HEUTE = new Date(2026, 11, 7, 15, 0, 0);
const jetzt = () => HEUTE;
const bilder = { get: async () => undefined, put: async () => {}, remove: async () => {} } as unknown as ImageStore;
const quelle = { scannen: async () => null, galerie: async () => null };
const buch = (titel = 'Fourth Wing', f: Partial<Buch> = {}): Buch => ({ id: crypto.randomUUID(), titel, vorname: 'Rebecca', nachname: 'Yarros', status: 'ungelesen', seitenanzahl: 500, ...f });
const norm = (t: string | null | undefined) => (t ?? '').replace(/[\s  ]+/g, ' ').trim();

async function starte(): Promise<Welt> {
  vi.resetModules();
  const st = (await import('@/storage')) as typeof import('@/storage');
  const BD = (await import('@/views/BuchDetails')).default as unknown as Komp;
  const BA = (await import('@/views/BuecherAnsicht')).default as unknown as Komp;
  return { repo: st.createBookRepository(), listen: st.createListenRepository(), BD, BA };
}
async function warte(ms = 40) {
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
async function saga(w: Welt, name: string): Promise<Liste> {
  const l: Liste = { id: crypto.randomUUID(), art: 'saga', name };
  await w.listen.listeSpeichern(l);
  return l;
}
const aufnehmen = (w: Welt, l: Liste, b: Buch) => w.listen.zuordnen({ listeId: l.id, buchId: b.id });
const bandVon = async (w: Welt, id: string) => (await w.repo.get(id))?.bandnummer;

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
const region = () => screen.getByRole('region', { name: 'Buchdetails' });
const sagaZeilen = (d: HTMLElement = region()) => textEls(/^Band [\d,.]+ · .+$/, d).map((e) => norm(e.textContent));

async function reiterDetails(d: HTMLElement) {
  const r = await vi.waitFor(() => {
    const t = d.querySelector<HTMLElement>('[data-reiter="details"]') ?? within(d).queryByRole('tab', { name: 'Details' });
    expect(t).not.toBeNull();
    return t!;
  }, W);
  await tippe(r);
  await vi.waitFor(() => expect(d.querySelector('[data-ausgabe-karte]')).not.toBeNull(), W);
}
async function details(w: Welt, id: string) {
  const BD = w.BD;
  render(
    <div data-testwurzel="" style={farbVariablen() as CSSProperties}>
      <BD buchId={id} jetzt={jetzt} bildspeicher={bilder} bildquelle={quelle} onZurueck={() => {}} />
    </div>,
  );
  const d = await screen.findByRole('region', { name: 'Buchdetails' }, W);
  await reiterDetails(d);
  await warte(30);
  return d;
}
async function neustartDetails(id: string) {
  cleanup();
  const w = await starte();
  return { w, d: await details(w, id) };
}

// ----------------------------------------------------------------------------- Zeile/Blatt „Band“
const ausgabeZeilen = (root: ParentNode) => Array.from(root.querySelectorAll<HTMLElement>('[data-ausgabe-zeile]'));
const bezeichnung = (z: HTMLElement) => norm(z.querySelector('[data-zeile-bezeichnung]')?.textContent ?? '') || norm(z.textContent).split(' ')[0];
function bandZeile(root: ParentNode = document.body): HTMLElement {
  const z = ausgabeZeilen(root).find((e) => bezeichnung(e) === 'Band');
  expect(z, 'Zeile „Band“').toBeDefined();
  return z!;
}
const bandWert = (root: ParentNode = document.body) => {
  const z = bandZeile(root);
  const w = z.querySelector('[data-zeile-wert]');
  return w ? norm(w.textContent) : norm(norm(z.textContent).replace(/^Band/, '').replace('›', ''));
};
const oberstesBlatt = () => screen.getAllByRole('dialog').at(-1)!;
function bandEingabe(): HTMLInputElement {
  const d = oberstesBlatt();
  const f = d.querySelector<HTMLInputElement>('[data-blatt-feld]') ?? d.querySelector<HTMLInputElement>('input');
  expect(f, 'Eingabefeld im Blatt „Band“').not.toBeNull();
  return f!;
}
async function blattBandOeffnen(root: ParentNode = document.body) {
  const vorher = screen.queryAllByRole('dialog').length;
  await tippe(bandZeile(root));
  await vi.waitFor(() => expect(screen.queryAllByRole('dialog').length).toBeGreaterThan(vorher), W);
  return oberstesBlatt();
}
async function bandSichern(wert: string, root: ParentNode = document.body) {
  const d = await blattBandOeffnen(root);
  fireEvent.change(bandEingabe(), { target: { value: wert } });
  await tippe(within(d).getByRole('button', { name: 'Sichern' }));
  await warte(60);
  return d;
}
const markiert = (el: Element) => el.getAttribute('aria-invalid') === 'true' || el.getAttribute('data-fehler') === 'true';

// ----------------------------------------------------------------------------- Listenübersicht „Sagas“
const ABSCHNITT = 'Sagas, Sammlungen und Bibliotheken';
function inSagaZeile(d: HTMLElement) {
  const h = within(d).getAllByRole('heading').find((x) => norm(x.textContent) === ABSCHNITT)!;
  const k = Array.from(d.querySelectorAll<HTMLElement>('*')).filter(
    (e) => Boolean(h.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING) && norm(e.textContent).startsWith('In Saga') && norm(e.textContent).includes('›'),
  );
  return k.find((c) => !k.some((o) => o !== c && c.contains(o)));
}
const bandFelderUebersicht = () => screen.queryAllByLabelText(/Band/).filter((e) => e.tagName === 'INPUT' && sichtbar(e) && !e.closest('[data-ausgabe-karte]')) as HTMLInputElement[];

// =============================================================================
describe('REQ-150 Bandnummer mit Nachkommastelle', () => {
  describe('AK-1 Zwischenband mit Komma oder Punkt', () => {
    it.each(['3,5', '3.5', ' 3,5 '])('[REQ-150/AK-1] Eingabe „%s“ + „Sichern“ → Zeile „Band“ „3,5“, auch nach einem Neustart', async (ein) => {
      const w = await starte();
      const b = buch('Zwischenband');
      await w.repo.save(b);
      const d = await details(w, b.id);
      await bandSichern(ein, d);
      await vi.waitFor(() => expect(bandWert(d)).toBe('3,5'), W);
      expect(await bandVon(w, b.id)).toBe(3.5);
      const n = await neustartDetails(b.id);
      await vi.waitFor(() => expect(bandWert(n.d)).toBe('3,5'), W);
      expect(await bandVon(n.w, b.id)).toBe(3.5);
    });

    it.each([
      ['12,1', '12,1', 12.1],
      ['1,1', '1,1', 1.1],
      ['1', '1', 1],
      ['10', '10', 10],
    ])('[REQ-150/AK-1] Grenzwerte: „%s“ gültig → „%s“', async (ein, anzeige, zahl) => {
      const w = await starte();
      const b = buch('Grenze');
      await w.repo.save(b);
      const d = await details(w, b.id);
      await bandSichern(ein, d);
      await vi.waitFor(() => expect(bandWert(d)).toBe(anzeige), W);
      expect(await bandVon(w, b.id)).toBe(zahl);
    });

    it('[REQ-150/AK-1] Blatt „Band“ erneut geöffnet: vorausgefüllt mit „3,5“ (Komma)', async () => {
      const w = await starte();
      const b = buch('Vorausgefüllt', { bandnummer: 3.5 });
      await w.repo.save(b);
      const d = await details(w, b.id);
      await blattBandOeffnen(d);
      expect(bandEingabe().value).toBe('3,5');
    });
  });

  describe('AK-2 Ganze Zahlen ohne „,0“', () => {
    it.each(['4,0', '4.0'])('[REQ-150/AK-2] „%s“ → Zeile „Band“ „4“, gespeichert als 4', async (ein) => {
      const w = await starte();
      const b = buch('Vier');
      await w.repo.save(b);
      const d = await details(w, b.id);
      await bandSichern(ein, d);
      await vi.waitFor(() => expect(bandWert(d)).toBe('4'), W);
      expect(await bandVon(w, b.id)).toBe(4);
      const n = await neustartDetails(b.id);
      await vi.waitFor(() => expect(bandWert(n.d)).toBe('4'), W);
    });

    it('[REQ-150/AK-2] „3,0“ → „3“', async () => {
      const w = await starte();
      const b = buch('Drei');
      await w.repo.save(b);
      const d = await details(w, b.id);
      await bandSichern('3,0', d);
      await vi.waitFor(() => expect(bandWert(d)).toBe('3'), W);
      expect(await bandVon(w, b.id)).toBe(3);
    });
  });

  describe('AK-3 Ungültige Werte', () => {
    it.each(['3,55', '3.55', '0,5', '0', '-1', 'abc', '0,9', '3,5,1', '3,'])('[REQ-150/AK-3] Band 2, Eingabe „%s“ → Feld hervorgehoben, Blatt offen, Band bleibt 2', async (ein) => {
      const w = await starte();
      const b = buch('Zwei', { bandnummer: 2 });
      await w.repo.save(b);
      const d = await details(w, b.id);
      const bl = await blattBandOeffnen(d);
      fireEvent.change(bandEingabe(), { target: { value: ein } });
      const wert = bandEingabe().value;
      await tippe(within(bl).getByRole('button', { name: 'Sichern' }));
      await warte(60);
      expect(await bandVon(w, b.id)).toBe(2);
      // Eingabefelder vom Typ „number“ könnten Text selbst verwerfen; dann darf zumindest nichts Ungültiges entstehen.
      if (wert === ein) {
        expect(bl.isConnected && sichtbar(bl), 'Blatt bleibt offen').toBe(true);
        expect(markiert(bandEingabe())).toBe(true);
      }
      expect(bandWert(d)).toBe('2');
    });
  });

  describe('AK-4 Anzeige an allen Stellen', () => {
    it('[REQ-150/AK-4] „Novelle“ Band 1,5 in „The Empyrean“: unter dem Autor „Band 1,5 · The Empyrean“, Zeile „Band“ „1,5“', async () => {
      const w = await starte();
      const b = buch('Novelle', { bandnummer: 1.5 });
      await w.repo.save(b);
      await aufnehmen(w, await saga(w, 'The Empyrean'), b);
      const d = await details(w, b.id);
      await vi.waitFor(() => expect(sagaZeilen(d)).toEqual(['Band 1,5 · The Empyrean']), W);
      expect(bandWert(d)).toBe('1,5');
      expect(textEls(/1\.5/, d)).toHaveLength(0);
    });

    it('[REQ-150/AK-4] Listenübersicht „Sagas“: Feld „Band“ zeigt „1,5“', async () => {
      const w = await starte();
      const b = buch('Novelle', { bandnummer: 1.5 });
      await w.repo.save(b);
      await aufnehmen(w, await saga(w, 'The Empyrean'), b);
      const d = await details(w, b.id);
      await tippe(inSagaZeile(d));
      await vi.waitFor(() => expect(bandFelderUebersicht().length).toBeGreaterThan(0), W);
      expect(bandFelderUebersicht().map((f) => f.value)).toEqual(['1,5']);
    });

    it('[REQ-150/AK-4] ganze Bandnummer 4 überall ohne „,0“', async () => {
      const w = await starte();
      const b = buch('Vier', { bandnummer: 4 });
      await w.repo.save(b);
      await aufnehmen(w, await saga(w, 'The Empyrean'), b);
      const d = await details(w, b.id);
      await vi.waitFor(() => expect(sagaZeilen(d)).toEqual(['Band 4 · The Empyrean']), W);
      expect(bandWert(d)).toBe('4');
    });
  });

  describe('AK-5 Numerische Sortierung', () => {
    const EMP: Liste = { id: 'saga-emp', art: 'saga', name: 'The Empyrean' };
    const B10 = buch('B10', { id: 'b10', bandnummer: 10 });
    const B4 = buch('B4', { id: 'b4', bandnummer: 4 });
    const B3h = buch('B3h', { id: 'b3h', bandnummer: 3.5 });
    const B3 = buch('B3', { id: 'b3', bandnummer: 3 });
    const alle = [B10, B4, B3h, B3];
    const zug: Zugehoerigkeit[] = alle.map((b) => ({ listeId: EMP.id, buchId: b.id }));
    const titel = (ids: string[]) => ids.map((id) => alle.find((b) => b.id === id)!.titel);
    const masse = (() => ({ breite: 13, hoehe: 20, dicke: 3 })) as unknown as MasseVon;

    it('[REQ-150/AK-5] „nach Bänden“ (REQ-098): B3, B3h, B4, B10', () => {
      expect(buecherDerListeSortiert(alle, zug, EMP.id, 'baende').map((b) => b.titel)).toEqual(['B3', 'B3h', 'B4', 'B10']);
    });

    it('[REQ-150/AK-5] Bücherauswahl „Sagas“ (REQ-137): B3, B3h, B4, B10', () => {
      const r = auswahlListe({ buecher: alle, listen: [EMP], zug, inListe: new Set(), ausgestellt: new Set(), pille: 'sagas', suche: '', ausblenden: false, sortierung: 'az' });
      const g = r.gruppen.find((x) => x.titel === 'The Empyrean');
      expect(g, 'Gruppe „The Empyrean“').toBeDefined();
      expect(g!.buecher.map((b) => b.titel)).toEqual(['B3', 'B3h', 'B4', 'B10']);
    });

    it('[REQ-150/AK-5] Einräumen „Nach Saga“ (REQ-145): B3, B3h, B4, B10; „Saga umgekehrt“: B10, B4, B3h, B3', () => {
      const daten = sortierDatenQuelle(alle, [EMP], zug, masse);
      const ids = alle.map((b) => b.id);
      expect(titel(sortieren(ids, 'saga', 'titel', daten))).toEqual(['B3', 'B3h', 'B4', 'B10']);
      expect(titel(sortieren(ids, 'saga-umgekehrt', 'titel', daten))).toEqual(['B10', 'B4', 'B3h', 'B3']);
    });

    it('[REQ-150/AK-5] Grenzfall gleiche Ganzzahl: 3,1 und 3,9 liegen zwischen 3 und 4 (nicht textuell sortiert)', () => {
      const x = [buch('C', { id: 'c', bandnummer: 3.9 }), buch('A', { id: 'a', bandnummer: 4 }), buch('B', { id: 'b', bandnummer: 3.1 }), buch('D', { id: 'd', bandnummer: 3 })];
      const z = x.map((b) => ({ listeId: EMP.id, buchId: b.id }));
      expect(buecherDerListeSortiert(x, z, EMP.id, 'baende').map((b) => b.titel)).toEqual(['D', 'B', 'C', 'A']);
    });

    it('[REQ-150/AK-5] Oberfläche: geöffnete Saga „nach Bänden“ zeigt B3, B3h, B4, B10', async () => {
      const w = await starte();
      const s = await saga(w, 'The Empyrean');
      const neu = [buch('B10', { bandnummer: 10 }), buch('B4', { bandnummer: 4 }), buch('B3h', { bandnummer: 3.5 }), buch('B3', { bandnummer: 3 })];
      for (const b of neu) {
        await w.repo.save(b);
        await aufnehmen(w, s, b);
      }
      const d = await details(w, neu[2].id);
      await tippe(textEls('Band 3,5 · The Empyrean', d)[0]);
      await vi.waitFor(() => expect(screen.queryAllByRole('heading', { name: 'The Empyrean' }).length).toBeGreaterThan(0), W);
      await warte(60);
      const pos = ['B3', 'B3h', 'B4', 'B10'].map((t) => {
        const e = textEls(t)[0];
        expect(e, t).toBeDefined();
        return e;
      });
      for (let i = 1; i < pos.length; i++) expect(pos[i - 1].compareDocumentPosition(pos[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });
  });

  describe('AK-6 Übernahme aus dem Barcode-Scan', () => {
    const ISBN = '9783551551672';
    function scannerFake() {
      const s = {
        optionen: null as { beiIsbn: (isbn: string) => void } | null,
        starten: vi.fn(async (o: { beiIsbn: (isbn: string) => void }) => void (s.optionen = o)),
        lichtSetzen: vi.fn(async () => {}),
        beenden: vi.fn(async () => {}),
      };
      return s;
    }
    async function scanneUndWaehle(w: Welt, treffer: Treffer[], titel: string) {
      const scanner = scannerFake();
      const BA = w.BA;
      render(<BA bildspeicher={bilder} bildquelle={quelle} jetzt={jetzt} barcodeScanner={scanner} isbnSuche={{ suchen: async () => treffer }} />);
      await screen.findByRole('heading', { name: 'Deine Bücher' }, W);
      await tippe(screen.getByRole('button', { name: 'Buch hinzufügen' }));
      await tippe(within(await screen.findByRole('menu', { name: 'Buch hinzufügen' }, W)).getByRole('menuitem', { name: /Barcode/i }));
      await vi.waitFor(() => expect(scanner.optionen).not.toBeNull(), W);
      await act(async () => {
        scanner.optionen!.beiIsbn(ISBN);
        await new Promise((r) => setTimeout(r, 30));
      });
      const wahl = await screen.findByRole('dialog', { name: 'Gefundene Bücher' }, W);
      await tippe(within(wahl).getAllByRole('button').find((b) => norm(b.textContent).includes(titel)));
      return screen.findByRole('dialog', { name: 'Manueller Eintrag' }, W);
    }
    const ZWEI: Treffer[] = [
      { quelle: 'dnb', angaben: { titel: 'Halber Band', isbn: ISBN, seitenanzahl: 200, bandnummer: bandAus('3.5') } },
      { quelle: 'openlibrary', angaben: { titel: 'Viertel Band', isbn: ISBN, seitenanzahl: 200, bandnummer: bandAus('3.25') } },
    ];

    it('[REQ-150/AK-6] Bandangaben aus den Quellen: „3.5“, „Bd. 3,5“, „The Empyrean ; 3.5“ → 3,5; „3.25“, „II“ → keine', () => {
      expect(bandAus('3.5')).toBe(3.5);
      expect(bandAus('Bd. 3,5')).toBe(3.5);
      expect(bandAus('The Empyrean ; 3.5')).toBe(3.5);
      expect(bandAus('3.0')).toBe(3);
      expect(bandAus('3.25')).toBeUndefined();
      expect(bandAus('Band 3.25')).toBeUndefined();
      expect(bandAus('II')).toBeUndefined();
      expect(bandAus('0.5')).toBeUndefined();
    });

    it.each([
      ['The Empyrean ; 3.5', 3.5],
      ['The Empyrean ; 3,5', 3.5],
      ['The Empyrean #3.5', 3.5],
      ['The Empyrean ; 3.25', undefined],
      ['The Empyrean ; 3,25', undefined],
      ['The Empyrean ; II', undefined],
    ])('[REQ-150/AK-6] Open-Library-Treffer mit Reihe „%s“ → Band %s', (reihe, band) => {
      const json = JSON.stringify({ [`ISBN:${ISBN}`]: { details: { title: 'Zwischenband', series: [reihe], isbn_13: [ISBN] } } });
      const [t] = openLibraryTrefferLesen(json, ISBN);
      expect(t.angaben.reihe).toBe('The Empyrean');
      expect(t.angaben.bandnummer).toBe(band);
    });

    it('[REQ-150/AK-6] erster Treffer (Band „3.5“) → Zeile „Band“ im Manuellen Eintrag „3,5“', async () => {
      const w = await starte();
      const m = await scanneUndWaehle(w, ZWEI, 'Halber Band');
      await vi.waitFor(() => expect(bandWert(m)).toBe('3,5'), W);
    });

    it('[REQ-150/AK-6] zweiter Treffer (Band „3.25“) → Zeile „Band“ bleibt leer', async () => {
      const w = await starte();
      const m = await scanneUndWaehle(w, ZWEI, 'Viertel Band');
      await warte(60);
      expect(bandWert(m)).toBe('');
    });

    it.each([3.25, 0.5])('[REQ-150/AK-6] Negativfall: Treffer liefert die Zahl %s direkt → Zeile „Band“ leer', async (band) => {
      const w = await starte();
      const m = await scanneUndWaehle(w, [{ quelle: 'dnb', angaben: { titel: 'Schief', isbn: ISBN, seitenanzahl: 100, bandnummer: band } }], 'Schief');
      await warte(60);
      expect(bandWert(m)).toBe('');
    });
  });

  describe('AK-7 Migration ohne Datenverlust', () => {
    /** SqlVerbindung auf node:sqlite (In-Memory), um das echte SQL der Migrationen auszuführen. */
    async function sqlite(): Promise<SqlVerbindung> {
      const modul = 'node:sqlite';
      type Anw = { run(...p: SqlWert[]): unknown; all(...p: SqlWert[]): Record<string, unknown>[] };
      const { DatabaseSync } = (await import(/* @vite-ignore */ modul)) as { DatabaseSync: new (pfad: string) => { prepare(sql: string): Anw } };
      const db = new DatabaseSync(':memory:');
      return {
        async ausfuehren(sql, p = []) {
          db.prepare(sql).run(...p);
        },
        async abfragen<T extends Record<string, unknown>>(sql: string, p: SqlWert[] = []) {
          return db.prepare(sql).all(...p).map((z) => ({ ...z }) as T);
        },
      };
    }
    const A = '15000000-0000-4000-8000-0000000000aa';
    const B = '15000000-0000-4000-8000-0000000000bb';

    it('[REQ-150/AK-7] SQLite: vor dem Update A Band 3, B ohne → danach A 3, B ohne; B „2,5“ speicherbar und nach Neustart vorhanden', async () => {
      const db = await sqlite();
      const vorher = MIGRATIONEN.filter((m) => !/REQ-150/.test(m.beschreibung) && m.version < (MIGRATIONEN.find((x) => /REQ-150/.test(x.beschreibung))?.version ?? Infinity));
      await migrieren(db, vorher);
      const t = '2026-01-01T00:00:00.000Z';
      await db.ausfuehren('INSERT INTO buch (id, titel, status, geaendert, bandnummer) VALUES (?, ?, ?, ?, ?)', [A, 'A', 'ungelesen', t, 3]);
      await db.ausfuehren('INSERT INTO buch (id, titel, status, geaendert, bandnummer) VALUES (?, ?, ?, ?, ?)', [B, 'B', 'ungelesen', t, null]);
      // App startet nach dem Update
      await migrieren(db);
      const repo = new SqliteBookRepository(db);
      expect((await repo.get(A))?.bandnummer).toBe(3);
      expect((await repo.get(B))?.bandnummer).toBeUndefined();
      expect((await repo.list()).map((b) => b.titel).sort()).toEqual(['A', 'B']);
      await repo.save({ ...(await repo.get(B))!, bandnummer: 2.5 });
      // Neustart: erneut migrieren, neue Instanz
      await migrieren(db);
      const neu = new SqliteBookRepository(db);
      expect((await neu.get(B))?.bandnummer).toBe(2.5);
      expect((await neu.get(A))?.bandnummer).toBe(3);
    });

    it('[REQ-150/AK-7] SQLite: Grenzfall große und kleinste Bandnummer (1, 9999) bleiben exakt; 12,1 und 0,1-Reste exakt', async () => {
      const db = await sqlite();
      await migrieren(db);
      const repo = new SqliteBookRepository(db);
      for (const [id, band] of [
        [A, 1],
        [B, 9999],
      ] as const) {
        await repo.save({ id, titel: id, status: 'ungelesen', bandnummer: band });
        expect((await repo.get(id))?.bandnummer).toBe(band);
      }
      await repo.save({ ...(await repo.get(A))!, bandnummer: 12.1 });
      expect((await new SqliteBookRepository(db).get(A))?.bandnummer).toBe(12.1);
      await repo.save({ ...(await repo.get(A))!, bandnummer: 0.1 + 0.2 + 2.7 });
      expect((await new SqliteBookRepository(db).get(A))?.bandnummer).toBe(3);
    });

    /** IndexedDB im Stand vor dem Update (Schema 12) mit Buch A (Band 3) und Buch B (ohne Band). */
    async function idbAltstand() {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const req = indexedDB.open('blaetterzeit', 12);
        req.onupgradeneeded = () => {
          const d = req.result;
          d.createObjectStore('bilder');
          d.createObjectStore('buecher', { keyPath: 'buch.id' });
          d.createObjectStore('listen', { keyPath: 'id' });
          d.createObjectStore('listenBuecher', { keyPath: ['listeId', 'buchId'] });
          d.createObjectStore('zitate', { keyPath: 'id' });
          d.createObjectStore('profil');
          d.createObjectStore('jahresziele', { keyPath: 'jahr' });
          d.createObjectStore('regale', { keyPath: 'listeId' });
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(['buecher'], 'readwrite');
        const s = tx.objectStore('buecher');
        s.put({ buch: { id: 'buch-a', titel: 'Buch A', status: 'ungelesen', seitenanzahl: 300, eingetragenAm: '2026-11-01T10:00:00.000Z', bandnummer: 3 }, nr: 1_700_000_000_000_000 });
        s.put({ buch: { id: 'buch-b', titel: 'Buch B', status: 'ungelesen', seitenanzahl: 300, eingetragenAm: '2026-11-01T10:00:00.000Z' }, nr: 1_700_000_000_000_001 });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    }

    it('[REQ-150/AK-7] IndexedDB: nach dem Update A „3“, B leer; B „2,5“ über das Blatt gespeichert und nach Neustart „2,5“', async () => {
      await idbAltstand();
      const w = await starte();
      expect(await bandVon(w, 'buch-a')).toBe(3);
      expect(await bandVon(w, 'buch-b')).toBeUndefined();
      const dA = await details(w, 'buch-a');
      expect(bandWert(dA)).toBe('3');
      cleanup();
      const dB = await details(w, 'buch-b');
      expect(bandWert(dB)).toBe('');
      await bandSichern('2,5', dB);
      await vi.waitFor(() => expect(bandWert(dB)).toBe('2,5'), W);
      const n = await neustartDetails('buch-b');
      await vi.waitFor(() => expect(bandWert(n.d)).toBe('2,5'), W);
      expect(await bandVon(n.w, 'buch-b')).toBe(2.5);
      expect(await bandVon(n.w, 'buch-a')).toBe(3);
      expect((await n.w.repo.get('buch-a'))!.eingetragenAm).toBe('2026-11-01T10:00:00.000Z');
    });
  });
});
