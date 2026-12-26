/**
 * Figuren, Orte, Szenen und Beziehungen (REQ-190 bis REQ-197): Datenmodell und Regeln ohne Darstellung und Speicher.
 * Karten gelten sagaweit; zu welcher Saga bzw. welchem Buch eine Karte gehört, ändert nur `sagaAbgleichen`.
 */
import { bandNormal, bandText, istBandnummer, type Buch } from './buch';
import { listenDesBuches, type Liste, type Zugehoerigkeit } from './listen';
import type { Zitat } from './zitat';

export const ROLLEN = ['Hauptfigur', 'Love Interest', 'Nebenfigur', 'Antagonist'] as const;
export const HAUPTFIGUR = ROLLEN[0];
export const BEZIEHUNGSARTEN = ['Familie', 'Freunde', 'Liebe', 'Feinde', 'Verbündete', 'Mentor'] as const;

export const STATUS = ['lebt', 'verstorben', 'verschollen', 'unbekannt'] as const;
export type StatusId = (typeof STATUS)[number];

/** Feste Felder des Steckbriefs in Anzeigereihenfolge (REQ-191). */
export const STECKBRIEF = [
  { id: 'alter', text: 'Alter' },
  { id: 'geburtstag', text: 'Geburtstag' },
  { id: 'pronomen', text: 'Pronomen' },
  { id: 'spezies', text: 'Spezies/Volk' },
  { id: 'beruf', text: 'Beruf/Rang/Titel' },
  { id: 'zugehoerigkeit', text: 'Zugehörigkeit' },
  { id: 'faehigkeiten', text: 'Fähigkeiten/Magie' },
  { id: 'begleiter', text: 'Begleiter' },
  { id: 'aussehen', text: 'Aussehen' },
] as const;
export type SteckbriefId = (typeof STECKBRIEF)[number]['id'];

export const KARTENSTILE = ['reisetagebuch', 'filmplakat', 'sammelkarte'] as const;
export type Kartenstil = (typeof KARTENSTILE)[number];
export const KARTENSTIL_NAMEN: Record<Kartenstil, string> = { reisetagebuch: 'Reisetagebuch', filmplakat: 'Filmplakat', sammelkarte: 'Sammelkarte' };
/** Gespeicherter Kartenstil (Einstellung `kartenstil`, REQ-195); fehlend oder unbekannt: Reisetagebuch. */
export const kartenstilAus = (wert: string | undefined): Kartenstil => KARTENSTILE.find((s) => s === wert) ?? 'reisetagebuch';

/**
 * Buch, ab dem ein Eintrag gilt. Band und Titel sind der Stand beim Eintragen; sie zählen nur, wenn es das Buch nicht
 * mehr gibt (REQ-190).
 */
export interface BuchRef {
  buchId: string;
  band?: number;
  titel: string;
}

/** Kennungen in der Bildablage des FigurenRepository: ganzes Bild und Ausschnitt. */
export interface KartenBild {
  id: string;
  ausschnittId: string;
}

/** Stand eines veränderlichen Wertes ab einem Buch. */
export interface Stand<T> {
  ab: BuchRef;
  wert: T;
}

interface KarteBasis {
  id: string;
  /** Saga, der die Karte gehört; ohne gehört sie dem Buch `buchId`. */
  sagaId?: string;
  /** Buch, dem die Karte ohne Saga gehört. Mit Saga: das Buch, an das sie fällt, wenn es die Saga nicht mehr gibt. */
  buchId: string;
  /** ISO-Zeitpunkt. */
  angelegtAm: string;
  name: string;
  erstes: BuchRef;
  /** Das erste ist das Hauptfoto. */
  bilder: KartenBild[];
}

export interface Figur extends KarteBasis {
  art: 'figur';
  beinamen?: string;
  rolle?: string;
  liebling?: true;
  steckbrief: Partial<Record<SteckbriefId, string>>;
  eigene: { name: string; wert: string }[];
  /** `null`: Status abgewählt (REQ-191). */
  status: Stand<StatusId | null>[];
  eigenschaften: string[];
  eindruck?: string;
  wunschbesetzung?: string;
}

