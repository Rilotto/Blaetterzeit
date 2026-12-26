/**
 * Akzeptanztests REQ-128 – Profil: Hintergrundbild aus der Galerie mit Abdeckung in der Palettenfarbe.
 * Abgeleitet aus dem REQ-Text (Sprint 15, Paket C).
 * Schnittstellen laut Entwickler: Zeile [data-profil-zeile="hintergrundbild"] mit [data-hintergrundbild-anzeige];
 * Fenster role=dialog „Hintergrundbild“ [data-fenster-hintergrundbild] mit [data-hintergrund-kachel=kein-bild|bild|hinzufuegen],
 * [data-hintergrund-bild=<id>][data-aktiv], [data-haken], [data-hintergrund-loeschen=<id>], Rückfrage alertdialog „Bild löschen?“,
 * Regler [data-abdeckung-regler], Anzeige [data-abdeckung-wert]; Zuschnitt [data-hintergrund-zuschnitt] mit
 * [data-zuschnitt-rahmen][data-verhaeltnis][data-ausschnitt][data-zoom]; App [data-hintergrundbild] mit
 * [data-hintergrund-abdeckung]. Speicher: EinstellungRepository + ImageStore (ADR-0002); „Neustart“ = neue App auf
 * denselben Speichern. Das Ausschneiden (Canvas) ist in jsdom nicht verfügbar und wird durch eine Attrappe ersetzt,
 * die die übergebenen Ecken und das Seitenverhältnis protokolliert.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { HintergrundSteuerung } from '@/profil/hintergrundbild';
import { InMemoryEinstellungRepository, InMemoryProfilRepository } from '@/storage';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import { InMemoryImageStore } from '@/storage/InMemoryImageStore';
import { rubrikFarbe } from '@/theme';
import ProfilAnsicht from '@/views/ProfilAnsicht';
import { APP_VERSION } from '@/plattform/version';

/** Laufende Version gilt als gesehen: sonst läge das Update-Fenster (REQ-165, dort geprüft) über der App. */
function gesehen<R extends { speichern(k: 'zuletztGeseheneVersion', w: string): Promise<void> }>(repo: R): R {
  void repo.speichern('zuletztGeseheneVersion', APP_VERSION);
  return repo;
}

const T = vi.hoisted(() => ({
  buecher: [{ id: '12800000-0000-4000-8000-000000000001', titel: 'Hintergrund-Testbuch', status: 'ungelesen' as const }],
  schnitte: [] as { ecken: { x: number; y: number }[]; verhaeltnis: number }[],
}));
vi.mock('@/buecher/demodaten', () => ({ demoBuecher: T.buecher }));
vi.mock('@/bild/bildverarbeitung', async (orig) => {
  const echt = await orig<typeof import('@/bild/bildverarbeitung')>();
  return {
    ...echt,
    zuschneiden: async (_bild: string, ecken: { x: number; y: number }[], verhaeltnis: number) => {
      T.schnitte.push({ ecken, verhaeltnis });
      return `data:image/jpeg;base64,ZUGESCHNITTEN${T.schnitte.length}`;
    },
  };
});

const QUER = 'data:image/jpeg;base64,UVVFUg=='; // „Querformat“-Galeriebild
const BILD_A = 'data:image/jpeg;base64,QUFB';
const BILD_B = 'data:image/jpeg;base64,QkJC';
const ID_A = '12800000-0000-4000-8000-00000000000a';
const ID_B = '12800000-0000-4000-8000-00000000000b';
const BREITE = 390;
const HOEHE = 844;
const VERH = BREITE / HOEHE;

let alteMasse: [number, number];
beforeEach(() => {
  T.schnitte.length = 0;
  localStorage.clear();
  alteMasse = [window.innerWidth, window.innerHeight];
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: BREITE });
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: HOEHE });
});
afterEach(() => {
  cleanup();
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: alteMasse[0] });
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: alteMasse[1] });
  localStorage.clear();
});

// --------------------------------------------------------------------------- Hilfen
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
const zeile = () => q('[data-profil-zeile="hintergrundbild"]');
const anzeige = () => norm(zeile()?.textContent).replace(/^Hintergrundbild\s*/, '');
const fenster = () => screen.queryByRole('dialog', { name: 'Hintergrundbild' });
const kacheln = () => qa('[data-hintergrund-kachel]', fenster()!).map((k) => k.getAttribute('data-hintergrund-kachel'));
const bildIds = () => qa('[data-hintergrund-bild]', fenster()!).map((k) => k.getAttribute('data-hintergrund-bild'));
const aktivIds = () =>
  qa('[data-aktiv="true"]', q('[data-hintergrundbild-raster]', fenster()!) ?? fenster()!).map(
    (k) => k.getAttribute('data-hintergrund-bild') ?? k.getAttribute('data-hintergrund-kachel'),
  );
const ebene = () => q('[data-hintergrundbild]');
const schicht = () => q('[data-hintergrund-abdeckung]');
const main = () => screen.getByRole('main');
const nav = () => screen.getByRole('navigation', { name: 'Hauptnavigation' });
const menue = (name: string) => tippe(within(nav()).getByRole('button', { name }));
const regler = () => q<HTMLInputElement>('[data-abdeckung-regler]', fenster()!)!;
async function reglerAuf(wert: number) {
  await act(async () => {
    fireEvent.change(regler(), { target: { value: String(wert) } });
    await new Promise((r) => setTimeout(r, 20));
  });
}

async function vorbelegt(bilder: [string, string][], aktiv?: string, abdeckung?: number) {
  const einst = gesehen(new InMemoryEinstellungRepository());
  const ablage = new InMemoryImageStore();
  const s = new HintergrundSteuerung(einst, ablage);
  for (const [id, url] of bilder) await s.hinzufuegen(url, id);
  if (aktiv !== undefined || bilder.length) await s.waehlen(aktiv);
  if (abdeckung !== undefined) await s.abdeckungSetzen(abdeckung);
  return { einst, ablage };
}

