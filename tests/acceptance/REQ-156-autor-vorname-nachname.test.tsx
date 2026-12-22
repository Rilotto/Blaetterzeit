/**
 * Akzeptanztests REQ-156 – Autor als Vor- und Nachname, Anzeigeformat „Autorennamen“, Migration, Eingabewege,
 * Suche, Duplikatprüfung und Sortierungen. Abgeleitet aus dem REQ-Text.
 * Schnittstellen laut Entwickler (0.16.1 Paket D):
 *  - Fachlogik `@/domain/autor` (autorAufteilen, autorText, autorPasst, autorVergleich, vornameVergleich)
 *  - Profilzeile [data-profil-zeile="autorennamen"] mit [data-autorennamen-anzeige]; Blatt role=dialog „Autorennamen“,
 *    Einträge [data-autorformat="vorname-nachname|nachname-vorname"] (role=radio, aria-checked) mit [data-haken]
 *  - Einstellung „autorennamen“ über EinstellungRepository; Buchfelder `vorname`, `nachname`
 *  - Buchdetails [data-buchdetails-autor], Blatt „Autor“ [data-blatt-feld="vorname|nachname"], [data-blatt-sichern="autor"]
 *  - SQLite-Migration 18, IndexedDB-Version 14
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { autorAufteilen, autorPasst, autorText, autorVergleich, vornameVergleich, type Autorname } from '@/domain/autor';
import type { Buch } from '@/domain/buch';
import { istDuplikat } from '@/domain/duplikat';
import { suchen } from '@/domain/uebersicht';
import { auswahlListe, OHNE_AUTOR } from '@/bibliothek/auswahl';
import { sortieren, sortierDatenQuelle } from '@/bibliothek/einraeumen';
import { dnbTrefferLesen, openLibrarySucheLesen, openLibraryTrefferLesen, type Treffer } from '@/barcode/treffer';
import { googleBooksTrefferLesen } from '@/barcode/googlebooks';
import type { BookRepository, EinstellungRepository, ImageStore } from '@/storage';
import { InMemoryEinstellungRepository } from '@/storage';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import { IndexedDbBookRepository } from '@/storage/IndexedDbBookRepository';
import { SqliteBookRepository } from '@/storage/SqliteBookRepository';
import { MIGRATIONEN, migrieren } from '@/storage/sqlite/migrationen';
import type { SqlVerbindung, SqlWert } from '@/storage/sqlite/SqlVerbindung';
import BuchDetails from '@/views/BuchDetails';
import BuecherAnsicht from '@/views/BuecherAnsicht';
import { APP_VERSION } from '@/plattform/version';

/** Laufende Version gilt als gesehen: sonst läge das Update-Fenster (REQ-165, dort geprüft) über der App. */
function gesehen<R extends { speichern(k: 'zuletztGeseheneVersion', w: string): Promise<void> }>(repo: R): R {
  void repo.speichern('zuletztGeseheneVersion', APP_VERSION);
  return repo;
}

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));
beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('IDBKeyRange', IDBKeyRange);
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
});

type Komp = ComponentType<Record<string, unknown>>;
const W = { timeout: 4000 };
const norm = (t: string | null | undefined) => (t ?? '').replace(/[\s  ]+/g, ' ').trim();
const q = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const alle = (s: string, r: ParentNode = document) => [...r.querySelectorAll<HTMLElement>(s)];
const vor = (a: Node, b: Node) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
const schlaf = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function warte(ms = 40) {
  await act(async () => {
    await schlaf(ms);
  });
}
async function tippe(el: Element | null) {
  expect(el).not.toBeNull();
  await act(async () => {
    fireEvent.click(el!);
    await schlaf(25);
  });
}
async function eingeben(el: Element | null, wert: string) {
  expect(el).not.toBeNull();
  await act(async () => {
    fireEvent.change(el!, { target: { value: wert } });
  });
}
const leer = { get: async () => undefined, put: async () => {}, remove: async () => {} } as unknown as ImageStore;
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC';
const buch = (titel: string, f: Partial<Buch> = {}): Buch => ({ id: crypto.randomUUID(), titel, status: 'ungelesen', ...f });
const teile = (b: Partial<Autorname> | undefined) => [b?.vorname, b?.nachname];

