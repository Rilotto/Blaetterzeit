import { describe, expect, it } from 'vitest';
import { standardRegal, type Lage, type Regal } from '@/domain/regal';
import type { Buch } from '@/domain/buch';
import { buchMitMass, masseGleich, masseWieVorher } from '@/bibliothek/buchMasse';
import { HINWEISE, brettbreiteCm } from '@/bibliothek/konstanten';
import {
  ausRegalNehmen,
  automatischPlatzieren,
  brettBenennen,
  brettEinfuegen,
  brettEntfernbar,
  brettEntfernen,
  brettSperren,
  brettVerschieben,
  fixierenUmschalten,
  geometrie,
  gestaltAnwenden,
  greifenPruefen,
  herausnehmen,
  imStapel,
  lageWechseln,
  leereEntfernbar,
  leereEntfernen,
  linealFeld,
  linealRunden,
  linealStriche,
  linealWert,
  massePruefenOhneVerschieben,
  mindestBrettabstand,
  regalBereinigen,
  stapelPosition,
  stapelUmsortieren,
  stapelVon,
  zielPlanen,
  type BuchMasseCm,
  type Gegriffen,
  type RegalKontext,
} from '@/bibliothek/logik';

const BB = brettbreiteCm(412);
type M = Record<string, [number, number, number]>;
function kontext(masse: M): RegalKontext {
  return {
    brettbreiteCm: BB,
    masse: (id) => {
      const [breite, hoehe, dicke] = masse[id] ?? [12, 19, 3];
      return { breite, hoehe, dicke } satisfies BuchMasseCm;
    },
  };
}
let n = 0;
function regal(bretter = 2): Regal {
  const r = standardRegal('lib', () => `brett${n++}`);
  while (r.bretter.length < bretter) r.bretter.push({ id: `b${r.bretter.length}-${n++}`, name: '', gesperrt: false });
  return r;
}
/** Objekt `o-<buch>` auf Brett-Index `brett` bei `x`; `auf` = Buch, auf dem es liegt. */
function lege(r: Regal, buchId: string, brett: number, x: number, lage: Lage = 'liegend', auf?: string, fixiert = false) {
  r.objekte.push({ id: `o-${buchId}`, art: 'buch', buchId, brettId: r.bretter[brett].id, xCm: x, lage, liegtAuf: auf ? `o-${auf}` : null, fixiert });
  return r;
}
const g = (r: Regal, ctx: RegalKontext, buchId: string) => {
  const q = geometrie(r, ctx.masse).get(`o-${buchId}`)!;
  const f = (v: number) => Number(v.toFixed(3));
  return { x: [f(q.x), f(q.x + q.w)], y: [f(q.y), f(q.y + q.h)] };
};
const greife = (buchId: string, lage: Lage = 'liegend'): Gegriffen => ({ objektId: `o-${buchId}`, buchId, lage });
const auf = (r: Regal, buchId: string) => r.objekte.find((o) => o.buchId === buchId)?.liegtAuf ?? null;

describe('Hinweistexte Teil B (B4-8)', () => {
  it('wörtlich', () => {
    expect(HINWEISE.auflage).toBe('Das Buch liegt hier nicht sicher auf');
    expect(HINWEISE.umsortieren).toBe('So lässt sich der Stapel nicht umsortieren');
    expect(HINWEISE.masse).toBe('Mit diesen Maßen passt das Buch hier nicht');
    expect(HINWEISE.fixiert).toBe('Dieses Buch ist fixiert');
    expect(HINWEISE.gesperrt).toBe('Dieses Brett ist gesperrt');
  });
});

