/**
 * Akzeptanztests REQ-177 – Rückseite ohne Foto zeigt „Worum geht es?“, auch im 3D-Modell.
 * Abgeleitet aus dem REQ-Text; Kennungen laut sprints/sprint-18/plan-0.18.4.md (Schnittstellen-Absprache).
 * jsdom misst keine Texthöhe: Einpassen wird über `textEinpassen` mit übergebener Messung geprüft, die echte Darstellung
 * prüft der Scrum Master im Browser. Texte frei erfunden.
 */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DOPPELTIPP_MS } from '@/buchdetails/doppeltipp';
import type { Buch } from '@/domain/buch';
import { SCHRIFT_MAX, SCHRIFT_MIN, textEinpassen } from '@/domain/rueckseitentext';
import { InMemoryListenRepository, InMemoryZitatRepository, type Bildbereich } from '@/storage';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import { InMemoryImageStore } from '@/storage/InMemoryImageStore';
import BuchDetails from '@/views/BuchDetails';

vi.mock('@/buecher/demodaten', () => ({ demoBuecher: [] }));
afterEach(async () => {
  cleanup();
  await new Promise((r) => setTimeout(r, 50));
});

const W = { timeout: 4000 };
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC';
const ZWEI = ['Mira erbt einen Leuchtturm.', 'Nachts brennt dort Licht.'];
const TEXT = ZWEI.join('\n\n');
const norm = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim();
const ohneLeer = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, '');
const q = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const bereich = (b: Bildbereich) => {
  const e = q(`[data-bereich="${b}"]`);
  expect(e, `Bereich ${b}`).not.toBeNull();
  return e!;
};
const text = () => q('[data-rueckseitentext]', bereich('rueckseite'));
const ansicht3d = () => screen.queryByRole('dialog', { name: '3D-Ansicht' });
const menue = () => screen.queryByRole('menu', { name: 'Bild hinzufügen' });
async function warte(ms = 30) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}
async function tippe(el: Element | null | undefined) {
  expect(el, 'Element zum Antippen').toBeTruthy();
  await act(async () => {
    fireEvent.click(el!);
    await new Promise((r) => setTimeout(r, 20));
  });
}
async function doppeltipp(el: HTMLElement) {
  await act(async () => {
    fireEvent.click(el);
    fireEvent.click(el);
  });
}
async function welt(fotos: Bildbereich[], f: Partial<Buch>) {
  const buch: Buch = { id: crypto.randomUUID(), titel: 'Leuchtturm', status: 'ungelesen', format: 'print', unterformat: 'taschenbuch', ...f };
  const w = { buch, repo: new InMemoryBookRepository(), bilder: new InMemoryImageStore() };
  await w.repo.save(buch);
  for (const b of fotos) await w.bilder.put(buch.id, b, `${PNG}#${b}`);
  render(
    <BuchDetails
      buchId={buch.id}
      repository={w.repo}
      bildspeicher={w.bilder}
      listenRepository={new InMemoryListenRepository()}
      zitatRepository={new InMemoryZitatRepository()}
      bildquelle={{ scannen: async () => null, galerie: async () => null }}
      onZurueck={() => {}}
    />,
  );
  await screen.findByRole('region', { name: 'Buchdetails' }, W);
  await vi.waitFor(() => expect(q('[data-reiterleiste]')).not.toBeNull(), W);
  await warte(40);
  return w;
}
async function zurRueckseite() {
  await tippe(q('[data-seitenanzeige] [data-seite="rueckseite"]'));
  await vi.waitFor(() => bereich('rueckseite'), W);
  await warte(700);
}
async function rueckseite(fotos: Bildbereich[], f: Partial<Buch>) {
  const w = await welt(fotos, f);
  await zurRueckseite();
  return w;
}
/** Ändert „Worum geht es?“ über das Notizbuch, ohne das Buch zu verlassen. */
async function textAendern(neu: string) {
  await tippe(screen.getByRole('tab', { name: 'Notizbuch' }));
  const kopf = q('[data-notizbuch-abschnitt="worum"] button[aria-expanded]')!;
  if (kopf.getAttribute('aria-expanded') !== 'true') await tippe(kopf);
  await tippe(q('[data-buchtext="worum"], [data-buchtext-hinzufuegen="worum"]'));
  await vi.waitFor(() => expect(q('textarea[data-buchtext-feld]')).not.toBeNull(), W);
  await act(async () => void fireEvent.change(q('textarea[data-buchtext-feld]')!, { target: { value: neu } }));
  await tippe(q('[data-blatt-sichern="buchtext"]'));
  await vi.waitFor(() => expect(q('textarea[data-buchtext-feld]')).toBeNull(), W);
  await warte(40);
}
/** Beide Absätze vollständig und in getrennten Elementen (oder mit erhaltenem Umbruch). */
function erwarteText(e: HTMLElement | null, absaetze: string[]) {
  expect(e).not.toBeNull();
  expect(ohneLeer(e!.textContent)).toBe(ohneLeer(absaetze.join('')));
  const bloecke = [...e!.querySelectorAll('*')].map((x) => x.textContent!.trim());
  const umbruch = [e!, ...e!.querySelectorAll<HTMLElement>('*')].some((x) => /^pre/.test(x.style.whiteSpace) && x.textContent!.includes(absaetze.join('\n\n')));
  expect(umbruch || absaetze.every((a) => bloecke.includes(a)), 'Absätze getrennt').toBe(true);
}