/** SqlVerbindung auf node:sqlite (In-Memory), damit das echte SQL der Migration läuft. */
async function nodeSqlite(): Promise<SqlVerbindung> {
  const modul = 'node:sqlite';
  type Anw = { run(...p: SqlWert[]): unknown; all(...p: SqlWert[]): Record<string, unknown>[] };
  const { DatabaseSync } = (await import(/* @vite-ignore */ modul)) as { DatabaseSync: new (p: string) => { prepare(s: string): Anw } };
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

// ----------------------------------------------------------------------------- Buchdetails
async function details(b: Buch, o: { repo?: BookRepository; einst?: EinstellungRepository } = {}) {
  const repo = o.repo ?? new InMemoryBookRepository();
  if (!(await repo.get(b.id))) await repo.save(b);
  const inhalt = <BuchDetails buchId={b.id} repository={repo} bildspeicher={leer} bildquelle={{ scannen: async () => PNG, galerie: async () => PNG }} onZurueck={() => {}} />;
  if (o.einst) {
    vi.resetModules();
    const { DesignAnbieter } = await import('@/design/designwahl');
    const BD = (await import('@/views/BuchDetails')).default as unknown as Komp;
    render(
      <DesignAnbieter repository={o.einst}>
        <BD buchId={b.id} repository={repo} bildspeicher={leer} bildquelle={{ scannen: async () => PNG, galerie: async () => PNG }} onZurueck={() => {}} />
      </DesignAnbieter>,
    );
  } else render(inhalt);
  await screen.findByRole('region', { name: 'Buchdetails' }, W);
  await vi.waitFor(() => expect(q('[data-buchdetails-autor]')).not.toBeNull(), W);
  await warte(60);
  return repo;
}
const autorzeile = () => norm(q('[data-buchdetails-autor]')?.textContent);
const blattFeld = (k: 'vorname' | 'nachname') => q<HTMLInputElement>(`[data-blatt-feld="${k}"]`);
async function autorBlatt() {
  await tippe(q('[data-buchdetails-autor]'));
  await vi.waitFor(() => expect(blattFeld('vorname')).not.toBeNull(), W);
}
async function autorSichern(v: string, n: string) {
  await autorBlatt();
  await eingeben(blattFeld('vorname'), v);
  await eingeben(blattFeld('nachname'), n);
  await tippe(q('[data-blatt-sichern="autor"]'));
  await vi.waitFor(() => expect(blattFeld('vorname')).toBeNull(), W);
  await warte(40);
}

// ----------------------------------------------------------------------------- Manueller Eintrag
function repoFake(start: Buch[] = []) {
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
const blatt = () => screen.queryByRole('dialog', { name: 'Manueller Eintrag' });
const feld = (name: string) => within(blatt()!).getByLabelText(new RegExp(`^\\s*${name}\\s*$`, 'i')) as HTMLInputElement;
async function buecher(repo: BookRepository, extra: Record<string, unknown> = {}) {
  render(<BuecherAnsicht repository={repo} bildspeicher={leer} {...extra} />);
  await screen.findByRole('heading', { name: 'Deine Bücher' }, W);
}
async function vonHand() {
  await tippe(screen.getByRole('button', { name: 'Buch hinzufügen' }));
  const m = await screen.findByRole('menu', { name: 'Buch hinzufügen' }, W);
  await tippe(within(m).getByRole('menuitem', { name: /Von Hand eintragen/ }));
  await vi.waitFor(() => expect(blatt()).not.toBeNull(), W);
}
async function eintragen(e: { titel: string; vorname?: string; nachname?: string }) {
  await vonHand();
  await eingeben(feld('Titel'), e.titel);
  await eingeben(feld('Seiten'), '321');
  if (e.vorname !== undefined) await eingeben(feld('Vorname'), e.vorname);
  if (e.nachname !== undefined) await eingeben(feld('Nachname'), e.nachname);
  await act(async () => {
    fireEvent.click(within(blatt()!).getByRole('button', { name: 'Hinzufügen' }));
    await schlaf(80);
  });
}

// ----------------------------------------------------------------------------- App (Profil)
const nav = () => screen.getByRole('navigation', { name: 'Hauptnavigation' });
const zeileAutorennamen = () => q('[data-profil-zeile="autorennamen"]');
const anzeige = () => norm(q('[data-profil-zeile="autorennamen"] [data-autorennamen-anzeige]')?.textContent);
const fenster = () => screen.queryByRole('dialog', { name: 'Autorennamen' });
const eintrag = (id: string) => q(`[data-autorformat="${id}"]`, fenster()!)!;
const hatHaken = (id: string) => eintrag(id).querySelector('[data-haken]') !== null;
async function app(einst: EinstellungRepository, buecherVorher: Buch[] = []) {
  vi.resetModules();
  const st = (await import('@/storage')) as typeof import('@/storage');
  const repo = st.createBookRepository();
  for (const b of buecherVorher) await repo.save(b);
  const App = (await import('@/App')).default as unknown as Komp;
  render(<App einstellungRepository={einst} />);
  await screen.findByRole('navigation', { name: 'Hauptnavigation' }, W);
  await warte(80);
  return repo;
}
async function menue(name: string) {
  await tippe(within(nav()).getByRole('button', { name }));
  await warte(80);
}
async function profil() {
  await menue('Profil');
  await vi.waitFor(() => expect(zeileAutorennamen()).not.toBeNull(), W);
  await warte(40);
}
async function formatWaehlen(id: 'vorname-nachname' | 'nachname-vorname') {
  await tippe(zeileAutorennamen());
  await vi.waitFor(() => expect(fenster()).not.toBeNull(), W);
  await tippe(eintrag(id));
  await warte(40);
}

// =============================================================================
describe('REQ-156 AK-1 Manueller Eintrag mit zwei Feldern', () => {
  it('[REQ-156/AK-1] Felder „Vorname“ und „Nachname“ in dieser Reihenfolge, kein einzelnes Feld „Autor“ mehr', async () => {
    await buecher(repoFake());
    await vonHand();
    expect(vor(feld('Vorname'), feld('Nachname'))).toBe(true);
    expect(within(blatt()!).queryByLabelText(/^\s*Autor\s*$/i)).toBeNull();
  });

  it('[REQ-156/AK-1] „Rebecca“ | „Yarros“ → gespeichert getrennt, Buchdetails „Rebecca Yarros“, auch nach Neustart (IndexedDB)', async () => {
    vi.resetModules();
    const st = (await import('@/storage')) as typeof import('@/storage');
    const repo = st.createBookRepository();
    await buecher(repo);
    await eintragen({ titel: 'Fourth Wing', vorname: 'Rebecca', nachname: 'Yarros' });
    await vi.waitFor(async () => expect((await repo.list()).length).toBe(1), W);
    const [neu] = await repo.list();
    expect(teile(neu)).toEqual(['Rebecca', 'Yarros']);
    expect(neu).not.toHaveProperty('autor');
    cleanup();
    // Neustart: neue Repository-Instanz auf derselben Datenbank.
    vi.resetModules();
    const st2 = (await import('@/storage')) as typeof import('@/storage');
    const repo2 = st2.createBookRepository();
    const geladen = await repo2.get(neu.id);
    expect(teile(geladen)).toEqual(['Rebecca', 'Yarros']);
    await details(geladen!, { repo: repo2 });
    expect(autorzeile()).toBe('Rebecca Yarros');
  });

  it('[REQ-156/AK-1] Leerzeichen am Rand werden entfernt', async () => {
    const repo = repoFake();
    await buecher(repo);
    await eintragen({ titel: 'T', vorname: '  Rebecca ', nachname: ' Yarros  ' });
    await vi.waitFor(() => expect(repo.daten.size).toBe(1), W);
    expect(teile([...repo.daten.values()][0])).toEqual(['Rebecca', 'Yarros']);
  });

  it('[REQ-156/AK-1] nur Nachname bzw. nur Vorname: der andere Teil fehlt (wird nicht leer gespeichert)', async () => {
    const repo = repoFake();
    await buecher(repo);
    await eintragen({ titel: 'Ilias', nachname: 'Homer' });
    cleanup();
    await buecher(repo);
    await eintragen({ titel: 'Gedichte', vorname: 'Sappho', nachname: '   ' });
    await vi.waitFor(() => expect(repo.daten.size).toBe(2), W);
    const nach = (t: string) => [...repo.daten.values()].find((b) => b.titel === t)!;
    expect(teile(nach('Ilias'))).toEqual([undefined, 'Homer']);
    expect(nach('Ilias')).not.toHaveProperty('vorname');
    expect(teile(nach('Gedichte'))).toEqual(['Sappho', undefined]);
    expect(nach('Gedichte')).not.toHaveProperty('nachname');
  });

  it('[REQ-156/AK-1] beide Felder leer: Buch ohne Autor', async () => {
    const repo = repoFake();
    await buecher(repo);
    await eintragen({ titel: 'Anonym', vorname: ' ', nachname: '' });
    await vi.waitFor(() => expect(repo.daten.size).toBe(1), W);
    const b = [...repo.daten.values()][0];
    expect(b).not.toHaveProperty('vorname');
    expect(b).not.toHaveProperty('nachname');
  });

  it('[REQ-156/AK-1] SQLite: Speichern und Laden über die Repository-Schnittstelle erhält beide Teile', async () => {
    const db = await nodeSqlite();
    await migrieren(db);
    const r = new SqliteBookRepository(db);
    const b = buch('Fourth Wing', { vorname: 'Rebecca', nachname: 'Yarros' });
    await r.save(b);
    expect(teile(await new SqliteBookRepository(db).get(b.id))).toEqual(['Rebecca', 'Yarros']);
    await r.save({ ...b, vorname: undefined });
    const g = await new SqliteBookRepository(db).get(b.id);
    expect(teile(g)).toEqual([undefined, 'Yarros']);
  });
});

// =============================================================================
describe('REQ-156 AK-2 Ändern und Leeren in den Buchdetails', () => {
  it('[REQ-156/AK-2] Blatt vorbefüllt „Ann“ | „Leckie“, Vorname vor Nachname', async () => {
    await details(buch('Die Maschinen', { vorname: 'Ann', nachname: 'Leckie' }));
    expect(autorzeile()).toBe('Ann Leckie');
    await autorBlatt();
    expect(blattFeld('vorname')!.value).toBe('Ann');
    expect(blattFeld('nachname')!.value).toBe('Leckie');
    expect(vor(blattFeld('vorname')!, blattFeld('nachname')!)).toBe(true);
  });

  it('[REQ-156/AK-2] „Anne“ + „Sichern“ → Autorzeile „Anne Leckie“, gespeichert', async () => {
    const b = buch('Die Maschinen', { vorname: 'Ann', nachname: 'Leckie' });
    const repo = await details(b);
    await autorSichern('Anne', 'Leckie');
    expect(autorzeile()).toBe('Anne Leckie');
    expect(teile(await repo.get(b.id))).toEqual(['Anne', 'Leckie']);
  });

  it('[REQ-156/AK-2] beide leeren + „Sichern“ → „unbekannter Autor“, Autor entfernt', async () => {
    const b = buch('Die Maschinen', { vorname: 'Ann', nachname: 'Leckie' });
    const repo = await details(b);
    await autorSichern('', '   ');
    expect(autorzeile()).toBe('unbekannter Autor');
    expect(q('[data-buchdetails-autor]')!.getAttribute('data-autor-platzhalter')).toBe('true');
    const g = await repo.get(b.id);
    expect(g).not.toHaveProperty('vorname');
    expect(g).not.toHaveProperty('nachname');
  });

  it('[REQ-156/AK-2] nur Vorname leeren → nur Nachname bleibt, ohne Komma', async () => {
    const b = buch('Die Maschinen', { vorname: 'Ann', nachname: 'Leckie' });
    const repo = await details(b);
    await autorSichern('', 'Leckie');
    expect(autorzeile()).toBe('Leckie');
    expect(teile(await repo.get(b.id))).toEqual([undefined, 'Leckie']);
  });

  it('[REQ-156/AK-2] Buch ohne Autor: Blatt leer, Eintragen setzt den Autor', async () => {
    const b = buch('Neu');
    const repo = await details(b);
    expect(autorzeile()).toBe('unbekannter Autor');
    await autorBlatt();
    expect([blattFeld('vorname')!.value, blattFeld('nachname')!.value]).toEqual(['', '']);
    await tippe(q('[data-blatt-sichern="autor"]'));
    await vi.waitFor(() => expect(blattFeld('vorname')).toBeNull(), W);
    expect(autorzeile()).toBe('unbekannter Autor');
    await autorSichern(' Ann ', ' Leckie ');
    expect(autorzeile()).toBe('Ann Leckie');
    expect(teile(await repo.get(b.id))).toEqual(['Ann', 'Leckie']);
  });
});

// =============================================================================
describe('REQ-156 AK-3 Zeile „Autorennamen“', () => {
  it('[REQ-156/AK-3] direkt unter „Logo“, ohne Wahl „Vorname Nachname ›“', async () => {
    await app(gesehen(new InMemoryEinstellungRepository()));
    await profil();
    const logo = q('[data-profil-zeile="logo"]')!;
    expect(logo.nextElementSibling).toBe(zeileAutorennamen());
    expect(norm(zeileAutorennamen()!.textContent)).toContain('Autorennamen');
    await vi.waitFor(() => expect(anzeige()).toBe('Vorname Nachname ›'), W);
  });

  it('[REQ-156/AK-3] Blatt mit beiden Einträgen in Reihenfolge, Haken bei „Vorname Nachname“', async () => {
    await app(gesehen(new InMemoryEinstellungRepository()));
    await profil();
    await tippe(zeileAutorennamen());
    await vi.waitFor(() => expect(fenster()).not.toBeNull(), W);
    expect(alle('[data-autorformat]', fenster()!).map((e) => norm(e.textContent))).toEqual(['Vorname Nachname', 'Nachname, Vorname']);
    expect(hatHaken('vorname-nachname')).toBe(true);
    expect(hatHaken('nachname-vorname')).toBe(false);
    expect(eintrag('vorname-nachname').getAttribute('aria-checked')).toBe('true');
  });

  it('[REQ-156/AK-3] „Nachname, Vorname“ antippen → Haken wechselt sofort, Zeile und Speicher übernehmen; bleibt nach Neustart', async () => {
    const einst = gesehen(new InMemoryEinstellungRepository());
    await app(einst);
    await profil();
    await formatWaehlen('nachname-vorname');
    expect(hatHaken('nachname-vorname')).toBe(true);
    expect(hatHaken('vorname-nachname')).toBe(false);
    expect(await einst.lesen('autorennamen')).toBe('nachname-vorname');
    await vi.waitFor(() => expect(anzeige()).toBe('Nachname, Vorname ›'), W);
    cleanup();
    await app(einst);
    await profil();
    await vi.waitFor(() => expect(anzeige()).toBe('Nachname, Vorname ›'), W);
    await tippe(zeileAutorennamen());
    await vi.waitFor(() => expect(fenster()).not.toBeNull(), W);
    expect(hatHaken('nachname-vorname')).toBe(true);
  });

  it('[REQ-156/AK-3] ungültiger gespeicherter Wert → Standard „Vorname Nachname“', async () => {
    const einst = gesehen(new InMemoryEinstellungRepository());
    await einst.speichern('autorennamen', 'quatsch');
    await app(einst);
    await profil();
    await warte(60);
    expect(anzeige()).toBe('Vorname Nachname ›');
  });
});

// =============================================================================
describe('REQ-156 AK-4 Anzeige überall im gewählten Format', () => {
  /** Seite „Bücher“ → „Alle ansehen ›“ → Listenansicht (Autorzeile je Karte, REQ-037). */
  async function buecherListe() {
    await menue('Bücher');
    await vi.waitFor(() => expect(q('[data-alle-ansehen]')).not.toBeNull(), W);
    await tippe(q('[data-alle-ansehen]'));
    await vi.waitFor(() => expect(q('[data-ansicht-wahl="liste"]')).not.toBeNull(), W);
    await tippe(within(screen.getByRole('main')).getByRole('button', { name: 'Alle' }));
    await vi.waitFor(() => expect(q('[data-ansicht-wahl="liste"]')).not.toBeNull(), W);
    await tippe(q('[data-ansicht-wahl="liste"]'));
  }
  const fw = () => buch('Fourth Wing', { vorname: 'Rebecca', nachname: 'Yarros', status: 'am_lesen', seitenanzahl: 500, aktuelleSeite: 20 });

  it('[REQ-156/AK-4] App: Startseite, Seite „Bücher“ und Buchdetails „Yarros, Rebecca“; nach Wechsel überall „Rebecca Yarros“', async () => {
    const einst = gesehen(new InMemoryEinstellungRepository());
    await einst.speichern('autorennamen', 'nachname-vorname');
    const b = fw();
    await app(einst, [b]);
    const main = () => screen.getByRole('main');
    // Startseite „Gerade am Lesen“
    await vi.waitFor(() => expect(norm(main().textContent)).toContain('Yarros, Rebecca'), W);
    expect(norm(main().textContent)).not.toContain('Rebecca Yarros');
    // Seite „Bücher“
    await buecherListe();
    await vi.waitFor(() => expect(alle('[data-autor]').map((e) => norm(e.textContent))).toContain('Yarros, Rebecca'), W);
    // Buchdetails
    await tippe(q(`[data-rastereintrag="${b.id}"], [data-listenkarte="${b.id}"]`));
    await vi.waitFor(() => expect(autorzeile()).toBe('Yarros, Rebecca'), W);
    // Wechsel auf „Vorname Nachname“
    await profil();
    await formatWaehlen('vorname-nachname');
    await buecherListe();
    await vi.waitFor(() => expect(alle('[data-autor]').map((e) => norm(e.textContent))).toContain('Rebecca Yarros'), W);
    await tippe(q(`[data-rastereintrag="${b.id}"], [data-listenkarte="${b.id}"]`));
    await vi.waitFor(() => expect(autorzeile()).toBe('Rebecca Yarros'), W);
    await menue('Start');
    await vi.waitFor(() => expect(norm(main().textContent)).toContain('Rebecca Yarros'), W);
    expect(norm(main().textContent)).not.toContain('Yarros, Rebecca');
  });

  it('[REQ-156/AK-4] 3D-Ansicht: Autor im gewählten Format', async () => {
    for (const [format, erwartet] of [
      ['nachname-vorname', 'Yarros, Rebecca'],
      ['vorname-nachname', 'Rebecca Yarros'],
    ] as const) {
      const einst = gesehen(new InMemoryEinstellungRepository());
      await einst.speichern('autorennamen', format);
      await details(buch('Fourth Wing', { vorname: 'Rebecca', nachname: 'Yarros', format: 'print', unterformat: 'taschenbuch' }), { einst });
      await vi.waitFor(() => expect(autorzeile()).toBe(erwartet), W);
      const cover = q('[data-bereich="cover"]')!;
      await act(async () => {
        fireEvent.click(cover);
        fireEvent.click(cover);
      });
      const a = await screen.findByRole('dialog', { name: '3D-Ansicht' }, W);
      expect(norm(q('[data-ansicht3d-autor]', a)?.textContent)).toBe(erwartet);
      cleanup();
    }
  });

  it('[REQ-156/AK-4] Bücherauswahl (Reiter „Bibliothek“): Zeile und Gruppenüberschrift im gewählten Format', async () => {
    vi.resetModules();
    const st = (await import('@/storage')) as typeof import('@/storage');
    const { DesignAnbieter } = await import('@/design/designwahl');
    const Regal = (await import('@/bibliothek/BibliothekRegal')).default as unknown as Komp;
    const repo = st.createBookRepository();
    const listen = st.createListenRepository();
    const regale = st.createRegalRepository();
    const einst = st.createEinstellungRepository();
    await einst.speichern('autorennamen', 'nachname-vorname');
    const b = buch('Fourth Wing', { vorname: 'Rebecca', nachname: 'Yarros', breiteMm: 150, hoeheMm: 220, dickeMm: 30 });
    await repo.save(b);
    const liste = { id: crypto.randomUUID(), art: 'bibliothek' as const, name: 'Zuhause' };
    await listen.listeSpeichern(liste);
    const brett = { id: crypto.randomUUID(), name: '', gesperrt: false };
    await regale.regalSpeichern({ listeId: liste.id, einstellungen: { brettabstandCm: 30, wand: 'helles-holz', brett: 'walnuss' }, bretter: [brett], objekte: [] });
    await einst.speichern('bibliothekZuletzt', liste.id);
    const Wrapper = ({ children }: { children: ReactNode }) => <DesignAnbieter repository={einst}>{children}</DesignAnbieter>;
    render(
      <Wrapper>
        <Regal bildspeicher={leer} einstellungRepository={einst} />
      </Wrapper>,
    );
    await vi.waitFor(() => expect(q('[data-kopf-plus]')).not.toBeNull(), W);
    await warte(60);
    await tippe(q('[data-kopf-plus]'));
    await vi.waitFor(() => expect(q(`[data-buecherauswahl-buch="${b.id}"]`)).not.toBeNull(), W);
    const zeile = q(`[data-buecherauswahl-buch="${b.id}"]`)!;
    expect(norm(zeile.textContent)).toContain('Yarros, Rebecca');
    expect(norm(zeile.textContent)).not.toContain('Rebecca Yarros');
    await tippe(q('[data-buecherauswahl-pille="autoren"]'));
    await vi.waitFor(() => expect(q('[data-buecherauswahl-gruppe="Yarros, Rebecca"]')).not.toBeNull(), W);
  });
});

// =============================================================================
describe('REQ-156 AK-5 Fehlender Teil ohne Komma', () => {
  it('[REQ-156/AK-5] „Nachname, Vorname“: nur Nachname „Homer“, nur Vorname „Sappho“ – jeweils ohne Komma', async () => {
    for (const [b, erwartet] of [
      [buch('Ilias', { nachname: 'Homer' }), 'Homer'],
      [buch('Gedichte', { vorname: 'Sappho' }), 'Sappho'],
    ] as const) {
      const einst = gesehen(new InMemoryEinstellungRepository());
      await einst.speichern('autorennamen', 'nachname-vorname');
      await details(b, { einst });
      await vi.waitFor(() => expect(autorzeile()).toBe(erwartet), W);
      expect(autorzeile()).not.toContain(',');
      cleanup();
    }
  });

  it('[REQ-156/AK-5] Fachlogik: beide Formate, fehlende/leere Teile', () => {
    for (const f of ['vorname-nachname', 'nachname-vorname'] as const) {
      expect(autorText({ nachname: 'Homer' }, f)).toBe('Homer');
      expect(autorText({ vorname: 'Sappho' }, f)).toBe('Sappho');
      expect(autorText({ vorname: '  ', nachname: 'Homer' }, f)).toBe('Homer');
      expect(autorText({}, f)).toBeUndefined();
      expect(autorText({ vorname: ' ', nachname: '' }, f)).toBeUndefined();
    }
    expect(autorText({ vorname: 'Rebecca', nachname: 'Yarros' }, 'vorname-nachname')).toBe('Rebecca Yarros');
    expect(autorText({ vorname: 'Rebecca', nachname: 'Yarros' }, 'nachname-vorname')).toBe('Yarros, Rebecca');
    expect(autorText({ vorname: 'Rebecca', nachname: 'Yarros' })).toBe('Rebecca Yarros');
  });

  it('[REQ-156/AK-5] Buchdetails ohne Autor: „unbekannter Autor“', async () => {
    await details(buch('Anonym'));
    expect(autorzeile()).toBe('unbekannter Autor');
  });
});

// =============================================================================
const EINDEUTIG: [string | null, string | undefined, string | undefined][] = [
  ['Rebecca Yarros', 'Rebecca', 'Yarros'],
  ['Yarros, Rebecca', 'Rebecca', 'Yarros'],
  ['J. R. R. Tolkien', 'J. R. R.', 'Tolkien'],
  ['Homer', undefined, 'Homer'],
  [null, undefined, undefined],
];
const UNKLAR = ['Neil Gaiman, Terry Pratchett', 'Ilona Andrews & Gordon Andrews', 'Le Guin, Ursula K.', 'Grimm (Hrsg.)'];
const sid = (n: number) => `15600000-0000-4000-8000-${String(n).padStart(12, '0')}`;

async function sqliteMitAltbestand(autoren: (string | null)[]) {
  const db = await nodeSqlite();
  await migrieren(db, MIGRATIONEN.filter((m) => m.version <= 17));
  for (const [i, a] of autoren.entries()) {
    await db.ausfuehren('INSERT INTO buch (id, titel, status, geaendert, autor) VALUES (?, ?, ?, ?, ?)', [sid(i), `T${i}`, 'ungelesen', '2026-01-01T00:00:00.000Z', a]);
  }
  expect(await migrieren(db)).toBe(MIGRATIONEN[MIGRATIONEN.length - 1].version); // ab 0.17.2 folgt Migration 19 (REQ-162, REQ-163)
  return { db, repo: new SqliteBookRepository(db) };
}
async function indexedDbMitAltbestand(autoren: (string | null)[]) {
  const fabrik = new IDBFactory();
  await new Promise<void>((resolve, reject) => {
    const req = fabrik.open('alt13', 13);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const s of ['bilder', 'profil']) db.createObjectStore(s);
      db.createObjectStore('buecher', { keyPath: 'buch.id' });
      db.createObjectStore('listen', { keyPath: 'id' });
      db.createObjectStore('listenBuecher', { keyPath: ['listeId', 'buchId'] });
      db.createObjectStore('zitate', { keyPath: 'id' });
      db.createObjectStore('jahresziele', { keyPath: 'jahr' });
      db.createObjectStore('regale', { keyPath: 'listeId' });
    };
    req.onsuccess = () => {
      const tx = req.result.transaction('buecher', 'readwrite');
      autoren.forEach((a, i) => tx.objectStore('buecher').put({ buch: { id: sid(i), titel: `T${i}`, status: 'ungelesen', ...(a !== null ? { autor: a } : {}) }, nr: i }));
      tx.oncomplete = () => {
        req.result.close();
        resolve();
      };
    };
    req.onerror = () => reject(req.error);
  });
  return { fabrik, repo: new IndexedDbBookRepository(fabrik, 'alt13') };
}
async function rohIdb(fabrik: IDBFactory, id: string) {
  return new Promise<Record<string, unknown>>((resolve, reject) => {
    const req = fabrik.open('alt13');
    req.onsuccess = () => {
      const g = req.result.transaction('buecher', 'readonly').objectStore('buecher').get(id);
      g.onsuccess = () => {
        req.result.close();
        resolve((g.result as { buch: Record<string, unknown> }).buch);
      };
    };
    req.onerror = () => reject(req.error);
  });
}

