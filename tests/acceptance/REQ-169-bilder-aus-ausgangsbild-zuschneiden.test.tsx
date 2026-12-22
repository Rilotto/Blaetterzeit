/**
 * Akzeptanztests REQ-169 – Bilder nach Maßänderung aus dem Ausgangsbild neu zuschneiden.
 * Abgeleitet aus dem REQ-Text. Schnittstellen laut Absprache (sprints/sprint-18/plan-0.18.2.md):
 *  - ImageStore.put(buchId, bereich, bild, vorlage?), getVorlage(buchId, bereich) → { bild, ecken? }, remove entfernt beides
 *  - @/buchdetails/automatischerZuschnitt: bilderNeuZuschneiden(speicher, buchId, alt, neu)
 * Canvas fehlt in jsdom: `zuschneiden` und `mittigZuschneiden` werden ersetzt und hängen an das Bild an, was mit ihm
 * geschah: „|z:<verhältnis>:<ecken>“ (geradegezogen) bzw. „|m:<verhältnis>“ (mittig). Genau ein Anhang hinter dem
 * Ausgangsbild heißt: neu aus dem Ausgangsbild erzeugt, nicht aus dem schon zugeschnittenen Bild.
 * AK-9 (Größe des Ausgangsbilds) steht in REQ-169-groesse-des-ausgangsbilds.test.tsx, weil es ein Canvas nachbildet.
 * Was die echten Funktionen mit den Pixeln tun, prüfen die reinen Funktionen (entzerren, mittigerAusschnitt).
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Treffer } from '@/barcode/treffer';
import { entzerren, zielgroesse, type Ecken, type Pixelbild } from '@/bild/entzerren';
import { mittigerAusschnitt } from '@/bild/mittigerAusschnitt';
import { bilderNeuZuschneiden } from '@/buchdetails/automatischerZuschnitt';
import type { Buch } from '@/domain/buch';
import type { Regal } from '@/domain/regal';
import { createImageStore, InMemoryListenRepository, InMemoryZitatRepository, type Bildbereich, type ImageStore } from '@/storage';
import { GeraeteImageStore, type Dateiablage } from '@/storage/GeraeteImageStore';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import { MIGRATIONEN, migrieren } from '@/storage/sqlite/migrationen';
import type { SqlVerbindung, SqlWert } from '@/storage/sqlite/SqlVerbindung';
import BuchDetails from '@/views/BuchDetails';
import BuecherAnsicht from '@/views/BuecherAnsicht';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));
vi.mock('@/bild/bildverarbeitung', async (o) => ({
  ...(await o<typeof import('@/bild/bildverarbeitung')>()),
  zuschneiden: async (bild: string, ecken: Ecken, v: number) =>
    `${bild}|z:${v.toFixed(6)}:${ecken.map((p) => `${p.x.toFixed(4)},${p.y.toFixed(4)}`).join(';')}`,
  mittigZuschneiden: async (bild: string, v: number) => `${bild}|m:${v.toFixed(6)}`,
}));

const echteMasse = Element.prototype.getBoundingClientRect;
beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('IDBKeyRange', IDBKeyRange);
});
afterEach(() => {
  cleanup();
  Element.prototype.getBoundingClientRect = echteMasse;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const W = { timeout: 4000 };
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC';
const AUS = `${PNG}#aus`;
const AUS2 = `${PNG}#aus2`;
const ONLINE = `${PNG}#online`;
// Standardmaße (REQ-077)
const TB = 120 / 190;
const KF = 105 / 148;
const HC = 148 / 210;
const TASCHENBUCH = { format: 'print', unterformat: 'taschenbuch' } as const;
const ALLE: Bildbereich[] = ['ruecken', 'cover', 'schnitt', 'rueckseite'];

const q = (s: string, r: ParentNode = document) => r.querySelector<HTMLElement>(s);
const eckenText = (e: Ecken) => e.map((p) => `${p.x.toFixed(4)},${p.y.toFixed(4)}`).join(';');
/** Erwartetes Bild: genau einmal aus `quelle` geradegezogen bzw. mittig zugeschnitten. */
const gerade = (quelle: string, v: number, e: Ecken) => `${quelle}|z:${v.toFixed(6)}:${eckenText(e)}`;
const mittig = (quelle: string, v: number) => `${quelle}|m:${v.toFixed(6)}`;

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

interface Welt {
  buch: Buch;
  repo: InMemoryBookRepository;
  bilder: ImageStore;
  listen: InMemoryListenRepository;
  zitate: InMemoryZitatRepository;
  /** Was Kamera und Galerie als Nächstes liefern. */
  foto: string;
  /** Was die Cover-Suche liefert. */
  online: string;
}
async function welt(f: Partial<Buch> = TASCHENBUCH): Promise<Welt> {
  const buch: Buch = { id: crypto.randomUUID(), titel: 'Momo', status: 'ungelesen', ...f };
  const w: Welt = { buch, repo: new InMemoryBookRepository(), bilder: createImageStore(), listen: new InMemoryListenRepository(), zitate: new InMemoryZitatRepository(), foto: AUS, online: ONLINE };
  await w.repo.save(buch);
  return w;
}
const quelleVon = (w: { foto: string }) => ({ scannen: async () => w.foto, galerie: async () => w.foto });
const sucheVon = (w: { online: string }) => ({ suchen: async (): Promise<Treffer[]> => [{ quelle: 'dnb', angaben: { titel: 'Treffer', cover: w.online }, sprachen: ['ger'] }] });

