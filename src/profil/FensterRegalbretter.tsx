import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import Symbolbild from '@/components/Symbolbild';
import { ZurueckSchaltflaeche } from '@/buchdetails/Kopfzeile';
import { KartenZeile, karteDetails } from '@/buchdetails/reiter/DetailsBereich';
import { SCHREIBFENSTER_ZUG_SCHWELLE } from '@/buchdetails/reiter/rezension';
import type { Buch } from '@/domain/buch';
import { useZurueckTaste } from '@/plattform/zurueckTaste';
import Regal from '@/regal/Regal';
import { REGAL_VARIANTEN, REGAL_VARIANTEN_NAMEN, regalBuecher, type RegalVariante } from '@/regal/regal';
import { BRETTER, STANDARD_WAENDE, aussehenText, waendeFuer, wandEintragFuer, type Aussehen } from '@/bibliothek/aussehen';
import { wandHintergrund } from '@/bibliothek/AussehenAnsicht';
import { useElixier, useFensterplatz } from '@/design/designwahl';
import { abstand, rezensionFarbe, stilRolle } from '@/theme';
import { fensterStil, griffBereichStil, griffStil, hintergrundStil, kopfStil, listeStil, schliessenStil, titelStil, zeileNameStil, zeileStil } from './blattStil';
import { Marke } from './FensterDesign';

const karteStil: CSSProperties = { ...karteDetails, margin: `${abstand('m')} 0 0` };

const zurueckStil: CSSProperties = { position: 'absolute', left: '-8px', top: '50%', transform: 'translateY(-50%)' };

const gruppenStil: CSSProperties = { ...listeStil, marginTop: abstand('m') };
const wandVorschauStil: CSSProperties = { flex: '0 0 auto', width: '112px', height: '48px', borderRadius: '6px', overflow: 'hidden' };

/** Breite der kleinen Vorschau im Fenster „Bücherziel“. */
const VORSCHAU_BREITE = 112;
const vorschauStil: CSSProperties = { flex: '0 0 auto', width: `${VORSCHAU_BREITE}px`, overflow: 'hidden', pointerEvents: 'none' };

/** Beispielbücher der Vorschau (ohne Cover, verschiedene Formate). */
const VORSCHAU_BUECHER: Buch[] = [
  { id: 'vorschau-1', titel: '', status: 'gelesen', format: 'print', unterformat: 'hardcover' },
  { id: 'vorschau-2', titel: '', status: 'gelesen', format: 'print', unterformat: 'taschenbuch' },
  { id: 'vorschau-3', titel: '', status: 'gelesen', format: 'print', unterformat: 'paperback' },
  { id: 'vorschau-4', titel: '', status: 'gelesen', format: 'print', unterformat: 'kleinformat' },
];
const vorschauBuecher = regalBuecher(VORSCHAU_BUECHER, {}, 0.17, 40);

/** Kleine Vorschau einer Variante: Brett mit einigen Büchern (REQ-125, AK-4); dieselbe Komponente wie auf der Kachel. */
export function RegalVorschau({ variante }: { variante: RegalVariante }) {
  return (
    <span data-regal-vorschau={variante} style={vorschauStil}>
      <Regal buecher={vorschauBuecher} variante={variante} skala={0.55} scrollbar={false} />
    </span>
  );
}

interface Props {
  /** Aktive Variante „Bücherziel“. */
  buecherziel: RegalVariante;
  /** Antippen einer Variante: sofort übernehmen und speichern (REQ-125, AK-5). */
  onWaehlen: (v: RegalVariante) => void;
  /** Standard-Aussehen neuer Bibliotheken (REQ-148). */
  bibliothek: Aussehen;
  /** Antippen einer Wand bzw. eines Regalbretts im Fenster „Bibliothek“: sofort übernehmen und speichern. */
  onBibliothekWaehlen: (a: Aussehen) => void;
  /** X, Herunterziehen, Tippen außerhalb bzw. Zurück-Taste auf der ersten Stufe: beide Fenster schließen. */
  onSchliessen: () => void;
}

/**
 * Fenster „Regalbretter“ (REQ-125) mit den Zeilen „Bibliothek“ und „Bücherziel“; zweite Stufe „Bücherziel“ mit den
 * Varianten bzw. „Bibliothek“ mit Wand und Regalbrett für neue Bibliotheken (REQ-148), Zurück-Pfeil zur ersten
 * Stufe. Stil wie die Fenster „Design“ und „Logo“.
 */