describe('REQ-156 AK-6 Migration eindeutiger Fälle', () => {
  it('[REQ-156/AK-6] SQLite 17 → 18: aufgeteilt, ohne Autor bleibt ohne', async () => {
    const { repo } = await sqliteMitAltbestand(EINDEUTIG.map((f) => f[0]));
    for (const [i, [alt, v, n]] of EINDEUTIG.entries()) {
      const b = await repo.get(sid(i));
      expect(teile(b), String(alt)).toEqual([v, n]);
      expect(b).not.toHaveProperty('autor');
    }
    expect((await repo.list()).length).toBe(EINDEUTIG.length);
  });

  it('[REQ-156/AK-6] IndexedDB 13 → 14: aufgeteilt, Feld „autor“ entfällt dauerhaft, ohne Autor bleibt ohne', async () => {
    const { fabrik, repo } = await indexedDbMitAltbestand(EINDEUTIG.map((f) => f[0]));
    for (const [i, [alt, v, n]] of EINDEUTIG.entries()) expect(teile(await repo.get(sid(i))), String(alt)).toEqual([v, n]);
    for (const i of EINDEUTIG.keys()) expect(await rohIdb(fabrik, sid(i))).not.toHaveProperty('autor');
    const ohne = await rohIdb(fabrik, sid(4));
    expect(ohne).not.toHaveProperty('vorname');
    expect(ohne).not.toHaveProperty('nachname');
  });

  it('[REQ-156/AK-6] Grenzfälle: Leerzeichen am Rand, mehrfache Leerzeichen, leerer Text, Komma ohne Leerzeichen', async () => {
    const faelle: [string, string | undefined, string | undefined][] = [
      ['  Rebecca   Yarros  ', 'Rebecca', 'Yarros'],
      ['Yarros,Rebecca', 'Rebecca', 'Yarros'],
      ['Tolkien, J. R. R.', 'J. R. R.', 'Tolkien'],
      ['Le Guin, Ursula', 'Ursula', 'Le Guin'],
      ['', undefined, undefined],
      ['   ', undefined, undefined],
    ];
    const { repo } = await sqliteMitAltbestand(faelle.map((f) => f[0]));
    for (const [i, [alt, v, n]] of faelle.entries()) expect(teile(await repo.get(sid(i))), JSON.stringify(alt)).toEqual([v, n]);
  });

  it('[REQ-156/AK-6] erneuter Start migriert nicht noch einmal (geänderte Daten bleiben)', async () => {
    const { db, repo } = await sqliteMitAltbestand(['Rebecca Yarros']);
    await repo.save({ ...(await repo.get(sid(0)))!, vorname: 'Becca' });
    expect(await migrieren(db)).toBe(MIGRATIONEN[MIGRATIONEN.length - 1].version); // ab 0.17.2 folgt Migration 19 (REQ-162, REQ-163)
    expect(teile(await new SqliteBookRepository(db).get(sid(0)))).toEqual(['Becca', 'Yarros']);
  });

  it('[REQ-156/AK-6] Fachlogik autorAufteilen: Regeln wie Migration', () => {
    expect(autorAufteilen('Rebecca Yarros')).toEqual({ vorname: 'Rebecca', nachname: 'Yarros' });
    expect(autorAufteilen('Yarros, Rebecca')).toEqual({ vorname: 'Rebecca', nachname: 'Yarros' });
    expect(autorAufteilen('J. R. R. Tolkien')).toEqual({ vorname: 'J. R. R.', nachname: 'Tolkien' });
    expect(autorAufteilen('Homer')).toEqual({ nachname: 'Homer' });
    expect(autorAufteilen(undefined)).toEqual({});
    expect(autorAufteilen('')).toEqual({});
  });
});

