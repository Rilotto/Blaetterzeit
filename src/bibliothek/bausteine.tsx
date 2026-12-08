import type { CSSProperties } from 'react';
import { kapselStil } from '@/buecher/Filterleiste';
import Symbolbild from '@/components/Symbolbild';
import {
  abstand,
  bibliothekFarbe,
  bildschirmrand,
  kartenSchatten,
  navFarbe,
  pillenhoehe,
  rezensionFarbe,
  sichernKante,
  textstufe,
  uebersichtFarbe,
} from '@/theme';

// Bausteine des klassischen Blätterzeit-Stils für den Reiter „Bibliothek“ (REQ-154). Sie übernehmen Maße und
// Farbrollen der übrigen Reiter: Karten der Startseite, Filterpillen der Seite „Bücher“, Blätter von unten,
// Suchfeld der Online-Suche, „Sichern“-Pille, Hervorhebung der Hauptnavigation. Bewusst ohne Stil-Rolle
// (`data-stil-rolle`): Im Reiter „Bibliothek“ gibt es in keinem Stil Feuilleton-Sonderformen (REQ-154, AK-6).

/** Unterer sicherer Bereich (System-Navigationsleiste) wie in der Hauptnavigation und den Blättern (REQ-131, AK-10). */
export const SICHERER_BEREICH_UNTEN = 'var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px))';

/** Karte wie die Karten der Startseite (z. B. „Gerade am Lesen“, REQ-102): Kartenfläche, Rundung, warmer Schatten. */
export const karteStil: CSSProperties = {
  boxSizing: 'border-box',
  padding: abstand('m'),
  borderRadius: '18px',
  border: 'none',
  boxShadow: kartenSchatten,
  backgroundColor: bibliothekFarbe('karteFlaeche'),
  color: bibliothekFarbe('leisteText'),
};

/** Pille wie die Filterpillen der Seite „Bücher“ (REQ-006), aktiv bzw. inaktiv. */
export const pilleStil = (aktiv: boolean): CSSProperties => kapselStil(aktiv);

/** Primär-Pille wie „Sichern“ (Hintergrund „Primär“, Schrift „Hintergrund“). */
export const primaerPilleStil = (bedienbar = true): CSSProperties => ({
  boxSizing: 'border-box',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: abstand('xs'),
  height: pillenhoehe,
  margin: 0,
  padding: `0 ${abstand('l')}`,
  border: 'none',
  borderRadius: '999px',
  backgroundColor: bibliothekFarbe('hauptFlaeche'),
  color: bibliothekFarbe('hauptSchrift'),
  boxShadow: sichernKante,
  fontFamily: 'inherit',
  ...textstufe('text'),
  fontWeight: 600,
  whiteSpace: 'nowrap',
  cursor: bedienbar ? 'pointer' : 'default',
  opacity: bedienbar ? 1 : 0.45,
  WebkitTapHighlightColor: 'transparent',
});

/** Ghost-Knopf wie „Abbrechen“ in den Rückfragen (Fläche „Ghost“, Rahmen „GhostFrame“). */
export const ghostKnopfStil = (bedienbar = true): CSSProperties => ({
  boxSizing: 'border-box',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: abstand('xs'),
  minHeight: pillenhoehe,
  margin: 0,
  padding: `0 ${abstand('m')}`,
  border: `1.5px solid ${bibliothekFarbe('pilleRahmen')}`,
  borderRadius: '999px',
  backgroundColor: bibliothekFarbe('knopfFlaeche'),
  color: bibliothekFarbe('knopfSchrift'),
  fontFamily: 'inherit',
  ...textstufe('meta'),
  fontWeight: 600,
  cursor: bedienbar ? 'pointer' : 'default',
  opacity: bedienbar ? 1 : 0.45,
  WebkitTapHighlightColor: 'transparent',
});

/** Hinweis in einer Ghost-Karte (REQ-154, AK-4): Schrift wie Fließtext, Kontrast Dunkelbraun auf Ghost. */
export const ghostKarteStil: CSSProperties = {
  boxSizing: 'border-box',
  margin: `0 0 ${abstand('s')}`,
  padding: `${abstand('s')} ${abstand('m')}`,
  borderRadius: '14px',
  border: `1px solid ${bibliothekFarbe('hinweisRahmen')}`,
  backgroundColor: bibliothekFarbe('hinweisFlaeche'),
  color: bibliothekFarbe('hinweisSchrift'),
  ...textstufe('text'),
  lineHeight: 1.35,
  textAlign: 'center',
};

