import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import BibliothekRegal from '@/bibliothek/BibliothekRegal';
import type { Buch } from '@/domain/buch';
import type { Regal } from '@/domain/regal';
import { InMemoryBookRepository } from '@/storage/InMemoryBookRepository';
import { InMemoryEinstellungRepository, InMemoryListenRepository, InMemoryRegalRepository } from '@/storage';
import { InMemoryImageStore } from '@/storage/InMemoryImageStore';

// Oberfläche Teil C (REQ-145 bis REQ-148): Einräumen, „→|←“, Ansicht „Aussehen“, Standard-Aussehen neuer Bibliotheken.

const buch = (titel: string, cm: [number, number, number], f: Partial<Buch> = {}): Buch => ({
  id: crypto.randomUUID(),
  titel,
  status: 'ungelesen',
  breiteMm: cm[0] * 10,
  hoeheMm: cm[1] * 10,
  dickeMm: cm[2] * 10,
  ...f,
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
    await new Promise((r) => setTimeout(r, 15));
  });
}

beforeEach(() => vi.stubGlobal('innerWidth', 412));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

type Platz = [Buch, number, number, Regal['objekte'][number]['lage']?, boolean?];
async function starte(plaetze: Platz[], o: { gesperrt?: number[]; galerie?: () => Promise<string | null>; einstellungen?: InMemoryEinstellungRepository; farbanalyse?: (u: string) => Promise<string | undefined>; fotos?: [string, 'ruecken' | 'cover', string][] } = {}) {
  const repo = new InMemoryBookRepository();
  const listen = new InMemoryListenRepository();
  const regale = new InMemoryRegalRepository();
  const einstellungen = o.einstellungen ?? new InMemoryEinstellungRepository();
  const speicher = new InMemoryImageStore();
  for (const [id, bereich, url] of o.fotos ?? []) await speicher.put(id, bereich, url);
  const liste = { id: crypto.randomUUID(), art: 'bibliothek' as const, name: 'Zuhause' };
  await listen.listeSpeichern(liste);
  const bretter = [1, 2].map((n) => ({ id: crypto.randomUUID(), name: '', gesperrt: !!o.gesperrt?.includes(n) }));
  const regal: Regal = {
    listeId: liste.id,
    einstellungen: { brettabstandCm: 30, wand: 'helles-holz', brett: 'walnuss' },
    bretter,
    objekte: plaetze.map(([b, nr, x, lage, fix]) => ({ id: crypto.randomUUID(), art: 'buch' as const, buchId: b.id, brettId: bretter[nr - 1].id, xCm: x, lage: lage ?? 'ruecken', liegtAuf: null, fixiert: !!fix })),
  };
  for (const [b] of plaetze) {
    await repo.save(b);
    await listen.zuordnen({ listeId: liste.id, buchId: b.id });
  }
  await regale.regalSpeichern(regal);
  const bildquelle = { galerie: o.galerie ?? (async () => null), kamera: async () => null };
  const ui = () =>
    render(
      <BibliothekRegal
        repository={repo}
        listenRepository={listen}
        regalRepository={regale}
        bildspeicher={speicher}
        einstellungRepository={einstellungen}
        bildquelle={bildquelle as never}
        farbanalyse={o.farbanalyse}
        zufall={() => 0}
      />,
    );
  ui();
  await warte(50);
  return { repo, listen, regale, einstellungen, speicher, liste, bretter, ui };
}
const x = (b: Buch) => q(`[data-regal-buch="${b.id}"]`)?.dataset.xCm;
const editor = async (werkzeug: string) => {
  await tippe(q('[data-kopf-zauberstab]'));
  await tippe(q(`[data-werkzeug="${werkzeug}"]`));
};

/** Gespeicherte Regale ohne das der Sammelbibliothek (REQ-162, seit 0.17.2 immer vorhanden). */
async function regaleOhneSammel(w: { listen: { listen(): Promise<{ id: string; sammel?: true }[]> }; regale: { regale(): Promise<Regal[]> } }): Promise<Regal[]> {
  const sammel = new Set((await w.listen.listen()).filter((l) => l.sammel).map((l) => l.id));
  return (await w.regale.regale()).filter((r) => !sammel.has(r.listeId));
}

