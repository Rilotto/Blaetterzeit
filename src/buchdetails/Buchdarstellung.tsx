import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import type { Bildbereich } from '@/storage/ImageStore';
import { buchdetailsFarbe, textformatAlleAnsehen, textstufe, abstand } from '@/theme';
import { buchfarbeAnzeige, buchfarbeAttr, type BuchfarbeAnzeige } from '@/components/buchfarbeAnzeige';
import { buchFormAttr, buchFormPx } from '@/components/coverFlaeche';
import { useDesign } from '@/design/designwahl';
import Rueckseitentext from './Rueckseitentext';
import Seitenanzeige from './Seitenanzeige';
import { bewegungReduziert, GESTE_BEWEGT_PX, wischrichtung, WENDEN_MS, type Buchseite } from './wenden';
import { BEREICH_ABSTAND, bereichName, darstellungsMasse, imCoverformat, type MassQuelle } from './masse';

export type Bilder = Partial<Record<Bildbereich, string>>;

interface Props {
  titel: string;
  bilder: Bilder;
  /** Maße des Buches (REQ-073); fehlende Werte = Standardmaße. */
  masse?: MassQuelle;
  /** Buchfarbe (REQ-163): Bereich „Cover“ ohne Bild in dieser Farbe, Titel in Kontrastfarbe; fehlend = „Primär“. */
  buchfarbe?: string;
  /** „Worum geht es?“ (REQ-177): steht auf der Rückseite, solange sie kein Foto hat. */
  rueckseitentext?: string;
  onAntippen: (bereich: Bildbereich) => void;
  /** Sichtbare Seite in der Mitte (REQ-168); ohne Angabe das Cover. */
  seite?: Buchseite;
  /** Wechsel der Seite durch Wischen oder Antippen der Seitenanzeige. */
  onSeite?: (seite: Buchseite) => void;
  /** Umhüllt nur das Buch, nicht die Seitenanzeige darunter (Fensterbank des Stils „Fensterplatz“, REQ-203). */
  rahmen?: (buch: ReactNode) => ReactNode;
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
  width: `${Number((imCoverformat(bereich) ? masse.cover : masse.schmal).toFixed(2))}px`,
  height: `${Number(masse.hoehe.toFixed(2))}px`,
  margin: 0,
  padding: 0,
  overflow: 'hidden',
  borderRadius: imCoverformat(bereich) ? '10px' : '6px',
  font: 'inherit',
  // Schaltflächen zentrieren Text standardmäßig; der Covertitel steht oben links (REQ-014).
  textAlign: 'left',
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
  // Doppeltipp aufs Cover öffnet die 3D-Ansicht (REQ-074); kein Doppeltipp-Zoom des Browsers.
  touchAction: 'manipulation',
});

/** Breite einer Fläche in px (für die proportionale Eckenrundung, REQ-157). */
const flaechenBreite = (bereich: Bildbereich, masse: { cover: number; schmal: number }): number => (imCoverformat(bereich) ? masse.cover : masse.schmal);

// Cover (mit und ohne Bild) sowie Rücken, Schnitt und Rückseite mit Foto und die Rückseite mit Text zeigen Ecken und Schatten nach „Buchschatten“ (REQ-157).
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

const mitTextStil = (breite: number, ecken: number): CSSProperties => ({
  border: 'none',
  backgroundColor: buchdetailsFarbe('bereichsflaeche'),
  ...buchFormPx(breite, ecken),
});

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

// „Rückseite +“ (REQ-168): gleiches Format, waagerecht.
const beschriftungWaagerechtStil: CSSProperties = { ...beschriftungStil, transform: 'translate(-50%, -50%)' };

