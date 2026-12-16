import { useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { verschieben, zielIndex } from '@/buecher/abschnitte';
import Symbolbild from '@/components/Symbolbild';
import { FESTES_KRITERIUM, KRITERIEN, geltendeKriterienAuswahl, type KriterienAuswahl, type KriteriumId } from '@/domain/bewertung';
import { useZurueckTaste } from '@/plattform/zurueckTaste';
import { fensterStil, griffBereichStil, griffStil, hintergrundStil, kopfStil, listeStil, schliessenStil, titelStil, zeileNameStil, zeileStil } from '@/profil/blattStil';
import { Marke } from '@/profil/FensterDesign';
import { abstand, abstandsraster, detailsFarbe, rezensionFarbe, stilRolle } from '@/theme';
import { sichernStil } from '../BlattUnten';
import { SCHREIBFENSTER_ZUG_SCHWELLE } from './rezension';

/** Titel des Blatts (REQ-164, Auslegung). */
export const KRITERIEN_TITEL = 'Bewertungskriterien';
/** Zeilenraster in px, falls die Zeilen nicht messbar sind (wie REQ-155). */
export const KRITERIEN_ZEILEN_RASTER = 44 + abstandsraster.s;

interface Props {
  /** Gespeicherte Auswahl des Buches; fehlend = Standard (alle 14 in Standardreihenfolge). */
  auswahl: KriterienAuswahl | undefined;
  /** „Speichern“: Haken und Reihenfolge übernehmen (REQ-164). */
  onSpeichern: (auswahl: KriterienAuswahl) => void;
  /** „✕“, Zurück-Taste, Herunterziehen, Tippen außerhalb: alles verwerfen (REQ-164, AK-6). */
  onSchliessen: () => void;
}

const kriteriumName = (id: KriteriumId): string => KRITERIEN.find((k) => k.id === id)?.name ?? id;

/**
 * Blatt „Bewertungskriterien“ (REQ-164): je Kriterium ein Haken, Reihenfolge per Griff „≡“; „Sterne“ fest oben ohne
 * Griff. Aufbau wie Blatt „„Für dich“ anpassen“ (REQ-114, REQ-155), aber Haken und Reihenfolge gelten erst mit
 * „Speichern“ und das „✕“ steht links.
 */
export default function BlattBewertungskriterien({ auswahl, onSpeichern, onSchliessen }: Props) {
  const start = geltendeKriterienAuswahl(auswahl);
  const [reihenfolge, setReihenfolge] = useState<KriteriumId[]>(start.reihenfolge);
  const [ausgeblendet, setAusgeblendet] = useState<Set<KriteriumId>>(() => new Set(start.ausgeblendet));
  const [versatz, setVersatz] = useState(0);
  const zug = useRef<{ start: number; strecke: number } | null>(null);
  const zeilenRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const [ziehen, setZiehen] = useState<Ziehen | null>(null);
  const ziehRef = useRef<Ziehen | null>(null);

  const verlassen = useZurueckTaste(() => {
    onSchliessen();
    return false;
  });
  const schliessen = () => {
    verlassen();
    onSchliessen();
  };
  const speichern = () => {
    verlassen();
    onSpeichern({ reihenfolge: [...reihenfolge], ausgeblendet: reihenfolge.filter((id) => ausgeblendet.has(id)) });
  };

  const umschalten = (id: KriteriumId) => {
    // „Sterne“ ist nicht abwählbar (AK-2).
    if (id === FESTES_KRITERIUM) return;
    const neu = new Set(ausgeblendet);
    if (neu.has(id)) neu.delete(id);
    else neu.add(id);
    setAusgeblendet(neu);
  };

  // Ziehen am Ziehgriff des Blatts: Herunterziehen schließt wie „✕“, bloßes Antippen nicht (AK-11).
  const zugStart = (e: ReactPointerEvent<HTMLDivElement>) => {
    zug.current = { start: e.clientY, strecke: 0 };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const zugBewegen = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!zug.current) return;
    zug.current.strecke = Math.max(0, e.clientY - zug.current.start);
    setVersatz(zug.current.strecke);
  };
  const zugEnde = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!zug.current) return;
    const strecke = Math.max(zug.current.strecke, e.clientY - zug.current.start);
    zug.current = null;
    if (Number.isFinite(strecke) && strecke >= SCHREIBFENSTER_ZUG_SCHWELLE) {
      schliessen();
      return;
    }
    setVersatz(0);
  };
  const zugAbbrechen = () => {
    zug.current = null;
    setVersatz(0);
  };

  // Reihenfolge per Griff: Zielplatz nie vor „Sterne“ (Index 0), höchstens an zweiter Stelle (AK-5).
  const ziel1 = (raster: readonly number[], von: number, v: number) => Math.max(1, zielIndex(raster, von, v));
  const neueReihenfolge = (von: number, nach: number) => {
    if (von === nach || von < 1 || nach < 1) return;
    setReihenfolge((alt) => verschieben(alt, von, nach));
  };
  const ziehenSetzen = (z: Ziehen | null) => {
    ziehRef.current = z;
    setZiehen(z);
  };
  const griffStart = (index: number) => (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    ziehenSetzen({ index, start: e.clientY, versatz: 0, raster: zeilenRaster(reihenfolge.map((id) => zeilenRef.current.get(id))) });
  };
  const griffBewegen = (e: ReactPointerEvent<HTMLDivElement>) => {
    const z = ziehRef.current;
    if (!z) return;
    e.preventDefault();
    const v = e.clientY - z.start;
    if (Number.isFinite(v)) ziehenSetzen({ ...z, versatz: v });
  };
  const griffEnde = (e: ReactPointerEvent<HTMLDivElement>) => {
    const z = ziehRef.current;
    if (!z) return;
    const v = Number.isFinite(e.clientY - z.start) ? e.clientY - z.start : z.versatz;
    ziehenSetzen(null);
    neueReihenfolge(z.index, ziel1(z.raster, z.index, v));
  };
  const griffAbbrechen = () => ziehenSetzen(null);
  const griffTaste = (index: number) => (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const nach = e.key === 'ArrowUp' ? index - 1 : e.key === 'ArrowDown' ? index + 1 : index;
    if (nach === index || nach < 1 || nach >= reihenfolge.length) return;
    e.preventDefault();
    neueReihenfolge(index, nach);
  };
  const ziel = ziehen ? ziel1(ziehen.raster, ziehen.index, ziehen.versatz) : -1;
  const zeilenVersatz = (i: number): number => {
    if (!ziehen) return 0;
    if (i === ziehen.index) return ziehen.versatz;
    const platz = ziehen.raster[ziehen.index];
    if (ziehen.index < i && i <= ziel) return -platz;
    if (ziel <= i && i < ziehen.index) return platz;
    return 0;
  };

  return (
    <>
      <div data-bewertungskriterien-hintergrund="" onClick={schliessen} style={hintergrundStil} />
      <div role="dialog" aria-modal="true" aria-label={KRITERIEN_TITEL} data-blatt-bewertungskriterien="" {...stilRolle('blatt')} style={fensterStil(versatz)}>
        <div
          data-ziehgriff=""
          onPointerDown={zugStart}
          onPointerMove={zugBewegen}
          onPointerUp={zugEnde}
          onPointerCancel={zugAbbrechen}
          style={griffBereichStil}
        >
          <span style={griffStil} />
        </div>
        <div style={kopfStil}>
          {/* „✕“ links im Kopf (CEO-Vorgabe REQ-164). */}
          <button type="button" aria-label="Schließen" data-kriterien-schliessen="" onClick={schliessen} style={schliessenLinksStil}>
            <Symbolbild name="schliessen" farbe={rezensionFarbe('schliessenIcon')} groesse={18} />
          </button>
          <h2 data-kriterien-titel="" style={titelStil}>
            {KRITERIEN_TITEL}
          </h2>
        </div>

        <div role="group" aria-label="Bewertungskriterien" data-kriterien-liste="" style={listeStil}>
          {reihenfolge.map((id, i) => {
            const fest = id === FESTES_KRITERIUM;
            const an = fest || !ausgeblendet.has(id);
            const gezogen = ziehen?.index === i;
            const name = kriteriumName(id);
            return (
              <div
                key={id}
                ref={(el) => {
                  if (el) zeilenRef.current.set(id, el);
                  else zeilenRef.current.delete(id);
                }}
                data-kriterien-zeile={id}
                data-fest={fest ? 'true' : undefined}
                data-gezogen={gezogen ? 'true' : undefined}
                style={zeilenRahmenStil(zeilenVersatz(i), gezogen, ziehen !== null)}
              >
                {fest ? (
                  // Kein Griff bei „Sterne“; Platzhalter hält die Namen bündig.
                  <div aria-hidden="true" style={griffPlatzStil} />
                ) : (
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label={`„${name}“ verschieben`}
                    aria-roledescription="Griff"
                    data-kriterien-griff={id}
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
                )}
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={an}
                  aria-disabled={fest ? true : undefined}
                  data-kriterien-haken={id}
                  data-aktiv={an ? 'true' : 'false'}
                  onClick={() => umschalten(id)}
                  {...stilRolle('eintrag')}
                  style={{ ...zeileStil(an), flex: '1 1 auto', minWidth: 0, cursor: fest ? 'default' : 'pointer' }}
                >
                  <span data-kriterien-name="" style={zeileNameStil}>
                    {name}
                  </span>
                  <Marke aktiv={an} />
                </button>
              </div>
            );
          })}
        </div>

        <button type="button" data-kriterien-speichern="" onClick={speichern} style={sichernStil}>
          Speichern
        </button>
      </div>
    </>
  );
}

