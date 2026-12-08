import { describe, expect, it } from 'vitest';
import type { Regal, RegalObjekt, Lage } from '@/domain/regal';
import { standardRegal } from '@/domain/regal';
import { BRETTER, STANDARD_WAENDE, WAENDE, aussehenText, brettEintrag, gueltigesStandardAussehen, standardAussehenLaden, standardAussehenSpeichern, wandEintrag } from '@/bibliothek/aussehen';
import { einraeumen, einraeumenHinweis, farbSchluessel, sortieren, sortierDatenQuelle, zusammenschieben, type SortierDaten } from '@/bibliothek/einraeumen';
import { cssFarbeZuHex, vorherrschendeFarbe } from '@/bibliothek/farbe';
import { regaleGleich, type BuchMasseCm, type RegalKontext } from '@/bibliothek/logik';
import { InMemoryEinstellungRepository } from '@/storage';

// Teil C (REQ-145 bis REQ-148): reine Logik von Einräumen, Zusammenschieben, Farbe und Aussehen-Katalog.

const BREITE = 64.4;
function welt(masse: Record<string, [number, number, number]>, bretter = 2) {
  const r = standardRegal('l', undefined);
  r.bretter = Array.from({ length: bretter }, (_, i) => ({ id: `b${i + 1}`, name: '', gesperrt: false }));
  const ctx: RegalKontext = {
    brettbreiteCm: BREITE,
    masse: (id) => {
      const [breite, hoehe, dicke] = masse[id] ?? [15, 22, 3];
      return { breite, hoehe, dicke } satisfies BuchMasseCm;
    },
  };
  const stellen = (buchId: string, brett: number, x: number, lage: Lage = 'ruecken', auf: string | null = null, fixiert = false): RegalObjekt => {
    const o: RegalObjekt = { id: `o-${buchId}`, art: 'buch', buchId, brettId: `b${brett}`, xCm: x, lage, liegtAuf: auf ? `o-${auf}` : null, fixiert };
    r.objekte.push(o);
    return o;
  };
  return { r, ctx, stellen };
}
const lage = (r: Regal, buchId: string) => {
  const o = r.objekte.find((q) => q.buchId === buchId);
  return o ? { brett: o.brettId, x: Number(o.xCm.toFixed(2)), lage: o.lage, auf: o.liegtAuf } : undefined;
};
const daten = (d: Record<string, Partial<SortierDaten>>) => (id: string): SortierDaten => ({ titel: id, hoehe: 20, ...d[id] });