describe('REQ-177 Vorrang', () => {
  it('[REQ-177/AK-1] Foto, nach „Foto entfernen“ der Text, nach Entfernen des Textes „Rückseite +“', async () => {
    await rueckseite(['rueckseite'], { worumGehtEs: TEXT });
    expect(q('img[data-bereich-bild]', bereich('rueckseite'))).toHaveAttribute('src', `${PNG}#rueckseite`);
    expect(text()).toBeNull();
    expect(norm(bereich('rueckseite').textContent)).toBe('');
    await tippe(bereich('rueckseite'));
    const m = await screen.findByRole('menu', { name: 'Bild hinzufügen' }, W);
    await tippe(within(m).getByRole('menuitem', { name: 'Foto entfernen' }));
    await vi.waitFor(() => expect(text()).not.toBeNull(), W);
    erwarteText(text(), ZWEI);
    expect(q('img', bereich('rueckseite'))).toBeNull();
    await textAendern('');
    expect(text()).toBeNull();
    expect(norm(bereich('rueckseite').textContent)).toBe('Rückseite +');
  }, 15000);

  it('[REQ-177/AK-2] nur „Klappentext“: „Rückseite +“', async () => {
    await rueckseite([], { klappentext: 'Innen steht mehr.' });
    expect(text()).toBeNull();
    expect(norm(bereich('rueckseite').textContent)).toBe('Rückseite +');
  });
});

describe('REQ-177 Darstellung', () => {
  it.each([
    ['Standardmaße', {}],
    ['eigene Maße 24 × 17 × 3 und Buchfarbe', { breiteMm: 240, hoeheMm: 170, dickeMm: 30, buchfarbe: '#1A6B3C' }],
  ] as [string, Partial<Buch>][])('[REQ-177/AK-3] %s: Absätze mittig auf Fläche in Covergröße, Farbe der leeren Felder, ohne Strichelung und „Rückseite +“', async (_n, f) => {
    await welt([], { worumGehtEs: TEXT, ...f });
    const c = bereich('cover').style;
    const cover = { b: c.width, h: c.height, ecken: c.borderRadius, schatten: c.boxShadow };
    await zurRueckseite();
    const r = bereich('rueckseite');
    erwarteText(text(), ZWEI);
    expect({ b: r.style.width, h: r.style.height, ecken: r.style.borderRadius, schatten: r.style.boxShadow }).toEqual(cover);
    expect(r.outerHTML).not.toMatch(/dashed/);
    expect(r.textContent).not.toContain('Rückseite +');
    expect(r.style.backgroundColor).toBe(bereich('ruecken').style.backgroundColor);
    // mittig: wirksame Ausrichtung des Textelements
    let e: HTMLElement | null = text();
    while (e && !e.style.textAlign) e = e.parentElement;
    expect(e?.style.textAlign).toBe('center');
  });
});

