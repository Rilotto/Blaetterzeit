import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Buch } from '@/domain/buch';
import type { Lage, Regal } from '@/domain/regal';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import { InMemoryEinstellungRepository, InMemoryListenRepository, InMemoryRegalRepository, type ImageStore } from '@/storage';
import { ZIELPUNKT_VERSATZ_DP } from '@/bibliothek/konstanten';

const zuschnitt = vi.hoisted(() => ({ aufrufe: 0 }));
vi.mock('@/buchdetails/automatischerZuschnitt', async (orig) => {
  const echt = await orig<typeof import('@/buchdetails/automatischerZuschnitt')>();
  return {
    ...echt,
    bilderNeuZuschneiden: async () => {
      zuschnitt.aufrufe++;
      return {};
    },
  };
});
const BibliothekRegal = (await import('@/bibliothek/BibliothekRegal')).default;

const bilder = { get: async () => undefined, put: async () => {}, remove: async () => {} } as unknown as ImageStore;
const buch = (titel: string, mm: [number, number, number] = [150, 220, 30]): Buch => ({ id: crypto.randomUUID(), titel, status: 'ungelesen', breiteMm: mm[0], hoeheMm: mm[1], dickeMm: mm[2] });
const q = (s: string) => document.querySelector<HTMLElement>(s);
const alle = (s: string) => [...document.querySelectorAll<HTMLElement>(s)];
const el = (b: Buch) => q(`[data-regal-buch="${b.id}"]`)!;
async function warte(ms = 20) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}
async function tippe(e: Element | null) {
  expect(e).not.toBeNull();
  await act(async () => {
    fireEvent.click(e!);
    await new Promise((r) => setTimeout(r, 10));
  });
}

const FACH = 30 * 5.9 + 9;
const original = Element.prototype.getBoundingClientRect;
beforeEach(() => {
  zuschnitt.aufrufe = 0;
  vi.stubGlobal('innerWidth', 412);
  Element.prototype.getBoundingClientRect = function (this: Element) {
    const nr = Number((this as HTMLElement).dataset?.brettNr);
    if (nr) {
      const top = 100 + (nr - 1) * FACH;
      return { top, bottom: top + FACH, left: 16, right: 396, width: 380, height: FACH, x: 16, y: top, toJSON() {} } as DOMRect;
    }
    if ((this as HTMLElement).dataset?.regal !== undefined) return { top: 100, bottom: 800, left: 0, right: 412, width: 412, height: 700, x: 0, y: 100, toJSON() {} } as DOMRect;
    return original.call(this);
  };
});
afterEach(() => {
  cleanup();
  Element.prototype.getBoundingClientRect = original;
  vi.unstubAllGlobals();
});

type Platz = [Buch, number, number, Lage, Buch?];
/** Bibliothek mit Regal: [Buch, Brett-Index, x, Lage, liegt auf]. */
async function starte(plaetze: Platz[], bretter = 2) {
  const repo = new InMemoryBookRepository();
  const listen = new InMemoryListenRepository();
  const regale = new InMemoryRegalRepository();
  const liste = { id: crypto.randomUUID(), art: 'bibliothek' as const, name: 'Zuhause' };
  await listen.listeSpeichern(liste);
  const ids = Array.from({ length: bretter }, () => crypto.randomUUID());
  const objId = new Map(plaetze.map(([b]) => [b.id, crypto.randomUUID()]));
  const regal: Regal = {
    listeId: liste.id,
    einstellungen: { brettabstandCm: 30, wand: 'helles-holz', brett: 'walnuss' },
    bretter: ids.map((id) => ({ id, name: '', gesperrt: false })),
    objekte: plaetze.map(([b, brett, x, lage, auf]) => ({ id: objId.get(b.id)!, art: 'buch' as const, buchId: b.id, brettId: ids[brett], xCm: x, lage, liegtAuf: auf ? objId.get(auf.id)! : null, fixiert: false })),
  };
  for (const [b] of plaetze) {
    await repo.save(b);
    await listen.zuordnen({ listeId: liste.id, buchId: b.id });
  }
  await regale.regalSpeichern(regal);
  render(<BibliothekRegal repository={repo} listenRepository={listen} regalRepository={regale} bildspeicher={bilder} einstellungRepository={new InMemoryEinstellungRepository()} />);
  await warte(40);
  await tippe(q('[data-kopf-zauberstab]'));
  return { repo, regale, objId, liste };
}
async function skala(dxPx: number) {
  const s = q('[data-lineal-skala]')!;
  await act(async () => {
    fireEvent.pointerDown(s, { clientX: 200, pointerId: 1 });
    fireEvent.pointerMove(s, { clientX: 200 + dxPx, pointerId: 1 });
    fireEvent.pointerUp(s, { clientX: 200 + dxPx, pointerId: 1 });
    await new Promise((r) => setTimeout(r, 20));
  });
}