export interface Szene {
  id: string;
  titel: string;
  text?: string;
  buch: BuchRef;
  seite?: number;
  figurIds: string[];
  bilder: KartenBild[];
}

export interface Ort extends KarteBasis {
  art: 'ort';
  ortsart?: string;
  beschreibung?: string;
  figurIds: string[];
  szenen: Szene[];
}

export type Karte = Figur | Ort;

export interface BeziehungsStand {
  ab: BuchRef;
  art: string;
  notiz?: string;
}

/** Beziehung von einer Figur zu einer anderen; `gegenseitig` gilt sie auch umgekehrt (REQ-193). */
export interface Beziehung {
  id: string;
  vonId: string;
  zuId: string;
  gegenseitig: boolean;
  staende: BeziehungsStand[];
}

/** Was von einem Buch gebraucht wird. */
export type BuchAngabe = Pick<Buch, 'id' | 'titel' | 'bandnummer'>;

export interface SagaStand {
  listen: readonly Liste[];
  zugehoerigkeiten: readonly Zugehoerigkeit[];
  buecher: readonly BuchAngabe[];
}

// ---------- Gespeicherte Daten ----------

// Streng: Was nicht vollständig verstanden wird, gilt als unlesbar. Stillschweigend Weggelassenes ginge beim nächsten
// Speichern verloren, samt Bildern.
type Daten = Record<string, unknown>;
const fehler = (feld: string): never => {
  throw new Error(`Ungültig: ${feld}`);
};
const objekt = (w: unknown, feld: string): Daten => (typeof w === 'object' && w !== null && !Array.isArray(w) ? (w as Daten) : fehler(feld));
const liste = <T>(w: unknown, feld: string, lesen: (e: unknown) => T): T[] => (Array.isArray(w) ? w.map(lesen) : fehler(feld));
const text = (w: unknown, feld: string): string => (typeof w === 'string' ? w : fehler(feld));
const pflicht = (w: unknown, feld: string): string => text(w, feld).trim() || fehler(feld);
/** Freiwillige Texte: leere entfallen. */
const texte = <K extends string>(d: Daten, ...felder: readonly K[]): Partial<Record<K, string>> => {
  const e: Partial<Record<K, string>> = {};
  for (const f of felder) if (d[f] !== undefined && text(d[f], f).trim() !== '') e[f] = d[f] as string;
  return e;
};
const ids = (w: unknown, feld: string): string[] => [...new Set(liste(w, feld, (e) => pflicht(e, feld)))];

function ref(w: unknown): BuchRef {
  const d = objekt(w, 'Buchbezug');
  if (d.band !== undefined && !istBandnummer(d.band)) fehler('band');
  return { buchId: pflicht(d.buchId, 'buchId'), ...(d.band === undefined ? {} : { band: bandNormal(d.band as number) }), titel: text(d.titel, 'titel') };
}

const bilder = (w: unknown): KartenBild[] =>
  liste(w, 'bilder', (e) => {
    const d = objekt(e, 'bild');
    return { id: pflicht(d.id, 'bild'), ausschnittId: pflicht(d.ausschnittId, 'ausschnitt') };
  });

function szene(w: unknown): Szene {
  const d = objekt(w, 'szene');
  if (d.seite !== undefined && !(Number.isInteger(d.seite) && (d.seite as number) >= 1)) fehler('seite');
  return {
    id: pflicht(d.id, 'szene'),
    titel: pflicht(d.titel, 'titel'),
    ...texte(d, 'text'),
    buch: ref(d.buch),
    ...(d.seite === undefined ? {} : { seite: d.seite as number }),
    figurIds: ids(d.figurIds, 'figurIds'),
    bilder: bilder(d.bilder),
  };
}

