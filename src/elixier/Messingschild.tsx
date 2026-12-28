import type { CSSProperties, ReactNode } from 'react';
import { elixierBilder as b, elixierFarben as f, textstufe } from '@/theme';
import { flaechig } from './bild';

export const gravurStil: CSSProperties = { ...textstufe('titel'), fontWeight: 700, lineHeight: 1, whiteSpace: 'nowrap', fontVariantNumeric: 'lining-nums', color: f.tinte, textShadow: f.gravurSchatten };

/** Kleines Messingschild als Schaltfläche; die Tippfläche ist höher als das Schild. */
export function Messingschild({ children, label, onAntippen, attribute }: { children: ReactNode; label: string; onAntippen: () => void; attribute?: Record<string, string> }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onAntippen();
      }}
      {...attribute}
      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '44px', margin: 0, padding: 0, border: 'none', background: 'none', fontFamily: 'inherit', cursor: 'pointer', WebkitTapHighlightColor: 'transparent' }}
    >
      <span style={{ ...gravurStil, ...flaechig(b.schild), display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', minWidth: '78px', height: '27px', padding: '0 14px' }}>{children}</span>
    </button>
  );
}
