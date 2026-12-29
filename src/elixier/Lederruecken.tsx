import type { CSSProperties } from 'react';
import { elixierBilder as b } from '@/theme';

/** Bünde oben und unten behalten ihre Form, die Mitte des Rückens dehnt sich mit der Höhe. */
const rueckenStil = (bild: string, schmal: boolean): CSSProperties => ({
  position: 'absolute',
  inset: 0,
  boxSizing: 'border-box',
  borderStyle: 'solid',
  borderColor: 'transparent',
  borderWidth: schmal ? '6px 0' : '18px 0',
  borderImage: `url("${bild}") 60 0 fill / ${schmal ? '6px 0' : '18px 0'} stretch`,
});

/** Lederrücken im Diagramm der Statistik (REQ-207): der untere Anteil violett, der Rest petrol, als ein Buch. */
export default function Lederruecken({ anteilUnten, schmal }: { anteilUnten: number; schmal: boolean }) {
  return (
    <>
      {anteilUnten < 1 ? <span aria-hidden="true" data-lederruecken="petrol" style={rueckenStil(b.rueckenPetrol, schmal)} /> : null}
      {anteilUnten > 0 ? <span aria-hidden="true" data-lederruecken="violett" style={{ ...rueckenStil(b.rueckenViolett, schmal), clipPath: `inset(${(1 - anteilUnten) * 100}% 0 0 0)` }} /> : null}
    </>
  );
}