/** Überschrift einer Gruppe wie die Abschnittsüberschriften der Startseite. */
export const gruppenTitelStil: CSSProperties = {
  margin: `${abstand('s')} 0 ${abstand('xs')}`,
  ...textstufe('label'),
  fontWeight: 700,
  color: bibliothekFarbe('leisteTextSchwach'),
};

/** Runder Schließen-Knopf wie in den Blättern von unten (REQ-067). */
export const schliessenKnopfStil: CSSProperties = {
  boxSizing: 'border-box',
  flex: 'none',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: pillenhoehe,
  height: pillenhoehe,
  margin: 0,
  padding: 0,
  borderRadius: '50%',
  border: `2px solid ${rezensionFarbe('schliessenRahmen')}`,
  backgroundColor: rezensionFarbe('schliessenFlaeche'),
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};

/** Icon im Schließen-Knopf. */
export function SchliessenIcon() {
  return <Symbolbild name="schliessen" farbe={rezensionFarbe('schliessenIcon')} groesse={18} />;
}

/** Blatt von unten wie „Design“ (REQ-067): Fläche, Rundung oben, Rand und sicherer Bereich unten. */
export const blattStil: CSSProperties = {
  boxSizing: 'border-box',
  padding: `0 ${bildschirmrand} ${SICHERER_BEREICH_UNTEN}`,
  borderTopLeftRadius: '28px',
  borderTopRightRadius: '28px',
  backgroundColor: rezensionFarbe('fensterFlaeche'),
  color: bibliothekFarbe('leisteText'),
  boxShadow: kartenSchatten,
};

/** Ziehgriff oben im Blatt. */
export const griffStil: CSSProperties = { width: '40px', height: '5px', borderRadius: '3px', backgroundColor: rezensionFarbe('ziehgriff'), margin: `${abstand('s')} auto ${abstand('s')}` };

/** Suchfeld wie bei „Online suchen“ (REQ-116). */
export const suchfeldStil: CSSProperties = {
  boxSizing: 'border-box',
  width: '100%',
  height: '46px',
  margin: `${abstand('s')} 0`,
  padding: `0 ${abstand('l')}`,
  borderRadius: '9999px',
  border: `1.5px solid ${uebersichtFarbe('suchfeldRahmen')}`,
  backgroundColor: uebersichtFarbe('suchfeldFlaeche'),
  color: uebersichtFarbe('suchfeldText'),
  outline: 'none',
  fontFamily: 'inherit',
  ...textstufe('text'),
  ['--bz-platzhalterfarbe' as string]: uebersichtFarbe('suchfeldPlatzhalter'),
};

/**
 * Hervorhebung wie „Start“ in der aktiven Hauptnavigation (REQ-002): Sekundär-Pille hinter dem Icon, Icon und
 * Beschriftung in der Aktiv- bzw. Inaktivfarbe der Navigation.
 */
export const sekundaerMarkeStil = (aktiv: boolean): CSSProperties => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '56px',
  height: '28px',
  borderRadius: '14px',
  color: navFarbe(aktiv ? 'aktivfarbe' : 'inaktivfarbe'),
  ...(aktiv ? { backgroundColor: navFarbe('hervorhebungsfarbe') } : {}),
});

/** Beschriftung unter dem Icon wie in der Hauptnavigation. */
export const navBeschriftungStil = (aktiv: boolean): CSSProperties => ({
  color: navFarbe(aktiv ? 'aktivfarbe' : 'inaktivfarbe'),
  ...textstufe('meta'),
  lineHeight: 1.2,
  whiteSpace: 'nowrap',
});

/** Knopf eines Werkzeugs bzw. Reiters: Icon in der Sekundär-Pille, Beschriftung darunter. */
export const navKnopfStil: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: abstand('xs'),
  minWidth: 0,
  margin: 0,
  padding: `${abstand('xs')} 0 0`,
  border: 'none',
  background: 'none',
  fontFamily: 'inherit',
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};