const schliessenLinksStil: CSSProperties = { ...schliessenStil, left: 0, right: 'auto' };

interface Ziehen {
  index: number;
  start: number;
  versatz: number;
  raster: number[];
}

function zeilenRaster(zeilen: readonly (HTMLElement | undefined)[]): number[] {
  const boxen = zeilen.map((z) => z?.getBoundingClientRect());
  return boxen.map((b, i) => {
    const naechste = boxen[i + 1];
    const vorige = boxen[i - 1];
    if (b && naechste && naechste.top > b.top) return naechste.top - b.top;
    if (b && vorige && b.top > vorige.top) return b.top - vorige.top;
    return b && b.height > 0 ? b.height + abstandsraster.s : KRITERIEN_ZEILEN_RASTER;
  });
}

const zeilenRahmenStil = (versatz: number, gezogen: boolean, aktiv: boolean): CSSProperties => ({
  position: 'relative',
  zIndex: gezogen ? 1 : undefined,
  display: 'flex',
  alignItems: 'center',
  gap: abstand('xs'),
  transform: versatz !== 0 ? `translateY(${versatz}px)` : undefined,
  transition: gezogen || !aktiv ? undefined : 'transform 150ms ease-out',
});

const griffPlatzStil: CSSProperties = { flex: '0 0 auto', width: '36px', height: '44px' };

const griffKnopfStil = (gezogen: boolean): CSSProperties => ({
  ...griffPlatzStil,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  touchAction: 'none',
  userSelect: 'none',
  WebkitUserSelect: 'none',
  WebkitTapHighlightColor: 'transparent',
  cursor: gezogen ? 'grabbing' : 'grab',
});
