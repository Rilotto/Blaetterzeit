import type { CSSProperties } from 'react';
import { buchEcken, buchEckenPx, buchSchatten } from '@/theme';

// Einheitliche Coverfläche (REQ-009, REQ-010, REQ-011, REQ-012).
// Maße aus dem Referenzbild (≈ 113 × 171 dp), Seitenverhältnis 2:3.
export const coverBreite = 112;
export const coverHoehe = 168;

/**
 * Ecken und Schatten eines Buches der sichtbaren Breite `breitePx` nach der Einstellung „Buchschatten“ (REQ-157):
 * Ecken proportional zur Breite (bezogen auf 112 px), Schatten aus der zentralen Variable. Gilt überall außer in
 * der 3D-Ansicht. Elemente mit dieser Form tragen zusätzlich `buchFormAttr`.
 */
export const buchForm = (breitePx: number): CSSProperties => ({
  borderRadius: buchEcken(breitePx),
  boxShadow: buchSchatten,
});

/**
 * Wie `buchForm`, aber mit der Eckenrundung als festem px-Wert aus der aktuellen Einstellung (für Komponenten, die die
 * Einstellung über useDesign() kennen, z. B. die Buchdarstellung der Buchdetails).
 */
export const buchFormPx = (breitePx: number, ecken: number): CSSProperties => ({
  borderRadius: `${Number(buchEckenPx(ecken, breitePx).toFixed(2))}px`,
  boxShadow: buchSchatten,
});

/** Kennzeichnung aller Buchflächen mit Buchschatten (REQ-157), z. B. für Tests: `data-buch-form="<Breite in px>"`. */
export const buchFormAttr = (breitePx: number): { 'data-buch-form': string } => ({ 'data-buch-form': String(Number(breitePx.toFixed(2))) });

/** Äußere Form jeder Coverfläche: feste Größe, Ecken und Schatten nach „Buchschatten“ (REQ-009, REQ-157). */
export const coverFlaecheStil: CSSProperties = {
  boxSizing: 'border-box',
  flex: '0 0 auto',
  width: `${coverBreite}px`,
  height: `${coverHoehe}px`,
  ...buchForm(coverBreite),
};

/** Coverfläche in abweichender Größe (Ecken proportional zur Breite, REQ-157). */
export const coverFlaecheStilFuer = (breite: number, hoehe: number): CSSProperties => ({
  ...coverFlaecheStil,
  width: `${breite}px`,
  height: `${hoehe}px`,
  ...buchForm(breite),
});