function karte(w: unknown): Karte {
  const d = objekt(w, 'karte');
  if (Number.isNaN(Date.parse(text(d.angelegtAm, 'angelegtAm')))) fehler('angelegtAm');
  const basis: KarteBasis = {
    id: pflicht(d.id, 'id'),
    ...(d.sagaId === undefined ? {} : { sagaId: pflicht(d.sagaId, 'sagaId') }),
    buchId: pflicht(d.buchId, 'buchId'),
    angelegtAm: d.angelegtAm as string,
    name: pflicht(d.name, 'name'),
    erstes: ref(d.erstes),
    bilder: bilder(d.bilder),
  };
  if (d.art === 'ort') {
    return { ...basis, art: 'ort', ...texte(d, 'ortsart', 'beschreibung'), figurIds: ids(d.figurIds, 'figurIds'), szenen: liste(d.szenen, 'szenen', szene) };
  }
  if (d.art !== 'figur') return fehler('art');
  return {
    ...basis,
    art: 'figur',
    ...texte(d, 'beinamen', 'rolle', 'eindruck', 'wunschbesetzung'),
    ...(d.liebling === true ? { liebling: true } : {}),
    steckbrief: texte(objekt(d.steckbrief, 'steckbrief'), ...STECKBRIEF.map((s) => s.id)),
    eigene: liste(d.eigene, 'eigene', (e) => {
      const f = objekt(e, 'eigene');
      return { name: text(f.name, 'eigene'), wert: text(f.wert, 'eigene') };
    }).filter((f) => f.name.trim() !== '' || f.wert.trim() !== ''),
    status: liste(d.status, 'status', (e) => {
      const s = objekt(e, 'status');
      return { ab: ref(s.ab), wert: s.wert === null ? null : (STATUS.find((x) => x === s.wert) ?? fehler('status')) };
    }),
    eigenschaften: ids(d.eigenschaften, 'eigenschaften'),
  };
}

function beziehung(w: unknown): Beziehung {
  const d = objekt(w, 'beziehung');
  const staende = liste(d.staende, 'staende', (e): BeziehungsStand => {
    const s = objekt(e, 'stand');
    return { ab: ref(s.ab), art: pflicht(s.art, 'art'), ...texte(s, 'notiz') };
  });
  if (staende.length === 0 || typeof d.gegenseitig !== 'boolean' || d.vonId === d.zuId) fehler('beziehung');
  return { id: pflicht(d.id, 'id'), vonId: pflicht(d.vonId, 'vonId'), zuId: pflicht(d.zuId, 'zuId'), gegenseitig: d.gegenseitig as boolean, staende };
}

const versuchen = <T>(lesen: () => T): T | undefined => {
  try {
    return lesen();
  } catch {
    return undefined;
  }
};

/** Prüft und kopiert eine gespeicherte bzw. übergebene Karte; nicht vollständig verstanden → `undefined`. */
export const karteAusDaten = (daten: unknown): Karte | undefined => versuchen(() => karte(daten));
export const beziehungAusDaten = (daten: unknown): Beziehung | undefined => versuchen(() => beziehung(daten));

/** Alle Bildkennungen der Karte samt Szenen, ganze Bilder und Ausschnitte. */
export const kartenBildIds = (k: Karte | undefined): string[] =>
  k ? [...k.bilder, ...(k.art === 'ort' ? k.szenen.flatMap((s) => s.bilder) : [])].flatMap((b) => [b.id, b.ausschnittId]) : [];

// ---------- Buchbezug und Spoilerschutz (REQ-190) ----------

const bandVon = (b: BuchAngabe): number | undefined => (istBandnummer(b.bandnummer) ? bandNormal(b.bandnummer) : undefined);

export function refVon(buch: BuchAngabe): BuchRef {
  const band = bandVon(buch);
  return { buchId: buch.id, ...(band === undefined ? {} : { band }), titel: buch.titel };
}

/** Aktueller Band und Titel des Buches; gibt es das Buch nicht mehr, der gespeicherte Stand. */
export function refAktuell(r: BuchRef, buecher: readonly BuchAngabe[]): BuchRef {
  const buch = buecher.find((b) => b.id === r.buchId);
  return buch ? refVon(buch) : r;
}