describe('Sortierungen (REQ-145)', () => {
  it('Autor nach Nachname, Vorname nach ganzem Namen, Genre; fehlende Werte zuletzt', () => {
    const q = daten({ Eins: { vorname: 'Anna', nachname: 'Zeller', genre: 'Fantasy' }, Zwei: { vorname: 'Bernd', nachname: 'Adler', genre: 'Krimi' }, Drei: {} });
    const ids = ['Drei', 'Eins', 'Zwei'];
    expect(sortieren(ids, 'autor', 'titel', q)).toEqual(['Zwei', 'Eins', 'Drei']);
    expect(sortieren(ids, 'vorname', 'titel', q)).toEqual(['Eins', 'Zwei', 'Drei']);
    expect(sortieren(ids, 'genre', 'titel', q)).toEqual(['Eins', 'Zwei', 'Drei']);
  });

  it('Saga und Saga umgekehrt; Bände ohne Nummer nach den nummerierten, ohne Saga zuletzt', () => {
    const q = daten({ S1: { saga: 'The Empyrean', band: 1 }, S2: { saga: 'The Empyrean', band: 2 }, S3: { saga: 'The Empyrean', band: 3 }, SX: { saga: 'the empyrean' }, Solo: {} });
    const ids = ['Solo', 'S2', 'SX', 'S3', 'S1'];
    expect(sortieren(ids, 'saga', 'titel', q)).toEqual(['S1', 'S2', 'S3', 'SX', 'Solo']);
    expect(sortieren(ids, 'saga-umgekehrt', 'titel', q)).toEqual(['S3', 'S2', 'S1', 'SX', 'Solo']);
  });

  it('Höhe: höchstes zuerst; „Dann nach …“ Titel bzw. Höhe; Rest Titel A–Z ohne Groß-/Kleinschreibung', () => {
    const q = daten({ Zeta: { genre: 'Fantasy', hoehe: 24 }, alpha: { genre: 'fantasy', hoehe: 20 }, Beta: { genre: 'Fantasy', hoehe: 20 } });
    expect(sortieren(['Zeta', 'Beta', 'alpha'], 'hoehe', 'titel', q)).toEqual(['Zeta', 'alpha', 'Beta']);
    expect(sortieren(['Zeta', 'Beta', 'alpha'], 'genre', 'titel', q)).toEqual(['alpha', 'Beta', 'Zeta']);
    expect(sortieren(['Beta', 'alpha', 'Zeta'], 'genre', 'hoehe', q)).toEqual(['Zeta', 'alpha', 'Beta']);
  });

  it('Farbe: Rot, Gelb, Grün, Blau, Violett, dann unbunt von hell nach dunkel, unbekannt zuletzt', () => {
    const q = daten({ Blau: { farbe: '#2040c0' }, Grau: { farbe: '#808080' }, Rot: { farbe: '#c02020' }, Gelb: { farbe: '#e0c020' }, Weiss: { farbe: '#f4f4f4' }, Schwarz: { farbe: '#101010' }, Gruen: { farbe: '#20a040' }, Violett: { farbe: '#8020c0' }, Ohne: {}, Pink: { farbe: '#e02030' } });
    expect(sortieren(['Ohne', 'Grau', 'Blau', 'Schwarz', 'Gelb', 'Weiss', 'Violett', 'Rot', 'Gruen', 'Pink'], 'farbe', 'titel', q)).toEqual([
      'Pink',
      'Rot',
      'Gelb',
      'Gruen',
      'Blau',
      'Violett',
      'Weiss',
      'Grau',
      'Schwarz',
      'Ohne',
    ]);
    expect(farbSchluessel('#ff0000')).toBe(0);
    expect(farbSchluessel('xyz')).toBe(1000);
  });

  it('Überrasch mich: Reihenfolge aus der Zufallsquelle, „Dann nach …“ wirkt nicht', () => {
    const q = daten({});
    const folge = [0.99, 0, 0.5];
    let i = 0;
    const z = () => folge[i++ % folge.length];
    expect(sortieren(['a', 'b', 'c', 'd'], 'zufall', 'hoehe', q, z)).toEqual(['c', 'b', 'a', 'd']);
    expect(sortieren(['a', 'b', 'c'], 'zufall', 'titel', q, () => 0.9999)).toEqual(['a', 'b', 'c']);
  });

  it('Sortierdaten: erstes Genre, erste Saga nach A–Z, Bandnummer, Höhe', () => {
    const quelle = sortierDatenQuelle(
      [{ id: 'x', titel: 'X', status: 'ungelesen', vorname: 'A', nachname: 'B', genres: ['', 'Krimi', 'Fantasy'], bandnummer: 2 }],
      [
        { id: 's1', art: 'saga', name: 'Zorro' },
        { id: 's2', art: 'saga', name: 'Alpha' },
        { id: 'k', art: 'sammlung', name: 'Aaa' },
      ],
      [
        { listeId: 's1', buchId: 'x' },
        { listeId: 's2', buchId: 'x' },
        { listeId: 'k', buchId: 'x' },
      ],
      () => ({ breite: 1, hoehe: 21, dicke: 2 }),
      () => '#ffffff',
    );
    expect(quelle('x')).toEqual({ titel: 'X', vorname: 'A', nachname: 'B', genre: 'Krimi', saga: 'Alpha', band: 2, hoehe: 21, farbe: '#ffffff' });
  });
});

