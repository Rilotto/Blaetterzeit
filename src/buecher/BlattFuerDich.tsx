import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { SCHREIBFENSTER_ZUG_SCHWELLE } from '@/buchdetails/reiter/rezension';
import { blattHinweisStil, sichernStil } from '@/buchdetails/BlattUnten';
import Symbolbild from '@/components/Symbolbild';
import { useZurueckTaste } from '@/plattform/zurueckTaste';
import { fensterStil, griffBereichStil, griffStil, hintergrundStil, kopfStil, listeStil, schliessenStil, titelStil, zeileNameStil, zeileStil } from '@/profil/blattStil';
import { Marke } from '@/profil/FensterDesign';
import { abstand, abstandsraster, detailsFarbe, rezensionFarbe, stilRolle } from '@/theme';
import { geordneteAbschnitte, sichtbareAbschnitte, verschieben, zielIndex, type AbschnittDefinition } from './abschnitte';
import { personalisierbarerFilterName } from './filterKonfiguration';

/** Titel des Blatts (REQ-114). */
export const FUER_DICH_TITEL = `„${personalisierbarerFilterName}“ anpassen`;
/** Hinweis, wenn der letzte Haken entfernt werden soll (REQ-114 AK-5). */
export const MINDESTENS_EINER_HINWEIS = 'Mindestens ein Abschnitt muss sichtbar sein';
/** So lange bleibt der Hinweis sichtbar. */
export const FUER_DICH_HINWEIS_MS = 2500;
/**
 * Zeilenraster in px (Zeilenhöhe + Lücke), falls die Zeilen nicht messbar sind (z. B. ohne Layout).
 * Ziehen um mehr als ein halbes Raster verschiebt die Zeile um einen Platz (REQ-155).
 */
export const FUER_DICH_ZEILEN_RASTER = 44 + abstandsraster.s;

interface Props {
  /** Abschnitte der Seite „Bücher“ in Seitenreihenfolge (zentrale Liste). */
  abschnitte: readonly AbschnittDefinition[];
  /** Gespeicherte ausgeblendete Abschnitts-IDs. */
  ausgeblendet: readonly string[];
  /** Gespeicherte Reihenfolge der Abschnitts-IDs (REQ-155); leer = Standardreihenfolge. */
  reihenfolge?: readonly string[];
  /** Neue Reihenfolge nach dem Ziehen (REQ-155): gilt sofort, unabhängig von „Speichern“. */
  onReihenfolge?: (reihenfolge: string[]) => void;
  /** Ob die gespeicherte Auswahl schon geladen ist; vorher ist „Speichern“ ohne Wirkung. */
  geladen?: boolean;
  /** „Speichern“: neue ausgeblendete IDs (nur bekannte Abschnitte). */
  onSpeichern: (ausgeblendet: string[]) => void;
  /** Schließen ohne Speichern (X, Zurück-Taste, Herunterziehen, Tippen außerhalb): Änderungen verwerfen. */
  onSchliessen: () => void;
}

