import { useMemo, useRef, useState, type CSSProperties } from 'react';
import iconX from '@/assets/icons/icon-x.png';
import type { Bildquelle } from '@/bild/bildquelle';
import Himmelskopf from '@/fensterplatz/Himmelskopf';
import Kopfzeile from '@/buchdetails/Kopfzeile';
import { kopfSchaltflaecheStil } from '@/buchdetails/stile';
import { sichernStil } from '@/buchdetails/BlattUnten';
import { alleAnsehenStil } from '@/buecher/AbschnittNochZuLesen';
import { kapselStil } from '@/buecher/Filterleiste';
import { useFensterSchliessen } from '@/components/Rueckfragefenster';
import Icon from '@/components/Icon';
import Symbolbild from '@/components/Symbolbild';
import {
  BINGO_GROESSEN,
  anlegbareJahre,
  ausgefuellt,
  dekoBildId,
  feldSetzen,
  geschafft,
  groesseAendern,
  mischen,
  neueKarte,
  reihenText,
  restWuerfeln,
  spielbar,
  spielbarAbText,
  startbar,
  starten,
  tauschen,
  vergangeneKarten,
  verlorenBei,
  vorschlag,
  type BingoGroesse,
  type Zufall,
} from '@/domain/bingo';
import type { Buch } from '@/domain/buch';
import { abstand, bingoFarbe, buchdetailsFarbe, stilRolle, ueberschriftAttr } from '@/theme';
import BingoBrett from './BingoBrett';
import { BingoLadefehler, BingoSpeicherfehler } from './BingoMeldung';
import BingoRueckfrage from './BingoRueckfrage';
import BingoSpiel from './BingoSpiel';
import BlattBingofeld from './BlattBingofeld';
import { felderAuffaechern } from './bewegung';
import { useHereingleiten, useObenBeginnen } from './seite';
import { aktionStil, hinweisStil, seitenInhaltStil, seitenStandStil, seitenTitelStil, textKnopfStil } from './stile';
import type { Bingo } from './useBingo';
import VergangeneJahre from './VergangeneJahre';

interface Props {
  /** Jahr, das die Startseite zeigt; im Dezember hier umschaltbar (REQ-186). */
  jahr: number;
  bingo: Bingo;
  buecher: readonly Buch[];
  frontcover: Readonly<Record<string, string>>;
  heute: Date;
  /** Zurück-Pfeil, „✕“ beim Anlegen, Android-Zurück und nach „Karte löschen“. */
  onZurueck: () => void;
  /** Galerie; in Tests ersetzbar. */
  bildquelle?: Bildquelle;
  zufall?: Zufall;
}

type Rueckfrage = { art: 'groesse'; groesse: BingoGroesse } | { art: 'starten' } | { art: 'loeschen' };

const seiteStil: CSSProperties = { boxSizing: 'border-box', width: '100%', maxWidth: '520px', margin: '0 auto', overflowX: 'clip', paddingBottom: abstand('xl') };
const jahreStil: CSSProperties = { display: 'flex', flexWrap: 'wrap', gap: abstand('s'), marginBottom: abstand('l') };
const titelZeileStil: CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: abstand('m') };
const groessenStil: CSSProperties = { display: 'flex', flexWrap: 'wrap', gap: abstand('s'), marginTop: abstand('l') };
const brettRahmenStil: CSSProperties = { marginTop: abstand('l') };
const aktionenStil: CSSProperties = { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: abstand('m'), marginTop: abstand('l') };

