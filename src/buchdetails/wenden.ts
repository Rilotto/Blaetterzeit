// Wenden des Buches in den Buchdetails (REQ-168): Seiten, Wischgeste und Dauer.

/** Seiten der Buchmitte; beim Öffnen der Buchdetails steht das Cover vorn. */
export type Buchseite = 'cover' | 'rueckseite';

/** Dauer des Umdrehens (ms). Orientierungswert, kein Akzeptanzkriterium. */
export const WENDEN_MS = 450;
/** Ab dieser waagerechten Strecke gilt eine Bewegung als Wischen (px). */
export const WISCH_SCHWELLE_PX = 40;
/** Ab dieser Strecke ist eine Berührung kein Antippen mehr (px). */
export const GESTE_BEWEGT_PX = 10;

/** Richtung eines Wischens; `null`, wenn die Bewegung zu kurz oder eher senkrecht (Scrollen) ist. */
export function wischrichtung(dx: number, dy: number): 'links' | 'rechts' | null {
  if (Math.abs(dx) < WISCH_SCHWELLE_PX || Math.abs(dx) <= Math.abs(dy)) return null;
  return dx < 0 ? 'links' : 'rechts';
}

/** Ist im Gerät reduzierte Bewegung eingestellt? */
export const bewegungReduziert = (): boolean =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function' && Boolean(window.matchMedia('(prefers-reduced-motion: reduce)')?.matches);