/** Blatt „„Für dich“ anpassen“ (REQ-114): je Abschnitt ein Haken, „Speichern“ übernimmt dauerhaft. */
export default function BlattFuerDich({ abschnitte, ausgeblendet, reihenfolge = [], onReihenfolge, geladen = true, onSpeichern, onSchliessen }: Props) {
  const zeilen = geordneteAbschnitte(abschnitte, reihenfolge);
  // Entwurf: `null`, solange der Nutzer nichts geändert hat – dann gilt immer die (ggf. später geladene)
  // gespeicherte Auswahl. Abschnitte ohne gespeicherte Auswahl gelten als sichtbar.
  const [geaendert, setGeaendert] = useState<Set<string> | null>(null);
  const gespeichert = new Set(sichtbareAbschnitte(abschnitte, ausgeblendet).map((a) => a.id));
  const entwurf = geaendert ?? gespeichert;
  const [hinweis, setHinweis] = useState(0);
  const [versatz, setVersatz] = useState(0);
  const zug = useRef<{ start: number; strecke: number } | null>(null);
  const zeilenRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const [ziehen, setZiehen] = useState<Ziehen | null>(null);

  useEffect(() => {
    if (hinweis === 0) return;
    const t = setTimeout(() => setHinweis(0), FUER_DICH_HINWEIS_MS);
    return () => clearTimeout(t);
  }, [hinweis]);

  const verlassen = useZurueckTaste(() => {
    onSchliessen();
    return false;
  });
  const schliessen = () => {
    verlassen();
    onSchliessen();
  };
  const speichern = () => {
    // Vor dem Laden der gespeicherten Auswahl nichts überschreiben.
    if (!geladen) return;
    verlassen();
    onSpeichern(abschnitte.filter((a) => !entwurf.has(a.id)).map((a) => a.id));
  };

  const umschalten = (id: string) => {
    if (entwurf.has(id) && entwurf.size <= 1) {
      setHinweis((n) => n + 1);
      return;
    }
    const neu = new Set(entwurf);
    if (neu.has(id)) neu.delete(id);
    else neu.add(id);
    setGeaendert(neu);
  };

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
    // Bloßes Antippen (Strecke unter der Schwelle) schließt nicht (AK-8).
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

  // Reihenfolge per Griff (REQ-155): nur am Griff, Zeile folgt dem Finger, die übrigen weichen aus.
  const neueReihenfolge = (ids: readonly string[], von: number, nach: number) => {
    if (!geladen || !onReihenfolge || von === nach) return;
    onReihenfolge(verschieben(ids, von, nach));
  };
  // Ziehzustand zusätzlich im Ref: jedes Zeigerereignis sieht den aktuellen Stand, auch wenn mehrere
  // Ereignisse ohne Neuzeichnen dazwischen eintreffen. Der State dient nur der Darstellung.
  const ziehRef = useRef<Ziehen | null>(null);
  const ziehenSetzen = (z: Ziehen | null) => {
    ziehRef.current = z;
    setZiehen(z);
  };
  const griffStart = (index: number) => (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!geladen || !onReihenfolge || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const ids = zeilen.map((a) => a.id);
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
    if (nach === index || nach < 0 || nach >= zeilen.length) return;
    e.preventDefault();
    neueReihenfolge(zeilen.map((a) => a.id), index, nach);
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
    <>
      <div data-fuer-dich-hintergrund="" onClick={schliessen} style={hintergrundStil} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={FUER_DICH_TITEL}
        data-blatt-fuer-dich=""
        {...stilRolle('blatt')}
        style={fensterStil(versatz)}
      >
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
          <h2 data-fuer-dich-titel="" style={titelStil}>
            {FUER_DICH_TITEL}
          </h2>
          <button type="button" aria-label="Schließen" data-fuer-dich-schliessen="" onClick={schliessen} style={schliessenStil}>
            <Symbolbild name="schliessen" farbe={rezensionFarbe('schliessenIcon')} groesse={18} />
          </button>
        </div>

        <div role="group" aria-label={`Abschnitte in „${personalisierbarerFilterName}“`} data-fuer-dich-liste="" style={listeStil}>
          {zeilen.map((a, i) => {
            const an = entwurf.has(a.id);
            const gezogen = ziehen?.index === i;
            return (
              <div
                key={a.id}
                ref={(el) => {
                  if (el) zeilenRef.current.set(a.id, el);
                  else zeilenRef.current.delete(a.id);
                }}
                data-fuer-dich-zeile={a.id}
                data-gezogen={gezogen ? 'true' : undefined}
                style={zeilenRahmenStil(zeilenVersatz(i), gezogen, ziehen !== null)}
              >
                <div
                  role="button"
                  tabIndex={0}
                  aria-label={`„${a.titel}“ verschieben`}
                  aria-roledescription="Griff"
                  data-fuer-dich-griff={a.id}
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
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={an}
                  data-fuer-dich-abschnitt={a.id}
                  data-aktiv={an ? 'true' : 'false'}
                  onClick={() => umschalten(a.id)}
                  {...stilRolle('eintrag')}
                  style={{ ...zeileStil(an), flex: '1 1 auto', minWidth: 0 }}
                >
                  <span data-fuer-dich-name="" style={zeileNameStil}>
                    {a.titel}
                  </span>
                  <Marke aktiv={an} />
                </button>
              </div>
            );
          })}
        </div>

        {hinweis > 0 ? (
          <p role="status" data-fuer-dich-hinweis="" style={hinweisStil}>
            {MINDESTENS_EINER_HINWEIS}
          </p>
        ) : null}

        <button type="button" data-fuer-dich-speichern="" aria-disabled={!geladen} onClick={speichern} style={sichernStil}>
          Speichern
        </button>
      </div>
    </>
  );
}

const hinweisStil: CSSProperties = { ...blattHinweisStil, textAlign: 'center' };

interface Ziehen {
  /** Index der gezogenen Zeile in der Reihenfolge beim Greifen. */
  index: number;
  /** Reihenfolge der Abschnitts-IDs beim Greifen. */
  ids: string[];
  start: number;
  versatz: number;
  /** Platz jeder Zeile in px (Höhe + Lücke), beim Greifen gemessen. */
  raster: number[];
}

/** Platz je Zeile aus den gemessenen Zeilen; nicht messbar: festes Raster. */
function zeilenRaster(zeilen: readonly (HTMLElement | undefined)[]): number[] {
  const boxen = zeilen.map((z) => z?.getBoundingClientRect());
  return boxen.map((b, i) => {
    const naechste = boxen[i + 1];
    const vorige = boxen[i - 1];
    if (b && naechste && naechste.top > b.top) return naechste.top - b.top;
    if (b && vorige && b.top > vorige.top) return b.top - vorige.top;
    return b && b.height > 0 ? b.height + abstandsraster.s : FUER_DICH_ZEILEN_RASTER;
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

const griffKnopfStil = (gezogen: boolean): CSSProperties => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flex: '0 0 auto',
  width: '36px',
  height: '44px',
  touchAction: 'none',
  userSelect: 'none',
  WebkitUserSelect: 'none',
  WebkitTapHighlightColor: 'transparent',
  cursor: gezogen ? 'grabbing' : 'grab',
});
