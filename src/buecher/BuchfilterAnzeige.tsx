import { useMemo, type CSSProperties } from 'react';
import iconX from '@/assets/icons/icon-x.png';
import { Linie } from '@/bibliothek/Symbole';
import Icon from '@/components/Icon';
import { useAutorText } from '@/design/designwahl';
import type { Buch } from '@/domain/buch';
import { aktiveFilter, type Buchfilter } from '@/domain/buchfilter';
import { abstand, buchfilterFarbe, stilRolle, textstufe } from '@/theme';
import { seitenRand } from './layout';

// Anzeige des Buchfilters in den Übersichten (REQ-187, REQ-188), nach KONZEPT-018-7-*.png.

const knopfBasis: CSSProperties = {
  boxSizing: 'border-box',
  margin: 0,
  fontFamily: 'inherit',
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};

const trichterStil = (aktiv: boolean): CSSProperties => ({
  ...knopfBasis,
  flex: '0 0 auto',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '46px',
  height: '46px',
  padding: 0,
  borderRadius: '50%',
  border: `1.5px solid ${buchfilterFarbe(aktiv ? 'trichterAktiv' : 'trichterRahmen')}`,
  backgroundColor: buchfilterFarbe('trichterFlaeche'),
  color: buchfilterFarbe(aktiv ? 'trichterAktiv' : 'trichterIcon'),
});

/** Runde Zahl auf „Primär“: Plakette am Trichter und Anzahl an den Überschriften im Blatt. */
export const plaketteStil: CSSProperties = {
  boxSizing: 'border-box',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  minWidth: '20px',
  height: '20px',
  padding: `0 ${abstand('xs')}`,
  borderRadius: '10px',
  ...textstufe('label'),
  letterSpacing: 0,
  fontWeight: 700,
  lineHeight: 1,
  backgroundColor: buchfilterFarbe('plaketteFlaeche'),
  color: buchfilterFarbe('plaketteSchrift'),
};

/** Schaltfläche neben dem Suchfeld; die Plakette sitzt auf dem Rand, das Symbol bleibt frei. */
export function Trichter({ anzahl, onAntippen }: { anzahl: number; onAntippen: () => void }) {
  return (
    <button
      type="button"
      data-filter-trichter=""
      data-anzahl={anzahl}
      aria-label={anzahl === 0 ? 'Filter wählen' : `Filter wählen, ${anzahl} aktiv`}
      onClick={onAntippen}
      style={trichterStil(anzahl > 0)}
    >
      <Linie name="trichter" groesse={20} />
      {anzahl > 0 ? (
        <span data-filter-plakette="" aria-hidden="true" style={{ ...plaketteStil, position: 'absolute', top: '-7px', right: '-7px' }}>
          {anzahl}
        </span>
      ) : null}
    </button>
  );
}

const pillenReiheStil: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: abstand('s'),
  margin: `${abstand('m')} 0 0`,
  padding: `0 ${seitenRand}px`,
};

const pilleStil: CSSProperties = {
  ...knopfBasis,
  display: 'inline-flex',
  alignItems: 'center',
  gap: abstand('s'),
  maxWidth: '100%',
  minHeight: '32px',
  padding: `${abstand('xs')} ${abstand('m')}`,
  border: 'none',
  borderRadius: '16px',
  ...textstufe('meta'),
  fontWeight: 600,
  lineHeight: 1.2,
  textAlign: 'left',
  backgroundColor: buchfilterFarbe('aktivFlaeche'),
  color: buchfilterFarbe('aktivSchrift'),
};

/** Aktive Filter unter der Suche; Antippen entfernt den Filter sofort. */
export function AktiveFilter({ filter, buecher, onFilter }: { filter: Buchfilter; buecher: readonly Buch[]; onFilter: (neu: Buchfilter) => void }) {
  const autor = useAutorText();
  const pillen = useMemo(() => aktiveFilter(filter, buecher, autor), [filter, buecher, autor]);
  return (
    <div role="group" aria-label="Aktive Filter" data-aktive-filter="" style={pillenReiheStil}>
      {pillen.map((p) => (
        <button key={p.id} type="button" data-filter-pille="" aria-label={`Filter ${p.text} entfernen`} onClick={() => onFilter(p.ohne)} {...stilRolle('chip')} style={pilleStil}>
          <span style={{ minWidth: 0, overflowWrap: 'break-word' }}>{p.text}</span>
          <Icon datei="icon-x.png" url={iconX} farbe="currentColor" groesse={13} />
        </button>
      ))}
    </div>
  );
}

const leerStil: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  padding: `calc(2 * ${abstand('xl')}) ${seitenRand}px ${abstand('xl')}`,
  textAlign: 'center',
};

/** Runde Fläche hinter einem Symbol (leeres Ergebnis, Speicherwarnung). */
export const symbolFlaecheStil = (px: number): CSSProperties => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flex: '0 0 auto',
  width: `${px}px`,
  height: `${px}px`,
  borderRadius: '50%',
});

const leerTextStil: CSSProperties = {
  margin: `${abstand('l')} 0 0`,
  ...textstufe('titel'),
  fontWeight: 600,
  lineHeight: 1.3,
  color: buchfilterFarbe('leerText'),
};

const zuruecksetzenStil: CSSProperties = {
  ...knopfBasis,
  minHeight: '46px',
  marginTop: abstand('l'),
  padding: `${abstand('xs')} ${abstand('xl')}`,
  borderRadius: '23px',
  border: `1.5px solid ${buchfilterFarbe('nebenknopfRahmen')}`,
  background: 'none',
  ...textstufe('text'),
  fontWeight: 600,
  color: buchfilterFarbe('nebenknopfSchrift'),
};

/** Kein Buch der Übersicht passt zu den Filtern (REQ-188). */
export function KeinTreffer({ onZuruecksetzen }: { onZuruecksetzen: () => void }) {
  return (
    <div data-filter-leer="" style={leerStil}>
      <div style={{ ...symbolFlaecheStil(72), backgroundColor: buchfilterFarbe('symbolFlaeche'), color: buchfilterFarbe('symbol') }}>
        <Linie name="trichter" groesse={32} />
      </div>
      <p style={leerTextStil}>Kein Buch passt zu deinen Filtern</p>
      <button type="button" data-filter-leer-zuruecksetzen="" onClick={onZuruecksetzen} style={zuruecksetzenStil}>
        Filter zurücksetzen
      </button>
    </div>
  );
}