describe('Werkzeug „Funkeln“ (REQ-145, REQ-146)', () => {
  it('Leiste, Einräumen nach Höhe, Entwurf bis „Fertig“', async () => {
    const a = buch('A', [15, 20, 3]);
    const b = buch('B', [15, 25, 4]);
    const w = await starte([
      [a, 1, 10, 'cover'],
      [b, 2, 30],
    ]);
    await editor('funkeln');
    expect(q('[data-editor-tipp]')).toHaveTextContent('Ein Tippen, und die Bücher finden ihren Platz');
    expect(alle('[data-einraeumen-sortierung]').map((e) => e.textContent)).toEqual(['Nach Farbe', 'Nach Höhe', 'Nach Genre', 'Nach Autor', 'Vorname', 'Nach Saga', 'Saga umgekehrt', 'Überrasch mich']);
    expect(q('[data-einraeumen-bereich="alle"]')).toHaveAttribute('aria-pressed', 'true');
    expect(q('[data-einraeumen-zweites="titel"]')).toHaveAttribute('aria-pressed', 'true');
    await tippe(q('[data-einraeumen-sortierung="hoehe"]'));
    await warte(20);
    expect([x(b), x(a)]).toEqual(['0.00', '4.00']);
    expect((await regaleOhneSammel(w))[0].objekte.find((o) => o.buchId === a.id)!.xCm).toBe(10);
    await tippe(q('[data-editor-fertig]'));
    await warte(40);
    const r = (await regaleOhneSammel(w))[0];
    const von = (bb: Buch) => r.objekte.find((o) => o.buchId === bb.id)!;
    expect([a, b].map((bb) => [von(bb).brettId, von(bb).xCm, von(bb).lage])).toEqual([
      [w.bretter[0].id, 4, 'ruecken'],
      [w.bretter[0].id, 0, 'ruecken'],
    ]);
  });

  it('„Ein Brett“: Sortierungen erst nach Brettwahl bedienbar; gesperrtes Brett meldet sich', async () => {
    const a = buch('A', [15, 18, 2]);
    const b = buch('B', [15, 25, 3]);
    await starte(
      [
        [a, 2, 0],
        [b, 2, 10],
      ],
      { gesperrt: [1] },
    );
    await editor('funkeln');
    await tippe(q('[data-einraeumen-bereich="brett"]'));
    expect(q('[data-einraeumen-sortierung="hoehe"]')).toBeDisabled();
    await tippe(q('[data-brett-nr="1"]'));
    expect(q('[data-brett-nr="1"]')).toHaveAttribute('data-einraeumen-gewaehlt');
    await tippe(q('[data-einraeumen-sortierung="hoehe"]'));
    expect(q('[data-hinweis]')).toHaveTextContent('Dieses Brett ist gesperrt');
    await tippe(q('[data-brett-nr="2"]'));
    await tippe(q('[data-einraeumen-sortierung="hoehe"]'));
    await warte(20);
    expect([x(b), x(a)]).toEqual(['0.00', '3.00']);
  });

  it('„Nach Farbe“ nutzt die austauschbare Farbanalyse; ohne Foto zuletzt', async () => {
    const blau = buch('Blau', [15, 20, 2]);
    const rot = buch('Rot', [15, 20, 2]);
    const ohne = buch('Ohne', [15, 20, 2]);
    await starte(
      [
        [ohne, 1, 0],
        [blau, 1, 10],
        [rot, 1, 20],
      ],
      {
        farbanalyse: async (u) => (u.includes('blau') ? '#2040c0' : '#c02020'),
        fotos: [
          [blau.id, 'ruecken', 'data:blau'],
          [rot.id, 'cover', 'data:rot'],
        ],
      },
    );
    await editor('funkeln');
    await tippe(q('[data-einraeumen-sortierung="farbe"]'));
    await warte(30);
    expect([x(rot), x(blau), x(ohne)]).toEqual(['0.00', '2.00', '4.00']);
  });

  it('„→|←“ nur im Werkzeug „Funkeln“; schiebt zusammen, gesperrtes Brett meldet sich', async () => {
    const a = buch('A', [15, 20, 3]);
    const c = buch('C', [15, 20, 3]);
    await starte(
      [
        [a, 1, 5],
        [c, 2, 5],
      ],
      { gesperrt: [2] },
    );
    expect(q('[data-zusammenschieben]')).toBeNull();
    await editor('funkeln');
    expect(alle('[data-zusammenschieben]')).toHaveLength(2);
    await tippe(q('[data-brett-nr="1"] [data-zusammenschieben]'));
    expect(x(a)).toBe('0.00');
    await tippe(q('[data-brett-nr="2"] [data-zusammenschieben]'));
    expect(q('[data-hinweis]')).toHaveTextContent('Dieses Brett ist gesperrt');
    expect(x(c)).toBe('5.00');
    await tippe(q('[data-werkzeug="hand"]'));
    expect(q('[data-zusammenschieben]')).toBeNull();
  });
});

