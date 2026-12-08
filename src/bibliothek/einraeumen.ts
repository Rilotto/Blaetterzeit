/**
 * Automatisch einräumen (REQ-145) und Zusammenschieben „→|←“ (REQ-146): reine Logik ohne UI und Speicher.
 * Vorlage: Prototyp „Blätterzeit Bibliothek“ (sortBooks, arrange, compress). Längen in cm, x vom linken Brettende.
 */
import { autorVergleich, vornameVergleich } from '@/domain/autor';
import type { Buch } from '@/domain/buch';
import { listenDerArt, type Liste, type Zugehoerigkeit } from '@/domain/listen';
import type { Regal, RegalObjekt } from '@/domain/regal';
import { EPS, hoehengrenzeCm } from './konstanten';
import { geometrie, kette, sichtbareMasse, type MasseVon, type Rechteck, type RegalKontext } from './logik';

// ---------- Sortierungen ----------

export type Sortierung = 'farbe' | 'hoehe' | 'genre' | 'autor' | 'vorname' | 'saga' | 'saga-umgekehrt' | 'zufall';
export type ZweitesKriterium = 'titel' | 'saga' | 'hoehe';

/** Sortierungen in der Reihenfolge der Leiste (REQ-145, AK-1). */
export const SORTIERUNGEN: readonly { id: Sortierung; text: string }[] = [
  { id: 'farbe', text: 'Nach Farbe' },
  { id: 'hoehe', text: 'Nach Höhe' },
  { id: 'genre', text: 'Nach Genre' },
  { id: 'autor', text: 'Nach Autor' },
  { id: 'vorname', text: 'Vorname' },
  { id: 'saga', text: 'Nach Saga' },
  { id: 'saga-umgekehrt', text: 'Saga umgekehrt' },
  { id: 'zufall', text: 'Überrasch mich' },
];

/** „Dann nach …“ (REQ-145); beim Öffnen „Titel“. */
export const ZWEITE_KRITERIEN: readonly { id: ZweitesKriterium; text: string }[] = [
  { id: 'titel', text: 'Titel' },
  { id: 'saga', text: 'Saga-Reihenfolge' },
  { id: 'hoehe', text: 'Höhe' },
];

export const EINRAEUMEN_TIPP = 'Ein Tippen, und die Bücher finden ihren Platz';

/** „X Bücher passen nicht mehr …“ bzw. Einzahl (REQ-145, AK-11). */
export const einraeumenHinweis = (n: number): string =>
  n === 1 ? '1 Buch passt nicht mehr ins Regal und ist jetzt nicht ausgestellt' : `${n} Bücher passen nicht mehr ins Regal und sind jetzt nicht ausgestellt`;

/** Was die Sortierungen von einem Buch brauchen. */
export interface SortierDaten {
  titel: string;
  /** Autor als Vor- und Nachname (REQ-156). */
  vorname?: string;
  nachname?: string;
  /** Erstes Genre (REQ-052). */
  genre?: string;
  /** Name der ersten Saga nach A–Z (REQ-095). */
  saga?: string;
  /** Bandnummer (REQ-112). */
  band?: number;
  /** Höhe in cm (REQ-131). */
  hoehe: number;
  /** Vorherrschende Farbe des Buchrückens als „#rrggbb“; fehlend = unbekannt (zuletzt). */
  farbe?: string;
}

/**
 * Grenze für „unbunt“ (REQ-145, zentral): Buntheit = größter minus kleinster Farbanteil (0…1). Darunter gilt eine
 * Farbe als Weiß, Grau oder Schwarz.
 */
export const UNBUNT_GRENZE = 0.08;
/** Farbtöne ab diesem Winkel zählen noch zu Rot (Rot liegt im Farbkreis um 0°/360°). */
const ROT_AB_GRAD = 345;

