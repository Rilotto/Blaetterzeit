import { useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import Symbolbild from '@/components/Symbolbild';
import { verschieben, zielIndex } from '@/domain/reihenfolge';
import { stilRolle, abstand, abstandsraster, detailsFarbe } from '@/theme';
import { listeStil, zeileNameStil, zeileStil } from './blattStil';
import { Marke } from './FensterDesign';

/**
 * Zeilenraster in px (Zeilenhöhe + Lücke), falls die Zeilen nicht messbar sind (z. B. ohne Layout).
 * Ziehen um mehr als ein halbes Raster verschiebt die Zeile um einen Platz (REQ-155).
 */
export const ZEILEN_RASTER = 44 + abstandsraster.s;

interface Ziehen {
  /** Index der gezogenen Zeile in der Reihenfolge beim Greifen. */
  index: number;
  /** Reihenfolge der IDs beim Greifen. */
  ids: string[];
  start: number;
  versatz: number;
  /** Platz jeder Zeile in px (Höhe + Lücke), beim Greifen gemessen. */
  raster: number[];
}

interface Props<T extends { id: string }> {
  /** Einträge in der angezeigten Reihenfolge. */
  eintraege: readonly T[];
  name: (eintrag: T) => string;
  /** Ob Ziehen und Pfeiltasten wirken. */
  verschiebbar: boolean;
  /** Neue Reihenfolge der IDs nach dem Loslassen bzw. nach einer Pfeiltaste. */
  onReihenfolge: (ids: string[]) => void;
  label: string;
  listeAttribute?: Record<string, string>;
  zeileAttribute: (id: string) => Record<string, string>;
  griffAttribute: (id: string) => Record<string, string>;
  /** Inhalt rechts neben dem Griff. */
  children: (eintrag: T) => ReactNode;
  /** Zusätzlicher Inhalt unter der Zeile; wandert beim Ziehen mit. */
  zusatz?: (eintrag: T) => ReactNode;
}

/**
 * Liste, deren Zeilen sich am Griff „≡“ ziehen lassen (REQ-155, REQ-178, REQ-180): Die Zeile folgt dem Finger, die
 * übrigen weichen aus. Am Griff verschieben auch die Pfeiltasten um einen Platz.
 */
export default function SortierListe<T extends { id: string }>({
  eintraege,
  name,
  verschiebbar,
  onReihenfolge,
  label,
  listeAttribute,
  zeileAttribute,
  griffAttribute,
  children,
  zusatz,
}: Props<T>) {
  const zeilenRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const [ziehen, setZiehen] = useState<Ziehen | null>(null);
  // Ziehzustand zusätzlich im Ref: jedes Zeigerereignis sieht den aktuellen Stand, auch wenn mehrere
  // Ereignisse ohne Neuzeichnen dazwischen eintreffen. Der State dient nur der Darstellung.
  const ziehRef = useRef<Ziehen | null>(null);
  const ziehenSetzen = (z: Ziehen | null) => {
    ziehRef.current = z;
    setZiehen(z);
  };
  const neueReihenfolge = (ids: readonly string[], von: number, nach: number) => {
    if (verschiebbar && von !== nach) onReihenfolge(verschieben(ids, von, nach));
  };
  const griffStart = (index: number) => (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!verschiebbar || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const ids = eintraege.map((a) => a.id);
    ziehenSetzen({ index, ids, start: e.clientY, versatz: 0, raster: zeilenRaster(ids.map((id) => zeilenRef.current.get(id))) });
  };
  const griffBewegen = (e: ReactPointerEvent<HTMLDivElement>) => {
    const z = ziehRef.current;
    if (!z) return;
    e.preventDefault();
    const versatz = e.clientY - z.start;
    if (Number.isFinite(versatz)) ziehenSetzen({ ...z, versatz });
  };
  const griffEnde = (e: ReactPointerEvent<HTMLDivElement>) => {
    const z = ziehRef.current;
    if (!z) return;
    const versatz = Number.isFinite(e.clientY - z.start) ? e.clientY - z.start : z.versatz;
    ziehenSetzen(null);
    neueReihenfolge(z.ids, z.index, zielIndex(z.raster, z.index, versatz));
  };
  const griffAbbrechen = () => ziehenSetzen(null);
  const griffTaste = (index: number) => (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const nach = e.key === 'ArrowUp' ? index - 1 : e.key === 'ArrowDown' ? index + 1 : index;
    if (nach === index || nach < 0 || nach >= eintraege.length) return;
    e.preventDefault();
    neueReihenfolge(eintraege.map((a) => a.id), index, nach);
  };
  const ziel = ziehen ? zielIndex(ziehen.raster, ziehen.index, ziehen.versatz) : -1;
  const zeilenVersatz = (i: number): number => {
    if (!ziehen) return 0;
    if (i === ziehen.index) return ziehen.versatz;
    const platz = ziehen.raster[ziehen.index];
    if (ziehen.index < i && i <= ziel) return -platz;
    if (ziel <= i && i < ziehen.index) return platz;
    return 0;
  };

  return (
    <div role="group" aria-label={label} {...listeAttribute} style={listeStil}>
      {eintraege.map((a, i) => {
        const gezogen = ziehen?.index === i;
        const unten = zusatz?.(a);
        return (
          <div
            key={a.id}
            ref={(el) => {
              if (el) zeilenRef.current.set(a.id, el);
              else zeilenRef.current.delete(a.id);
            }}
            {...zeileAttribute(a.id)}
            data-gezogen={gezogen ? 'true' : undefined}
            style={rahmenStil(zeilenVersatz(i), gezogen, ziehen !== null)}
          >
            <div style={zeileReiheStil}>
              <div
                role="button"
                tabIndex={0}
                aria-label={`„${name(a)}“ verschieben`}
                aria-roledescription="Griff"
                {...griffAttribute(a.id)}
                onPointerDown={griffStart(i)}
                onPointerMove={griffBewegen}
                onPointerUp={griffEnde}
                onPointerCancel={griffAbbrechen}
                onLostPointerCapture={griffAbbrechen}
                onKeyDown={griffTaste(i)}
                style={griffKnopfStil(gezogen)}
              >
                <Symbolbild name="griff" farbe={detailsFarbe('zeilePfeil')} groesse={22} />
              </div>
              {children(a)}
            </div>
            {unten ? <div style={zusatzStil}>{unten}</div> : null}
          </div>
        );
      })}
    </div>
  );
}

/** Zeile mit Haken bzw. leerem Kreis; Antippen schaltet um (REQ-114, REQ-178). */
export function HakenZeile({
  name,
  an,
  onUmschalten,
  attribute,
  nameAttribute,
}: {
  name: string;
  an: boolean;
  onUmschalten: () => void;
  attribute: Record<string, string>;
  nameAttribute?: Record<string, string>;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={an}
      {...attribute}
      data-aktiv={an ? 'true' : 'false'}
      onClick={onUmschalten}
      {...stilRolle('eintrag')}
      style={{ ...zeileStil(an), flex: '1 1 auto', minWidth: 0 }}
    >
      <span {...nameAttribute} style={zeileNameStil}>
        {name}
      </span>
      <Marke aktiv={an} />
    </button>
  );
}

/** Platz je Zeile aus den gemessenen Zeilen; nicht messbar: festes Raster. */
function zeilenRaster(zeilen: readonly (HTMLElement | undefined)[]): number[] {
  const boxen = zeilen.map((z) => z?.getBoundingClientRect());
  return boxen.map((b, i) => {
    const naechste = boxen[i + 1];
    if (b && naechste && naechste.top > b.top) return naechste.top - b.top;
    // Letzte Zeile: eigene Höhe, da Zeilen verschieden hoch sein können (Sortierung unter „Wunschliste“).
    return b && b.height > 0 ? b.height + abstandsraster.s : ZEILEN_RASTER;
  });
}

const rahmenStil = (versatz: number, gezogen: boolean, aktiv: boolean): CSSProperties => ({
  position: 'relative',
  zIndex: gezogen ? 1 : undefined,
  transform: versatz !== 0 ? `translateY(${versatz}px)` : undefined,
  transition: gezogen || !aktiv ? undefined : 'transform 150ms ease-out',
});

const GRIFF_BREITE = '36px';
const zeileReiheStil: CSSProperties = { display: 'flex', alignItems: 'center', gap: abstand('xs') };
const zusatzStil: CSSProperties = { marginTop: abstand('s'), marginLeft: `calc(${GRIFF_BREITE} + ${abstand('xs')})` };

const griffKnopfStil = (gezogen: boolean): CSSProperties => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flex: '0 0 auto',
  width: GRIFF_BREITE,
  height: '44px',
  touchAction: 'none',
  userSelect: 'none',
  WebkitUserSelect: 'none',
  WebkitTapHighlightColor: 'transparent',
  cursor: gezogen ? 'grabbing' : 'grab',
});