/** Ist der Eintrag in `buch` schon bekannt? Ohne Bandnummer auf einer der beiden Seiten gibt es keine Reihenfolge: ja. */
export function giltIn(r: BuchRef, buch: BuchAngabe, buecher: readonly BuchAngabe[]): boolean {
  const ab = refAktuell(r, buecher).band;
  const band = bandVon(buch);
  return r.buchId === buch.id || ab === undefined || band === undefined || ab <= band;
}

/** „Band 2“; der Buchtitel, wenn einem der beiden Bücher die Bandnummer fehlt. */
export function refText(r: BuchRef, buch: BuchAngabe, buecher: readonly BuchAngabe[]): string {
  const { band, titel } = refAktuell(r, buecher);
  return band === undefined || bandVon(buch) === undefined ? titel : `Band ${bandText(band)}`;
}

/** Gehört die Karte zu dem Buch bzw. einer seiner Sagas (ohne Spoilerschutz)? */
export const gehoertZu = (k: Karte, buchId: string, zug: readonly Zugehoerigkeit[]): boolean =>
  k.sagaId === undefined ? k.buchId === buchId : zug.some((z) => z.listeId === k.sagaId && z.buchId === buchId);

/**
 * Karten, die in `buch` zu sehen sind: ab dem „Ersten Auftreten“. Ohne Saga ist die Karte in ihrem Buch immer zu sehen,
 * sonst wäre sie nirgends mehr erreichbar, wenn das Buch ihres ersten Auftretens gelöscht ist.
 */
export const sichtbareKarten = <K extends Karte>(karten: readonly K[], buch: BuchAngabe, zug: readonly Zugehoerigkeit[], buecher: readonly BuchAngabe[]): K[] =>
  karten.filter((k) => gehoertZu(k, buch.id, zug) && (k.sagaId === undefined || giltIn(k.erstes, buch, buecher)));

const nachAnlegen = (a: Karte, b: Karte): number =>
  Date.parse(a.angelegtAm) - Date.parse(b.angelegtAm) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const rang = (f: Figur): number => (f.liebling ? 0 : f.rolle === HAUPTFIGUR ? 1 : 2);

/** Lieblingsfiguren, dann Hauptfiguren, dann übrige; jeweils nach Anlegen. */
export const figurenSortieren = (figuren: readonly Figur[]): Figur[] => [...figuren].sort((a, b) => rang(a) - rang(b) || nachAnlegen(a, b));
export const orteSortieren = (orte: readonly Ort[]): Ort[] => [...orte].sort(nachAnlegen);

const vergleich = (a: number, b: number): number => (a === b ? 0 : a - b);

/** Nach Band und Seite; ohne Seite am Ende des Bandes, Bücher ohne Bandnummer am Schluss; sonst wie übergeben. */
function nachBandUndSeite<T extends { seite?: number }>(eintraege: readonly T[], refZu: (e: T) => BuchRef, buecher: readonly BuchAngabe[]): T[] {
  return eintraege
    .map((e) => ({ e, r: refAktuell(refZu(e), buecher) }))
    .sort(
      (a, b) =>
        vergleich(a.r.band ?? Infinity, b.r.band ?? Infinity) ||
        (a.r.band === undefined ? a.r.titel.localeCompare(b.r.titel, 'de') : 0) ||
        vergleich(a.e.seite ?? Infinity, b.e.seite ?? Infinity),
    )
    .map(({ e }) => e);
}

export const szenenSortieren = (szenen: readonly Szene[], buecher: readonly BuchAngabe[]): Szene[] => nachBandUndSeite(szenen, (s) => s.buch, buecher);

/** Mit der Figur verknüpfte Zitate, die in `buch` schon bekannt sind, nach Band und Seite (REQ-197). */
export function zitateDerFigur(figurId: string, zitate: readonly Zitat[], buch: BuchAngabe, buecher: readonly BuchAngabe[]): Zitat[] {
  const refZu = (z: Zitat): BuchRef => refAktuell({ buchId: z.buchId, titel: '' }, buecher);
  return nachBandUndSeite(zitate.filter((z) => z.figurId === figurId && giltIn(refZu(z), buch, buecher)), refZu, buecher);
}

