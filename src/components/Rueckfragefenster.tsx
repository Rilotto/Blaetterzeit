import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { useZurueckTaste } from '@/plattform/zurueckTaste';
import { abdunklung, abstand, bildschirmrand, kartenSchatten, pillenhoehe, rueckfrageFarbe, sichernKante, stilRolle, textstufe } from '@/theme';

// Einfaches Fenster in der Bildschirmmitte für Rückfragen (REQ-126 „Dieses Buch hast du schon“,
// REQ-127 „‚<Titel>‘ wirklich löschen?“). Schließwege ohne Aktion: Antippen außerhalb und Android-Zurück
// rufen `onSchliessen` auf; die Knöpfe bestimmt der Aufrufer.

/** Abdunklung hinter Fenstern in der Bildschirmmitte. */
export const hintergrundStil: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 60,
  backgroundColor: abdunklung,
  animation: 'bz-abdunklung-ein 200ms ease-out',
};

/** Fenster in der Bildschirmmitte (auch Update-Fenster, REQ-165). */
export const fensterStil: CSSProperties = {
  position: 'fixed',
  left: '50%',
  top: '50%',
  zIndex: 61,
  transform: 'translate(-50%, -50%)',
  boxSizing: 'border-box',
  width: `calc(100% - 2 * ${bildschirmrand})`,
  maxWidth: '420px',
  // Mittig mit Abstand oben und unten von mindestens sicherem Bereich + Rand (REQ-131, AK-10).
  maxHeight: `calc(100vh - 2 * (var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)) + ${abstand('l')}))`,
  overflowY: 'auto',
  padding: abstand('l'),
  borderRadius: '22px',
  boxShadow: kartenSchatten,
  backgroundColor: rueckfrageFarbe('fensterFlaeche'),
};

const knopfBasis: CSSProperties = {
  display: 'block',
  boxSizing: 'border-box',
  width: '100%',
  minHeight: pillenhoehe,
  margin: `${abstand('s')} 0 0`,
  padding: `0 ${abstand('m')}`,
  borderRadius: '999px',
  fontFamily: 'inherit',
  ...textstufe('text'),
  fontWeight: 600,
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};

/** Hauptknopf („Trotzdem anlegen“, „Löschen“): Primär wie „Sichern“. */
export const hauptKnopfStil: CSSProperties = {
  ...knopfBasis,
  marginTop: abstand('l'),
  border: 'none',
  backgroundColor: rueckfrageFarbe('hauptFlaeche'),
  color: rueckfrageFarbe('hauptSchrift'),
  boxShadow: sichernKante,
};

/** Weitere Knöpfe („Vorhandenes öffnen“, „Abbrechen“): Ghost. */
export const nebenKnopfStil: CSSProperties = {
  ...knopfBasis,
  border: `1.5px solid ${rueckfrageFarbe('nebenRahmen')}`,
  backgroundColor: rueckfrageFarbe('nebenFlaeche'),
  color: rueckfrageFarbe('nebenSchrift'),
};

export const rueckfrageTextStil: CSSProperties = {
  margin: 0,
  ...textstufe('text'),
  lineHeight: 1.4,
  textAlign: 'center',
  overflowWrap: 'break-word',
  color: rueckfrageFarbe('text'),
};

interface Props {
  /** Name des Fensters für Bildschirmleser. */
  name: string;
  /** Kennung `data-rueckfrage-fenster` (z. B. „duplikat“, „buch-loeschen“). */
  kennung: string;
  /** Antippen außerhalb des Fensters und Android-Zurück: nur schließen. */
  onSchliessen: () => void;
  children: ReactNode;
}

interface InhaltProps extends Props {
  /** Antippen außerhalb des Fensters. */
  onAussen?: () => void;
}

/**
 * Fenster ohne eigene Belegung der Zurück-Taste: Der Aufrufer behandelt Android-Zurück selbst (z. B. der
 * Manuelle Eintrag, der danach weiter offen bleibt, REQ-126).
 */
export function RueckfragefensterOhneZurueck({ name, kennung, onSchliessen, onAussen, children }: InhaltProps) {
  return (
    <>
      <div data-rueckfrage-hintergrund="" onClick={onAussen ?? onSchliessen} style={hintergrundStil} />
      <div role="alertdialog" aria-modal="true" aria-label={name} data-rueckfrage-fenster={kennung} {...stilRolle('blatt')} style={fensterStil}>
        {children}
      </div>
    </>
  );
}

/**
 * Belegt Android-Zurück mit `onSchliessen` und liefert die Funktion zum Schließen über Knopf oder Antippen außerhalb.
 * Wird das Fenster auf anderem Weg entfernt, wird der eigene Verlaufseintrag automatisch entfernt.
 */
export function useFensterSchliessen(onSchliessen: () => void): () => void {
  const verlassen = useZurueckTaste(() => {
    onSchliessen();
    return false;
  });
  const verlassenRef = useRef(verlassen);
  verlassenRef.current = verlassen;
  useEffect(() => () => verlassenRef.current(), []);
  return () => {
    verlassen();
    onSchliessen();
  };
}

/**
 * Rückfragefenster mit eigener Belegung der Zurück-Taste. Knöpfe im Inhalt schließen das Fenster über den Aufrufer
 * (Fenster nicht mehr anzeigen); beim Entfernen wird der eigene Verlaufseintrag automatisch entfernt.
 */
export default function Rueckfragefenster({ name, kennung, onSchliessen, children }: Props) {
  const schliessen = useFensterSchliessen(onSchliessen);
  return (
    <RueckfragefensterOhneZurueck name={name} kennung={kennung} onSchliessen={onSchliessen} onAussen={schliessen}>
      {children}
    </RueckfragefensterOhneZurueck>
  );
}
