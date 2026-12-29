import type { ReactNode } from 'react';
import { coverHoehe } from '@/components/coverFlaeche';
import { useElixier, useFensterplatz } from '@/design/designwahl';
import Kerzenregal from '@/elixier/Kerzenregal';
import { Himmelsbaender } from './Himmel';
import { abstandsraster, brettVerlauf, szenenFarbe as f } from '@/theme';

/** Luft zwischen Bogen und Oberkante der Cover. */
const LUFT = 26;
const BANK = 12;

/**
 * Waagerechte Buchreihe auf einer Fensterbank (REQ-198): Hinter den Covern liegt ein breites Fenster mit dem Himmel der
 * Tageszeit, die Titel stehen unter der Bank. In anderen Stilen bleibt die Reihe unverändert; im Stil „Elixier“ steht sie auf einem alten Brett (REQ-206).
 */
export default function Fensterbank({ children, variante }: { children: ReactNode; variante?: 1 | 2 }) {
  const zeit = useFensterplatz();
  const elixier = useElixier();
  if (elixier) return <Kerzenregal variante={variante}>{children}</Kerzenregal>;
  if (!zeit) return <>{children}</>;
  // Die Buchreihen haben über den Covern die Luft `xs`.
  const unten = LUFT + abstandsraster.xs + coverHoehe;
  return (
    <div data-fensterbank={zeit} style={{ position: 'relative', paddingTop: LUFT }}>
      <div aria-hidden="true" style={{ position: 'absolute', left: 10, right: 10, top: 0, height: unten + BANK }}>
        <div
          style={{
            position: 'absolute',
            left: 6,
            right: 6,
            top: 0,
            height: unten,
            boxSizing: 'border-box',
            borderRadius: '62px 62px 0 0',
            border: `4px solid ${f('rahmenkante')}`,
            borderBottom: 'none',
            overflow: 'hidden',
            backgroundColor: f('rahmen'),
          }}
        >
          <svg viewBox="0 0 360 190" preserveAspectRatio="none" style={{ position: 'absolute', left: 4, right: 4, top: 4, bottom: 0, width: 'calc(100% - 8px)', height: 'calc(100% - 4px)', borderRadius: '56px 56px 0 0', display: 'block' }}>
            <g transform="translate(0 -14)">
              <Himmelsbaender b={360} h={210} kanten={[34, 78, 122, 160]} />
            </g>
          </svg>
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: BANK, background: brettVerlauf, borderRadius: '4px' }} />
      </div>
      <div data-fensterbank-inhalt="" style={{ position: 'relative' }}>
        {children}
      </div>
    </div>
  );
}
