import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import BibliothekRegal from '@/bibliothek/BibliothekRegal';
import type { Buch } from '@/domain/buch';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import { InMemoryEinstellungRepository, InMemoryListenRepository, InMemoryRegalRepository, type ImageStore } from '@/storage';
import { ZIELPUNKT_VERSATZ_DP } from '@/bibliothek/konstanten';

const bilder = { get: async () => undefined, put: async () => {}, remove: async () => {} } as unknown as ImageStore;
const buch = (titel: string, mm: [number, number, number] = [150, 220, 30]): Buch => ({
  id: crypto.randomUUID(),
  titel,
  status: 'ungelesen',
  breiteMm: mm[0],
  hoeheMm: mm[1],
  dickeMm: mm[2],
});
const q = (s: string) => document.querySelector<HTMLElement>(s);
const alle = (s: string) => [...document.querySelectorAll<HTMLElement>(s)];
async function warte(ms = 20) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}
async function tippe(el: Element | null) {
  expect(el).not.toBeNull();
  await act(async () => {
    fireEvent.click(el!);
    await new Promise((r) => setTimeout(r, 10));
  });
}

// Bretter im Layout: oben 100 px, links 16 px, je Fach (Brettabstand × 5,9) + 9 px Brett.
const original = Element.prototype.getBoundingClientRect;
beforeEach(() => {
  vi.stubGlobal('innerWidth', 412);
  Element.prototype.getBoundingClientRect = function (this: Element) {
    const nr = Number((this as HTMLElement).dataset?.brettNr);
    if (nr) {
      const h = Number(q('[data-regal]')?.dataset.brettabstandCm ?? 30) * 5.9 + 9;
      const top = 100 + (nr - 1) * h;
      return { top, bottom: top + h, left: 16, right: 396, width: 380, height: h, x: 16, y: top, toJSON() {} } as DOMRect;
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

/**
 * Seit 0.17.2 gibt es immer die Sammelbibliothek mit allen Büchern (REQ-162). Damit die Tests eine leere Bibliothek
 * bearbeiten, legt `starte` eine normale, gewählte Bibliothek „Meine Bibliothek“ an (außer `nurSammel`).
 */
async function starte(buecher: Buch[] = [], nurSammel = false) {
  const repo = new InMemoryBookRepository();
  for (const b of buecher) await repo.save(b);
  const listen = new InMemoryListenRepository();
  const regale = new InMemoryRegalRepository();
  const einstellungen = new InMemoryEinstellungRepository();
  if (!nurSammel) {
    const meine = { id: crypto.randomUUID(), art: 'bibliothek' as const, name: 'Meine Bibliothek' };
    await listen.listeSpeichern(meine);
    await einstellungen.speichern('bibliothekZuletzt', meine.id);
  }
  const ui = () => render(<BibliothekRegal repository={repo} listenRepository={listen} regalRepository={regale} bildspeicher={bilder} einstellungRepository={einstellungen} />);
  ui();
  await warte(40);
  return { repo, listen, regale, einstellungen, ui };
}

async function meinRegal(w: { listen: InMemoryListenRepository; regale: InMemoryRegalRepository }) {
  const id = (await w.listen.listen()).find((l) => l.name === 'Meine Bibliothek')!.id;
  return (await w.regale.regal(id))!;
}

describe('Reiter „Bibliothek“ (REQ-131 bis REQ-139), Grundgerüst der Oberfläche', () => {
  it('legt die Sammelbibliothek „Alle Bücher“ mit zwei Brettern an, zeigt Kopf, Header-Brett und Wand', async () => {
    const w = await starte([], true);
    expect((await w.listen.listen()).map((l) => [l.art, l.name, l.sammel])).toEqual([['bibliothek', 'Alle Bücher', true]]);
    expect(q('[data-regal-name]')).toHaveTextContent('Alle Bücher');
    expect(q('[data-regal-anzahl]')).toHaveTextContent('0 Bücher');
    expect(alle('[data-brett]')).toHaveLength(2);
    expect(q('[data-header-brett]')).not.toBeNull();
    expect(q('[data-wand="helles-holz"]')).not.toBeNull();
    expect(q('[data-regal]')!.dataset.brettbreiteCm).toBe('64.41');
    expect(q('[data-plus-brett]')).toBeNull();
  });

  it('Editor: Werkzeugleiste, „+“-Brett, „Fertig“ speichert dauerhaft', async () => {
    const w = await starte();
    await tippe(q('[data-kopf-zauberstab]'));
    expect(alle('[data-werkzeug]').map((b) => b.dataset.werkzeug)).toEqual(['hand', 'funkeln', 'blatt', 'palette', 'bretter']);
    expect(q('[data-werkzeug="hand"]')).toHaveAttribute('aria-pressed', 'true');
    expect(q('[data-kopf-lupe]')).toBeNull();
    await tippe(q('[data-werkzeug="blatt"]'));
    expect(q('[data-platzhalter="werkzeug"]')).toHaveTextContent('Diese Funktion ist noch nicht umgesetzt');
    await tippe(q('[data-werkzeug="funkeln"]'));
    expect(q('[data-einraeumen]')).not.toBeNull();
    expect(alle('[data-zusammenschieben]')).toHaveLength(2);
    await tippe(q('[data-plus-brett]'));
    expect(alle('[data-brett]')).toHaveLength(3);
    await tippe(q('[data-editor-fertig]'));
    await warte(40);
    const r = (await meinRegal(w));
    expect(r.bretter).toHaveLength(3);
    expect(q('[data-plus-brett]')).toBeNull();
  });

  it('Bücherauswahl: Haken, „Hinzufügen“ platziert ganz rechts mit Leuchtrahmen; „✕“ fragt nach Änderungen', async () => {
    const a = buch('Alpha', [120, 190, 40]);
    const w = await starte([a, buch('Beta')]);
    await tippe(q('[data-kopf-plus]'));
    expect(q('[data-buecherauswahl-titel]')).toHaveTextContent('Hinzufügen zu „Meine Bibliothek“');
    expect(q('[data-buecherauswahl-hinzufuegen]')).toBeDisabled();
    await tippe(q(`[data-buecherauswahl-buch="${a.id}"]`));
    expect(q('[data-buecherauswahl-aenderungen]')).toHaveTextContent('1 Änderung');
    await tippe(q('[data-buecherauswahl-hinzufuegen]'));
    const el = q(`[data-regal-buch="${a.id}"]`)!;
    expect(el.closest('[data-brett]')).toHaveAttribute('data-brett-nr', '2');
    expect(el).toHaveAttribute('data-leuchtrahmen');
    expect(el).toHaveAttribute('data-lage', 'ruecken');
    expect(Number(el.dataset.xCm)).toBeCloseTo(60.41, 1);
    expect(q('[data-regal-anzahl]')).toHaveTextContent('1 Buch');
    await tippe(q('[data-editor-abbrechen]'));
    expect(q('[data-rueckfrage-fenster="verwerfen"]')).toHaveTextContent('Änderungen verwerfen?');
    await tippe(q('[data-verwerfen]'));
    expect(q(`[data-regal-buch="${a.id}"]`)).toBeNull();
    const meineId = (await meinRegal(w)).listeId;
    expect((await w.listen.zugehoerigkeiten()).filter((z) => z.listeId === meineId)).toEqual([]);
  });

  it('Auswählen, Lage wechseln, greifen und auf ein anderes Brett ziehen', async () => {
    const a = buch('Alpha', [150, 220, 30]);
    const w = await starte([a]);
    await tippe(q('[data-kopf-plus]'));
    await tippe(q(`[data-buecherauswahl-buch="${a.id}"]`));
    await tippe(q('[data-buecherauswahl-hinzufuegen]'));
    await tippe(q(`[data-regal-buch="${a.id}"]`));
    expect(q(`[data-regal-buch="${a.id}"]`)).toHaveAttribute('data-ausgewaehlt');
    expect(q(`[data-regal-buch="${a.id}"]`)).not.toHaveAttribute('data-leuchtrahmen');
    await tippe(q('[data-lage="cover"]'));
    expect(q('[data-hinweis]')).toHaveTextContent('Das Buch passt hier nicht aufs Brett');
    // Greifen: erneut drücken und halten, dann auf Brett 1 bei 20 cm ziehen (Zielpunkt 64 dp oberhalb des Fingers).
    const el = q(`[data-regal-buch="${a.id}"]`)!;
    await act(async () => {
      fireEvent.pointerDown(el, { clientX: 370, clientY: 400 });
      await new Promise((r) => setTimeout(r, 450));
    });
    expect(q(`[data-gegriffen="${a.id}"]`)).not.toBeNull();
    await act(async () => {
      fireEvent.pointerMove(window, { clientX: 16 + 20 * 5.9, clientY: 150 + ZIELPUNKT_VERSATZ_DP });
    });
    const rahmen = q('[data-zielrahmen]')!;
    expect(rahmen.closest('[data-brett]')).toHaveAttribute('data-brett-nr', '1');
    expect(rahmen.dataset.zielX).toBe('18.50');
    await act(async () => {
      fireEvent.pointerUp(window, { clientX: 16 + 20 * 5.9, clientY: 150 + ZIELPUNKT_VERSATZ_DP });
    });
    const neu = q(`[data-regal-buch="${a.id}"]`)!;
    expect(neu.closest('[data-brett]')).toHaveAttribute('data-brett-nr', '1');
    expect(neu).toHaveAttribute('data-ausgewaehlt');
    await tippe(q('[data-editor-fertig]'));
    await warte(40);
    expect((await meinRegal(w)).objekte[0]).toMatchObject({ buchId: a.id, xCm: 18.5 });
    const meineId = (await meinRegal(w)).listeId;
    expect((await w.listen.zugehoerigkeiten()).filter((z) => z.listeId === meineId)).toHaveLength(1);
  });

  it('Brettabstand-Regler stoppt beim Mindestwert mit Hinweis', async () => {
    const a = buch('Hoch', [120, 235, 30]);
    await starte([a]);
    await tippe(q('[data-kopf-plus]'));
    await tippe(q(`[data-buecherauswahl-buch="${a.id}"]`));
    await tippe(q('[data-buecherauswahl-hinzufuegen]'));
    await tippe(q('[data-werkzeug="bretter"]'));
    await act(async () => {
      fireEvent.change(q('[data-brettabstand-regler]')!, { target: { value: '15' } });
    });
    expect(q('[data-brettabstand-wert]')).toHaveTextContent('26,5 cm');
    expect(q('[data-hinweis]')).toHaveTextContent('Kleiner geht nicht – das höchste Buch braucht den Platz');
    expect(alle('[data-brett-entfernen]')).toHaveLength(2);
  });

  it('Bibliotheksmenü: neue Bibliothek anlegen und benennen, wechseln', async () => {
    const w = await starte();
    await tippe(q('[data-regal-titel]'));
    await tippe(q('[data-bibliothek-neu]'));
    await warte(40);
    const feld = q('[data-regal-titel-eingabe]') as HTMLInputElement;
    expect(feld.value).toBe('Neue Bibliothek');
    await act(async () => {
      fireEvent.change(feld, { target: { value: 'Urlaub' } });
      fireEvent.blur(feld);
      await new Promise((r) => setTimeout(r, 40));
    });
    expect(q('[data-regal-name]')).toHaveTextContent('Urlaub');
    expect(await w.einstellungen.lesen('bibliothekZuletzt')).toBe((await w.listen.listen()).find((l) => l.name === 'Urlaub')!.id);
    await tippe(q('[data-regal-titel]'));
    expect(alle('[data-bibliothek-eintrag]').map((e) => e.textContent)).toEqual(['Alle Bücher · 0 Bücher', 'Meine Bibliothek · 0 Bücher', 'Urlaub · 0 Bücher']);
  });
});
