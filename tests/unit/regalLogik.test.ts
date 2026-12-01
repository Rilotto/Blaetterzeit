import { describe, expect, it } from 'vitest';
import { nichtAusgestellt, regalAusDaten, standardRegal, type Lage, type Regal } from '@/domain/regal';
import { regalBuchMasseCm } from '@/bibliothek/buchMasse';
import {
  BRETTABSTAND_MIN_CM,
  HINWEISE,
  MASSSTAB_DP_JE_CM,
  brettbreiteCm,
  dp,
  hoehengrenzeCm,
  luftspaltCm,
} from '@/bibliothek/konstanten';
import {
  automatischPlatzieren,
  brettabstandSetzen,
  brettEntfernen,
  brettHinzufuegen,
  geometrie,
  lageWechseln,
  mindestBrettabstand,
  objektEntfernen,
  platzRechts,
  pruefen,
  regaleGleich,
  sichtbareMasse,
  zielPlanen,
  type BuchMasseCm,
  type RegalKontext,
} from '@/bibliothek/logik';

const BB = brettbreiteCm(412);
/** Bücher mit Breite × Höhe × Dicke in cm. */
function kontext(masse: Record<string, [number, number, number]>, bb = BB): RegalKontext {
  return {
    brettbreiteCm: bb,
    masse: (id) => {
      const [breite, hoehe, dicke] = masse[id] ?? [12, 19, 3];
      return { breite, hoehe, dicke } satisfies BuchMasseCm;
    },
  };
}
let n = 0;
function regal(bretter = 2, abstand = 30): Regal {
  const r = standardRegal('lib', () => `id${n++}`);
  while (r.bretter.length < bretter) r.bretter.push({ id: `b${r.bretter.length}`, name: '', gesperrt: false });
  r.einstellungen.brettabstandCm = abstand;
  return r;
}
function stelle(r: Regal, buchId: string, brett: number, x: number, lage: Lage = 'ruecken') {
  r.objekte.push({ id: `o-${buchId}`, art: 'buch', buchId, brettId: r.bretter[brett].id, xCm: x, lage, liegtAuf: null, fixiert: false });
  return r;
}
const bereich = (r: Regal, ctx: RegalKontext, buchId: string) => {
  const o = r.objekte.find((q) => q.buchId === buchId)!;
  const g = geometrie(r, ctx.masse).get(o.id)!;
  return [Number(g.x.toFixed(3)), Number((g.x + g.w).toFixed(3))];
};
const ohne = (r: Regal, buchId: string) => objektEntfernen(r, r.objekte.find((o) => o.buchId === buchId)!.id);
const greife = (buchId: string, lage: Lage = 'ruecken') => ({ objektId: `o-${buchId}`, buchId, lage });

describe('Zentrale Werte (REQ-136 AK-6, REQ-131 AK-4/AK-5)', () => {
  it('Maßstab, Luftspalt, Höhengrenze', () => {
    expect(MASSSTAB_DP_JE_CM).toBe(5.9);
    expect(luftspaltCm(30)).toBeCloseTo(3);
    expect(luftspaltCm(12)).toBe(1.5);
    expect([30, 20, 15, 12].map((a) => Number(hoehengrenzeCm(a).toFixed(2)))).toEqual([27, 18, 13.5, 10.5]);
  });
  it('Brettbreite und Maßstab', () => {
    expect(brettbreiteCm(412)).toBeCloseTo(64.4, 1);
    expect(brettbreiteCm(360)).toBeCloseTo(55.6, 1);
    expect(dp(30)).toBeCloseTo(177);
    expect(dp(14.2)).toBeCloseTo(83.8, 0);
    expect(dp(22.7)).toBeCloseTo(133.9, 0);
  });
  it('Hinweistexte wörtlich', () => {
    expect(HINWEISE.rand).toBe('Das Buch passt hier nicht aufs Brett');
    expect(HINWEISE.hoehe).toBe('Regalabstand für dieses Buch zu gering');
    expect(HINWEISE.platz).toBe('Auf diesem Brett ist nicht genug Platz');
    expect(HINWEISE.min).toBe('Kleiner geht nicht – das höchste Buch braucht den Platz');
  });
});