async function oeffne(w: Welt) {
  render(
    <BuchDetails
      buchId={w.buch.id}
      repository={w.repo}
      bildspeicher={w.bilder}
      listenRepository={w.listen}
      zitatRepository={w.zitate}
      bildquelle={quelleVon(w)}
      coverSuche={sucheVon(w)}
      onZurueck={() => {}}
    />,
  );
  await screen.findByRole('region', { name: 'Buchdetails' }, W);
  await vi.waitFor(() => expect(q('[data-reiterleiste]')).not.toBeNull(), W);
  await warte(40);
}
/** App beenden und mit neuen Speicherinstanzen auf denselben Daten starten. */
async function neustart(w: Welt) {
  await warte(80);
  cleanup();
  w.bilder = createImageStore();
  await oeffne(w);
}
async function menuePunkt(b: Bildbereich, punkt: string) {
  if (b === 'rueckseite' && !q('[data-bereich="rueckseite"]')) await tippe(q('[data-seite="rueckseite"]'));
  if (b === 'cover' && !q('[data-bereich="cover"]')) await tippe(q('[data-seite="cover"]'));
  await vi.waitFor(() => expect(q(`[data-bereich="${b}"]`)).not.toBeNull(), W);
  await warte(b === 'cover' || b === 'rueckseite' ? 500 : 0); // Umdrehen abwarten (REQ-168)
  await tippe(q(`[data-bereich="${b}"]`));
  const m = await screen.findByRole('menu', { name: 'Bild hinzufügen' }, W);
  await tippe(within(m).getByRole('menuitem', { name: punkt }));
}
/** Bestätigt den offenen Zuschnitt und liefert die dabei angezeigten vier Eckpunkte (0…1). `ziehen`: schiefes Viereck. */
async function zuschneidenUndBestaetigen(ziehen = false): Promise<Ecken> {
  const z = await screen.findByRole('region', { name: 'Zuschnitt' }, W);
  const punkt = (i: number) => q(`[data-eckpunkt="${i}"]`, z)!;
  if (ziehen) {
    Element.prototype.getBoundingClientRect = () => ({ x: 0, y: 0, left: 0, top: 0, right: 400, bottom: 600, width: 400, height: 600, toJSON: () => ({}) }) as DOMRect;
    for (const [i, dx, dy] of [
      [0, 40, 12],
      [2, -25, 30],
    ]) {
      const o = { pointerId: 1, isPrimary: true, button: 0, buttons: 1 };
      await act(async () => {
        fireEvent.pointerDown(punkt(i), { ...o, clientX: 100, clientY: 100 });
        fireEvent.pointerMove(punkt(i), { ...o, clientX: 100 + dx, clientY: 100 + dy });
        fireEvent.pointerUp(punkt(i), { ...o, buttons: 0, clientX: 100 + dx, clientY: 100 + dy });
      });
    }
    Element.prototype.getBoundingClientRect = echteMasse;
  }
  const ecken = [0, 1, 2, 3].map((i) => ({ x: parseFloat(punkt(i).style.left) / 100, y: parseFloat(punkt(i).style.top) / 100 })) as unknown as Ecken;
  if (ziehen) expect(new Set(ecken.map((p) => p.x.toFixed(4))).size, 'schiefes Viereck').toBeGreaterThan(2);
  await tippe(within(z).getByRole('button', { name: 'Bestätigen' }));
  await vi.waitFor(() => expect(screen.queryByRole('region', { name: 'Zuschnitt' })).toBeNull(), W);
  return ecken;
}
async function hinterlege(w: Welt, b: Bildbereich, foto = AUS, ziehen = false) {
  w.foto = foto;
  await menuePunkt(b, 'Aus Galerie auswählen');
  const ecken = await zuschneidenUndBestaetigen(ziehen);
  await vi.waitFor(async () => expect(await w.bilder.get(w.buch.id, b)).toContain(`${foto}|z:`), W);
  return ecken;
}
async function onlineCover(w: Welt, cover = ONLINE) {
  w.online = cover;
  await menuePunkt('cover', 'Cover online suchen');
  await tippe(await vi.waitFor(() => {
    const k = q('[data-cover-treffer]');
    expect(k).not.toBeNull();
    return k!;
  }, W));
  await vi.waitFor(async () => expect(await w.bilder.get(w.buch.id, 'cover')).toContain(`${cover}|m:`), W);
}
async function reiterDetails() {
  await tippe(q('[data-reiter="details"]'));
  await vi.waitFor(() => expect(q('[data-ausgabe-zeile="format"]')).not.toBeNull(), W);
}
/** Fenster „Format“ (Buchdetails oder Blatt „Manueller Eintrag“) auf das Unterformat stellen und sichern. */
async function formatAendern(unterformat: string, wurzel: ParentNode = document) {
  await tippe(q('[data-ausgabe-zeile="format"]', wurzel));
  const f = () => q('[data-fenster-format]');
  await vi.waitFor(() => expect(f()).not.toBeNull(), W);
  // Ohne gewähltes Format (neuer Eintrag) stehen die Unterformate erst nach „Print“ zur Wahl.
  if (!q('[data-unterformat]', f()!)) await tippe(q('[data-format-kachel="print"]', f()!));
  await tippe(q(`[data-unterformat="${unterformat}"]`, f()!));
  await tippe(q('[data-format-sichern]', f()!));
  await vi.waitFor(() => expect(f()).toBeNull(), W);
  await warte(80);
}
async function massAendern(feld: 'breite' | 'hoehe' | 'dicke', cm: string) {
  await tippe(q('[data-ausgabe-zeile="masse"]'));
  const b = await screen.findByRole('dialog', { name: 'Maße' }, W);
  await act(async () => {
    fireEvent.change(q(`[data-mass-feld="${feld}"]`, b)!, { target: { value: cm } });
  });
  await tippe(q('[data-masse-sichern]', b));
  await vi.waitFor(() => expect(screen.queryByRole('dialog', { name: 'Maße' })).toBeNull(), W);
  await warte(80);
}
const gespeichert = (w: Welt, b: Bildbereich) => w.bilder.get(w.buch.id, b);
async function erwarteBild(w: Welt, b: Bildbereich, soll: string) {
  await vi.waitFor(async () => expect(await gespeichert(w, b)).toBe(soll), W);
}
async function erwarteVorlage(w: Welt, b: Bildbereich, bild: string, ecken?: Ecken) {
  const v = await w.bilder.getVorlage(w.buch.id, b);
  expect(v?.bild).toBe(bild);
  expect(v?.ecken && eckenText(v.ecken)).toBe(ecken && eckenText(ecken));
}