// Mitte des Buches (REQ-168): waagerechtes Wischen wendet, senkrechtes scrollt die Buchdetails. Liegt über der nach
// oben erweiterten Tippfläche der Seitenanzeige.
const wendeflaecheStil = (breite: number, hoehe: number): CSSProperties => ({
  position: 'relative',
  zIndex: 1,
  flex: '0 0 auto',
  width: `${Number(breite.toFixed(2))}px`,
  height: `${Number(hoehe.toFixed(2))}px`,
  touchAction: 'pan-y',
  perspective: '1400px',
});

const wendungStil = (ziel: Buchseite): CSSProperties => ({
  position: 'absolute',
  inset: 0,
  transformStyle: 'preserve-3d',
  animation: `${ziel === 'rueckseite' ? 'bz-wenden-vor' : 'bz-wenden-zurueck'} ${WENDEN_MS}ms ease-in-out both`,
});

const wendeSeiteStil = (verdeckt: boolean): CSSProperties => ({
  position: 'absolute',
  inset: 0,
  backfaceVisibility: 'hidden',
  WebkitBackfaceVisibility: 'hidden',
  ...(verdeckt ? { transform: 'rotateY(180deg)' } : {}),
});

/** `verdeckt`: abgewandte Seite während des Umdrehens, ohne Kennzeichnungen. */
function Inhalt({ bereich, titel, bild, farbe, verdeckt }: { bereich: Bildbereich; titel: string; bild?: string; farbe?: BuchfarbeAnzeige; verdeckt: boolean }) {
  const kennung = (name: string) => (verdeckt ? {} : { [name]: '' });
  if (bild) return <img {...kennung('data-bereich-bild')} src={bild} alt="" draggable={false} style={bildStil} />;
  if (bereich === 'cover')
    return (
      <span {...kennung('data-cover-titel')} style={farbe ? { ...coverTitelStil, color: farbe.kontrast } : coverTitelStil}>
        {titel}
      </span>
    );
  return (
    <span {...kennung('data-bereich-beschriftung')} style={bereich === 'rueckseite' ? beschriftungWaagerechtStil : beschriftungStil}>
      {bereichName[bereich]} +
    </span>
  );
}

/**
 * Buchdarstellung aus Buchrücken, Cover und Schnitt (REQ-014), Proportionen aus den Maßen (REQ-073). Die Mitte lässt sich
 * zur Rückseite wenden (REQ-168); im DOM steht nur die sichtbare Seite, die andere nur während des Umdrehens.
 */
