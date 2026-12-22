import { useEffect, useRef, useState } from 'react';
import BlattUnten, { blattEingabeStil, blattHinweisStil } from '@/buchdetails/BlattUnten';
import { nameBereinigen, type KatalogAbschnitt } from '@/domain/katalog';
import { abstand, auswahlFarbe, fortschrittFarbe } from '@/theme';
import { Fuss, Pille, eingabeBegrenzen, neuPilleStil, pillenStil, ueberschriftStil } from './bausteine';

export interface EintragAngaben {
  name: string;
  /** Gewählter Abschnitt; undefined ohne Abschnittswahl oder bei neuem Abschnitt. */
  abschnittId?: string;
  /** Name eines gleichzeitig anzulegenden Abschnitts. */
  neuerAbschnitt?: string;
}

interface Props {
  titel: string;
  knopf: 'Hinzufügen' | 'Sichern';
  startName: string;
  /** Wählbare Abschnitte; ohne Angabe nur das Feld „Name“ (Genres, Abschnitte selbst). */
  abschnitte?: readonly KatalogAbschnitt[];
  startAbschnitt?: string;
  /** Cursor beim Öffnen ins Feld „Name“. */
  mitFokus?: boolean;
  nameBelegt: (name: string) => boolean;
  abschnittBelegt?: (name: string) => boolean;
  /** Speichert; `false` = fehlgeschlagen, das Fenster bleibt offen. Der Aufrufer schließt bei Erfolg. */
  onFertig: (angaben: EintragAngaben) => Promise<boolean>;
  onSchliessen: () => void;
  /** Stapelhöhe über den anderen Blättern (siehe BlattUnten). */
  ebene: number;
}

const BELEGT = 'Gibt es schon';
const NICHT_GESPEICHERT = 'Konnte nicht gespeichert werden';

function Feld({ beschriftung, wert, fehler, fokus, onWert }: { beschriftung: string; wert: string; fehler: boolean; fokus?: boolean; onWert: (w: string) => void }) {
  return (
    <>
      <input
        type="text"
        autoComplete="off"
        autoFocus={fokus}
        aria-label={beschriftung}
        aria-invalid={fehler || undefined}
        data-fehler={fehler ? 'true' : undefined}
        value={wert}
        onChange={(e) => onWert(eingabeBegrenzen(e.target.value))}
        style={{
          ...blattEingabeStil,
          height: '46px',
          marginTop: abstand('s'),
          borderRadius: '23px',
          border: `1.5px solid ${auswahlFarbe('feldRahmen')}`,
          backgroundColor: auswahlFarbe('feldFlaeche'),
          textAlign: 'left',
          ...(fehler ? { border: `2px solid ${fortschrittFarbe('eingabeFehler')}`, color: fortschrittFarbe('eingabeFehler') } : {}),
        }}
      />
      {fehler ? (
        <p role="alert" ref={(p) => p?.scrollIntoView?.({ block: 'nearest' })} style={{ ...blattHinweisStil, color: fortschrittFarbe('eingabeFehler') }}>
          {BELEGT}
        </p>
      ) : null}
    </>
  );
}

/** Fenster zum Anlegen und Ändern von Einträgen und Abschnitten (REQ-171, REQ-173). */
export default function EintragFenster({ titel, knopf, startName, abschnitte, startAbschnitt, mitFokus, nameBelegt, abschnittBelegt, onFertig, onSchliessen, ebene }: Props) {
  const [name, setName] = useState(() => eingabeBegrenzen(startName));
  const [abschnitt, setAbschnitt] = useState(startAbschnitt);
  const [mitNeuem, setMitNeuem] = useState(false);
  const [neuer, setNeuer] = useState('');
  const [fehler, setFehler] = useState<'name' | 'abschnitt' | 'speichern' | null>(null);
  const laeuft = useRef(false);
  const inhalt = useRef<HTMLDivElement>(null);

  // Öffnet sich die Tastatur, wird das Blatt niedriger: das Feld mit dem Cursor bleibt sichtbar.
  useEffect(() => {
    const sichtbarHalten = () => {
      const feld = document.activeElement;
      if (feld && inhalt.current?.contains(feld)) feld.scrollIntoView?.({ block: 'nearest' });
    };
    window.addEventListener('resize', sichtbarHalten);
    return () => window.removeEventListener('resize', sichtbarHalten);
  }, []);

  const n = nameBereinigen(name);
  const a = nameBereinigen(neuer);
  const unvollstaendig = !n || (mitNeuem && !a);

  const fertig = async () => {
    if (unvollstaendig || laeuft.current) return;
    if (nameBelegt(n)) return setFehler('name');
    if (mitNeuem && abschnittBelegt?.(a)) return setFehler('abschnitt');
    laeuft.current = true;
    const ok = await onFertig({ name: n, ...(mitNeuem ? { neuerAbschnitt: a } : { abschnittId: abschnitt }) });
    laeuft.current = false;
    if (!ok) setFehler('speichern');
  };

  return (
    <BlattUnten
      titel={titel}
      onSchliessen={onSchliessen}
      nurInhaltScrollt
      ebene={ebene}
      attribute={{ 'data-eintrag-fenster': '' }}
      fuss={<Fuss knopf={knopf} gesperrt={unvollstaendig} onAntippen={() => void fertig()} />}
    >
      <div ref={inhalt}>
        <h3 style={ueberschriftStil}>Name</h3>
        <Feld
          beschriftung="Name"
          wert={name}
          fehler={fehler === 'name'}
          fokus={mitFokus}
          onWert={(w) => {
            setName(w);
            setFehler(null);
          }}
        />
        {abschnitte ? (
          <>
            <h3 style={{ ...ueberschriftStil, marginTop: abstand('xl') }}>Abschnitt</h3>
            <div style={pillenStil}>
              {abschnitte.map((x) => (
                <Pille
                  key={x.id}
                  an={!mitNeuem && abschnitt === x.id}
                  attribute={{ 'data-abschnitt-wahl': x.id }}
                  onAntippen={() => {
                    setAbschnitt(x.id);
                    setMitNeuem(false);
                    setFehler(null);
                  }}
                >
                  {x.name}
                </Pille>
              ))}
              {mitNeuem ? (
                <Pille an attribute={{ 'data-abschnitt-neu': '' }} onAntippen={() => undefined}>
                  Neuer Abschnitt
                </Pille>
              ) : (
                <button type="button" data-abschnitt-neu="" aria-pressed={false} onClick={() => setMitNeuem(true)} style={neuPilleStil}>
                  + Neuer Abschnitt
                </button>
              )}
            </div>
            {mitNeuem ? (
              <Feld
                beschriftung="Name des neuen Abschnitts"
                wert={neuer}
                fehler={fehler === 'abschnitt'}
                fokus
                onWert={(w) => {
                  setNeuer(w);
                  setFehler(null);
                }}
              />
            ) : null}
          </>
        ) : null}
        {fehler === 'speichern' ? (
          <p role="alert" style={{ ...blattHinweisStil, color: fortschrittFarbe('eingabeFehler') }}>
            {NICHT_GESPEICHERT}
          </p>
        ) : null}
      </div>
    </BlattUnten>
  );
}
