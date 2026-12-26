import type { CSSProperties } from 'react';
import { MATERIAL_PFADE } from '@/assets/material-symbols/pfade';
import { Ceo } from '@/bibliothek/Symbole';
import { RAND } from '@/buchdetails/masse';
import { ueberschriftStil } from '@/buchdetails/reiter/DetailsBereich';
import { abschnittKopfStil } from '@/buchdetails/reiter/rezension';
import type { Karte } from '@/domain/figuren';
import { abstand, figurenFarbe, tippflaeche, textstufe, ueberschriftAttr } from '@/theme';
import { Ausschnitt, HOCH, kachelStil, QUER } from './bausteine';
import { Goldrand } from './Schimmer';
import type { Figurensteuerung } from './useFiguren';

const ABSCHNITTE = [
  { id: 'figuren', art: 'figur', titel: 'Figuren', neu: '+ Figur', plus: 'Neue Figur', spalten: 3, verhaeltnis: HOCH, abstand: '16px' },
  { id: 'orte', art: 'ort', titel: 'Orte', neu: '+ Ort', plus: 'Neuer Ort', spalten: 2, verhaeltnis: QUER, abstand: '20px' },
] as const;

const hinweisStil: CSSProperties = { margin: `${abstand('l')} ${RAND}px 0`, ...textstufe('meta'), lineHeight: 1.4, color: figurenFarbe('nebentext') };

/** Herz einer Lieblingsfigur auf ihrem Bild. */
function LieblingsHerz() {
  return (
    <svg aria-label="Lieblingsfigur" role="img" viewBox="0 -960 960 960" width={20} height={20} style={{ position: 'absolute', right: '8px', top: '8px', overflow: 'visible' }}>
      <path d={MATERIAL_PFADE.herz} fill={figurenFarbe('herz')} stroke={figurenFarbe('herzRand')} strokeWidth={110} strokeLinejoin="round" paintOrder="stroke" />
    </svg>
  );
}

/** Reiter „Figuren & Orte“ (REQ-190): alle in diesem Band bekannten Figuren und Orte der Saga. */
export default function FigurenBereich({ f }: { f: Figurensteuerung }) {
  const oeffnen = (k: Karte) => f.oeffnen({ art: k.art, id: k.id });
  // Unter einer geöffneten Karte bzw. einem Blatt ruht der Schimmer.
  const verdeckt = f.stapel.length > 0 || f.blatt !== null;
  return (
    <>
      {ABSCHNITTE.map((a) => {
        const karten: readonly Karte[] = a.art === 'figur' ? f.figuren : f.orte;
        const neu = () => f.setBlatt({ art: a.art });
        return (
          <section key={a.id} aria-label={a.titel} data-figuren-abschnitt={a.id}>
            <div style={abschnittKopfStil}>
              <h2 data-abschnitt-ueberschrift="" {...ueberschriftAttr} style={ueberschriftStil}>
                {a.titel}
              </h2>
              <button type="button" data-karte-neu={a.art} aria-label={a.plus} disabled={!f.stand} onClick={neu} style={{ ...kachelStil, display: 'flex', alignItems: 'center', justifyContent: 'center', width: tippflaeche, height: tippflaeche, margin: `calc(-1 * ${abstand('m')})` }}>
                <Ceo name="plus" farbe={figurenFarbe('plus')} groesse={22} />
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${a.spalten}, minmax(0, 1fr))`, gap: a.abstand, margin: `0 ${RAND}px`, alignItems: 'start' }}>
              {karten.map((k) => {
                const liebling = k.art === 'figur' && k.liebling === true;
                return (
                  <button key={k.id} type="button" data-karte={k.id} data-liebling={liebling ? 'true' : undefined} onClick={() => oeffnen(k)} style={kachelStil}>
                    <span style={{ position: 'relative', display: 'block' }}>
                      {liebling ? (
                        <>
                          <Goldrand schimmer="bild" pausiert={verdeckt} radius={14} breite={3} fuellend stil={{ aspectRatio: String(a.verhaeltnis) }}>
                            <Ausschnitt bild={k.bilder[0]} name={k.name} laden={f.ausschnitt} radius={11} schatten={false} />
                          </Goldrand>
                          <LieblingsHerz />
                        </>
                      ) : (
                        <Ausschnitt bild={k.bilder[0]} name={k.name} laden={f.ausschnitt} verhaeltnis={a.verhaeltnis} />
                      )}
                    </span>
                    <span style={{ display: 'block', marginTop: abstand('s'), ...textstufe('text'), fontWeight: 600, lineHeight: 1.25, overflowWrap: 'break-word' }}>{k.name}</span>
                  </button>
                );
              })}
              <button
                type="button"
                data-karte-neu={a.art}
                disabled={!f.stand}
                onClick={neu}
                style={{
                  ...kachelStil,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  aspectRatio: String(a.verhaeltnis),
                  borderRadius: '14px',
                  border: `1.5px dashed ${figurenFarbe('neuRahmen')}`,
                  backgroundColor: figurenFarbe('neuFlaeche'),
                  color: figurenFarbe('neuSchrift'),
                  ...textstufe('text'),
                  fontStyle: 'italic',
                }}
              >
                {a.neu}
              </button>
            </div>
          </section>
        );
      })}
      {f.ladefehler ? (
        <p role="alert" data-figuren-fehler="" style={hinweisStil}>
          Figuren und Orte lassen sich gerade nicht laden. Es ist nichts verloren.{' '}
          <button type="button" onClick={() => void f.neuLaden()} style={{ ...kachelStil, display: 'inline', width: 'auto', ...textstufe('meta'), fontWeight: 600, color: figurenFarbe('akzent') }}>
            Erneut versuchen
          </button>
        </p>
      ) : null}
      {f.stand && f.stand.unlesbar > 0 ? (
        <p role="status" data-figuren-unlesbar="" style={hinweisStil}>
          {f.stand.unlesbar === 1 ? 'Eine Karte lässt sich gerade nicht lesen. Sie bleibt' : `${f.stand.unlesbar} Karten lassen sich gerade nicht lesen. Sie bleiben`} unverändert gespeichert.
        </p>
      ) : null}
    </>
  );
}
