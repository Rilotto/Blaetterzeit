import { useLayoutEffect, useRef, type RefObject } from 'react';
import { spiel, WEICH } from './bewegung';

/** Seite beginnt oben; der gelieferte Rückweg stellt die Scrollposition der vorherigen wieder her (wie Buchdetails, REQ-013). */
export function useObenBeginnen(wurzel: RefObject<HTMLElement | null>, onZurueck: () => void): () => void {
  const vorher = useRef(0);
  useLayoutEffect(() => {
    const bereich = wurzel.current?.closest('main');
    if (!bereich || bereich.scrollTop === 0) return;
    vorher.current = bereich.scrollTop;
    bereich.scrollTop = 0;
  }, [wurzel]);
  return () => {
    const bereich = wurzel.current?.closest('main');
    const position = vorher.current;
    onZurueck();
    if (bereich && position > 0) requestAnimationFrame(() => requestAnimationFrame(() => (bereich.scrollTop = position)));
  };
}

/** Der Inhalt gleitet beim Wechsel von `stand` kurz herein, nicht beim ersten Zeigen. */
export function useHereingleiten(ref: RefObject<HTMLElement | null>, stand: unknown): void {
  const zuletzt = useRef(stand);
  useLayoutEffect(() => {
    if (zuletzt.current === stand) return;
    zuletzt.current = stand;
    spiel(ref.current, [{ opacity: 0, transform: 'translateX(18px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: WEICH });
  }, [ref, stand]);
}
