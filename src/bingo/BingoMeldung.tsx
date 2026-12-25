import { blattHinweisStil } from '@/buchdetails/BlattUnten';
import { abstand, fortschrittFarbe } from '@/theme';
import { aktionStil } from './stile';
import { NICHT_GESPEICHERT, type Bingo } from './useBingo';

const meldungStil = { ...blattHinweisStil, textAlign: 'center', color: fortschrittFarbe('eingabeFehler') } as const;

/** Hinweis nach einem gescheiterten Speichern; die Änderung ist dann schon zurückgenommen. */
export function BingoSpeicherfehler({ bingo }: { bingo: Pick<Bingo, 'speicherfehler'> }) {
  return bingo.speicherfehler ? (
    <p role="alert" data-bingo-speicherfehler="" ref={(p) => p?.scrollIntoView?.({ block: 'nearest' })} style={meldungStil}>
      {NICHT_GESPEICHERT}
    </p>
  ) : null;
}

/** Statt der Karte, wenn sie sich nicht laden ließ; „Bingo anlegen“ gibt es dann nicht. */
export function BingoLadefehler({ bingo }: { bingo: Pick<Bingo, 'erneutLaden'> }) {
  return (
    <div data-bingo-ladefehler="">
      <p role="alert" style={meldungStil}>
        Dein Bingo konnte nicht geladen werden
      </p>
      <button type="button" data-bingo-erneut="" onClick={bingo.erneutLaden} style={{ ...aktionStil(), marginTop: abstand('m') }}>
        Erneut versuchen
      </button>
    </div>
  );
}