describe('Einräumen (REQ-145)', () => {
  const nachHoehe = (ctx: RegalKontext) => (ids: string[]) => [...ids].sort((a, b) => ctx.masse(b).hoehe - ctx.masse(a).hoehe);

  it('AK-2: ganze Bibliothek, Rücken vorn, von links lückenlos ab Brett 1', () => {
    const { r, ctx, stellen } = welt({ A: [15, 20, 3], B: [15, 25, 4], C: [12, 18, 2] });
    stellen('A', 1, 10, 'cover');
    stellen('B', 2, 30);
    stellen('C', 2, 40, 'liegend');
    const e = einraeumen(r, null, nachHoehe(ctx), ctx);
    expect(e.nichtAusgestellt).toEqual([]);
    expect([lage(e.regal!, 'B'), lage(e.regal!, 'A'), lage(e.regal!, 'C')]).toEqual([
      { brett: 'b1', x: 0, lage: 'ruecken', auf: null },
      { brett: 'b1', x: 4, lage: 'ruecken', auf: null },
      { brett: 'b1', x: 7, lage: 'ruecken', auf: null },
    ]);
    expect(e.regal!.objekte.find((o) => o.buchId === 'A')!.id).toBe('o-A');
  });

  it('AK-8/AK-9: Stapel aufgelöst, fixiertes Buch bleibt, Lücke davor bleibt frei', () => {
    const { r, ctx, stellen } = welt({ A: [15, 22, 3], B: [14, 20, 2], F: [15, 22, 3], C: [15, 22, 4] }, 1);
    stellen('A', 1, 30, 'liegend');
    stellen('B', 1, 31, 'liegend', 'A');
    stellen('F', 1, 10, 'ruecken', null, true);
    stellen('C', 1, 55);
    const titel = (ids: string[]) => [...ids].sort();
    const e = einraeumen(r, null, titel, ctx);
    expect(['A', 'B', 'C', 'F'].map((id) => lage(e.regal!, id)?.x)).toEqual([0, 3, 5, 10]);
    expect(e.regal!.objekte.every((o) => o.liegtAuf === null)).toBe(true);

    const w = welt({ F: [15, 22, 3], A: [15, 22, 3], B: [15, 22, 4], C: [15, 22, 1] }, 1);
    w.stellen('F', 1, 5, 'ruecken', null, true);
    w.stellen('A', 1, 20);
    w.stellen('B', 1, 30);
    w.stellen('C', 1, 40);
    const e2 = einraeumen(w.r, null, titel, w.ctx);
    expect(['A', 'B', 'C', 'F'].map((id) => lage(e2.regal!, id)?.x)).toEqual([0, 8, 12, 5]);
  });

  it('AK-10: gesperrtes Brett und Stapel mit fixiertem Buch bleiben, Rest beginnt hinter dem Stapel', () => {
    const { r, ctx, stellen } = welt({ X: [15, 22, 3], A: [15, 22, 3], B: [14, 20, 2], C: [15, 20, 2] }, 3);
    r.bretter[0].gesperrt = true;
    stellen('X', 1, 5);
    stellen('A', 2, 1, 'liegend');
    stellen('B', 2, 2, 'liegend', 'A', true);
    stellen('C', 3, 0);
    const e = einraeumen(r, null, nachHoehe(ctx), ctx);
    expect(lage(e.regal!, 'X')).toEqual({ brett: 'b1', x: 5, lage: 'ruecken', auf: null });
    expect(lage(e.regal!, 'B')).toEqual({ brett: 'b2', x: 2, lage: 'liegend', auf: 'o-A' });
    expect(lage(e.regal!, 'C')).toEqual({ brett: 'b2', x: 23, lage: 'ruecken', auf: null });
  });

  it('AK-11/AK-12: was nicht passt oder zu hoch ist, ist nicht ausgestellt; kein neues Brett', () => {
    const masse: Record<string, [number, number, number]> = {};
    const { r, ctx, stellen } = welt(masse, 1);
    for (let i = 0; i < 25; i++) {
      masse[`b${i}`] = [14, 20, 3];
      stellen(`b${i}`, 1, 0, 'liegend', i % 9 === 0 ? null : `b${i - 1}`);
    }
    const e = einraeumen(r, null, (ids) => ids, ctx);
    expect(e.regal!.objekte).toHaveLength(21);
    expect(e.nichtAusgestellt).toHaveLength(4);
    expect(e.regal!.bretter).toHaveLength(1);
    expect(einraeumenHinweis(4)).toBe('4 Bücher passen nicht mehr ins Regal und sind jetzt nicht ausgestellt');
    expect(einraeumenHinweis(1)).toBe('1 Buch passt nicht mehr ins Regal und ist jetzt nicht ausgestellt');

    const w = welt({ Riese: [22, 28, 4], Klein: [15, 20, 2] }, 1);
    w.stellen('Riese', 1, 0, 'liegend');
    w.stellen('Klein', 1, 30);
    const e2 = einraeumen(w.r, null, nachHoehe(w.ctx), w.ctx);
    expect(lage(e2.regal!, 'Klein')?.x).toBe(0);
    expect(e2.nichtAusgestellt).toEqual(['Riese']);
  });

  it('AK-13: nur ein Brett; gesperrtes Brett → Fehler', () => {
    const { r, ctx, stellen } = welt({ A: [15, 18, 2], B: [15, 25, 3], C: [15, 18, 2], D: [15, 25, 3] });
    stellen('A', 1, 0);
    stellen('B', 1, 10);
    stellen('C', 2, 0);
    stellen('D', 2, 10);
    const e = einraeumen(r, 'b2', nachHoehe(ctx), ctx);
    expect([lage(e.regal!, 'A')?.x, lage(e.regal!, 'B')?.x, lage(e.regal!, 'D')?.x, lage(e.regal!, 'C')?.x]).toEqual([0, 10, 0, 3]);
    r.bretter[1].gesperrt = true;
    expect(einraeumen(r, 'b2', nachHoehe(ctx), ctx)).toEqual({ fehler: 'gesperrt' });
  });
});

