import type { CSSProperties } from 'react';
import { bildschirmrand } from '@/theme';

/** Bis an die Bildschirmränder, unabhängig vom Seitenrand. */
export const randlos: CSSProperties = { margin: `0 calc(-1 * ${bildschirmrand})` };

/** Bild füllt sein Element vollständig. */
export const flaechig = (bild: string): CSSProperties => ({ backgroundImage: `url("${bild}")`, backgroundSize: '100% 100%', backgroundRepeat: 'no-repeat' });

/** Szene in fester Höhe, mindestens so breit wie gezeichnet (412 px); auf breiten Geräten mitgestreckt. */
export const szene = (bild: string, hoehe: number, lage: 'top' | 'bottom' = 'top'): CSSProperties => ({
  backgroundImage: `url("${bild}")`,
  backgroundSize: `max(100%, 412px) ${hoehe}px`,
  backgroundPosition: `center ${lage}`,
  backgroundRepeat: 'no-repeat',
});
