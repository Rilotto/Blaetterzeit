/**
 * Ausstellungsregal einer Bibliothek (REQ-131, REQ-132). Reine Datentypen und Prüfung gespeicherter Daten,
 * ohne UI und Speicher. „Nicht ausgestellt“ wird nicht gespeichert, sondern aus Liste und Regal abgeleitet.
 *
 * Felder für Teil B/C sind schon angelegt und haben in Teil A keine Funktion: `name`/`gesperrt` je Brett,
 * `liegtAuf`/`fixiert` je Objekt, `art` des Objekts, `wand`/`brett` der Einstellungen.
 */

/** Lage eines Buches im Regal (REQ-131). */
export type Lage = 'ruecken' | 'cover' | 'schnitt' | 'liegend';
export const LAGEN: readonly Lage[] = ['cover', 'ruecken', 'schnitt', 'liegend'];
export const istLage = (w: unknown): w is Lage => LAGEN.includes(w as Lage);

/** Art eines Objekts im Regal. Teil A kennt nur Bücher (Deko später, B1-5). */
export type ObjektArt = 'buch';
export const OBJEKT_ARTEN: readonly ObjektArt[] = ['buch'];

/** Ein Brett; die Reihenfolge ergibt sich aus der Position im Feld `bretter` (oben → unten). */
export interface RegalBrett {
  id: string;
  name: string;
  gesperrt: boolean;
}

/** Ein ausgestelltes Objekt. `xCm` = Abstand der linken Kante vom linken Brettende. */
export interface RegalObjekt {
  id: string;
  art: ObjektArt;
  buchId: string;
  brettId: string;
  xCm: number;
  lage: Lage;
  /** ID des Objekts, auf dem es liegt (Stapel, Teil B); `null` = direkt auf dem Brett. */
  liegtAuf: string | null;
  fixiert: boolean;
}

/** Einstellungen je Bibliothek. */
export interface RegalEinstellungen {
  brettabstandCm: number;
  /** Wand: ID aus dem Katalog (src/bibliothek/aussehen.ts), z. B. „helles-holz“ oder „eigenes-bild“ (REQ-147). */
  wand: string;
  /** Regalbrett: ID aus dem Katalog, z. B. „schlicht“ oder „filigran“; „walnuss“ (Teil A/B) gilt als „schlicht“. */
  brett: string;
  /**
   * Eigenes Bild der Bibliothek (REQ-147): UUID im Bildspeicher. Bleibt erhalten, auch wenn eine andere Wand gewählt
   * ist („Eigenes Bild“ wählt es dann wieder). Fehlend = noch kein eigenes Bild.
   */
  wandBild?: string;
  /**
   * Kopfschrift der Bibliothek (REQ-151): „hell“ oder „dunkel“. Fehlend = „dunkel“ (Standard, auch für bestehende
   * Bibliotheken). Gespeichert wird nur „hell“.
   */
  kopfschrift?: Kopfschrift;
}

/** Kopfschrift im Kopf des Reiters „Bibliothek“ (REQ-151). */
export type Kopfschrift = 'dunkel' | 'hell';
export const KOPFSCHRIFTEN: readonly Kopfschrift[] = ['dunkel', 'hell'];
export const STANDARD_KOPFSCHRIFT: Kopfschrift = 'dunkel';
/** Gespeicherten Wert prüfen: nur „hell“ ist hell, alles andere „dunkel“. */
export const kopfschriftVon = (e: { kopfschrift?: unknown } | undefined): Kopfschrift => (e?.kopfschrift === 'hell' ? 'hell' : STANDARD_KOPFSCHRIFT);

/** Das Regal einer Bibliothek (Liste der Art „Bibliothek“, REQ-132). */
export interface Regal {
  listeId: string;
  einstellungen: RegalEinstellungen;
  bretter: RegalBrett[];
  objekte: RegalObjekt[];
}

export const STANDARD_WAND = 'helles-holz';
export const STANDARD_BRETT_ART = 'schlicht';
/** Standard-Brettabstand neuer Bibliotheken in cm (REQ-131, REQ-136). */
export const STANDARD_BRETTABSTAND_CM = 30;
/** Bretter einer neuen Bibliothek (REQ-131). */
export const STANDARD_BRETTANZAHL = 2;

export const neuesBrett = (id: string = crypto.randomUUID()): RegalBrett => ({ id, name: '', gesperrt: false });

/**
 * Regal einer neuen bzw. noch nie gespeicherten Bibliothek: zwei leere Bretter, 30 cm, „Helles Holz“, „Schlicht“;
 * mit `aussehen` das Standard-Aussehen aus dem Profil (REQ-148).
 */
export function standardRegal(
  listeId: string,
  neueId: () => string = () => crypto.randomUUID(),
  aussehen: { wand: string; brett: string } = { wand: STANDARD_WAND, brett: STANDARD_BRETT_ART },
): Regal {
  return {
    listeId,
    einstellungen: { brettabstandCm: STANDARD_BRETTABSTAND_CM, wand: aussehen.wand, brett: aussehen.brett },
    bretter: Array.from({ length: STANDARD_BRETTANZAHL }, () => neuesBrett(neueId())),
    objekte: [],
  };
}