export default function FensterRegalbretter({ buecherziel, onWaehlen, bibliothek, onBibliothekWaehlen, onSchliessen }: Props) {
  const fensterplatz = useFensterplatz() !== null;
  const elixier = useElixier();
  const [stufe, setStufe] = useState<'regalbretter' | 'buecherziel' | 'bibliothek'>('regalbretter');
  const stufeRef = useRef(stufe);
  useEffect(() => {
    stufeRef.current = stufe;
  }, [stufe]);
  const [versatz, setVersatz] = useState(0);
  const zug = useRef<{ start: number; strecke: number } | null>(null);

  // Zurück-Taste: auf der zweiten Stufe zurück zu „Regalbretter“ (Fenster bleibt offen), sonst schließen.
  const verlassen = useZurueckTaste(() => {
    if (stufeRef.current !== 'regalbretter') {
      setStufe('regalbretter');
      return true;
    }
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

  const titel = stufe === 'buecherziel' ? 'Bücherziel' : stufe === 'bibliothek' ? 'Bibliothek' : 'Regalbretter';

  return (
    <>
      <div data-regalbretter-hintergrund="" onClick={schliessen} style={hintergrundStil} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titel}
        data-fenster-regalbretter=""
        data-stufe={stufe}
        {...(stufe === 'buecherziel' ? { 'data-fenster-buecherziel': '' } : {})}
        {...(stufe === 'bibliothek' ? { 'data-standard-aussehen': '' } : {})}
        {...stilRolle('blatt')}
        style={fensterStil(versatz)}
      >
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
          {stufe !== 'regalbretter' ? (
            <span data-buecherziel-zurueck="" data-regalbretter-zurueck="" style={zurueckStil}>
              <ZurueckSchaltflaeche onClick={() => setStufe('regalbretter')} />
            </span>
          ) : null}
          <h2 data-regalbretter-titel="" style={titelStil}>
            {titel}
          </h2>
          <button type="button" aria-label="Schließen" data-regalbretter-schliessen="" onClick={schliessen} style={schliessenStil}>
            <Symbolbild name="schliessen" farbe={rezensionFarbe('schliessenIcon')} groesse={18} />
          </button>
        </div>

        {stufe === 'regalbretter' ? (
          <div data-regalbretter-karte="" {...stilRolle('karte')} style={karteStil}>
            {/* „Bibliothek“: Standard-Aussehen neuer Bibliotheken (REQ-125, REQ-148). */}
            <KartenZeile
              zeilenAttribute={{ 'data-regalbretter-zeile': 'bibliothek' }}
              anzeigeAttribute={{ 'data-bibliothek-anzeige': '' }}
              beschriftung="Bibliothek"
              wert={`${aussehenText(bibliothek, fensterplatz, elixier)} `}
              pfeil
              onAntippen={() => setStufe('bibliothek')}
            />
            <KartenZeile
              zeilenAttribute={{ 'data-regalbretter-zeile': 'buecherziel' }}
              anzeigeAttribute={{ 'data-buecherziel-anzeige': '' }}
              beschriftung="Bücherziel"
              wert={`${REGAL_VARIANTEN_NAMEN[buecherziel]} `}
              pfeil
              letzte
              onAntippen={() => setStufe('buecherziel')}
            />
          </div>
        ) : stufe === 'bibliothek' ? (
          <>
            <div role="radiogroup" aria-label="Wand" data-standard-gruppe="wand" style={gruppenStil}>
              <h3 style={{ ...zeileNameStil, margin: 0 }}>Wand</h3>
              {waendeFuer(fensterplatz, STANDARD_WAENDE, elixier).map((w) => {
                const aktiv = w.id === wandEintragFuer(bibliothek.wand, fensterplatz, elixier).id;
                return (
                  <button
                    key={w.id}
                    type="button"
                    role="radio"
                    aria-checked={aktiv}
                    data-standard-wand={w.id}
                    data-aktiv={aktiv ? 'true' : 'false'}
                    onClick={() => {
                      if (!aktiv) onBibliothekWaehlen({ ...bibliothek, wand: w.id });
                    }}
                    {...stilRolle('eintrag')}
                    style={zeileStil(aktiv)}
                  >
                    <span data-wand-vorschau={w.id} style={{ ...wandVorschauStil, ...wandHintergrund(w, undefined) }} />
                    <span style={zeileNameStil}>{w.name}</span>
                    <Marke aktiv={aktiv} />
                  </button>
                );
              })}
            </div>
            <div role="radiogroup" aria-label="Regalbrett" data-standard-gruppe="brett" style={gruppenStil}>
              <h3 style={{ ...zeileNameStil, margin: 0 }}>Regalbrett</h3>
              {BRETTER.map((b) => {
                const aktiv = b.id === bibliothek.brett;
                return (
                  <button
                    key={b.id}
                    type="button"
                    role="radio"
                    aria-checked={aktiv}
                    data-standard-brett={b.id}
                    data-aktiv={aktiv ? 'true' : 'false'}
                    onClick={() => {
                      if (!aktiv) onBibliothekWaehlen({ ...bibliothek, brett: b.id });
                    }}
                    {...stilRolle('eintrag')}
                    style={zeileStil(aktiv)}
                  >
                    <RegalVorschau variante={b.winkel} />
                    <span style={zeileNameStil}>{b.name}</span>
                    <Marke aktiv={aktiv} />
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <div role="radiogroup" aria-label="Bücherziel" data-buecherziel-liste="" style={listeStil}>
            {REGAL_VARIANTEN.map((v) => {
              const aktiv = v === buecherziel;
              return (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={aktiv}
                  data-regal-variante={v}
                  data-aktiv={aktiv ? 'true' : 'false'}
                  onClick={() => {
                    if (!aktiv) onWaehlen(v);
                  }}
                  {...stilRolle('eintrag')}
                  style={zeileStil(aktiv)}
                >
                  <RegalVorschau variante={v} />
                  <span data-regal-variante-name="" style={zeileNameStil}>
                    {REGAL_VARIANTEN_NAMEN[v]}
                  </span>
                  <Marke aktiv={aktiv} />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