describe('Lagen und Maße (REQ-131 AK-7/AK-9)', () => {
  const m = { breite: 15, hoehe: 22, dicke: 3 };
  it('sichtbare Maße je Lage', () => {
    expect(sichtbareMasse(m, 'ruecken')).toEqual({ w: 3, h: 22 });
    expect(sichtbareMasse(m, 'cover')).toEqual({ w: 15, h: 22 });
    expect(sichtbareMasse(m, 'schnitt')).toEqual({ w: 3, h: 22 });
    expect(sichtbareMasse(m, 'liegend')).toEqual({ w: 22, h: 3 });
  });
  it('Standardmaße: Hardcover, Hörbuch im Taschenbuchformat', () => {
    expect(regalBuchMasseCm({ format: 'print', unterformat: 'hardcover' })).toMatchObject({ breite: 14.8, hoehe: 21 });
    expect(regalBuchMasseCm({ format: 'hoerbuch', breiteMm: 300, hoeheMm: 300 })).toMatchObject({ breite: 12, hoehe: 19 });
    expect(regalBuchMasseCm({ breiteMm: 142, hoeheMm: 227, dickeMm: 26 })).toEqual({ breite: 14.2, hoehe: 22.7, dicke: 2.6 });
  });
});

describe('Ziehen: Zielplatz und Ausweichen (REQ-135)', () => {
  it('AK-3 freie Position auf leerem Brett', () => {
    const ctx = kontext({ alpha: [15, 22, 3] });
    const r = stelle(regal(), 'alpha', 1, 5);
    const e = zielPlanen(ohne(r, 'alpha'), greife('alpha'), { brettId: r.bretter[0].id, mitteCm: 20 }, ctx);
    expect(bereich(e.regal!, ctx, 'alpha')).toEqual([18.5, 21.5]);
  });
  it('AK-4 Nachbarn weichen als Kette aus', () => {
    const ctx = kontext({ a: [12, 19, 3], b: [12, 19, 3], c: [12, 19, 3], d: [12, 19, 4] });
    const r = stelle(stelle(stelle(stelle(regal(), 'a', 0, 10), 'b', 0, 13), 'c', 0, 16), 'd', 1, 0);
    const e = zielPlanen(ohne(r, 'd'), greife('d'), { brettId: r.bretter[0].id, mitteCm: 16 }, ctx);
    expect(['a', 'b', 'd', 'c'].map((id) => bereich(e.regal!, ctx, id))).toEqual([
      [8, 11],
      [11, 14],
      [14, 18],
      [18, 21],
    ]);
    // AK-5: anderer Zielplatz → Nachbarn wieder am alten Platz (Basis unverändert)
    const e2 = zielPlanen(ohne(r, 'd'), greife('d'), { brettId: r.bretter[0].id, mitteCm: 40 }, ctx);
    expect(['a', 'b', 'c'].map((id) => bereich(e2.regal!, ctx, id))).toEqual([
      [10, 13],
      [13, 16],
      [16, 19],
    ]);
  });
  it('AK-6 kein Platz: Fehler „platz“, Regal unverändert', () => {
    const ctx = kontext({ voll: [12, 19, BB - 2], d: [12, 19, 4] });
    const r = stelle(stelle(regal(), 'voll', 0, 1), 'd', 1, 0);
    expect(zielPlanen(ohne(r, 'd'), greife('d'), { brettId: r.bretter[0].id, mitteCm: BB / 2 }, ctx)).toEqual({ fehler: 'platz' });
  });
  it('AK-9 Lage bleibt beim Ziehen', () => {
    const ctx = kontext({ alpha: [15, 22, 3] });
    const r = stelle(regal(), 'alpha', 0, 0, 'cover');
    const e = zielPlanen(ohne(r, 'alpha'), greife('alpha', 'cover'), { brettId: r.bretter[1].id, mitteCm: 30 }, ctx);
    expect(e.regal!.objekte[0]).toMatchObject({ lage: 'cover', brettId: r.bretter[1].id, xCm: 22.5 });
  });
});