async function appProfil(einst = gesehen(new InMemoryEinstellungRepository()), ablage = new InMemoryImageStore()) {
  render(<App einstellungRepository={einst} bildspeicher={ablage} />);
  await menue('Profil');
  await vi.waitFor(() => expect(zeile()).not.toBeNull(), W);
  await warte();
  return { einst, ablage };
}

function profilAnsicht(galerie: () => Promise<string | null>, einst = gesehen(new InMemoryEinstellungRepository()), ablage = new InMemoryImageStore()) {
  render(
    <ProfilAnsicht
      einstellungRepository={einst}
      bildspeicher={ablage}
      bildquelle={{ galerie }}
      repository={new InMemoryBookRepository()}
      profilRepository={new InMemoryProfilRepository()}
    />,
  );
  return { einst, ablage };
}

async function oeffneFenster() {
  await vi.waitFor(() => expect(zeile()).not.toBeNull(), W);
  await warte();
  await tippe(zeile());
  expect(fenster()).not.toBeNull();
}

/** Zuschnitt: geladenes Galeriebild mit natürlichen Maßen melden (jsdom lädt keine Bilder). */
async function bildGeladen(b: number, h: number) {
  const img = q<HTMLImageElement>('[data-zuschnitt-rahmen] img')!;
  expect(img).not.toBeNull();
  Object.defineProperty(img, 'naturalWidth', { configurable: true, value: b });
  Object.defineProperty(img, 'naturalHeight', { configurable: true, value: h });
  await act(async () => {
    fireEvent.load(img);
    await new Promise((r) => setTimeout(r, 10));
  });
}
const ausschnittWerte = () => (q('[data-zuschnitt-rahmen]')!.getAttribute('data-ausschnitt') ?? '').split(',').map(Number);
const zuschnitt = () => screen.queryByRole('dialog', { name: 'Zuschnitt' });

