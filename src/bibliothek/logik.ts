/**
 * Reine Logik des Ausstellungsregals (REQ-131, REQ-135 bis REQ-139), ohne UI und Speicher. Alle Längen in cm,
 * x vom linken Brettende, y vom Brett nach oben. Vorlage: Prototyp „Blätterzeit Bibliothek“
 * (geo/check/floorPlace/plan/removeOne/slotRight/autoPlace/minSpacing).
 */
import { neuesBrett, type Lage, type Regal, type RegalObjekt } from '@/domain/regal';
import {
  BRETTABSTAND_MAX_CM,
  BRETTABSTAND_MIN_CM,
  BRETTABSTAND_SCHRITT_CM,
  EPS,
  POSITION_TOLERANZ_CM,
  hoehengrenzeCm,
} from './konstanten';

/** Maße eines Buches in cm (Breite × Höhe × Dicke). */
export interface BuchMasseCm {
  breite: number;
  hoehe: number;
  dicke: number;
}

export type MasseVon = (buchId: string) => BuchMasseCm;

/** Was die Platzregeln brauchen: Brettbreite und die Maße jedes Buches. */
export interface RegalKontext {
  brettbreiteCm: number;
  masse: MasseVon;
}

export interface Rechteck {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Verstoß gegen die Platzregeln, in der Reihenfolge der Hinweise (REQ-136). */
export type PlatzFehler = 'rand' | 'hoehe' | 'platz';
export const FEHLER_REIHENFOLGE: readonly PlatzFehler[] = ['rand', 'hoehe', 'platz'];

export type Ergebnis = { regal: Regal; fehler?: undefined } | { regal?: undefined; fehler: PlatzFehler };

/** Sichtbare Breite × Höhe je Lage (REQ-131): Rücken/Schnitt = Dicke × Höhe, Cover = Breite × Höhe, liegend = Höhe × Dicke. */
export function sichtbareMasse(m: BuchMasseCm, lage: Lage): { w: number; h: number } {
  if (lage === 'cover') return { w: m.breite, h: m.hoehe };
  if (lage === 'liegend') return { w: m.hoehe, h: m.dicke };
  return { w: m.dicke, h: m.hoehe };
}

/** Rechteck jedes Objekts (y aus „liegt auf“, Teil B). */
export function geometrie(regal: Pick<Regal, 'objekte'>, masse: MasseVon): Map<string, Rechteck> {
  const g = new Map<string, Rechteck>();
  const nachId = new Map(regal.objekte.map((o) => [o.id, o]));
  const rechne = (o: RegalObjekt, tiefe = 0): Rechteck => {
    const fertig = g.get(o.id);
    if (fertig) return fertig;
    const { w, h } = sichtbareMasse(masse(o.buchId), o.lage);
    let y = 0;
    const unter = o.liegtAuf ? nachId.get(o.liegtAuf) : undefined;
    if (unter && tiefe < 50) {
      const r = rechne(unter, tiefe + 1);
      y = r.y + r.h;
    }
    const r = { x: o.xCm, y, w, h };
    g.set(o.id, r);
    return r;
  };
  regal.objekte.forEach((o) => rechne(o));
  return g;
}

const ueberlappt = (a: Rechteck, b: Rechteck): boolean =>
  Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 1e-3 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1e-3;

/**
 * Platzregeln (REQ-136): kein Überstand, Höhengrenze, keine Überschneidung (2D-Rechtecke, Berühren erlaubt).
 * Mit `nur` werden nur diese Objekte (und Überschneidungen mit ihnen) geprüft. Liefert den ersten Verstoß in der
 * Reihenfolge Rand → Höhe → Platz oder null.
 */
export function pruefen(regal: Regal, ctx: RegalKontext, nur?: ReadonlySet<string>): PlatzFehler | null {
  const g = geometrie(regal, ctx.masse);
  const grenze = hoehengrenzeCm(regal.einstellungen.brettabstandCm);
  const zuPruefen = regal.objekte.filter((o) => !nur || nur.has(o.id));
  for (const o of zuPruefen) {
    const r = g.get(o.id)!;
    if (r.x < -EPS || r.x + r.w > ctx.brettbreiteCm + EPS) return 'rand';
  }
  for (const o of zuPruefen) {
    const r = g.get(o.id)!;
    if (r.y + r.h > grenze + EPS) return 'hoehe';
  }
  const alle = regal.objekte;
  for (let i = 0; i < alle.length; i++)
    for (let j = i + 1; j < alle.length; j++) {
      const a = alle[i];
      const b = alle[j];
      if (a.brettId !== b.brettId) continue;
      if (nur && !nur.has(a.id) && !nur.has(b.id)) continue;
      if (ueberlappt(g.get(a.id)!, g.get(b.id)!)) return 'platz';
    }
  return null;
}

const kopie = (r: Regal): Regal => ({
  listeId: r.listeId,
  einstellungen: { ...r.einstellungen },
  bretter: r.bretter.map((b) => ({ ...b })),
  objekte: r.objekte.map((o) => ({ ...o })),
});

/** Objekt samt allem, was darauf liegt (Stapel, Teil B). */
function kette(regal: Regal, id: string): string[] {
  const ids: string[] = [];
  let o = regal.objekte.find((q) => q.id === id);
  while (o && ids.length < 100) {
    ids.push(o.id);
    const oid = o.id;
    o = regal.objekte.find((q) => q.liegtAuf === oid);
  }
  return ids;
}

/** Einheiten auf einem Brett: direkt aufliegende Objekte mit ihrem Stapel, mit linker und rechter Kante. */
function einheiten(regal: Regal, brettId: string, ohne: ReadonlySet<string>, masse: MasseVon) {
  const g = geometrie(regal, masse);
  return regal.objekte
    .filter((o) => o.brettId === brettId && !o.liegtAuf && !ohne.has(o.id))
    .map((o) => {
      const ids = kette(regal, o.id);
      const rs = ids.map((i) => g.get(i)!);
      return { id: o.id, ids, l: Math.min(...rs.map((r) => r.x)), r: Math.max(...rs.map((r) => r.x + r.w)) };
    });
}

function verschieben(regal: Regal, ids: readonly string[], dx: number) {
  for (const id of ids) {
    const o = regal.objekte.find((q) => q.id === id);
    if (o) o.xCm += dx;
  }
}

export type Seite = 'links' | 'rechts';

/**
 * Stellt neue Objekte auf ein Brett; überschneidende Nachbarn weichen bündig aus, notfalls als Kette bis zum
 * Brettende (REQ-135). Ohne `teilung` rückt ein Nachbar, dessen Mitte links von der Mitte der neuen Objekte liegt,
 * nach links, sonst nach rechts. Reicht der Platz nicht: Fehler „platz“ (bzw. der Verstoß der neuen Objekte selbst).
 */
export function ablegen(
  basis: Regal,
  neue: readonly RegalObjekt[],
  brettId: string,
  ctx: RegalKontext,
  teilung?: (einheit: { l: number; r: number }) => Seite,
): Ergebnis {
  const l = kopie(basis);
  const neueIds = new Set(neue.map((o) => o.id));
  l.objekte = l.objekte.filter((o) => !neueIds.has(o.id));
  l.objekte.push(...neue.map((o) => ({ ...o, brettId })));
  const eigen = pruefen(l, ctx, neueIds);
  if (eigen === null) return { regal: l };
  if (eigen !== 'platz') return { fehler: eigen };
  const g = geometrie(l, ctx.masse);
  const rs = [...neueIds].map((id) => g.get(id)!);
  const links0 = Math.min(...rs.map((r) => r.x));
  const rechts0 = Math.max(...rs.map((r) => r.x + r.w));
  const mitte = (links0 + rechts0) / 2;
  const seite = teilung ?? ((u: { l: number; r: number }) => ((u.l + u.r) / 2 < mitte ? 'links' : 'rechts'));
  const us = einheiten(l, brettId, neueIds, ctx.masse);
  const bewegt = new Set<string>(neueIds);
  let c = rechts0;
  for (const u of us.filter((u) => seite(u) === 'rechts').sort((a, b) => a.l - b.l)) {
    if (u.l < c - EPS) {
      const dx = c - u.l;
      verschieben(l, u.ids, dx);
      u.ids.forEach((i) => bewegt.add(i));
      u.l += dx;
      u.r += dx;
    }
    c = Math.max(c, u.r);
  }
  c = links0;
  for (const u of us.filter((u) => seite(u) === 'links').sort((a, b) => b.r - a.r)) {
    if (u.r > c + EPS) {
      const dx = c - u.r;
      verschieben(l, u.ids, dx);
      u.ids.forEach((i) => bewegt.add(i));
      u.l += dx;
      u.r += dx;
    }
    c = Math.min(c, u.l);
  }
  return pruefen(l, ctx, bewegt) === null ? { regal: l } : { fehler: 'platz' };
}

/** Nimmt ein Objekt aus dem Regal; was darauf lag, liegt danach auf dessen Unterlage (Teil B) bzw. dem Brett. */
export function objektEntfernen(regal: Regal, objektId: string): Regal {
  const o = regal.objekte.find((q) => q.id === objektId);
  if (!o) return regal;
  return {
    ...regal,
    objekte: regal.objekte.filter((q) => q.id !== objektId).map((q) => (q.liegtAuf === objektId ? { ...q, liegtAuf: o.liegtAuf } : q)),
  };
}

/** Das gegriffene Buch (aus dem Regal oder aus der Bücherauswahl). */
export interface Gegriffen {
  objektId: string;
  buchId: string;
  lage: Lage;
}

/** Zielplatz beim Ziehen: Brett und Mitte des Buches in cm vom linken Brettende. */
export interface Ziel {
  brettId: string;
  mitteCm: number;
}

/**
 * Zielplatz beim Ziehen (REQ-135, REQ-136): unten bündig, waagerecht mittig unter dem Buch. `basis` ist das Regal
 * ohne das gegriffene Buch. Ergebnis: neues Regal mit ausgewichenen Nachbarn oder der Verstoß.
 */
export function zielPlanen(basis: Regal, gegriffen: Gegriffen, ziel: Ziel, ctx: RegalKontext): Ergebnis {
  if (!basis.bretter.some((b) => b.id === ziel.brettId)) return { fehler: 'platz' };
  const { w, h } = sichtbareMasse(ctx.masse(gegriffen.buchId), gegriffen.lage);
  const x = ziel.mitteCm - w / 2;
  if (x < -EPS || x + w > ctx.brettbreiteCm + EPS) return { fehler: 'rand' };
  if (h > hoehengrenzeCm(basis.einstellungen.brettabstandCm) + EPS) return { fehler: 'hoehe' };
  const obj: RegalObjekt = {
    id: gegriffen.objektId,
    art: 'buch',
    buchId: gegriffen.buchId,
    brettId: ziel.brettId,
    xCm: x,
    lage: gegriffen.lage,
    liegtAuf: null,
    fixiert: false,
  };
  return ablegen(basis, [obj], ziel.brettId, ctx);
}

/**
 * Rechtester freier Platz auf einem Brett für ein Rechteck w × h: bündig am rechten Brettende bzw. bündig links
 * neben dem nächsten Buch (REQ-137). null = passt nicht.
 */
export function platzRechts(regal: Regal, brettId: string, w: number, h: number, ctx: RegalKontext): number | null {
  if (w > ctx.brettbreiteCm + EPS) return null;
  const g = geometrie(regal, ctx.masse);
  const rs = regal.objekte.filter((o) => o.brettId === brettId).map((o) => g.get(o.id)!).filter((r) => r.y < h);
  let x = ctx.brettbreiteCm - w;
  let bewegt = true;
  while (bewegt && x >= -EPS) {
    bewegt = false;
    for (const r of rs)
      if (r.x < x + w - EPS && r.x + r.w > x + EPS) {
        x = r.x - w;
        bewegt = true;
      }
  }
  return x >= -EPS ? Math.max(0, x) : null;
}

export interface AutoPlatzierung {
  regal: Regal;
  /** Buch-IDs, die ausgestellt wurden (für den Leuchtrahmen). */
  platziert: string[];
  /** Zu hoch für den Brettabstand: in der Liste, aber nicht ausgestellt (Hinweis „hoehe“). */
  zuHoch: string[];
  /** Breiter als ein Brett: nicht ausgestellt (Hinweis „rand“). */
  zuBreit: string[];
  /** IDs neu angelegter Bretter. */
  neueBretter: string[];
}

/**
 * Automatisches Platzieren (REQ-137): je Buch mit Rücken vorn auf das unterste nicht gesperrte Brett an den
 * rechtesten freien Platz; weitere links daneben. Passt es nicht, kommt darunter ein neues Brett dazu.
 * Zu hohe Bücher werden nicht ausgestellt (ohne neues Brett). Bücher, die schon im Regal stehen, bleiben unverändert.
 */
export function automatischPlatzieren(
  regal: Regal,
  buchIds: readonly string[],
  ctx: RegalKontext,
  neueId: () => string = () => crypto.randomUUID(),
): AutoPlatzierung {
  const l = kopie(regal);
  const ergebnis: AutoPlatzierung = { regal: l, platziert: [], zuHoch: [], zuBreit: [], neueBretter: [] };
  const grenze = hoehengrenzeCm(l.einstellungen.brettabstandCm);
  for (const buchId of buchIds) {
    if (l.objekte.some((o) => o.buchId === buchId)) continue;
    const { w, h } = sichtbareMasse(ctx.masse(buchId), 'ruecken');
    if (h > grenze + EPS) {
      ergebnis.zuHoch.push(buchId);
      continue;
    }
    if (w > ctx.brettbreiteCm + EPS) {
      ergebnis.zuBreit.push(buchId);
      continue;
    }
    let brett = [...l.bretter].reverse().find((b) => !b.gesperrt);
    let x = brett ? platzRechts(l, brett.id, w, h, ctx) : null;
    if (!brett || x === null) {
      brett = neuesBrett(neueId());
      l.bretter.push(brett);
      ergebnis.neueBretter.push(brett.id);
      x = platzRechts(l, brett.id, w, h, ctx) ?? 0;
    }
    l.objekte.push({ id: neueId(), art: 'buch', buchId, brettId: brett.id, xCm: x, lage: 'ruecken', liegtAuf: null, fixiert: false });
    ergebnis.platziert.push(buchId);
  }
  return ergebnis;
}

/**
 * Lagewechsel (REQ-138): Die linke Kante bleibt, wird das Buch breiter, weichen rechte Nachbarn nach rechts aus.
 * Nicht möglich → Verstoß, Regal unverändert.
 */
export function lageWechseln(regal: Regal, objektId: string, lage: Lage, ctx: RegalKontext): Ergebnis {
  const o = regal.objekte.find((q) => q.id === objektId);
  if (!o) return { fehler: 'platz' };
  if (o.lage === lage) return { regal };
  const { w, h } = sichtbareMasse(ctx.masse(o.buchId), lage);
  if (o.xCm < -EPS || o.xCm + w > ctx.brettbreiteCm + EPS) return { fehler: 'rand' };
  if (h > hoehengrenzeCm(regal.einstellungen.brettabstandCm) + EPS) return { fehler: 'hoehe' };
  const basis = { ...regal, objekte: regal.objekte.filter((q) => q.id !== objektId) };
  return ablegen(basis, [{ ...o, lage }], o.brettId, ctx, (u) => (u.l >= o.xCm - EPS ? 'rechts' : 'links'));
}

/** Höchste sichtbare Oberkante aller ausgestellten Objekte in cm (0 ohne Objekte). */
export function hoechsteOberkante(regal: Regal, masse: MasseVon): number {
  const g = geometrie(regal, masse);
  return Math.max(0, ...[...g.values()].map((r) => r.y + r.h));
}

/**
 * Mindest-Brettabstand (REQ-139): kleinster Reglerwert (15–45 cm, 0,5er-Schritte), bei dem jedes ausgestellte
 * Objekt höchstens die Höhengrenze erreicht. Ohne ausgestellte Bücher 15 cm. 23,5 cm hoch → 26,5 cm.
 */
export function mindestBrettabstand(regal: Regal, masse: MasseVon): number {
  const oben = hoechsteOberkante(regal, masse);
  for (let v = BRETTABSTAND_MIN_CM; v <= BRETTABSTAND_MAX_CM + EPS; v += BRETTABSTAND_SCHRITT_CM) {
    const wert = Math.round(v / BRETTABSTAND_SCHRITT_CM) * BRETTABSTAND_SCHRITT_CM;
    if (hoehengrenzeCm(wert) >= oben - EPS) return wert;
  }
  return BRETTABSTAND_MAX_CM;
}

/**
 * Regler „Brettabstand“ (REQ-139): Wert auf Schrittweite und Bereich runden, nach unten beim Mindestwert stoppen.
 * `begrenzt` = der Wunsch lag unter dem Mindestwert (Hinweis „min“).
 */
export function brettabstandSetzen(regal: Regal, wunschCm: number, masse: MasseVon): { regal: Regal; begrenzt: boolean } {
  const min = mindestBrettabstand(regal, masse);
  const gerundet = Math.min(BRETTABSTAND_MAX_CM, Math.max(BRETTABSTAND_MIN_CM, Math.round(wunschCm / BRETTABSTAND_SCHRITT_CM) * BRETTABSTAND_SCHRITT_CM));
  const begrenzt = gerundet < min - EPS;
  const wert = Math.max(min, gerundet);
  return { regal: { ...regal, einstellungen: { ...regal.einstellungen, brettabstandCm: wert } }, begrenzt };
}

/** Neues leeres Brett unter dem untersten (REQ-139, „+“-Brett). */
export function brettHinzufuegen(regal: Regal, id: string = crypto.randomUUID()): Regal {
  return { ...regal, bretter: [...regal.bretter, neuesBrett(id)] };
}

/**
 * Brett entfernen (REQ-139): nur bei mehr als einem Brett. Seine Bücher sind danach „nicht ausgestellt“ (bleiben in
 * der Liste); die Bretter darunter rücken mit ihren Büchern nach oben.
 */
export function brettEntfernen(regal: Regal, brettId: string): Regal {
  if (regal.bretter.length <= 1 || !regal.bretter.some((b) => b.id === brettId)) return regal;
  return { ...regal, bretter: regal.bretter.filter((b) => b.id !== brettId), objekte: regal.objekte.filter((o) => o.brettId !== brettId) };
}

/** Darf „Brett entfernen“ angeboten werden? (mindestens ein Brett bleibt) */
export const brettEntfernbar = (regal: Regal): boolean => regal.bretter.length > 1;

/**
 * Gleicher Stand? (REQ-134: „Änderung“ = Unterschied zum gespeicherten Stand; Positionen mit Toleranz 0,01 cm,
 * Objekte je Buch verglichen).
 */
export function regaleGleich(a: Regal, b: Regal): boolean {
  if (a.einstellungen.brettabstandCm !== b.einstellungen.brettabstandCm) return false;
  if (a.einstellungen.wand !== b.einstellungen.wand || a.einstellungen.brett !== b.einstellungen.brett) return false;
  if (a.bretter.length !== b.bretter.length) return false;
  for (let i = 0; i < a.bretter.length; i++) {
    const x = a.bretter[i];
    const y = b.bretter[i];
    if (x.id !== y.id || x.name !== y.name || x.gesperrt !== y.gesperrt) return false;
  }
  if (a.objekte.length !== b.objekte.length) return false;
  const nachBuch = new Map(b.objekte.map((o) => [o.buchId, o]));
  const buchVon = (r: Regal, id: string | null) => (id ? r.objekte.find((o) => o.id === id)?.buchId ?? null : null);
  for (const o of a.objekte) {
    const p = nachBuch.get(o.buchId);
    if (!p) return false;
    if (p.brettId !== o.brettId || p.lage !== o.lage || p.fixiert !== o.fixiert) return false;
    if (Math.abs(p.xCm - o.xCm) >= POSITION_TOLERANZ_CM) return false;
    if (buchVon(a, o.liegtAuf) !== buchVon(b, p.liegtAuf)) return false;
  }
  return true;
}

/** Gleiche Bücher in der Liste? */
export function listenGleich(a: Iterable<string>, b: Iterable<string>): boolean {
  const x = new Set(a);
  const y = new Set(b);
  return x.size === y.size && [...x].every((i) => y.has(i));
}