describe('Stapel ablegen (REQ-140)', () => {
  const ctx = kontext({ A: [15, 22, 3], B: [15, 20, 2], C: [12, 16, 2], D: [14, 20, 2], E: [12, 20, 3], F: [12, 25, 3], K: [10, 15, 3], G: [14, 22, 2], H: [13, 20, 2], N: [10, 12, 2], N4: [10, 12, 4], D3: [13, 18, 2], D2: [10, 14, 2], P: [12, 19, 3] });
  const nurA = () => lege(regal(), 'A', 0, 10);
  const stapelS = () => lege(lege(regal(), 'A', 0, 10), 'B', 0, 11, 'liegend', 'A');

  it('AK-1 oben drauf, lückenlos, mittig unter dem Zielpunkt', () => {
    const b = nurA();
    const r = zielPlanen(b, greife('D'), { brettId: b.bretter[0].id, mitteCm: 21, hoeheCm: 5 }, ctx);
    expect(r.fehler).toBeUndefined();
    expect(g(r.regal!, ctx, 'D')).toEqual({ x: [11, 31], y: [3, 5] });
    expect(auf(r.regal!, 'D')).toBe('o-A');
  });

  it('AK-2 stehendes Buch obenauf; Höhengrenze gilt für die Oberkante', () => {
    const b = nurA();
    const r = zielPlanen(b, greife('E', 'ruecken'), { brettId: b.bretter[0].id, mitteCm: 21, hoeheCm: 10 }, ctx);
    expect(g(r.regal!, ctx, 'E')).toEqual({ x: [19.5, 22.5], y: [3, 23] });
    expect(zielPlanen(b, greife('F', 'ruecken'), { brettId: b.bretter[0].id, mitteCm: 21, hoeheCm: 10 }, ctx).fehler).toBe('hoehe');
  });

  it('AK-3 Auflage mindestens 75 % (68 % nein, genau 75 % ja)', () => {
    const b = lege(regal(), 'K', 0, 10);
    const z = { brettId: b.bretter[0].id, mitteCm: 17.5, hoeheCm: 5 };
    expect(zielPlanen(b, greife('G'), z, ctx).fehler).toBe('auflage');
    const r = zielPlanen(b, greife('H'), z, ctx);
    expect(g(r.regal!, ctx, 'H').x).toEqual([7.5, 27.5]);
  });

  it('AK-4 Einfügen an der nächsten Fuge mit Einfügelinie, ohne Ausweichen', () => {
    const b = stapelS();
    const r = zielPlanen(b, greife('D3'), { brettId: b.bretter[0].id, mitteCm: 21, hoeheCm: 3.2 }, ctx);
    expect(r.einfuegen).toMatchObject({ yCm: 3, xCm: 12, wCm: 18 });
    expect(g(r.regal!, ctx, 'D3')).toEqual({ x: [12, 30], y: [3, 5] });
    expect(g(r.regal!, ctx, 'B')).toEqual({ x: [11, 31], y: [5, 7] });
    expect(auf(r.regal!, 'B')).toBe('o-D3');
    const unten = zielPlanen(b, greife('D3'), { brettId: b.bretter[0].id, mitteCm: 21, hoeheCm: 1 }, ctx);
    expect(g(unten.regal!, ctx, 'D3').y).toEqual([0, 2]);
    expect(g(unten.regal!, ctx, 'A').y).toEqual([2, 5]);
    expect(g(unten.regal!, ctx, 'B').y).toEqual([5, 7]);
    expect(auf(unten.regal!, 'D3')).toBeNull();
  });

  it('AK-5 Einfügen nicht möglich: B läge nur zu 70 % auf', () => {
    const b = stapelS();
    expect(zielPlanen(b, greife('D2'), { brettId: b.bretter[0].id, mitteCm: 21, hoeheCm: 3.2 }, ctx).fehler).toBe('auflage');
  });

  it('AK-6 Nachrutschen beim Herausnehmen: seitlich auf genau 75 %', () => {
    const b = lege(lege(lege(regal(), 'K', 0, 10), 'B', 0, 10, 'liegend', 'K'), 'C', 0, 14, 'liegend', 'B');
    const r = herausnehmen(b, 'o-B', ctx);
    expect(g(r.regal!, ctx, 'C')).toEqual({ x: [13, 29], y: [3, 5] });
    expect(auf(r.regal!, 'C')).toBe('o-K');
    expect(b.objekte).toHaveLength(3);
  });

  it('AK-7 Überragen eines niedrigeren Nachbarn; zu hoher Nachbar: kein Platz', () => {
    const b = lege(lege(regal(), 'A', 0, 10), 'N', 0, 32);
    const r = zielPlanen(b, greife('B'), { brettId: b.bretter[0].id, mitteCm: 27, hoeheCm: 5 }, ctx);
    expect(g(r.regal!, ctx, 'B').x).toEqual([17, 37]);
    expect(g(r.regal!, ctx, 'N').x).toEqual([32, 44]);
    const dick = lege(lege(regal(), 'A', 0, 10), 'N4', 0, 32);
    expect(zielPlanen(dick, greife('B'), { brettId: dick.bretter[0].id, mitteCm: 27, hoeheCm: 5 }, ctx).fehler).toBe('platz');
  });

  it('AK-8 Lagewechsel unter einem aufliegenden Buch (Stapelregel)', () => {
    const r = lageWechseln(stapelS(), 'o-A', 'cover', ctx);
    expect(g(r.regal!, ctx, 'A')).toEqual({ x: [10, 25], y: [0, 22] });
    expect(g(r.regal!, ctx, 'B')).toEqual({ x: [10, 30], y: [22, 24] });
    expect(lageWechseln(stapelS(), 'o-A', 'ruecken', ctx).fehler).toBe('auflage');
  });

  it('AK-9 Mindestwert des Brettabstands nach der Oberkante des Stapels', () => {
    expect(mindestBrettabstand(lageWechseln(stapelS(), 'o-A', 'cover', ctx).regal!, ctx.masse)).toBe(27);
  });

  it('ohne Zielhöhe bzw. über stehenden Büchern: Ausweichen wie in Teil A', () => {
    const b = lege(regal(), 'P', 0, 10, 'ruecken');
    const r = zielPlanen(b, greife('E', 'ruecken'), { brettId: b.bretter[0].id, mitteCm: 11, hoeheCm: 5 }, ctx);
    expect(auf(r.regal!, 'E')).toBeNull();
    expect(g(r.regal!, ctx, 'P').x).toEqual([11 + 1.5, 15.5]);
  });

  it('Nachrutschen unmöglich: Unterlage zu schmal', () => {
    const b = lege(lege(lege(regal(), 'N', 0, 10), 'A', 0, 10, 'liegend', 'N'), 'B', 0, 10, 'liegend', 'A');
    // B (20 breit) läge auf N (12 breit): 12 < 15 → nicht möglich
    expect(herausnehmen(b, 'o-A', ctx).fehler).toBe('auflage');
  });
});