/** „#rgb“/„#rrggbb“ → [r, g, b] in 0…1; ungültig → undefined. */
export function hexZuRgb(hex: string | undefined): [number, number, number] | undefined {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec((hex ?? '').trim());
  if (!m) return undefined;
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  const n = parseInt(h, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/**
 * Sortierschlüssel „Nach Farbe“: bunte Farben nach dem Farbton von Rot über Gelb, Grün, Blau bis Violett (0…360),
 * unbunte danach von hell nach dunkel (400…401), unbekannte Farben ganz zuletzt.
 */
export function farbSchluessel(hex: string | undefined): number {
  const rgb = hexZuRgb(hex);
  if (!rgb) return 1000;
  const [r, g, b] = rgb;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max - min < UNBUNT_GRENZE) return 400 + (1 - max);
  const d = max - min;
  const sektor = max === r ? (g - b) / d : max === g ? 2 + (b - r) / d : 4 + (r - g) / d;
  const grad = (sektor * 60 + 360) % 360;
  return grad >= ROT_AB_GRAD ? grad - 360 : grad;
}

const textVergleich = (a: string, b: string): number => a.localeCompare(b, 'de', { sensitivity: 'accent' });
/** Text A–Z; fehlender bzw. leerer Text zuletzt. */
function textZuletzt(a: string | undefined, b: string | undefined): number {
  const x = a?.trim() ?? '';
  const y = b?.trim() ?? '';
  if (!x || !y) return (x ? 0 : 1) - (y ? 0 : 1);
  return textVergleich(x, y);
}

function sagaVergleich(a: SortierDaten, b: SortierDaten, umgekehrt: boolean): number {
  const s = textZuletzt(a.saga, b.saga);
  if (s !== 0 || !a.saga?.trim()) return s;
  // Innerhalb der Saga nach Bandnummer, Bände ohne Nummer danach.
  if (a.band === undefined || b.band === undefined) return (a.band === undefined ? 1 : 0) - (b.band === undefined ? 1 : 0);
  return umgekehrt ? b.band - a.band : a.band - b.band;
}

type Vergleich = (a: SortierDaten, b: SortierDaten) => number;
const VERGLEICHE: Readonly<Record<Exclude<Sortierung, 'zufall'>, Vergleich>> = {
  farbe: (a, b) => farbSchluessel(a.farbe) - farbSchluessel(b.farbe),
  hoehe: (a, b) => b.hoehe - a.hoehe,
  genre: (a, b) => textZuletzt(a.genre, b.genre),
  // Nach Nachname, dann Vorname bzw. nach Vorname, dann Nachname; ohne Autor zuletzt (REQ-156).
  autor: autorVergleich,
  vorname: vornameVergleich,
  saga: (a, b) => sagaVergleich(a, b, false),
  'saga-umgekehrt': (a, b) => sagaVergleich(a, b, true),
};
const titelVergleich: Vergleich = (a, b) => textVergleich(a.titel, b.titel);
const ZWEITE: Readonly<Record<ZweitesKriterium, Vergleich>> = {
  titel: titelVergleich,
  saga: VERGLEICHE.saga,
  hoehe: VERGLEICHE.hoehe,
};

/**
 * Reihenfolge der Bücher (REQ-145): Sortierung, dann „Dann nach …“, dann Titel A–Z. „Überrasch mich“ mischt mit der
 * austauschbaren Zufallsquelle `zufall` (Werte in [0, 1)); „Dann nach …“ wirkt dort nicht.
 */
export function sortieren(
  buchIds: readonly string[],
  sortierung: Sortierung,
  zweites: ZweitesKriterium,
  daten: (buchId: string) => SortierDaten,
  zufall: () => number = Math.random,
): string[] {
  const ids = [...buchIds];
  if (sortierung === 'zufall') {
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.min(i, Math.floor(zufall() * (i + 1)));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    return ids;
  }
  const d = new Map(ids.map((id) => [id, daten(id)]));
  const erst = VERGLEICHE[sortierung];
  const dann = ZWEITE[zweites];
  return ids
    .map((id, i) => ({ id, i, x: d.get(id)! }))
    .sort((a, b) => erst(a.x, b.x) || dann(a.x, b.x) || titelVergleich(a.x, b.x) || a.i - b.i)
    .map((e) => e.id);
}

/**
 * Sortierdaten aller Bücher aus Buchdaten, Sagas (erste nach A–Z) und Maßen. `farbe` liefert die vorherrschende
 * Rückenfarbe (bereits ermittelt), sonst undefined.
 */
export function sortierDatenQuelle(
  buecher: readonly Buch[],
  listen: readonly Liste[],
  zug: readonly Zugehoerigkeit[],
  masse: MasseVon,
  farbe: (buchId: string) => string | undefined = () => undefined,
): (buchId: string) => SortierDaten {
  const nachId = new Map(buecher.map((b) => [b.id, b]));
  const sagaName = new Map(listenDerArt([...listen], 'saga').map((l) => [l.id, l.name]));
  const sagas = new Map<string, string[]>();
  for (const z of zug) {
    const name = sagaName.get(z.listeId);
    if (name !== undefined) sagas.set(z.buchId, [...(sagas.get(z.buchId) ?? []), name]);
  }
  return (id) => {
    const b = nachId.get(id);
    const saga = (sagas.get(id) ?? []).filter((n) => n.trim()).sort(textVergleich)[0];
    return {
      titel: b?.titel ?? '',
      vorname: b?.vorname,
      nachname: b?.nachname,
      genre: b?.genres?.find((g) => g.trim()),
      saga,
      band: b?.bandnummer,
      hoehe: masse(id).hoehe,
      farbe: farbe(id),
    };
  };
}

// ---------- Einräumen ----------

export interface EinraeumenErgebnis {
  regal: Regal;
  /** Bücher, die keinen Platz gefunden haben: in der Liste, aber nicht mehr ausgestellt. */
  nichtAusgestellt: string[];
  fehler?: undefined;
}

/**
 * Räumt ein (REQ-145). `brettId` = null: ganze Bibliothek (alle nicht gesperrten Bretter von oben nach unten), sonst
 * nur dieses Brett (gesperrt → Fehler „gesperrt“). Fixierte Bücher, Stapel mit fixiertem Buch und gesperrte Bretter
 * bleiben unverändert; alle anderen Stapel werden aufgelöst. `ordnen` bekommt die Buch-IDs und liefert die
 * Reihenfolge. Die Bücher stehen danach mit Rücken vorn direkt auf dem Brett, von links lückenlos; vor einem
 * unbeweglichen Objekt bleibt eine zu kleine Lücke frei. Was nicht passt, ist nicht mehr ausgestellt.
 */
export function einraeumen(
  regal: Regal,
  brettId: string | null,
  ordnen: (buchIds: string[]) => string[],
  ctx: RegalKontext,
): EinraeumenErgebnis | { fehler: 'gesperrt'; regal?: undefined; nichtAusgestellt?: undefined } {
  const bretter = brettId === null ? regal.bretter.filter((b) => !b.gesperrt) : regal.bretter.filter((b) => b.id === brettId);
  if (brettId !== null && bretter.some((b) => b.gesperrt)) return { fehler: 'gesperrt' };
  const bereich = new Set(bretter.map((b) => b.id));
  const beweglich = new Map<string, RegalObjekt>();
  for (const basis of regal.objekte.filter((o) => bereich.has(o.brettId) && !o.liegtAuf)) {
    const ids = kette(regal, basis.id);
    const objekte = ids.map((id) => regal.objekte.find((o) => o.id === id)!);
    if (!objekte.some((o) => o.fixiert)) for (const o of objekte) beweglich.set(o.buchId, o);
  }
  const l: Regal = {
    ...regal,
    einstellungen: { ...regal.einstellungen },
    bretter: regal.bretter.map((b) => ({ ...b })),
    objekte: regal.objekte.filter((o) => !beweglich.has(o.buchId)).map((o) => ({ ...o })),
  };
  // Hindernisse je Brett: was stehen bleibt (unbewegliche Objekte samt Überragen) und was schon eingeräumt ist.
  const g = geometrie(l, ctx.masse);
  const hindernisse = new Map<string, Rechteck[]>(bretter.map((b) => [b.id, l.objekte.filter((o) => o.brettId === b.id).map((o) => g.get(o.id)!)]));
  const grenze = hoehengrenzeCm(l.einstellungen.brettabstandCm);
  const nicht: string[] = [];
  let bi = 0;
  let x = 0;
  for (const buchId of ordnen([...beweglich.keys()])) {
    const { w, h } = sichtbareMasse(ctx.masse(buchId), 'ruecken');
    if (h > grenze + EPS || w > ctx.brettbreiteCm + EPS) {
      nicht.push(buchId);
      continue;
    }
    let platziert = false;
    while (bi < bretter.length && !platziert) {
      const rs = (hindernisse.get(bretter[bi].id) ?? []).filter((r) => r.y < h - EPS);
      for (let bewegt = true; bewegt; ) {
        bewegt = false;
        for (const r of rs)
          if (r.x < x + w - EPS && r.x + r.w > x + EPS) {
            x = r.x + r.w;
            bewegt = true;
          }
      }
      if (x + w <= ctx.brettbreiteCm + EPS) {
        const alt = beweglich.get(buchId)!;
        l.objekte.push({ id: alt.id, art: alt.art, buchId, brettId: bretter[bi].id, xCm: x, lage: 'ruecken', liegtAuf: null, fixiert: false });
        hindernisse.get(bretter[bi].id)!.push({ x, y: 0, w, h });
        x += w;
        platziert = true;
      } else {
        bi++;
        x = 0;
      }
    }
    if (!platziert) nicht.push(buchId);
  }
  return { regal: l, nichtAusgestellt: nicht };
}

// ---------- Zusammenschieben „→|←“ ----------

/**
 * Rückt die Objekte eines Bretts lückenlos nach links (REQ-146): Reihenfolge, Lage und Maße bleiben, Stapel rücken
 * als Einheit, fixierte Bücher und Stapel mit fixiertem Buch bleiben stehen. Jede Einheit rückt, bis sie das
 * Brettende oder ein anderes Objekt berührt (2D-Rechtecke; Überragen bleibt erlaubt). Gesperrt → Fehler.
 * Ohne Lücke kommt dasselbe Regal-Objekt zurück.
 */
export function zusammenschieben(regal: Regal, brettId: string, ctx: RegalKontext): { regal: Regal; fehler?: undefined } | { fehler: 'gesperrt'; regal?: undefined } {
  const brett = regal.bretter.find((b) => b.id === brettId);
  if (!brett) return { regal };
  if (brett.gesperrt) return { fehler: 'gesperrt' };
  const l: Regal = { ...regal, objekte: regal.objekte.map((o) => ({ ...o })) };
  const nachId = new Map(l.objekte.map((o) => [o.id, o]));
  const g = geometrie(l, ctx.masse);
  const einheiten = l.objekte
    .filter((o) => o.brettId === brettId && !o.liegtAuf)
    .map((o) => {
      const ids = kette(l, o.id);
      const rs = ids.map((id) => ({ ...g.get(id)! }));
      return { ids, rs, beweglich: !ids.some((id) => nachId.get(id)?.fixiert), links: Math.min(...rs.map((r) => r.x)) };
    })
    .sort((a, b) => a.links - b.links);
  let geaendert = false;
  for (const e of einheiten) {
    if (!e.beweglich) continue;
    let s = Math.min(...e.rs.map((r) => r.x));
    for (const r of e.rs)
      for (const a of einheiten) {
        if (a === e) continue;
        for (const o of a.rs) {
          const senkrecht = Math.min(r.y + r.h, o.y + o.h) - Math.max(r.y, o.y) > 1e-3;
          if (senkrecht && o.x + o.w <= r.x + EPS) s = Math.min(s, r.x - (o.x + o.w));
        }
      }
    if (s <= EPS) continue;
    geaendert = true;
    for (const r of e.rs) r.x -= s;
    for (const id of e.ids) nachId.get(id)!.xCm -= s;
  }
  return geaendert ? { regal: l } : { regal };
}