// ============================================================================= AK-1, AK-2, AK-3
describe('REQ-169 Neu aus dem Ausgangsbild', () => {
  it('[REQ-169/AK-1] Kleinformat: Cover neu aus dem Ausgangsbild mit den gesetzten vier Eckpunkten geradegezogen, auch in der Anzeige', async () => {
    const w = await welt();
    await oeffne(w);
    const ecken = await hinterlege(w, 'cover', AUS, true);
    expect(await gespeichert(w, 'cover')).toBe(gerade(AUS, TB, ecken));
    await erwarteVorlage(w, 'cover', AUS, ecken);
    await reiterDetails();
    await formatAendern('kleinformat');
    await erwarteBild(w, 'cover', gerade(AUS, KF, ecken));
    await vi.waitFor(() => expect(q('[data-bereich="cover"] img[data-bereich-bild]')).toHaveAttribute('src', gerade(AUS, KF, ecken)), W);
    // Ausgangsbild und Eckpunkte bleiben unverändert
    await erwarteVorlage(w, 'cover', AUS, ecken);
  });

  it('[REQ-169/AK-1] Pixel: im neuen Seitenverhältnis liegen alle vier Ecken des Vierecks in den Ecken des Bildes, nichts von außerhalb', () => {
    const ecken: Ecken = [
      { x: 40, y: 15 },
      { x: 80, y: 15 },
      { x: 105, y: 90 },
      { x: 15, y: 90 },
    ];
    const FARBEN = [
      [255, 0, 0],
      [0, 255, 0],
      [0, 0, 255],
      [255, 255, 0],
    ];
    const innen = (x: number, y: number) =>
      ecken.every((a, i) => {
        const b = ecken[(i + 1) % 4];
        return (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x) >= 0;
      });
    const daten = new Uint8ClampedArray(120 * 100 * 4);
    for (let y = 0; y < 100; y++)
      for (let x = 0; x < 120; x++) {
        const ecke = ecken.findIndex((e) => Math.hypot(x + 0.5 - e.x, y + 0.5 - e.y) < 9);
        const f = !innen(x + 0.5, y + 0.5) ? [0, 0, 0] : ecke >= 0 ? FARBEN[ecke] : [255, 255, 255];
        daten.set([...f, 255], (y * 120 + x) * 4);
      }
    const quelle: Pixelbild = { breite: 120, hoehe: 100, daten };
    for (const v of [TB, KF]) {
      const ziel = zielgroesse(ecken, v);
      expect(ziel.breite / ziel.hoehe).toBeCloseTo(v, 1);
      const e = entzerren(quelle, ecken, ziel);
      const px = (x: number, y: number) => [...e.daten.slice((y * e.breite + x) * 4, (y * e.breite + x) * 4 + 3)];
      const [r, u] = [e.breite - 3, e.hoehe - 3];
      expect([px(2, 2), px(r, 2), px(r, u), px(2, u)]).toEqual(FARBEN);
    }
  });

  it('[REQ-169/AK-2] nach Neustart zurück auf Taschenbuch: dasselbe Bild wie vor der ersten Änderung', async () => {
    const w = await welt();
    await oeffne(w);
    const ecken = await hinterlege(w, 'cover', AUS, true);
    const vorher = await gespeichert(w, 'cover');
    await reiterDetails();
    await formatAendern('kleinformat');
    await erwarteBild(w, 'cover', gerade(AUS, KF, ecken));
    await neustart(w);
    await reiterDetails();
    await formatAendern('taschenbuch');
    await vi.waitFor(async () => expect(await gespeichert(w, 'cover')).toBe(vorher), W);
    expect(vorher).toBe(gerade(AUS, TB, ecken));
  });

  it('[REQ-169/AK-2] mehrfach hin und her, über mehrere Neustarts: es sammelt sich kein Verlust an', async () => {
    const w = await welt();
    await oeffne(w);
    const ecken = await hinterlege(w, 'cover');
    for (const [format, v] of [
      ['kleinformat', KF],
      ['hardcover', HC],
      ['taschenbuch', TB],
    ] as const) {
      await neustart(w);
      await reiterDetails();
      await formatAendern(format);
      await erwarteBild(w, 'cover', gerade(AUS, v, ecken));
    }
    await erwarteVorlage(w, 'cover', AUS, ecken);
  });

  it('[REQ-169/AK-2] Maße geändert und zurückgeändert: Rückseite und Cover wieder wie zuvor', async () => {
    const w = await welt({ ...TASCHENBUCH, breiteMm: 120, hoeheMm: 180, dickeMm: 20 });
    await oeffne(w);
    const c = await hinterlege(w, 'cover', AUS);
    const r = await hinterlege(w, 'rueckseite', AUS2);
    await reiterDetails();
    await massAendern('hoehe', '24');
    await erwarteBild(w, 'cover', gerade(AUS, 120 / 240, c));
    await erwarteBild(w, 'rueckseite', gerade(AUS2, 120 / 240, r));
    await massAendern('hoehe', '18');
    await erwarteBild(w, 'cover', gerade(AUS, 120 / 180, c));
    await erwarteBild(w, 'rueckseite', gerade(AUS2, 120 / 180, r));
  });

  it('[REQ-169/AK-3] Online-Cover: Ausgangsbild ohne Eckpunkte gespeichert, nach Formatwechsel mittig daraus zugeschnitten', async () => {
    const w = await welt();
    await oeffne(w);
    await onlineCover(w);
    expect(await gespeichert(w, 'cover')).toBe(mittig(ONLINE, TB));
    await erwarteVorlage(w, 'cover', ONLINE, undefined);
    await reiterDetails();
    await formatAendern('kleinformat');
    await erwarteBild(w, 'cover', mittig(ONLINE, KF));
    await neustart(w);
    await reiterDetails();
    await formatAendern('taschenbuch');
    await erwarteBild(w, 'cover', mittig(ONLINE, TB));
  });

  it('[REQ-169/AK-3] 600 × 600: Ausschnitt 10,5 : 14,8 in voller Höhe, mittig, an den Seiten breiter als bei 12,0 : 19,0', () => {
    const neu = mittigerAusschnitt(600, 600, KF);
    const alt = mittigerAusschnitt(600, 600, TB);
    expect([neu.y, neu.hoehe]).toEqual([0, 600]);
    expect(neu.breite).toBe(426);
    expect(neu.x).toBe(87);
    expect(neu.x).toBeLessThan(alt.x);
    expect(neu.x + neu.breite).toBeGreaterThan(alt.x + alt.breite);
  });
});