describe('Bereinigen nach Entfernen im Speicher (REQ-140, REQ-132)', () => {
  const ctx = kontext({ K: [10, 15, 3], B: [15, 20, 2], C: [12, 16, 2], N: [10, 12, 2], A: [15, 22, 3], X: [12, 19, 3] });
  it('seitlich nachrutschen auf 75 %', () => {
    const r = regalBereinigen(lege(lege(regal(), 'K', 0, 10), 'C', 0, 14, 'liegend', 'K'), ctx);
    expect(g(r, ctx, 'C').x).toEqual([13, 29]);
  });
  it('nicht möglich: Buch und alles darüber nicht ausgestellt', () => {
    const r = regalBereinigen(lege(lege(lege(regal(), 'N', 0, 10), 'B', 0, 10, 'liegend', 'N'), 'C', 0, 12, 'liegend', 'B'), ctx);
    expect(r.objekte.map((o) => o.buchId)).toEqual(['N']);
  });
  it('gültiges Regal bleibt dasselbe Objekt', () => {
    const r0 = lege(lege(regal(), 'A', 0, 10), 'B', 0, 11, 'liegend', 'A');
    expect(regalBereinigen(r0, ctx)).toBe(r0);
  });
  it('Lade-Filter: nicht mehr in der Liste → Bücher darüber auf die Unterlage, danach Bereinigen', async () => {
    const { aufListeBeschraenken } = await import('@/domain/regal');
    const r0 = lege(lege(lege(regal(), 'K', 0, 10), 'B', 0, 10, 'liegend', 'K'), 'C', 0, 14, 'liegend', 'B');
    const gefiltert = aufListeBeschraenken(r0, new Set(['K', 'C']));
    expect(auf(gefiltert, 'C')).toBe('o-K');
    expect(g(regalBereinigen(gefiltert, ctx), ctx, 'C')).toEqual({ x: [13, 29], y: [3, 5] });
    expect(aufListeBeschraenken(r0, new Set(['K', 'B', 'C']))).toBe(r0);
  });
  it('domain ohneBuch: was darauf lag, liegt danach auf der Unterlage', async () => {
    const { ohneBuch } = await import('@/domain/regal');
    const r = ohneBuch(lege(lege(lege(regal(), 'K', 0, 10), 'B', 0, 10, 'liegend', 'K'), 'C', 0, 14, 'liegend', 'B'), 'B');
    expect(auf(r, 'C')).toBe('o-K');
  });
});

