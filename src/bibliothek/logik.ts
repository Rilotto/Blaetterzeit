/**
 * Reine Logik des Ausstellungsregals (REQ-131, REQ-135 bis REQ-144), ohne UI und Speicher. Alle Längen in cm,
 * x vom linken Brettende, y vom Brett nach oben. Vorlage: Prototyp „Blätterzeit Bibliothek“
 * (geo/check/floorPlace/plan/removeOne/units/slotRight/autoPlace/minSpacing/rulerTicks).
 *
 * Stapel (REQ-140): Ein Objekt liegt auf höchstens einem anderen („liegt auf“), auf jedem liegt höchstens eines.
 * Ein Stapel ist also eine Kette vom Objekt auf dem Brett (Basis) nach oben.
 */
import { kopfschriftVon, neuesBrett, type Lage, type Regal, type RegalBrett, type RegalObjekt } from '@/domain/regal';
import {
  BRETTABSTAND_MAX_CM,
  BRETTABSTAND_MIN_CM,
  BRETTABSTAND_SCHRITT_CM,
  EPS,
  LINEAL_MAX_CM,
  LINEAL_MIN_CM,
  LINEAL_PX_JE_CM,
  LINEAL_SCHRITT_CM,
  MIN_AUFLAGE,
  POSITION_TOLERANZ_CM,
  hoehengrenzeCm,
} from './konstanten';
import { brettId } from './aussehen';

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

/**
 * Verstoß gegen eine Regel; der Schlüssel ist zugleich der Hinweis (HINWEISE). Platzregeln in der Reihenfolge
 * der Hinweise (REQ-136, REQ-140): gesperrt → Rand → Höhe → Auflage → Platz. Dazu „fixiert“ (REQ-143),
 * „umsortieren“ (REQ-141) und „masse“ (REQ-142).
 */
export type PlatzFehler = 'gesperrt' | 'fixiert' | 'rand' | 'hoehe' | 'auflage' | 'platz' | 'umsortieren' | 'masse';
export const FEHLER_REIHENFOLGE: readonly PlatzFehler[] = ['gesperrt', 'rand', 'hoehe', 'auflage', 'platz'];

/** Gestrichelte Einfügelinie beim Einfügen in einen Stapel (REQ-140, Fall 2): Fuge in Höhe `yCm`. */
export interface EinfuegeLinie {
  brettId: string;
  xCm: number;
  wCm: number;
  yCm: number;
}

export type Ergebnis =
  | { regal: Regal; fehler?: undefined; einfuegen?: EinfuegeLinie }
  | { regal?: undefined; fehler: PlatzFehler; einfuegen?: undefined };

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

/** Waagerechte Überdeckung zweier Rechtecke in cm. */
const ueberdeckung = (a: Rechteck, b: Rechteck): number => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));

/** Auflage (REQ-140): Anteil der sichtbaren Breite von `oben`, der waagerecht über `unten` liegt. */
export const auflageAnteil = (oben: Rechteck, unten: Rechteck): number => (oben.w > 0 ? ueberdeckung(oben, unten) / oben.w : 0);

/**
 * Platzregeln (REQ-136, REQ-140): kein Überstand, Höhengrenze (Oberkante über dem Brett), Auflage mindestens 75 %,
 * keine Überschneidung (2D-Rechtecke, Berühren erlaubt), auf jedem Objekt liegt höchstens eines. Mit `nur` werden
 * nur diese Objekte (und Überschneidungen mit ihnen) geprüft. Liefert den ersten Verstoß in der Reihenfolge
 * Rand → Höhe → Auflage → Platz oder null.
 */