describe('REQ-156 AK-7 Migration unklarer Fälle', () => {
  it('[REQ-156/AK-7] SQLite: vollständiger Text unverändert im Nachnamen, Vorname leer', async () => {
    const { repo } = await sqliteMitAltbestand(UNKLAR);
    for (const [i, alt] of UNKLAR.entries()) expect(teile(await repo.get(sid(i))), alt).toEqual([undefined, alt]);
  });

  it('[REQ-156/AK-7] IndexedDB: vollständiger Text unverändert im Nachnamen, Vorname leer', async () => {
    const { repo } = await indexedDbMitAltbestand(UNKLAR);
    for (const [i, alt] of UNKLAR.entries()) expect(teile(await repo.get(sid(i))), alt).toEqual([undefined, alt]);
  });

  it('[REQ-156/AK-7] weitere Trenner und Kürzel aus der Auslegung gelten als unklar', () => {
    for (const t of [
      'Terry Pratchett and Neil Gaiman',
      'Ilona und Gordon Andrews',
      'Preston; Child',
      'Preston/Child',
      'Hrsg. Grimm',
      'Jacob Grimm (Hg.)',
      'Doe, Jane, Jr.',
      'Le Guin, Ursula K.',
      'Andrews [Pseud.]',
    ]) {
      expect(autorAufteilen(t), t).toEqual({ nachname: t });
    }
  });

  it('[REQ-156/AK-7] unklarer Fall lässt sich in den Buchdetails auf zwei Felder aufteilen', async () => {
    const { repo } = await sqliteMitAltbestand(['Le Guin, Ursula K.']);
    const b = (await repo.get(sid(0)))!;
    await details(b, { repo });
    expect(autorzeile()).toBe('Le Guin, Ursula K.');
    await autorBlatt();
    expect([blattFeld('vorname')!.value, blattFeld('nachname')!.value]).toEqual(['', 'Le Guin, Ursula K.']);
  });

  it('[REQ-156/AK-7] „Le Guin, Ursula K.“ → „Ursula K.“ | „Le Guin“ gesichert und dauerhaft', async () => {
    const { db, repo } = await sqliteMitAltbestand(['Le Guin, Ursula K.']);
    const b = (await repo.get(sid(0)))!;
    await details(b, { repo });
    await autorSichern('Ursula K.', 'Le Guin');
    expect(autorzeile()).toBe('Ursula K. Le Guin');
    expect(teile(await new SqliteBookRepository(db).get(sid(0)))).toEqual(['Ursula K.', 'Le Guin']);
  });
});

