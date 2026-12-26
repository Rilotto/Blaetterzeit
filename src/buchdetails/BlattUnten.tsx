import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import iconX from '@/assets/icons/icon-x.png';
import Icon from '@/components/Icon';
import { useZurueckTaste } from '@/plattform/zurueckTaste';
import { abdunklung, fortschrittFarbe, sichernKante, textstufe, bildschirmrandPx, pillenhoehe, abstand, bildschirmrand, stilRolle } from '@/theme';

interface Props {
  /** Überschrift und Name des Dialogs, z. B. „Aktuelle Seite“. */
  titel: string;
  /** X-Schaltfläche oder Tippen auf die Abdunklung: schließen ohne Speichern. */
  onSchliessen: () => void;
  /**
   * Vor dem Schließen gefragt (X, Abdunklung, Herunterziehen, Android-Zurück): `false` hält das Blatt offen, z. B. für
   * „Änderungen verwerfen?“ (REQ-191) oder die vorige Karte (REQ-192).
   */
  vorSchliessen?: (weg: 'zurueck' | 'schliessen') => boolean;
  /** Eigene Kopfzeile statt Überschrift und X; bekommt die Funktion zum Schließen. */
  kopf?: (schliessen: () => void) => ReactNode;
  /** Zusätzliche Gestaltung der Blattfläche. */
  stil?: CSSProperties;
  /** Ebenen hinter dem Inhalt, z. B. der Goldrand einer Lieblingsfigur (REQ-196). */
  hintergrund?: ReactNode;
  /** Zusätzliche Gestaltung des scrollenden Inhalts (nur mit `nurInhaltScrollt`). */
  inhaltStil?: CSSProperties;
  /** Farbe des Ziehgriffs, zurückhaltend dargestellt; ohne Angabe die der Blätter. */
  griffFarbe?: string;
  children: ReactNode;
  /** Herunterziehen am Ziehgriff schließt ohne Speichern (z. B. Blatt „Maße“, REQ-072 AK-6); sonst nur optisch. */
  ziehbar?: boolean;
  /** Nur der Inhalt scrollt, Titel und X bleiben sichtbar (Fenster „Versionsinfo“, REQ-166); sonst scrollt das ganze Blatt. */
  nurInhaltScrollt?: boolean;
  /** Feststehend zwischen Titel und Inhalt, z. B. ein Suchfeld (nur mit `nurInhaltScrollt`). */
  oben?: ReactNode;
  /** Feststehend unter dem Inhalt, z. B. „Sichern“ (nur mit `nurInhaltScrollt`). */
  fuss?: ReactNode;
  /** Feste, fast bildschirmfüllende Höhe, damit das Blatt beim Suchen nicht springt (nur mit `nurInhaltScrollt`). */
  hoch?: boolean;
  /** Ohne sichtbare Abdunklung, wenn das Blatt genau über einem gleich hohen Blatt liegt; Tippen darauf schließt trotzdem. */
  ohneAbdunklung?: boolean;
  /** Stapelhöhe, wenn das Blatt über einem anderen liegt: 1 über dem ersten Blatt, 2 über diesem usw. */
  ebene?: number;
  /** Zusätzliche data-Attribute des Dialogs. */
  attribute?: Record<`data-${string}`, string>;
}

/** Ab dieser Zugstrecke nach unten schließt ein ziehbares Blatt (wie der Manuelle Eintrag, REQ-030 AK-11). */
export const BLATT_ZUG_SCHWELLE = 80;

// Maße nach REF-buchdetails-03-aktuelle-seite.png und REF-buchdetails-04-buchlaenge.png (≈ 2,26 px je dp):
// Ecken oben ≈ 28 dp, Seitenrand ≈ 26 dp, X ≈ 34 dp. Orientierungswerte, kein Akzeptanzkriterium.
export const BLATT_RAND = bildschirmrandPx;

const hintergrundStil: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 30,
  backgroundColor: abdunklung,
  animation: 'bz-abdunklung-ein 200ms ease-out',
};

const blattStil: CSSProperties = {
  position: 'fixed',
  left: 0,
  right: 0,
  bottom: 0,
  zIndex: 31,
  boxSizing: 'border-box',
  maxHeight: '90vh',
  overflowY: 'auto',
  paddingTop: 0,
  paddingLeft: `${BLATT_RAND}px`,
  paddingRight: `${BLATT_RAND}px`,
  // paddingBottom inkl. Gestenleiste: index.css ([data-blatt-unten]).
  borderTopLeftRadius: '28px',
  borderTopRightRadius: '28px',
  backgroundColor: fortschrittFarbe('blattFlaeche'),
  animation: 'bz-blatt-ein 220ms ease-out',
};