/** Bingo-Seite: Entwurf ausfüllen, würfeln, anordnen, starten (REQ-181, REQ-182), spielen (REQ-183), Jahre (REQ-186). */
export default function BingoSeite({ jahr: startJahr, bingo, buecher, frontcover, heute, onZurueck, bildquelle, zufall = Math.random }: Props) {
  const wurzel = useRef<HTMLDivElement>(null);
  const zurueck = useFensterSchliessen(useObenBeginnen(wurzel, onZurueck));
  const [jahr, setJahr] = useState(startJahr);
  const [vergangene, setVergangene] = useState(false);
  const gespeichert = bingo.karten?.find((k) => k.jahr === jahr);
  // Eine neue Karte entsteht erst mit der ersten Änderung im Speicher.
  const leer = useMemo(() => neueKarte(jahr), [jahr]);
  const karte = gespeichert ?? leer;
  const [offen, setOffen] = useState<number | null>(null);
  const [rueckfrage, setRueckfrage] = useState<Rueckfrage | null>(null);
  // Bleibt die Seite über Neujahr offen, zeigt sie das neue Jahr; offene Fenster galten der alten Karte (REQ-186, AK-1, AK-4).
  if (jahr < heute.getFullYear()) {
    setJahr(heute.getFullYear());
    setOffen(null);
    setRueckfrage(null);
  }
  const gitter = useRef<HTMLDivElement>(null);
  const brett = useRef<HTMLDivElement>(null);
  useHereingleiten(brett, jahr);
  const nichtGeladen = bingo.nichtGeladen(jahr);
  const entwurf = !karte.gestartet && !nichtGeladen;
  const feld = offen === null ? undefined : karte.felder[offen];
  const kannStarten = startbar(karte);
  const voll = ausgefuellt(karte) === karte.felder.length;

  const jahre = anlegbareJahre(heute);
  const jahresName = (j: number): string => {
    if (bingo.nichtGeladen(j)) return String(j);
    const gestartet = bingo.karten?.some((k) => k.jahr === j && k.gestartet);
    if (j === heute.getFullYear()) return gestartet ? `${j} läuft` : String(j);
    return `${j} ${gestartet ? 'bereit' : 'vorbereiten'}`;
  };
  const hatVergangene = vergangeneKarten(bingo.karten ?? [], heute).length > 0;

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

  if (vergangene) {
    return (
      <div ref={wurzel} data-bingo-seite={jahr} style={seiteStil}>
        <VergangeneJahre bingo={bingo} buecher={buecher} frontcover={frontcover} heute={heute} onZurueck={() => setVergangene(false)} />
      </div>
    );
  }

  return (
    <div ref={wurzel} data-bingo-seite={jahr} style={seiteStil}>
      <Himmelskopf>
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
      <div style={seitenInhaltStil}>
        {jahre.length > 1 && !bingo.ladefehler ? (
          <div role="group" aria-label="Jahr" style={jahreStil}>
            {jahre.map((j) => (
              <button key={j} type="button" data-bingo-jahr={j} aria-pressed={j === jahr} onClick={() => setJahr(j)} {...stilRolle('reiter')} style={kapselStil(j === jahr)}>
                {jahresName(j)}
              </button>
            ))}
          </div>
        ) : null}
        <div style={titelZeileStil}>
          <h1 data-bingo-titel="" {...ueberschriftAttr} {...stilRolle('seitentitel')} style={seitenTitelStil}>
            {entwurf ? 'Neues Bingo' : `Bingo ${jahr}`}
          </h1>
          {hatVergangene ? (
            <button type="button" data-bingo-vergangene="" onClick={() => setVergangene(true)} style={alleAnsehenStil}>
              Vergangene Jahre ›
            </button>
          ) : null}
        </div>
        {nichtGeladen ? null : (
          <p data-bingo-stand="" style={seitenStandStil}>
            {entwurf
              ? `Für ${jahr} · ${ausgefuellt(karte)} von ${karte.felder.length} Feldern ausgefüllt`
              : `${geschafft(karte)} von ${karte.felder.length} Feldern · ${spielbar(karte, heute) ? reihenText(karte) : spielbarAbText(jahr)}`}
          </p>
        )}
      </div>
      </Himmelskopf>
      <div style={{ ...seitenInhaltStil, paddingTop: 0 }}>
        {entwurf ? (
          <div role="group" aria-label="Größe" style={groessenStil}>
            {BINGO_GROESSEN.map((g) => (
              <button key={g} type="button" data-bingo-groesse={g} aria-pressed={g === karte.groesse} onClick={() => groesseWaehlen(g)} {...stilRolle('reiter')} style={kapselStil(g === karte.groesse)}>
                {`${g} × ${g}`}
              </button>
            ))}
          </div>
        ) : null}
        <div ref={brett} style={brettRahmenStil}>
          {nichtGeladen ? (
            <BingoLadefehler bingo={bingo} />
          ) : entwurf ? (
            <BingoBrett karte={karte} bilder={bingo.bilder} gitterRef={gitter} onAntippen={setOffen} onTauschen={(a, b) => bingo.aendern(jahr, (k) => tauschen(k, a, b))} />
          ) : (
            <BingoSpiel key={jahr} karte={karte} bingo={bingo} buecher={buecher} frontcover={frontcover} heute={heute} />
          )}
        </div>
        {entwurf ? (
          <>
            <BingoSpeicherfehler bingo={bingo} />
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
