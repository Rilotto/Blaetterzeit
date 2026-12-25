import type { CSSProperties } from 'react';
import { abstand, bildschirmrand, bingoFarbe, textstufe, ueberschrift } from '@/theme';

/** Umrandete Pille, z. B. „Rest würfeln“, „Mischen“, „Vorschlag würfeln“. */
export const aktionStil = (aktiv = true): CSSProperties => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: abstand('s'),
  boxSizing: 'border-box',
  width: '100%',
  minHeight: '44px',
  margin: 0,
  padding: `0 ${abstand('m')}`,
  borderRadius: '999px',
  border: `1.5px solid ${bingoFarbe('aktionRahmen')}`,
  background: 'none',
  color: bingoFarbe('aktionSchrift'),
  fontFamily: 'inherit',
  ...textstufe('text'),
  fontWeight: 600,
  lineHeight: 1.2,
  cursor: aktiv ? 'pointer' : 'default',
  opacity: aktiv ? 1 : 0.45,
  WebkitTapHighlightColor: 'transparent',
});

/** Unauffälliger Text als Schaltfläche, z. B. „Karte löschen“, „Leeren“. */
export const textKnopfStil: CSSProperties = {
  display: 'block',
  width: '100%',
  minHeight: '44px',
  margin: `${abstand('m')} 0 0`,
  padding: 0,
  border: 'none',
  background: 'none',
  color: bingoFarbe('aktionSchrift'),
  fontFamily: 'inherit',
  ...textstufe('text'),
  fontWeight: 600,
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};

export const hinweisStil: CSSProperties = { margin: `${abstand('s')} 0 0`, ...textstufe('meta'), textAlign: 'center', color: bingoFarbe('hinweis') };

/** Inhalt, Titel und Stand der Bingo-Seite und der Seiten darunter („Vergangene Jahre“). */
export const seitenInhaltStil: CSSProperties = { padding: `${abstand('l')} ${bildschirmrand} 0` };
export const seitenTitelStil: CSSProperties = { margin: 0, ...ueberschrift('seite'), fontWeight: 700, lineHeight: 1.2, color: bingoFarbe('titel') };
export const seitenStandStil: CSSProperties = { margin: `${abstand('xs')} 0 0`, ...textstufe('meta'), color: bingoFarbe('hinweis') };