describe('REQ-177 Schriftgröße', () => {
  /** Messung: der ganze Text passt bis `grenze` px. */
  const bis = (grenze: number) => (_t: string, px: number) => px <= grenze;

  it.each([
    [99, 14],
    [14, 14],
    [13.9, 13.5],
    [11.5, 11.5],
    [11.4, 11],
    [9.4, 9],
    [9, 9],
  ])('[REQ-177/AK-4] Text passt bis %s px → Schrift %s px, vollständig', (grenze, soll) => {
    expect([SCHRIFT_MAX, SCHRIFT_MIN]).toEqual([14, 9]);
    expect(textEinpassen(TEXT, bis(grenze))).toEqual({ text: TEXT, px: soll, gekuerzt: false });
  });

  it('[REQ-177/AK-4] Oberfläche: Schriftgröße zwischen 9 und 14 px in Schritten von 0,5', async () => {
    await rueckseite([], { worumGehtEs: TEXT });
    const px = Number(text()!.dataset.schrift);
    expect(px).toBeGreaterThanOrEqual(9);
    expect(px).toBeLessThanOrEqual(14);
    expect(px * 2).toBe(Math.round(px * 2));
    expect(text()).not.toHaveAttribute('data-gekuerzt', 'true');
    expect(text()!.textContent).not.toMatch(/\.\.\.$/);
  });

  /** Fläche fasst bei 9 px höchstens `n` Zeichen, bei größerer Schrift entsprechend weniger. */
  const fasst = (n: number) => (t: string, px: number) => t.length * (px / 9) ** 2 <= n;

  it.each([20, 37, 38, 39, 40, 41, 60])('[REQ-177/AK-5] Platz für %i Zeichen: 9 px, so viele ganze Wörter wie möglich, dann „ ...“', (n) => {
    const lang = `${TEXT}\n\nUnd jemand hat ihren Namen in die Stufen geritzt.`;
    const e = textEinpassen(lang, fasst(n));
    expect(e.px).toBe(9);
    expect(e.gekuerzt).toBe(true);
    expect(e.text.length).toBeLessThanOrEqual(n);
    expect(e.text).toMatch(/\S \.\.\.$/);
    const anfang = e.text.slice(0, -4);
    expect(lang.startsWith(anfang), 'Anfang des Textes samt Absätzen').toBe(true);
    expect(lang[anfang.length], 'Ende an einer Wortgrenze').toMatch(/\s/);
    const naechstes = /^\s+\S+/.exec(lang.slice(anfang.length))![0];
    expect(`${anfang}${naechstes} ...`.length, 'ein weiteres Wort passt nicht').toBeGreaterThan(n);
  });

  it('[REQ-177/AK-5] Grenzfall: ein Zeichen zu viel wird gekürzt, genau passend nicht', () => {
    expect(textEinpassen(TEXT, fasst(TEXT.length)).gekuerzt).toBe(false);
    expect(textEinpassen(TEXT, fasst(TEXT.length - 1)).gekuerzt).toBe(true);
  });

  it('[REQ-177/AK-5] der gespeicherte Text und das Notizbuch bleiben vollständig', async () => {
    const lang = `${'Wellen und Wind. '.repeat(500)}Ende`;
    const w = await rueckseite([], { worumGehtEs: lang });
    expect(text()).not.toBeNull();
    await tippe(screen.getByRole('tab', { name: 'Notizbuch' }));
    await tippe(q('[data-notizbuch-abschnitt="worum"] button[aria-expanded]'));
    expect(ohneLeer(q('[data-buchtext="worum"]')!.textContent)).toBe(ohneLeer(lang));
    expect((await w.repo.get(w.buch.id))!.worumGehtEs).toBe(lang);
  });
});

describe('REQ-177 Sofort angepasst', () => {
  it('[REQ-177/AK-6] Text geändert und gesichert: Rückseite zeigt ihn ohne erneutes Öffnen', async () => {
    await rueckseite([], { worumGehtEs: 'Alt' });
    await textAendern('Neu eins\n\nNeu zwei');
    erwarteText(text(), ['Neu eins', 'Neu zwei']);
  });

  it('[REQ-177/AK-6] ohne Text begonnen, Text eingetragen: ersetzt „Rückseite +“ sofort', async () => {
    await rueckseite([], {});
    await textAendern('Jetzt mit Text');
    erwarteText(text(), ['Jetzt mit Text']);
    expect(bereich('rueckseite').textContent).not.toContain('Rückseite +');
  });

  it('[REQ-177/AK-6] Maße geändert und gesichert: neue Fläche, Text weiterhin da', async () => {
    await rueckseite([], { worumGehtEs: TEXT, breiteMm: 120, hoeheMm: 190, dickeMm: 20 });
    const verhaeltnis = () => parseFloat(bereich('rueckseite').style.width) / parseFloat(bereich('rueckseite').style.height);
    expect(verhaeltnis()).toBeCloseTo(120 / 190, 1);
    await tippe(q('[data-reiter="details"]'));
    await vi.waitFor(() => expect(q('[data-ausgabe-zeile="masse"]')).not.toBeNull(), W);
    await tippe(q('[data-ausgabe-zeile="masse"]'));
    await vi.waitFor(() => expect(q('[data-mass-feld="breite"]')).not.toBeNull(), W);
    await act(async () => {
      fireEvent.change(q('[data-mass-feld="breite"]')!, { target: { value: '24,0' } });
      fireEvent.change(q('[data-mass-feld="hoehe"]')!, { target: { value: '17,0' } });
    });
    await tippe(q('[data-masse-sichern]'));
    await vi.waitFor(() => expect(verhaeltnis()).toBeCloseTo(240 / 170, 1), W);
    erwarteText(text(), ZWEI);
  });
});