// =============================================================================
const DNB = (autor100: string, autor700?: string) => `<?xml version="1.0" encoding="UTF-8"?>
<searchRetrieveResponse xmlns="http://www.loc.gov/zing/srw/">
  <version>1.1</version><numberOfRecords>1</numberOfRecords>
  <records><record><recordSchema>MARC21-xml</recordSchema><recordPacking>xml</recordPacking>
    <recordData>
      <record xmlns="http://www.loc.gov/MARC21/slim" type="Bibliographic">
        <leader>00000nam a2200000 c 4500</leader>
        <controlfield tag="008">200101s2023    gw ||||| |||| 00||||ger  </controlfield>
        <datafield tag="020" ind1=" " ind2=" "><subfield code="a">9783423283434</subfield></datafield>
        <datafield tag="100" ind1="1" ind2=" "><subfield code="a">${autor100}</subfield><subfield code="4">aut</subfield></datafield>
        ${autor700 ? `<datafield tag="700" ind1="1" ind2=" "><subfield code="a">${autor700}</subfield><subfield code="4">aut</subfield></datafield>` : ''}
        <datafield tag="245" ind1="1" ind2="0"><subfield code="a">Fourth Wing /</subfield></datafield>
      </record>
    </recordData></record></records>
</searchRetrieveResponse>`;

