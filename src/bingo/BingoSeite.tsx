import { useMemo, useRef, useState, type CSSProperties } from 'react';
import iconX from '@/assets/icons/icon-x.png';
import type { Bildquelle } from '@/bild/bildquelle';
import Kopfzeile from '@/buchdetails/Kopfzeile';
import { kopfSchaltflaecheStil } from '@/buchdetails/stile';
import { sichernStil } from '@/buchdetails/BlattUnten';
import { kapselStil } from '@/buecher/Filterleiste';
import { useFensterSchliessen } from '@/components/Rueckfragefenster';
import Icon from '@/components/Icon';
import Symbolbild from '@/components/Symbolbild';
import {
  BINGO_GROESSEN,
  ausgefuellt,
  dekoBildId,
  feldSetzen,
  geschafft,
  groesseAendern,
  mischen,
  neueKarte,
  restWuerfeln,
  spielbar,
  spielbarAbText,
  startbar,
  starten,
  tauschen,
  verlorenBei,
  vorschlag,
  type BingoGroesse,
  type Zufall,
} from '@/domain/bingo';
import { abstand, bildschirmrand, bingoFarbe, buchdetailsFarbe, stilRolle, textstufe, ueberschrift, ueberschriftAttr } from '@/theme';
import BingoBrett from './BingoBrett';
import BingoRueckfrage from './BingoRueckfrage';
import BlattBingofeld from './BlattBingofeld';
import { felderAuffaechern } from './bewegung';
import { aktionStil, hinweisStil, textKnopfStil } from './stile';
import type { Bingo } from './useBingo';

interface Props {
  jahr: number;
  bingo: Bingo;
  heute: Date;
  /** Zurück-Pfeil, „✕“ beim Anlegen, Android-Zurück und nach „Karte löschen“. */
  onZurueck: () => void;
  /** Galerie; in Tests ersetzbar. */
  bildquelle?: Bildquelle;
  zufall?: Zufall;
}

type Rueckfrage = { art: 'groesse'; groesse: BingoGroesse } | { art: 'starten' } | { art: 'loeschen' };

const seiteStil: CSSProperties = { boxSizing: 'border-box', width: '100%', maxWidth: '520px', margin: '0 auto', overflowX: 'clip', paddingBottom: abstand('xl') };
const inhaltStil: CSSProperties = { padding: `${abstand('l')} ${bildschirmrand} 0` };
const titelStil: CSSProperties = { margin: 0, ...ueberschrift('seite'), fontWeight: 700, lineHeight: 1.2, color: bingoFarbe('titel') };
const standStil: CSSProperties = { margin: `${abstand('xs')} 0 0`, ...textstufe('meta'), color: bingoFarbe('hinweis') };
const groessenStil: CSSProperties = { display: 'flex', flexWrap: 'wrap', gap: abstand('s'), marginTop: abstand('l') };
const brettRahmenStil: CSSProperties = { marginTop: abstand('l') };
const aktionenStil: CSSProperties = { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: abstand('m'), marginTop: abstand('l') };