// ---------- Stände mit Verlauf (REQ-191 Status, REQ-193 Beziehungen) ----------

/**
 * Alle in `buch` bekannten Stände in Bandreihenfolge, der aktuelle zuletzt. Ein Stand ohne Bandnummer bleibt hinter dem,
 * nach dem er eingetragen wurde.
 */
export function staendeBis<S extends { ab: BuchRef }>(staende: readonly S[], buch: BuchAngabe, buecher: readonly BuchAngabe[]): S[] {
  let band = 0;
  return staende
    .map((s) => ({ s, band: (band = refAktuell(s.ab, buecher).band ?? band) }))
    .sort((a, b) => a.band - b.band)
    .map(({ s }) => s)
    .filter((s) => giltIn(s.ab, buch, buecher));
}

export const standIn = <S extends { ab: BuchRef }>(staende: readonly S[], buch: BuchAngabe, buecher: readonly BuchAngabe[]): S | undefined =>
  staendeBis(staende, buch, buecher).at(-1);

/**
 * Ändert den in `buch` aktuellen Stand: `neu` ergänzt einen Stand ab diesem Buch, `ueberschreiben` ersetzt den alten und
 * lässt dessen Buch stehen. Stammt der aktuelle Stand schon aus diesem Buch, wird er immer ersetzt.
 */
export function standAendern<S extends { ab: BuchRef }>(
  staende: readonly S[],
  buch: BuchAngabe,
  neu: Omit<S, 'ab'>,
  modus: 'neu' | 'ueberschreiben',
  buecher: readonly BuchAngabe[],
): S[] {
  const alt = standIn(staende, buch, buecher);
  const mit = (ab: BuchRef) => ({ ...neu, ab }) as S;
  if (!alt || (modus === 'neu' && alt.ab.buchId !== buch.id)) return [...staende, mit(refVon(buch))];
  return staende.map((s) => (s === alt ? mit(alt.ab) : s));
}

export const beziehungAendern = (
  b: Beziehung,
  buch: BuchAngabe,
  neu: Omit<BeziehungsStand, 'ab'>,
  modus: 'neu' | 'ueberschreiben',
  buecher: readonly BuchAngabe[],
): Beziehung => ({ ...b, staende: standAendern(b.staende, buch, neu, modus, buecher) });

export interface BeziehungAnzeige {
  beziehung: Beziehung;
  andere: Figur;
  /** Bis zu diesem Buch bekannte Stände, der aktuelle zuletzt; nie leer. */
  staende: BeziehungsStand[];
}

/**
 * Beziehungen auf der Karte der Figur in `buch`: die von ihr ausgehenden und gegenseitige von anderen. `sichtbare`: die in
 * dem Buch sichtbaren Figuren; Beziehungen zu anderen fehlen.
 */
export function beziehungenVon(
  figurId: string,
  beziehungen: readonly Beziehung[],
  sichtbare: readonly Figur[],
  buch: BuchAngabe,
  buecher: readonly BuchAngabe[],
): BeziehungAnzeige[] {
  return beziehungen.flatMap((b) => {
    const andereId = b.vonId === figurId ? b.zuId : b.gegenseitig && b.zuId === figurId ? b.vonId : undefined;
    const andere = sichtbare.find((f) => f.id === andereId);
    const staende = staendeBis(b.staende, buch, buecher);
    return andere && staende.length > 0 ? [{ beziehung: b, andere, staende }] : [];
  });
}

// ---------- Zugehörigkeit zu Saga und Buch (REQ-190) ----------

