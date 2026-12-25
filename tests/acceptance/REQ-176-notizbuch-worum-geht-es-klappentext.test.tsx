/**
 * Akzeptanztests REQ-176 – Notizbuch: Abschnitte „Worum geht es?“ und „Klappentext“.
 * Abgeleitet aus dem REQ-Text; Kennungen laut sprints/sprint-18/plan-0.18.4.md (Schnittstellen-Absprache).
 * „Neustart“ = neue Ansicht mit neuer Speicherinstanz auf derselben IndexedDB. Texte frei erfunden.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import { buchtextNormal } from '@/domain/buchtext';
import { createBookRepository, type BookRepository } from '@/storage';
import { InMemoryImageStore } from '@/storage/InMemoryImageStore';
import BuchDetails from '@/views/BuchDetails';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));
beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('IDBKeyRange', IDBKeyRange);
});
afterEach(async () => {
  cleanup();
  // verspätetes popstate eines geschlossenen Blatts abwarten
  await new Promise((r) => setTimeout(r, 50));
  vi.unstubAllGlobals();
});

const W = { timeout: 4000 };
type Art = 'worum' | 'klappentext';
const TITEL: Record<Art, string> = { worum: 'Worum geht es?', klappentext: 'Klappentext' };
const FELD = { worum: 'worumGehtEs', klappentext: 'klappentext' } as const;
const ZWEI = 'Mira erbt einen Leuchtturm.\n\nNachts brennt dort Licht.';
const norm = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim();
const ohneLeer = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, '');
const q = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
async function warte(ms = 40) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}
async function tippe(el: Element | null | undefined) {
  expect(el, 'Element zum Antippen').toBeTruthy();
  await act(async () => {
    fireEvent.click(el!);
    await new Promise((r) => setTimeout(r, 25));
  });
}
const sichtbar = (e: Element | null | undefined): boolean => {
  if (!e?.isConnected) return false;
  for (let x: Element | null = e; x; x = x.parentElement)
    if (x.hasAttribute('hidden') || x.getAttribute('aria-hidden') === 'true' || (x as HTMLElement).style?.display === 'none') return false;
  return true;
};
const buch = (f: Partial<Buch> = {}): Buch => ({ id: crypto.randomUUID(), titel: 'Leuchtturm', status: 'ungelesen', ...f });
const gespeichert = (id: string) => createBookRepository().get(id);

/** Öffnet das Buch im Reiter „Notizbuch“; erneut aufgerufen = Neustart. */
async function oeffne(id: string, repo: BookRepository = createBookRepository()) {
  cleanup();
  await warte(40);
  render(
    <BuchDetails buchId={id} repository={repo} bildspeicher={new InMemoryImageStore()} bildquelle={{ scannen: async () => null, galerie: async () => null }} onZurueck={() => {}} />,
  );
  const d = await screen.findByRole('region', { name: 'Buchdetails' }, W);
  await tippe(await within(d).findByRole('tab', { name: 'Notizbuch' }, W));
  await vi.waitFor(() => expect(q('[data-notizbuch-abschnitt="klappentext"]')).not.toBeNull(), W);
  await warte(40);
}
async function neu(f: Partial<Buch> = {}) {
  const b = buch(f);
  await createBookRepository().save(b);
  await oeffne(b.id);
  return b;
}
const abschnitt = (a: Art) => q(`[data-notizbuch-abschnitt="${a}"]`)!;
const kopf = (a: Art) => q('button[aria-expanded]', abschnitt(a))!;
const offen = (a: Art) => kopf(a).getAttribute('aria-expanded') === 'true';
const text = (a: Art) => q(`button[data-buchtext="${a}"]`);
const pille = (a: Art) => q(`[data-buchtext-hinzufuegen="${a}"]`);
async function klappeAuf(a: Art) {
  if (!offen(a)) await tippe(kopf(a));
  expect(offen(a)).toBe(true);
}
const blatt = () => q('textarea[data-buchtext-feld]')?.closest<HTMLElement>('[role="dialog"]') ?? null;
const feld = () => q<HTMLTextAreaElement>('textarea[data-buchtext-feld]')!;
async function oeffneBlatt(a: Art) {
  await klappeAuf(a);
  await tippe(text(a) ?? pille(a));
  await vi.waitFor(() => expect(blatt()).not.toBeNull(), W);
}
async function tippeText(wert: string) {
  await act(async () => void fireEvent.change(feld(), { target: { value: wert } }));
}
async function sichere() {
  await tippe(q('[data-blatt-sichern="buchtext"]'));
  await vi.waitFor(() => expect(blatt()).toBeNull(), W);
  await warte(40);
}
/** Der Text enthält die Absätze der Reihe nach, sichtbar getrennt: eigene Blöcke oder erhaltene Leerzeile. */
function erwarteAbsaetze(e: HTMLElement, soll: string[]) {
  expect(ohneLeer(e.textContent)).toBe(ohneLeer(soll.join('')));
  const mitUmbruch = [e, ...e.querySelectorAll<HTMLElement>('*')].some((x) => /^pre(-wrap|-line)?$|^break-spaces$/.test(x.style.whiteSpace) && x.textContent!.includes(soll.join('\n\n')));
  const bloecke = [...e.querySelectorAll('*')].map((x) => x.textContent!.trim());
  expect(mitUmbruch || soll.every((s) => bloecke.includes(s)), 'Absätze sichtbar getrennt').toBe(true);
}