describe('Stapel in der Bearbeitungsleiste (REQ-141)', () => {
  const ctx = kontext({ A: [15, 22, 3], B: [15, 20, 2], C: [12, 16, 2], G: [10, 14, 2], P: [12, 19, 3], D: [12, 19, 4] });
  const stapelS = (r = regal()) => lege(lege(r, 'A', 0, 10), 'B', 0, 11, 'liegend', 'A');

  it('Stapel erkennen, Position im Stapel', () => {
    const r = lege(stapelS(), 'P', 1, 5, 'ruecken');
    expect(imStapel(r, 'o-B')).toBe(true);
    expect(imStapel(r, 'o-P')).toBe(false);
    expect(stapelVon(r, 'o-B')).toEqual(['o-A', 'o-B']);
    expect(stapelPosition(r, 'o-B')).toEqual({ index: 1, anzahl: 2 });
  });

  it('AK-2 ganzen Stapel verschieben, waagerechte Ausdehnung mittig unter dem Zielpunkt', () => {
    const r0 = stapelS();
    const stapel = stapelVon(r0, 'o-B').map((id) => r0.objekte.find((o) => o.id === id)!);
    const basis = { ...r0, objekte: [] };
    const r = zielPlanen(basis, { ...greife('A'), stapel }, { brettId: r0.bretter[1].id, mitteCm: 40, hoeheCm: 3 }, ctx);
    expect(g(r.regal!, ctx, 'A').x).toEqual([29, 51]);
    expect(g(r.regal!, ctx, 'B')).toEqual({ x: [30, 50], y: [3, 5] });
    expect(r.regal!.objekte.every((o) => o.brettId === r0.bretter[1].id)).toBe(true);
  });

  it('AK-3 Stapel weicht als Einheit aus, Kette über den Stapel hinweg', () => {
    const b = lege(stapelS(), 'P', 0, 32, 'ruecken');
    const r = zielPlanen(b, greife('D', 'ruecken'), { brettId: b.bretter[0].id, mitteCm: 9, hoeheCm: 20 }, ctx);
    expect(g(r.regal!, ctx, 'D').x).toEqual([7, 11]);
    expect(g(r.regal!, ctx, 'A').x).toEqual([11, 33]);
    expect(g(r.regal!, ctx, 'B').x).toEqual([12, 32]);
    expect(g(r.regal!, ctx, 'P').x).toEqual([33, 36]);
  });

  it('AK-4 Reihenfolge mit ↑ ↓, waagerechte Positionen bleiben', () => {
    const b = lege(stapelS(), 'C', 0, 14, 'liegend', 'B');
    const hoch = stapelUmsortieren(b, 'o-B', 'hoch', ctx).regal!;
    expect(g(hoch, ctx, 'C')).toEqual({ x: [14, 30], y: [3, 5] });
    expect(g(hoch, ctx, 'B')).toEqual({ x: [11, 31], y: [5, 7] });
    const runter = stapelUmsortieren(b, 'o-B', 'runter', ctx).regal!;
    expect(g(runter, ctx, 'B').y).toEqual([0, 2]);
    expect(g(runter, ctx, 'A')).toEqual({ x: [10, 32], y: [2, 5] });
    expect(g(runter, ctx, 'C').y).toEqual([5, 7]);
    expect(stapelUmsortieren(b, 'o-C', 'hoch', ctx).fehler).toBe('umsortieren');
    expect(stapelUmsortieren(b, 'o-A', 'runter', ctx).fehler).toBe('umsortieren');
  });

  it('AK-5 Umsortieren nicht möglich, Regal unverändert', () => {
    const b = lege(lege(regal(), 'A', 0, 10), 'G', 0, 14, 'liegend', 'A');
    const vorher = JSON.stringify(b);
    expect(stapelUmsortieren(b, 'o-G', 'runter', ctx).fehler).toBe('umsortieren');
    expect(JSON.stringify(b)).toBe(vorher);
  });

  it('AK-6 Entfernen: „Stapel“ alle, „Buch“ nur das Buch', () => {
    const s = ausRegalNehmen(stapelS(), 'o-B', 'stapel', ctx);
    expect(s.buchIds?.sort()).toEqual(['A', 'B']);
    expect(s.regal?.objekte).toHaveLength(0);
    const e = ausRegalNehmen(stapelS(), 'o-B', 'buch', ctx);
    expect(e.buchIds).toEqual(['B']);
    expect(e.regal?.objekte.map((o) => o.buchId)).toEqual(['A']);
  });
});