// ============================================================================= AK-4
describe('REQ-169 Nur betroffene Bereiche', () => {
  it('[REQ-169/AK-4] Dicke 2 → 4: nur Buchrücken und Schnitt neu; danach Breite 12 → 14: nur Cover und Rückseite neu', async () => {
    const w = await welt({ ...TASCHENBUCH, breiteMm: 120, hoeheMm: 180, dickeMm: 20 });
    await oeffne(w);
    const ecken = {} as Record<Bildbereich, Ecken>;
    for (const b of ALLE) ecken[b] = await hinterlege(w, b, `${PNG}#${b}`);
    const soll = (b: Bildbereich, v: number) => gerade(`${PNG}#${b}`, v, ecken[b]);
    for (const b of ALLE) await erwarteBild(w, b, soll(b, b === 'cover' || b === 'rueckseite' ? 120 / 180 : 20 / 180));

    await reiterDetails();
    await massAendern('dicke', '4');
    await erwarteBild(w, 'ruecken', soll('ruecken', 40 / 180));
    await erwarteBild(w, 'schnitt', soll('schnitt', 40 / 180));
    expect(await gespeichert(w, 'cover')).toBe(soll('cover', 120 / 180));
    expect(await gespeichert(w, 'rueckseite')).toBe(soll('rueckseite', 120 / 180));

    await massAendern('breite', '14');
    await erwarteBild(w, 'cover', soll('cover', 140 / 180));
    await erwarteBild(w, 'rueckseite', soll('rueckseite', 140 / 180));
    expect(await gespeichert(w, 'ruecken')).toBe(soll('ruecken', 40 / 180));
    expect(await gespeichert(w, 'schnitt')).toBe(soll('schnitt', 40 / 180));
    for (const b of ALLE) await erwarteVorlage(w, b, `${PNG}#${b}`, ecken[b]);
  }, 20_000);

  it('[REQ-169/AK-4] Seitenzahl ohne hinterlegte Dicke geändert: Buchrücken und Schnitt neu, Cover und Rückseite unverändert', async () => {
    const s = createImageStore();
    const ecken: Ecken = [
      { x: 0.1, y: 0.1 },
      { x: 0.9, y: 0.2 },
      { x: 0.8, y: 0.9 },
      { x: 0.2, y: 0.8 },
    ];
    for (const b of ALLE) await s.put('b1', b, `${b}-alt`, { bild: `${PNG}#${b}`, ecken });
    const neu = await bilderNeuZuschneiden(s, 'b1', { ...TASCHENBUCH, seitenanzahl: 200 }, { ...TASCHENBUCH, seitenanzahl: 600 });
    // 600 Seiten Taschenbuch: 600 · 0,0572 + 1,5 = 35,8 → 36 mm (REQ-077)
    for (const b of ['ruecken', 'schnitt'] as const) expect(await s.get('b1', b)).toBe(gerade(`${PNG}#${b}`, 36 / 190, ecken));
    for (const b of ['cover', 'rueckseite'] as const) expect(await s.get('b1', b)).toBe(`${b}-alt`);
    expect(Object.keys(neu).sort()).toEqual(['ruecken', 'schnitt']);
  });
});