const blattFestStil: CSSProperties = { display: 'flex', flexDirection: 'column', overflowY: 'hidden' };
// Bis an die Blattkante, damit Schatten und Umrandungen im Inhalt nicht abgeschnitten werden.
const bisZumRand: CSSProperties = { marginLeft: `-${BLATT_RAND}px`, marginRight: `-${BLATT_RAND}px`, paddingLeft: `${BLATT_RAND}px`, paddingRight: `${BLATT_RAND}px` };
const scrollInhaltStil: CSSProperties = { flex: '1 1 auto', minHeight: 0, overflowY: 'auto', marginTop: abstand('m'), ...bisZumRand };

// Hohes Blatt: oben bleibt ein Streifen der Seite sichtbar. Mit geöffneter Tastatur ist die WebView niedriger, das Blatt
// schrumpft mit, Suchfeld und „Sichern“ bleiben sichtbar.
export const HOHES_BLATT = 'calc(100vh - 60px - var(--safe-area-inset-top, env(safe-area-inset-top, 0px)))';
const hochStil: CSSProperties = { height: HOHES_BLATT, maxHeight: HOHES_BLATT };
/** Unterer Rand des Inhalts läuft vor dem festen Fuß weich aus. */
const auslaufStil: CSSProperties = {
  scrollPaddingBottom: `calc(2 * ${abstand('xl')})`,
  paddingBottom: abstand('xl'),
  maskImage: `linear-gradient(to bottom, black calc(100% - ${abstand('xl')}), transparent)`,
  WebkitMaskImage: `linear-gradient(to bottom, black calc(100% - ${abstand('xl')}), transparent)`,
};

const griffBereichStil: CSSProperties = {
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  flexShrink: 0,
  height: '28px',
};

const griffStil: CSSProperties = {
  width: '34px',
  height: '5px',
  borderRadius: '3px',
  backgroundColor: fortschrittFarbe('ziehgriff'),
};

const kopfStil: CSSProperties = {
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  height: '44px',
};

const ueberschriftStil: CSSProperties = {
  margin: 0,
  ...textstufe('abschnitt'),
  fontWeight: 700,
  lineHeight: 1.2,
  color: fortschrittFarbe('blattUeberschrift'),
};

const schliessenStil: CSSProperties = {
  position: 'absolute',
  right: 0,
  top: '50%',
  transform: 'translateY(-50%)',
  boxSizing: 'border-box',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: pillenhoehe,
  height: pillenhoehe,
  margin: 0,
  padding: 0,
  borderRadius: '50%',
  border: `1.5px solid ${fortschrittFarbe('schliessenRahmen')}`,
  backgroundColor: fortschrittFarbe('schliessenFlaeche'),
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};

/** Eingabefeld in den Blättern: Ghost, Rahmen GhostFrame, Schrift Dunkelbraun, zentriert (REQ-024, REQ-025). */
export const blattEingabeStil: CSSProperties = {
  display: 'block',
  boxSizing: 'border-box',
  width: '100%',
  height: '56px',
  margin: 0,
  padding: `0 ${abstand('l')}`,
  borderRadius: '20px',
  border: `1.5px solid ${fortschrittFarbe('eingabeRahmen')}`,
  backgroundColor: fortschrittFarbe('eingabeFlaeche'),
  color: fortschrittFarbe('eingabeSchrift'),
  fontFamily: 'inherit',
  ...textstufe('text'),
  fontWeight: 500,
  textAlign: 'center',
  outline: 'none',
};

/** Kurzer Hinweis unter dem Eingabefeld (leeres oder ungültiges Feld). */
export const blattHinweisStil: CSSProperties = {
  margin: `${abstand('s')} ${abstand('xs')} 0`,
  ...textstufe('meta'),
  lineHeight: 1.3,
  color: fortschrittFarbe('hinweis'),
};

/** Pille „Sichern“: Primär, Schrift Hintergrund (REQ-024, AK-14; REQ-025, AK-2). */
export const sichernStil: CSSProperties = {
  display: 'block',
  boxSizing: 'border-box',
  width: '100%',
  height: pillenhoehe,
  margin: `${bildschirmrand} 0 ${abstand('xs')}`,
  padding: 0,
  border: 'none',
  borderRadius: '999px',
  backgroundColor: fortschrittFarbe('sichernFlaeche'),
  color: fortschrittFarbe('sichernSchrift'),
  boxShadow: sichernKante,
  fontFamily: 'inherit',
  ...textstufe('text'),
  fontWeight: 600,
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};

