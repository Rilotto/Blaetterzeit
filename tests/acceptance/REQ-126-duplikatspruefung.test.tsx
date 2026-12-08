/**
 * Akzeptanztests REQ-126 – Duplikatsprüfung beim Anlegen eines Buches mit Rückfrage.
 * Abgeleitet aus dem REQ-Text (Sprint 15, Paket A).
 * Schnittstellen laut Entwickler: Fenster [data-rueckfrage-fenster="duplikat"] mit [data-duplikat-text],
 * [data-duplikat-cover] (sonst [data-cover-platzhalter]), [data-duplikat-titel], [data-duplikat-format],
 * Knöpfe [data-duplikat-anlegen|oeffnen|abbrechen]; außen [data-rueckfrage-hintergrund];
 * Fachlogik istDuplikat/findeDuplikat/isbnSchluessel in @/domain/duplikat.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Treffer } from '@/barcode/treffer';
import type { Bildquelle } from '@/bild/bildquelle';
import type { Buch } from '@/domain/buch';
import { findeDuplikat, isbnSchluessel, istDuplikat } from '@/domain/duplikat';
import { ZURUECK_FRIST_MS } from '@/plattform/zurueckTaste';
import type { BookRepository, ImageStore } from '@/storage';
import BuecherAnsicht from '@/views/BuecherAnsicht';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const W = { timeout: 4000 };
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC';
const PNG2 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNgaGAAAAEEAIFw9selAAAAAElFTkSuQmCC';
const ISBN13 = '978-3-551-55167-2';
const ISBN10 = '3-551-55167-7';
const ISBN_A = '9781649374042';
const ISBN_B = '9781705850107';

const buch = (titel: string, f: Partial<Buch> = {}): Buch => ({ id: crypto.randomUUID(), titel, status: 'ungelesen', ...f });
const norm = (t: string | null | undefined) => (t ?? '').replace(/[\s  ]+/g, ' ').trim();
const q = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s);

// ----------------------------------------------------------------------------- Fakes
function repoFake(start: Buch[]) {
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
    get: vi.fn(async (id: string, b: string) => daten.get(`${id}|${b}`)),
    put: vi.fn(async (id: string, b: string, d: string) => void daten.set(`${id}|${b}`, d)),
    remove: vi.fn(async (id: string, b: string) => void daten.delete(`${id}|${b}`)),
  };
  return s as typeof s & ImageStore;
}
type Optionen = { video: HTMLVideoElement | null; beiIsbn: (isbn: string) => void };
function scannerFake() {
  const s = {
    optionen: null as Optionen | null,
    starten: vi.fn(async (o: Optionen) => void (s.optionen = o)),
    lichtSetzen: vi.fn(async () => {}),
    beenden: vi.fn(async () => {}),
  };
  return s;
}

async function warte(ms = 40) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}
async function tippe(el: Element | null) {
  expect(el).toBeTruthy();
  await act(async () => {
    fireEvent.click(el!);
    await new Promise((r) => setTimeout(r, 30));
  });
}
async function androidZurueck() {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ZURUECK_FRIST_MS + 100));
  });
  await act(async () => {
    window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
    await new Promise((r) => setTimeout(r, 30));
  });
}

interface Welt {
  repo: ReturnType<typeof repoFake>;
  bilder: ReturnType<typeof speicherFake>;
  scanner: ReturnType<typeof scannerFake>;
  vorhandene: Buch[];
}
async function app(vorhandene: Buch[], o: { cover?: Record<string, string>; treffer?: Treffer[] } = {}): Promise<Welt> {
  const repo = repoFake(vorhandene);
  const bilder = speicherFake();
  for (const [id, url] of Object.entries(o.cover ?? {})) bilder.daten.set(`${id}|cover`, url);
  const scanner = scannerFake();
  const bildquelle = { scannen: vi.fn(async () => PNG2), galerie: vi.fn(async () => PNG2) } as unknown as Bildquelle;
  const treffer = o.treffer ?? [];
  render(
    <BuecherAnsicht
      repository={repo}
      bildspeicher={bilder}
      bildquelle={bildquelle}
      barcodeScanner={scanner}
      isbnSuche={{ suchen: vi.fn(async () => treffer) }}
      onlineSuche={{ suchen: vi.fn(async () => treffer) }}
      coverSuche={{ suchen: vi.fn(() => new Promise<never>(() => {})) }}
    />,
  );
  await screen.findByRole('heading', { name: 'Deine Bücher' }, W);
  return { repo, bilder, scanner, vorhandene };
}
const blatt = () => screen.queryByRole('dialog', { name: 'Manueller Eintrag' });
const feld = (name: string) => within(blatt()!).getByLabelText(new RegExp(`^\\s*${name}\\s*$`, 'i')) as HTMLInputElement;
const fenster = () => q('[data-rueckfrage-fenster="duplikat"]');
const neue = (w: Welt) => [...w.repo.daten.values()].filter((b) => !w.vorhandene.some((v) => v.id === b.id));

async function oeffneBlatt() {
  await tippe(screen.getByRole('button', { name: 'Buch hinzufügen' }));
  const m = await screen.findByRole('menu', { name: 'Buch hinzufügen' }, W);
  await tippe(within(m).getByRole('menuitem', { name: /Von Hand eintragen/ }));
  await vi.waitFor(() => expect(blatt()).not.toBeNull(), W);
}
async function isbnEintragen(isbn: string) {
  await tippe(blatt()!.querySelector('[data-ausgabe-zeile="isbn"]'));
  const f = await vi.waitFor(() => {
    const e = q<HTMLInputElement>('[data-blatt-feld="isbn"]');
    expect(e).not.toBeNull();
    return e!;
  }, W);
  fireEvent.change(f, { target: { value: isbn } });
  await tippe(q('[data-blatt-sichern="isbn"]'));
  await vi.waitFor(() => expect(q('[data-blatt-feld="isbn"]')).toBeNull(), W);
}
async function coverVormerken() {
  await tippe(q('[data-cover-hinzufuegen]'));
  const m = await screen.findByRole('menu', { name: 'Bild hinzufügen' }, W);
  await tippe(within(m).getByRole('menuitem', { name: 'Aus Galerie auswählen' }));
  const z = await screen.findByRole('region', { name: 'Zuschnitt' }, W);
  await tippe(within(z).getByRole('button', { name: 'Bestätigen' }));
  await vi.waitFor(() => expect(q('[data-cover-hinzufuegen] img')).not.toBeNull(), W);
}
async function hinzufuegen() {
  await act(async () => {
    fireEvent.click(within(blatt()!).getByRole('button', { name: 'Hinzufügen' }));
    await new Promise((r) => setTimeout(r, 60));
  });
}
/** Manueller Eintrag mit Titel/Autor/ISBN, optional vorgemerktem Cover, dann „Hinzufügen“. */
async function eintragen(e: { titel: string; autor?: string; isbn?: string; cover?: boolean }) {
  await oeffneBlatt();
  fireEvent.change(feld('Titel'), { target: { value: e.titel } });
  if (e.autor !== undefined) fireEvent.change(feld('Nachname'), { target: { value: e.autor } });
  fireEvent.change(feld('Seiten'), { target: { value: '321' } });
  if (e.isbn) await isbnEintragen(e.isbn);
  if (e.cover) await coverVormerken();
  await hinzufuegen();
}