describe('Platzregeln (REQ-136)', () => {
  it('AK-1 Rand', () => {
    const ctx = kontext({ alpha: [12, 19, 4] });
    const r = stelle(regal(), 'alpha', 1, 0);
    expect(zielPlanen(ohne(r, 'alpha'), greife('alpha'), { brettId: r.bretter[0].id, mitteCm: 1 }, ctx).fehler).toBe('rand');
    expect(bereich(zielPlanen(ohne(r, 'alpha'), greife('alpha'), { brettId: r.bretter[0].id, mitteCm: 2 }, ctx).regal!, ctx, 'alpha')).toEqual([0, 4]);
  });
  it('AK-2/AK-3 Höhengrenze', () => {
    const ctx = kontext({ hoch: [12, 27.5, 3], genau: [12, 27, 3], klein: [10, 10.5, 2], kleinplus: [10, 10.6, 2] });
    const r = regal();
    const z = (id: string, rr = r) => zielPlanen(rr, greife(id), { brettId: rr.bretter[0].id, mitteCm: 30 }, ctx);
    expect(z('hoch').fehler).toBe('hoehe');
    expect(z('genau').regal).toBeDefined();
    const r12 = regal(2, 12);
    expect(z('klein', r12).regal).toBeDefined();
    expect(z('kleinplus', r12).fehler).toBe('hoehe');
  });
  it('AK-4 keine Überschneidung, Berühren erlaubt', () => {
    const ctx = kontext({ a: [12, 19, 30], b: [12, 19, 30], c: [12, 19, 4], c44: [12, 19, 4.4], c45: [12, 19, 4.5] });
    const r = stelle(stelle(regal(), 'a', 0, 0), 'b', 0, 34.4);
    const z = (id: string) => zielPlanen(r, greife(id), { brettId: r.bretter[0].id, mitteCm: 32.2 }, kontext({ a: [12, 19, 30], b: [12, 19, 30], c: [12, 19, 4], c44: [12, 19, 4.4], c45: [12, 19, 4.5] }, 64.4));
    expect(bereich(z('c').regal!, ctx, 'c')).toEqual([30.2, 34.2]);
    expect(z('c44').regal).toBeDefined();
    expect(z('c45').fehler).toBe('platz');
  });
  it('AK-5 Reihenfolge: Rand vor Höhe', () => {
    const ctx = kontext({ riese: [12, 28, 4] });
    const r = regal();
    expect(zielPlanen(r, greife('riese'), { brettId: r.bretter[0].id, mitteCm: 0 }, ctx).fehler).toBe('rand');
  });
  it('prüft nur geänderte Objekte, wenn angegeben', () => {
    const ctx = kontext({ alt: [12, 19, 3] }, 10);
    const r = stelle(regal(), 'alt', 0, 9);
    expect(pruefen(r, ctx)).toBe('rand');
    expect(pruefen(r, ctx, new Set())).toBeNull();
  });
});

describe('Automatisch platzieren (REQ-137)', () => {
  it('AK-4 ganz rechts auf dem untersten Brett, weitere links daneben', () => {
    const ctx = kontext({ alpha: [12, 19, 3], gamma: [12, 19, 4], delta: [12, 19, 2] }, 64.4);
    const r = stelle(regal(), 'alpha', 1, 0);
    const e = automatischPlatzieren(r, ['gamma', 'delta'], ctx);
    expect(bereich(e.regal, ctx, 'gamma')).toEqual([60.4, 64.4]);
    expect(bereich(e.regal, ctx, 'delta')).toEqual([58.4, 60.4]);
    expect(e.platziert).toEqual(['gamma', 'delta']);
    expect(e.regal.objekte.every((o) => o.lage === 'ruecken' && o.brettId === r.bretter[1].id)).toBe(true);
  });
  it('AK-5 unterstes Brett voll → neues Brett', () => {
    const ctx = kontext({ voll: [12, 19, 63.4], gamma: [12, 19, 4] }, 64.4);
    const r = stelle(regal(), 'voll', 1, 0);
    const e = automatischPlatzieren(r, ['gamma'], ctx, () => 'neu');
    expect(e.regal.bretter).toHaveLength(3);
    expect(e.neueBretter).toEqual(['neu']);
    expect(bereich(e.regal, ctx, 'gamma')).toEqual([60.4, 64.4]);
  });
  it('AK-6 zu hoch → nicht ausgestellt, kein Brett', () => {
    const ctx = kontext({ riese: [12, 28, 4] });
    const e = automatischPlatzieren(regal(), ['riese'], ctx);
    expect(e.zuHoch).toEqual(['riese']);
    expect(e.regal.objekte).toEqual([]);
    expect(e.regal.bretter).toHaveLength(2);
  });
  it('platzRechts findet Lücken von rechts', () => {
    const ctx = kontext({ a: [12, 19, 10] }, 30);
    const r = stelle(regal(), 'a', 0, 18);
    expect(platzRechts(r, r.bretter[0].id, 5, 19, ctx)).toBeCloseTo(13);
    expect(platzRechts(r, r.bretter[0].id, 19, 19, ctx)).toBeNull();
  });
});

