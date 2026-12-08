import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import Symbolbild from '@/components/Symbolbild';
import { SCHREIBFENSTER_ZUG_SCHWELLE } from '@/buchdetails/reiter/rezension';
import { AUTORFORMATE, type Autorformat } from '@/domain/autor';
import { useZurueckTaste } from '@/plattform/zurueckTaste';
import { rezensionFarbe, stilRolle } from '@/theme';
import { fensterStil, griffBereichStil, griffStil, hintergrundStil, kopfStil, listeStil, schliessenStil, titelStil, zeileNameStil, zeileStil } from './blattStil';
import { Marke } from './FensterDesign';

interface Props {
  /** Aktive Wahl (Haken). */
  aktiv: Autorformat;
  /** Antippen eines Eintrags: sofort übernehmen und dauerhaft speichern (REQ-156). */
  onWaehlen: (f: Autorformat) => void;
  /** Schließen über X, Herunterziehen, Tippen außerhalb oder Zurück-Taste; die Wahl bleibt erhalten. */
  onSchliessen: () => void;
}

/**
 * Blatt „Autorennamen“ (REQ-156) im Stil des Fensters „Bücherziel“ (REQ-125): Einträge „Vorname Nachname“ und
 * „Nachname, Vorname“, die aktive Wahl mit Haken.
 */
export default function FensterAutorennamen({ aktiv, onWaehlen, onSchliessen }: Props) {
  const [versatz, setVersatz] = useState(0);
  const zug = useRef<{ start: number; strecke: number } | null>(null);

  const verlassen = useZurueckTaste(() => {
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

  return (
    <>
      <div data-autorennamen-hintergrund="" onClick={schliessen} style={hintergrundStil} />
      <div role="dialog" aria-modal="true" aria-label="Autorennamen" data-fenster-autorennamen="" {...stilRolle('blatt')} style={fensterStil(versatz)}>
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
          <h2 data-autorennamen-titel="" style={titelStil}>
            Autorennamen
          </h2>
          <button type="button" aria-label="Schließen" data-autorennamen-schliessen="" onClick={schliessen} style={schliessenStil}>
            <Symbolbild name="schliessen" farbe={rezensionFarbe('schliessenIcon')} groesse={18} />
          </button>
        </div>
        <div role="radiogroup" aria-label="Autorennamen" data-autorennamen-liste="" style={listeStil}>
          {AUTORFORMATE.map((f) => {
            const istAktiv = f.id === aktiv;
            return (
              <button
                key={f.id}
                type="button"
                role="radio"
                aria-checked={istAktiv}
                data-autorformat={f.id}
                data-aktiv={istAktiv ? 'true' : 'false'}
                onClick={() => {
                  if (!istAktiv) onWaehlen(f.id);
                }}
                {...stilRolle('eintrag')}
                style={zeileStil(istAktiv)}
              >
                <span data-autorformat-name="" style={zeileNameStil}>
                  {f.name}
                </span>
                <Marke aktiv={istAktiv} />
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