// =========================================================================== AK-1
describe('AK-1 Zeile und Reihenfolge', () => {
  it('[REQ-128/AK-1] Karte „App“: Design, Hintergrundbild, Regalbretter, Charakterkarten, Buchschatten, Deine Startseite, Logo, Autorennamen, Versionsinfo; „Hintergrundbild“ zeigt „Kein Bild ›“', async () => {
    await appProfil();
    const karte = q('[data-profil-karte]')!;
    const namen = (Array.from(karte.children) as HTMLElement[]).map((z) => norm(q('[data-zeile-bezeichnung]', z)?.textContent ?? z.textContent).split(' ')[0]);
    expect(namen).toEqual(['Design', 'Hintergrundbild', 'Regalbretter', 'Charakterkarten', 'Buchschatten', 'Deine', 'Logo', 'Autorennamen', 'Versionsinfo']);
    expect(zeile()!.previousElementSibling).toBe(q('[data-profil-zeile="design"]'));
    expect(zeile()!.nextElementSibling).toBe(q('[data-profil-zeile="regalbretter"]'));
    expect(norm(q('[data-zeile-bezeichnung]', zeile()!)?.textContent)).toBe('Hintergrundbild');
    expect(norm(q('[data-hintergrundbild-anzeige]', zeile()!)?.textContent)).toBe('Kein Bild ›');
    expect(q('[data-zeile-pfeil]', zeile()!)).not.toBeNull();
    expect(anzeige()).toBe('Kein Bild ›');
  });

  it('[REQ-128/AK-1] gestaltet wie „Design“: gleiche Zeilen-, Bezeichnungs- und Wertgestaltung', async () => {
    await appProfil();
    const design = q('[data-profil-zeile="design"]')!;
    const z = zeile()!;
    expect(z.getAttribute('style')).toBe(design.getAttribute('style'));
    expect(q('[data-zeile-bezeichnung]', z)!.getAttribute('style')).toBe(q('[data-zeile-bezeichnung]', design)!.getAttribute('style'));
    expect(q('[data-zeile-pfeil]', z)!.getAttribute('style')).toBe(q('[data-zeile-pfeil]', design)!.getAttribute('style'));
  });

  it('[REQ-128/AK-1] mit aktivem Bild zeigt die Zeile „Eigenes Bild ›“; gespeicherte Bilder ohne aktive Wahl: „Kein Bild ›“', async () => {
    const { einst, ablage } = await vorbelegt([[ID_A, BILD_A]], ID_A);
    await appProfil(einst, ablage);
    await vi.waitFor(() => expect(anzeige()).toBe('Eigenes Bild ›'), W);
    cleanup();
    const zwei = await vorbelegt([[ID_A, BILD_A]], undefined);
    await appProfil(zwei.einst, zwei.ablage);
    expect(anzeige()).toBe('Kein Bild ›');
  });

  it('[REQ-128/AK-1] Fehlerfall: gespeicherte aktive Wahl verweist auf fehlende Bilddatei → „Kein Bild“, kein Hintergrund', async () => {
    const einst = gesehen(new InMemoryEinstellungRepository());
    await einst.speichern('hintergrundBilder', JSON.stringify([ID_A]));
    await einst.speichern('hintergrundBild', ID_A);
    await appProfil(einst, new InMemoryImageStore());
    expect(anzeige()).toBe('Kein Bild ›');
    expect(ebene()).toBeNull();
  });

  it('[REQ-128/AK-1] Antippen öffnet das Blatt „Hintergrundbild“: „Kein Bild“, Miniaturen (neueste zuerst), „Bild hinzufügen“, darunter Regler „Abdeckung“', async () => {
    const { einst, ablage } = await vorbelegt([[ID_B, BILD_B], [ID_A, BILD_A]], ID_A);
    await appProfil(einst, ablage);
    await tippe(zeile());
    const f = fenster()!;
    expect(f).not.toBeNull();
    expect(f.hasAttribute('data-fenster-hintergrundbild')).toBe(true);
    expect(norm(within(f).getByRole('heading').textContent)).toBe('Hintergrundbild');
    expect(kacheln()).toEqual(['kein-bild', 'bild', 'bild', 'hinzufuegen']);
    expect(bildIds()).toEqual([ID_A, ID_B]); // A zuletzt hochgeladen → zuerst
    expect(norm(q('[data-hintergrund-kachel="kein-bild"]', f)!.textContent)).toContain('Kein Bild');
    expect(norm(q('[data-hintergrund-kachel="hinzufuegen"]', f)!.textContent)).toContain('Bild hinzufügen');
    const raster = q('[data-hintergrund-kachel="hinzufuegen"]', f)!;
    expect(raster.compareDocumentPosition(regler()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(f).getByText('Abdeckung')).toBeInTheDocument();
    // Jede Miniatur hat ein Lösch-Symbol.
    expect(qa('[data-hintergrund-loeschen]', f).map((x) => x.getAttribute('data-hintergrund-loeschen'))).toEqual([ID_A, ID_B]);
    expect(within(f).getAllByRole('button', { name: 'Bild löschen' })).toHaveLength(2);
  });
});

// =========================================================================== AK-2
describe('AK-2 Hochladen und Zuschnitt', () => {
  it('[REQ-128/AK-2] Querformat-Bild: Zuschnitt im Hochformat-Bildschirmverhältnis, „Übernehmen“ speichert, Miniatur aktiv mit Haken', async () => {
    const galerie = vi.fn(async () => QUER);
    const { einst, ablage } = profilAnsicht(galerie);
    await oeffneFenster();
    await tippe(q('[data-hintergrund-kachel="hinzufuegen"]', fenster()!));
    expect(galerie).toHaveBeenCalledTimes(1);
    const z = zuschnitt()!;
    expect(z).not.toBeNull();
    expect(z.hasAttribute('data-hintergrund-zuschnitt')).toBe(true);
    expect(Number(q('[data-zuschnitt-rahmen]', z)!.getAttribute('data-verhaeltnis'))).toBeCloseTo(VERH, 3);
    await bildGeladen(1600, 900);
    // Ausschnitt: volle Bildhöhe, Breite so, dass (b·1600)/(h·900) = Bildschirmverhältnis, mittig.
    const [x, y, b, h] = ausschnittWerte();
    expect(h).toBeCloseTo(1, 3);
    expect(y).toBeCloseTo(0, 3);
    expect((b * 1600) / (h * 900)).toBeCloseTo(VERH, 2);
    expect(x + b / 2).toBeCloseTo(0.5, 3);
    expect(await einst.lesen('hintergrundBilder')).toBeUndefined();

    await tippe(within(z).getByRole('button', { name: 'Übernehmen' }));
    await vi.waitFor(() => expect(bildIds()).toHaveLength(1), W);
    expect(zuschnitt()).toBeNull();
    // Ausschneiden mit dem gezeigten Ausschnitt und dem Bildschirmverhältnis.
    expect(T.schnitte).toHaveLength(1);
    const { ecken, verhaeltnis } = T.schnitte[0];
    expect(verhaeltnis).toBeCloseTo(VERH, 3);
    const eb = ecken[2].x - ecken[0].x;
    const eh = ecken[2].y - ecken[0].y;
    expect((eb * 1600) / (eh * 900)).toBeCloseTo(VERH, 2);
    // Gespeichert wird das zugeschnittene Bild, nicht das Original.
    const id = bildIds()[0]!;
    expect(await ablage.get(id, 'cover')).toBe('data:image/jpeg;base64,ZUGESCHNITTEN1');
    expect(JSON.parse((await einst.lesen('hintergrundBilder'))!)).toEqual([id]);
    expect(await einst.lesen('hintergrundBild')).toBe(id);
    // Miniatur im Raster, aktiv, mit Haken; „Kein Bild“ ohne Haken.
    const kachel = q(`[data-hintergrund-bild="${id}"]`, fenster()!)!;
    expect(kachel.getAttribute('data-aktiv')).toBe('true');
    expect(q('[data-haken]', kachel)).not.toBeNull();
    expect(q('img', kachel)?.getAttribute('src')).toBe('data:image/jpeg;base64,ZUGESCHNITTEN1');
    expect(q('[data-hintergrund-kachel="kein-bild"]', fenster()!)!.getAttribute('data-aktiv')).toBe('false');
    expect(q('[data-haken]', q('[data-hintergrund-kachel="kein-bild"]', fenster()!)!)).toBeNull();
    expect(aktivIds()).toEqual([id]);
    expect(anzeige()).toBe('Eigenes Bild ›');
  });

  it('[REQ-128/AK-2] nach einem Neustart ist das hochgeladene Bild weiterhin aktiv (App zeigt es als Hintergrund)', async () => {
    const { einst, ablage } = profilAnsicht(async () => QUER);
    await oeffneFenster();
    await tippe(q('[data-hintergrund-kachel="hinzufuegen"]', fenster()!));
    await bildGeladen(1600, 900);
    await tippe(within(zuschnitt()!).getByRole('button', { name: 'Übernehmen' }));
    await vi.waitFor(() => expect(bildIds()).toHaveLength(1), W);
    const id = bildIds()[0]!;
    cleanup();
    // Neustart
    render(<App einstellungRepository={einst} bildspeicher={ablage} />);
    await vi.waitFor(() => expect(ebene()).not.toBeNull(), W);
    expect(ebene()!.style.backgroundImage).toContain('ZUGESCHNITTEN1');
    await menue('Profil');
    await vi.waitFor(() => expect(anzeige()).toBe('Eigenes Bild ›'), W);
    await tippe(zeile());
    expect(aktivIds()).toEqual([id]);
  });

  it('[REQ-128/AK-2] Ausschnitt ist verschiebbar und zoombar und bleibt dabei ganz im Bild', async () => {
    profilAnsicht(async () => QUER);
    await oeffneFenster();
    await tippe(q('[data-hintergrund-kachel="hinzufuegen"]', fenster()!));
    await bildGeladen(1600, 900);
    const rahmen = q('[data-zuschnitt-rahmen]')!;
    rahmen.getBoundingClientRect = () => ({ x: 0, y: 0, left: 0, top: 0, right: 200, bottom: 433, width: 200, height: 433, toJSON: () => ({}) }) as DOMRect;
    expect(Number(rahmen.getAttribute('data-zoom'))).toBeCloseTo(1, 3);
    const [x0, , b0] = ausschnittWerte();
    // Zoomen (Mausrad hinein) verkleinert den Ausschnitt.
    await act(async () => {
      fireEvent.wheel(rahmen, { deltaY: -300 });
    });
    expect(Number(rahmen.getAttribute('data-zoom'))).toBeGreaterThan(1);
    const [, , b1, h1] = ausschnittWerte();
    expect(b1).toBeLessThan(b0);
    expect(h1).toBeLessThan(1);
    expect((b1 * 1600) / (h1 * 900)).toBeCloseTo(VERH, 2); // Seitenverhältnis bleibt fest
    // Verschieben: Finger nach rechts → Ausschnitt nach links.
    const [x1] = ausschnittWerte();
    await act(async () => {
      fireEvent.pointerDown(rahmen, { pointerId: 1, clientX: 100, clientY: 200 });
      fireEvent.pointerMove(rahmen, { pointerId: 1, clientX: 130, clientY: 200 });
      fireEvent.pointerUp(rahmen, { pointerId: 1, clientX: 130, clientY: 200 });
    });
    const [x2] = ausschnittWerte();
    expect(x2).toBeLessThan(x1);
    // Grenzfall: sehr weit schieben → Ausschnitt endet am Bildrand, nicht darüber hinaus.
    await act(async () => {
      fireEvent.pointerDown(rahmen, { pointerId: 2, clientX: 0, clientY: 0 });
      fireEvent.pointerMove(rahmen, { pointerId: 2, clientX: 100000, clientY: 100000 });
      fireEvent.pointerUp(rahmen, { pointerId: 2, clientX: 100000, clientY: 100000 });
    });
    const [x3, y3] = ausschnittWerte();
    expect(x3).toBeCloseTo(0, 3);
    expect(y3).toBeCloseTo(0, 3);
    await act(async () => {
      fireEvent.pointerDown(rahmen, { pointerId: 3, clientX: 0, clientY: 0 });
      fireEvent.pointerMove(rahmen, { pointerId: 3, clientX: -100000, clientY: -100000 });
      fireEvent.pointerUp(rahmen, { pointerId: 3, clientX: -100000, clientY: -100000 });
    });
    const [x4, y4, b4, h4] = ausschnittWerte();
    expect(x4 + b4).toBeCloseTo(1, 3);
    expect(y4 + h4).toBeCloseTo(1, 3);
    // Zoom heraus unter 1 ist nicht möglich (Rahmen bleibt gefüllt).
    await act(async () => {
      fireEvent.wheel(rahmen, { deltaY: 100000 });
    });
    expect(Number(rahmen.getAttribute('data-zoom'))).toBeCloseTo(1, 3);
    expect(ausschnittWerte()[3]).toBeCloseTo(1, 3);
    expect(x0).toBeGreaterThan(0);
  });

  it('[REQ-128/AK-2] Übernehmen nach Verschieben schneidet den gezeigten Ausschnitt aus', async () => {
    profilAnsicht(async () => QUER);
    await oeffneFenster();
    await tippe(q('[data-hintergrund-kachel="hinzufuegen"]', fenster()!));
    await bildGeladen(1600, 900);
    const rahmen = q('[data-zuschnitt-rahmen]')!;
    rahmen.getBoundingClientRect = () => ({ x: 0, y: 0, left: 0, top: 0, right: 200, bottom: 433, width: 200, height: 433, toJSON: () => ({}) }) as DOMRect;
    await act(async () => {
      fireEvent.pointerDown(rahmen, { pointerId: 1, clientX: 0, clientY: 0 });
      fireEvent.pointerMove(rahmen, { pointerId: 1, clientX: 100000, clientY: 0 });
      fireEvent.pointerUp(rahmen, { pointerId: 1, clientX: 100000, clientY: 0 });
    });
    await tippe(within(zuschnitt()!).getByRole('button', { name: 'Übernehmen' }));
    await vi.waitFor(() => expect(T.schnitte).toHaveLength(1), W);
    expect(T.schnitte[0].ecken[0].x).toBeCloseTo(0, 3);
    expect(T.schnitte[0].ecken[0].y).toBeCloseTo(0, 3);
  });

  it('[REQ-128/AK-2] Zuschnitt im Hochformat auch bei quer gehaltenem Bildschirm (Verhältnis < 1)', async () => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: HOEHE });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: BREITE });
    profilAnsicht(async () => QUER);
    await oeffneFenster();
    await tippe(q('[data-hintergrund-kachel="hinzufuegen"]', fenster()!));
    expect(Number(q('[data-zuschnitt-rahmen]')!.getAttribute('data-verhaeltnis'))).toBeCloseTo(VERH, 3);
  });

  it('[REQ-128/AK-2] „Abbrechen“ im Zuschnitt speichert nichts, Fenster bleibt offen, Wahl unverändert', async () => {
    const vor = await vorbelegt([[ID_A, BILD_A]], ID_A);
    const { einst, ablage } = profilAnsicht(async () => QUER, vor.einst, vor.ablage);
    await oeffneFenster();
    await tippe(q('[data-hintergrund-kachel="hinzufuegen"]', fenster()!));
    await bildGeladen(1600, 900);
    await tippe(within(zuschnitt()!).getByRole('button', { name: 'Abbrechen' }));
    expect(zuschnitt()).toBeNull();
    expect(fenster()).not.toBeNull();
    expect(bildIds()).toEqual([ID_A]);
    expect(aktivIds()).toEqual([ID_A]);
    expect(T.schnitte).toHaveLength(0);
    expect(JSON.parse((await einst.lesen('hintergrundBilder'))!)).toEqual([ID_A]);
    expect(await einst.lesen('hintergrundBild')).toBe(ID_A);
    expect(await ablage.get(ID_A, 'cover')).toBe(BILD_A);
  });

  it('[REQ-128/AK-2] weiteres Bild: steht vorn im Raster und wird aktiv, das bisherige bleibt gespeichert', async () => {
    const vor = await vorbelegt([[ID_A, BILD_A]], ID_A);
    const { einst, ablage } = profilAnsicht(async () => QUER, vor.einst, vor.ablage);
    await oeffneFenster();
    await tippe(q('[data-hintergrund-kachel="hinzufuegen"]', fenster()!));
    await bildGeladen(1600, 900);
    await tippe(within(zuschnitt()!).getByRole('button', { name: 'Übernehmen' }));
    await vi.waitFor(() => expect(bildIds()).toHaveLength(2), W);
    const neu = bildIds()[0]!;
    expect(neu).not.toBe(ID_A);
    expect(bildIds()[1]).toBe(ID_A);
    expect(aktivIds()).toEqual([neu]);
    expect(kacheln()).toEqual(['kein-bild', 'bild', 'bild', 'hinzufuegen']);
    expect(await ablage.get(ID_A, 'cover')).toBe(BILD_A);
    expect(JSON.parse((await einst.lesen('hintergrundBilder'))!)).toEqual([neu, ID_A]);
  });

  it('[REQ-128/AK-2] Fehlerfall: Galeriezugriff verweigert bzw. Auswahl abgebrochen (null) → kein Zuschnitt, nichts geändert', async () => {
    const vor = await vorbelegt([[ID_A, BILD_A]], ID_A);
    const galerie = vi.fn(async () => null);
    const { einst } = profilAnsicht(galerie, vor.einst, vor.ablage);
    await oeffneFenster();
    await tippe(q('[data-hintergrund-kachel="hinzufuegen"]', fenster()!));
    expect(galerie).toHaveBeenCalledTimes(1);
    expect(zuschnitt()).toBeNull();
    expect(bildIds()).toEqual([ID_A]);
    expect(aktivIds()).toEqual([ID_A]);
    expect(await einst.lesen('hintergrundBild')).toBe(ID_A);
  });

  it('[REQ-128/AK-2] Fehlerfall: Galerie wirft einen Fehler → kein Absturz, kein Zuschnitt, nichts gespeichert', async () => {
    const { einst } = profilAnsicht(async () => {
      throw new Error('Zugriff verweigert');
    });
    await oeffneFenster();
    await tippe(q('[data-hintergrund-kachel="hinzufuegen"]', fenster()!));
    expect(zuschnitt()).toBeNull();
    expect(fenster()).not.toBeNull();
    expect(bildIds()).toEqual([]);
    expect(await einst.lesen('hintergrundBilder')).toBeUndefined();
  });
});

