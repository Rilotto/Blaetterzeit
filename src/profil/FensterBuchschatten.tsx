import { useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import Symbolbild from '@/components/Symbolbild';
import { buchForm, buchFormAttr } from '@/components/coverFlaeche';
import { SCHREIBFENSTER_ZUG_SCHWELLE } from '@/buchdetails/reiter/rezension';
import { STANDARD_MASSE_MM } from '@/buchdetails/masse';
import { useDesign } from '@/design/designwahl';
import { useZurueckTaste } from '@/plattform/zurueckTaste';
import {
  abstand,
  BUCHSCHATTEN_STANDARD,
  detailsFarbe,
  ECKEN_MAX,
  ECKEN_MIN,
  rezensionFarbe,
  rubrikFarbe,
  SCHATTEN_MAX,
  SCHATTEN_MIN,
  SCHATTEN_STUETZPUNKTE,
  stilRolle,
  textstufe,
} from '@/theme';
import { fensterStil, griffBereichStil, griffStil, hintergrundStil, knopf, kopfStil, schliessenStil, titelStil, zeileNameStil } from './blattStil';

/** Beispielbücher der Vorschau in den Standardproportionen ihres Formats (REQ-157, REQ-073/REQ-077). */
const VORSCHAU = [
  { id: 'hardcover', name: 'Hardcover', farbe: rubrikFarbe('primaer') },
  { id: 'paperback', name: 'Paperback', farbe: rubrikFarbe('tertiaer') },
  { id: 'taschenbuch', name: 'Taschenbuch', farbe: rubrikFarbe('sekundaer') },
] as const;
/** Maßstab mm → px der Vorschau. */
const MASSSTAB = 0.5;

const vorschauStil: CSSProperties = {
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'flex-end',
  gap: abstand('xl'),
  marginTop: abstand('m'),
  padding: `${abstand('l')} 0 ${abstand('m')}`,
};
const buchSpalteStil: CSSProperties = { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: abstand('s') };
const buchNameStil: CSSProperties = { ...textstufe('meta'), color: detailsFarbe('zeileWert') };

const reglerBereichStil: CSSProperties = { marginTop: abstand('l') };
const reglerStil: CSSProperties = { display: 'block', width: '100%', minHeight: '44px', margin: 0, accentColor: rubrikFarbe('primaer') };
const skalaStil: CSSProperties = { position: 'relative', height: '18px', ...textstufe('meta'), color: rubrikFarbe('tertiaer') };
const skalaPunktStil = (prozent: number): CSSProperties => ({
  position: 'absolute',
  top: 0,
  left: `${prozent}%`,
  transform: prozent === 0 ? 'none' : prozent === 100 ? 'translateX(-100%)' : 'translateX(-50%)',
  whiteSpace: 'nowrap',
});

const standardKnopfStil: CSSProperties = {
  ...knopf,
  display: 'block',
  boxSizing: 'border-box',
  width: '100%',
  minHeight: '44px',
  marginTop: abstand('xl'),
  padding: `${abstand('s')} ${abstand('m')}`,
  borderRadius: '9999px',
  border: `2px solid ${detailsFarbe('kachelGewaehltRahmen')}`,
  backgroundColor: 'transparent',
  ...textstufe('text'),
  fontWeight: 600,
  color: rubrikFarbe('primaer'),
};

/** Beschriftungen unter dem Regler „Schatten“: Aus, Papier, Schwebend (REQ-157, Auslegung). */
const SCHATTEN_SKALA = SCHATTEN_STUETZPUNKTE.filter((p) => p.name !== 'Standard');

interface Props {
  /** Schließen über X, Herunterziehen, Tippen außerhalb oder Zurück-Taste; die Einstellung bleibt erhalten. */
  onSchliessen: () => void;
}

/**
 * Fenster „Buchschatten“ (REQ-157) im Stil des Fensters „Design“: Live-Vorschau mit Hardcover, Paperback und
 * Taschenbuch, stufenlose Regler „Schatten“ und „Ecken“ und „Auf Standard zurücksetzen“. Jede Änderung wirkt
 * sofort app-weit und wird dauerhaft gespeichert (kein „Sichern“).
 */
export default function FensterBuchschatten({ onSchliessen }: Props) {
  const { buchschatten, buchschattenWaehlen } = useDesign();
  const [versatz, setVersatz] = useState(0);
  const zug = useRef<{ start: number; strecke: number } | null>(null);

  const verlassen = useZurueckTaste(() => {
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

  return (
    <>
      <div data-buchschatten-hintergrund="" onClick={schliessen} style={hintergrundStil} />
      <div role="dialog" aria-modal="true" aria-label="Buchschatten" data-fenster-buchschatten="" {...stilRolle('blatt')} style={fensterStil(versatz)}>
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
          <h2 data-buchschatten-titel="" style={titelStil}>
            Buchschatten
          </h2>
          <button type="button" aria-label="Schließen" data-buchschatten-schliessen="" onClick={schliessen} style={schliessenStil}>
            <Symbolbild name="schliessen" farbe={rezensionFarbe('schliessenIcon')} groesse={18} />
          </button>
        </div>

        <div data-buchschatten-vorschau="" aria-hidden="true" style={vorschauStil}>
          {VORSCHAU.map((b) => {
            const masse = STANDARD_MASSE_MM[b.id];
            const breite = Math.round(masse.breite * MASSSTAB);
            const hoehe = Math.round(masse.hoehe * MASSSTAB);
            return (
              <span key={b.id} style={buchSpalteStil}>
                <span
                  data-vorschau-buch={b.id}
                  {...buchFormAttr(breite)}
                  style={{ display: 'block', width: `${breite}px`, height: `${hoehe}px`, backgroundColor: b.farbe, ...buchForm(breite) }}
                />
                <span style={buchNameStil}>{b.name}</span>
              </span>
            );
          })}
        </div>

        <div data-regler-bereich="schatten" style={reglerBereichStil}>
          <label htmlFor="bz-buchschatten-schatten" style={zeileNameStil}>
            Schatten
          </label>
          <input
            id="bz-buchschatten-schatten"
            type="range"
            min={SCHATTEN_MIN}
            max={SCHATTEN_MAX}
            step={1}
            data-regler="schatten"
            value={buchschatten.schatten}
            onChange={(e) => buchschattenWaehlen({ ...buchschatten, schatten: Number(e.currentTarget.value) })}
            style={reglerStil}
          />
          <div aria-hidden="true" style={skalaStil}>
            {SCHATTEN_SKALA.map((p) => (
              <span key={p.name} data-skala="schatten" style={skalaPunktStil(p.position)}>
                {p.name}
              </span>
            ))}
          </div>
        </div>

        <div data-regler-bereich="ecken" style={reglerBereichStil}>
          <label htmlFor="bz-buchschatten-ecken" style={zeileNameStil}>
            Ecken
          </label>
          <input
            id="bz-buchschatten-ecken"
            type="range"
            min={ECKEN_MIN}
            max={ECKEN_MAX}
            step={0.1}
            data-regler="ecken"
            value={buchschatten.ecken}
            onChange={(e) => buchschattenWaehlen({ ...buchschatten, ecken: Number(e.currentTarget.value) })}
            style={reglerStil}
          />
          <div aria-hidden="true" style={skalaStil}>
            <span data-skala="ecken" style={skalaPunktStil(0)}>
              eckig
            </span>
            <span data-skala="ecken" style={skalaPunktStil(100)}>
              rund
            </span>
          </div>
        </div>

        <button type="button" data-buchschatten-standard="" onClick={() => buchschattenWaehlen(BUCHSCHATTEN_STANDARD)} style={standardKnopfStil}>
          Auf Standard zurücksetzen
        </button>
      </div>
    </>
  );
}
