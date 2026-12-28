import type { ReactNode } from 'react';
import { elixierBilder as b, szenenMaske, STATUSLEISTE } from '@/theme';
import { szene } from './bild';

const KLEIN = { bild: b.kopf, hoehe: 180, unten: 44 } as const;
/** Buchdetails: Das Buch steht auf dem Brett, darunter hängt das Schild mit dem Lesestand. */
const HOCH = { bild: b.details, hoehe: 410, unten: 63 } as const;
export const DETAILS_UNTEN = HOCH.unten;

/** Kopf der Unterseiten im Stil „Elixier“ (REQ-208): Brett mit Kerzen und Elixieren hinter Zurück-Pfeil und Titel. */
export default function Szenenkopf({ children, hoch = false, schild }: { children: ReactNode; hoch?: boolean; schild?: ReactNode }) {
  const s = hoch ? HOCH : KLEIN;
  const maske = szenenMaske(hoch ? '60px' : '40px', hoch ? '26px' : '10px');
  return (
    <div data-szenenkopf={hoch ? 'hoch' : ''} style={{ position: 'relative', marginTop: `calc(-1 * ${STATUSLEISTE})`, paddingTop: STATUSLEISTE, paddingBottom: s.unten }}>
      <div aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: s.hoehe, ...szene(s.bild, s.hoehe, 'bottom'), maskImage: maske, WebkitMaskImage: maske, ...(hoch ? {} : { filter: 'brightness(0.62)' }) }} />
      <div style={{ position: 'relative' }}>{children}</div>
      {schild ? <div style={{ position: 'absolute', left: 0, right: 0, bottom: 14, display: 'flex', justifyContent: 'center' }}>{schild}</div> : null}
    </div>
  );
}
