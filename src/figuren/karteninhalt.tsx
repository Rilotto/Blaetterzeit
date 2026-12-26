import type { ReactNode } from 'react';
import {
  beziehungenVon,
  giltIn,
  refText,
  standIn,
  STECKBRIEF,
  szenenSortieren,
  zitateDerFigur,
  type BuchRef,
  type Figur,
  type KartenBild,
  type Ort,
  type SteckbriefId,
  type Szene,
} from '@/domain/figuren';
import { seitenText, zitatAnzeige } from '@/domain/zitat';
import { Ausschnitt, HOCH, QUER } from './bausteine';
import type { FigurenBereit, KartenZiel } from './useFiguren';

// Fertige Inhalte der Karten für Figur, Ort und Szene (REQ-192 bis REQ-194, REQ-197): nur Ausgefülltes, nur was in diesem
// Band bekannt ist. Die Gestaltung macht ein Stil-Baustein (kartenstile.tsx), der nur diese Inhalte kennt.

/** Eigenschaften für `<button {...knopf}>`: Kennung und Antippen. */
export type Knopf = { onClick: () => void } & Record<`data-${string}`, string>;

/** Antippbare andere Karte. */
export interface Verweis {
  id: string;
  name: string;
  /** Füllt die Breite seines Elternelements (Figuren 2:3, Orte 3:2); ohne Bild der Anfangsbuchstabe. */
  bild: (radius?: number) => ReactNode;
  mitBild: boolean;
  knopf: Knopf;
}

export interface BeziehungInhalt extends Verweis {
  notiz?: string;
  einseitig: boolean;
  /** Ältester zuerst, z. B. „Feinde, Band 1“; an das Element `standAttribute(stand)`. */
  staende: { text: string; aktuell: boolean }[];
}

export interface SzeneInhalt {
  id: string;
  titel: string;
  text?: string;
  /** „Band 1, S. 112“. */
  stelle: string;
  /** Nur auf der Karte einer Figur. */
  ort?: string;
  /** 3:2; fehlt ohne Bild. */
  bild?: ReactNode;
  knopf: Knopf;
}

/** Abschnitt der Karte; das umschließende Element bekommt `abschnittAttribute(abschnitt)`. Ohne `titel` keine Überschrift. */
export type KartenAbschnitt = { titel?: string } & (
  | { art: 'zeilen'; id: 'steckbrief'; zeilen: { name: string; wert: string; feld?: SteckbriefId }[] }
  | { art: 'worte'; id: 'eigenschaften'; worte: string[] }
  | { art: 'text'; id: 'beschreibung' | 'eindruck' | 'wunschbesetzung'; text: string }
  | { art: 'beziehungen'; id: 'beziehungen'; eintraege: BeziehungInhalt[] }
  /** `neu`: „+ Szene“, auch ohne Szenen. */
  | { art: 'szenen'; id: 'szenen'; eintraege: SzeneInhalt[]; neu?: Knopf }
  | { art: 'verweise'; id: 'orte' | 'figuren'; eintraege: Verweis[] }
  | { art: 'zitate'; id: 'zitate'; eintraege: { id: string; text: string; stelle: string }[] }
);

export interface KartenInhalt {
  art: 'figur' | 'ort' | 'szene';
  id: string;
  name: string;
  liebling: boolean;
  /** Nur Figur. */
  beinamen?: string;
  /** Rolle der Figur bzw. Art des Ortes. */
  rolle?: string;
  /** „Band 1“ bzw. Titel des Buches, in dem Figur, Ort oder Szene zuerst vorkommt; für die Bildunterschrift. */
  seit: string;
  /** Nur Szene: „Band 2, S. 87“. */
  stelle?: string;
  /** Nur Szene: ihr Ort. */
  ort?: Verweis;
  /** Hauptfoto zuerst. */
  bilder: KartenBild[];
  verhaeltnis: number;
  abschnitte: KartenAbschnitt[];
}

export const abschnittAttribute = (a: KartenAbschnitt): Record<string, string> => ({ 'data-karte-abschnitt': a.id });
export const standAttribute = (s: { aktuell: boolean }): Record<string, string> => ({ 'data-beziehung-stand': '', ...(s.aktuell ? { 'data-aktuell': 'true' } : {}) });

