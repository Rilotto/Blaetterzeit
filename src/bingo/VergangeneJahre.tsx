import { useRef, useState, type CSSProperties } from 'react';
import Himmelskopf from '@/fensterplatz/Himmelskopf';
import Kopfzeile from '@/buchdetails/Kopfzeile';
import { useFensterSchliessen } from '@/components/Rueckfragefenster';
import { beendetDatumText } from '@/domain/ausgabe';
import { geschafft, kartenDatum, reihen, reihenText, vergangeneKarten, type BingoKarte } from '@/domain/bingo';
import type { Buch } from '@/domain/buch';
import { abstand, bingoFarbe, stilRolle, textstufe, ueberschriftAttr } from '@/theme';
import BingoBrett from './BingoBrett';
import BingoSpiel from './BingoSpiel';
import { useObenBeginnen } from './seite';
import { seitenInhaltStil, seitenStandStil, seitenTitelStil } from './stile';
import type { Bingo } from './useBingo';

interface Props {
  bingo: Bingo;
  buecher: readonly Buch[];
  frontcover: Readonly<Record<string, string>>;
  heute: Date;
  onZurueck: () => void;
}

const listeStil: CSSProperties = { margin: `${abstand('l')} 0 0`, padding: 0, listStyle: 'none' };
const eintragStil: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: abstand('l'),
  width: '100%',
  margin: 0,
  padding: `${abstand('l')} 0`,
  border: 'none',
  borderTop: `1px solid ${bingoFarbe('feldRahmen')}`,
  background: 'none',
  textAlign: 'left',
  fontFamily: 'inherit',
  ...textstufe('meta'),
  lineHeight: 1.5,
  color: bingoFarbe('hinweis'),
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};
const nameStil: CSSProperties = { display: 'block', ...textstufe('titel'), fontWeight: 600, color: bingoFarbe('feldText') };
const KEINE_BILDER = {};

/** „2 Bingos“, bei voller Karte „Ganze Karte am 28.12.2027“. */
function bingosText(karte: BingoKarte): string {
  const datum = kartenDatum(karte);
  if (datum) return `Ganze Karte am ${beendetDatumText(datum)}`;
  const n = reihen(karte).length;
  return n === 1 ? '1 Bingo' : `${n} Bingos`;
}

/** „Vergangene Jahre“ (REQ-186): Liste der gestarteten Karten früherer Jahre; Antippen öffnet die Karte. */
export default function VergangeneJahre({ bingo, buecher, frontcover, heute, onZurueck }: Props) {
  const wurzel = useRef<HTMLDivElement>(null);
  const zurueck = useFensterSchliessen(useObenBeginnen(wurzel, onZurueck));
  const [jahr, setJahr] = useState<number | null>(null);
  const karten = vergangeneKarten(bingo.karten ?? [], heute);
  const karte = karten.find((k) => k.jahr === jahr);
  return (
    <div ref={wurzel}>
      {karte ? (
        <VergangeneKarte karte={karte} bingo={bingo} buecher={buecher} frontcover={frontcover} heute={heute} onZurueck={() => setJahr(null)} />
      ) : (
        <>
          <Himmelskopf>
            <Kopfzeile onZurueck={zurueck} />
            <div style={seitenInhaltStil}>
              <h1 {...ueberschriftAttr} {...stilRolle('seitentitel')} style={seitenTitelStil}>
                Vergangene Jahre
              </h1>
            </div>
          </Himmelskopf>
          <div style={{ ...seitenInhaltStil, paddingTop: 0 }}>
            <ul style={listeStil}>
              {karten.map((k) => (
                <li key={k.jahr}>
                  <button type="button" data-bingo-vergangen={k.jahr} onClick={() => setJahr(k.jahr)} style={eintragStil}>
                    <span aria-hidden="true" style={{ display: 'block', flex: '0 0 auto', width: '92px' }}>
                      <BingoBrett karte={k} bilder={KEINE_BILDER} mini />
                    </span>
                    <span style={{ display: 'block', minWidth: 0 }}>
                      <span style={nameStil}>{`Bingo ${k.jahr}`}</span>
                      <span style={{ display: 'block' }}>{`${geschafft(k)} von ${k.felder.length} Feldern`}</span>
                      <span style={{ display: 'block' }}>{bingosText(k)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}

/** Karte eines früheren Jahres: Felder vergrößern, nachtragen und ändern; „Zurück“ führt zur Liste. */
function VergangeneKarte({ karte, onZurueck, ...rest }: Props & { karte: BingoKarte }) {
  const wurzel = useRef<HTMLDivElement>(null);
  const zurueck = useFensterSchliessen(useObenBeginnen(wurzel, onZurueck));
  return (
    <div ref={wurzel}>
      <Himmelskopf>
      <Kopfzeile onZurueck={zurueck} />
      <div style={seitenInhaltStil}>
        <h1 data-bingo-titel="" {...ueberschriftAttr} {...stilRolle('seitentitel')} style={seitenTitelStil}>
          {`Bingo ${karte.jahr}`}
        </h1>
        <p data-bingo-stand="" style={seitenStandStil}>
          {`${geschafft(karte)} von ${karte.felder.length} Feldern · ${reihenText(karte)}`}
        </p>
      </div>
      </Himmelskopf>
      <div style={{ ...seitenInhaltStil, paddingTop: 0 }}>
        <div style={{ marginTop: abstand('l') }}>
          <BingoSpiel karte={karte} {...rest} />
        </div>
      </div>
    </div>
  );
}