describe('Lagewechsel (REQ-138)', () => {
  const ctx = kontext({ alpha: [15, 22, 3], beta: [12, 19, 3] }, 64.4);
  it('AK-2 Cover vorn: linke Kante bleibt, rechter Nachbar weicht aus', () => {
    const r = stelle(stelle(regal(), 'alpha', 0, 10), 'beta', 0, 13);
    const e = lageWechseln(r, 'o-alpha', 'cover', ctx);
    expect(bereich(e.regal!, ctx, 'alpha')).toEqual([10, 25]);
    expect(bereich(e.regal!, ctx, 'beta')).toEqual([25, 28]);
  });
  it('AK-3 liegend', () => {
    const e = lageWechseln(stelle(regal(), 'alpha', 0, 10), 'o-alpha', 'liegend', ctx);
    expect(bereich(e.regal!, ctx, 'alpha')).toEqual([10, 32]);
  });
  it('AK-4 nicht möglich: Rand', () => {
    expect(lageWechseln(stelle(regal(), 'alpha', 0, 60), 'o-alpha', 'cover', ctx)).toEqual({ fehler: 'rand' });
  });
});

describe('Bretter und Brettabstand (REQ-139)', () => {
  const ctx = kontext({ h235: [12, 23.5, 3], h20: [12, 20, 3], h10: [12, 10, 3], alpha: [15, 22, 3] });
  it('AK-5 Mindestwert', () => {
    expect(mindestBrettabstand(stelle(regal(), 'h235', 0, 0), ctx.masse)).toBe(26.5);
    expect(mindestBrettabstand(stelle(regal(), 'h10', 0, 0), ctx.masse)).toBe(15);
    expect(mindestBrettabstand(regal(), ctx.masse)).toBe(BRETTABSTAND_MIN_CM);
    const e = brettabstandSetzen(stelle(regal(), 'h235', 0, 0), 15, ctx.masse);
    expect(e.begrenzt).toBe(true);
    expect(e.regal.einstellungen.brettabstandCm).toBe(26.5);
  });
  it('AK-4 Regler auf 35', () => {
    const e = brettabstandSetzen(stelle(regal(), 'h20', 0, 0), 35, ctx.masse);
    expect(e).toMatchObject({ begrenzt: false, regal: { einstellungen: { brettabstandCm: 35 } } });
  });
  it('AK-6 liegende Bücher zählen mit sichtbarer Höhe', () => {
    expect(mindestBrettabstand(stelle(regal(), 'alpha', 0, 0, 'liegend'), ctx.masse)).toBe(15);
  });
  it('AK-2/AK-3 Brett hinzufügen und entfernen', () => {
    let r = brettHinzufuegen(regal(), 'b3');
    r = stelle(stelle(stelle(r, 'a', 1, 0), 'b', 1, 5), 'g', 2, 7);
    const e = brettEntfernen(r, r.bretter[1].id);
    expect(e.bretter).toHaveLength(2);
    expect(e.objekte.map((o) => [o.buchId, e.bretter.findIndex((b) => b.id === o.brettId), o.xCm])).toEqual([['g', 1, 7]]);
    expect(nichtAusgestellt(['a', 'b', 'g'], e)).toEqual(['a', 'b']);
    const eins = brettEntfernen(e, e.bretter[0].id);
    expect(brettEntfernen(eins, eins.bretter[0].id).bretter).toHaveLength(1);
  });
});

describe('Änderungserkennung und Daten (REQ-134 AK-9, REQ-132)', () => {
  it('Zurück an den Ausgangsplatz ist keine Änderung', () => {
    const a = stelle(regal(), 'x', 0, 10);
    const b = { ...a, objekte: a.objekte.map((o) => ({ ...o, id: 'anders', xCm: 10.000001 })) };
    expect(regaleGleich(a, b)).toBe(true);
    expect(regaleGleich(a, { ...a, objekte: a.objekte.map((o) => ({ ...o, xCm: 11 })) })).toBe(false);
  });
  it('regalAusDaten verwirft doppelte Bücher und Objekte auf unbekannten Brettern', () => {
    const r = stelle(stelle(regal(), 'x', 0, 0), 'x', 1, 5);
    r.objekte.push({ ...r.objekte[0], id: 'y', buchId: 'y', brettId: 'gibtsnicht' });
    expect(regalAusDaten(r)!.objekte.map((o) => o.buchId)).toEqual(['x']);
  });
});