// ============================================================================= AK-5
describe('REQ-169 Bestehende Bilder ohne Ausgangsbild', () => {
  const ALT = `${PNG}#alt`;

  it('[REQ-169/AK-5] altes Cover: nach Formatwechsel mittig aus dem gespeicherten Bild; neu aufgenommen gilt das neue Ausgangsbild', async () => {
    const w = await welt();
    await w.bilder.put(w.buch.id, 'cover', ALT);
    await oeffne(w);
    expect(q('[data-bereich="cover"] img[data-bereich-bild]')).toHaveAttribute('src', ALT);
    expect(await w.bilder.getVorlage(w.buch.id, 'cover')).toBeUndefined();
    await reiterDetails();
    await formatAendern('kleinformat');
    await erwarteBild(w, 'cover', mittig(ALT, KF));
    // Das beschnittene Bild wird nicht nachträglich zum Ausgangsbild: der nächste Zuschnitt baut darauf auf (REQ-115 AK-6).
    expect(await w.bilder.getVorlage(w.buch.id, 'cover')).toBeUndefined();
    await formatAendern('hardcover');
    await erwarteBild(w, 'cover', mittig(mittig(ALT, KF), HC));

    const ecken = await hinterlege(w, 'cover', AUS);
    await formatAendern('taschenbuch');
    await erwarteBild(w, 'cover', gerade(AUS, TB, ecken));
  });

  it('[REQ-169/AK-5] Update im Web: Bilder aus der Datenbank von 0.18.1 (IndexedDB Version 16) sind unverändert da', async () => {
    await new Promise<void>((fertig, fehler) => {
      const r = indexedDB.open('blaetterzeit', 16);
      r.onupgradeneeded = () => {
        const db = r.result;
        const bilder = db.createObjectStore('bilder');
        for (const b of ['ruecken', 'cover', 'schnitt']) bilder.put(`${ALT}-${b}`, `b1|${b}`);
        db.createObjectStore('buecher', { keyPath: 'buch.id' });
        db.createObjectStore('listen', { keyPath: 'id' });
        db.createObjectStore('listenBuecher', { keyPath: ['listeId', 'buchId'] });
        db.createObjectStore('zitate', { keyPath: 'id' });
        db.createObjectStore('profil');
        db.createObjectStore('jahresziele', { keyPath: 'jahr' });
        db.createObjectStore('regale', { keyPath: 'listeId' });
      };
      r.onsuccess = () => {
        r.result.close();
        fertig();
      };
      r.onerror = () => fehler(r.error);
    });
    const s = createImageStore();
    for (const b of ['ruecken', 'cover', 'schnitt'] as const) {
      expect(await s.get('b1', b), b).toBe(`${ALT}-${b}`);
      expect(await s.getVorlage('b1', b), b).toBeUndefined();
    }
    await s.put('b1', 'rueckseite', AUS2, { bild: AUS });
    expect(await createImageStore().get('b1', 'rueckseite')).toBe(AUS2);
    expect((await createImageStore().getVorlage('b1', 'rueckseite'))?.bild).toBe(AUS);
  });

  // ------------------------------------------------------------------ Gerät (SQLite + Dateien)
  async function nodeSqlite(): Promise<SqlVerbindung> {
    const modul = 'node:sqlite';
    type Anw = { run(...p: SqlWert[]): unknown; all(...p: SqlWert[]): Record<string, unknown>[] };
    const { DatabaseSync } = (await import(/* @vite-ignore */ modul)) as { DatabaseSync: new (pfad: string) => { prepare(sql: string): Anw } };
    const db = new DatabaseSync(':memory:');
    return {
      async ausfuehren(sql, parameter = []) {
        db.prepare(sql).run(...parameter);
      },
      async abfragen<T extends Record<string, unknown>>(sql: string, parameter: SqlWert[] = []) {
        return db.prepare(sql).all(...parameter).map((z) => ({ ...z }) as T);
      },
    };
  }
  function ablage(): Dateiablage & { dateien: Map<string, string> } {
    const dateien = new Map<string, string>();
    return {
      dateien,
      async schreiben(pfad, daten) {
        dateien.set(pfad, daten);
      },
      async lesen(pfad) {
        if (!dateien.has(pfad)) throw new Error(`Datei fehlt: ${pfad}`);
        return dateien.get(pfad)!;
      },
      async loeschen(pfad) {
        dateien.delete(pfad);
      },
    };
  }
  /** Gerätedatenbank im Stand 0.18.1 (Migration 20) mit drei Bildern zu zwei Büchern. */
  async function geraet0181() {
    const db = await nodeSqlite();
    const dateien = ablage();
    await migrieren(db, MIGRATIONEN.filter((m) => m.version <= 20));
    const saetze = [
      ['b1', 'cover', 'AAAA'],
      ['b1', 'ruecken', 'BBBB'],
      ['b2', 'schnitt', 'CCCC'],
    ] as const;
    for (const [id, b, daten] of saetze) {
      dateien.dateien.set(`bilder/${id}-${b}.jpg`, daten);
      await db.ausfuehren("INSERT INTO buch_bild (buch_id, bereich, datei, kopf, base64, geaendert) VALUES (?, ?, ?, 'data:image/jpeg;base64', 1, 'x')", [id, b, `bilder/${id}-${b}.jpg`]);
    }
    const pruefe = async () => {
      const s = new GeraeteImageStore(db, dateien);
      for (const [id, b, daten] of saetze) {
        expect(await s.get(id, b), `${id}/${b}`).toBe(`data:image/jpeg;base64,${daten}`);
        expect(await s.getVorlage(id, b)).toBeUndefined();
      }
      expect(await db.abfragen('SELECT buch_id FROM buch_bild')).toHaveLength(saetze.length);
      return s;
    };
    return { db, dateien, pruefe };
  }

  it('[REQ-169/AK-5] Update auf dem Gerät: alle Bilder bleiben, die Rückseite samt Ausgangsbild lässt sich speichern', async () => {
    const g = await geraet0181();
    await migrieren(g.db);
    const s = await g.pruefe();
    const ecken: Ecken = [
      { x: 0.1, y: 0.1 },
      { x: 0.9, y: 0.123456789 },
      { x: 0.8, y: 0.9 },
      { x: 0.2, y: 0.8 },
    ];
    await s.put('b1', 'rueckseite', 'data:image/png;base64,DDDD', { bild: 'data:image/png;base64,EEEE', ecken });
    const neu = new GeraeteImageStore(g.db, g.dateien);
    expect(await neu.get('b1', 'rueckseite')).toBe('data:image/png;base64,DDDD');
    expect(await neu.getVorlage('b1', 'rueckseite')).toEqual({ bild: 'data:image/png;base64,EEEE', ecken });
  });

  it('[REQ-169/AK-5] Update auf dem Gerät an jeder Stelle unterbrochen: der nächste Start holt es nach, kein Bild geht verloren', async () => {
    let unterbrochen = 0;
    for (let stelle = 1; ; stelle++) {
      expect(stelle, 'Ende der Migration nicht erreicht').toBeLessThan(100);
      const g = await geraet0181();
      let n = 0;
      const wacklig: SqlVerbindung = {
        ausfuehren: async (sql, p) => {
          if (++n === stelle) throw new Error('App beendet');
          return g.db.ausfuehren(sql, p);
        },
        abfragen: (sql, p) => g.db.abfragen(sql, p),
      };
      const durch = await migrieren(wacklig).then(
        () => true,
        () => false,
      );
      if (!durch) {
        unterbrochen++;
        await migrieren(g.db);
      }
      const s = await g.pruefe();
      await s.put('b1', 'rueckseite', 'data:image/png;base64,DDDD');
      expect(await s.get('b1', 'rueckseite')).toBe('data:image/png;base64,DDDD');
      if (durch) break;
    }
    expect(unterbrochen).toBeGreaterThan(0);
  });
});

