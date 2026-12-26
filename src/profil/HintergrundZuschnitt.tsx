import { useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type WheelEvent as ReactWheelEvent } from 'react';
import Kopfzeile from '@/buchdetails/Kopfzeile';
import { RAND } from '@/buchdetails/masse';
import { zuschneiden } from '@/bild/bildverarbeitung';
import { useZurueckTaste } from '@/plattform/zurueckTaste';
import { abstand, ansicht3dFarbe, buchdetailsFarbe, rezensionFarbe, textstufe } from '@/theme';
import { ausschnitt, ausschnittEcken, START_STELLUNG, verschieben, zoomen, type Stellung } from './hintergrundbild';

// Zuschnitt des Hintergrundbilds (REQ-128, AK-2): fester Rahmen im Seitenverhältnis des Bildschirms, Bild darunter
// verschieb- (ein Finger) und zoombar (zwei Finger bzw. Mausrad). Gestaltung wie der Zuschnitt aus Sprint 03
// (REQ-017: Fläche, Kopfzeile, Bestätigen-Knopf); das Ausschneiden selbst übernimmt dessen `zuschneiden`.

const ansichtStil: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 40,
  display: 'flex',
  flexDirection: 'column',
  boxSizing: 'border-box',
  paddingTop: 'var(--safe-area-inset-top, env(safe-area-inset-top, 0px))',
  paddingBottom: 'var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px))',
  backgroundColor: buchdetailsFarbe('zuschnittFlaeche'),
};

const flaecheStil: CSSProperties = {
  flex: '1 1 auto',
  minHeight: 0,
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  margin: `${abstand('l')} ${RAND}px 0`,
  containerType: 'size',
};

/** Größter Rahmen im Verhältnis innerhalb der Fläche; `undefined`, solange sie keine Größe hat. */
function rahmenGroesse(breite: number, hoehe: number, verhaeltnis: number): { width: number; height: number } | undefined {
  if (!(breite > 0 && hoehe > 0)) return undefined;
  const width = Math.min(breite, hoehe * verhaeltnis);
  return { width, height: width / verhaeltnis };
}

/** Kennt die WebView `cqw`/`cqh` (ab Chromium 105)? */
const mitContainerEinheiten = (): boolean => typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('width', '1cqw');

/** Größe des Rahmens: so groß wie möglich, ohne das Verhältnis zu verzerren (auch 2:3 und 3:2, REQ-191). */
function useRahmenGroesse(verhaeltnis: number) {
  const flaeche = useRef<HTMLDivElement>(null);
  const [einheiten] = useState(mitContainerEinheiten);
  const [gemessen, setGemessen] = useState<CSSProperties | undefined>(undefined);
  useLayoutEffect(() => {
    const el = flaeche.current;
    if (einheiten || !el) return;
    const messen = () => setGemessen(rahmenGroesse(el.clientWidth, el.clientHeight, verhaeltnis));
    messen();
    window.addEventListener('resize', messen);
    return () => window.removeEventListener('resize', messen);
  }, [einheiten, verhaeltnis]);
  const groesse: CSSProperties = einheiten ? { width: `min(100cqw, calc(100cqh * ${verhaeltnis}))` } : (gemessen ?? { height: '100%', maxWidth: '100%' });
  return { flaeche, groesse };
}

const rahmenStil = (verhaeltnis: number, groesse: CSSProperties): CSSProperties => ({
  position: 'relative',
  ...groesse,
  aspectRatio: String(verhaeltnis),
  overflow: 'hidden',
  boxSizing: 'border-box',
  outline: `2px solid ${buchdetailsFarbe('zuschnittRahmen')}`,
  touchAction: 'none',
  cursor: 'grab',
});

const fussStil: CSSProperties = {
  display: 'flex',
  justifyContent: 'center',
  gap: abstand('m'),
  padding: `${abstand('l')} ${RAND}px ${abstand('xl')}`,
};

const knopfBasis: CSSProperties = {
  minWidth: '140px',
  height: '44px',
  margin: 0,
  padding: `0 ${abstand('xl')}`,
  borderRadius: '9999px',
  fontFamily: 'inherit',
  ...textstufe('text'),
  fontWeight: 600,
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};

const uebernehmenStil: CSSProperties = {
  ...knopfBasis,
  border: 'none',
  backgroundColor: buchdetailsFarbe('bestaetigenFlaeche'),
  color: buchdetailsFarbe('bestaetigenSchrift'),
};

const abbrechenStil: CSSProperties = {
  ...knopfBasis,
  border: `2px solid ${rezensionFarbe('schliessenRahmen')}`,
  backgroundColor: 'transparent',
  color: buchdetailsFarbe('zuschnittRahmen'),
};

/** Hinweis, wenn das Ausschneiden fehlschlägt; dann wird nichts gespeichert. */
export const ZUSCHNITT_FEHLER_TEXT = 'Bild konnte nicht zugeschnitten werden';

const hinweisStil: CSSProperties = {
  margin: `${abstand('m')} ${RAND}px 0`,
  alignSelf: 'center',
  padding: `${abstand('s')} ${abstand('l')}`,
  borderRadius: '999px',
  backgroundColor: ansicht3dFarbe('hinweisFlaeche'),
  color: ansicht3dFarbe('hinweisSchrift'),
  ...textstufe('text'),
  textAlign: 'center',
};