describe('REQ-176 Abschnitte', () => {
  it('[REQ-176/AK-1] zuletzt aufgeklappt, erneut geöffnet: Reihenfolge Zitate, Worum geht es?, Klappentext; beide eingeklappt mit Pfeil, ohne Text', async () => {
    const b = await neu({ worumGehtEs: ZWEI, klappentext: 'Innen steht mehr.' });
    await klappeAuf('worum');
    await klappeAuf('klappentext');
    await oeffne(b.id);
    const bereich = q('[data-reiter-bereich="notizbuch"]')!;
    const zitate = within(bereich).getByText('Zitate');
    const folgt = (x: Node, y: Node) => (x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
    expect(folgt(zitate, abschnitt('worum'))).toBe(true);
    expect(folgt(abschnitt('worum'), abschnitt('klappentext'))).toBe(true);
    for (const a of ['worum', 'klappentext'] as const) {
      expect(offen(a), a).toBe(false);
      expect(kopf(a).textContent).toContain(TITEL[a]);
      expect(q('svg, img, [data-pfeil], [data-icon]', kopf(a)) !== null || /[⌄⌃˅˄▾▴▸›]/.test(kopf(a).textContent!), 'Pfeil').toBe(true);
      expect(sichtbar(text(a))).toBe(false);
      expect(sichtbar(pille(a))).toBe(false);
      const ueberschrift = within(abschnitt(a)).getByText(TITEL[a]);
      for (const p of ['fontSize', 'fontWeight', 'fontFamily', 'color'] as const) expect(getComputedStyle(ueberschrift)[p], p).toBe(getComputedStyle(zitate)[p]);
    }
  });

  it('[REQ-176/AK-2] unabhängig auf- und einklappen, auch beide gleichzeitig', async () => {
    await neu({ worumGehtEs: ZWEI, klappentext: 'Innen steht mehr.' });
    const stand = () => [offen('worum'), offen('klappentext'), sichtbar(text('worum')), sichtbar(text('klappentext'))];
    await tippe(kopf('worum'));
    expect(stand()).toEqual([true, false, true, false]);
    await tippe(kopf('klappentext'));
    expect(stand()).toEqual([true, true, true, true]);
    await tippe(kopf('worum'));
    expect(stand()).toEqual([false, true, false, true]);
    await tippe(kopf('klappentext'));
    expect(stand()).toEqual([false, false, false, false]);
  });

  it('[REQ-176/AK-3] zwei Absätze: vollständig, linksbündig, nicht kursiv, ohne Anführungszeichen, getrennt', async () => {
    await neu({ worumGehtEs: ZWEI });
    await klappeAuf('worum');
    const t = text('worum')!;
    erwarteAbsaetze(t, ZWEI.split('\n\n'));
    expect(t.textContent).not.toMatch(/[„“"]/);
    // Schaltflächen sind von sich aus zentriert: linksbündig muss ausdrücklich gesetzt sein.
    const ebenen = [...t.querySelectorAll<HTMLElement>('*'), t];
    expect(ebenen.map((e) => e.style.textAlign).filter(Boolean)).not.toEqual([]);
    for (const e of ebenen) {
      expect(['', 'left', 'start']).toContain(e.style.textAlign);
      expect(e.style.fontStyle).not.toMatch(/italic|oblique/);
      expect(e.style.textOverflow).not.toBe('ellipsis');
    }
    expect(pille('worum')).toBeNull();
  });

  it('[REQ-176/AK-4] ohne Texte: gestrichelte Pillen „+ Text hinzufügen“ und „+ Klappentext hinzufügen“', async () => {
    await neu();
    await klappeAuf('worum');
    await klappeAuf('klappentext');
    for (const [a, soll] of [['worum', '+ Text hinzufügen'], ['klappentext', '+ Klappentext hinzufügen']] as const) {
      const p = pille(a)!;
      expect(norm(p.textContent)).toBe(soll);
      expect([p, ...p.querySelectorAll<HTMLElement>('*')].some((e) => (e.getAttribute('style') ?? '').includes('dashed')), 'gestrichelt').toBe(true);
      expect(text(a)).toBeNull();
    }
  });
});

describe('REQ-176 Blatt', () => {
  it('[REQ-176/AK-5] Klappentext eintragen: Ränder entfallen, Absätze bleiben, auch nach Neustart; „Worum geht es?“ unverändert', async () => {
    const b = await neu({ worumGehtEs: 'Außen' });
    await oeffneBlatt('klappentext');
    expect(screen.getByRole('dialog', { name: 'Klappentext' })).toBe(blatt());
    expect(feld()).toHaveValue('');
    expect(feld().hasAttribute('maxlength')).toBe(false);
    await tippeText('   Absatz eins\n\nAbsatz zwei\n');
    await sichere();
    erwarteAbsaetze(text('klappentext')!, ['Absatz eins', 'Absatz zwei']);
    expect(await gespeichert(b.id)).toEqual({ ...b, klappentext: 'Absatz eins\n\nAbsatz zwei' });
    await oeffne(b.id);
    await klappeAuf('klappentext');
    await klappeAuf('worum');
    erwarteAbsaetze(text('klappentext')!, ['Absatz eins', 'Absatz zwei']);
    expect(norm(text('worum')!.textContent)).toBe('Außen');
  });

  it('[REQ-176/AK-5] beide Texte kurz nacheinander gesichert, während das Speichern noch läuft: keiner geht verloren', async () => {
    const b = buch({ rezension: 'Bleibt' });
    const echt = createBookRepository();
    await echt.save(b);
    const langsam = {
      list: () => echt.list(),
      get: (id: string) => echt.get(id),
      remove: (id: string) => echt.remove(id),
      save: async (x: Buch) => {
        await new Promise((r) => setTimeout(r, 300));
        await echt.save(x);
      },
    };
    await oeffne(b.id, langsam);
    for (const a of ['worum', 'klappentext'] as const) {
      await oeffneBlatt(a);
      await tippeText(`Text ${a}`);
      await tippe(q('[data-blatt-sichern="buchtext"]'));
    }
    await vi.waitFor(async () => expect((await gespeichert(b.id))!.klappentext).toBeDefined(), W);
    await warte(700);
    expect(await gespeichert(b.id)).toEqual({ ...b, worumGehtEs: 'Text worum', klappentext: 'Text klappentext' });
  });

  it('[REQ-176/AK-5] buchtextNormal: nur die Ränder entfallen, einfache Zeilenumbrüche bleiben', () => {
    expect(buchtextNormal('\n  A\nB\n\nC \n\n')).toBe('A\nB\n\nC');
    expect(buchtextNormal('3 < 5 & <b>x</b>')).toBe('3 < 5 & <b>x</b>');
  });

  it('[REQ-176/AK-6] Karte antippen: vorbefüllt mit „Alt“, „Neu“ sichern; auch nach Neustart', async () => {
    const b = await neu({ worumGehtEs: 'Alt', klappentext: 'Innen' });
    await oeffneBlatt('worum');
    expect(screen.getByRole('dialog', { name: 'Worum geht es?' })).toBe(blatt());
    expect(feld()).toHaveValue('Alt');
    await tippeText('Neu');
    await sichere();
    expect(norm(text('worum')!.textContent)).toBe('Neu');
    await oeffne(b.id);
    await klappeAuf('worum');
    expect(norm(text('worum')!.textContent)).toBe('Neu');
    expect((await gespeichert(b.id))!.klappentext).toBe('Innen');
  });

  it.each<[Art, string, string]>([
    ['worum', 'geleert', ''],
    ['worum', 'nur Leerraum', '  \n '],
    ['klappentext', 'geleert', ''],
    ['klappentext', 'nur Leerzeichen', '   '],
  ])('[REQ-176/AK-7] %s %s: ohne Rückfrage entfernt, Pille erscheint, auch nach Neustart', async (a, _n, wert) => {
    const b = await neu({ [FELD[a]]: 'Weg damit' });
    await oeffneBlatt(a);
    await tippeText(wert);
    await sichere();
    expect(screen.queryAllByRole('dialog')).toEqual([]);
    expect(screen.queryAllByRole('alertdialog')).toEqual([]);
    expect(pille(a)).not.toBeNull();
    expect(text(a)).toBeNull();
    expect((await gespeichert(b.id))![FELD[a]]).toBeUndefined();
    await oeffne(b.id);
    await klappeAuf(a);
    expect(pille(a)).not.toBeNull();
  });

  it.each(['✕', 'Abdunklung', 'Android-Zurück', 'Herunterziehen'])('[REQ-176/AK-8] schließen über %s verwirft die Eingabe', async (weg) => {
    const b = await neu({ worumGehtEs: 'Bleibt' });
    await oeffneBlatt('worum');
    await tippeText('Verworfen');
    const d = blatt()!;
    if (weg === '✕') await tippe(within(d).getByRole('button', { name: 'Schließen' }));
    else if (weg === 'Abdunklung') await tippe([...document.querySelectorAll('[data-blatt-hintergrund]')].at(-1));
    else if (weg === 'Android-Zurück') await act(async () => void window.dispatchEvent(new PopStateEvent('popstate', { state: null })));
    else
      await act(async () => {
        const g = q('[data-ziehgriff]', d)!;
        fireEvent.pointerDown(g, { clientY: 100, pointerId: 1 });
        fireEvent.pointerMove(g, { clientY: 160, pointerId: 1 });
        fireEvent.pointerMove(g, { clientY: 220, pointerId: 1 });
        fireEvent.pointerUp(g, { clientY: 220, pointerId: 1 });
      });
    await vi.waitFor(() => expect(blatt()).toBeNull(), W);
    await warte(60);
    expect(screen.queryByRole('region', { name: 'Buchdetails' })).not.toBeNull();
    expect((await gespeichert(b.id))!.worumGehtEs).toBe('Bleibt');
    expect(norm(text('worum')!.textContent)).toBe('Bleibt');
    await oeffneBlatt('worum');
    expect(feld(), 'verworfene Eingabe kommt nicht wieder').toHaveValue('Bleibt');
  });

  it('[REQ-176/AK-9] 10.000 Zeichen: vollständig gespeichert und zu sehen', async () => {
    const lang = `${'Wellen und Wind. '.repeat(600)}`.slice(0, 9995) + ' Ende';
    expect(lang).toHaveLength(10000);
    const b = await neu();
    await oeffneBlatt('klappentext');
    await tippeText(lang);
    await sichere();
    expect((await gespeichert(b.id))!.klappentext).toBe(lang);
    expect(ohneLeer(text('klappentext')!.textContent)).toBe(ohneLeer(lang));
  });
});

describe('REQ-176 Buch löschen', () => {
  it('[REQ-176/AK-10] nach dem Löschen sind beide Texte nirgends mehr gespeichert, die eines anderen Buches bleiben', async () => {
    const anderes = buch({ worumGehtEs: 'Bleibt außen', klappentext: 'Bleibt innen' });
    await createBookRepository().save(anderes);
    const b = await neu({ worumGehtEs: 'Verschwindet außen', klappentext: 'Verschwindet innen' });
    await tippe(q('[data-reiter="details"]'));
    await vi.waitFor(() => expect(q('[data-buch-loeschen]')).not.toBeNull(), W);
    await tippe(q('[data-buch-loeschen]'));
    await vi.waitFor(() => expect(q('[data-buch-loeschen-bestaetigen]')).not.toBeNull(), W);
    await tippe(q('[data-buch-loeschen-bestaetigen]'));
    await vi.waitFor(async () => expect(await gespeichert(b.id)).toBeUndefined(), W);
    // gesamten Speicher durchsuchen
    const inhalt: unknown[] = [];
    for (const { name } of await indexedDB.databases()) {
      const db = await new Promise<IDBDatabase>((ok, f) => {
        const r = indexedDB.open(name!);
        r.onsuccess = () => ok(r.result);
        r.onerror = () => f(r.error);
      });
      for (const s of db.objectStoreNames)
        inhalt.push(await new Promise((ok) => (db.transaction(s).objectStore(s).getAll().onsuccess = (e) => ok((e.target as IDBRequest).result))));
      db.close();
    }
    const alles = JSON.stringify(inhalt) + JSON.stringify({ ...localStorage });
    expect(alles).toContain('Bleibt innen');
    expect(alles).not.toContain('Verschwindet');
  });
});
