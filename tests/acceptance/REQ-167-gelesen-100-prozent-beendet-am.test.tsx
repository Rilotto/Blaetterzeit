/**
 * Akzeptanztests REQ-167 – Status *gelesen*: Anzeige 100 % und Abfrage „Beendet am“.
 * Abgeleitet aus dem REQ-Text. Schnittstellen laut Absprache (sprints/sprint-18/plan-0.18.1.md):
 * [data-rueckfrage-fenster="beendet-heute"] („Ja“, „Nein“), [data-rueckfrage-fenster="beendet-ungefaehr"] (Textfeld mit
 * der Frage als Beschriftung, aria-invalid bei Fehler, „Sichern“), ungefaehresDatum(text, jetzt).
 * Lesefortschritt, Statistik-Pille und Statusmenü wie REQ-022, REQ-023, REQ-026.
 * Neustart = neue Modulinstanz auf derselben (Fake-)IndexedDB.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ungefaehresDatum, type Buch } from '@/domain/buch';
import type { BookRepository, ImageStore } from '@/storage';
import { InMemoryEinstellungRepository } from '@/storage';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));
beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('IDBKeyRange', IDBKeyRange);
});
afterEach(async () => {
  cleanup();
  // verspätetes popstate eines geschlossenen Fensters abwarten
  await new Promise((r) => setTimeout(r, 50));
  vi.unstubAllGlobals();
});

type Ansicht = ComponentType<Record<string, unknown>>;
type Welt = { repo: BookRepository; BD: Ansicht; ST: Ansicht };
const W = { timeout: 4000 };
const HEUTE = new Date(2026, 11, 22, 15);
const FRAGE_HEUTE = 'Hast du das Buch heute beendet?';
const FRAGE_WANN = 'Wann hast du es ungefähr beendet?';
const HINWEIS = 'Zum Beispiel 14.03.2024, 03.2024 oder 2024. Ohne Datum zählt das Buch nicht in der Statistik.';
const norm = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim();
const buch = (f: Partial<Buch> = {}): Buch => ({ id: crypto.randomUUID(), titel: 'Der Testroman', status: 'ungelesen', seitenanzahl: 400, ...f });
const bilder = { get: async () => undefined, put: async () => {}, remove: async () => {} } as unknown as ImageStore;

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
async function starte(): Promise<Welt> {
  cleanup();
  await warte(50);
  vi.resetModules();
  const st = await import('@/storage');
  const BD = (await import('@/views/BuchDetails')).default as unknown as Ansicht;
  const ST = (await import('@/views/StatistikAnsicht')).default as unknown as Ansicht;
  return { repo: st.createBookRepository(), BD, ST };
}
const sek = () => screen.getByRole('region', { name: 'Buchdetails' });
const pille = () => sek().querySelector<HTMLElement>('[data-statuspille]');
async function zeige(w: Welt, id: string, zeit: Date) {
  const BD = w.BD;
  render(<BD buchId={id} jetzt={() => new Date(zeit)} bildspeicher={bilder} bildquelle={{ scannen: async () => null, galerie: async () => null }} onZurueck={() => {}} />);
  await screen.findByRole('region', { name: 'Buchdetails' }, W);
  await vi.waitFor(() => expect(pille()).not.toBeNull(), W);
  await warte();
}
async function mitBuch(f: Partial<Buch> = {}, zeit = HEUTE) {
  const b = buch(f);
  const w = await starte();
  await w.repo.save(b);
  await zeige(w, b.id, zeit);
  return { w, id: b.id };
}
/** Neustart: neue Instanzen auf demselben Speicher, Buchdetails wieder öffnen. */
async function neustart(id: string, zeit = HEUTE) {
  const w = await starte();
  await zeige(w, id, zeit);
  return w;
}
async function waehle(name: string) {
  await tippe(pille());
  const m = await screen.findByRole('menu', { name: 'Status wählen' }, W);
  await tippe(within(m).getAllByRole('menuitem').find((e) => norm(e.textContent) === name));
  await warte(60);
}
const status = () => norm(pille()!.textContent);
const balken = () => sek().querySelector<HTMLElement>('[role="progressbar"]');
const fuellung = () => Number(balken()?.getAttribute('aria-valuenow'));
const angabe = () => norm(sek().querySelector('[data-fortschritt-text]')?.textContent);
const pillenProzent = () => norm(sek().querySelector('[data-prozent] [data-statistik-zahl]')?.textContent);
const sitzungen = () => norm(sek().querySelector('[data-sitzungen] [data-statistik-zahl]')?.textContent);

