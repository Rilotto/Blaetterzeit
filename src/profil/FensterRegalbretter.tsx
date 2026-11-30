import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import Symbolbild from '@/components/Symbolbild';
import { ZurueckSchaltflaeche } from '@/buchdetails/Kopfzeile';
import { KartenZeile, karteDetails } from '@/buchdetails/reiter/DetailsBereich';
import { SCHREIBFENSTER_ZUG_SCHWELLE } from '@/buchdetails/reiter/rezension';
import type { Buch } from '@/domain/buch';
import { useZurueckTaste } from '@/plattform/zurueckTaste';
import Regal from '@/regal/Regal';
import { REGAL_VARIANTEN, REGAL_VARIANTEN_NAMEN, regalBuecher, type RegalVariante } from '@/regal/regal';
import { HINWEIS_3D_MS, HINWEIS_3D_TEXT } from '@/views/BuchDetails';
import { abstand, ansicht3dFarbe, ansicht3dSchatten, bildschirmrand, rezensionFarbe, stilRolle, textstufe } from '@/theme';
import { fensterStil, griffBereichStil, griffStil, hintergrundStil, kopfStil, listeStil, schliessenStil, titelStil, zeileNameStil, zeileStil } from './blattStil';
import { Marke } from './FensterDesign';

const karteStil: CSSProperties = { ...karteDetails, margin: `${abstand('m')} 0 0` };

const zurueckStil: CSSProperties = { position: 'absolute', left: '-8px', top: '50%', transform: 'translateY(-50%)' };

/** Kurz eingeblendeter Hinweis wie in den Buchdetails (REQ-119-Muster). */
const hinweisStil: CSSProperties = {
  position: 'fixed',
  left: '50%',
  bottom: `calc(${abstand('xl')} * 3)`,
  zIndex: 70,
  transform: 'translateX(-50%)',
  maxWidth: `calc(100% - 2 * ${bildschirmrand})`,
  boxSizing: 'border-box',
  padding: `${abstand('s')} ${abstand('l')}`,
  borderRadius: '999px',
  backgroundColor: ansicht3dFarbe('hinweisFlaeche'),
  color: ansicht3dFarbe('hinweisSchrift'),
  boxShadow: ansicht3dSchatten,
  ...textstufe('text'),
  textAlign: 'center',
};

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
  /** X, Herunterziehen, Tippen außerhalb bzw. Zurück-Taste auf der ersten Stufe: beide Fenster schließen. */
  onSchliessen: () => void;
}

/**
 * Fenster „Regalbretter“ (REQ-125) mit den Zeilen „Bibliothek“ (noch ohne Funktion) und „Bücherziel“; zweite
 * Stufe „Bücherziel“ mit den Varianten, Zurück-Pfeil zur ersten Stufe. Stil wie die Fenster „Design“ und „Logo“.
 */
export default function FensterRegalbretter({ buecherziel, onWaehlen, onSchliessen }: Props) {
  const [stufe, setStufe] = useState<'regalbretter' | 'buecherziel'>('regalbretter');
  const stufeRef = useRef(stufe);
  useEffect(() => {
    stufeRef.current = stufe;
  }, [stufe]);
  const [hinweis, setHinweis] = useState(0);
  const [versatz, setVersatz] = useState(0);
  const zug = useRef<{ start: number; strecke: number } | null>(null);

  useEffect(() => {
    if (hinweis === 0) return;
    const t = setTimeout(() => setHinweis(0), HINWEIS_3D_MS);
    return () => clearTimeout(t);
  }, [hinweis]);

  // Zurück-Taste: auf der Stufe „Bücherziel“ zurück zu „Regalbretter“ (Fenster bleibt offen), sonst schließen.
  const verlassen = useZurueckTaste(() => {
    if (stufeRef.current === 'buecherziel') {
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

  const titel = stufe === 'buecherziel' ? 'Bücherziel' : 'Regalbretter';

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
          {stufe === 'buecherziel' ? (
            <span data-buecherziel-zurueck="" style={zurueckStil}>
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
            {/* „Bibliothek“ hat noch keine Funktion: nur „›“, kein Wert (REQ-125, AK-2/AK-3). */}
            <KartenZeile
              zeilenAttribute={{ 'data-regalbretter-zeile': 'bibliothek' }}
              beschriftung="Bibliothek"
              wert=""
              pfeil
              onAntippen={() => setHinweis((n) => n + 1)}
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
      {hinweis > 0 ? (
        <p role="status" key={hinweis} data-regalbretter-hinweis="" style={hinweisStil}>
          {HINWEIS_3D_TEXT}
        </p>
      ) : null}
    </>
  );
}
