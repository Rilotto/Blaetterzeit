import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import Rueckfragefenster, { hauptKnopfStil, nebenKnopfStil, rueckfrageTextStil } from '@/components/Rueckfragefenster';
import Symbolbild from '@/components/Symbolbild';
import { SCHREIBFENSTER_ZUG_SCHWELLE } from '@/buchdetails/reiter/rezension';
import type { Bildquelle } from '@/bild/bildquelle';
import { useZurueckTaste } from '@/plattform/zurueckTaste';
import { abstand, detailsFarbe, rezensionFarbe, rubrikFarbe, stilRolle, textstufe } from '@/theme';
import { fensterStil, griffBereichStil, griffStil, hintergrundStil, knopf, kopfStil, schliessenStil, titelStil, zeileNameStil } from './blattStil';
import { Marke } from './FensterDesign';
import HintergrundZuschnitt from './HintergrundZuschnitt';
import { LOESCHEN_RUECKFRAGE, WERT_KEIN_BILD, type HintergrundSteuerung, type HintergrundZustand } from './hintergrundbild';

const rasterStil: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
  gap: abstand('s'),
  marginTop: abstand('m'),
};

const kachelStil = (aktiv: boolean, verhaeltnis: number): CSSProperties => ({
  ...knopf,
  position: 'relative',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: abstand('xs'),
  boxSizing: 'border-box',
  width: '100%',
  aspectRatio: String(verhaeltnis),
  padding: 0,
  overflow: 'hidden',
  borderRadius: '16px',
  border: `2px solid ${detailsFarbe(aktiv ? 'kachelGewaehltRahmen' : 'kachelRahmen')}`,
  backgroundColor: detailsFarbe(aktiv ? 'kachelGewaehltFlaeche' : 'kachelFlaeche'),
});

const miniaturStil: CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none' };

const kachelTextStil: CSSProperties = { ...zeileNameStil, flex: '0 0 auto', textAlign: 'center', padding: `0 ${abstand('xs')}` };

const plusStil: CSSProperties = { ...textstufe('abschnitt'), fontWeight: 700, lineHeight: 1, color: detailsFarbe('zeileBezeichnung') };

const hakenOrt: CSSProperties = { position: 'absolute', left: abstand('xs'), bottom: abstand('xs'), display: 'flex' };

const loeschenStil: CSSProperties = {
  ...knopf,
  position: 'absolute',
  top: abstand('xs'),
  right: abstand('xs'),
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  boxSizing: 'border-box',
  width: '28px',
  height: '28px',
  padding: 0,
  borderRadius: '50%',
  border: `1.5px solid ${rezensionFarbe('schliessenRahmen')}`,
  backgroundColor: rezensionFarbe('schliessenFlaeche'),
};