// ============================================================================= Fachlogik
describe('REQ-126 Duplikat-Regel (Fachlogik)', () => {
  it('[REQ-126/AK-1] ISBN mit/ohne Bindestriche und ISBN-10 ↔ ISBN-13 gelten als gleich', () => {
    const v = { titel: 'X', isbn: ISBN13 };
    expect(istDuplikat({ titel: 'Y', isbn: '9783551551672' }, v)).toBe(true);
    expect(istDuplikat({ titel: 'Y', isbn: ISBN10 }, v)).toBe(true);
    expect(istDuplikat({ titel: 'Y', isbn: '3551551677' }, v)).toBe(true);
    expect(istDuplikat({ titel: 'Y', isbn: ' 978 3551 551672 ' }, v)).toBe(true);
    expect(isbnSchluessel(ISBN10)).toBe(isbnSchluessel(ISBN13));
  });

  it('[REQ-126/AK-1] Groß-/Kleinschreibung von „X“ in der ISBN-10 zählt nicht', () => {
    expect(istDuplikat({ titel: 'a', isbn: '0-8044-2957-x' }, { titel: 'b', isbn: '080442957X' })).toBe(true);
    expect(istDuplikat({ titel: 'a', isbn: '080442957X' }, { titel: 'b', isbn: '9780804429573' })).toBe(true);
  });

  it('[REQ-126/AK-1] Grenzfall: ISBN-13 mit Präfix 979 ist nicht gleich der ISBN-10 mit denselben Ziffern', () => {
    expect(istDuplikat({ titel: 'a', isbn: '9791034725087' }, { titel: 'a', isbn: '1034725080' })).toBe(false);
  });

  it('[REQ-126/AK-2] verschiedene ISBN bei gleichem Titel und Autor: kein Duplikat', () => {
    const a = { titel: 'Fourth Wing', vorname: 'Rebecca', nachname: 'Yarros', isbn: ISBN_A };
    expect(istDuplikat({ ...a, isbn: ISBN_B }, a)).toBe(false);
  });

  it('[REQ-126/AK-3] eine Seite ohne ISBN: Titel und Autor angeglichen (Groß/klein, Leerzeichen, Satzzeichen)', () => {
    const v = { titel: 'Fourth Wing', vorname: 'Rebecca', nachname: 'Yarros', isbn: ISBN_A };
    expect(istDuplikat({ titel: 'fourth-wing', vorname: 'REBECCA', nachname: 'YARROS.' }, v)).toBe(true);
    expect(istDuplikat({ titel: 'Fourth Wing', vorname: 'Jennifer L.', nachname: 'Armentrout' }, v)).toBe(false);
    // auch umgekehrt: das vorhandene Buch hat keine ISBN, das neue schon
    expect(istDuplikat({ titel: 'Fourth Wing', vorname: 'Rebecca', nachname: 'Yarros', isbn: ISBN_B }, { titel: 'FOURTH WING!', vorname: 'rebecca', nachname: 'yarros' })).toBe(true);
    // leere ISBN zählt als keine ISBN
    expect(istDuplikat({ titel: 'Fourth Wing', vorname: 'Rebecca', nachname: 'Yarros', isbn: '' }, v)).toBe(true);
  });

  it('[REQ-126/AK-3] Umlaute und Akzente bleiben unterschieden', () => {
    expect(istDuplikat({ titel: 'Die Bucher', nachname: 'A' }, { titel: 'Die Bücher', nachname: 'A' })).toBe(false);
    expect(istDuplikat({ titel: 'Cafe', nachname: 'A' }, { titel: 'Café', nachname: 'A' })).toBe(false);
    expect(istDuplikat({ titel: 'DIE BÜCHER', nachname: 'a' }, { titel: 'die bücher', nachname: 'A' })).toBe(true);
  });

  it('[REQ-126/AK-3] Autor fehlt bei beiden: Titel entscheidet; fehlt er nur bei einem: kein Duplikat', () => {
    expect(istDuplikat({ titel: 'Momo' }, { titel: 'momo' })).toBe(true);
    expect(istDuplikat({ titel: 'Momo', vorname: 'Michael', nachname: 'Ende' }, { titel: 'Momo' })).toBe(false);
    expect(istDuplikat({ titel: 'Momo' }, { titel: 'Momo', vorname: 'Michael', nachname: 'Ende' })).toBe(false);
    expect(istDuplikat({ titel: 'Momo II' }, { titel: 'Momo' })).toBe(false);
  });

  it('[REQ-126/AK-4] Format, Lesestatus und übrige Angaben spielen keine Rolle', () => {
    const v = buch('A', { isbn: ISBN_A, format: 'print', unterformat: 'hardcover', status: 'gelesen', verlag: 'X' });
    expect(findeDuplikat({ titel: 'Ganz anders', isbn: ISBN_A }, [v])).toBe(v);
  });

  it('[REQ-126/AK-1] ohne Duplikat: findeDuplikat liefert nichts (auch bei leerer Sammlung)', () => {
    expect(findeDuplikat({ titel: 'A', isbn: ISBN_A }, [])).toBeUndefined();
    expect(findeDuplikat({ titel: 'A', isbn: ISBN_A }, [buch('A', { isbn: ISBN_B })])).toBeUndefined();
  });

  it('[REQ-126/AK-4] mehrere Duplikate: das zuletzt eingetragene wird gezeigt', () => {
    const alt = buch('A', { isbn: ISBN_A, eingetragenAm: '2025-01-01T10:00:00.000Z' });
    const neu = buch('A', { isbn: ISBN_A, eingetragenAm: '2026-05-01T10:00:00.000Z' });
    const mitte = buch('A', { isbn: ISBN_A, eingetragenAm: '2026-01-01T10:00:00.000Z' });
    expect(findeDuplikat({ titel: 'A', isbn: ISBN_A }, [alt, neu, mitte])).toBe(neu);
    expect(findeDuplikat({ titel: 'A', isbn: ISBN_A }, [neu, mitte, alt])).toBe(neu);
  });
});