export default function Buchdarstellung({ titel, bilder, masse, buchfarbe, rueckseitentext, onAntippen, seite = 'cover', onSeite, rahmen }: Props) {
  const d = darstellungsMasse(masse);
  const farbe = buchfarbeAnzeige(buchfarbe);
  // Ecken als fester px-Wert aus der Einstellung „Buchschatten“ (REQ-157); ohne Anbieter der Standard.
  const { ecken } = useDesign().buchschatten;

  // Seitenwechsel erkennen: Die bisherige Seite bleibt bis zum Ende des Umdrehens als abgewandte Seite stehen.
  const [vorige, setVorige] = useState(seite);
  const [verdeckte, setVerdeckte] = useState<Buchseite | null>(null);
  if (seite !== vorige) {
    setVorige(seite);
    setVerdeckte(bewegungReduziert() ? null : vorige);
  }
  useEffect(() => {
    if (verdeckte === null) return;
    const t = setTimeout(() => setVerdeckte(null), WENDEN_MS);
    return () => clearTimeout(t);
  }, [verdeckte]);

  // Wischen: wechselt einmal je Geste, sobald die Schwelle erreicht ist. Nach einer Bewegung zählt der folgende Klick
  // nicht als Antippen (weder Auswahlmenü noch 3D-Ansicht).
  const geste = useRef<{ id: number; x: number; y: number; gewechselt: boolean } | null>(null);
  const bewegt = useRef(false);
  const gesteStart = (e: ReactPointerEvent) => {
    bewegt.current = false;
    geste.current = { id: e.pointerId, x: e.clientX, y: e.clientY, gewechselt: false };
  };
  const gesteBewegen = (e: ReactPointerEvent) => {
    const g = geste.current;
    if (!g || g.id !== e.pointerId) return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (Math.hypot(dx, dy) >= GESTE_BEWEGT_PX) bewegt.current = true;
    const richtung = wischrichtung(dx, dy);
    if (!richtung || g.gewechselt) return;
    g.gewechselt = true;
    const ziel: Buchseite = richtung === 'links' ? 'rueckseite' : 'cover';
    if (ziel !== seite) onSeite?.(ziel);
  };
  const gesteEnde = () => {
    geste.current = null;
    // Der zugehörige Klick folgt unmittelbar; danach gilt ein Klick wieder als Antippen.
    if (bewegt.current) setTimeout(() => (bewegt.current = false), 0);
  };

  const flaeche = (bereich: Bildbereich, verdeckt = false, zusatz?: CSSProperties) => {
    const bild = bilder[bereich];
    const breite = flaechenBreite(bereich, d);
    const text = bereich === 'rueckseite' && !bild ? rueckseitentext : undefined;
    const mitForm = bild !== undefined || text !== undefined || bereich === 'cover';
    // Nur der Bereich „Cover“ ohne Bild nimmt die Buchfarbe an; die übrigen leeren Felder bleiben (REQ-163).
    const coverFarbe = bereich === 'cover' && !bild ? farbe : undefined;
    const kennungen = verdeckt
      ? { inert: true, 'aria-hidden': true, tabIndex: -1 }
      : {
          'data-bereich': bereich,
          ...(mitForm ? buchFormAttr(breite) : {}),
          ...(coverFarbe ? buchfarbeAttr(buchfarbe) : {}),
          'aria-label': bereichName[bereich],
          onClick: () => onAntippen(bereich),
        };
    return (
      <button
        key={bereich}
        type="button"
        {...kennungen}
        style={{
          ...grundStil(bereich, d),
          ...(bild ? mitBildStil(breite, ecken) : text ? mitTextStil(breite, ecken) : ohneBildStil(bereich, breite, ecken)),
          ...(coverFarbe ? { backgroundColor: coverFarbe.flaeche } : {}),
          ...zusatz,
        }}
      >
        {text ? (
          <Rueckseitentext text={text} breite={breite} hoehe={d.hoehe} verdeckt={verdeckt} />
        ) : (
          <Inhalt bereich={bereich} titel={titel} bild={bild} farbe={coverFarbe} verdeckt={verdeckt} />
        )}
      </button>
    );
  };

  const wendet = verdeckte !== null && verdeckte !== seite;
  const reihe = (
      <div data-buchdarstellung="" style={reiheStil}>
        {flaeche('ruecken')}
        <div
          data-wendeflaeche=""
          onPointerDown={gesteStart}
          onPointerMove={gesteBewegen}
          onPointerUp={(e) => {
            gesteBewegen(e);
            gesteEnde();
          }}
          onPointerCancel={gesteEnde}
          onClickCapture={(e) => {
            if (!bewegt.current) return;
            bewegt.current = false;
            e.preventDefault();
            e.stopPropagation();
          }}
          style={wendeflaecheStil(d.cover, d.hoehe)}
        >
          <div {...(wendet ? { 'data-wendung': seite } : {})} style={wendet ? wendungStil(seite) : undefined}>
            {(['cover', 'rueckseite'] as const).map((s) =>
              s === seite ? flaeche(s, false, wendet ? wendeSeiteStil(false) : undefined) : wendet ? flaeche(s, true, wendeSeiteStil(true)) : null,
            )}
          </div>
        </div>
        {flaeche('schnitt')}
      </div>
  );
  return (
    <>
      {rahmen ? rahmen(reihe) : reihe}
      <Seitenanzeige seite={seite} onSeite={(s) => onSeite?.(s)} />
    </>
  );
}