describe('Fixieren (REQ-143)', () => {
  const ctx = kontext({ A: [15, 22, 3], F: [15, 22, 3], D: [15, 22, 4], B: [15, 20, 2], Alpha: [15, 22, 3] });

  it('Umschalten', () => {
    const r = fixierenUmschalten(lege(regal(), 'A', 0, 10, 'ruecken'), 'o-A');
    expect(r.objekte[0].fixiert).toBe(true);
    expect(fixierenUmschalten(r, 'o-A').objekte[0].fixiert).toBe(false);
  });

  it('AK-2 nicht greifen', () => {
    const r = lege(regal(), 'A', 0, 10, 'ruecken', undefined, true);
    expect(greifenPruefen(r, 'o-A')).toBe('fixiert');
    expect(greifenPruefen(fixierenUmschalten(r, 'o-A'), 'o-A')).toBeNull();
  });

  it('AK-3 weicht nicht aus; ohne Fixierung Kette nach rechts', () => {
    const b = lege(lege(regal(), 'A', 0, 10, 'ruecken'), 'F', 0, 13, 'ruecken', undefined, true);
    const z = { brettId: b.bretter[0].id, mitteCm: 10, hoeheCm: 20 };
    expect(zielPlanen(b, greife('D', 'ruecken'), z, ctx).fehler).toBe('platz');
    const r = zielPlanen(fixierenUmschalten(b, 'o-F'), greife('D', 'ruecken'), z, ctx).regal!;
    expect([g(r, ctx, 'D').x, g(r, ctx, 'A').x, g(r, ctx, 'F').x]).toEqual([[8, 12], [12, 15], [15, 18]]);
  });

  it('AK-5 im Stapel: darunter nicht greifen, umsortieren, entfernen; Stapel nicht greifen', () => {
    const b = lege(lege(regal(), 'A', 0, 10), 'B', 0, 11, 'liegend', 'A', true);
    expect(greifenPruefen(b, 'o-A')).toBe('fixiert');
    expect(greifenPruefen(b, 'o-A', 'stapel')).toBe('fixiert');
    expect(stapelUmsortieren(b, 'o-A', 'hoch', ctx).fehler).toBe('fixiert');
    expect(ausRegalNehmen(b, 'o-A', 'buch', ctx).fehler).toBe('fixiert');
    expect(ausRegalNehmen(b, 'o-B', 'buch', ctx).regal?.objekte).toHaveLength(1);
  });

  it('AK-6 Lage eines fixierten Buches ändern, linke Kante bleibt', () => {
    const r = lageWechseln(lege(regal(), 'Alpha', 0, 10, 'ruecken', undefined, true), 'o-Alpha', 'cover', ctx).regal!;
    expect(g(r, ctx, 'Alpha').x).toEqual([10, 25]);
    expect(r.objekte[0].fixiert).toBe(true);
  });
});