describe('REQ-156 AK-8 Barcode-Scan und Online-Suche', () => {
  it('[REQ-156/AK-8] Open Library (Suche): „Rebecca Yarros“, „Jane Doe“ → nur erster Autor, aufgeteilt', () => {
    const [t] = openLibrarySucheLesen(JSON.stringify({ docs: [{ title: 'Fourth Wing', author_name: ['Rebecca Yarros', 'Jane Doe'] }] }));
    expect(teile(t.angaben)).toEqual(['Rebecca', 'Yarros']);
    expect(JSON.stringify(t.angaben)).not.toContain('Jane');
    expect(t.angaben).not.toHaveProperty('autor');
  });

  it('[REQ-156/AK-8] Open Library (ISBN): zwei Autoren → nur der erste; „Yarros, Rebecca“ → am Komma geteilt', () => {
    const json = (namen: string[]) => JSON.stringify({ 'ISBN:9781649374042': { title: 'Fourth Wing', authors: namen.map((name) => ({ name })), identifiers: { isbn_13: ['9781649374042'] } } });
    expect(teile(openLibraryTrefferLesen(json(['Rebecca Yarros', 'Jane Doe']), '9781649374042')[0].angaben)).toEqual(['Rebecca', 'Yarros']);
    expect(teile(openLibraryTrefferLesen(json(['Yarros, Rebecca']), '9781649374042')[0].angaben)).toEqual(['Rebecca', 'Yarros']);
  });

  it('[REQ-156/AK-8] Google Books: zwei Autoren → nur der erste, aufgeteilt', () => {
    const json = JSON.stringify({ items: [{ volumeInfo: { title: 'Fourth Wing', authors: ['Rebecca Yarros', 'Jane Doe'] } }] });
    const [t] = googleBooksTrefferLesen(json);
    expect(teile(t.angaben)).toEqual(['Rebecca', 'Yarros']);
    expect(JSON.stringify(t.angaben)).not.toContain('Jane');
  });

  it('[REQ-156/AK-8] DNB: „Yarros, Rebecca“ (100) mit weiterem Autor (700) → „Rebecca“ | „Yarros“, kein „Jane Doe“', () => {
    const [t] = dnbTrefferLesen(DNB('Yarros, Rebecca', 'Doe, Jane'));
    expect(teile(t.angaben)).toEqual(['Rebecca', 'Yarros']);
    expect(JSON.stringify(t.angaben)).not.toContain('Jane');
  });

  it('[REQ-156/AK-8] Online-Suche → Treffer antippen: Manueller Eintrag zeigt Vorname „Rebecca“ / Nachname „Yarros“ (beide Treffer)', async () => {
    const t1 = openLibrarySucheLesen(JSON.stringify({ docs: [{ title: 'Erster', author_name: ['Rebecca Yarros', 'Jane Doe'] }] }))[0];
    const t2 = dnbTrefferLesen(DNB('Yarros, Rebecca'))[0];
    for (const i of [0, 1]) {
      const repo = repoFake();
      const liste: Treffer[] = [t1, t2];
      await buecher(repo, { onlineSuche: { suchen: vi.fn(async () => liste) } });
      await tippe(screen.getByRole('button', { name: 'Buch hinzufügen' }));
      const m = await screen.findByRole('menu', { name: 'Buch hinzufügen' }, W);
      await tippe(m.querySelector('[data-option="online"]'));
      const f = await screen.findByRole('dialog', { name: 'Online suchen' }, W);
      const sf = within(f).getByRole('searchbox', { name: 'Titel, Autor oder ISBN' });
      fireEvent.change(sf, { target: { value: 'Fourth Wing' } });
      await act(async () => {
        fireEvent.keyDown(sf, { key: 'Enter', code: 'Enter', keyCode: 13 });
        await schlaf(40);
      });
      await vi.waitFor(() => expect(alle('[data-online-treffer]').length).toBe(2), W);
      await tippe(alle('[data-online-treffer]')[i]);
      await vi.waitFor(() => expect(blatt()).not.toBeNull(), W);
      await warte(60);
      expect([feld('Vorname').value, feld('Nachname').value]).toEqual(['Rebecca', 'Yarros']);
      expect(norm(blatt()!.textContent)).not.toContain('Jane');
      cleanup();
    }
  });
});