describe('Zusammenschieben „→|←“ (REQ-146)', () => {
  it('AK-2/AK-3: lückenlos nach links, Lage bleibt, fixiertes Buch bleibt stehen', () => {
    const { r, ctx, stellen } = welt({ A: [15, 22, 3], B: [15, 22, 3], F: [15, 22, 3], C: [15, 22, 4] });
    stellen('A', 1, 5);
    stellen('B', 1, 20, 'cover');
    stellen('C', 2, 7);
    const e = zusammenschieben(r, 'b1', ctx);
    expect([lage(e.regal!, 'A'), lage(e.regal!, 'B')]).toEqual([
      { brett: 'b1', x: 0, lage: 'ruecken', auf: null },
      { brett: 'b1', x: 3, lage: 'cover', auf: null },
    ]);
    expect(lage(e.regal!, 'C')?.x).toBe(7);

    const w = welt({ A: [15, 22, 3], F: [15, 22, 3], B: [15, 22, 4] }, 1);
    w.stellen('A', 1, 2);
    w.stellen('F', 1, 10, 'ruecken', null, true);
    w.stellen('B', 1, 20);
    const e2 = zusammenschieben(w.r, 'b1', w.ctx);
    expect(['A', 'F', 'B'].map((id) => lage(e2.regal!, id)?.x)).toEqual([0, 10, 13]);
  });

  it('AK-4: Stapel rückt als Einheit; ohne Lücke unverändert; gesperrt → Fehler', () => {
    const { r, ctx, stellen } = welt({ A: [15, 22, 3], B: [14, 20, 2] }, 1);
    stellen('A', 1, 10, 'liegend');
    stellen('B', 1, 11, 'liegend', 'A');
    const e = zusammenschieben(r, 'b1', ctx);
    expect([lage(e.regal!, 'A'), lage(e.regal!, 'B')]).toEqual([
      { brett: 'b1', x: 0, lage: 'liegend', auf: null },
      { brett: 'b1', x: 1, lage: 'liegend', auf: 'o-A' },
    ]);
    expect(zusammenschieben(e.regal!, 'b1', ctx).regal).toBe(e.regal);
    r.bretter[0].gesperrt = true;
    expect(zusammenschieben(r, 'b1', ctx)).toEqual({ fehler: 'gesperrt' });
  });

  it('weicht in 2D aus: ein überragendes Buch rückt nicht durch ein niedrigeres Nachbarobjekt', () => {
    const { r, ctx, stellen } = welt({ X: [15, 22, 3], S: [12, 20, 3], T: [15, 20, 3] }, 1);
    stellen('X', 1, 5, 'liegend'); // 5–27, Höhe 3
    stellen('S', 1, 30, 'liegend'); // 30–42
    stellen('T', 1, 29, 'liegend', 'S'); // 29–49 auf S (y 3–6), überragt links
    const e = zusammenschieben(r, 'b1', ctx);
    expect(lage(e.regal!, 'X')?.x).toBe(0);
    expect(lage(e.regal!, 'S')?.x).toBe(22);
    expect(lage(e.regal!, 'T')?.x).toBe(21);
  });
});