describe('Bretter komplett (REQ-144)', () => {
  const ctx = kontext({ Alpha: [15, 22, 3], Beta: [15, 22, 3], Gamma: [15, 22, 4] });

  it('AK-1 Brett einfügen unter einem Brett', () => {
    const r0 = lege(regal(3), 'Gamma', 2, 5, 'ruecken');
    const r = brettEinfuegen(r0, r0.bretter[1].id, 'neu');
    expect(r.bretter.map((b) => b.id)).toEqual([r0.bretter[0].id, r0.bretter[1].id, 'neu', r0.bretter[2].id]);
    expect(r.objekte[0].brettId).toBe(r0.bretter[2].id);
  });

  it('AK-2/AK-6 ↑ ↓ tauschen, am Rand unverändert, gesperrte Nachbarn: Hinweis', () => {
    const r0 = regal(3);
    const hoch = brettVerschieben(r0, r0.bretter[1].id, 'hoch').regal!;
    expect(hoch.bretter.map((b) => b.id)).toEqual([r0.bretter[1].id, r0.bretter[0].id, r0.bretter[2].id]);
    expect(brettVerschieben(r0, r0.bretter[0].id, 'hoch').regal!.bretter).toEqual(r0.bretter);
    const gesperrt = brettSperren(r0, r0.bretter[0].id, true);
    expect(brettVerschieben(gesperrt, gesperrt.bretter[1].id, 'hoch').fehler).toBe('gesperrt');
    expect(brettVerschieben(gesperrt, gesperrt.bretter[0].id, 'runter').fehler).toBe('gesperrt');
  });

  it('AK-3 benennen, leerer Name entfernt', () => {
    const r0 = regal();
    const r = brettBenennen(r0, r0.bretter[0].id, '  Fantasy ');
    expect(r.bretter[0].name).toBe('Fantasy');
    expect(brettBenennen(r, r0.bretter[0].id, '   ').bretter[0].name).toBe('');
  });

  it('AK-4/AK-5 gesperrtes Brett: nichts ablegen, greifen, ändern, entfernen', () => {
    const r0 = lege(regal(), 'Beta', 0, 10, 'ruecken');
    const r = brettSperren(r0, r0.bretter[0].id, true);
    expect(zielPlanen(r, greife('Alpha', 'ruecken'), { brettId: r.bretter[0].id, mitteCm: 40, hoeheCm: 5 }, ctx).fehler).toBe('gesperrt');
    expect(greifenPruefen(r, 'o-Beta')).toBe('gesperrt');
    expect(lageWechseln(r, 'o-Beta', 'cover', ctx).fehler).toBe('gesperrt');
    expect(gestaltAnwenden(r, 'o-Beta', ctx).fehler).toBe('gesperrt');
    expect(ausRegalNehmen(r, 'o-Beta', 'buch', ctx).fehler).toBe('gesperrt');
    expect(brettEntfernbar(r, r.bretter[0].id)).toBe(false);
    expect(brettEntfernen(r, r.bretter[0].id)).toBe(r);
    expect(brettEntfernbar(r, r.bretter[1].id)).toBe(true);
  });

  it('gesperrtes Nachbarbrett weicht beim Ausweichen nicht aus', () => {
    const r0 = lege(lege(regal(), 'Alpha', 0, 10, 'ruecken'), 'Beta', 0, 13, 'ruecken');
    // Ziel auf Brett 1 nicht gesperrt: Kette wie gewohnt
    expect(zielPlanen(r0, greife('Gamma', 'ruecken'), { brettId: r0.bretter[0].id, mitteCm: 10, hoeheCm: 20 }, ctx).fehler).toBeUndefined();
  });

  it('AK-8 automatisches Platzieren überspringt gesperrte Bretter', () => {
    const r0 = regal(2);
    const r = automatischPlatzieren(brettSperren(r0, r0.bretter[1].id, true), ['Gamma'], ctx, () => 'neu');
    expect(r.regal.objekte[0]).toMatchObject({ brettId: r0.bretter[0].id, lage: 'ruecken' });
    expect(r.regal.objekte[0].xCm).toBeCloseTo(BB - 4, 6);
    const beide = brettSperren(brettSperren(r0, r0.bretter[0].id, true), r0.bretter[1].id, true);
    const r2 = automatischPlatzieren(beide, ['Gamma'], ctx, () => 'neu');
    expect(r2.regal.bretter).toHaveLength(3);
    expect(r2.regal.bretter[2].gesperrt).toBe(false);
    expect(r2.regal.objekte[0].brettId).toBe(r2.regal.bretter[2].id);
  });

  it('AK-9 „− Leere entfernen“: gesperrte bleiben, mindestens ein Brett', () => {
    const r0 = lege(lege(regal(4), 'Alpha', 0, 5, 'ruecken'), 'Beta', 2, 5, 'ruecken');
    const r1 = brettSperren(r0, r0.bretter[3].id, true);
    expect(leereEntfernbar(r1)).toBe(true);
    const r = leereEntfernen(r1);
    expect(r.bretter.map((b) => b.id)).toEqual([r0.bretter[0].id, r0.bretter[2].id, r0.bretter[3].id]);
    expect(leereEntfernbar(r)).toBe(false);
    const leer = leereEntfernen(regal(3));
    expect(leer.bretter).toHaveLength(1);
    expect(leereEntfernbar(leer)).toBe(false);
  });
});

