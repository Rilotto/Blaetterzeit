import { useId, useState, type CSSProperties } from 'react';
import Rueckfragefenster, { hauptKnopfStil, nebenKnopfStil } from '@/components/Rueckfragefenster';
import { ungefaehresDatum } from '@/domain/buch';
import { abstand, fortschrittFarbe, rueckfrageFarbe, textstufe } from '@/theme';
import { blattEingabeStil } from './BlattUnten';

/** Schritt der Abfrage „Beendet am“ (REQ-167). */
export type BeendetSchritt = 'heute' | 'ungefaehr';

export const FRAGE_HEUTE = 'Hast du das Buch heute beendet?';
export const FRAGE_UNGEFAEHR = 'Wann hast du es ungefähr beendet?';
export const HINWEIS_UNGEFAEHR = 'Zum Beispiel 14.03.2024, 03.2024 oder 2024. Ohne Datum zählt das Buch nicht in der Statistik.';

const frageStil: CSSProperties = {
  margin: 0,
  ...textstufe('abschnitt'),
  fontWeight: 700,
  lineHeight: 1.35,
  textAlign: 'center',
  color: rueckfrageFarbe('titel'),
};

const hinweisStil: CSSProperties = {
  margin: `${abstand('m')} 0 0`,
  ...textstufe('meta'),
  lineHeight: 1.45,
  textAlign: 'center',
  color: rueckfrageFarbe('format'),
};

interface Props {
  schritt: BeendetSchritt;
  jetzt: () => Date;
  /** „Ja“: heute beendet. */
  onHeute: () => void;
  /** „Nein“: weiter zum ungefähren Datum. */
  onNein: () => void;
  /** „Sichern“ mit gültiger Eingabe: „JJJJ-MM-TT“ bzw. undefined bei leerem Feld. */
  onDatum: (datum: string | undefined) => void;
  /** Ohne Antwort geschlossen: nichts speichern. */
  onSchliessen: () => void;
}

/** Abfrage „Beendet am“ nach dem Wechsel auf *gelesen* (REQ-167). */
export default function BeendetAbfrage({ schritt, jetzt, onHeute, onNein, onDatum, onSchliessen }: Props) {
  if (schritt === 'ungefaehr') return <UngefaehresDatum jetzt={jetzt} onDatum={onDatum} onSchliessen={onSchliessen} />;
  return (
    <Rueckfragefenster name={FRAGE_HEUTE} kennung="beendet-heute" onSchliessen={onSchliessen}>
      <h2 style={frageStil}>{FRAGE_HEUTE}</h2>
      <button type="button" data-beendet-ja="" onClick={onHeute} style={hauptKnopfStil}>
        Ja
      </button>
      <button type="button" data-beendet-nein="" onClick={onNein} style={nebenKnopfStil}>
        Nein
      </button>
    </Rueckfragefenster>
  );
}

function UngefaehresDatum({ jetzt, onDatum, onSchliessen }: Pick<Props, 'jetzt' | 'onDatum' | 'onSchliessen'>) {
  const id = useId();
  const [eingabe, setEingabe] = useState('');
  const [fehler, setFehler] = useState(false);
  const sichern = () => {
    const p = ungefaehresDatum(eingabe, jetzt());
    if (p.ok) onDatum(p.datum);
    else setFehler(true);
  };
  return (
    // Eigener Fenstername: Die Frage ist die Beschriftung des Textfelds und soll nur dieses benennen.
    <Rueckfragefenster name="Ungefähres Datum" kennung="beendet-ungefaehr" onSchliessen={onSchliessen}>
      <h2 style={frageStil}>
        <label htmlFor={id}>{FRAGE_UNGEFAEHR}</label>
      </h2>
      <input
        id={id}
        type="text"
        autoComplete="off"
        data-beendet-eingabe=""
        data-fehler={fehler ? 'true' : undefined}
        aria-invalid={fehler ? true : undefined}
        aria-describedby={`${id}-hinweis`}
        value={eingabe}
        onChange={(e) => {
          setEingabe(e.target.value);
          setFehler(false);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') sichern();
        }}
        style={{
          ...blattEingabeStil,
          marginTop: abstand('l'),
          ...(fehler ? { border: `2px solid ${fortschrittFarbe('eingabeFehler')}`, color: fortschrittFarbe('eingabeFehler') } : {}),
        }}
      />
      <p id={`${id}-hinweis`} data-beendet-hinweis="" style={hinweisStil}>
        {HINWEIS_UNGEFAEHR}
      </p>
      <button type="button" data-beendet-sichern="" onClick={sichern} style={hauptKnopfStil}>
        Sichern
      </button>
    </Rueckfragefenster>
  );
}