// ============================================================================= UI
const FW = buch('Fourth Wing', {
  vorname: 'Rebecca', nachname: 'Yarros',
  isbn: ISBN_A,
  status: 'gelesen',
  format: 'print',
  unterformat: 'hardcover',
  eingetragenAm: '2026-01-01T10:00:00.000Z',
});

describe('REQ-126 Rückfrage im Manuellen Eintrag', () => {
  it('[REQ-126/AK-1] ISBN 9783551551672 bzw. ISBN-10 3-551-55167-7 zu vorhandenem 978-3-551-55167-2: jeweils Rückfrage, nichts angelegt', async () => {
    for (const isbn of ['9783551551672', ISBN10]) {
      const hp = buch('Harry Potter', { nachname: 'Rowling', isbn: ISBN13 });
      const w = await app([hp]);
      await eintragen({ titel: 'Ganz anderer Titel', autor: 'Wer anders', isbn });
      await vi.waitFor(() => expect(fenster()).not.toBeNull(), W);
      expect(neue(w)).toHaveLength(0);
      expect(w.repo.save).not.toHaveBeenCalled();
      cleanup();
    }
  });

  it('[REQ-126/AK-2] gleicher Titel/Autor mit anderer ISBN: ohne Rückfrage angelegt', async () => {
    const w = await app([FW]);
    await eintragen({ titel: 'Fourth Wing', autor: 'Rebecca Yarros', isbn: ISBN_B });
    await warte(60);
    expect(fenster()).toBeNull();
    expect(neue(w)).toHaveLength(1);
    expect(neue(w)[0].isbn?.replace(/-/g, '')).toBe(ISBN_B);
  });

  it('[REQ-126/AK-3] ohne ISBN „fourth-wing“ / „REBECCA  YARROS.“: Rückfrage', async () => {
    const w = await app([FW]);
    await eintragen({ titel: 'fourth-wing', autor: 'REBECCA  YARROS.' });
    await vi.waitFor(() => expect(fenster()).not.toBeNull(), W);
    expect(neue(w)).toHaveLength(0);
  });

  it('[REQ-126/AK-3] ohne ISBN „Fourth Wing“ von „Jennifer L. Armentrout“: keine Rückfrage, angelegt', async () => {
    const w = await app([FW]);
    await eintragen({ titel: 'Fourth Wing', autor: 'Jennifer L. Armentrout' });
    await warte(60);
    expect(fenster()).toBeNull();
    expect(neue(w)).toHaveLength(1);
  });

  it('[REQ-126/AK-4] Rückfrage zeigt Text, Cover, Titel, „Print · Hardcover“ und die drei Knöpfe in Reihenfolge', async () => {
    await app([FW], { cover: { [FW.id]: PNG } });
    await eintragen({ titel: 'Fourth Wing E-Book', autor: 'X', isbn: ISBN_A });
    const f = await vi.waitFor(() => {
      expect(fenster()).not.toBeNull();
      return fenster()!;
    }, W);
    expect(norm(f.querySelector('[data-duplikat-text]')?.textContent)).toBe('Dieses Buch hast du schon');
    expect(f.querySelector('[data-duplikat-cover]')).toHaveAttribute('src', PNG);
    expect(f.querySelector('[data-cover-platzhalter]')).toBeNull();
    expect(norm(f.querySelector('[data-duplikat-titel]')?.textContent)).toBe('Fourth Wing');
    expect(norm(f.querySelector('[data-duplikat-format]')?.textContent)).toBe('Print · Hardcover');
    expect([...f.querySelectorAll('button')].map((b) => norm(b.textContent))).toEqual(['Trotzdem anlegen', 'Vorhandenes öffnen', 'Abbrechen']);
  });

  it('[REQ-126/AK-4] vorhandenes Buch ohne Cover und ohne Format: Cover-Platzhalter, keine Formatzeile', async () => {
    const ohne = buch('Momo', { vorname: 'Michael', nachname: 'Ende' });
    await app([ohne]);
    await eintragen({ titel: 'MOMO', autor: 'michael ende' });
    const f = await vi.waitFor(() => {
      expect(fenster()).not.toBeNull();
      return fenster()!;
    }, W);
    expect(f.querySelector('[data-duplikat-cover]')).toBeNull();
    expect(f.querySelector('[data-cover-platzhalter]')).not.toBeNull();
    expect(f.querySelector('[data-duplikat-format]')).toBeNull();
  });

  it('[REQ-126/AK-4] mehrere Duplikate: das Fenster zeigt das zuletzt eingetragene', async () => {
    const alt = buch('Alt', { isbn: ISBN_A, eingetragenAm: '2025-01-01T10:00:00.000Z' });
    const jung = buch('Jung', { isbn: ISBN_A, eingetragenAm: '2026-06-01T10:00:00.000Z' });
    await app([jung, alt]);
    await eintragen({ titel: 'Neu', isbn: ISBN_A });
    await vi.waitFor(() => expect(fenster()).not.toBeNull(), W);
    expect(norm(q('[data-duplikat-titel]')?.textContent)).toBe('Jung');
  });

  it('[REQ-126/AK-5] „Trotzdem anlegen“: beide Bücher, das neue mit allen Eingaben und vorgemerktem Cover', async () => {
    const w = await app([FW], { cover: { [FW.id]: PNG } });
    await eintragen({ titel: 'Fourth Wing (E-Book)', autor: 'Rebecca Yarros', isbn: ISBN_A, cover: true });
    await vi.waitFor(() => expect(fenster()).not.toBeNull(), W);
    await tippe(q('[data-duplikat-anlegen]'));
    await warte(80);
    expect(fenster()).toBeNull();
    expect(w.repo.daten.size).toBe(2);
    const n = neue(w);
    expect(n).toHaveLength(1);
    expect(n[0].titel).toBe('Fourth Wing (E-Book)');
    expect(n[0].nachname).toBe('Rebecca Yarros');
    expect(n[0].seitenanzahl).toBe(321);
    expect(n[0].isbn?.replace(/-/g, '')).toBe(ISBN_A);
    expect(w.bilder.daten.get(`${n[0].id}|cover`)).toBeTruthy();
    // vorhandenes Buch und sein Cover unverändert
    expect(w.repo.daten.get(FW.id)?.titel).toBe('Fourth Wing');
    expect(w.bilder.daten.get(`${FW.id}|cover`)).toBe(PNG);
    // wie ohne Duplikat: weiter zu den Buchdetails des neuen Buches
    const det = await screen.findByRole('region', { name: 'Buchdetails' }, W);
    expect(norm(det.textContent)).toContain('Fourth Wing (E-Book)');
  });

  it('[REQ-126/AK-6] „Vorhandenes öffnen“: Buchdetails des vorhandenen Buches, nichts angelegt, Zurück führt zu „Bücher“', async () => {
    const w = await app([FW]);
    await eintragen({ titel: 'Fourth Wing', autor: 'Rebecca Yarros', isbn: ISBN_A });
    await vi.waitFor(() => expect(fenster()).not.toBeNull(), W);
    await tippe(q('[data-duplikat-oeffnen]'));
    await warte(60);
    const det = await screen.findByRole('region', { name: 'Buchdetails' }, W);
    expect(norm(q('[data-buchdetails-titel]')?.textContent)).toBe('Fourth Wing');
    expect(blatt()).toBeNull();
    expect(fenster()).toBeNull();
    expect(neue(w)).toHaveLength(0);
    expect(w.repo.save).not.toHaveBeenCalled();
    await tippe(within(det).getAllByRole('button', { name: 'Zurück' })[0]);
    await vi.waitFor(() => expect(q('[data-seite="buecher"]')).not.toBeNull(), W);
    expect(blatt()).toBeNull();
    expect(neue(w)).toHaveLength(0);
  });

  const schliesswege: [string, () => Promise<void>][] = [
    ['„Abbrechen“', () => tippe(q('[data-duplikat-abbrechen]'))],
    ['Android-Zurück', androidZurueck],
    ['Antippen außerhalb', () => tippe(q('[data-rueckfrage-hintergrund]'))],
  ];
  it.each(schliesswege)('[REQ-126/AK-7] %s: Blatt mit allen Eingaben und vorgemerktem Cover sichtbar, nichts angelegt', async (_n, schliessen) => {
    const w = await app([FW]);
    await eintragen({ titel: 'Fourth Wing', autor: 'Rebecca Yarros', isbn: ISBN_A, cover: true });
    await vi.waitFor(() => expect(fenster()).not.toBeNull(), W);
    const coverVorher = q('[data-cover-hinzufuegen] img')?.getAttribute('src');
    await schliessen();
    await warte(60);
    expect(fenster()).toBeNull();
    expect(blatt()).not.toBeNull();
    expect(feld('Titel').value).toBe('Fourth Wing');
    expect(feld('Nachname').value).toBe('Rebecca Yarros');
    expect(feld('Seiten').value).toBe('321');
    expect(norm(blatt()!.querySelector('[data-ausgabe-zeile="isbn"]')?.textContent).replace(/-/g, '')).toContain(ISBN_A);
    expect(q('[data-cover-hinzufuegen] img')?.getAttribute('src')).toBe(coverVorher);
    expect(coverVorher).toBeTruthy();
    expect(neue(w)).toHaveLength(0);
    expect(w.repo.save).not.toHaveBeenCalled();
  });

  it('[REQ-126/AK-7] nach „Abbrechen“ erneut „Hinzufügen“: Rückfrage erscheint wieder; „Trotzdem anlegen“ legt genau ein Buch an', async () => {
    const w = await app([FW]);
    await eintragen({ titel: 'Fourth Wing', autor: 'Rebecca Yarros', isbn: ISBN_A });
    await vi.waitFor(() => expect(fenster()).not.toBeNull(), W);
    await tippe(q('[data-duplikat-abbrechen]'));
    await hinzufuegen();
    await vi.waitFor(() => expect(fenster()).not.toBeNull(), W);
    await tippe(q('[data-duplikat-anlegen]'));
    await warte(80);
    expect(neue(w)).toHaveLength(1);
  });
});