const frageHeute = () => document.querySelector<HTMLElement>('[data-rueckfrage-fenster="beendet-heute"]');
const frageWann = () => document.querySelector<HTMLElement>('[data-rueckfrage-fenster="beendet-ungefaehr"]');
const keineAbfrage = () => {
  expect(frageHeute()).toBeNull();
  expect(frageWann()).toBeNull();
};
const knopf = (f: HTMLElement, name: string) => within(f).getByRole('button', { name });
const feld = () => within(frageWann()!).getByLabelText<HTMLInputElement>(FRAGE_WANN, { selector: 'input' });
/** Von *gelesen* bis zum Fenster mit dem Textfeld. */
async function bisTextfeld() {
  await waehle('gelesen');
  await vi.waitFor(() => expect(frageHeute()).not.toBeNull(), W);
  await tippe(knopf(frageHeute()!, 'Nein'));
  await vi.waitFor(() => expect(frageWann()).not.toBeNull(), W);
}
async function sichere(text: string) {
  fireEvent.change(feld(), { target: { value: text } });
  await tippe(knopf(frageWann()!, 'Sichern'));
  await warte(60);
}
async function beendeteBuecher(w: Welt, jahr: number) {
  cleanup();
  await warte(50);
  const einst = new InMemoryEinstellungRepository();
  await einst.speichern('statistikZeitraum', 'jahr');
  const ST = w.ST;
  render(<ST repository={w.repo} einstellungRepository={einst} bildspeicher={bilder} jetzt={() => new Date(HEUTE)} />);
  await vi.waitFor(() => expect(document.querySelector('[data-zeitraum-pille="jahr"]')).toHaveAttribute('aria-pressed', 'true'), W);
  for (let j = HEUTE.getFullYear(); j > jahr; j--) await tippe(document.querySelector('[data-zeitraum-zurueck]'));
  await warte();
  expect(norm(document.querySelector('[data-zeitraum-zeile1]')!.textContent)).toBe(String(jahr));
  return norm(document.querySelector('[data-kachel="buecher"] [data-kachel-wert]')!.textContent);
}

describe('REQ-167 100 % bei Status *gelesen*', () => {
  it.each<[string, Partial<Buch>, string]>([
    ['Modus „Seite“, Seite 120', { fortschrittsmodus: 'seite', aktuelleSeite: 120 }, '400 / 400'],
    ['Modus „%“, 30', { fortschrittsmodus: 'prozent', fortschrittProzent: 30 }, '100 %'],
    ['kein Fortschritt gespeichert', {}, '400 / 400'],
  ])('[REQ-167/AK-1] bestehendes Buch *gelesen*, 400 Seiten, %s: voller Balken, „%s“-Angabe, Pille „100 %“', async (_n, f, text) => {
    const { w, id } = await mitBuch({ status: 'gelesen', ...f });
    const vorher = await w.repo.get(id);
    expect(fuellung()).toBe(100);
    expect(sek().querySelector<HTMLElement>('[data-fortschritt-fuellung]')!.style.width).toBe('100%');
    expect(angabe()).toBe(text);
    expect(pillenProzent()).toBe('100 %');
    // bloßes Anzeigen ändert nichts und fragt nichts
    keineAbfrage();
    expect(await w.repo.get(id)).toEqual(vorher);
  });

  it.each(['am_lesen', 'abgebrochen', 'ungelesen', 'wunschliste'] as const)('[REQ-167/AK-1] Gegenprobe: Status %s zeigt weiter den gespeicherten Fortschritt', async (s) => {
    await mitBuch({ status: s, aktuelleSeite: 120 });
    expect(fuellung()).toBe(30);
    expect(angabe()).toBe('120 / 400');
    expect(pillenProzent()).toBe('30 %');
  });

  it('[REQ-167/AK-2] *gelesen* ohne Seitenanzahl: Pille „100 %“, unter der Statuspille das Herz-Icon', async () => {
    await mitBuch({ status: 'gelesen', seitenanzahl: undefined });
    expect(pillenProzent()).toBe('100 %');
    expect(sek().querySelector('[data-fortschritt-herz]')).not.toBeNull();
    expect(balken()).toBeNull();
  });

  it('[REQ-167/AK-3] *am lesen* → *gelesen* → *am lesen*: wieder „120 / 400“ und „30 %“, Lesestand und Sitzungen unverändert', async () => {
    const liste = [
      { zeitpunkt: new Date(2026, 11, 1, 12).toISOString(), seite: 60 },
      { zeitpunkt: new Date(2026, 11, 2, 12).toISOString(), seite: 120 },
    ];
    const { w, id } = await mitBuch({ status: 'am_lesen', fortschrittsmodus: 'seite', aktuelleSeite: 120, sitzungen: liste });
    await waehle('gelesen');
    await tippe(knopf(frageHeute()!, 'Ja'));
    await warte(60);
    expect(angabe()).toBe('400 / 400');
    expect(sitzungen()).toBe('2');
    expect(await w.repo.get(id)).toMatchObject({ aktuelleSeite: 120, sitzungen: liste });
    await waehle('am lesen');
    keineAbfrage();
    expect(angabe()).toBe('120 / 400');
    expect(pillenProzent()).toBe('30 %');
    expect(sitzungen()).toBe('2');
    expect(await w.repo.get(id)).toMatchObject({ status: 'am_lesen', aktuelleSeite: 120, sitzungen: liste });
  });

  it('[REQ-167/AK-3] Menü „Aktuelle Seite“ bei *gelesen*: zeigt den gespeicherten Stand; nach „Sichern“ bleibt die Anzeige bei 100 %', async () => {
    const { w, id } = await mitBuch({ status: 'gelesen', beendetAm: '2026-12-01', fortschrittsmodus: 'seite', aktuelleSeite: 120 });
    await tippe(balken());
    const dlg = await screen.findByRole('dialog', { name: 'Aktuelle Seite' }, W);
    const eingabe = within(dlg).getByLabelText<HTMLInputElement>('Aktuelle Seite', { selector: 'input' });
    expect(eingabe.value).toBe('120');
    fireEvent.change(eingabe, { target: { value: '200' } });
    await tippe(knopf(dlg, 'Sichern'));
    await warte(60);
    expect(angabe()).toBe('400 / 400');
    expect(pillenProzent()).toBe('100 %');
    // Erhöhung 120 → 200 ist weiterhin eine Sitzung nach REQ-024
    const b = await w.repo.get(id);
    expect(b?.aktuelleSeite).toBe(200);
    expect(b?.sitzungen).toHaveLength(1);
  });
});