// =============================================================================
describe('REQ-156 AK-9 Suche', () => {
  const gamma = buch('Gamma', { vorname: 'Rebecca', nachname: 'Yarros' });
  const anderes = buch('Delta', { vorname: 'Ann', nachname: 'Leckie' });
  const ein = (suche: string) =>
    auswahlListe({
      buecher: [gamma, anderes],
      listen: [],
      zug: [],
      inListe: new Set(),
      ausgestellt: new Set(),
      pille: 'buecher',
      suche,
      ausblenden: false,
      sortierung: 'az',
    } as unknown as Parameters<typeof auswahlListe>[0])
      .gruppen.flatMap((g) => g.buecher.map((b) => b.titel));

  it('[REQ-156/AK-9] Bücherauswahl: „rebecca“, „yarros“, „rebecca yarros“, „yarros rebecca“ finden „Gamma“', () => {
    for (const s of ['rebecca', 'yarros', 'rebecca yarros', 'yarros rebecca', 'REBECCA YARROS', ' Yarros ']) {
      expect(ein(s), s).toEqual(['Gamma']);
    }
  });

  it('[REQ-156/AK-9] Negativfälle: fremder Name, vertauschte Wortteile innerhalb eines Namens', () => {
    expect(ein('jane')).toEqual([]);
    expect(ein('rebecca leckie')).toEqual([]);
    expect(ein('ann yarros')).toEqual([]);
  });

  it('[REQ-156/AK-9] Fachlogik autorPasst und Übersichtssuche (REQ-038) nutzen dieselbe Regel', () => {
    const a = { vorname: 'Rebecca', nachname: 'Yarros' };
    for (const s of ['rebecca', 'yarros', 'rebecca yarros', 'yarros rebecca', 'yarros, rebecca']) expect(autorPasst(a, s), s).toBe(true);
    expect(autorPasst({}, 'x')).toBe(false);
    expect(autorPasst({ nachname: 'Homer' }, 'homer')).toBe(true);
    expect(suchen([gamma, anderes], 'yarros rebecca').map((b) => b.titel)).toEqual(['Gamma']);
    expect(suchen([gamma, anderes], 'Rebecca Yarros').map((b) => b.titel)).toEqual(['Gamma']);
  });

  it('[REQ-156/AK-9] Bücherauswahl in der Oberfläche: „yarros rebecca“ zeigt „Gamma“', async () => {
    vi.resetModules();
    const st = (await import('@/storage')) as typeof import('@/storage');
    const Regal = (await import('@/bibliothek/BibliothekRegal')).default as unknown as Komp;
    const repo = st.createBookRepository();
    const listen = st.createListenRepository();
    const regale = st.createRegalRepository();
    const einst = st.createEinstellungRepository();
    await repo.save({ ...gamma, breiteMm: 150, hoeheMm: 220, dickeMm: 30 });
    await repo.save({ ...anderes, breiteMm: 150, hoeheMm: 220, dickeMm: 30 });
    const liste = { id: crypto.randomUUID(), art: 'bibliothek' as const, name: 'Zuhause' };
    await listen.listeSpeichern(liste);
    await regale.regalSpeichern({ listeId: liste.id, einstellungen: { brettabstandCm: 30, wand: 'helles-holz', brett: 'walnuss' }, bretter: [{ id: crypto.randomUUID(), name: '', gesperrt: false }], objekte: [] });
    await einst.speichern('bibliothekZuletzt', liste.id);
    render(<Regal bildspeicher={leer} />);
    await vi.waitFor(() => expect(q('[data-kopf-plus]')).not.toBeNull(), W);
    await warte(60);
    await tippe(q('[data-kopf-plus]'));
    await vi.waitFor(() => expect(alle('[data-buecherauswahl-buch]').length).toBe(2), W);
    for (const s of ['rebecca', 'yarros', 'rebecca yarros', 'yarros rebecca']) {
      await eingeben(q('[data-buecherauswahl-suche]'), s);
      await warte(20);
      expect(alle('[data-buecherauswahl-buch]').map((e) => e.getAttribute('data-buecherauswahl-buch')), s).toEqual([gamma.id]);
    }
  });
});

