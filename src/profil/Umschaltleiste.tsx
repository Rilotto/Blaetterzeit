import type { CSSProperties } from 'react';
import { abstand, reiterPilleSchatten, rezensionFarbe, stilRolle, textstufe } from '@/theme';
import { knopf } from './blattStil';

// Umschaltpille wie die Reiterleiste (REQ-043): Die aktive Pille wandert fließend. Genutzt im Fenster „Design“
// (REQ-159) und im Blatt „„Für dich“ anpassen“ (REQ-180).
const INNEN = 4;
const UEBERGANG = '320ms cubic-bezier(0.4, 0, 0.2, 1)';

export const umschalterStil: CSSProperties = {
  position: 'relative',
  boxSizing: 'border-box',
  display: 'flex',
  marginTop: abstand('l'),
  height: '44px',
  padding: `${INNEN}px`,
  borderRadius: '22px',
  backgroundColor: rezensionFarbe('reiterleisteFlaeche'),
};

/** Leiste mit kleinerem Abstand nach oben, z. B. „Hell | Dunkel“ (REQ-110). */
export const gruppenStil: CSSProperties = { ...umschalterStil, marginTop: abstand('m') };

export const umschalterPilleStil = (index: number, anzahl: number): CSSProperties => ({
  position: 'absolute',
  top: `${INNEN}px`,
  bottom: `${INNEN}px`,
  left: `calc(${INNEN}px + (100% - ${2 * INNEN}px) * ${index / anzahl})`,
  width: `calc((100% - ${2 * INNEN}px) / ${anzahl})`,
  borderRadius: '18px',
  backgroundColor: rezensionFarbe('reiterAktivFlaeche'),
  boxShadow: reiterPilleSchatten,
  transition: `left ${UEBERGANG}`,
});

export const umschalterKnopfStil = (aktiv: boolean): CSSProperties => ({
  ...knopf,
  position: 'relative',
  zIndex: 1,
  flex: '1 1 0',
  padding: 0,
  border: 'none',
  background: 'none',
  ...textstufe('text'),
  fontWeight: 700,
  color: rezensionFarbe(aktiv ? 'reiterAktivSchrift' : 'reiterInaktivIcon'),
  transition: `color ${UEBERGANG}`,
});

interface Props<T extends string> {
  eintraege: readonly { id: T; name: string }[];
  aktiv: T;
  onWaehlen: (id: T) => void;
  label: string;
  /** Attribute der Leiste, der wandernden Pille und je Knopf (Kennungen für Tests). */
  leisteAttribute?: Record<string, string>;
  pilleAttribute?: (index: number) => Record<string, string | number>;
  knopfAttribute: (id: T) => Record<string, string>;
}

export default function Umschaltleiste<T extends string>({ eintraege, aktiv, onWaehlen, label, leisteAttribute, pilleAttribute, knopfAttribute }: Props<T>) {
  const index = eintraege.findIndex((e) => e.id === aktiv);
  return (
    <div role="tablist" aria-label={label} {...leisteAttribute} {...stilRolle('leiste')} style={gruppenStil}>
      <div aria-hidden="true" {...pilleAttribute?.(index)} {...stilRolle('leistenpille')} style={umschalterPilleStil(index, eintraege.length)} />
      {eintraege.map((e) => {
        const istAktiv = e.id === aktiv;
        return (
          <button
            key={e.id}
            type="button"
            role="tab"
            aria-selected={istAktiv}
            {...knopfAttribute(e.id)}
            data-aktiv={istAktiv ? 'true' : 'false'}
            onClick={() => onWaehlen(e.id)}
            {...stilRolle('reiter')}
            style={umschalterKnopfStil(istAktiv)}
          >
            {e.name}
          </button>
        );
      })}
    </div>
  );
}