/** Blatt von unten mit Abdunklung der Buchdetails, Ziehgriff (nur optisch), Überschrift und X (REQ-024, REQ-025). */
export default function BlattUnten({ titel, onSchliessen, vorSchliessen, kopf, stil, hintergrund, inhaltStil, griffFarbe, children, ziehbar = false, nurInhaltScrollt = false, oben, fuss, hoch = false, ohneAbdunklung = false, ebene = 0, attribute }: Props) {
  const [versatz, setVersatz] = useState(0);
  const zug = useRef<{ start: number; strecke: number } | null>(null);
  // Android-Zurück-Taste schließt das Blatt ohne Speichern (REQ-059 AK-4, REQ-063 AK-6).
  const verlassen = useZurueckTaste(() => {
    if (vorSchliessen && !vorSchliessen('zurueck')) return true;
    onSchliessen();
    return false;
  });
  // Schließt das Blatt auf anderem Weg (z. B. „Sichern“ im Inhalt), wird der eigene Verlaufseintrag entfernt.
  const verlassenRef = useRef(verlassen);
  verlassenRef.current = verlassen;
  useEffect(() => () => verlassenRef.current(), []);
  const schliessen = () => {
    if (vorSchliessen && !vorSchliessen('schliessen')) return;
    verlassen();
    onSchliessen();
  };
  const zugStart = (e: ReactPointerEvent<HTMLDivElement>) => {
    zug.current = { start: e.clientY, strecke: 0 };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const zugBewegen = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!zug.current) return;
    zug.current.strecke = Math.max(0, e.clientY - zug.current.start);
    setVersatz(zug.current.strecke);
  };
  const zugEnde = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!zug.current) return;
    const strecke = Math.max(zug.current.strecke, e.clientY - zug.current.start);
    zug.current = null;
    setVersatz(0);
    if (Number.isFinite(strecke) && strecke >= BLATT_ZUG_SCHWELLE) schliessen();
  };
  const zugAbbrechen = () => {
    zug.current = null;
    setVersatz(0);
  };
  const ziehen = ziehbar
    ? { onPointerDown: zugStart, onPointerMove: zugBewegen, onPointerUp: zugEnde, onPointerCancel: zugAbbrechen }
    : {};
  return (
    <>
      <div data-blatt-hintergrund="" onClick={schliessen} style={{ ...hintergrundStil, zIndex: 30 + 2 * ebene, ...(ohneAbdunklung ? { backgroundColor: 'transparent' } : {}) }} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titel}
        data-blatt-unten=""
        {...attribute}
        {...stilRolle('blatt')}
        style={{ ...blattStil, zIndex: 31 + 2 * ebene, ...(nurInhaltScrollt ? blattFestStil : {}), ...(hoch ? hochStil : {}), ...stil, ...(versatz > 0 ? { transform: `translateY(${versatz}px)` } : {}) }}
      >
        {hintergrund}
        <div {...ziehen} style={{ ...griffBereichStil, ...(inhaltStil ? { position: 'relative', zIndex: 1 } : {}), ...(ziehbar ? { touchAction: 'none', cursor: 'grab' } : {}) }}>
          <div data-ziehgriff="" style={griffFarbe ? { ...griffStil, backgroundColor: griffFarbe, opacity: 0.5 } : griffStil} />
        </div>
        {kopf ? (
          kopf(schliessen)
        ) : (
          <div style={kopfStil}>
            <h2 style={ueberschriftStil}>{titel}</h2>
            <button type="button" aria-label="Schließen" onClick={schliessen} style={schliessenStil}>
              <Icon datei="icon-x.png" url={iconX} farbe={fortschrittFarbe('schliessenIcon')} groesse={16} />
            </button>
          </div>
        )}
        {nurInhaltScrollt ? (
          <>
            {oben ? <div style={{ flexShrink: 0, marginTop: abstand('m') }}>{oben}</div> : null}
            <div data-blatt-inhalt="" style={{ ...scrollInhaltStil, ...(fuss ? auslaufStil : {}), ...inhaltStil }}>
              {children}
            </div>
            {fuss ? <div style={{ flexShrink: 0 }}>{fuss}</div> : null}
          </>
        ) : (
          children
        )}
      </div>
    </>
  );
}
