import type { CSSProperties } from 'react';
import { ausgefuellt, geschafft, kartenDatum, reihenText, spielbar, spielbarAbText, vorgewaehltesJahr } from '@/domain/bingo';
import type { Buch } from '@/domain/buch';
import type { BingoAnsicht } from '@/start/startEinstellungen';
import { abstand, bingoFarbe, startFarbe, stilRolle, textstufe, ueberschrift, ueberschriftAttr } from '@/theme';
import BingoBrett from './BingoBrett';
import { BingoLadefehler, BingoSpeicherfehler } from './BingoMeldung';
import BingoSpiel from './BingoSpiel';
import BingoStempel from './BingoStempel';
import type { Bingo } from './useBingo';

interface Props {
  bingo: Bingo;
  ansicht: BingoAnsicht;
  buecher: readonly Buch[];
  frontcover: Readonly<Record<string, string>>;
  heute: Date;
  onOeffnen: (jahr: number) => void;
  /** Kachel der Startseite. */
  stil: CSSProperties;
}

const titelStil: CSSProperties = { display: 'block', ...textstufe('titel'), fontWeight: 600, color: startFarbe('jahreszielFestlegen') };
const standStil: CSSProperties = { display: 'block', marginTop: abstand('xs'), ...textstufe('meta'), color: startFarbe('autor') };
const nameStil: CSSProperties = { display: 'block', ...ueberschrift('label'), fontWeight: 700, color: startFarbe('abschnittsueberschrift') };
const zahlStil: CSSProperties = { display: 'block', marginTop: abstand('s'), ...textstufe('seite'), fontWeight: 700, lineHeight: 1.2, color: bingoFarbe('aktionSchrift') };
const oeffnenStil: CSSProperties = {
  ...nameStil,
  width: '100%',
  margin: 0,
  padding: 0,
  border: 'none',
  background: 'none',
  textAlign: 'left',
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};

/**
 * Bereich „Bingo“ der Startseite (REQ-185): laufende Karte kompakt oder groß; ohne laufende Karte eine Kachel zum
 * Anlegen, Weiterausfüllen bzw. für die schon vorbereitete Karte des nächsten Jahres.
 */
export default function BingoStart({ bingo, ansicht, buecher, frontcover, heute, onOeffnen, stil }: Props) {
  const karten = bingo.karten ?? [];
  const laufendes = heute.getFullYear();
  const jahr = bingo.nichtGeladen(laufendes) ? laufendes : vorgewaehltesJahr(karten, heute);
  const karte = karten.find((k) => k.jahr === jahr);
  const name = `Bingo ${jahr}`;

  if (bingo.nichtGeladen(jahr)) {
    return (
      <div {...stilRolle('karte')} style={{ ...stil, cursor: 'default' }}>
        <h2 {...ueberschriftAttr} style={{ margin: 0 }}>
          <button type="button" data-start-bingo={jahr} onClick={() => onOeffnen(jahr)} style={oeffnenStil}>
            {`${name} ›`}
          </button>
        </h2>
        <BingoLadefehler bingo={bingo} />
      </div>
    );
  }

  if (!karte || !spielbar(karte, heute)) {
    const stand = !karte ? undefined : karte.gestartet ? spielbarAbText(jahr) : `${ausgefuellt(karte)} von ${karte.felder.length} Feldern ausgefüllt`;
    return (
      <>
        <button type="button" data-start-bingo={jahr} onClick={() => onOeffnen(jahr)} {...stilRolle('karte')} style={stil}>
          <span data-start-bingo-titel="" style={titelStil}>
            {karte?.gestartet ? name : `${name} ${karte ? 'weiter ausfüllen' : 'anlegen'}`}
          </span>
          {stand ? (
            <span data-start-bingo-stand="" style={standStil}>
              {stand}
            </span>
          ) : null}
        </button>
        <BingoSpeicherfehler bingo={bingo} />
      </>
    );
  }

  if (ansicht === 'gross') {
    return (
      <div {...stilRolle('karte')} style={{ ...stil, cursor: 'default' }}>
        <h2 {...ueberschriftAttr} style={{ margin: 0 }}>
          <button type="button" data-start-bingo={jahr} onClick={() => onOeffnen(jahr)} style={oeffnenStil}>
            {`${name} ›`}
          </button>
        </h2>
        <p data-start-bingo-stand="" style={{ ...standStil, margin: `${abstand('xs')} 0 ${abstand('m')}` }}>
          {`${geschafft(karte)} von ${karte.felder.length} Feldern · ${reihenText(karte)}`}
        </p>
        <BingoSpiel karte={karte} bingo={bingo} buecher={buecher} frontcover={frontcover} heute={heute} />
      </div>
    );
  }

  const voll = kartenDatum(karte);
  return (
    <>
      <button type="button" data-start-bingo={jahr} onClick={() => onOeffnen(jahr)} {...stilRolle('karte')} style={{ ...stil, display: 'flex', alignItems: 'center', gap: abstand('l') }}>
        <span aria-hidden="true" style={{ position: 'relative', isolation: 'isolate', display: 'block', flex: '0 0 auto', width: '140px' }}>
          <BingoBrett karte={karte} bilder={bingo.bilder} mini />
          {voll ? <BingoStempel art="karte" datum={voll} mini /> : null}
        </span>
        <span style={{ display: 'block', minWidth: 0 }}>
          <span data-start-bingo-titel="" {...ueberschriftAttr} style={nameStil}>
            {name}
          </span>
          <span data-start-bingo-zahl="" style={zahlStil}>
            {`${geschafft(karte)} von ${karte.felder.length}`}
          </span>
          <span data-start-bingo-stand="" style={standStil}>
            {reihenText(karte)}
          </span>
        </span>
      </button>
      <BingoSpeicherfehler bingo={bingo} />
    </>
  );
}
