import { useState, type CSSProperties } from 'react';
import { kalendertag, type Fortschrittsmodus } from '@/domain/buch';
import { fortschrittPruefen, umrechnen } from '@/domain/fortschritt';
import { fortschrittFarbe, textstufe, abstand } from '@/theme';
import BlattUnten, { blattEingabeStil, blattHinweisStil, sichernStil } from './BlattUnten';
import GelesenAm from './GelesenAm';

interface Props {
  /** Seitenanzahl des Buches (Voraussetzung, REQ-025). */
  seitenanzahl: number;
  /** Gespeicherter Modus bzw. „seite“ (REQ-024, AK-3). */
  startModus: Fortschrittsmodus;
  /** Gespeicherter Wert im Startmodus bzw. leer. */
  startWert: string;
  /**
   * Gültiger Fortschritt gesichert (REQ-024, AK-4/AK-5) für den Tag „Gelesen am“ (`tag` „JJJJ-MM-TT“, REQ-149).
   * Liefert `false`, wenn der Nachtrag nicht zwischen die Sitzungen davor und danach passt: dann bleibt das Menü
   * offen und das Feld wird hervorgehoben (REQ-149, AK-8).
   */
  onSichern: (modus: Fortschrittsmodus, wert: number, tag: string) => boolean | void;
  /** X oder Tippen außerhalb: nichts speichern (REQ-024, AK-11). */
  onSchliessen: () => void;
  /**
   * Leeres Feld gesichert: gespeicherten Fortschritt entfernen, ohne Sitzung (REQ-024 AK-8, REQ-093 AK-7); bei einem
   * Nachtrag zwischen Sitzungen nur schließen (REQ-149). `tag` ist der gewählte Tag „Gelesen am“.
   */
  onLeeren: (tag: string) => void;
  /** Heute nach Gerätezeit; Standard der Zeile „Gelesen am“ (REQ-149). */
  heute?: Date;
  /** Tage „JJJJ-MM-TT“ mit Sitzung dieses Buches (Punkte der Monatsansicht, REQ-149). */
  sitzungstage?: ReadonlySet<string>;
}

const KEINE_TAGE: ReadonlySet<string> = new Set();

const MODI: { modus: Fortschrittsmodus; text: string }[] = [
  { modus: 'seite', text: 'Seite' },
  { modus: 'prozent', text: '%' },
];

const umschalterStil: CSSProperties = {
  display: 'flex',
  gap: abstand('xs'),
  margin: `${abstand('s')} 0 ${abstand('m')}`,
  padding: abstand('xs'),
  borderRadius: '18px',
  backgroundColor: fortschrittFarbe('umschalterInaktiv'),
};

const optionStil = (aktiv: boolean): CSSProperties => ({
  flex: '1 1 0',
  height: '36px',
  margin: 0,
  padding: 0,
  border: 'none',
  borderRadius: '14px',
  backgroundColor: aktiv ? fortschrittFarbe('umschalterAktiv') : fortschrittFarbe('umschalterInaktiv'),
  color: fortschrittFarbe('umschalterSchrift'),
  fontFamily: 'inherit',
  ...textstufe('text'),
  fontWeight: aktiv ? 600 : 500,
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
});

/** Blatt „Aktuelle Seite“: Fortschritt als Seite oder Prozent eingeben und sichern (REQ-024). */
export default function BlattAktuelleSeite({
  seitenanzahl,
  startModus,
  startWert,
  onSichern,
  onSchliessen,
  onLeeren,
  heute: heuteProp,
  sitzungstage = KEINE_TAGE,
}: Props) {
  const [heute] = useState(() => heuteProp ?? new Date());
  const [modus, setModus] = useState<Fortschrittsmodus>(startModus);
  const [eingabe, setEingabe] = useState(startWert);
  const [hinweis, setHinweis] = useState<string | null>(null);
  // Beim Öffnen immer heute (REQ-149, AK-1); der Zustand lebt nur, solange das Menü offen ist.
  const [tag, setTag] = useState(() => kalendertag(heute));

  const wechseln = (neu: Fortschrittsmodus) => {
    if (neu === modus) return;
    setEingabe((alt) => umrechnen(alt.trim(), modus, neu, seitenanzahl));
    setModus(neu);
    setHinweis(null);
  };

  const sichern = () => {
    const p = fortschrittPruefen(eingabe, modus, seitenanzahl);
    if (p.ok) {
      if (onSichern(modus, p.wert, tag) === false) setHinweis('Der Wert passt nicht zwischen die Einträge davor und danach.');
      return;
    }
    if (p.grund === 'leer') {
      onLeeren(tag);
      return;
    }
    if (p.grund === 'zuGross') setHinweis(modus === 'prozent' ? 'Höchstens 100 %.' : `Höchstens Seite ${seitenanzahl}.`);
    else setHinweis('Bitte gib eine ganze Zahl ab 0 ein.');
  };

  return (
    <BlattUnten titel="Aktuelle Seite" onSchliessen={onSchliessen}>
      <div role="group" aria-label="Fortschrittsmodus" style={umschalterStil}>
        {MODI.map((m) => (
          <button
            key={m.modus}
            type="button"
            aria-pressed={modus === m.modus}
            data-modus={m.modus}
            onClick={() => wechseln(m.modus)}
            style={optionStil(modus === m.modus)}
          >
            {m.text}
          </button>
        ))}
      </div>
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        aria-label={modus === 'prozent' ? 'Prozent' : 'Aktuelle Seite'}
        // Eingabe unverändert übernehmen; ungültige Werte (z. B. -1, 4,2) lehnt „Sichern“ ab (REQ-024, AK-6).
        maxLength={7}
        aria-invalid={hinweis !== null}
        value={eingabe}
        onChange={(e) => {
          setEingabe(e.target.value);
          setHinweis(null);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') sichern();
        }}
        data-fehler={hinweis !== null ? 'true' : undefined}
        style={{
          ...blattEingabeStil,
          // Hervorhebung wie das ungültige Feld im Blatt „ISBN“ (REQ-063; REQ-149, AK-8).
          ...(hinweis !== null ? { border: `2px solid ${fortschrittFarbe('eingabeFehler')}`, color: fortschrittFarbe('eingabeFehler') } : {}),
        }}
      />
      <GelesenAm tag={tag} heute={heute} sitzungstage={sitzungstage} onTag={setTag} />
      {hinweis !== null ? (
        <p role="alert" data-hinweis="" style={blattHinweisStil}>
          {hinweis}
        </p>
      ) : null}
      <button type="button" onClick={sichern} style={sichernStil}>
        Sichern
      </button>
    </BlattUnten>
  );
}
