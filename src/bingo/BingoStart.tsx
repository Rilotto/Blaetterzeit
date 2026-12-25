import type { CSSProperties } from 'react';
import { ausgefuellt, geschafft, spielbar, spielbarAbText, vorgewaehltesJahr, type BingoKarte } from '@/domain/bingo';
import { abstand, startFarbe, stilRolle, textstufe } from '@/theme';

interface Props {
  karten: readonly BingoKarte[];
  heute: Date;
  onOeffnen: (jahr: number) => void;
  /** Kachel der Startseite. */
  stil: CSSProperties;
}

const titelStil: CSSProperties = { display: 'block', ...textstufe('titel'), fontWeight: 600, color: startFarbe('jahreszielFestlegen') };
const standStil: CSSProperties = { display: 'block', marginTop: abstand('xs'), ...textstufe('meta'), color: startFarbe('autor') };

/** Kachel „Bingo“ der Startseite (REQ-185): ohne Karte anlegen, Entwurf weiter ausfüllen, gestartete Karte öffnen. */
export default function BingoStart({ karten, heute, onOeffnen, stil }: Props) {
  const jahr = vorgewaehltesJahr(karten, heute);
  const karte = karten.find((k) => k.jahr === jahr);
  const titel = karte?.gestartet ? `Bingo ${jahr}` : `Bingo ${jahr} ${karte ? 'weiter ausfüllen' : 'anlegen'}`;
  const stand = !karte
    ? undefined
    : !karte.gestartet
      ? `${ausgefuellt(karte)} von ${karte.felder.length} Feldern ausgefüllt`
      : spielbar(karte, heute)
        ? `${geschafft(karte)} von ${karte.felder.length}`
        : spielbarAbText(jahr);
  return (
    <button type="button" data-start-bingo={jahr} onClick={() => onOeffnen(jahr)} {...stilRolle('karte')} style={stil}>
      <span data-start-bingo-titel="" style={titelStil}>
        {titel}
      </span>
      {stand ? (
        <span data-start-bingo-stand="" style={standStil}>
          {stand}
        </span>
      ) : null}
    </button>
  );
}
