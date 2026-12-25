import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { Buch } from '@/domain/buch';
import { buecherFarbe, textstufe, pillenhoehePx, abstand, stilRolle } from '@/theme';
import type { FilterDefinition } from './filterKonfiguration';
import { horizontalScrollStil, seitenRand } from './layout';

interface Props {
  filter: FilterDefinition[];
  buecher: Buch[];
  /** Aktiver Filter von außen (Übersichten, REQ-036); ohne Angabe verwaltet die Leiste ihn selbst. */
  aktivId?: string;
  /** Nach dem Antippen eines Filters (Navigation zu den Übersichten, REQ-039, REQ-042). */
  onAntippen?: (filter: FilterDefinition) => void;
}

// Höhe eines Filters laut Orientierungswert in REQ-006 (≈ 30 dp).
const HOEHE = pillenhoehePx;

const leisteStil: CSSProperties = {
  ...horizontalScrollStil,
  gap: abstand('s'),
  marginTop: abstand('l'),
};

/** Pille eines Filters, aktiv bzw. inaktiv (REQ-006); auch Sprachfilter der Online-Suchen (REQ-119). */
export const kapselStil = (aktiv: boolean): CSSProperties => ({
  boxSizing: 'border-box',
  flex: '0 0 auto',
  height: `${HOEHE}px`,
  margin: 0,
  padding: `0 ${abstand('l')}`,
  borderRadius: '9999px',
  whiteSpace: 'nowrap',
  fontFamily: 'inherit',
  ...textstufe('text'),
  fontWeight: 500,
  lineHeight: 1,
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
  ...(aktiv
    ? {
        border: 'none',
        backgroundColor: buecherFarbe('filterAktivHintergrund'),
        color: buecherFarbe('filterAktivSchrift'),
      }
    : {
        border: `1px solid ${buecherFarbe('filterInaktivRahmen')}`,
        backgroundColor: buecherFarbe('filterInaktivHintergrund'),
        color: buecherFarbe('filterInaktivSchrift'),
      }),
});

const sortiert = (filter: FilterDefinition[]) => [...filter].sort((a, b) => a.reihenfolge - b.reihenfolge);

/** Horizontal wischbare Filterleiste (REQ-006). Filter kommen ausschließlich aus der Konfiguration (REQ-007). */
export default function Filterleiste({ filter, buecher, aktivId: vorgegeben, onAntippen }: Props) {
  const liste = sortiert(filter);
  // Bei jedem Aufruf der Seite neu: Standardfilter aktiv (sonst der erste).
  const [eigeneAktivId, setAktivId] = useState(() => (liste.find((f) => f.standard) ?? liste[0])?.id);
  const aktivId = vorgegeben ?? eigeneAktivId;

  // Aktive Pille vollständig in den sichtbaren Bereich scrollen (REQ-180, AK-5), auch wenn die gespeicherte
  // Reihenfolge erst nach dem ersten Zeichnen bekannt ist. Nur die Leiste scrollt, nie die Seite.
  const leiste = useRef<HTMLDivElement>(null);
  const ids = liste.map((f) => f.id).join(' ');
  useLayoutEffect(() => {
    const l = leiste.current;
    const pille = l?.querySelector('[aria-pressed="true"]')?.getBoundingClientRect();
    if (!l || !pille) return;
    const rahmen = l.getBoundingClientRect();
    if (pille.right > rahmen.right - seitenRand) l.scrollLeft += pille.right - (rahmen.right - seitenRand);
    else if (pille.left < rahmen.left + seitenRand) l.scrollLeft += pille.left - (rahmen.left + seitenRand);
  }, [aktivId, ids]);

  const antippen = (f: FilterDefinition) => {
    setAktivId(f.id);
    // Filterlogik auslösen; auf der Seite „Bücher“ ohne sichtbare Wirkung (REQ-007).
    f.logik?.(buecher);
    onAntippen?.(f);
  };

  return (
    <div ref={leiste} role="group" aria-label="Filter" style={leisteStil}>
      {liste.map((f) => {
        const aktiv = f.id === aktivId;
        return (
          <button
            key={f.id}
            type="button"
            data-filter={f.id}
            aria-pressed={aktiv}
            onClick={() => antippen(f)}
            {...stilRolle('reiter')}
            style={kapselStil(aktiv)}
          >
            {f.name}
          </button>
        );
      })}
    </div>
  );
}