interface Props {
  /** Ausgewähltes Galeriebild (Data-URL). */
  bild: string;
  /** Seitenverhältnis (Breite/Höhe) des Rahmens = Bildschirm im Hochformat. */
  verhaeltnis: number;
  /** „Übernehmen“: zugeschnittenes Bild (Data-URL). */
  onUebernehmen: (bild: string) => void | Promise<void>;
  /** Abbrechen (Knopf, Zurück-Pfeil, Zurück-Taste): nichts speichern. */
  onAbbrechen: () => void;
  /** Ausschneiden; Standard: Zuschnitt aus Sprint 03 (REQ-017). In Tests ersetzbar. */
  ausschneiden?: typeof zuschneiden;
}

export default function HintergrundZuschnitt({ bild, verhaeltnis, onUebernehmen, onAbbrechen, ausschneiden = zuschneiden }: Props) {
  // Seitenverhältnis des Bildes; bis es geladen ist (und in jsdom) wie der Rahmen.
  const [bildVerhaeltnis, setBildVerhaeltnis] = useState(verhaeltnis);
  const [stellung, setStellung] = useState<Stellung>(START_STELLUNG);
  const [arbeitet, setArbeitet] = useState(false);
  const [fehler, setFehler] = useState(0);
  const { flaeche, groesse } = useRahmenGroesse(verhaeltnis);
  const rahmenRef = useRef<HTMLDivElement>(null);
  const zeiger = useRef(new Map<number, { x: number; y: number }>());

  const verlassen = useZurueckTaste(() => {
    onAbbrechen();
    return false;
  });
  const abbrechen = () => {
    verlassen();
    onAbbrechen();
  };

  const a = ausschnitt(stellung, bildVerhaeltnis, verhaeltnis);

  const abstandZweier = () => {
    const [p, q] = [...zeiger.current.values()];
    return p && q ? Math.hypot(p.x - q.x, p.y - q.y) : 0;
  };

  const druecken = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    zeiger.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const bewegen = (e: ReactPointerEvent<HTMLDivElement>) => {
    const alt = zeiger.current.get(e.pointerId);
    if (!alt) return;
    const r = rahmenRef.current?.getBoundingClientRect();
    if (zeiger.current.size >= 2) {
      const vorher = abstandZweier();
      zeiger.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const nachher = abstandZweier();
      if (vorher > 0 && nachher > 0) setStellung((s) => zoomen(s, nachher / vorher, bildVerhaeltnis, verhaeltnis));
      return;
    }
    zeiger.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!r) return;
    const dx = e.clientX - alt.x;
    const dy = e.clientY - alt.y;
    setStellung((s) => verschieben(s, dx, dy, r.width, r.height, bildVerhaeltnis, verhaeltnis));
  };
  const loslassen = (e: ReactPointerEvent<HTMLDivElement>) => {
    zeiger.current.delete(e.pointerId);
  };
  const rad = (e: ReactWheelEvent<HTMLDivElement>) => {
    const faktor = Math.exp(-e.deltaY * 0.002);
    setStellung((s) => zoomen(s, faktor, bildVerhaeltnis, verhaeltnis));
  };

  const uebernehmen = async () => {
    if (arbeitet) return;
    setArbeitet(true);
    try {
      let ergebnis: string;
      try {
        ergebnis = await ausschneiden(bild, ausschnittEcken(a), verhaeltnis);
      } catch (e) {
        // Nichts speichern (auch nicht das unbeschnittene Original), nur kurz hinweisen.
        console.warn('Zuschnitt fehlgeschlagen:', e);
        setFehler((n) => n + 1);
        return;
      }
      verlassen();
      await onUebernehmen(ergebnis);
    } finally {
      setArbeitet(false);
    }
  };

  // Bild so groß, dass der Ausschnitt genau den Rahmen füllt (Prozent des Rahmens).
  const bildStil: CSSProperties = {
    position: 'absolute',
    left: `${(-a.x / a.b) * 100}%`,
    top: `${(-a.y / a.h) * 100}%`,
    width: `${100 / a.b}%`,
    height: `${100 / a.h}%`,
    maxWidth: 'none',
    userSelect: 'none',
    pointerEvents: 'none',
  };

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-label="Zuschnitt"
      data-hintergrund-zuschnitt=""
      style={ansichtStil}
    >
      <Kopfzeile onZurueck={abbrechen} />
      <div ref={flaeche} style={flaecheStil}>
        <div
          ref={rahmenRef}
          data-zuschnitt-rahmen=""
          data-verhaeltnis={verhaeltnis.toFixed(4)}
          data-ausschnitt={[a.x, a.y, a.b, a.h].map((w) => w.toFixed(4)).join(',')}
          data-zoom={stellung.zoom.toFixed(3)}
          onPointerDown={druecken}
          onPointerMove={bewegen}
          onPointerUp={loslassen}
          onPointerCancel={loslassen}
          onWheel={rad}
          style={rahmenStil(verhaeltnis, groesse)}
        >
          <img
            src={bild}
            alt=""
            draggable={false}
            onLoad={(e) => {
              const { naturalWidth: b, naturalHeight: h } = e.currentTarget;
              if (b > 0 && h > 0) setBildVerhaeltnis(b / h);
            }}
            style={bildStil}
          />
        </div>
      </div>
      {fehler > 0 ? (
        <p role="status" key={fehler} data-zuschnitt-hinweis="" style={hinweisStil}>
          {ZUSCHNITT_FEHLER_TEXT}
        </p>
      ) : null}
      <div style={fussStil}>
        <button type="button" data-zuschnitt-abbrechen="" onClick={abbrechen} style={abbrechenStil}>
          Abbrechen
        </button>
        <button type="button" data-zuschnitt-uebernehmen="" disabled={arbeitet} onClick={() => void uebernehmen()} style={uebernehmenStil}>
          Übernehmen
        </button>
      </div>
    </section>
  );
}