// =============================================================================
describe('REQ-156 AK-10 Duplikatprüfung', () => {
  const FW = buch('Fourth Wing', { vorname: 'Rebecca', nachname: 'Yarros' });

  it('[REQ-156/AK-10] Fachlogik: „ | Rebecca Yarros“ gleich „Rebecca | Yarros“; „Jennifer L. | Armentrout“ nicht', () => {
    expect(istDuplikat({ titel: 'Fourth Wing', nachname: 'Rebecca Yarros' }, FW)).toBe(true);
    expect(istDuplikat({ titel: 'Fourth Wing', vorname: 'Rebecca Yarros' }, FW)).toBe(true);
    expect(istDuplikat({ titel: 'fourth wing', vorname: 'REBECCA', nachname: 'yarros.' }, FW)).toBe(true);
    expect(istDuplikat({ titel: 'Fourth Wing', vorname: 'Jennifer L.', nachname: 'Armentrout' }, FW)).toBe(false);
  });

  it('[REQ-156/AK-10] Reihenfolge zählt: „Yarros | Rebecca“ (vertauscht) ist kein Duplikat; ohne Autor nur bei beiden ohne', () => {
    expect(istDuplikat({ titel: 'Fourth Wing', vorname: 'Yarros', nachname: 'Rebecca' }, FW)).toBe(false);
    expect(istDuplikat({ titel: 'Fourth Wing' }, FW)).toBe(false);
    expect(istDuplikat({ titel: 'Fourth Wing', vorname: ' ', nachname: '' }, { titel: 'Fourth Wing' })).toBe(true);
  });

  it('[REQ-156/AK-10] Manueller Eintrag: 1. Durchlauf Rückfrage, nichts angelegt; 2. Durchlauf ohne Rückfrage angelegt', async () => {
    const repo = repoFake([FW]);
    await buecher(repo);
    await eintragen({ titel: 'Fourth Wing', vorname: '', nachname: 'Rebecca Yarros' });
    await vi.waitFor(() => expect(q('[data-rueckfrage-fenster="duplikat"]')).not.toBeNull(), W);
    expect(repo.daten.size).toBe(1);
    await tippe(q('[data-duplikat-abbrechen]'));
    cleanup();
    const repo2 = repoFake([FW]);
    await buecher(repo2);
    await eintragen({ titel: 'Fourth Wing', vorname: 'Jennifer L.', nachname: 'Armentrout' });
    await vi.waitFor(() => expect(repo2.daten.size).toBe(2), W);
    expect(q('[data-rueckfrage-fenster="duplikat"]')).toBeNull();
  });
});

// =============================================================================
describe('REQ-156 AK-11 Sortierung und Gruppierung', () => {
  const eins = buch('Eins', { vorname: 'Anna', nachname: 'Zeller' });
  const zwei = buch('Zwei', { vorname: 'Bernd', nachname: 'Adler' });
  const drei = buch('Drei', { vorname: 'Carl', nachname: 'Adler' });
  const vier = buch('Vier');
  const alleB = [vier, eins, drei, zwei];
  const titelVon = (ids: string[]) => ids.map((id) => alleB.find((b) => b.id === id)!.titel);
  const sortiert = (s: 'autor' | 'vorname', bs: Buch[] = alleB) =>
    titelVon(sortieren(bs.map((b) => b.id), s, 'titel', sortierDatenQuelle(bs, [], [], () => ({ breite: 15, hoehe: 22, dicke: 3 }) as never)));

  it('[REQ-156/AK-11] Einräumen „Nach Autor“: Zwei, Drei, Eins, Vier; „Vorname“: Eins, Zwei, Drei, Vier', () => {
    expect(sortiert('autor')).toEqual(['Zwei', 'Drei', 'Eins', 'Vier']);
    expect(sortiert('vorname')).toEqual(['Eins', 'Zwei', 'Drei', 'Vier']);
  });

  it('[REQ-156/AK-11] Eingabereihenfolge egal (alle Permutationen-Stichproben)', () => {
    for (const bs of [[eins, zwei, drei, vier], [drei, vier, zwei, eins], [vier, drei, zwei, eins]]) {
      expect(sortiert('autor', bs)).toEqual(['Zwei', 'Drei', 'Eins', 'Vier']);
      expect(sortiert('vorname', bs)).toEqual(['Eins', 'Zwei', 'Drei', 'Vier']);
    }
  });

  it('[REQ-156/AK-11] Groß-/Kleinschreibung zählt nicht; fehlender Vorname zählt bei „Vorname“ mit dem Nachnamen', () => {
    const a = { vorname: 'bernd', nachname: 'adler' };
    const b = { vorname: 'Carl', nachname: 'ADLER' };
    expect(autorVergleich(a, b)).toBeLessThan(0);
    expect(autorVergleich({ nachname: 'zeller' }, { nachname: 'Adler' })).toBeGreaterThan(0);
    // „Vorname“: Homer (nur Nachname) zählt als „Homer“ → zwischen „Anna“ und „Zora“
    const xs = [{ vorname: 'Zora', nachname: 'A' }, { nachname: 'Homer' }, { vorname: 'anna', nachname: 'B' }, {}];
    expect([...xs].sort(vornameVergleich)).toEqual([xs[2], xs[1], xs[0], xs[3]]);
    // ohne Autor immer zuletzt
    expect(autorVergleich({}, { nachname: 'Zz' })).toBeGreaterThan(0);
    expect(vornameVergleich({ vorname: ' ', nachname: ' ' }, { vorname: 'Zz' })).toBeGreaterThan(0);
  });

  it('[REQ-156/AK-11] Pille „Autoren“: Gruppen „Adler, Bernd“, „Adler, Carl“, „Zeller, Anna“, zuletzt ohne Autor', () => {
    const e = (autorformat?: 'vorname-nachname' | 'nachname-vorname') =>
      auswahlListe({
        buecher: alleB,
        listen: [],
        zug: [],
        inListe: new Set(),
        ausgestellt: new Set(),
        pille: 'autoren',
        suche: '',
        ausblenden: false,
        sortierung: 'az',
        autorformat,
      } as unknown as Parameters<typeof auswahlListe>[0]);
    const g = e('nachname-vorname').gruppen;
    expect(g.map((x) => x.titel)).toEqual(['Adler, Bernd', 'Adler, Carl', 'Zeller, Anna', OHNE_AUTOR]);
    expect(g.map((x) => x.buecher.map((b) => b.titel))).toEqual([['Zwei'], ['Drei'], ['Eins'], ['Vier']]);
    // Sortierung hängt nicht vom Anzeigeformat ab; Überschrift schon.
    const h = e('vorname-nachname').gruppen;
    expect(h.map((x) => x.titel)).toEqual(['Bernd Adler', 'Carl Adler', 'Anna Zeller', OHNE_AUTOR]);
  });

  it('[REQ-156/AK-11] Pille „Autoren“: gleicher Autor in anderer Schreibweise ist eine Gruppe; verschiedene Vornamen getrennt', () => {
    const a = buch('A', { vorname: 'Anna', nachname: 'Zeller' });
    const b = buch('B', { vorname: 'anna', nachname: 'ZELLER' });
    const c = buch('C', { vorname: 'Anne', nachname: 'Zeller' });
    const g = auswahlListe({
      buecher: [a, b, c],
      listen: [],
      zug: [],
      inListe: new Set(),
      ausgestellt: new Set(),
      pille: 'autoren',
      suche: '',
      ausblenden: false,
      sortierung: 'az',
    } as unknown as Parameters<typeof auswahlListe>[0]).gruppen;
    expect(g.map((x) => x.buecher.map((y) => y.titel).sort())).toEqual([['A', 'B'], ['C']]);
  });
});