export function pruefen(regal: Regal, ctx: RegalKontext, nur?: ReadonlySet<string>): PlatzFehler | null {
  const g = geometrie(regal, ctx.masse);
  const grenze = hoehengrenzeCm(regal.einstellungen.brettabstandCm);
  const nachId = new Map(regal.objekte.map((o) => [o.id, o]));
  const zuPruefen = regal.objekte.filter((o) => !nur || nur.has(o.id));
  for (const o of zuPruefen) {
    const r = g.get(o.id)!;
    if (r.x < -EPS || r.x + r.w > ctx.brettbreiteCm + EPS) return 'rand';
  }
  for (const o of zuPruefen) {
    const r = g.get(o.id)!;
    if (r.y + r.h > grenze + EPS) return 'hoehe';
  }
  for (const o of zuPruefen) {
    const u = o.liegtAuf ? nachId.get(o.liegtAuf) : undefined;
    if (!u) continue;
    if (u.brettId !== o.brettId || auflageAnteil(g.get(o.id)!, g.get(u.id)!) < MIN_AUFLAGE - EPS) return 'auflage';
  }
  const belegt = new Set<string>();
  for (const o of regal.objekte) {
    if (!o.liegtAuf || !nachId.has(o.liegtAuf)) continue;
    if (belegt.has(o.liegtAuf) && (!nur || nur.has(o.id) || nur.has(o.liegtAuf))) return 'platz';
    belegt.add(o.liegtAuf);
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

/** Objekt samt allem, was (auch mittelbar) darauf liegt, von unten nach oben. */
export function kette(regal: Pick<Regal, 'objekte'>, id: string): string[] {
  const ids: string[] = [];
  let o = regal.objekte.find((q) => q.id === id);
  while (o && ids.length < 100 && !ids.includes(o.id)) {
    ids.push(o.id);
    const oid = o.id;
    o = regal.objekte.find((q) => q.liegtAuf === oid);
  }
  return ids;
}

/** Unterstes Objekt des Stapels, zu dem `id` gehört (das Objekt auf dem Brett). */
export function basisVon(regal: Pick<Regal, 'objekte'>, id: string): RegalObjekt | undefined {
  let o = regal.objekte.find((q) => q.id === id);
  for (let i = 0; o?.liegtAuf && i < 100; i++) {
    const unter = regal.objekte.find((q) => q.id === o!.liegtAuf);
    if (!unter) break;
    o = unter;
  }
  return o;
}

/** Alle Objekte des Stapels von `id`, von unten nach oben (ein einzelnes Objekt: nur es selbst). */
export const stapelVon = (regal: Pick<Regal, 'objekte'>, id: string): string[] => {
  const b = basisVon(regal, id);
  return b ? kette(regal, b.id) : [];
};

/** Gehört das Objekt zu einem Stapel (mindestens zwei Bücher, REQ-140)? */
export const imStapel = (regal: Pick<Regal, 'objekte'>, id: string): boolean => stapelVon(regal, id).length >= 2;

const brettGesperrt = (regal: Pick<Regal, 'bretter'>, brettId: string): boolean => regal.bretter.some((b) => b.id === brettId && b.gesperrt);

/**
 * Einheiten auf einem Brett: direkt aufliegende Objekte mit ihrem Stapel, mit linker und rechter Kante
 * (waagerechte Ausdehnung, REQ-141). Nicht beweglich: Stapel mit fixiertem Buch (REQ-143), gesperrtes Brett (REQ-144).
 */
function einheiten(regal: Regal, brettId: string, ohne: ReadonlySet<string>, masse: MasseVon) {
  const g = geometrie(regal, masse);
  const gesperrt = brettGesperrt(regal, brettId);
  return regal.objekte
    .filter((o) => o.brettId === brettId && !o.liegtAuf && !ohne.has(o.id))
    .map((o) => {
      const ids = kette(regal, o.id);
      const rs = ids.map((i) => g.get(i)!);
      const beweglich = !gesperrt && !ids.some((i) => regal.objekte.find((q) => q.id === i)?.fixiert);
      return { id: o.id, ids, beweglich, l: Math.min(...rs.map((r) => r.x)), r: Math.max(...rs.map((r) => r.x + r.w)) };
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
 * Brettende (REQ-135). Stapel weichen als Einheit aus (REQ-141), fixierte Bücher und Stapel mit fixiertem Buch
 * wirken wie das Brettende (REQ-143). Ohne `teilung` rückt ein Nachbar, dessen Mitte links von der Mitte der neuen
 * Objekte liegt, nach links, sonst nach rechts. Reicht der Platz nicht: Fehler „platz“ (bzw. der Verstoß der neuen
 * Objekte selbst).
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
      if (!u.beweglich) return { fehler: 'platz' };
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
      if (!u.beweglich) return { fehler: 'platz' };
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

/**
 * Rutscht ein aufliegendes Objekt (samt allem darauf) waagerecht zur Mitte seiner Unterlage, bis es genau 75 %
 * aufliegt (REQ-140, Nachrutschen). false = nicht möglich (Unterlage schmaler als 75 % der Breite). Ändert `l`.
 */
function aufAuflageRutschen(l: Regal, objektId: string, masse: MasseVon): boolean {
  const o = l.objekte.find((q) => q.id === objektId);
  const u = o?.liegtAuf ? l.objekte.find((q) => q.id === o.liegtAuf) : undefined;
  if (!o || !u) return true;
  const g = geometrie(l, masse);
  const r = g.get(o.id)!;
  const p = g.get(u.id)!;
  const noetig = MIN_AUFLAGE * r.w;
  if (ueberdeckung(r, p) >= noetig - EPS) return true;
  if (p.w < noetig - EPS) return false;
  const ziel = r.x + r.w / 2 > p.x + p.w / 2 ? p.x + p.w - noetig : p.x + noetig - r.w;
  verschieben(l, kette(l, o.id), ziel - r.x);
  return true;
}

/**
 * Nimmt ein Buch aus dem Regal, die Bücher darüber rutschen lückenlos nach und bei weniger als 75 % Auflage
 * seitlich (REQ-140). Nicht möglich: „fixiert“ (darüber liegt ein fixiertes Buch, REQ-143) bzw. „auflage“.
 */
export function herausnehmen(regal: Regal, objektId: string, ctx: RegalKontext): Ergebnis {
  const l = kopie(regal);
  const o = l.objekte.find((q) => q.id === objektId);
  if (!o) return { fehler: 'platz' };
  const oben = kette(l, o.id).slice(1);
  if (oben.some((id) => l.objekte.find((q) => q.id === id)?.fixiert)) return { fehler: 'fixiert' };
  const kind = l.objekte.find((q) => q.liegtAuf === o.id);
  l.objekte = l.objekte.filter((q) => q.id !== o.id);
  if (kind) {
    kind.liegtAuf = o.liegtAuf;
    if (!aufAuflageRutschen(l, kind.id, ctx.masse)) return { fehler: 'auflage' };
    if (pruefen(l, ctx, new Set(oben)) !== null) return { fehler: 'auflage' };
  }
  return { regal: l };
}

/** „Buch“ oder „Stapel“ in der Bearbeitungsleiste (REQ-141). */
export type StapelModus = 'buch' | 'stapel';

/** Darf das Buch (bzw. sein Stapel) gegriffen werden? (REQ-143, REQ-144) */
export function greifenPruefen(regal: Regal, objektId: string, modus: StapelModus = 'buch'): PlatzFehler | null {
  const o = regal.objekte.find((q) => q.id === objektId);
  if (!o) return 'platz';
  if (brettGesperrt(regal, o.brettId)) return 'gesperrt';
  const ids = modus === 'stapel' ? stapelVon(regal, objektId) : kette(regal, objektId);
  return ids.some((id) => regal.objekte.find((q) => q.id === id)?.fixiert) ? 'fixiert' : null;
}

export type EntfernenErgebnis = { regal: Regal; buchIds: string[]; fehler?: undefined } | { regal?: undefined; buchIds?: undefined; fehler: PlatzFehler };

/**
 * „Aus der Bibliothek entfernen“ im Regal (REQ-138, REQ-140, REQ-141): bei „Stapel“ alle Bücher des Stapels, sonst
 * das Buch mit Nachrutschen. Gesperrtes Brett: „gesperrt“ (REQ-144). `buchIds` = aus dem Regal genommene Bücher.
 */
export function ausRegalNehmen(regal: Regal, objektId: string, modus: StapelModus, ctx: RegalKontext): EntfernenErgebnis {
  const o = regal.objekte.find((q) => q.id === objektId);
  if (!o) return { fehler: 'platz' };
  if (brettGesperrt(regal, o.brettId)) return { fehler: 'gesperrt' };
  if (modus === 'stapel') {
    const ids = new Set(stapelVon(regal, objektId));
    return { regal: { ...kopie(regal), objekte: kopie(regal).objekte.filter((q) => !ids.has(q.id)) }, buchIds: regal.objekte.filter((q) => ids.has(q.id)).map((q) => q.buchId) };
  }
  const r = herausnehmen(regal, objektId, ctx);
  return r.fehler ? { fehler: r.fehler } : { regal: r.regal, buchIds: [o.buchId] };
}

/** Das gegriffene Buch (aus dem Regal oder aus der Bücherauswahl); `stapel` = ganzer Stapel (REQ-141). */
export interface Gegriffen {
  objektId: string;
  buchId: string;
  lage: Lage;
  /** Bei „Stapel“: alle Objekte des Stapels von unten nach oben, mit ihren bisherigen Positionen. */
  stapel?: readonly RegalObjekt[];
}

/** Zielpunkt beim Ziehen: Brett, waagerecht (Mitte des Buches) und – falls bekannt – Höhe über dem Brett in cm. */
export interface Ziel {
  brettId: string;
  mitteCm: number;
  hoeheCm?: number;
}

/** Stapelziele eines Bretts (REQ-140): Stapel oder einzelne liegende Bücher auf dem Brett. */
function stapelZiele(basis: Regal, brettId: string, masse: MasseVon) {
  const g = geometrie(basis, masse);
  return einheiten(basis, brettId, new Set(), masse)
    .map((u) => {
      const oberstes = basis.objekte.find((q) => q.id === u.ids[u.ids.length - 1])!;
      const r = g.get(oberstes.id)!;
      return { ...u, oberstes, oberkante: r.y + r.h, rOben: r, fugen: u.ids.map((id) => g.get(id)!.y) };
    })
    .filter((u) => u.ids.length >= 2 || u.oberstes.lage === 'liegend')
    .sort((a, b) => a.l - b.l);
}

/**
 * Zielplatz beim Ziehen (REQ-135, REQ-136, REQ-140, REQ-141, REQ-144). `basis` ist das Regal ohne das gegriffene
 * Buch bzw. ohne den gegriffenen Stapel. Für ein einzelnes Buch mit bekannter Zielhöhe gilt der Reihe nach:
 * 1. oben drauf (oberstes Buch eines Stapelziels liegend, Zielpunkt auf Höhe seiner Oberkante oder darüber),
 * 2. Einfügen an der nächsten Fuge (Zielpunkt unterhalb der höchsten Oberkante; Ergebnis mit `einfuegen`),
 * 3. sonst unten auf dem Brett, Nachbarn weichen aus. Ein Stapel wird immer nach 3. abgelegt.
 */
export function zielPlanen(basis: Regal, gegriffen: Gegriffen, ziel: Ziel, ctx: RegalKontext): Ergebnis {
  if (!basis.bretter.some((b) => b.id === ziel.brettId)) return { fehler: 'platz' };
  if (brettGesperrt(basis, ziel.brettId)) return { fehler: 'gesperrt' };
  const grenze = hoehengrenzeCm(basis.einstellungen.brettabstandCm);
  if (gegriffen.stapel && gegriffen.stapel.length > 1) {
    const g = geometrie({ objekte: [...gegriffen.stapel] }, ctx.masse);
    const rs = [...g.values()];
    const l0 = Math.min(...rs.map((r) => r.x));
    const r0 = Math.max(...rs.map((r) => r.x + r.w));
    const dx = ziel.mitteCm - (l0 + r0) / 2;
    if (l0 + dx < -EPS || r0 + dx > ctx.brettbreiteCm + EPS) return { fehler: 'rand' };
    if (Math.max(...rs.map((r) => r.y + r.h)) > grenze + EPS) return { fehler: 'hoehe' };
    return ablegen(basis, gegriffen.stapel.map((o) => ({ ...o, brettId: ziel.brettId, xCm: o.xCm + dx, fixiert: o.fixiert })), ziel.brettId, ctx);
  }
  const { w, h } = sichtbareMasse(ctx.masse(gegriffen.buchId), gegriffen.lage);
  const x = ziel.mitteCm - w / 2;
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
  if (ziel.hoeheCm !== undefined) {
    const zh = ziel.hoeheCm;
    const m = ziel.mitteCm;
    for (const u of stapelZiele(basis, ziel.brettId, ctx.masse)) {
      const ueberOberstem = m >= u.rOben.x - EPS && m <= u.rOben.x + u.rOben.w + EPS;
      if (ueberOberstem && u.oberstes.lage === 'liegend' && zh >= u.oberkante - EPS) {
        const l = kopie(basis);
        l.objekte.push({ ...obj, liegtAuf: u.oberstes.id });
        const f = pruefen(l, ctx, new Set([...u.ids, obj.id]));
        return f ? { fehler: f } : { regal: l };
      }
      if (m >= u.l - EPS && m <= u.r + EPS && zh < u.oberkante - EPS) {
        let k = 0;
        u.fugen.forEach((y, i) => {
          if (Math.abs(y - zh) < Math.abs(u.fugen[k] - zh) - EPS) k = i;
        });
        const l = kopie(basis);
        const darueber = u.ids.slice(k);
        if (darueber.some((id) => l.objekte.find((q) => q.id === id)?.fixiert)) return { fehler: 'fixiert' };
        const erstes = l.objekte.find((q) => q.id === u.ids[k])!;
        l.objekte.push({ ...obj, liegtAuf: erstes.liegtAuf });
        erstes.liegtAuf = obj.id;
        const f = pruefen(l, ctx, new Set([...u.ids, obj.id]));
        return f ? { fehler: f } : { regal: l, einfuegen: { brettId: ziel.brettId, xCm: x, wCm: w, yCm: u.fugen[k] } };
      }
    }
  }
  if (x < -EPS || x + w > ctx.brettbreiteCm + EPS) return { fehler: 'rand' };
  if (h > grenze + EPS) return { fehler: 'hoehe' };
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
 * Lage oder Maße eines Buches geändert (REQ-138, REQ-140, REQ-142, REQ-143): linke Kante und Unterkante bleiben;
 * was darauf liegt, liegt lückenlos auf der neuen Oberkante und rutscht bei weniger als 75 % Auflage seitlich nach;
 * wird der Stapel breiter, weichen rechte Nachbarn aus. `ctx.masse` liefert die (neuen) Maße.
 * Nicht möglich → Verstoß, Regal unverändert.
 */
export function gestaltAnwenden(regal: Regal, objektId: string, ctx: RegalKontext, lage?: Lage): Ergebnis {
  const o0 = regal.objekte.find((q) => q.id === objektId);
  if (!o0) return { fehler: 'platz' };
  if (brettGesperrt(regal, o0.brettId)) return { fehler: 'gesperrt' };
  const l = kopie(regal);
  const o = l.objekte.find((q) => q.id === objektId)!;
  if (lage) o.lage = lage;
  const kind = l.objekte.find((q) => q.liegtAuf === o.id);
  if (kind && !aufAuflageRutschen(l, kind.id, ctx.masse)) return { fehler: 'auflage' };
  const ids = new Set(stapelVon(l, o.id));
  const basis = { ...l, objekte: l.objekte.filter((q) => !ids.has(q.id)) };
  return ablegen(basis, l.objekte.filter((q) => ids.has(q.id)), o.brettId, ctx, (u) => (u.l >= o.xCm - EPS ? 'rechts' : 'links'));
}

/**
 * Lineal (REQ-142, Entscheidung Scrum Master nach B4-13): Das Lineal verschiebt nie andere Objekte. Passt das Buch
 * mit den Maßen aus `ctx` nicht an seinen Platz (Rand, Höhe, Auflage, Überschneidung), Fehler „masse“; gesperrtes
 * Brett: „gesperrt“. Das Regal bleibt in jedem Fall unverändert.
 */
export function massePruefenOhneVerschieben(regal: Regal, objektId: string, ctx: RegalKontext): PlatzFehler | null {
  const o = regal.objekte.find((q) => q.id === objektId);
  if (!o) return 'masse';
  if (brettGesperrt(regal, o.brettId)) return 'gesperrt';
  return pruefen(regal, ctx, new Set(stapelVon(regal, objektId))) === null ? null : 'masse';
}

/**
 * Bereinigen nach Entfernen im Speicher (REQ-140, REQ-132): Liegt ein aufliegendes Buch zu weniger als 75 % auf
 * oder überschneidet es etwas, rutscht es seitlich nach wie bei `herausnehmen`. Ist das nicht möglich, werden es
 * und alle Bücher darüber aus dem Regal genommen („nicht ausgestellt“, bleiben in der Liste).
 */
export function regalBereinigen(regal: Regal, ctx: RegalKontext): Regal {
  let l = kopie(regal);
  let geaendert = false;
  for (let runde = 0; runde < 100; runde++) {
    const fall = l.objekte
      .filter((o) => o.liegtAuf && l.objekte.some((q) => q.id === o.liegtAuf))
      .find((o) => {
        const f = pruefen(l, ctx, new Set([o.id]));
        return f === 'auflage' || f === 'platz';
      });
    if (!fall) break;
    geaendert = true;
    const versuch = kopie(l);
    const ids = kette(versuch, fall.id);
    const ok = aufAuflageRutschen(versuch, fall.id, ctx.masse) && !['rand', 'auflage', 'platz'].includes(pruefen(versuch, ctx, new Set(ids)) ?? '');
    if (ok) l = versuch;
    else l = { ...l, objekte: l.objekte.filter((o) => !ids.includes(o.id)) };
  }
  return geaendert ? l : regal;
}

/** Lagewechsel (REQ-138, REQ-140): siehe `gestaltAnwenden`. */
export function lageWechseln(regal: Regal, objektId: string, lage: Lage, ctx: RegalKontext): Ergebnis {
  const o = regal.objekte.find((q) => q.id === objektId);
  if (o && o.lage === lage && !brettGesperrt(regal, o.brettId)) return { regal };
  return gestaltAnwenden(regal, objektId, ctx, lage);
}

/**
 * Reihenfolge im Stapel (REQ-141): tauscht das Buch mit dem direkt darüber (`hoch`) bzw. darunter. Jedes Buch behält
 * seine waagerechte Position, senkrecht liegen alle lückenlos. Verstoß → „umsortieren“; fixiert (REQ-143) bzw.
 * gesperrt (REQ-144) haben Vorrang.
 */
export function stapelUmsortieren(regal: Regal, objektId: string, richtung: 'hoch' | 'runter', ctx: RegalKontext): Ergebnis {
  const o = regal.objekte.find((q) => q.id === objektId);
  if (!o) return { fehler: 'umsortieren' };
  if (brettGesperrt(regal, o.brettId)) return { fehler: 'gesperrt' };
  const ids = stapelVon(regal, objektId);
  const i = ids.indexOf(objektId);
  const j = richtung === 'hoch' ? i + 1 : i - 1;
  if (ids.length < 2 || j < 0 || j >= ids.length) return { fehler: 'umsortieren' };
  const fix = (id: string) => !!regal.objekte.find((q) => q.id === id)?.fixiert;
  if (fix(ids[j]) || ids.slice(i).some(fix)) return { fehler: 'fixiert' };
  const neu = [...ids];
  [neu[i], neu[j]] = [neu[j], neu[i]];
  const l = kopie(regal);
  neu.forEach((id, n) => {
    l.objekte.find((q) => q.id === id)!.liegtAuf = n === 0 ? null : neu[n - 1];
  });
  return pruefen(l, ctx, new Set(ids)) === null ? { regal: l } : { fehler: 'umsortieren' };
}

/** Lage im Stapel für ↑ ↓ (REQ-141): Index von unten und Anzahl. */
export function stapelPosition(regal: Pick<Regal, 'objekte'>, objektId: string): { index: number; anzahl: number } {
  const ids = stapelVon(regal, objektId);
  return { index: ids.indexOf(objektId), anzahl: ids.length };
}

/** „An seinem Platz fixieren“ / „Fixierung lösen“ (REQ-143). */
export function fixierenUmschalten(regal: Regal, objektId: string): Regal {
  return { ...regal, objekte: regal.objekte.map((o) => (o.id === objektId ? { ...o, fixiert: !o.fixiert } : o)) };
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
 * Brett entfernen (REQ-139, REQ-144): nur bei mehr als einem Brett und nicht bei gesperrten Brettern. Seine Bücher
 * sind danach „nicht ausgestellt“ (bleiben in der Liste); die Bretter darunter rücken mit ihren Büchern nach oben.
 */
export function brettEntfernen(regal: Regal, brettId: string): Regal {
  if (!brettEntfernbar(regal, brettId)) return regal;
  return { ...regal, bretter: regal.bretter.filter((b) => b.id !== brettId), objekte: regal.objekte.filter((o) => o.brettId !== brettId) };
}

/** Darf „Brett entfernen“ angeboten werden? (mindestens ein Brett bleibt; nicht bei gesperrten Brettern) */
export const brettEntfernbar = (regal: Regal, brettId?: string): boolean =>
  regal.bretter.length > 1 && (brettId === undefined || regal.bretter.some((b) => b.id === brettId && !b.gesperrt));

const bretterErsetzen = (regal: Regal, bretter: RegalBrett[]): Regal => ({ ...regal, bretter });

/** „Brett einfügen“ (REQ-144): neues leeres Brett direkt unter diesem Brett. */
export function brettEinfuegen(regal: Regal, brettId: string, id: string = crypto.randomUUID()): Regal {
  const i = regal.bretter.findIndex((b) => b.id === brettId);
  if (i < 0) return regal;
  return bretterErsetzen(regal, [...regal.bretter.slice(0, i + 1), neuesBrett(id), ...regal.bretter.slice(i + 1)]);
}

/**
 * Brett mit ↑ ↓ verschieben (REQ-144): tauscht mit dem Brett darüber bzw. darunter, Bücher wandern mit. Am Rand
 * unverändert; ist eines der beiden Bretter gesperrt: „gesperrt“.
 */
export function brettVerschieben(regal: Regal, brettId: string, richtung: 'hoch' | 'runter'): Ergebnis {
  const i = regal.bretter.findIndex((b) => b.id === brettId);
  const j = richtung === 'hoch' ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= regal.bretter.length) return { regal };
  if (regal.bretter[i].gesperrt || regal.bretter[j].gesperrt) return { fehler: 'gesperrt' };
  const bretter = [...regal.bretter];
  [bretter[i], bretter[j]] = [bretter[j], bretter[i]];
  return { regal: bretterErsetzen(regal, bretter) };
}

/** Brett benennen (REQ-144); leerer Name entfernt den Namen. */
export function brettBenennen(regal: Regal, brettId: string, name: string): Regal {
  return bretterErsetzen(regal, regal.bretter.map((b) => (b.id === brettId ? { ...b, name: name.trim() } : b)));
}

/** Brett sperren bzw. entsperren (REQ-144). */
export function brettSperren(regal: Regal, brettId: string, gesperrt: boolean): Regal {
  return bretterErsetzen(regal, regal.bretter.map((b) => (b.id === brettId ? { ...b, gesperrt } : b)));
}

/**
 * „− Leere entfernen“ (REQ-144): entfernt alle Bretter ohne Objekte, die nicht gesperrt sind. Mindestens ein Brett
 * bleibt; sind alle leer und nicht gesperrt, bleibt das oberste.
 */
export function leereEntfernen(regal: Regal): Regal {
  const belegt = new Set(regal.objekte.map((o) => o.brettId));
  const bleiben = regal.bretter.filter((b) => b.gesperrt || belegt.has(b.id));
  return bretterErsetzen(regal, bleiben.length ? bleiben : regal.bretter.slice(0, 1));
}

/** Gibt es ein entfernbares leeres Brett? */
export const leereEntfernbar = (regal: Regal): boolean => leereEntfernen(regal).bretter.length < regal.bretter.length;

/**
 * Gleicher Stand? (REQ-134: „Änderung“ = Unterschied zum gespeicherten Stand; Positionen mit Toleranz 0,01 cm,
 * Objekte je Buch verglichen).
 */
export function regaleGleich(a: Regal, b: Regal): boolean {
  if (a.einstellungen.brettabstandCm !== b.einstellungen.brettabstandCm) return false;
  if (a.einstellungen.wand !== b.einstellungen.wand || brettId(a.einstellungen.brett) !== brettId(b.einstellungen.brett)) return false;
  if ((a.einstellungen.wandBild ?? '') !== (b.einstellungen.wandBild ?? '')) return false;
  if (kopfschriftVon(a.einstellungen) !== kopfschriftVon(b.einstellungen)) return false;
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

// ---------- Lineal (REQ-142) ----------

export type LinealAchse = 'hoehe' | 'breite';
export type MassFeld = keyof BuchMasseCm;

/** Welches Maß das Lineal je Lage zeigt und ändert (REQ-142): ↕ Höhe (liegend Dicke), ↔ sichtbare Breite. */
export function linealFeld(lage: Lage, achse: LinealAchse): MassFeld {
  if (lage === 'liegend') return achse === 'hoehe' ? 'dicke' : 'hoehe';
  if (achse === 'hoehe') return 'hoehe';
  return lage === 'cover' ? 'breite' : 'dicke';
}

/** Wert auf 0,1 cm gerundet und auf den Wertebereich begrenzt. */
export function linealRunden(cm: number): number {
  const n = Math.round(cm / LINEAL_SCHRITT_CM) * LINEAL_SCHRITT_CM;
  return Math.round(Math.min(LINEAL_MAX_CM, Math.max(LINEAL_MIN_CM, n)) * 10) / 10;
}

/** Wert nach Verschieben der Skala um `dxPx` (nach links = größer, wie ein Maßband unter fester Marke). */
export const linealWert = (startCm: number, dxPx: number): number => linealRunden(startCm - dxPx / LINEAL_PX_JE_CM);

/** Striche der Skala um den Wert herum: Position in px relativ zur Marke, Länge (ganz/halb/klein), Beschriftung. */
export function linealStriche(wertCm: number, sichtCm: number): { mm: number; xPx: number; art: 'cm' | 'halb' | 'mm' }[] {
  const striche: { mm: number; xPx: number; art: 'cm' | 'halb' | 'mm' }[] = [];
  for (let t = Math.floor((wertCm - sichtCm) * 10); t <= Math.ceil((wertCm + sichtCm) * 10); t++) {
    if (t < 0) continue;
    striche.push({ mm: t, xPx: (t / 10 - wertCm) * LINEAL_PX_JE_CM, art: t % 10 === 0 ? 'cm' : t % 5 === 0 ? 'halb' : 'mm' });
  }
  return striche;
}
