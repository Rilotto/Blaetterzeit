import type { ReactNode } from 'react';
import { coverHoehe } from '@/components/coverFlaeche';
import { abstandsraster, elixierBilder as b, szenenMaske } from '@/theme';
import { szene } from './bild';

const HOEHE = 230;
/** Standfläche der Bücher in der Szene. */
const BRETT = 194;
/** Unterkante des Bretts; darunter stehen die Titel. */
export const TITEL_ABSTAND = 34;

/** Waagerechte Buchreihe auf einem alten Brett im Kerzenlicht (REQ-206); die Titel stehen unter dem Brett. */
export default function Kerzenregal({ children, variante = 1 }: { children: ReactNode; variante?: 1 | 2 }) {
  return (
    <div data-kerzenregal={variante} style={{ position: 'relative', paddingTop: BRETT - coverHoehe - abstandsraster.xs }}>
      <div aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: HOEHE, ...szene(variante === 1 ? b.reihe1 : b.reihe2, HOEHE), maskImage: szenenMaske('34px', '8px'), WebkitMaskImage: szenenMaske('34px', '8px') }} />
      <div data-kerzenregal-inhalt="" style={{ position: 'relative' }}>
        {children}
      </div>
    </div>
  );
}
