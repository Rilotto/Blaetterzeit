import type { CSSProperties } from 'react';
import iconHerz from '@/assets/icons/icon-herz.png';
import { buecherFarbe, stilRolle } from '@/theme';
import { buchfarbeAnzeige, buchfarbeAttr } from './buchfarbeAnzeige';
import { buchForm, buchFormAttr, coverBreite, coverFlaecheStil } from './coverFlaeche';
import Icon from './Icon';

const stil: CSSProperties = {
  ...coverFlaecheStil,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: buecherFarbe('coverplatzhalterFlaeche'),
};

/**
 * Cover-Platzhalter (REQ-010): Fläche in Covergröße mit dem Herz-Icon des CEO.
 * Wiederverwendbar überall, wo ein Buchcover steht – mit oder ohne Titel darunter.
 * Mit gesetzter Buchfarbe (REQ-163) Fläche in der Buchfarbe und Herz in Kontrastfarbe; sonst unverändert.
 */
export default function CoverPlatzhalter({
  breite,
  hoehe,
  fuellen = false,
  fuellend = false,
  buchfarbe,
}: { breite?: number; hoehe?: number; fuellen?: boolean; fuellend?: boolean; buchfarbe?: string } = {}) {
  const farbe = buchfarbeAnzeige(buchfarbe);
  // Abweichende Größe nur für kleinere Coverflächen (Listenansicht der Übersicht, REQ-037);
  // `fuellen`: füllt die umgebende Coverfläche (Raster der Online-Suche, REQ-117);
  // `fuellend`: volle Breite des Elternelements mit Seitenverhältnis 2:3 (Rasteransicht, REQ-037 AK-10).
  const groesse: CSSProperties = fuellen
    ? { width: '100%', height: '100%' }
    : fuellend
      ? { width: '100%', height: 'auto', aspectRatio: '2 / 3' }
      : breite !== undefined && hoehe !== undefined
        ? { width: `${breite}px`, height: `${hoehe}px`, ...buchForm(breite) }
        : {};
  const icon = fuellen ? 28 : breite !== undefined ? Math.max(20, Math.round(breite * 0.36)) : 40;
  return (
    <div
      data-cover-platzhalter=""
      {...buchfarbeAttr(buchfarbe)}
      {...buchFormAttr(breite ?? coverBreite)}
      {...stilRolle('cover')}
      style={{ ...stil, ...groesse, ...(farbe ? { backgroundColor: farbe.flaeche } : {}) }}
    >
      <Icon datei="icon-herz.png" url={iconHerz} farbe={farbe ? farbe.kontrast : buecherFarbe('coverplatzhalterIcon')} groesse={icon} />
    </div>
  );
}
