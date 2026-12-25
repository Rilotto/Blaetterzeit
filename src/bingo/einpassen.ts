// Schriftgröße je Bingofeld (REQ-181): größte Schrift, bei der Gestaltung und Text ganz ins Feld passen. Gemessen wird im
// Dokument, weil nur der Browser die Silbentrennung (REQ-111) kennt; alle Felder gemeinsam, damit je Stufe nur einmal
// umbrochen wird.
import { useLayoutEffect, type RefObject } from 'react';
import { bingoSchriftgroesse } from '@/theme';

/** Größte Schrift als Anteil der Feldbreite (Vorschau: 9,5 px bei 61 px) und absolut in px. */
const ANTEIL_MAX = 0.155;
const PX_MAX = 16;
/** Faktor von Stufe zu Stufe und Anzahl der Stufen (kleinste ≈ 37 % der größten). */
const STUFE = 0.92;
const STUFEN = 13;

const laeuftUeber = (inhalt: HTMLElement): boolean =>
  inhalt.scrollHeight > inhalt.clientHeight || Array.from(inhalt.children).some((k) => k.scrollWidth > k.clientWidth && k.clientWidth > 0);

/** Passt alle Elemente `data-bingo-inhalt` unter `wurzel` ein; ohne Layout (Testumgebung) bleibt die Standardgröße. */
export function einpassen(wurzel: HTMLElement): void {
  let offen = Array.from(wurzel.querySelectorAll<HTMLElement>('[data-bingo-inhalt]'))
    .map((inhalt) => ({ inhalt, px: Math.min(PX_MAX, inhalt.clientWidth * ANTEIL_MAX) }))
    .filter((f) => f.px > 0);
  // Erst ohne Notumbruch: eine kleinere Schrift ist besser als ein ohne Trennstrich zerteiltes Wort.
  for (const f of offen) f.inhalt.style.overflowWrap = 'normal';
  for (let stufe = 0; stufe < STUFEN && offen.length > 0; stufe++) {
    for (const f of offen) f.inhalt.style.fontSize = bingoSchriftgroesse(Math.round(f.px * STUFE ** stufe * 10) / 10);
    offen = offen.filter((f) => laeuftUeber(f.inhalt));
  }
  for (const f of offen) f.inhalt.style.overflowWrap = 'break-word';
}

/** Hält die Felder unter `ref` passend: bei geändertem Inhalt (`stand`), anderer Breite und nachgeladener Schrift. */
export function useEinpassen(ref: RefObject<HTMLElement | null>, stand: unknown): void {
  useLayoutEffect(() => {
    if (ref.current) einpassen(ref.current);
  }, [ref, stand]);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const neu = () => einpassen(el);
    let breite = el.clientWidth;
    const beobachter =
      typeof ResizeObserver === 'undefined'
        ? undefined
        : new ResizeObserver(() => {
            if (el.clientWidth === breite) return;
            breite = el.clientWidth;
            neu();
          });
    beobachter?.observe(el);
    const fonts = document.fonts as FontFaceSet | undefined;
    fonts?.addEventListener?.('loadingdone', neu);
    return () => {
      beobachter?.disconnect();
      fonts?.removeEventListener?.('loadingdone', neu);
    };
  }, [ref]);
}
