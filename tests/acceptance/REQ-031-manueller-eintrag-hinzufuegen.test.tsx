/**
 * Akzeptanztests REQ-031 – Manueller Eintrag: neues Buch mit „Hinzufügen“ anlegen.
 *
 * Abgeleitet aus dem REQ-Text und der Schnittstellen-Absprache (sprints/sprint-04/plan.md, Teil A):
 *  - Blatt role="dialog" aria-label="Manueller Eintrag", Felder per <label> Titel/Autor/Jahr/Seiten, Pille „Hinzufügen“
 *  - fehlender Titel: role="alert" „Bitte gib einen Titel ein“; ungültiges Jahr: data-fehler="true", Farbe primaer
 *  - Speichern über BookRepository.save, status „ungelesen“; danach section aria-label="Buchdetails"
 *  - BuecherAnsicht { repository?, bildquelle?, bildspeicher? }
 * „Neustart“: neue Repository-Instanz (neu geladene Module) auf derselben IndexedDB (fake-indexeddb).
 * AK-8/AK-9: Das Menü „Buchlänge“ (REQ-025) gehört zu Teil B. Geprüft wird hier der Datenteil
 * (Seitenanzahl gespeichert bzw. fehlend); der UI-Teil wird mit REQ-025 nachgeprüft.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { CSSProperties } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import BuecherAnsicht from '@/views/BuecherAnsicht';
import type { Bildquelle } from '@/bild/bildquelle';
import type { Buch } from '@/domain/buch';
import type { BookRepository, ImageStore } from '@/storage';
import { farbrubriken, farbVariablen } from '@/theme';

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC';
const MOMO: Buch = { id: '31000000-0000-4000-8000-000000000001', titel: 'Momo', status: 'gelesen' };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const HINWEIS = 'Bitte gib einen Titel ein';

function repoFake(start: Buch[] = [MOMO]) {
  const daten = new Map(start.map((b) => [b.id, { ...b }]));
  const r = {
    daten,
    list: vi.fn(async () => [...daten.values()].map((b) => ({ ...b }))),
    get: vi.fn(async (id: string) => (daten.has(id) ? { ...daten.get(id)! } : undefined)),
    save: vi.fn(async (b: Buch) => void daten.set(b.id, { ...b })),
    remove: vi.fn(async (id: string) => void daten.delete(id)),
  };
  return r as typeof r & BookRepository;
}
function speicherFake() {
  const daten = new Map<string, string>();
  const s = {
    daten,
    get: async (id: string, b: string) => daten.get(`${id}|${b}`),
    put: async (id: string, b: string, d: string) => void daten.set(`${id}|${b}`, d),
    remove: async (id: string, b: string) => void daten.delete(`${id}|${b}`),
  };
  return s as typeof s & ImageStore;
}
async function zeige(repo: BookRepository = repoFake(), bildspeicher: ImageStore = speicherFake()) {
  const q: Bildquelle = { scannen: async () => PNG, galerie: async () => PNG };
  const { container } = render(
    <div data-testwurzel="" style={farbVariablen() as CSSProperties}>
      <BuecherAnsicht repository={repo} bildquelle={q} bildspeicher={bildspeicher} />
    </div>,
  );
  await screen.findByRole('heading', { name: 'Deine Bücher' });
  return container.firstElementChild as HTMLElement;
}
async function oeffneBlatt() {
  fireEvent.click(screen.getByRole('button', { name: 'Buch hinzufügen' }));
  const m = await screen.findByRole('menu', { name: 'Buch hinzufügen' });
  fireEvent.click(within(m).getByRole('menuitem', { name: /Von Hand eintragen/ }));
  return screen.findByRole('dialog', { name: 'Manueller Eintrag' });
}
const blatt = () => screen.queryByRole('dialog', { name: 'Manueller Eintrag' });
const feld = (name: string) =>
  within(screen.getByRole('dialog', { name: 'Manueller Eintrag' })).getByLabelText(new RegExp(`^\\s*${name}\\s*$`, 'i')) as HTMLInputElement;
const gib = (name: string, wert: string) => fireEvent.change(feld(name), { target: { value: wert } });
function tippeZeichen(name: string, text: string) {
  for (const z of text) fireEvent.change(feld(name), { target: { value: feld(name).value + z } });
}
async function hinzufuegen() {
  await act(async () => {
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Manueller Eintrag' })).getByRole('button', { name: 'Hinzufügen' }));
    await new Promise((r) => setTimeout(r, 20));
  });
}
const neue = (repo: ReturnType<typeof repoFake>) => [...repo.daten.values()].filter((b) => b.id !== MOMO.id);
/** Seit REQ-060 ist die Seitenzahl Pflicht: ohne ausdrückliche Angabe wird „100“ eingetragen. */
async function legeAn(felder: Record<string, string>) {
  await oeffneBlatt();
  for (const [k, v] of Object.entries({ Seiten: '100', ...felder })) gib(k, v);
  await hinzufuegen();
}
function farbeVon(ausdruck: string) {
  const ctx = document.querySelector<HTMLElement>('[data-testwurzel]') ?? document.body;
  const p = document.createElement('span');
  p.style.setProperty('color', ausdruck);
  ctx.appendChild(p);
  const w = getComputedStyle(p).color;
  p.remove();
  return w;
}
const primaer = () => farbeVon(farbrubriken.primaer.wert);
/** Alle Farbwerte eines Elements, an denen eine Hervorhebung sichtbar wird. */
function farbwerte(el: HTMLElement) {
  const cs = getComputedStyle(el);
  return [cs.color, cs.borderTopColor, cs.borderBottomColor, cs.backgroundColor, cs.outlineColor, cs.boxShadow];
}
// Seit REQ-092 (2026-11-23): Erscheinungsangabe nur über „Erschienen“ (Zeile der Karte „Ausgabe“, eigenes Blatt nach REQ-060).
const erschZeile = () => screen.getByRole('dialog', { name: 'Manueller Eintrag' }).querySelector<HTMLElement>('[data-ausgabe-zeile="erschienen"]')!;
const erschFeld = () => document.querySelector<HTMLInputElement>('[data-blatt-feld="erschienen"]');
/** Trägt bei „Erschienen“ einen Wert ein und tippt im Blatt „Sichern“. Gibt zurück, ob das Blatt danach offen ist. */
async function erschienen(wert: string) {
  await act(async () => {
    fireEvent.click(erschZeile());
    await new Promise((r) => setTimeout(r, 20));
  });
  await vi.waitFor(() => expect(erschFeld()).not.toBeNull());
  fireEvent.change(erschFeld()!, { target: { value: wert } });
  await act(async () => {
    fireEvent.click(document.querySelector('[data-blatt-sichern="erschienen"]')!);
    await new Promise((r) => setTimeout(r, 30));
  });
  return erschFeld() !== null;
}
/** Markierte Elemente am Feld „Erschienen“ (im offenen Blatt oder an der Zeile im Manuellen Eintrag). */
function erschMarkierung() {
  const ziel = erschFeld() ?? erschZeile();
  const els = [ziel, ...Array.from(ziel.querySelectorAll<HTMLElement>('*'))];
  for (let n = ziel.parentElement; n && n.getAttribute('role') !== 'dialog'; n = n.parentElement) els.push(n);
  return els.filter((e) => e.getAttribute('data-fehler') === 'true' || e.getAttribute('aria-invalid') === 'true');
}
function erschInPrimaer() {
  const ziel = erschFeld() ?? erschZeile();
  return [ziel, ...erschMarkierung()].some((e) => farbwerte(e).some((w) => w.includes(primaer())));
}
/** Ungültiges „Erschienen“ eintragen und „Hinzufügen“ antippen (falls das Erschienen-Blatt das Sichern schon abweist, bleibt es offen). */
async function ungueltigesErschienen(wert: string) {
  const offen = await erschienen(wert);
  if (!offen) await hinzufuegen();
}
async function mitIndexedDb<T>(fn: () => Promise<T>) {
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('IDBKeyRange', IDBKeyRange);
  try {
    return await fn();
  } finally {
    vi.unstubAllGlobals();
  }
}
async function zentral() {
  vi.resetModules();
  return (await import('@/storage')) as typeof import('@/storage');
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

// ===========================================================================
describe('REQ-031 Neues Buch mit „Hinzufügen“ anlegen', () => {
  describe('AK-1 Buch wird angelegt', () => {
    it('[REQ-031/AK-1] Titel „Testbuch“ und Autor „Vorname Nachname“ ergeben genau ein neues Buch mit eigener UUID', async () => {
      const repo = repoFake();
      await zeige(repo);
      await legeAn({ Titel: 'Testbuch', Nachname: 'Vorname Nachname' });
      expect(repo.save).toHaveBeenCalledTimes(1);
      const n = neue(repo);
      expect(n).toHaveLength(1);
      expect(n[0].titel).toBe('Testbuch');
      expect(n[0].nachname).toBe('Vorname Nachname');
      expect(n[0].id).toMatch(UUID);
      expect(n[0].id).not.toBe(MOMO.id);
      expect(repo.daten.get(MOMO.id), 'bestehendes Buch unverändert').toEqual(MOMO);
    });

    it('[REQ-031/AK-1] zwei nacheinander angelegte Bücher mit gleichem Titel haben verschiedene IDs', async () => {
      const repo = repoFake();
      await zeige(repo);
      await legeAn({ Titel: 'Testbuch' });
      fireEvent.click(within(screen.getByRole('region', { name: 'Buchdetails' })).getByRole('button', { name: 'Zurück' }));
      await screen.findByRole('heading', { name: 'Deine Bücher' });
      await legeAn({ Titel: 'Testbuch' });
      // Seit REQ-126: gleicher Titel, beide ohne Autor = Duplikat -> Rückfrage, „Trotzdem anlegen“
      expect(neue(repo), 'vor der Bestätigung noch kein zweites Buch').toHaveLength(1);
      const dup = await waitFor(() => {
        const el = document.querySelector<HTMLElement>('[data-rueckfrage-fenster="duplikat"]');
        expect(el).toBeTruthy();
        return el!;
      });
      const anlegen = dup.querySelector<HTMLElement>('[data-duplikat-anlegen]') ?? document.querySelector<HTMLElement>('[data-duplikat-anlegen]');
      expect(anlegen).toBeTruthy();
      await act(async () => {
        fireEvent.click(anlegen!);
        await new Promise((r) => setTimeout(r, 30));
      });
      const ids = neue(repo).map((b) => b.id);
      expect(ids).toHaveLength(2);
      expect(new Set(ids).size).toBe(2);
    });

    it('[REQ-031/AK-1] alle Angaben werden gespeichert: „Erschienen“ 2019 als Erscheinungsjahr, Seiten als Seitenanzahl (Zahlen)', async () => {
      const repo = repoFake();
      await zeige(repo);
      await oeffneBlatt();
      gib('Titel', 'Testbuch');
      gib('Nachname', 'Vorname Nachname');
      gib('Seiten', '350');
      expect(await erschienen('2019')).toBe(false);
      await hinzufuegen();
      const [b] = neue(repo);
      expect(b).toMatchObject({ titel: 'Testbuch', nachname: 'Vorname Nachname', erscheinungsjahr: 2019, seitenanzahl: 350, status: 'ungelesen' });
    });

    it('[REQ-031/AK-1] Doppeltippen auf „Hinzufügen“ legt genau ein Buch an', async () => {
      const repo = repoFake();
      await zeige(repo);
      const d = await oeffneBlatt();
      gib('Titel', 'Testbuch');
      gib('Seiten', '100');
      const btn = within(d).getByRole('button', { name: 'Hinzufügen' });
      await act(async () => {
        fireEvent.click(btn);
        fireEvent.click(btn);
        await new Promise((r) => setTimeout(r, 20));
      });
      expect(neue(repo)).toHaveLength(1);
    });
  });

  // Fassung 2026-11-23: Titel und Seitenzahl 320, „AUTOR“ und „Erschienen“ leer.
  describe('AK-2 Platzhaltertexte werden nicht gespeichert', () => {
    it('[REQ-031/AK-2] Seiten 320, Autor und „Erschienen“ leer: kein Autor „Autor“, kein Autor, keine Erscheinungsangabe', async () => {
      const repo = repoFake();
      await zeige(repo);
      await legeAn({ Titel: 'Testbuch', Seiten: '320' });
      const [b] = neue(repo);
      expect(b.erscheinungsjahr).toBeUndefined();
      expect(b.seitenanzahl).toBe(320);
      expect(b.vorname).toBeUndefined();
      expect(b.nachname).toBeUndefined();
      expect(b.erscheinungsdatum).toBeUndefined();
      const werte = Object.values(b).map(String);
      for (const p of ['2024', '496', 'Autor', 'Vorname', 'Nachname', 'Buchtitel']) expect(werte, p).not.toContain(p);
    });
  });

  describe('AK-3 Dauerhaft gespeichert', () => {
    it('[REQ-031/AK-3] nach „Neustart“ (neue Repository-Instanz auf derselben IndexedDB) ist das Buch mit allen Angaben da', async () => {
      await mitIndexedDb(async () => {
        const s1 = await zentral();
        await zeige(s1.createBookRepository(), s1.createImageStore());
        await oeffneBlatt();
        for (const [k, v] of [['Titel', 'Dauerbuch'], ['Nachname', 'Vorname Nachname'], ['Seiten', '350']]) gib(k, v);
        await erschienen('2019');
        await hinzufuegen();
        await screen.findByRole('region', { name: 'Buchdetails' });
        cleanup();
        const s2 = await zentral();
        const b = (await s2.createBookRepository().list()).filter((x) => x.titel === 'Dauerbuch');
        expect(b).toHaveLength(1);
        expect(b[0]).toMatchObject({ nachname: 'Vorname Nachname', erscheinungsjahr: 2019, seitenanzahl: 350, status: 'ungelesen' });
        expect(b[0].id).toMatch(UUID);
      });
    });
  });

  describe('AK-4 Ohne Titel wird nichts gespeichert', () => {
    it('[REQ-031/AK-4] leerer Titel, Autor eingetragen: kein Buch, Blatt bleibt offen, Autor bleibt, Hinweis erscheint', async () => {
      const repo = repoFake();
      await zeige(repo);
      await legeAn({ Nachname: 'Vorname Nachname' });
      expect(repo.save).not.toHaveBeenCalled();
      expect(neue(repo)).toHaveLength(0);
      expect(blatt()).toBeVisible();
      expect(feld('Nachname').value).toBe('Vorname Nachname');
      expect(feld('Titel').value).toBe('');
      expect(screen.getByRole('alert')).toHaveTextContent(HINWEIS);
      expect(screen.queryByRole('region', { name: 'Buchdetails' })).toBeNull();
    });

    it('[REQ-031/AK-4] der Hinweis steht unter dem Feld „TITEL“ (vor dem Feld „AUTOR“) und ist in der Rubrik „Primär“', async () => {
      await zeige();
      await legeAn({});
      const a = screen.getByRole('alert');
      expect(a.textContent?.trim()).toBe(HINWEIS);
      expect(feld('Titel').compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(a.compareDocumentPosition(feld('Nachname')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(getComputedStyle(a).color).toBe(primaer());
    });

    it('[REQ-031/AK-4] vor dem Antippen von „Hinzufügen“ gibt es keinen Hinweis', async () => {
      await zeige();
      await oeffneBlatt();
      expect(screen.queryByRole('alert')).toBeNull();
      expect(screen.queryByText(HINWEIS)).toBeNull();
    });
  });

  describe('AK-10 Hinweis verschwindet bei Eingabe', () => {
    it('[REQ-031/AK-10] nach Eingabe im Titel ist der Hinweis weg, danach kann angelegt werden', async () => {
      const repo = repoFake();
      await zeige(repo);
      await legeAn({});
      expect(screen.getByRole('alert')).toBeInTheDocument();
      tippeZeichen('Titel', 'T');
      expect(screen.queryByRole('alert')).toBeNull();
      expect(screen.queryByText(HINWEIS)).toBeNull();
      gib('Titel', 'Testbuch');
      await hinzufuegen();
      expect(neue(repo).map((b) => b.titel)).toEqual(['Testbuch']);
    });
  });

  describe('AK-11 Titel nur aus Leerzeichen gilt als leer', () => {
    it.each([' ', '     '])('[REQ-031/AK-11] Titel „%s“: kein Buch, Blatt offen, Hinweis', async (titel) => {
      const repo = repoFake();
      await zeige(repo);
      await legeAn({ Titel: titel, Nachname: 'Vorname Nachname' });
      expect(repo.save).not.toHaveBeenCalled();
      expect(blatt()).toBeVisible();
      expect(screen.getByRole('alert')).toHaveTextContent(HINWEIS);
      expect(feld('Nachname').value).toBe('Vorname Nachname');
    });

    it('[REQ-031/AK-11] Gegenprobe: ein Titel mit Leerzeichen und Text wird angelegt', async () => {
      const repo = repoFake();
      await zeige(repo);
      await legeAn({ Titel: ' A ' });
      expect(neue(repo)).toHaveLength(1);
      expect(neue(repo)[0].titel.trim()).toBe('A');
    });
  });

  describe('AK-5 Titel und Seitenzahl genügen', () => {
    it('[REQ-031/AK-5] nur der Titel ist ausgefüllt: kein Buch, Blatt bleibt offen', async () => {
      const repo = repoFake();
      await zeige(repo);
      await legeAn({ Titel: 'Nur Titel', Seiten: '' });
      expect(repo.save).not.toHaveBeenCalled();
      expect(blatt()).toBeVisible();
      expect(feld('Titel').value).toBe('Nur Titel');
    });

    it('[REQ-031/AK-5] Titel und Seiten sind ausgefüllt: das Buch wird angelegt', async () => {
      const repo = repoFake();
      await zeige(repo);
      await legeAn({ Titel: 'Nur Titel', Seiten: '12' });
      expect(neue(repo).map((b) => [b.titel, b.seitenanzahl])).toEqual([['Nur Titel', 12]]);
      expect(screen.queryByRole('alert')).toBeNull();
    });
  });

  describe('AK-6 Standardstatus „ungelesen“', () => {
    it('[REQ-031/AK-6] das neue Buch ist „ungelesen“ und erscheint nach Zurück im Abschnitt „Noch zu lesen“', async () => {
      const repo = repoFake();
      await zeige(repo);
      await legeAn({ Titel: 'Neu im Regal' });
      expect(neue(repo)[0].status).toBe('ungelesen');
      fireEvent.click(within(await screen.findByRole('region', { name: 'Buchdetails' })).getByRole('button', { name: 'Zurück' }));
      const region = await screen.findByRole('region', { name: 'Noch zu lesen' });
      await vi.waitFor(() =>
        expect(Array.from(region.querySelectorAll('[data-buchtitel]')).map((e) => e.textContent?.trim())).toContain('Neu im Regal'),
      );
      // Gegenprobe: das „gelesen“-Buch erscheint dort nicht
      expect(Array.from(region.querySelectorAll('[data-buchtitel]')).map((e) => e.textContent?.trim())).not.toContain(MOMO.titel);
    });
  });

  describe('AK-7 Buchdetails des neuen Buches', () => {
    it('[REQ-031/AK-7] nach „Hinzufügen“ ist das Blatt zu und die Buchdetails zeigen den Titel des neuen Buches', async () => {
      await zeige();
      await legeAn({ Titel: 'Testbuch' });
      const details = await screen.findByRole('region', { name: 'Buchdetails' });
      expect(blatt()).toBeNull();
      await vi.waitFor(() => expect(details.querySelector('[data-buchdetails-titel]')?.textContent?.trim()).toBe('Testbuch'));
      expect(details.textContent).not.toContain(MOMO.titel);
    });
  });

  describe('AK-8 Seiten als Seitenanzahl', () => {
    it.each([
      ['350', 350],
      ['1', 1],
      ['12000', 12000],
    ])('[REQ-031/AK-8] „SEITEN“ %s → Seitenanzahl %i (Datenteil; Menü „Buchlänge“ folgt mit REQ-025)', async (eingabe, zahl) => {
      const repo = repoFake();
      await zeige(repo);
      await legeAn({ Titel: 'Testbuch', Seiten: eingabe });
      expect(neue(repo)[0].seitenanzahl).toBe(zahl);
    });
  });

  // Fassung 2026-11-23: früher ohne Seitenanzahl gespeichertes Buch → Lesefortschritt öffnen zeigt „Buchlänge“ (REQ-025).
  describe('AK-9 Ohne Seiten wird „Buchlänge“ abgefragt', () => {
    it('[REQ-031/AK-9] altes Buch ohne Seitenanzahl: Lesefortschritt öffnen → Menü „Buchlänge“', async () => {
      await mitIndexedDb(async () => {
        const st = await zentral();
        const BD = (await import('@/views/BuchDetails')).default;
        const repo = st.createBookRepository();
        await repo.save({ id: '31000000-0000-4000-8000-000000000009', titel: 'Altbuch', status: 'am_lesen' });
        render(<BD buchId="31000000-0000-4000-8000-000000000009" bildspeicher={speicherFake()} bildquelle={{ scannen: async () => null, galerie: async () => null }} onZurueck={() => {}} />);
        const d = await screen.findByRole('region', { name: 'Buchdetails' });
        const herz = await vi.waitFor(() => {
          const h = d.querySelector<HTMLElement>('[data-fortschritt-herz]');
          expect(h).not.toBeNull();
          return h!;
        });
        await act(async () => {
          fireEvent.click(herz);
          await new Promise((r) => setTimeout(r, 20));
        });
        expect(await screen.findByRole('dialog', { name: 'Buchlänge' })).toBeInTheDocument();
      });
    });

    it('[REQ-031/AK-9] heute ist die Seitenzahl Pflicht: ohne Seiten wird kein Buch angelegt (REQ-060)', async () => {
      const repo = repoFake();
      await zeige(repo);
      await legeAn({ Titel: 'Testbuch', Seiten: '' });
      expect(repo.save).not.toHaveBeenCalled();
      expect(blatt()).toBeVisible();
    });
  });

  // Fassung 2026-11-23 (REQ-092): Prüfung und Hervorhebung gehen vom Feld „JAHR“ auf „Erschienen“ über
  // (gültig: TT.MM.JJJJ oder JJJJ, nicht in der Zukunft). Wo die Hervorhebung erscheint (Erschienen-Blatt beim Sichern oder
  // Zeile nach „Hinzufügen“), legt der REQ nicht fest; geprüft wird beides tolerant.
  describe('AK-12 Ungültiges „Erschienen“ wird hervorgehoben', () => {
    it.each(['199', '19', '1'])('[REQ-031/AK-12] „Erschienen“ „%s“: Feld in „Primär“ hervorgehoben, kein Hinweistext', async (wert) => {
      await zeige();
      await oeffneBlatt();
      gib('Titel', 'Testbuch');
      gib('Seiten', '100');
      await ungueltigesErschienen(wert);
      expect(erschMarkierung().length).toBeGreaterThan(0);
      expect(erschInPrimaer()).toBe(true);
      expect(screen.queryByRole('alert')).toBeNull();
    });

    it.each(['2019', '15.03.2021'])('[REQ-031/AK-12] Gegenprobe: gültiges „Erschienen“ %s wird nicht markiert und gespeichert', async (wert) => {
      const repo = repoFake();
      await zeige(repo);
      await oeffneBlatt();
      gib('Titel', 'Testbuch');
      gib('Seiten', '100');
      expect(await erschienen(wert)).toBe(false);
      expect(erschMarkierung()).toHaveLength(0);
      await hinzufuegen();
      const [b] = neue(repo);
      if (wert === '2019') expect([b.erscheinungsjahr, b.erscheinungsdatum]).toEqual([2019, undefined]);
      else expect(b.erscheinungsdatum).toBe('15.03.2021');
    });
  });

  describe('AK-13 Bei ungültigem „Erschienen“ wird kein Buch angelegt', () => {
    it.each(['31.02.2025', '199', '01.01.2999'])('[REQ-031/AK-13] „Erschienen“ „%s“: kein Buch, Blatt offen, Eingaben unverändert', async (wert) => {
      const repo = repoFake();
      await zeige(repo);
      await oeffneBlatt();
      gib('Titel', 'Testbuch');
      gib('Nachname', 'A. B.');
      gib('Seiten', '100');
      await ungueltigesErschienen(wert);
      expect(repo.save).not.toHaveBeenCalled();
      expect(blatt()).toBeInTheDocument();
      expect(screen.queryByRole('region', { name: 'Buchdetails' })).toBeNull();
      if (erschFeld()) expect(erschFeld()!.value).toBe(wert);
      expect(feld('Titel').value).toBe('Testbuch');
      expect(feld('Nachname').value).toBe('A. B.');
      expect(feld('Seiten').value).toBe('100');
    });
  });

  describe('AK-14 Hervorhebung verschwindet bei Änderung im Feld „Erschienen“', () => {
    it.each([
      ['Ziffer ergänzt', '1990'],
      ['Ziffer gelöscht', '19'],
      ['Feld geleert', ''],
    ])('[REQ-031/AK-14] „199“ hervorgehoben, %s → nicht mehr hervorgehoben', async (_w, neu) => {
      await zeige();
      await oeffneBlatt();
      gib('Titel', 'Testbuch');
      gib('Seiten', '100');
      await ungueltigesErschienen('199');
      expect(erschMarkierung().length).toBeGreaterThan(0);
      if (!erschFeld()) {
        await act(async () => {
          fireEvent.click(erschZeile());
          await new Promise((r) => setTimeout(r, 20));
        });
      }
      fireEvent.change(erschFeld()!, { target: { value: neu } });
      expect(erschMarkierung()).toHaveLength(0);
      expect(erschInPrimaer()).toBe(false);
    });
  });
});