// =========================================================================== AK-3
describe('AK-3 Wechseln, „Kein Bild“, Löschen', () => {
  it('[REQ-128/AK-3] A aktiv → B → „Kein Bild“ → B → A löschen → B bleibt aktiv → B löschen → „Kein Bild“; jeweils sofort gespeichert', async () => {
    const vor = await vorbelegt([[ID_B, BILD_B], [ID_A, BILD_A]], ID_A);
    const { einst, ablage } = await appProfil(vor.einst, vor.ablage);
    await tippe(zeile());
    expect(aktivIds()).toEqual([ID_A]);

    await tippe(q(`[data-hintergrund-bild="${ID_B}"] [data-hintergrund-kachel="bild"]`, fenster()!));
    expect(aktivIds()).toEqual([ID_B]);
    expect(qa('[data-haken]', fenster()!)).toHaveLength(1);
    expect(q('[data-haken]', q(`[data-hintergrund-bild="${ID_B}"]`, fenster()!)!)).not.toBeNull();
    expect(await einst.lesen('hintergrundBild')).toBe(ID_B);
    expect(ebene()!.style.backgroundImage).toContain(BILD_B); // sofort app-weit

    await tippe(q('[data-hintergrund-kachel="kein-bild"]', fenster()!));
    expect(aktivIds()).toEqual(['kein-bild']);
    expect(q('[data-haken]', q('[data-hintergrund-kachel="kein-bild"]', fenster()!)!)).not.toBeNull();
    expect(qa('[data-haken]', fenster()!)).toHaveLength(1);
    expect(await einst.lesen('hintergrundBild')).toBe('');
    expect(ebene()).toBeNull();
    expect(bildIds()).toEqual([ID_A, ID_B]); // „Kein Bild“ löscht nichts

    await tippe(q(`[data-hintergrund-bild="${ID_B}"] [data-hintergrund-kachel="bild"]`, fenster()!));
    expect(aktivIds()).toEqual([ID_B]);

    // A löschen: Rückfrage; erst „Abbrechen“ (nichts passiert), dann „Löschen“.
    await tippe(q(`[data-hintergrund-loeschen="${ID_A}"]`, fenster()!));
    let frage = screen.getByRole('alertdialog', { name: 'Bild löschen?' });
    expect(within(frage).getByText('Bild löschen?')).toBeInTheDocument();
    await tippe(within(frage).getByRole('button', { name: 'Abbrechen' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(bildIds()).toEqual([ID_A, ID_B]);
    expect(await ablage.get(ID_A, 'cover')).toBe(BILD_A);

    await tippe(q(`[data-hintergrund-loeschen="${ID_A}"]`, fenster()!));
    frage = screen.getByRole('alertdialog', { name: 'Bild löschen?' });
    await tippe(within(frage).getByRole('button', { name: 'Löschen' }));
    await vi.waitFor(() => expect(bildIds()).toEqual([ID_B]), W);
    expect(aktivIds()).toEqual([ID_B]);
    expect(await ablage.get(ID_A, 'cover')).toBeUndefined();
    expect(JSON.parse((await einst.lesen('hintergrundBilder'))!)).toEqual([ID_B]);
    expect(await einst.lesen('hintergrundBild')).toBe(ID_B);
    expect(fenster()).not.toBeNull();

    // Aktives B löschen → „Kein Bild“.
    await tippe(q(`[data-hintergrund-loeschen="${ID_B}"]`, fenster()!));
    await tippe(within(screen.getByRole('alertdialog', { name: 'Bild löschen?' })).getByRole('button', { name: 'Löschen' }));
    await vi.waitFor(() => expect(bildIds()).toEqual([]), W);
    expect(aktivIds()).toEqual(['kein-bild']);
    expect(kacheln()).toEqual(['kein-bild', 'hinzufuegen']);
    expect(await ablage.get(ID_B, 'cover')).toBeUndefined();
    expect(await einst.lesen('hintergrundBild')).toBe('');
    expect(ebene()).toBeNull();
    expect(anzeige()).toBe('Kein Bild ›');
  });

  it('[REQ-128/AK-3] Wahl und Löschung überdauern einen Neustart', async () => {
    const vor = await vorbelegt([[ID_B, BILD_B], [ID_A, BILD_A]], ID_A);
    const { einst, ablage } = await appProfil(vor.einst, vor.ablage);
    await tippe(zeile());
    await tippe(q(`[data-hintergrund-bild="${ID_B}"] [data-hintergrund-kachel="bild"]`, fenster()!));
    await tippe(q(`[data-hintergrund-loeschen="${ID_A}"]`, fenster()!));
    await tippe(within(screen.getByRole('alertdialog', { name: 'Bild löschen?' })).getByRole('button', { name: 'Löschen' }));
    await vi.waitFor(() => expect(bildIds()).toEqual([ID_B]), W);
    cleanup();
    await appProfil(einst, ablage);
    await vi.waitFor(() => expect(anzeige()).toBe('Eigenes Bild ›'), W);
    expect(ebene()!.style.backgroundImage).toContain(BILD_B);
    await tippe(zeile());
    expect(bildIds()).toEqual([ID_B]);
    expect(aktivIds()).toEqual([ID_B]);
  });

  it('[REQ-128/AK-3] Rückfrage: Tippen außerhalb schließt ohne zu löschen', async () => {
    const vor = await vorbelegt([[ID_A, BILD_A]], ID_A);
    const { ablage } = await appProfil(vor.einst, vor.ablage);
    await tippe(zeile());
    await tippe(q(`[data-hintergrund-loeschen="${ID_A}"]`, fenster()!));
    expect(screen.getByRole('alertdialog', { name: 'Bild löschen?' })).toBeInTheDocument();
    await tippe(q('[data-rueckfrage-hintergrund]'));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(bildIds()).toEqual([ID_A]);
    expect(aktivIds()).toEqual([ID_A]);
    expect(await ablage.get(ID_A, 'cover')).toBe(BILD_A);
  });

  it('[REQ-128/AK-3] Löschen eines nicht aktiven Bildes bei „Kein Bild“ lässt „Kein Bild“ aktiv', async () => {
    const vor = await vorbelegt([[ID_B, BILD_B], [ID_A, BILD_A]], undefined);
    const { einst } = await appProfil(vor.einst, vor.ablage);
    await tippe(zeile());
    expect(aktivIds()).toEqual(['kein-bild']);
    await tippe(q(`[data-hintergrund-loeschen="${ID_A}"]`, fenster()!));
    await tippe(within(screen.getByRole('alertdialog', { name: 'Bild löschen?' })).getByRole('button', { name: 'Löschen' }));
    await vi.waitFor(() => expect(bildIds()).toEqual([ID_B]), W);
    expect(aktivIds()).toEqual(['kein-bild']);
    expect(await einst.lesen('hintergrundBild')).not.toBe(ID_B);
    expect(ebene()).toBeNull();
  });

  it('[REQ-128/AK-3] Wahl ohne „Sichern“: Fenster schließen behält die Wahl', async () => {
    const vor = await vorbelegt([[ID_B, BILD_B], [ID_A, BILD_A]], ID_A);
    await appProfil(vor.einst, vor.ablage);
    await tippe(zeile());
    expect(within(fenster()!).queryByRole('button', { name: /Sichern/ })).toBeNull();
    await tippe(q(`[data-hintergrund-bild="${ID_B}"] [data-hintergrund-kachel="bild"]`, fenster()!));
    await tippe(within(fenster()!).getByRole('button', { name: 'Schließen' }));
    expect(fenster()).toBeNull();
    expect(ebene()!.style.backgroundImage).toContain(BILD_B);
    expect(anzeige()).toBe('Eigenes Bild ›');
  });
});

// =========================================================================== AK-4
describe('AK-4 Hintergrund mit Abdeckung', () => {
  function pruefeHintergrund(seite: string, url = BILD_A, prozent = 60) {
    const e = ebene();
    expect(e, `Hintergrundbild auf „${seite}“`).not.toBeNull();
    expect(e!.style.backgroundImage).toContain(url);
    expect(e!.style.backgroundSize).toBe('cover');
    // Feststehend: liegt nicht im scrollenden Inhaltsbereich.
    expect(main().contains(e)).toBe(false);
    const s = schicht()!;
    expect(s).not.toBeNull();
    expect(e!.contains(s)).toBe(true);
    expect(s.style.backgroundColor).toBe(rubrikFarbe('hintergrund'));
    expect(Number(s.style.opacity)).toBeCloseTo(prozent / 100, 5);
    expect(main().style.backgroundColor, `Inhalt auf „${seite}“ durchsichtig`).toBe('transparent');
  }

  it('[REQ-128/AK-4] Startseite, „Bücher“, Statistik, Profil und Buchdetails: Bild mit Schicht in Palettenfarbe, 60 % Deckkraft', async () => {
    const { einst, ablage } = await vorbelegt([[ID_A, BILD_A]], ID_A);
    render(<App einstellungRepository={einst} bildspeicher={ablage} />);
    await vi.waitFor(() => expect(ebene()).not.toBeNull(), W);
    pruefeHintergrund('Start');
    await menue('Bücher');
    pruefeHintergrund('Bücher');
    await menue('Statistik');
    pruefeHintergrund('Statistik');
    await menue('Profil');
    pruefeHintergrund('Profil');
    await menue('Bücher');
    const titel = await screen.findAllByText('Hintergrund-Testbuch', undefined, W);
    await tippe(titel[0]);
    await screen.findByRole('region', { name: 'Buchdetails' }, W);
    pruefeHintergrund('Buchdetails');
  });

  it('[REQ-128/AK-4] Bottom-Sheet „Design“ und Fenster „Hintergrundbild“ behalten ihren einfarbigen Hintergrund', async () => {
    const { einst, ablage } = await vorbelegt([[ID_A, BILD_A]], ID_A);
    await appProfil(einst, ablage);
    await tippe(q('[data-profil-zeile="design"]'));
    const design = screen.getByRole('dialog', { name: 'Design' });
    const fd = design.style.backgroundColor;
    expect(fd).not.toBe('');
    expect(fd).not.toBe('transparent');
    expect(design.style.backgroundImage ?? '').not.toContain(BILD_A);
    expect(ebene()!.contains(design)).toBe(false);
    await tippe(within(design).getByRole('button', { name: 'Schließen' }));
    await tippe(zeile());
    const fh = fenster()!.style.backgroundColor;
    expect(fh).not.toBe('');
    expect(fh).not.toBe('transparent');
    expect(fh).toBe(fd); // Stil wie „Design“
  });

  it('[REQ-128/AK-4] Bildebene ist nicht bedienbar und verdeckt nichts (keine Zeigerereignisse)', async () => {
    const { einst, ablage } = await vorbelegt([[ID_A, BILD_A]], ID_A);
    render(<App einstellungRepository={einst} bildspeicher={ablage} />);
    await vi.waitFor(() => expect(ebene()).not.toBeNull(), W);
    expect(ebene()!.style.pointerEvents).toBe('none');
    expect(ebene()!.getAttribute('aria-hidden')).toBe('true');
  });
});

// =========================================================================== AK-5
describe('AK-5 Regler „Abdeckung“', () => {
  it('[REQ-128/AK-5] ohne frühere Einstellung 60 %; Regler 0–100', async () => {
    const { einst, ablage } = await vorbelegt([[ID_A, BILD_A]], ID_A);
    await appProfil(einst, ablage);
    expect(Number(schicht()!.style.opacity)).toBeCloseTo(0.6, 5);
    await tippe(zeile());
    expect(norm(q('[data-abdeckung-wert]', fenster()!)!.textContent)).toBe('60 %');
    expect(regler().type).toBe('range');
    expect(regler().min).toBe('0');
    expect(regler().max).toBe('100');
    expect(regler().value).toBe('60');
  });

  it('[REQ-128/AK-5] auf 20 % stellen wirkt sofort, wird gespeichert und gilt nach Neustart', async () => {
    const vor = await vorbelegt([[ID_A, BILD_A]], ID_A);
    const { einst, ablage } = await appProfil(vor.einst, vor.ablage);
    await tippe(zeile());
    await reglerAuf(20);
    expect(norm(q('[data-abdeckung-wert]', fenster()!)!.textContent)).toBe('20 %');
    expect(Number(schicht()!.style.opacity)).toBeCloseTo(0.2, 5);
    expect(await einst.lesen('hintergrundAbdeckung')).toBe('20');
    cleanup();
    render(<App einstellungRepository={einst} bildspeicher={ablage} />);
    await vi.waitFor(() => expect(schicht()).not.toBeNull(), W);
    expect(Number(schicht()!.style.opacity)).toBeCloseTo(0.2, 5);
    await menue('Profil');
    await vi.waitFor(() => expect(zeile()).not.toBeNull(), W);
    await tippe(zeile());
    expect(norm(q('[data-abdeckung-wert]', fenster()!)!.textContent)).toBe('20 %');
    expect(regler().value).toBe('20');
  });

  it('[REQ-128/AK-5] Grenzwerte 0 % (Bild unverdeckt) und 100 % (voll abgedeckt)', async () => {
    const vor = await vorbelegt([[ID_A, BILD_A]], ID_A);
    const { einst } = await appProfil(vor.einst, vor.ablage);
    await tippe(zeile());
    await reglerAuf(0);
    expect(Number(schicht()!.style.opacity)).toBe(0);
    expect(norm(q('[data-abdeckung-wert]', fenster()!)!.textContent)).toBe('0 %');
    expect(await einst.lesen('hintergrundAbdeckung')).toBe('0');
    await reglerAuf(100);
    expect(Number(schicht()!.style.opacity)).toBe(1);
    expect(await einst.lesen('hintergrundAbdeckung')).toBe('100');
  });

  it('[REQ-128/AK-5] Fehlerfall: unlesbarer bzw. außerhalb liegender gespeicherter Wert → 60 % bzw. auf 0–100 begrenzt', async () => {
    const vor = await vorbelegt([[ID_A, BILD_A]], ID_A);
    await vor.einst.speichern('hintergrundAbdeckung', 'abc');
    render(<App einstellungRepository={vor.einst} bildspeicher={vor.ablage} />);
    await vi.waitFor(() => expect(schicht()).not.toBeNull(), W);
    expect(Number(schicht()!.style.opacity)).toBeCloseTo(0.6, 5);
    cleanup();
    await vor.einst.speichern('hintergrundAbdeckung', '250');
    render(<App einstellungRepository={vor.einst} bildspeicher={vor.ablage} />);
    await vi.waitFor(() => expect(schicht()).not.toBeNull(), W);
    expect(Number(schicht()!.style.opacity)).toBe(1);
  });

  it('[REQ-128/AK-5] Abdeckung bleibt beim Bildwechsel und bei „Kein Bild“ erhalten', async () => {
    const vor = await vorbelegt([[ID_B, BILD_B], [ID_A, BILD_A]], ID_A, 35);
    const { einst } = await appProfil(vor.einst, vor.ablage);
    await tippe(zeile());
    await tippe(q('[data-hintergrund-kachel="kein-bild"]', fenster()!));
    await tippe(q(`[data-hintergrund-bild="${ID_B}"] [data-hintergrund-kachel="bild"]`, fenster()!));
    expect(Number(schicht()!.style.opacity)).toBeCloseTo(0.35, 5);
    expect(await einst.lesen('hintergrundAbdeckung')).toBe('35');
  });
});

// =========================================================================== AK-6
describe('AK-6 Palettenwechsel und ohne Bild', () => {
  const variable = () => q('[data-app-wurzel]')!.style.getPropertyValue('--bz-farbe-hintergrund').trim().toUpperCase();

  it('[REQ-128/AK-6] dunkles Farbdesign wählen: Bild bleibt, Schicht hat die Hintergrundfarbe der neuen Palette', async () => {
    const vor = await vorbelegt([[ID_A, BILD_A]], ID_A);
    const { einst } = await appProfil(vor.einst, vor.ablage);
    expect(variable()).toBe('#FAF6EB');
    await tippe(q('[data-profil-zeile="design"]'));
    const design = screen.getByRole('dialog', { name: 'Design' });
    await tippe(q('[data-design-gruppe="dunkel"]', design));
    await tippe(q('[data-farbdesign="nachtlektuere"]', design));
    expect(q('[data-app-wurzel]')!.getAttribute('data-farbdesign')).toBe('nachtlektuere');
    expect(variable()).toBe('#18221D'); // Sprint 17 (REQ-160): Kennung "nachtlektuere" = „Nachtwald“
    expect(ebene()).not.toBeNull();
    expect(ebene()!.style.backgroundImage).toContain(BILD_A);
    expect(schicht()!.style.backgroundColor).toBe(rubrikFarbe('hintergrund'));
    expect(Number(schicht()!.style.opacity)).toBeCloseTo(0.6, 5);
    expect(await einst.lesen('hintergrundBild')).toBe(ID_A);
    // Zurück auf ein helles Design: Bild weiterhin aktiv.
    await tippe(q('[data-design-gruppe="hell"]', design));
    await tippe(q('[data-farbdesign="salbei"]', design));
    expect(variable()).toBe('#F3F2ED') // Sprint 17 (REQ-160): „Salbeigarten“;
    expect(ebene()!.style.backgroundImage).toContain(BILD_A);
  });

  it('[REQ-128/AK-6] gespeichertes dunkles Design + Bild nach Neustart: Bild aktiv, Schicht in Palettenfarbe', async () => {
    const vor = await vorbelegt([[ID_A, BILD_A]], ID_A);
    await vor.einst.speichern('farbdesign', 'polarnacht');
    render(<App einstellungRepository={vor.einst} bildspeicher={vor.ablage} />);
    await vi.waitFor(() => expect(ebene()).not.toBeNull(), W);
    await vi.waitFor(() => expect(variable()).toBe('#0F1620'), W);
    expect(schicht()!.style.backgroundColor).toBe(rubrikFarbe('hintergrund'));
  });

  it('[REQ-128/AK-6] mit „Kein Bild“ zeigen die Seiten den einfarbigen Palettenhintergrund wie bisher', async () => {
    const vor = await vorbelegt([[ID_A, BILD_A]], ID_A);
    await appProfil(vor.einst, vor.ablage);
    await tippe(zeile());
    await tippe(q('[data-hintergrund-kachel="kein-bild"]', fenster()!));
    await tippe(within(fenster()!).getByRole('button', { name: 'Schließen' }));
    for (const seite of ['Start', 'Bücher', 'Statistik', 'Profil']) {
      await menue(seite);
      expect(ebene(), seite).toBeNull();
      expect(schicht(), seite).toBeNull();
      expect(main().style.backgroundColor, seite).toBe(rubrikFarbe('hintergrund'));
    }
  });

  it('[REQ-128/AK-6] ohne je ein Bild: kein Hintergrundbild, Inhalt einfarbig (unverändert)', async () => {
    render(<App einstellungRepository={gesehen(new InMemoryEinstellungRepository())} bildspeicher={new InMemoryImageStore()} />);
    await warte(50);
    expect(ebene()).toBeNull();
    expect(main().style.backgroundColor).toBe(rubrikFarbe('hintergrund'));
    expect(q('[data-app-wurzel]')!.style.backgroundColor).toBe(rubrikFarbe('hintergrund'));
  });
});