/** Bingo-Seite (REQ-181, REQ-182): Entwurf ausfüllen, würfeln, anordnen, starten; Karte löschen. */
export default function BingoSeite({ jahr, bingo, heute, onZurueck, bildquelle, zufall = Math.random }: Props) {
  const zurueck = useFensterSchliessen(onZurueck);
  const gespeichert = bingo.karten?.find((k) => k.jahr === jahr);
  // Eine neue Karte entsteht erst mit der ersten Änderung im Speicher.
  const leer = useMemo(() => neueKarte(jahr), [jahr]);
  const karte = gespeichert ?? leer;
  const [offen, setOffen] = useState<number | null>(null);
  const [rueckfrage, setRueckfrage] = useState<Rueckfrage | null>(null);
  const gitter = useRef<HTMLDivElement>(null);
  const entwurf = !karte.gestartet;
  const feld = offen === null ? undefined : karte.felder[offen];
  const kannStarten = startbar(karte);
  const voll = ausgefuellt(karte) === karte.felder.length;

  const groesseWaehlen = (groesse: BingoGroesse) => {
    if (verlorenBei(karte, groesse) > 0) setRueckfrage({ art: 'groesse', groesse });
    else bingo.aendern(jahr, (k) => groesseAendern(k, groesse));
  };
  const allesNeu = (aenderung: typeof mischen) => {
    bingo.aendern(jahr, (k) => aenderung(k, zufall));
    felderAuffaechern(gitter.current);
  };

  const schliessen = () => setRueckfrage(null);
  const fenster = () => {
    if (!rueckfrage) return null;
    if (rueckfrage.art === 'groesse') {
      const n = verlorenBei(karte, rueckfrage.groesse);
      return (
        <BingoRueckfrage
          art="groesse"
          text={`Auf ${rueckfrage.groesse} × ${rueckfrage.groesse} verkleinern? ${n === 1 ? 'Ein ausgefülltes Feld geht' : `${n} ausgefüllte Felder gehen`} dabei verloren.`}
          ja="Verkleinern"
          onNein={schliessen}
          onJa={() => {
            schliessen();
            bingo.aendern(jahr, (k) => groesseAendern(k, rueckfrage.groesse));
          }}
        />
      );
    }
    if (rueckfrage.art === 'starten') {
      return (
        <BingoRueckfrage
          art="starten"
          text="Bingo starten? Danach ist die Karte fest: Aufgaben, Gestaltung, Größe und Anordnung lassen sich nicht mehr ändern."
          ja="Bingo starten"
          onNein={schliessen}
          onJa={() => {
            schliessen();
            bingo.aendern(jahr, starten);
          }}
        />
      );
    }
    return (
      <BingoRueckfrage
        art="loeschen"
        text={`Karte für ${jahr} löschen? Alle Felder gehen verloren.`}
        ja="Löschen"
        onNein={schliessen}
        onJa={() => {
          schliessen();
          bingo.loeschen(jahr);
          zurueck();
        }}
      />
    );
  };

  return (
    <div data-bingo-seite={jahr} style={seiteStil}>
      <Kopfzeile
        onZurueck={zurueck}
        rechts={
          entwurf ? (
            <button type="button" aria-label="Schließen" data-bingo-schliessen="" onClick={zurueck} style={kopfSchaltflaecheStil}>
              <Icon datei="icon-x.png" url={iconX} farbe={buchdetailsFarbe('kopfzeilenSymbol')} groesse={18} />
            </button>
          ) : undefined
        }
      />
      <div style={inhaltStil}>
        <h1 data-bingo-titel="" {...ueberschriftAttr} {...stilRolle('seitentitel')} style={titelStil}>
          {entwurf ? 'Neues Bingo' : `Bingo ${jahr}`}
        </h1>
        <p data-bingo-stand="" style={standStil}>
          {entwurf
            ? `Für ${jahr} · ${ausgefuellt(karte)} von ${karte.felder.length} Feldern ausgefüllt`
            : `${geschafft(karte)} von ${karte.felder.length} Feldern${spielbar(karte, heute) ? '' : ` · ${spielbarAbText(jahr)}`}`}
        </p>
        {entwurf ? (
          <div role="group" aria-label="Größe" style={groessenStil}>
            {BINGO_GROESSEN.map((g) => (
              <button key={g} type="button" data-bingo-groesse={g} aria-pressed={g === karte.groesse} onClick={() => groesseWaehlen(g)} {...stilRolle('reiter')} style={kapselStil(g === karte.groesse)}>
                {`${g} × ${g}`}
              </button>
            ))}
          </div>
        ) : null}
        <div style={brettRahmenStil}>
          <BingoBrett
            karte={karte}
            bilder={bingo.bilder}
            gitterRef={gitter}
            onAntippen={entwurf ? setOffen : undefined}
            onTauschen={entwurf ? (a, b) => bingo.aendern(jahr, (k) => tauschen(k, a, b)) : undefined}
          />
        </div>
        {entwurf ? (
          <>
            <div style={aktionenStil}>
              <button type="button" data-bingo-rest-wuerfeln="" disabled={voll} onClick={() => allesNeu(restWuerfeln)} style={aktionStil(!voll)}>
                <Symbolbild name="wuerfel" farbe={bingoFarbe('aktionSchrift')} groesse={20} />
                Rest würfeln
              </button>
              <button type="button" data-bingo-mischen="" onClick={() => allesNeu(mischen)} style={aktionStil()}>
                <Symbolbild name="mischen" farbe={bingoFarbe('aktionSchrift')} groesse={20} />
                Mischen
              </button>
            </div>
            <button
              type="button"
              data-bingo-starten=""
              disabled={!kannStarten}
              onClick={() => setRueckfrage({ art: 'starten' })}
              style={{ ...sichernStil, height: '44px', marginTop: abstand('m'), ...(kannStarten ? {} : { opacity: 0.45, cursor: 'default' }) }}
            >
              Bingo starten
            </button>
            <p style={hinweisStil}>Nach dem Start ist die Karte fest.</p>
          </>
        ) : null}
        {gespeichert ? (
          <button type="button" data-bingo-loeschen="" onClick={() => setRueckfrage({ art: 'loeschen' })} style={textKnopfStil}>
            Karte löschen
          </button>
        ) : null}
      </div>
      {entwurf && offen !== null && feld ? (
        <BlattBingofeld
          key={offen}
          feld={feld}
          bild={bingo.bilder[dekoBildId(feld.deko) ?? '']}
          bildquelle={bildquelle}
          wuerfeln={(text) => vorschlag(karte, zufall, text)}
          onUebernehmen={async (e) => {
            if ('neuesBild' in e) {
              if (!(await bingo.feldMitBild(jahr, offen, e.text, e.art, e.neuesBild))) return false;
            } else bingo.aendern(jahr, (k) => feldSetzen(k, offen, e.feld));
            setOffen(null);
            return true;
          }}
          onLeeren={() => {
            bingo.aendern(jahr, (k) => feldSetzen(k, offen, { text: '' }));
            setOffen(null);
          }}
          onSchliessen={() => setOffen(null)}
        />
      ) : null}
      {fenster()}
    </div>
  );
}