const reglerBereichStil: CSSProperties = { marginTop: abstand('l') };
const reglerKopfStil: CSSProperties = { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' };
const reglerWertStil: CSSProperties = { ...textstufe('text'), color: rubrikFarbe('tertiaer') };
const reglerStil: CSSProperties = { display: 'block', width: '100%', marginTop: abstand('s'), accentColor: rubrikFarbe('primaer') };

interface Props {
  steuerung: HintergrundSteuerung;
  zustand: HintergrundZustand;
  /** Galerie (REQ-016); `null` bei Abbruch oder verweigertem Zugriff: nichts ändert sich. */
  bildquelle: Pick<Bildquelle, 'galerie'>;
  /** Seitenverhältnis von Miniaturen und Zuschnitt (Bildschirm im Hochformat). */
  verhaeltnis: number;
  /** Schließen über X, Herunterziehen, Tippen außerhalb oder Zurück-Taste; die Wahl bleibt erhalten. */
  onSchliessen: () => void;
}

/**
 * Fenster „Hintergrundbild“ (REQ-128): Blatt im Stil der Fenster „Design“/„Logo“ mit Raster „Kein Bild“, hochgeladene
 * Bilder (zuletzt hochgeladenes zuerst), „Bild hinzufügen“ und darunter dem Regler „Abdeckung“.
 */
export default function FensterHintergrundbild({ steuerung, zustand, bildquelle, verhaeltnis, onSchliessen }: Props) {
  const [versatz, setVersatz] = useState(0);
  const [zuschnitt, setZuschnitt] = useState<string | null>(null);
  const [loeschId, setLoeschId] = useState<string | null>(null);
  const zug = useRef<{ start: number; strecke: number } | null>(null);
  const waehltBild = useRef(false);
  // Zuschnitt und Rückfrage belegen die Zurück-Taste selbst; solange eins offen ist, bleibt das Blatt offen.
  const kindOffen = useRef(false);
  useEffect(() => {
    kindOffen.current = zuschnitt !== null || loeschId !== null;
  }, [zuschnitt, loeschId]);

  const verlassen = useZurueckTaste(() => {
    if (kindOffen.current) return true;
    onSchliessen();
    return false;
  });
  const schliessen = () => {
    verlassen();
    onSchliessen();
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

  const fehler = (was: string) => (f: unknown) => console.warn(`Hintergrundbild: ${was}`, f);

  const hinzufuegen = async () => {
    if (waehltBild.current) return;
    waehltBild.current = true;
    try {
      const bild = await bildquelle.galerie().catch(() => null);
      if (bild) setZuschnitt(bild);
    } finally {
      waehltBild.current = false;
    }
  };

  const keinBildAktiv = zustand.aktiv === undefined;

  return (
    <>
      <div data-hintergrundbild-hintergrund="" onClick={schliessen} style={hintergrundStil} />
      <div role="dialog" aria-modal="true" aria-label="Hintergrundbild" data-fenster-hintergrundbild="" {...stilRolle('blatt')} style={fensterStil(versatz)}>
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
          <h2 data-hintergrundbild-titel="" style={titelStil}>
            Hintergrundbild
          </h2>
          <button type="button" aria-label="Schließen" data-hintergrundbild-schliessen="" onClick={schliessen} style={schliessenStil}>
            <Symbolbild name="schliessen" farbe={rezensionFarbe('schliessenIcon')} groesse={18} />
          </button>
        </div>

        <div role="radiogroup" aria-label="Hintergrundbilder" data-hintergrundbild-raster="" style={rasterStil}>
          <button
            type="button"
            role="radio"
            aria-checked={keinBildAktiv}
            data-hintergrund-kachel="kein-bild"
            data-aktiv={keinBildAktiv ? 'true' : 'false'}
            onClick={() => void steuerung.waehlen(undefined).catch(fehler('nicht gespeichert'))}
            style={{ ...kachelStil(keinBildAktiv, verhaeltnis), backgroundColor: rubrikFarbe('hintergrund') }}
          >
            <span style={kachelTextStil}>{WERT_KEIN_BILD}</span>
            {keinBildAktiv ? (
              <span style={hakenOrt}>
                <Marke aktiv />
              </span>
            ) : null}
          </button>
          {zustand.bilder.map((b, i) => {
            const aktiv = b.id === zustand.aktiv;
            return (
              // Hülle, damit das Lösch-Symbol kein Knopf im Knopf ist.
              <div key={b.id} data-hintergrund-bild={b.id} data-aktiv={aktiv ? 'true' : 'false'} style={{ position: 'relative' }}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={aktiv}
                  aria-label={`Bild ${i + 1}`}
                  data-hintergrund-kachel="bild"
                  onClick={() => void steuerung.waehlen(b.id).catch(fehler('nicht gespeichert'))}
                  style={kachelStil(aktiv, verhaeltnis)}
                >
                  <img data-hintergrund-miniatur="" src={b.url} alt="" aria-hidden="true" style={miniaturStil} />
                  {aktiv ? (
                    <span style={hakenOrt}>
                      <Marke aktiv />
                    </span>
                  ) : null}
                </button>
                <button
                  type="button"
                  aria-label="Bild löschen"
                  data-hintergrund-loeschen={b.id}
                  onClick={() => setLoeschId(b.id)}
                  style={loeschenStil}
                >
                  <Symbolbild name="schliessen" farbe={rezensionFarbe('schliessenIcon')} groesse={14} />
                </button>
              </div>
            );
          })}
          <button
            type="button"
            data-hintergrund-kachel="hinzufuegen"
            onClick={() => void hinzufuegen()}
            style={kachelStil(false, verhaeltnis)}
          >
            <span aria-hidden="true" style={plusStil}>
              +
            </span>
            <span style={kachelTextStil}>Bild hinzufügen</span>
          </button>
        </div>

        <div data-abdeckung-bereich="" style={reglerBereichStil}>
          <div style={reglerKopfStil}>
            <label htmlFor="bz-abdeckung" style={zeileNameStil}>
              Abdeckung
            </label>
            <span data-abdeckung-wert="" style={reglerWertStil}>
              {`${zustand.abdeckung} %`}
            </span>
          </div>
          <input
            id="bz-abdeckung"
            type="range"
            min={0}
            max={100}
            step={1}
            data-abdeckung-regler=""
            value={zustand.abdeckung}
            onChange={(e) => void steuerung.abdeckungSetzen(Number(e.currentTarget.value)).catch(fehler('Abdeckung nicht gespeichert'))}
            style={reglerStil}
          />
        </div>
      </div>

      {zuschnitt !== null ? (
        <HintergrundZuschnitt
          bild={zuschnitt}
          verhaeltnis={verhaeltnis}
          onAbbrechen={() => setZuschnitt(null)}
          onUebernehmen={async (bild) => {
            setZuschnitt(null);
            await steuerung.hinzufuegen(bild).catch(fehler('nicht gespeichert'));
          }}
        />
      ) : null}

      {loeschId !== null ? (
        <Rueckfragefenster name={LOESCHEN_RUECKFRAGE} kennung="hintergrundbild-loeschen" onSchliessen={() => setLoeschId(null)}>
          <p style={rueckfrageTextStil}>{LOESCHEN_RUECKFRAGE}</p>
          <button
            type="button"
            data-rueckfrage-loeschen=""
            onClick={() => {
              const id = loeschId;
              setLoeschId(null);
              void steuerung.loeschen(id).catch(fehler('nicht gelöscht'));
            }}
            style={hauptKnopfStil}
          >
            Löschen
          </button>
          <button type="button" data-rueckfrage-abbrechen="" onClick={() => setLoeschId(null)} style={nebenKnopfStil}>
            Abbrechen
          </button>
        </Rueckfragefenster>
      ) : null}
    </>
  );
}