describe('Lineal in der Bearbeitungsleiste (REQ-142)', () => {
  it('zeigt das sichtbare Maß, speichert sofort, „✕“ setzt zurück ohne Zuschnitt', async () => {
    const a = buch('Alpha');
    const w = await starte([[a, 0, 10, 'ruecken']]);
    await tippe(el(a));
    await tippe(q('[data-leiste-reiter="masse"]'));
    expect(q('[data-lineal-achse="hoehe"]')).toHaveAttribute('aria-pressed', 'true');
    expect(q('[data-lineal-wert]')).toHaveTextContent('22,0 cm');
    await tippe(q('[data-lineal-achse="breite"]'));
    expect(q('[data-lineal-wert]')).toHaveTextContent('3,0 cm');
    await tippe(q('[data-lineal-achse="hoehe"]'));
    await skala(-44);
    expect(q('[data-lineal-wert]')).toHaveTextContent('22,4 cm');
    await warte(30);
    expect((await w.repo.get(a.id))?.hoeheMm).toBe(224);
    expect(parseFloat(el(a).style.height)).toBeCloseTo(22.4 * 5.9, 0);
    await act(async () => {
      fireEvent.keyDown(q('[data-lineal-skala]')!, { key: 'ArrowRight' });
    });
    expect(q('[data-lineal-wert]')).toHaveTextContent('22,5 cm');
    await tippe(q('[data-auswahl-verwerfen]'));
    await warte(30);
    expect((await w.repo.get(a.id))?.hoeheMm).toBe(220);
    expect(zuschnitt.aufrufe).toBe(0);
    // Reine Maßänderung zählt nicht als Änderung.
    await tippe(el(a));
    await tippe(q('[data-leiste-reiter="masse"]'));
    await skala(-44);
    await tippe(q('[data-editor-abbrechen]'));
    expect(q('[data-rueckfrage-fenster="verwerfen"]')).toBeNull();
    await warte(30);
    expect((await w.repo.get(a.id))?.hoeheMm).toBe(224);
  });

  it('passt nicht mehr: Hinweis, „Sichern“ und „Fertig“ gesperrt; danach Sichern mit einmaligem Zuschnitt', async () => {
    const a = buch('Alpha');
    const w = await starte([[a, 0, 10, 'ruecken']]);
    await tippe(el(a));
    await tippe(q('[data-leiste-reiter="masse"]'));
    await skala(-5.1 * 110);
    expect(q('[data-lineal-wert]')).toHaveTextContent('27,1 cm');
    expect(q('[data-lineal-hinweis]')).toHaveTextContent('Mit diesen Maßen passt das Buch hier nicht');
    expect(q('[data-auswahl-sichern]')).toBeDisabled();
    expect(q('[data-editor-fertig]')).toBeDisabled();
    await warte(30);
    expect((await w.repo.get(a.id))?.hoeheMm).toBe(271);
    await act(async () => {
      fireEvent.keyDown(q('[data-lineal-skala]')!, { key: 'ArrowLeft' });
    });
    expect(q('[data-auswahl-sichern]')).not.toBeDisabled();
    await tippe(q('[data-auswahl-sichern]'));
    await warte(30);
    expect(zuschnitt.aufrufe).toBe(1);
  });
});