describe('REQ-177 Bedienung', () => {
  it('[REQ-177/AK-7] einmal antippen: Auswahlmenü der Rückseite ohne „Foto entfernen“', async () => {
    await rueckseite([], { worumGehtEs: TEXT });
    await tippe(text());
    const m = await screen.findByRole('menu', { name: 'Bild hinzufügen' }, W);
    expect(within(m).getAllByRole('menuitem').map((e) => norm(e.textContent))).toEqual(['Scannen', 'Aus Galerie auswählen', 'Bei Thalia ansehen']);
    expect(ansicht3d()).toBeNull();
  });

  it('[REQ-177/AK-7] doppelt antippen: 3D-Ansicht, kein Auswahlmenü', async () => {
    await rueckseite([], { worumGehtEs: TEXT });
    await doppeltipp(text()!);
    await screen.findByRole('dialog', { name: '3D-Ansicht' }, W);
    await warte(DOPPELTIPP_MS + 150);
    expect(menue()).toBeNull();
  });

  it('[REQ-177/AK-7] nach rechts wischen: Cover', async () => {
    await rueckseite([], { worumGehtEs: TEXT });
    expect(text()).not.toBeNull();
    const o = { pointerId: 1, isPrimary: true, pointerType: 'touch', button: 0, clientY: 300 };
    const ziel = () => q('[data-bereich="rueckseite"] [data-rueckseitentext]') ?? q('[data-wendeflaeche]')!;
    await act(async () => void fireEvent.pointerDown(ziel(), { ...o, clientX: 100, buttons: 1 }));
    await act(async () => void fireEvent.pointerMove(ziel(), { ...o, clientX: 160, buttons: 1 }));
    await act(async () => void fireEvent.pointerMove(ziel(), { ...o, clientX: 220, buttons: 1 }));
    await act(async () => void fireEvent.pointerUp(ziel(), { ...o, clientX: 220, buttons: 0 }));
    await warte(700);
    bereich('cover');
    expect(q('[data-bereich="rueckseite"]')).toBeNull();
    expect(menue()).toBeNull();
  });
});

describe('REQ-177 3D-Modell', () => {
  const hinten = () => {
    const f = document.querySelectorAll<HTMLElement>('[data-modell3d] [data-flaeche="hinten"]');
    expect(f).toHaveLength(1);
    return f[0];
  };
  async function in3d(fotos: Bildbereich[], f: Partial<Buch>) {
    await welt(fotos, f);
    const leeresFeld = bereich('ruecken').style.backgroundColor;
    await doppeltipp(bereich('cover'));
    await screen.findByRole('dialog', { name: '3D-Ansicht' }, W);
    await warte(60);
    return leeresFeld;
  }

  it.each([
    ['Taschenbuch', {}],
    ['Hardcover', { unterformat: 'hardcover' }],
    ['mit Buchfarbe', { buchfarbe: '#1A6B3C' }],
  ] as [string, Partial<Buch>][])('[REQ-177/AK-8] %s mit Text ohne Foto: Text auf der Farbe der leeren Felder, übrige Flächen wie bisher', async (_n, f) => {
    const leeresFeld = await in3d([], { worumGehtEs: TEXT, ...f });
    expect(leeresFeld).not.toBe('');
    const t = q('[data-rueckseitentext]', hinten());
    // Als Leinwand gezeichnet steht der Text samt Absätzen als Ersatzinhalt darin; das Bild selbst prüft der Scrum Master im Browser.
    if (t instanceof HTMLCanvasElement) expect(t.textContent).toBe(TEXT);
    else erwarteText(t, ZWEI);
    expect(hinten().style.backgroundColor).toBe(leeresFeld);
    expect(q('img', hinten())).toBeNull();
    expect(document.querySelectorAll('[data-modell3d] [data-rueckseitentext]')).toHaveLength(1);
    for (const s of ['vorne', 'ruecken']) expect(q(`[data-modell3d] [data-flaeche="${s}"]`), s).toHaveAttribute('data-inhalt', 'primaer');
  });

  it('[REQ-177/AK-8] mit Text und Foto: nur das Foto', async () => {
    await in3d(['rueckseite'], { worumGehtEs: TEXT });
    await vi.waitFor(() => expect(hinten()).toHaveAttribute('data-inhalt', 'bild'), W);
    expect(q('img[data-flaeche-bild]', hinten())).toHaveAttribute('src', `${PNG}#rueckseite`);
    expect(q('[data-rueckseitentext]', hinten())).toBeNull();
  });

  it.each([
    ['ohne beides', {}],
    ['nur Klappentext', { klappentext: 'Innen' }],
    ['ohne beides, mit Buchfarbe', { buchfarbe: '#1A6B3C' }],
  ] as [string, Partial<Buch>][])('[REQ-177/AK-8] %s: Fläche wie bisher, gefärbt wie der Rücken', async (_n, f) => {
    await in3d([], f);
    expect(hinten()).toHaveAttribute('data-inhalt', 'primaer');
    expect(norm(hinten().textContent)).toBe('');
    expect(hinten().style.backgroundColor).toBe(q('[data-modell3d] [data-flaeche="ruecken"]')!.style.backgroundColor);
  });
});
