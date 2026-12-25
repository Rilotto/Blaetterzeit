// Bewegungen des Jahresbingos nach docs/requirements/referenzen/bingo-vorschau: Web Animations nur mit `transform` und
// `opacity` direkt am Element, ohne die Karte neu zu zeichnen. Bei „Bewegungen reduzieren“ passiert nichts.
import { bewegungReduziert } from '@/buchdetails/wenden';

export const WEICH = 'cubic-bezier(.22,1,.36,1)';
export const FEDER = 'cubic-bezier(.34,1.45,.5,1)';

/** Startet eine Animation; `undefined`, wenn Bewegungen reduziert sind oder der Browser keine Web Animations kennt. */
export function spiel(el: Element | null | undefined, bilder: Keyframe[], optionen: KeyframeAnimationOptions): Animation | undefined {
  if (!el || bewegungReduziert() || typeof el.animate !== 'function') return undefined;
  return el.animate(bilder, optionen);
}

/** Felder erscheinen kurz nacheinander neu, z. B. nach „Mischen“ und „Rest würfeln“. */
export function felderAuffaechern(gitter: Element | null): void {
  Array.from(gitter?.children ?? []).forEach((feld, i) =>
    spiel(feld, [{ transform: 'scale(.86)', opacity: 0.25 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: i * 14, easing: WEICH, fill: 'backwards' }),
  );
}