// ============================================================================= AK-6
describe('REQ-169 Ausgangsbild wird mit entfernt', () => {
  it('[REQ-169/AK-6] „Foto entfernen“: Bild, Ausgangsbild und Eckpunkte weg, auch nach Neustart und Formatwechsel', async () => {
    const w = await welt();
    await oeffne(w);
    await hinterlege(w, 'cover');
    const rueck = await hinterlege(w, 'ruecken', AUS2);
    await menuePunkt('cover', 'Foto entfernen');
    await vi.waitFor(async () => expect(await gespeichert(w, 'cover')).toBeUndefined(), W);
    await neustart(w);
    expect(await w.bilder.getVorlage(w.buch.id, 'cover')).toBeUndefined();
    await erwarteVorlage(w, 'ruecken', AUS2, rueck);
    await reiterDetails();
    await formatAendern('kleinformat');
    await vi.waitFor(async () => expect(await gespeichert(w, 'ruecken')).not.toContain(`:${(25 / 190).toFixed(6)}:`), W);
    expect(await gespeichert(w, 'cover')).toBeUndefined();
  });

  it('[REQ-169/AK-6] Buch löschen: Ausgangsbilder aller Bereiche weg, die eines anderen Buches bleiben', async () => {
    const w = await welt();
    await w.bilder.put('anderes', 'cover', AUS2, { bild: AUS });
    for (const b of ALLE) await w.bilder.put(w.buch.id, b, AUS2, { bild: AUS });
    await oeffne(w);
    await hinterlege(w, 'cover');
    await reiterDetails();
    await tippe(q('[data-buch-loeschen]'));
    await tippe(q('[data-buch-loeschen-bestaetigen]'));
    await vi.waitFor(async () => expect(await w.repo.get(w.buch.id)).toBeUndefined(), W);
    const neu = createImageStore();
    for (const b of ALLE) {
      expect(await neu.get(w.buch.id, b), b).toBeUndefined();
      expect(await neu.getVorlage(w.buch.id, b), b).toBeUndefined();
    }
    expect((await neu.getVorlage('anderes', 'cover'))?.bild).toBe(AUS);
  });

  it.each<[string, (w: Welt) => Promise<unknown>, (w: Welt) => Promise<(v: number) => string>]>([
    [
      'Foto durch neues Foto',
      (w) => hinterlege(w, 'cover', AUS),
      async (w) => {
        const e = await hinterlege(w, 'cover', AUS2, true);
        return (v) => gerade(AUS2, v, e);
      },
    ],
    [
      'Foto durch Online-Cover (alte Eckpunkte gelten nicht weiter)',
      (w) => hinterlege(w, 'cover', AUS, true),
      async (w) => {
        await onlineCover(w);
        return (v) => mittig(ONLINE, v);
      },
    ],
    [
      'Online-Cover durch Foto',
      (w) => onlineCover(w),
      async (w) => {
        const e = await hinterlege(w, 'cover', AUS2);
        return (v) => gerade(AUS2, v, e);
      },
    ],
  ])('[REQ-169/AK-6] %s ersetzt: nach Formatwechsel aus dem neuen Ausgangsbild', async (_n, erst, dann) => {
    const w = await welt();
    await oeffne(w);
    await erst(w);
    const soll = await dann(w);
    await reiterDetails();
    await formatAendern('kleinformat');
    await erwarteBild(w, 'cover', soll(KF));
  });
});

// Ein Neuzuschnitt läuft noch, während die Buchdetails neu geöffnet und das Foto ersetzt oder entfernt wird: Buchdetails
// über die Hauptnavigation verlassen bzw. Maßänderung mit dem Lineal in der Bibliothek.
describe('REQ-169 Neuzuschnitt läuft noch, das Foto wird ersetzt oder entfernt', () => {
  const V: Ecken = [
    { x: 0.1, y: 0.1 },
    { x: 0.9, y: 0.1 },
    { x: 0.9, y: 0.9 },
    { x: 0.1, y: 0.9 },
  ];
  /** Bildspeicher, dessen erstes Lesen des Ausgangsbilds bis `weiter()` dauert (große Bilddatei auf dem Gerät). */
  function langsamerSpeicher(w: Welt) {
    let weiter = () => {};
    const tor = new Promise<void>((r) => (weiter = r));
    const lesen = w.bilder.getVorlage.bind(w.bilder);
    const spion = vi.spyOn(w.bilder, 'getVorlage').mockImplementationOnce(async (id, b) => {
      const v = await lesen(id, b);
      await tor;
      return v;
    });
    return { weiter, begonnen: () => vi.waitFor(() => expect(spion).toHaveBeenCalled(), W) };
  }
  type Ausloeser = (w: Welt, begonnen: () => Promise<unknown>) => Promise<unknown>;
  const buchdetailsVerlassen: Ausloeser = async (w, begonnen) => {
    await oeffne(w);
    await reiterDetails();
    await formatAendern('kleinformat');
    await begonnen();
    cleanup();
  };
  const lineal: Ausloeser = async (w, begonnen) => {
    const neu: Buch = { ...w.buch, unterformat: 'kleinformat' };
    await w.repo.save(neu);
    void bilderNeuZuschneiden(w.bilder, w.buch.id, w.buch, neu);
    await begonnen();
  };

  it.each<[string, Ausloeser]>([
    ['Buchdetails verlassen', buchdetailsVerlassen],
    ['Lineal', lineal],
  ])('[REQ-169/AK-6] %s, dann „Foto entfernen“: das Bild kommt nicht zurück', async (_n, ausloesen) => {
    const w = await welt();
    await w.bilder.put(w.buch.id, 'cover', 'data:image/png;base64,QQ==', { bild: AUS, ecken: V });
    const { weiter, begonnen } = langsamerSpeicher(w);
    await ausloesen(w, begonnen);
    await oeffne(w);
    await menuePunkt('cover', 'Foto entfernen');
    await warte(50);
    weiter();
    await warte(150);
    expect(await gespeichert(w, 'cover')).toBeUndefined();
    expect(await w.bilder.getVorlage(w.buch.id, 'cover')).toBeUndefined();
  });

  it.each<[string, Ausloeser]>([
    ['Buchdetails verlassen', buchdetailsVerlassen],
    ['Lineal', lineal],
  ])('[REQ-169/AK-6] %s, dann Foto ersetzt: das neue Foto bleibt', async (_n, ausloesen) => {
    const w = await welt();
    await w.bilder.put(w.buch.id, 'cover', 'data:image/png;base64,QQ==', { bild: AUS, ecken: V });
    const { weiter, begonnen } = langsamerSpeicher(w);
    await ausloesen(w, begonnen);
    await oeffne(w);
    w.foto = AUS2;
    await menuePunkt('cover', 'Aus Galerie auswählen');
    const z = await screen.findByRole('region', { name: 'Zuschnitt' }, W);
    await tippe(within(z).getByRole('button', { name: 'Bestätigen' }));
    await warte(50);
    weiter();
    await warte(150);
    expect(await gespeichert(w, 'cover')).toContain(`${AUS2}|z:${KF.toFixed(6)}`);
    expect((await w.bilder.getVorlage(w.buch.id, 'cover'))?.bild).toBe(AUS2);
  });
});