describe('REQ-126 Alle Wege', () => {
  const TREFFER: Treffer = { quelle: 'dnb', angaben: { titel: 'Fourth Wing (DE)', vorname: 'Rebecca', nachname: 'Yarros', isbn: ISBN_A, seitenanzahl: 700 } };

  it('[REQ-126/AK-8] Barcode-Scan mit vorhandener ISBN → „Hinzufügen“: Rückfrage, nichts angelegt', async () => {
    const w = await app([FW], { treffer: [TREFFER] });
    await tippe(screen.getByRole('button', { name: 'Buch hinzufügen' }));
    const m = await screen.findByRole('menu', { name: 'Buch hinzufügen' }, W);
    await tippe(m.querySelector('[data-option="barcode"]'));
    await vi.waitFor(() => expect(w.scanner.optionen).not.toBeNull(), W);
    await act(async () => {
      w.scanner.optionen!.beiIsbn(ISBN_A);
      await new Promise((r) => setTimeout(r, 60));
    });
    const a = await screen.findByRole('dialog', { name: 'Gefundene Bücher' }, W);
    await tippe(a.querySelector('[data-treffer]'));
    await vi.waitFor(() => expect(blatt()).not.toBeNull(), W);
    await hinzufuegen();
    await vi.waitFor(() => expect(fenster()).not.toBeNull(), W);
    expect(neue(w)).toHaveLength(0);
  });

  it('[REQ-126/AK-8] „Online suchen“ → Treffer übernehmen → „Hinzufügen“: Rückfrage, nichts angelegt', async () => {
    const w = await app([FW], { treffer: [TREFFER] });
    await tippe(screen.getByRole('button', { name: 'Buch hinzufügen' }));
    const m = await screen.findByRole('menu', { name: 'Buch hinzufügen' }, W);
    await tippe(m.querySelector('[data-option="online"]'));
    const sf = await screen.findByRole('searchbox', { name: 'Titel, Autor oder ISBN' }, W);
    fireEvent.change(sf, { target: { value: 'Fourth Wing' } });
    await act(async () => {
      fireEvent.keyDown(sf, { key: 'Enter', code: 'Enter', keyCode: 13 });
      await new Promise((r) => setTimeout(r, 60));
    });
    await vi.waitFor(() => expect(q('[data-online-treffer="0"]')).not.toBeNull(), W);
    await tippe(q('[data-online-treffer="0"]'));
    await vi.waitFor(() => expect(blatt()).not.toBeNull(), W);
    if (feld('Seiten').value === '') fireEvent.change(feld('Seiten'), { target: { value: '700' } });
    await hinzufuegen();
    await vi.waitFor(() => expect(fenster()).not.toBeNull(), W);
    expect(neue(w)).toHaveLength(0);
  });
});