/** Zugehörigkeit einer neuen Karte: die alphabetisch erste Saga des Buches, sonst nur das Buch. */
export function neueZugehoerigkeit(buchId: string, stand: Pick<SagaStand, 'listen' | 'zugehoerigkeiten'>): Pick<Karte, 'buchId' | 'sagaId'> {
  const saga = listenDesBuches(stand.listen, stand.zugehoerigkeiten, buchId, 'saga')[0];
  return saga ? { buchId, sagaId: saga.id } : { buchId };
}

/** Der Eingang selbst, wenn sich nichts geändert hat: So wird nur Geändertes gespeichert. */
const nurGeaendert = <T>(alt: T, neu: T): T => (JSON.stringify(alt) === JSON.stringify(neu) ? alt : neu);

/** Mit aktuellem Band und Titel an jedem Eintrag, dessen Buch es gibt. */
function karteAuffrischen(k: Karte, buecher: readonly BuchAngabe[]): Karte {
  const neu = (r: BuchRef) => refAktuell(r, buecher);
  const erstes = neu(k.erstes);
  return nurGeaendert(
    k,
    k.art === 'ort'
      ? { ...k, erstes, szenen: k.szenen.map((s) => ({ ...s, buch: neu(s.buch) })) }
      : { ...k, erstes, status: k.status.map((s) => ({ ...s, ab: neu(s.ab) })) },
  );
}

export const beziehungenAuffrischen = (beziehungen: readonly Beziehung[], buecher: readonly BuchAngabe[]): Beziehung[] =>
  beziehungen.map((b) => nurGeaendert(b, { ...b, staende: b.staende.map((s) => ({ ...s, ab: refAktuell(s.ab, buecher) })) }));

function zuhause(k: Karte, stand: SagaStand): Pick<Karte, 'buchId' | 'sagaId'> {
  const gibtEs = (id: string) => stand.buecher.some((b) => b.id === id);
  if (k.sagaId === undefined) return neueZugehoerigkeit(!gibtEs(k.buchId) && gibtEs(k.erstes.buchId) ? k.erstes.buchId : k.buchId, stand);
  const mitglieder = new Set(stand.zugehoerigkeiten.filter((z) => z.listeId === k.sagaId).map((z) => z.buchId));
  // Das Buch mit der niedrigsten Bandnummer; Bücher ohne Bandnummer zuletzt.
  const ersatz = stand.buecher.filter((b) => mitglieder.has(b.id)).sort((a, b) => vergleich(bandVon(a) ?? Infinity, bandVon(b) ?? Infinity))[0]?.id;
  const buchId = gibtEs(k.erstes.buchId) ? k.erstes.buchId : (ersatz ?? k.buchId);
  // Leere Saga ohne ein vorhandenes Buch, an das die Karte fallen könnte: Sie bleibt bei der Saga.
  return mitglieder.size > 0 || !gibtEs(buchId) ? { buchId, sagaId: k.sagaId } : neueZugehoerigkeit(buchId, stand);
}

/**
 * Bringt die Zugehörigkeit aller Karten auf den Stand der Sagas und frischt Band und Titel der Buchbezüge auf. Eine Karte
 * bleibt bei ihrer Saga, solange diese Bücher hat; gibt es sie nicht mehr oder ist sie leer, fällt die Karte an das Buch
 * ihres ersten Auftretens, ersatzweise an das zuletzt in der Saga
 * vorhandene Buch mit der niedrigsten Bandnummer. Karten ohne Saga gehen mit ihrem Buch in eine Saga.
 * Gelöscht wird hier nie etwas; unveränderte Karten bleiben dasselbe Objekt.
 */
export function sagaAbgleichen(karten: readonly Karte[], stand: SagaStand): Karte[] {
  return karten.map((k) => {
    const frisch = karteAuffrischen(k, stand.buecher);
    const heim = zuhause(k, stand);
    if (heim.sagaId === k.sagaId && heim.buchId === k.buchId) return frisch;
    const { sagaId: _alt, ...rest } = frisch;
    void _alt;
    return { ...rest, ...heim } as Karte;
  });
}

/**
 * Stand nach dem Löschen eines Buches, berechnet solange es noch da ist: Band und Titel stehen an allen Einträgen, Karten
 * seiner Sagas bleiben. `loeschen`: Karten, die nur diesem Buch gehörten.
 */
