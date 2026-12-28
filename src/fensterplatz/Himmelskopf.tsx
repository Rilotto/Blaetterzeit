import type { CSSProperties, ReactNode } from 'react';
import { useElixier, useFensterplatz } from '@/design/designwahl';
import Szenenkopf from '@/elixier/Szenenkopf';
import { abstand, STATUSLEISTE, szenenFarbe as f } from '@/theme';
import { Gestirn, Himmelsbaender, Sterne, Wolke } from './Himmel';

export const FENSTERBANK_HOEHE = 12;

// Texte und Symbole vor dem Himmel richten sich nach dem Himmel, nicht nach der Oberfläche (REQ-200 AK-4). Die Farbrollen
// der Kinder bleiben unverändert; nur die Rubriken darunter haben hier andere Werte.
const himmelsfarben = {
  '--bz-farbe-dunkelbraun': f('himmelschrift'),
  '--bz-farbe-tertiaer': f('himmelnebenschrift'),
  '--bz-farbe-ghost': `color-mix(in srgb, ${f('himmelschrift')} 10%, ${f('himmel2')})`,
  '--bz-farbe-ghostframe': `color-mix(in srgb, ${f('himmelschrift')} 38%, ${f('himmel2')})`,
} as CSSProperties;

function Landschaft({ hoch }: { hoch: boolean }) {
  const h = hoch ? 370 : 170;
  return (
    <svg aria-hidden="true" viewBox={`0 0 412 ${h}`} preserveAspectRatio="xMidYMax slice" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }}>
      <Himmelsbaender b={412} h={h} kanten={hoch ? [96, 190, 262, 316] : [92, 138]} />
      <Sterne b={412} h={hoch ? 300 : 150} />
      <Wolke x={hoch ? 100 : 206} y={hoch ? 36 : 34} s={0.7} />
      <Wolke x={hoch ? 290 : 116} y={hoch ? 40 : 22} s={0.6} />
      <path fill={f('huegel2')} d={`M0 ${h - 16}C60 ${h - 36} 130 ${h - 14} 200 ${h - 22}S330 ${h - 40} 412 ${h - 20}V${h}H0Z`} />
    </svg>
  );
}

/**
 * Kopf der Unterseiten im Stil „Fensterplatz“ (REQ-203): Himmel der Tageszeit hinter Zurück-Pfeil und Titel, darunter die
 * Fensterbank. `hoch`: Buchdetails, das Buch steht darauf. Im Stil „Elixier“ steht dort die Alchemistennische (REQ-208), `schild` ist ihr Messingschild am Brett. In anderen Stilen bleiben die Kinder unverändert.
 */
export default function Himmelskopf({ children, hoch = false, schild }: { children: ReactNode; hoch?: boolean; schild?: ReactNode }) {
  const zeit = useFensterplatz();
  const elixier = useElixier();
  if (elixier)
    return (
      <Szenenkopf hoch={hoch} schild={schild}>
        {children}
      </Szenenkopf>
    );
  if (!zeit) return <>{children}</>;
  return (
    <div
      data-himmelskopf={zeit}
      style={{
        ...himmelsfarben,
        position: 'relative',
        overflow: 'hidden',
        marginTop: `calc(-1 * ${STATUSLEISTE})`,
        paddingTop: STATUSLEISTE,
        paddingBottom: hoch ? `${FENSTERBANK_HOEHE}px` : `calc(${abstand('xl')} + ${FENSTERBANK_HOEHE}px)`,
      }}
    >
      <Landschaft hoch={hoch} />
      {/* Fest in der Zeile des Zurück-Pfeils, damit Mond und Sonne nie hinter Titel oder Schaltflächen geraten. */}
      {hoch ? null : (
        <svg aria-hidden="true" viewBox="0 0 48 48" style={{ position: 'absolute', top: `calc(${STATUSLEISTE} + 4px)`, right: 72, width: 48, height: 48, display: 'block' }}>
          <Gestirn x={24} y={24} r={14} zeit={zeit} />
        </svg>
      )}
      <div aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: FENSTERBANK_HOEHE, boxSizing: 'border-box', backgroundColor: f('holz'), borderTop: `3px solid ${f('holzkante')}` }} />
      <div style={{ position: 'relative' }}>{children}</div>
    </div>
  );
}