describe('Lineal (REQ-142)', () => {
  it('AK-1 sichtbares Maß je Lage', () => {
    expect([linealFeld('ruecken', 'hoehe'), linealFeld('ruecken', 'breite')]).toEqual(['hoehe', 'dicke']);
    expect([linealFeld('schnitt', 'hoehe'), linealFeld('schnitt', 'breite')]).toEqual(['hoehe', 'dicke']);
    expect([linealFeld('cover', 'hoehe'), linealFeld('cover', 'breite')]).toEqual(['hoehe', 'breite']);
    expect([linealFeld('liegend', 'hoehe'), linealFeld('liegend', 'breite')]).toEqual(['dicke', 'hoehe']);
  });

  it('AK-2 Schritte von 0,1 cm, Bereich 0,1–60,0, Skala nach links = größer', () => {
    expect(linealWert(22, -44)).toBe(22.4);
    expect(linealWert(22, 44)).toBe(21.6);
    expect(linealWert(22, -5)).toBe(22);
    expect(linealWert(0.3, 1000)).toBe(0.1);
    expect(linealRunden(99)).toBe(60);
    expect(linealRunden(22.449)).toBe(22.4);
    const striche = linealStriche(22, 2.5);
    expect(striche.find((s) => s.mm === 220)).toMatchObject({ xPx: 0, art: 'cm' });
    expect(striche.find((s) => s.mm === 225)?.art).toBe('halb');
  });

  it('AK-5 breiter: rechte Nachbarn weichen aus; AK-6 zu hoch: Verstoß', () => {
    const r0 = lege(lege(regal(), 'Alpha', 0, 10, 'ruecken'), 'Beta', 0, 13, 'ruecken');
    const breiter = kontext({ Alpha: [15, 22, 3.5], Beta: [15, 22, 3] });
    const r = gestaltAnwenden(r0, 'o-Alpha', breiter).regal!;
    expect(g(r, breiter, 'Alpha').x).toEqual([10, 13.5]);
    expect(g(r, breiter, 'Beta').x).toEqual([13.5, 16.5]);
    expect(gestaltAnwenden(r0, 'o-Alpha', kontext({ Alpha: [15, 27.1, 3], Beta: [15, 22, 3] })).fehler).toBe('hoehe');
    expect(gestaltAnwenden(r0, 'o-Alpha', kontext({ Alpha: [15, 27, 3], Beta: [15, 22, 3] })).fehler).toBeUndefined();
  });

  it('Lineal verschiebt nie andere Objekte (Entscheidung Scrum Master): Nachbar im Weg → „masse“', () => {
    const r0 = lege(lege(regal(), 'Alpha', 0, 10, 'ruecken'), 'Beta', 0, 13, 'ruecken');
    const vorher = JSON.stringify(r0);
    expect(massePruefenOhneVerschieben(r0, 'o-Alpha', kontext({ Alpha: [15, 22, 3.5], Beta: [15, 22, 3] }))).toBe('masse');
    expect(massePruefenOhneVerschieben(r0, 'o-Alpha', kontext({ Alpha: [15, 27.1, 3], Beta: [15, 22, 3] }))).toBe('masse');
    expect(massePruefenOhneVerschieben(r0, 'o-Alpha', kontext({ Alpha: [15, 27, 3], Beta: [15, 22, 3] }))).toBeNull();
    expect(massePruefenOhneVerschieben(brettSperren(r0, r0.bretter[0].id, true), 'o-Alpha', kontext({}))).toBe('gesperrt');
    expect(JSON.stringify(r0)).toBe(vorher);
    // Unterlage schmaler: aufliegendes Buch läge nicht mehr sicher auf
    const s = lege(lege(regal(), 'A', 0, 10), 'B', 0, 11, 'liegend', 'A');
    expect(massePruefenOhneVerschieben(s, 'o-A', kontext({ A: [15, 14, 3], B: [15, 20, 2] }))).toBe('masse');
  });

  it('nur das geänderte Maß wird hinterlegt; „✕“ stellt auch „nicht hinterlegt“ wieder her', () => {
    const tb: Buch = { id: 'x', titel: 'Taschenbuch', status: 'ungelesen' };
    const neu = buchMitMass(tb, 'hoehe', 22.4);
    expect(neu).toMatchObject({ hoeheMm: 224 });
    expect(neu.breiteMm).toBeUndefined();
    const zurueck = masseWieVorher(neu, tb);
    expect('hoeheMm' in zurueck).toBe(false);
    expect(masseGleich(zurueck, tb)).toBe(true);
    expect(masseGleich(neu, tb)).toBe(false);
  });
});