describe('Werkzeug „Palette“ (REQ-147)', () => {
  it('Vorschau, „✕“ verwirft, „Sichern“ + „Fertig“ speichert „Filigran“', async () => {
    const w = await starte([]);
    await editor('palette');
    expect(q('[data-aussehen]')).not.toBeNull();
    expect(alle('[data-wand-option]').map((e) => e.textContent)).toEqual(['Helles Holz', 'Eigenes Bild']);
    expect(alle('[data-brett-option]').map((e) => e.textContent)).toEqual(['Schlicht', 'Filigran', 'Ohne Halterung']);
    expect(q('[data-wand-option="helles-holz"]')).toHaveAttribute('data-aktiv', 'true');
    expect(q('[data-brett-option="schlicht"]')).toHaveAttribute('data-aktiv', 'true');
    await tippe(q('[data-brett-option="filigran"]'));
    expect(q('[data-aussehen-vorschau]')).toHaveAttribute('data-brett-variante', 'filigran');
    expect(q('[data-brett-nr="1"]')).toHaveAttribute('data-brett-variante', 'schlicht');
    await tippe(q('[data-aussehen-verwerfen]'));
    expect(q('[data-aussehen]')).toBeNull();
    expect(q('[data-brett-nr="1"]')).toHaveAttribute('data-brett-variante', 'schlicht');
    await tippe(q('[data-werkzeug="palette"]'));
    expect(q('[data-brett-option="schlicht"]')).toHaveAttribute('data-aktiv', 'true');
    await tippe(q('[data-brett-option="filigran"]'));
    await tippe(q('[data-aussehen-sichern]'));
    expect(q('[data-brett-nr="1"]')).toHaveAttribute('data-brett-variante', 'filigran');
    expect(q('[data-brett-nr="1"] [data-regal-winkel="filigran"]')).not.toBeNull();
    await tippe(q('[data-editor-fertig]'));
    await warte(40);
    expect((await regaleOhneSammel(w))[0].einstellungen.brett).toBe('filigran');
  });

  it('Eigenes Bild: Galerie, Zuschnitt, Sichern, Fertig legt das Bild ab; Abbrechen ändert nichts', async () => {
    let bild: string | null = null;
    const w = await starte([], { galerie: async () => bild });
    await editor('palette');
    await tippe(q('[data-wand-option="eigenes-bild"]'));
    expect(q('[data-hintergrund-zuschnitt]')).toBeNull();
    expect(q('[data-wand-option="helles-holz"]')).toHaveAttribute('data-aktiv', 'true');
    bild = 'data:image/png;base64,QQ==';
    await tippe(q('[data-wand-option="eigenes-bild"]'));
    await warte(20);
    expect(q('[data-hintergrund-zuschnitt]')).not.toBeNull();
    await tippe(q('[data-zuschnitt-uebernehmen]'));
    await warte(20);
    expect(q('[data-wand-option="eigenes-bild"]')).toHaveAttribute('data-aktiv', 'true');
    expect(q('[data-wand-anderes-bild]')).not.toBeNull();
    await tippe(q('[data-aussehen-sichern]'));
    expect(q('[data-wand]')).toHaveAttribute('data-wand', 'eigenes-bild');
    await tippe(q('[data-editor-fertig]'));
    await warte(40);
    const r = (await regaleOhneSammel(w))[0];
    expect(r.einstellungen.wand).toBe('eigenes-bild');
    expect(await w.speicher.get(r.einstellungen.wandBild!, 'cover')).toBe(bild);
  });

  it('„✕“ des Editors fragt nach gesichertem Aussehen und verwirft es', async () => {
    const w = await starte([]);
    await editor('palette');
    await tippe(q('[data-brett-option="filigran"]'));
    await tippe(q('[data-aussehen-sichern]'));
    await tippe(q('[data-editor-abbrechen]'));
    expect(q('[data-verwerfen]')).not.toBeNull();
    await tippe(q('[data-verwerfen]'));
    expect(q('[data-brett-nr="1"]')).toHaveAttribute('data-brett-variante', 'schlicht');
    expect((await regaleOhneSammel(w))[0].einstellungen.brett).toBe('walnuss');
  });
});

describe('Standard-Aussehen neuer Bibliotheken (REQ-148)', () => {
  it('„Neue Bibliothek“ übernimmt den Standard, bestehende bleiben', async () => {
    const einstellungen = new InMemoryEinstellungRepository();
    const w = await starte([], { einstellungen });
    await einstellungen.speichern('bibliothekStandardBrett', 'filigran');
    await tippe(q('[data-regal-titel]'));
    await tippe(q('[data-bibliothek-neu]'));
    await warte(40);
    const neu = (await regaleOhneSammel(w)).find((r) => r.listeId !== w.liste.id)!;
    expect(neu.einstellungen).toMatchObject({ wand: 'helles-holz', brett: 'filigran' });
    expect((await w.regale.regal(w.liste.id))!.einstellungen.brett).toBe('walnuss');
  });
});