export function kartenInhalt(f: FigurenBereit, ziel: KartenZiel): KartenInhalt | undefined {
  const { buch, stand } = f;
  const { buecher } = stand;
  const stelle = (ref: BuchRef, seite?: number): string => refText(ref, buch, buecher) + (seite === undefined ? '' : `, ${seitenText(seite)}`);
  const verweis = (k: Figur | Ort): Verweis => ({
    id: k.id,
    name: k.name,
    bild: (radius = 10) => <Ausschnitt bild={k.bilder[0]} name={k.name} laden={f.ausschnitt} verhaeltnis={k.art === 'figur' ? HOCH : QUER} radius={radius} buchstabe="abschnitt" schatten={radius > 0} />,
    mitBild: k.bilder.length > 0,
    knopf: { 'data-karte-verweis': k.id, onClick: () => f.oeffnen({ art: k.art, id: k.id }) },
  });
  const szene = (s: Szene, ort: Ort, mitOrt: boolean): SzeneInhalt => ({
    id: s.id,
    titel: s.titel,
    text: s.text,
    stelle: stelle(s.buch, s.seite),
    ...(mitOrt ? { ort: ort.name } : {}),
    ...(s.bilder[0] ? { bild: <Ausschnitt bild={s.bilder[0]} name={s.titel} laden={f.ausschnitt} verhaeltnis={QUER} radius={0} schatten={false} /> } : {}),
    knopf: { 'data-szene': s.id, onClick: () => f.oeffnen({ art: 'szene', ortId: ort.id, id: s.id }) },
  });
  const bekannt = (szenen: readonly Szene[]) => szenen.filter((s) => giltIn(s.buch, buch, buecher));
  const dabei = (ids: readonly string[], titel: string): KartenAbschnitt[] => {
    const eintraege = f.figuren.filter((x) => ids.includes(x.id)).map(verweis);
    return eintraege.length > 0 ? [{ art: 'verweise', id: 'figuren', titel, eintraege }] : [];
  };
  const text = (id: 'beschreibung' | 'eindruck' | 'wunschbesetzung', titel: string | undefined, t: string | undefined): KartenAbschnitt[] =>
    t ? [{ art: 'text', id, titel, text: t }] : [];

  if (ziel.art === 'szene') {
    const ort = f.ortVon(ziel.ortId);
    const s = f.szeneVon(ziel.ortId, ziel.id);
    if (!ort || !s) return undefined;
    return {
      art: 'szene',
      id: s.id,
      name: s.titel,
      liebling: false,
      seit: stelle(s.buch),
      stelle: stelle(s.buch, s.seite),
      ort: verweis(ort),
      bilder: s.bilder,
      verhaeltnis: QUER,
      abschnitte: [...text('beschreibung', 'Was passiert', s.text), ...dabei(s.figurIds, 'Mit dabei')],
    };
  }

  if (ziel.art === 'ort') {
    const ort = f.ortVon(ziel.id);
    if (!ort) return undefined;
    return {
      art: 'ort',
      id: ort.id,
      name: ort.name,
      liebling: false,
      rolle: ort.ortsart,
      seit: stelle(ort.erstes),
      bilder: ort.bilder,
      verhaeltnis: QUER,
      abschnitte: [
        { art: 'zeilen', id: 'steckbrief', zeilen: [{ name: 'Erstes Auftreten', wert: stelle(ort.erstes) }] },
        ...text('beschreibung', undefined, ort.beschreibung),
        {
          art: 'szenen',
          id: 'szenen',
          titel: 'Szenen',
          eintraege: szenenSortieren(bekannt(ort.szenen), buecher).map((s) => szene(s, ort, false)),
          neu: { 'data-szene-neu': '', onClick: () => f.setBlatt({ art: 'szene', ortId: ort.id }) },
        },
        ...dabei(ort.figurIds, 'Figuren hier'),
      ],
    };
  }

  const figur = f.figuren.find((x) => x.id === ziel.id);
  if (!figur) return undefined;
  const status = standIn(figur.status, buch, buecher)?.wert;
  const beziehungen = beziehungenVon(figur.id, stand.beziehungen, f.figuren, buch, buecher);
  const szenenOrte = f.orte.flatMap((ort) => bekannt(ort.szenen).filter((s) => s.figurIds.includes(figur.id)).map((s) => ({ s, ort })));
  const szenen = szenenSortieren(szenenOrte.map((x) => x.s), buecher).map((s) => szene(s, szenenOrte.find((x) => x.s === s)!.ort, true));
  const orte = f.orte.filter((o) => o.figurIds.includes(figur.id)).map(verweis);
  const zitate = zitateDerFigur(figur.id, stand.zitate, buch, buecher);
  return {
    art: 'figur',
    id: figur.id,
    name: figur.name,
    liebling: figur.liebling === true,
    beinamen: figur.beinamen,
    rolle: figur.rolle,
    seit: stelle(figur.erstes),
    bilder: figur.bilder,
    verhaeltnis: HOCH,
    abschnitte: [
      {
        art: 'zeilen',
        id: 'steckbrief',
        zeilen: [
          ...STECKBRIEF.flatMap((s) => (figur.steckbrief[s.id] ? [{ name: s.text, wert: figur.steckbrief[s.id]!, feld: s.id }] : [])),
          ...figur.eigene,
          ...(status ? [{ name: 'Status', wert: status }] : []),
          { name: 'Erstes Auftreten', wert: stelle(figur.erstes) },
        ],
      },
      ...(figur.eigenschaften.length > 0 ? [{ art: 'worte' as const, id: 'eigenschaften' as const, titel: 'Eigenschaften', worte: figur.eigenschaften }] : []),
      ...(beziehungen.length > 0
        ? [
            {
              art: 'beziehungen' as const,
              id: 'beziehungen' as const,
              titel: 'Beziehungen',
              eintraege: beziehungen.map(({ beziehung, andere, staende }): BeziehungInhalt => {
                const v = verweis(andere);
                return {
                  ...v,
                  id: beziehung.id,
                  knopf: { ...v.knopf, 'data-beziehung': beziehung.id },
                  notiz: staende[staende.length - 1].notiz,
                  einseitig: !beziehung.gegenseitig,
                  staende: staende.map((s, i) => ({ text: `${s.art}, ${stelle(s.ab)}`, aktuell: i === staende.length - 1 })),
                };
              }),
            },
          ]
        : []),
      ...(szenen.length > 0 ? [{ art: 'szenen' as const, id: 'szenen' as const, titel: 'Szenen', eintraege: szenen }] : []),
      ...(orte.length > 0 ? [{ art: 'verweise' as const, id: 'orte' as const, titel: 'Orte', eintraege: orte }] : []),
      ...(zitate.length > 0
        ? [
            {
              art: 'zitate' as const,
              id: 'zitate' as const,
              titel: 'Zitate',
              eintraege: zitate.map((z) => ({ id: z.id, text: zitatAnzeige(z.text), stelle: stelle({ buchId: z.buchId, titel: '' }, z.seite) })),
            },
          ]
        : []),
      ...text('eindruck', 'Mein Eindruck', figur.eindruck),
      ...text('wunschbesetzung', 'Wunschbesetzung', figur.wunschbesetzung),
    ],
  };
}
