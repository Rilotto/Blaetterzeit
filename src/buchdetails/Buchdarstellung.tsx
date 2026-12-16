import type { CSSProperties } from 'react';
import { BILDBEREICHE, type Bildbereich } from '@/storage/ImageStore';
import { buchdetailsFarbe, textformatAlleAnsehen, textstufe, abstand } from '@/theme';
import { buchfarbeAnzeige, buchfarbeAttr, type BuchfarbeAnzeige } from '@/components/buchfarbeAnzeige';
import { buchFormAttr, buchFormPx } from '@/components/coverFlaeche';
import { useDesign } from '@/design/designwahl';
import { BEREICH_ABSTAND, bereichName, darstellungsMasse, type MassQuelle } from './masse';

export type Bilder = Partial<Record<Bildbereich, string>>;

interface Props {
  titel: string;
  bilder: Bilder;
  /** Maße des Buches (REQ-073); fehlende Werte = Standardmaße. */
  masse?: MassQuelle;
  /** Buchfarbe (REQ-163): Bereich „Cover“ ohne Bild in dieser Farbe, Titel in Kontrastfarbe; fehlend = „Primär“. */
  buchfarbe?: string;
  onAntippen: (bereich: Bildbereich) => void;
}

const reiheStil: CSSProperties = {
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'stretch',
  gap: `${BEREICH_ABSTAND}px`,
  marginTop: abstand('s'),
};

const grundStil = (bereich: Bildbereich, masse: { hoehe: number; cover: number; schmal: number }): CSSProperties => ({
  boxSizing: 'border-box',
  position: 'relative',
  flex: '0 0 auto',
  width: `${Number((bereich === 'cover' ? masse.cover : masse.schmal).toFixed(2))}px`,
  height: `${Number(masse.hoehe.toFixed(2))}px`,
  margin: 0,
  padding: 0,
  overflow: 'hidden',
  borderRadius: bereich === 'cover' ? '10px' : '6px',
  font: 'inherit',
  // Schaltflächen zentrieren Text standardmäßig; der Covertitel steht oben links (REQ-014).
  textAlign: 'left',
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
  // Doppeltipp aufs Cover öffnet die 3D-Ansicht (REQ-074); kein Doppeltipp-Zoom des Browsers.
  touchAction: 'manipulation',
});

/** Breite einer Fläche in px (für die proportionale Eckenrundung, REQ-157). */
const flaechenBreite = (bereich: Bildbereich, masse: { cover: number; schmal: number }): number => (bereich === 'cover' ? masse.cover : masse.schmal);

// Cover (mit und ohne Bild) sowie Rücken und Schnitt mit Foto zeigen Ecken und Schatten nach „Buchschatten“ (REQ-157).
const ohneBildStil = (bereich: Bildbereich, breite: number, ecken: number): CSSProperties =>
  bereich === 'cover'
    ? {
        border: 'none',
        backgroundColor: buchdetailsFarbe('coverflaeche'),
        ...buchFormPx(breite, ecken),
      }
    : {
        border: `2px dashed ${buchdetailsFarbe('bereichsrahmen')}`,
        backgroundColor: buchdetailsFarbe('bereichsflaeche'),
      };

const mitBildStil = (breite: number, ecken: number): CSSProperties => ({
  border: 'none',
  background: 'none',
  ...buchFormPx(breite, ecken),
});

const bildStil: CSSProperties = {
  display: 'block',
  width: '100%',
  height: '100%',
  objectFit: 'cover',
};

// Buchtitel auf der Coverfläche: oben links, vollständig, bei Bedarf umgebrochen (REQ-014, AK-5).
const coverTitelStil: CSSProperties = {
  position: 'absolute',
  top: '14px',
  left: '12px',
  right: '12px',
  ...textstufe('titel'),
  fontWeight: 700,
  lineHeight: 1.25,
  textAlign: 'left',
  overflowWrap: 'break-word',
  color: buchdetailsFarbe('covertitel'),
};

// „Buchrücken +“ / „Schnitt +“: Format wie „Alle ansehen ›“, um 90° gedreht, von unten nach oben lesbar.
const beschriftungStil: CSSProperties = {
  ...textformatAlleAnsehen,
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%) rotate(-90deg)',
  whiteSpace: 'nowrap',
  lineHeight: 1,
  color: buchdetailsFarbe('bereichsbeschriftung'),
};

function Inhalt({ bereich, titel, bild, farbe }: { bereich: Bildbereich; titel: string; bild?: string; farbe?: BuchfarbeAnzeige }) {
  if (bild) return <img data-bereich-bild="" src={bild} alt="" style={bildStil} />;
  if (bereich === 'cover')
    return (
      <span data-cover-titel="" style={farbe ? { ...coverTitelStil, color: farbe.kontrast } : coverTitelStil}>
        {titel}
      </span>
    );
  return (
    <span data-bereich-beschriftung="" style={beschriftungStil}>
      {bereichName[bereich]} +
    </span>
  );
}

/** Buchdarstellung aus Buchrücken, Cover und Schnitt (REQ-014), Proportionen aus den Maßen (REQ-073). */
export default function Buchdarstellung({ titel, bilder, masse, buchfarbe, onAntippen }: Props) {
  const d = darstellungsMasse(masse);
  const farbe = buchfarbeAnzeige(buchfarbe);
  // Ecken als fester px-Wert aus der Einstellung „Buchschatten“ (REQ-157); ohne Anbieter der Standard.
  const { ecken } = useDesign().buchschatten;
  return (
    <div data-buchdarstellung="" style={reiheStil}>
      {BILDBEREICHE.map((bereich) => {
        const bild = bilder[bereich];
        const breite = flaechenBreite(bereich, d);
        const mitForm = bild !== undefined || bereich === 'cover';
        // Nur der Bereich „Cover“ ohne Bild nimmt die Buchfarbe an; „Buchrücken +“ und „Schnitt +“ bleiben (REQ-163).
        const coverFarbe = bereich === 'cover' && !bild ? farbe : undefined;
        return (
          <button
            key={bereich}
            type="button"
            data-bereich={bereich}
            {...(mitForm ? buchFormAttr(breite) : {})}
            {...(coverFarbe ? buchfarbeAttr(buchfarbe) : {})}
            aria-label={bereichName[bereich]}
            onClick={() => onAntippen(bereich)}
            style={{ ...grundStil(bereich, d), ...(bild ? mitBildStil(breite, ecken) : ohneBildStil(bereich, breite, ecken)), ...(coverFarbe ? { backgroundColor: coverFarbe.flaeche } : {}) }}
          >
            <Inhalt bereich={bereich} titel={titel} bild={bild} farbe={coverFarbe} />
          </button>
        );
      })}
    </div>
  );
}