describe('Stapel, Fixieren, Einfügelinie (REQ-140, REQ-141, REQ-143)', () => {
  it('Pille „Buch | Stapel“, ↑ ↓, Hervorhebung, Fixieren mit Pin nur im Editor', async () => {
    const a = buch('A', [150, 220, 30]);
    const b = buch('B', [150, 200, 20]);
    const p = buch('P');
    await starte([[a, 0, 10, 'liegend'], [b, 0, 11, 'liegend', a], [p, 1, 5, 'ruecken']]);
    await tippe(el(b));
    expect(q('[data-stapel-modus="buch"]')).toHaveAttribute('aria-pressed', 'true');
    expect(q('[data-stapel-hoch]')).toBeDisabled();
    expect(q('[data-stapel-runter]')).not.toBeDisabled();
    await tippe(q('[data-stapel-modus="stapel"]'));
    expect(el(a)).toHaveAttribute('data-ausgewaehlt');
    expect(el(b)).toHaveAttribute('data-ausgewaehlt');
    expect(q('[data-stapel-hoch]')).toBeNull();
    await tippe(q('[data-stapel-modus="buch"]'));
    await tippe(q('[data-leiste-reiter="mehr"]'));
    expect(q('[data-fixieren]')).toHaveTextContent('An seinem Platz fixieren');
    await tippe(q('[data-fixieren]'));
    expect(el(b)).toHaveAttribute('data-fixiert');
    expect(q('[data-fixieren]')).toHaveTextContent('Fixierung lösen');
    await tippe(el(p));
    expect(q('[data-stapel-modus="buch"]')).toBeNull();
    // A trägt das fixierte B: nicht greifen.
    await tippe(el(a));
    await act(async () => {
      fireEvent.pointerDown(el(a), { clientX: 100, clientY: 250 });
      await new Promise((r) => setTimeout(r, 450));
    });
    expect(q('[data-gegriffen]')).toBeNull();
    expect(q('[data-hinweis]')).toHaveTextContent('Dieses Buch ist fixiert');
    await act(async () => {
      fireEvent.pointerUp(window, { clientX: 100, clientY: 250 });
    });
    await tippe(q('[data-editor-fertig]'));
    await warte(60);
    expect(q('[data-fixiert]')).toBeNull();
    expect(q('[data-pin]')).toBeNull();
  });

  it('Einfügelinie statt Zielrahmen, nach dem Loslassen eingefügt', async () => {
    const a = buch('A', [150, 220, 30]);
    const b = buch('B', [150, 200, 20]);
    const d = buch('D', [130, 180, 20]);
    const w = await starte([[a, 0, 10, 'liegend'], [b, 0, 11, 'liegend', a], [d, 1, 20, 'liegend']]);
    await tippe(el(d));
    await act(async () => {
      fireEvent.pointerDown(el(d), { clientX: 200, clientY: 400 });
      await new Promise((r) => setTimeout(r, 450));
    });
    const y = 100 + FACH - 9 - 3.2 * 5.9 + ZIELPUNKT_VERSATZ_DP;
    await act(async () => {
      fireEvent.pointerMove(window, { clientX: 16 + 21 * 5.9, clientY: y });
    });
    expect(q('[data-einfuegelinie]')).toHaveAttribute('data-fuge-cm', '3.00');
    expect(q('[data-zielrahmen]')).toBeNull();
    await act(async () => {
      fireEvent.pointerUp(window, { clientX: 16 + 21 * 5.9, clientY: y });
    });
    await tippe(q('[data-editor-fertig]'));
    await warte(60);
    const r = (await w.regale.regale()).find((x) => x.listeId === w.liste.id)!;
    const o = (buchId: string) => r.objekte.find((x) => x.buchId === buchId)!;
    expect(o(d.id).liegtAuf).toBe(o(a.id).id);
    expect(o(b.id).liegtAuf).toBe(o(d.id).id);
    expect(o(d.id).xCm).toBeCloseTo(12, 6);
  });
});

describe('Werkzeug „Bretter“ komplett (REQ-144)', () => {
  it('einfügen, benennen, sperren, ↑ ↓ nur ungesperrt, Leere entfernen, Brett hinzufügen', async () => {
    const a = buch('Alpha');
    const w = await starte([[a, 0, 10, 'ruecken']]);
    await tippe(q('[data-werkzeug="bretter"]'));
    const erstes = alle('[data-brett]')[0].dataset.brett!;
    await tippe(q(`[data-brett-einfuegen="${erstes}"]`));
    expect(alle('[data-brett]')).toHaveLength(3);
    expect(q(`[data-brett-hoch="${erstes}"]`)).toBeDisabled();
    await tippe(q(`[data-brett-name="${erstes}"]`));
    const feld = q(`[data-brett-name-eingabe="${erstes}"]`) as HTMLInputElement;
    await act(async () => {
      fireEvent.change(feld, { target: { value: 'Fantasy' } });
      fireEvent.blur(feld);
    });
    expect(q(`[data-brett-namensschild="${erstes}"]`)).toHaveTextContent('Fantasy');
    await tippe(q(`[data-brett-sperren="${erstes}"]`));
    expect(q(`[data-brett="${erstes}"]`)).toHaveAttribute('data-brett-gesperrt');
    expect(q(`[data-brett-hoch="${erstes}"]`)).toBeNull();
    expect(q(`[data-brett-entfernen="${erstes}"]`)).toBeNull();
    const zweites = alle('[data-brett]')[1].dataset.brett!;
    await tippe(q(`[data-brett-hoch="${zweites}"]`));
    expect(q('[data-hinweis]')).toHaveTextContent('Dieses Brett ist gesperrt');
    await tippe(q('[data-leere-entfernen]'));
    expect(alle('[data-brett]')).toHaveLength(1);
    expect(q('[data-leere-entfernen]')).toBeDisabled();
    await tippe(q('[data-bretter-hinzufuegen]'));
    expect(alle('[data-brett]')).toHaveLength(2);
    await tippe(q('[data-editor-fertig]'));
    await warte(60);
    const r = (await w.regale.regale()).find((x) => x.listeId === w.liste.id)!;
    expect(r.bretter[0]).toMatchObject({ id: erstes, name: 'Fantasy', gesperrt: true });
    expect(q(`[data-brett-namensschild="${erstes}"]`)).toHaveTextContent('Fantasy');
    expect(q('[data-brett-gesperrt]')).toBeNull();
  });
});