// ============================================================================= AK-7
describe('REQ-169 Maßänderung mit dem Lineal', () => {
  it('[REQ-169/AK-7] Dicke 3,0 → 3,6 und „Sichern“: Rückenfoto aus dem Ausgangsbild mit seinen Eckpunkten auf 3,6 : 22,0', async () => {
    vi.stubGlobal('innerWidth', 412);
    vi.stubGlobal('localStorage', window.localStorage);
    Element.prototype.scrollIntoView = () => {};
    const S = 5.9; // px je cm bei 412 px Breite (REQ-131)
    Element.prototype.getBoundingClientRect = function (this: HTMLElement) {
      const nr = Number(this.dataset?.brettNr);
      if (!nr && this.dataset?.regal === undefined) return echteMasse.call(this);
      const h = nr ? 30 * S + 9 : 700;
      const top = nr ? 100 + (nr - 1) * h : 100;
      return { top, bottom: top + h, left: 16, right: 396, width: 380, height: h, x: 16, y: top, toJSON() {} } as DOMRect;
    };
    vi.resetModules();
    const st = (await import('@/storage')) as typeof import('@/storage');
    const BibliothekRegal = (await import('@/bibliothek/BibliothekRegal')).default as unknown as ComponentType<Record<string, unknown>>;
    const bilder = st.createImageStore();
    const id = crypto.randomUUID();
    await st.createBookRepository().save({ id, titel: 'Alpha', status: 'ungelesen', breiteMm: 150, hoeheMm: 220, dickeMm: 30 });
    const listen = st.createListenRepository();
    const listeId = crypto.randomUUID();
    await listen.listeSpeichern({ id: listeId, art: 'bibliothek', name: 'Zuhause' });
    await listen.zuordnen({ listeId, buchId: id });
    const brettId = crypto.randomUUID();
    const regal: Regal = {
      listeId,
      einstellungen: { brettabstandCm: 30, wand: 'helles-holz', brett: 'walnuss' },
      bretter: [{ id: brettId, name: '', gesperrt: false }],
      objekte: [{ id: crypto.randomUUID(), art: 'buch', buchId: id, brettId, xCm: 10, lage: 'ruecken', liegtAuf: null, fixiert: false }],
    };
    await st.createRegalRepository().regalSpeichern(regal);
    await st.createEinstellungRepository().speichern('bibliothekZuletzt', listeId);
    const ecken: Ecken = [
      { x: 0.31, y: 0.1 },
      { x: 0.72, y: 0.15 },
      { x: 0.7, y: 0.9 },
      { x: 0.3, y: 0.85 },
    ];
    await bilder.put(id, 'ruecken', gerade(AUS, 30 / 220, ecken), { bild: AUS, ecken });
    await bilder.put(id, 'cover', AUS2, { bild: AUS2 });

    render(<BibliothekRegal bildspeicher={bilder} />);
    await vi.waitFor(() => expect(q(`[data-regal-buch="${id}"]`)).not.toBeNull(), W);
    await warte(60);
    await tippe(q('[data-kopf-zauberstab]'));
    await tippe(q(`[data-regal-buch="${id}"]`));
    await tippe(q('[data-bearbeitungsleiste] [data-leiste-reiter="masse"]'));
    await tippe(q('[data-lineal-achse="breite"]'));
    const skala = q('[data-lineal-skala]')!;
    await act(async () => {
      fireEvent.pointerDown(skala, { clientX: 200, pointerId: 1 });
      fireEvent.pointerMove(skala, { clientX: 134, pointerId: 1 }); // 110 px je cm
      fireEvent.pointerUp(skala, { clientX: 134, pointerId: 1 });
    });
    await warte(40);
    expect(q('[data-lineal-wert]')).toHaveTextContent('3,6 cm');
    await tippe(q('[data-auswahl-sichern]'));
    await vi.waitFor(async () => expect(await bilder.get(id, 'ruecken')).toBe(gerade(AUS, 36 / 220, ecken)), W);
    expect(await bilder.getVorlage(id, 'ruecken')).toEqual({ bild: AUS, ecken });
    expect(await bilder.get(id, 'cover')).toBe(AUS2);
  });
});