describe('Farbe (REQ-145)', () => {
  it('vorherrschende Farbe = häufigste Farbstufe; durchsichtige Pixel zählen nicht', () => {
    const px = (r: number, g: number, b: number, a = 255) => [r, g, b, a];
    const daten = [...px(200, 20, 20), ...px(202, 22, 18), ...px(20, 20, 200), ...px(0, 255, 0, 0), ...px(0, 255, 0, 0), ...px(0, 255, 0, 0)];
    expect(vorherrschendeFarbe(daten)).toBe('#c91513');
    expect(vorherrschendeFarbe([])).toBeUndefined();
  });

  it('CSS-Farben werden zu „#rrggbb“', () => {
    expect(cssFarbeZuHex('#ABC')).toBe('#aabbcc');
    expect(cssFarbeZuHex(' rgb(255, 0, 16) ')).toBe('#ff0010');
    expect(cssFarbeZuHex('var(--x)')).toBeUndefined();
  });
});

describe('Aussehen-Katalog (REQ-147, REQ-148)', () => {
  it('Wände und Regalbretter in Reihenfolge; „walnuss“ und Unbekanntes gelten als Standard', () => {
    expect(WAENDE.map((w) => w.name)).toEqual(['Helles Holz', 'Eigenes Bild']);
    expect(BRETTER.map((b) => b.name)).toEqual(['Schlicht', 'Filigran', 'Ohne Halterung']);
    expect(brettEintrag('ohne').winkel).toBe('ohne');
    expect(STANDARD_WAENDE.map((w) => w.id)).toEqual(['helles-holz']);
    expect(brettEintrag('walnuss').id).toBe('schlicht');
    expect(brettEintrag('filigran').winkel).toBe('filigran');
    expect(wandEintrag('gibt-es-nicht').id).toBe('helles-holz');
    expect(aussehenText({ wand: 'helles-holz', brett: 'filigran' })).toBe('Helles Holz · Filigran');
    expect(gueltigesStandardAussehen('eigenes-bild', 'x')).toEqual({ wand: 'helles-holz', brett: 'schlicht' });
  });

  it('Standard-Aussehen speichern und laden über das Einstellungs-Repository', async () => {
    const e = new InMemoryEinstellungRepository();
    expect(await standardAussehenLaden(e)).toEqual({ wand: 'helles-holz', brett: 'schlicht' });
    await standardAussehenSpeichern(e, { wand: 'helles-holz', brett: 'filigran' });
    expect(await standardAussehenLaden(e)).toEqual({ wand: 'helles-holz', brett: 'filigran' });
    expect(await e.lesen('regalBuecherziel')).toBeUndefined();
  });

  it('„walnuss“ und „schlicht“ gelten beim Vergleich als gleich, ein anderes Wandbild nicht', () => {
    const a = standardRegal('l', () => 'x');
    const b = { ...a, einstellungen: { ...a.einstellungen, brett: 'walnuss' } };
    expect(regaleGleich(a, b)).toBe(true);
    expect(regaleGleich(a, { ...a, einstellungen: { ...a.einstellungen, wandBild: 'bild' } })).toBe(false);
  });
});
