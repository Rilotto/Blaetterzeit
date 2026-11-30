import { useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import Symbolbild from '@/components/Symbolbild';
import { SCHREIBFENSTER_ZUG_SCHWELLE } from '@/buchdetails/reiter/rezension';
import { useZurueckTaste } from '@/plattform/zurueckTaste';
import { abstand, rezensionFarbe, rubrikFarbe, stilRolle, textstufe } from '@/theme';
import { fensterStil, griffBereichStil, griffStil, hintergrundStil, kopfStil, listeStil, schliessenStil, titelStil, zeileNameStil, zeileStil } from './blattStil';
import { Marke } from './FensterDesign';
import { logoHinweis } from './logoWechsel';
import { logoListe, type Logo, type LogoId } from './logos';

const logoBildStil: CSSProperties = {
  flex: '0 0 auto',
  display: 'block',
  width: '44px',
  height: '44px',
  objectFit: 'contain',
};

const hinweisStil: CSSProperties = {
  margin: `${abstand('m')} 0 0`,
  ...textstufe('meta'),
  color: rubrikFarbe('tertiaer'),
};

interface Props {
  /** Aktives Logo (Haken). */
  aktiv: LogoId;
  /** Antippen eines Logos; das aktive Logo ignoriert der Aufrufer (REQ-122). */
  onWaehlen: (id: LogoId) => void;
  /** Android-App (Hinweis zum Icon-Wechsel) oder Web-Build (Hinweis „nur in der Android-App“). */
  android: boolean;
  /** Schließen über X, Herunterziehen, Tippen außerhalb oder Zurück-Taste; die Wahl bleibt erhalten. */
  onSchliessen: () => void;
  /** Vorhandene Logos; ohne Angabe die zentrale Liste (src/profil/logos.ts). */
  logos?: readonly Logo[];
}

/** Fenster „Logo“ (REQ-122): Blatt im Stil des Fensters „Design“ ohne Umschaltpille und Vorschau. */
export default function FensterLogo({ aktiv, onWaehlen, android, onSchliessen, logos = logoListe() }: Props) {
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
      <div data-logo-hintergrund="" onClick={schliessen} style={hintergrundStil} />
      <div role="dialog" aria-modal="true" aria-label="Logo" data-fenster-logo="" {...stilRolle('blatt')} style={fensterStil(versatz)}>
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
          <h2 data-logo-titel="" style={titelStil}>
            Logo
          </h2>
          <button type="button" aria-label="Schließen" data-logo-schliessen="" onClick={schliessen} style={schliessenStil}>
            <Symbolbild name="schliessen" farbe={rezensionFarbe('schliessenIcon')} groesse={18} />
          </button>
        </div>

        <div role="radiogroup" aria-label="Logos" data-logo-liste="" style={listeStil}>
          {logos.map((logo) => {
            const istAktiv = logo.id === aktiv;
            return (
              <button
                key={logo.id}
                type="button"
                role="radio"
                aria-checked={istAktiv}
                data-logo={logo.id}
                data-aktiv={istAktiv ? 'true' : 'false'}
                onClick={() => onWaehlen(logo.id)}
                {...stilRolle('eintrag')}
                style={zeileStil(istAktiv)}
              >
                <img data-logo-bild="" src={logo.bild} alt="" aria-hidden="true" style={logoBildStil} />
                <span data-logo-name="" style={zeileNameStil}>
                  {logo.name}
                </span>
                <Marke aktiv={istAktiv} />
              </button>
            );
          })}
        </div>
        <p data-logo-hinweis="" data-plattform={android ? 'android' : 'web'} style={hinweisStil}>
          {logoHinweis(android)}
        </p>
      </div>
    </>
  );
}
