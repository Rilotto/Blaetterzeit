import type { CSSProperties } from 'react';
import { abstand, fortschrittFarbe, notizbuchFarbe, textstufe } from '@/theme';

// Beschriftete Felder in den Blättern „Zitat“ (REQ-105) und „Figuren & Orte“ (REQ-191).

export const feldBeschriftungStil: CSSProperties = {
  display: 'block',
  marginTop: abstand('m'),
  ...textstufe('meta'),
  fontWeight: 600,
  color: fortschrittFarbe('blattUntertitel'),
};

export const fehlerRahmen = (fehler: boolean): CSSProperties =>
  fehler ? { border: `2px solid ${notizbuchFarbe('feldFehler')}`, color: notizbuchFarbe('feldFehler') } : {};

export const loeschenStil: CSSProperties = {
  display: 'block',
  width: '100%',
  margin: `${abstand('s')} 0 ${abstand('xs')}`,
  padding: abstand('m'),
  border: 'none',
  background: 'none',
  fontFamily: 'inherit',
  ...textstufe('text'),
  fontWeight: 600,
  color: notizbuchFarbe('loeschenSchrift'),
  cursor: 'pointer',
};