const istText = (w: unknown): w is string => typeof w === 'string' && w !== '';
const istZahl = (w: unknown): w is number => typeof w === 'number' && Number.isFinite(w);

function brettAusDaten(d: unknown): RegalBrett | undefined {
  const e = (d ?? {}) as Record<string, unknown>;
  if (!istText(e.id)) return undefined;
  return { id: e.id, name: typeof e.name === 'string' ? e.name : '', gesperrt: e.gesperrt === true || e.gesperrt === 1 };
}

function objektAusDaten(d: unknown): RegalObjekt | undefined {
  const e = (d ?? {}) as Record<string, unknown>;
  if (!istText(e.id) || !istText(e.buchId) || !istText(e.brettId) || !istZahl(e.xCm) || !istLage(e.lage)) return undefined;
  const art = OBJEKT_ARTEN.includes(e.art as ObjektArt) ? (e.art as ObjektArt) : 'buch';
  return {
    id: e.id,
    art,
    buchId: e.buchId,
    brettId: e.brettId,
    xCm: e.xCm,
    lage: e.lage,
    liegtAuf: istText(e.liegtAuf) ? e.liegtAuf : null,
    fixiert: e.fixiert === true || e.fixiert === 1,
  };
}

/**
 * Regal aus gespeicherten Daten; ungültig → undefined. Objekte auf unbekannten Brettern und doppelte Bücher
 * (höchstens einmal je Bibliothek, REQ-132) werden verworfen.
 */
export function regalAusDaten(daten: unknown): Regal | undefined {
  const e = (daten ?? {}) as Record<string, unknown>;
  if (!istText(e.listeId)) return undefined;
  const ein = (e.einstellungen ?? {}) as Record<string, unknown>;
  const einstellungen: RegalEinstellungen = {
    brettabstandCm: istZahl(ein.brettabstandCm) && ein.brettabstandCm > 0 ? ein.brettabstandCm : STANDARD_BRETTABSTAND_CM,
    wand: istText(ein.wand) ? ein.wand : STANDARD_WAND,
    brett: istText(ein.brett) ? ein.brett : STANDARD_BRETT_ART,
    ...(istText(ein.wandBild) ? { wandBild: ein.wandBild } : {}),
    ...(kopfschriftVon(ein) === 'hell' ? { kopfschrift: 'hell' as const } : {}),
  };
  const bretter = (Array.isArray(e.bretter) ? e.bretter : []).map(brettAusDaten).filter((b): b is RegalBrett => b !== undefined);
  const brettIds = new Set(bretter.map((b) => b.id));
  const gesehen = new Set<string>();
  const objekte: RegalObjekt[] = [];
  for (const o of (Array.isArray(e.objekte) ? e.objekte : []).map(objektAusDaten)) {
    if (!o || !brettIds.has(o.brettId) || gesehen.has(o.buchId)) continue;
    gesehen.add(o.buchId);
    objekte.push(o);
  }
  return { listeId: e.listeId, einstellungen, bretter, objekte };
}

/** Tiefe Kopie. */
export const regalKopie = (r: Regal): Regal => ({
  listeId: r.listeId,
  einstellungen: { ...r.einstellungen },
  bretter: r.bretter.map((b) => ({ ...b })),
  objekte: r.objekte.map((o) => ({ ...o })),
});

/** Bücher der Liste, die nicht im Regal stehen („nicht ausgestellt“, abgeleitet, REQ-132). */
export function nichtAusgestellt(listeBuchIds: Iterable<string>, regal: Pick<Regal, 'objekte'>): string[] {
  const im = new Set(regal.objekte.map((o) => o.buchId));
  return [...listeBuchIds].filter((id) => !im.has(id));
}

/** Ausgestellt = steht im Regal. */
export const istAusgestellt = (regal: Pick<Regal, 'objekte'>, buchId: string): boolean => regal.objekte.some((o) => o.buchId === buchId);

/** Nur Bücher der Liste bleiben im Regal; was auf entfernten lag, rutscht nach wie bei `ohneBuch` (REQ-132, REQ-140). */
export function aufListeBeschraenken(regal: Regal, inListe: ReadonlySet<string>): Regal {
  return regal.objekte.filter((o) => !inListe.has(o.buchId)).reduce((r, o) => ohneBuch(r, o.buchId), regal);
}

/**
 * Entfernt alle Objekte eines Buches. Was darauf lag, rutscht lückenlos nach und liegt danach auf der Unterlage des
 * entfernten Objekts bzw. auf dem Brett (REQ-140). Das seitliche Nachrutschen braucht die Buchmaße und erfolgt beim
 * Laden des Regals (`regalBereinigen`, src/bibliothek/logik.ts).
 */
export function ohneBuch(regal: Regal, buchId: string): Regal {
  const weg = new Map(regal.objekte.filter((o) => o.buchId === buchId).map((o) => [o.id, o.liegtAuf]));
  if (weg.size === 0) return regal;
  return {
    ...regal,
    objekte: regal.objekte.filter((o) => !weg.has(o.id)).map((o) => (o.liegtAuf && weg.has(o.liegtAuf) ? { ...o, liegtAuf: weg.get(o.liegtAuf) ?? null } : o)),
  };
}