// ============================================================================= AK-8
describe('REQ-169 Cover aus „Manueller Eintrag“', () => {
  const blatt = () => screen.queryByRole('dialog', { name: 'Manueller Eintrag' });
  async function plus(option: string) {
    await tippe(screen.getByRole('button', { name: 'Buch hinzufügen' }));
    const m = await screen.findByRole('menu', { name: 'Buch hinzufügen' }, W);
    await tippe(q(`[data-option="${option}"]`, m) ?? within(m).getByRole('menuitem', { name: /Von Hand eintragen/ }));
  }
  const gib = (name: string, wert: string) =>
    act(async () => {
      fireEvent.change(within(blatt()!).getByLabelText(new RegExp(`^\\s*${name}\\s*$`, 'i')), { target: { value: wert } });
    });
  async function auswahl(punkt: string) {
    await tippe(q('[data-cover-hinzufuegen]'));
    await tippe(within(await screen.findByRole('menu', { name: 'Bild hinzufügen' }, W)).getByRole('menuitem', { name: punkt }));
  }
  type Optionen = { beiIsbn: (isbn: string) => void };

  it.each(['aufgenommen', 'online gesucht', 'per Barcode übernommen'] as const)(
    '[REQ-169/AK-8] Cover %s: Format vor „Hinzufügen“ und danach in den Buchdetails geändert, beide Male neu aus dem Ausgangsbild',
    async (art) => {
      const repo = new InMemoryBookRepository();
      const bilder = createImageStore();
      const scanner = { optionen: null as Optionen | null, starten: async (o: Optionen) => void (scanner.optionen = o), lichtSetzen: async () => {}, beenden: async () => {} };
      const treffer: Treffer = { quelle: 'dnb', angaben: { titel: 'Testbuch', nachname: 'Autorin', seitenanzahl: 300, isbn: '9783551551672', cover: ONLINE, ...TASCHENBUCH } };
      render(
        <BuecherAnsicht
          repository={repo}
          bildspeicher={bilder}
          bildquelle={quelleVon({ foto: AUS })}
          coverSuche={sucheVon({ online: ONLINE })}
          barcodeScanner={scanner}
          isbnSuche={{ suchen: async () => [treffer] }}
        />,
      );
      await screen.findByRole('heading', { name: 'Deine Bücher' }, W);
      let soll: (v: number) => string = (v) => mittig(ONLINE, v);
      if (art === 'per Barcode übernommen') {
        await plus('barcode');
        await vi.waitFor(() => expect(scanner.optionen).not.toBeNull(), W);
        await act(async () => {
          scanner.optionen!.beiIsbn('9783551551672');
          await new Promise((r) => setTimeout(r, 30));
        });
        await tippe(q('[data-treffer]', await screen.findByRole('dialog', { name: 'Gefundene Bücher' }, W)));
        await vi.waitFor(() => expect(blatt()).not.toBeNull(), W);
      } else {
        await plus('manuell');
        await vi.waitFor(() => expect(blatt()).not.toBeNull(), W);
        await gib('Titel', 'Testbuch');
        await gib('Seiten', '300');
        if (art === 'aufgenommen') {
          await auswahl('Aus Galerie auswählen');
          const ecken = await zuschneidenUndBestaetigen(true);
          soll = (v) => gerade(AUS, v, ecken);
        } else {
          await auswahl('Cover online suchen');
          await vi.waitFor(() => expect(q('[data-cover-treffer]')).not.toBeNull(), W);
          await tippe(q('[data-cover-treffer]'));
        }
      }
      const vorschau = () => q('[data-cover-hinzufuegen] img')?.getAttribute('src');
      await vi.waitFor(() => expect(vorschau()).toBe(soll(TB)), W);

      await formatAendern('kleinformat', blatt()!);
      await vi.waitFor(() => expect(vorschau()).toBe(soll(KF)), W);
      await tippe(within(blatt()!).getByRole('button', { name: 'Hinzufügen' }));
      await vi.waitFor(async () => expect(await repo.list()).toHaveLength(1), W);
      const [{ id }] = await repo.list();
      await vi.waitFor(async () => expect(await bilder.get(id, 'cover')).toBe(soll(KF)), W);

      await screen.findByRole('region', { name: 'Buchdetails' }, W);
      await vi.waitFor(() => expect(q('[data-reiterleiste]')).not.toBeNull(), W);
      await reiterDetails();
      await formatAendern('hardcover');
      await vi.waitFor(async () => expect(await bilder.get(id, 'cover')).toBe(soll(HC)), W);
    },
  );

  it('[REQ-169/AK-8] vorgemerktes Foto vor „Hinzufügen“ durch ein Online-Cover ersetzt: gespeichert ist nur dessen Ausgangsbild', async () => {
    const repo = new InMemoryBookRepository();
    const bilder = createImageStore();
    render(<BuecherAnsicht repository={repo} bildspeicher={bilder} bildquelle={quelleVon({ foto: AUS })} coverSuche={sucheVon({ online: ONLINE })} />);
    await screen.findByRole('heading', { name: 'Deine Bücher' }, W);
    await plus('manuell');
    await vi.waitFor(() => expect(blatt()).not.toBeNull(), W);
    await gib('Titel', 'Testbuch');
    await gib('Seiten', '300');
    await auswahl('Aus Galerie auswählen');
    await zuschneidenUndBestaetigen();
    await auswahl('Cover online suchen');
    await vi.waitFor(() => expect(q('[data-cover-treffer]')).not.toBeNull(), W);
    await tippe(q('[data-cover-treffer]'));
    await warte(60);
    await tippe(within(blatt()!).getByRole('button', { name: 'Hinzufügen' }));
    await vi.waitFor(async () => expect(await repo.list()).toHaveLength(1), W);
    const [{ id }] = await repo.list();
    await vi.waitFor(async () => expect(await bilder.get(id, 'cover')).toBe(mittig(ONLINE, TB)), W);
    const v = await bilder.getVorlage(id, 'cover');
    expect(v?.bild).toBe(ONLINE);
    expect(v?.ecken).toBeUndefined();
  });
});
