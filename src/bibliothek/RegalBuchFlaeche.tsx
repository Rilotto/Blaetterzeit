import type { CSSProperties } from 'react';
import type { Bilder } from '@/buchdetails/ansicht3d/modell';
import { buchfarbeAnzeige, buchfarbeAttr } from '@/components/buchfarbeAnzeige';
import type { Lage } from '@/domain/regal';
import { ansicht3dFarbe, regalSchatten, seitenmusterFarbe, schrift, schriftgroesse } from '@/theme';

// Sichtbare Fläche eines Buches im Regal (REQ-131): mit Foto das Foto (Buchrücken, Frontcover bzw. Schnitt),
// sonst wie im 3D-Modell (REQ-076): Rücken und Cover in der Buchfarbe (REQ-163; „Standard“ = „Primär“, Titel in
// Kontrastfarbe bzw. „Hintergrund“), Schnitt als Seitenmuster.
// Liegend = Buchrücken um 90° gedreht (Auslegung).

const voll: CSSProperties = { position: 'absolute', inset: 0, overflow: 'hidden' };
const bildStil: CSSProperties = { display: 'block', width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none' };
const seitenmuster = `repeating-linear-gradient(90deg, ${seitenmusterFarbe('flaeche')} 0 1.4px, ${seitenmusterFarbe('linie')} 1.4px 2px)`;

function Ruecken({ titel, bild, hoeheDp, buchfarbe }: { titel: string; bild?: string; hoeheDp: number; buchfarbe?: string }) {
  if (bild) return <img src={bild} alt="" draggable={false} style={bildStil} />;
  const farbe = buchfarbeAnzeige(buchfarbe);
  return (
    <div
      {...buchfarbeAttr(buchfarbe)}
      style={{
        ...voll,
        backgroundColor: farbe?.flaeche ?? ansicht3dFarbe('modellFlaeche'),
        backgroundImage: regalSchatten.ruecken,
        display: 'flex',
        justifyContent: 'center',
        padding: '6px 0',
        boxSizing: 'border-box',
      }}
    >
      <span
        style={{
          writingMode: 'vertical-rl',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          maxHeight: `${Math.max(0, hoeheDp - 12)}px`,
          fontSize: schriftgroesse('label'),
          color: farbe?.kontrast ?? ansicht3dFarbe('modellTitel'),
          fontFamily: schrift,
        }}
      >
        {titel}
      </span>
    </div>
  );
}

export interface FlaecheProps {
  titel: string;
  lage: Lage;
  bilder: Bilder;
  /** Sichtbare Größe in dp. */
  breiteDp: number;
  hoeheDp: number;
  /** Buchfarbe (REQ-163); fehlend = „Standard“. */
  buchfarbe?: string;
}

export default function RegalBuchFlaeche({ titel, lage, bilder, breiteDp, hoeheDp, buchfarbe }: FlaecheProps) {
  if (lage === 'cover') {
    if (bilder.cover) return <img data-flaeche="cover" data-mit-foto="" src={bilder.cover} alt="" draggable={false} style={bildStil} />;
    const farbe = buchfarbeAnzeige(buchfarbe);
    return (
      <div
        data-flaeche="cover"
        {...buchfarbeAttr(buchfarbe)}
        style={{
          ...voll,
          backgroundColor: farbe?.flaeche ?? ansicht3dFarbe('modellFlaeche'),
          color: farbe?.kontrast ?? ansicht3dFarbe('modellTitel'),
          padding: '6px 4px',
          boxSizing: 'border-box',
          textAlign: 'center',
          fontFamily: schrift,
          fontSize: schriftgroesse('meta'),
          lineHeight: 1.1,
        }}
      >
        {titel}
      </div>
    );
  }
  if (lage === 'schnitt') {
    if (bilder.schnitt) return <img data-flaeche="schnitt" data-mit-foto="" src={bilder.schnitt} alt="" draggable={false} style={bildStil} />;
    return <div data-flaeche="schnitt" style={{ ...voll, backgroundImage: seitenmuster }} />;
  }
  if (lage === 'liegend') {
    // Rücken in Hochkant-Größe (Dicke × Höhe), um 90° gegen den Uhrzeigersinn gedreht.
    return (
      <div data-flaeche="ruecken" data-gedreht="" {...(bilder.ruecken ? { 'data-mit-foto': '' } : {})} style={voll}>
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: `${hoeheDp}px`,
            height: `${breiteDp}px`,
            transform: 'translate(-50%, -50%) rotate(-90deg)',
          }}
        >
          <Ruecken titel={titel} bild={bilder.ruecken} hoeheDp={breiteDp} buchfarbe={buchfarbe} />
        </div>
      </div>
    );
  }
  return (
    <div data-flaeche="ruecken" {...(bilder.ruecken ? { 'data-mit-foto': '' } : {})} style={voll}>
      <Ruecken titel={titel} bild={bilder.ruecken} hoeheDp={hoeheDp} buchfarbe={buchfarbe} />
    </div>
  );
}