describe('REQ-167 Abfrage „Beendet am“', () => {
  it('[REQ-167/AK-4] *ungelesen* → *gelesen* am 22.12.2026: Status und 100 % sofort, Frage erscheint; „Ja“ speichert heute, auch nach Neustart', async () => {
    const { w, id } = await mitBuch();
    await waehle('gelesen');
    const f = frageHeute()!;
    expect(f).not.toBeNull();
    expect(norm(f.textContent)).toContain(FRAGE_HEUTE);
    expect(screen.queryByRole('menu', { name: 'Status wählen' })).toBeNull();
    // schon vor der Antwort
    expect(status()).toBe('gelesen');
    expect(fuellung()).toBe(100);
    expect(pillenProzent()).toBe('100 %');
    const offen = await w.repo.get(id);
    expect(offen?.status).toBe('gelesen');
    expect(offen?.beendetAm).toBeUndefined();
    await tippe(knopf(f, 'Ja'));
    await warte(60);
    keineAbfrage();
    const w2 = await neustart(id);
    expect(await w2.repo.get(id)).toMatchObject({ status: 'gelesen', beendetAm: '2026-12-22' });
    expect(status()).toBe('gelesen');
    keineAbfrage();
  });

  it.each([
    [new Date(2026, 11, 22, 0, 5), '2026-12-22'],
    [new Date(2026, 11, 31, 23, 59), '2026-12-31'],
  ])('[REQ-167/AK-4] „Ja“ nutzt den Tag nach lokaler Gerätezeit (%s → %s)', async (zeit, soll) => {
    const { w, id } = await mitBuch({}, zeit);
    await waehle('gelesen');
    await tippe(knopf(frageHeute()!, 'Ja'));
    await warte(60);
    expect((await w.repo.get(id))?.beendetAm).toBe(soll);
  });

  it.each(['am_lesen', 'abgebrochen', 'wunschliste'] as const)('[REQ-167/AK-4] die Frage erscheint auch beim Wechsel von %s', async (s) => {
    await mitBuch({ status: s });
    await waehle('gelesen');
    expect(frageHeute()).not.toBeNull();
  });

  it('[REQ-167/AK-4] Wechsel auf einen anderen Status als *gelesen* fragt nicht', async () => {
    await mitBuch();
    for (const s of ['am lesen', 'abgebrochen', 'Wunschliste']) {
      await waehle(s);
      keineAbfrage();
    }
  });

  it.each([
    ['14.03.2024', '2024-03-14'],
    ['03.2024', '2024-03-01'],
    ['2024', '2024-01-01'],
  ])('[REQ-167/AK-5] „Nein“, „%s“ sichern → %s, zählt in der Statistik 2024', async (ein, soll) => {
    const { id } = await mitBuch();
    await bisTextfeld();
    expect(frageHeute()).toBeNull();
    expect(norm(frageWann()!.textContent)).toContain(FRAGE_WANN);
    expect(norm(frageWann()!.textContent)).toContain(HINWEIS);
    expect(feld().value).toBe('');
    await sichere(ein);
    keineAbfrage();
    const w2 = await neustart(id);
    expect((await w2.repo.get(id))?.beendetAm).toBe(soll);
    expect(await beendeteBuecher(w2, 2024)).toBe('1');
  });

  it.each(['', '   '])('[REQ-167/AK-6] leeres Feld („%s“) sichern: Fenster zu, *gelesen* ohne „Beendet am“, zählt nicht', async (ein) => {
    const { w, id } = await mitBuch();
    await bisTextfeld();
    await sichere(ein);
    keineAbfrage();
    const b = await w.repo.get(id);
    expect(b?.status).toBe('gelesen');
    expect(b?.beendetAm).toBeUndefined();
    expect(await beendeteBuecher(w, 2026)).toBe('0');
  });

  it.each(['31.02.2024', '13.2024', 'letztes Jahr', '23.12.2026', '01.2027', '2027'])(
    '[REQ-167/AK-7] „%s“ (heute 22.12.2026): Feld hervorgehoben, Fenster offen, nichts gespeichert',
    async (ein) => {
      const { w, id } = await mitBuch();
      await bisTextfeld();
      expect(feld()).not.toHaveAttribute('aria-invalid', 'true');
      await sichere(ein);
      expect(frageWann()).not.toBeNull();
      expect(feld()).toHaveAttribute('aria-invalid', 'true');
      const b = await w.repo.get(id);
      expect(b?.status).toBe('gelesen');
      expect(b?.beendetAm).toBeUndefined();
    },
  );

  it.each([
    ['22.12.2026', '2026-12-22'],
    ['12.2026', '2026-12-01'],
    ['2026', '2026-01-01'],
  ])('[REQ-167/AK-7] „%s“ wird angenommen → %s', async (ein, soll) => {
    const { w, id } = await mitBuch();
    await bisTextfeld();
    await sichere(ein);
    keineAbfrage();
    expect((await w.repo.get(id))?.beendetAm).toBe(soll);
  });

  it('[REQ-167/AK-7] nach einer ungültigen Eingabe lässt sich ein gültiges Datum sichern', async () => {
    const { w, id } = await mitBuch();
    await bisTextfeld();
    await sichere('13.2024');
    await sichere('12.2024');
    keineAbfrage();
    expect((await w.repo.get(id))?.beendetAm).toBe('2024-12-01');
  });

  it('[REQ-167/AK-7] ungefaehresDatum: Schaltjahr, Rand-Leerzeichen, falsche Formate', () => {
    expect(ungefaehresDatum('29.02.2024', HEUTE)).toEqual({ ok: true, datum: '2024-02-29' });
    expect(ungefaehresDatum('  03.2024 ', HEUTE)).toEqual({ ok: true, datum: '2024-03-01' });
    const leer = ungefaehresDatum('  ', HEUTE);
    expect(leer.ok).toBe(true);
    expect('datum' in leer ? leer.datum : undefined).toBeUndefined();
    for (const t of ['29.02.2023', '00.2024', '00.03.2024', '24', '20245', '2024-03-14', '14.03.', '14.03.24']) {
      expect(ungefaehresDatum(t, HEUTE), t).toEqual({ ok: false });
    }
  });

  it('[REQ-167/AK-8] „Beendet am“ 14.03.2019 vorhanden: keine Abfrage, Datum bleibt', async () => {
    const { w, id } = await mitBuch({ status: 'am_lesen', beendetAm: '2019-03-14' });
    await waehle('gelesen');
    keineAbfrage();
    expect(await w.repo.get(id)).toMatchObject({ status: 'gelesen', beendetAm: '2019-03-14' });
  });

  describe.each(['beendet-heute', 'beendet-ungefaehr'])('Fenster „%s“ ohne Antwort schließen', (welches) => {
    it.each(['Tippen außerhalb', 'Android-Zurück'])('[REQ-167/AK-9] über %s: *gelesen*, 100 %, kein Datum, auch nach Neustart; erneutes Antippen fragt nicht', async (weg) => {
      const { id } = await mitBuch();
      if (welches === 'beendet-heute') await waehle('gelesen');
      else {
        await bisTextfeld();
        fireEvent.change(feld(), { target: { value: '2024' } });
      }
      expect(document.querySelector(`[data-rueckfrage-fenster="${welches}"]`)).not.toBeNull();
      if (weg === 'Tippen außerhalb') await tippe(document.querySelector('[data-rueckfrage-hintergrund]'));
      else {
        await act(async () => {
          window.dispatchEvent(new PopStateEvent('popstate'));
          await new Promise((r) => setTimeout(r, 20));
        });
      }
      await warte(60);
      keineAbfrage();
      expect(status()).toBe('gelesen');
      expect(pillenProzent()).toBe('100 %');
      const w2 = await neustart(id);
      const b = await w2.repo.get(id);
      expect(b?.status).toBe('gelesen');
      expect(b?.beendetAm).toBeUndefined();
      expect(pillenProzent()).toBe('100 %');
      keineAbfrage();
      await waehle('gelesen');
      keineAbfrage();
    });
  });
});