export function vorBuchLoeschen(karten: readonly Karte[], buchId: string, stand: SagaStand): { karten: Karte[]; loeschen: string[] } {
  // Noch nicht übernommene Karten zuerst in ihre Saga; Karten mit Saga hier nicht lösen (Wiederholung nach einem Abbruch).
  const vorher = karten.map((k) => (k.sagaId === undefined ? sagaAbgleichen([k], stand)[0] : karteAuffrischen(k, stand.buecher)));
  const danach = sagaAbgleichen(vorher, {
    listen: stand.listen,
    zugehoerigkeiten: stand.zugehoerigkeiten.filter((z) => z.buchId !== buchId),
    buecher: stand.buecher.filter((b) => b.id !== buchId),
  });
  return { karten: danach, loeschen: danach.filter((k) => k.sagaId === undefined && k.buchId === buchId).map((k) => k.id) };
}

// ---------- Löschen und Zitate (REQ-191, REQ-197) ----------

/** Folgen des Löschens einer Figur: geänderte Orte (ohne die Figur), wegfallende Beziehungen, Zitate nur noch mit Namen. */
export function figurEntfernen(
  figurId: string,
  bestand: { karten: readonly Karte[]; beziehungen: readonly Beziehung[]; zitate: readonly Zitat[] },
): { orte: Ort[]; beziehungIds: string[]; zitate: Zitat[] } {
  const ohne = (alle: readonly string[]) => alle.filter((id) => id !== figurId);
  return {
    orte: bestand.karten
      .filter((k): k is Ort => k.art === 'ort' && [k, ...k.szenen].some((x) => x.figurIds.includes(figurId)))
      .map((o) => ({ ...o, figurIds: ohne(o.figurIds), szenen: o.szenen.map((s) => ({ ...s, figurIds: ohne(s.figurIds) })) })),
    beziehungIds: bestand.beziehungen.filter((b) => b.vonId === figurId || b.zuId === figurId).map((b) => b.id),
    zitate: bestand.zitate
      .filter((z) => z.figurId === figurId)
      .map(({ figurId: _alt, ...z }) => {
        void _alt;
        return z;
      }),
  };
}

const vergleichsform = (t: string): string => t.normalize('NFC').trim().toLocaleLowerCase('de');

/**
 * Zitate, die sich beim Sichern der Figur ändern: Verknüpfte übernehmen den Namen; unverknüpfte mit genau diesem Namen
 * werden verknüpft, wenn ihr Buch zur Figur gehört und dort keine andere so heißt. „Nur als Text“ Eingetragenes bleibt.
 */
export function zitateVerknuepfen(
  figur: Figur,
  zitate: readonly Zitat[],
  figuren: readonly Figur[],
  zug: readonly Zugehoerigkeit[],
): Zitat[] {
  const name = vergleichsform(figur.name);
  const gleichnamige = figuren.filter((f) => f.id !== figur.id && vergleichsform(f.name) === name);
  return zitate
    .filter((z) => {
      if (z.figurId !== undefined) return z.figurId === figur.id && z.sprecher !== figur.name;
      if (z.nurText || z.sprecher === undefined || vergleichsform(z.sprecher) !== name) return false;
      return gehoertZu(figur, z.buchId, zug) && !gleichnamige.some((f) => gehoertZu(f, z.buchId, zug));
    })
    .map((z) => ({ ...z, sprecher: figur.name, figurId: figur.id }));
}

/** Figuren, deren Name oder Beiname die Eingabe enthält. Leere Eingabe: keine. `sichtbare`: im geöffneten Buch sichtbare. */
export function figurVorschlaege(eingabe: string, sichtbare: readonly Figur[]): Figur[] {
  const suche = vergleichsform(eingabe);
  return suche === '' ? [] : sichtbare.filter((f) => [f.name, f.beinamen ?? ''].some((t) => vergleichsform(t).includes(suche)));
}
