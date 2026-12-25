// Schriftgröße je Bingofeld (REQ-181): größte Schrift, bei der Gestaltung und Text ganz ins Feld passen. Gemessen wird im
// Dokument, weil nur der Browser die Silbentrennung (REQ-111) kennt; alle Felder gemeinsam, damit je Stufe nur einmal
// umbrochen wird.
import { useLayoutEffect, type RefObject } from 'react';
import { bingoSchriftgroesse } from '@/theme';

/** Größte Schrift als Anteil der Feldbreite (9,5 px bei 5 × 5 auf 412 px Breite) und absolut in px. */
const ANTEIL_MAX = 0.143;
const PX_MAX = 16;
/** Bis zu dieser Größe schrumpft die Schrift lieber, als ein Wort zu trennen. */
const PX_OHNE_TRENNUNG = 8;
/** Faktor von Stufe zu Stufe und Anzahl der Stufen (kleinste ≈ 37 % der größten). */
const STUFE = 0.92;
const STUFEN = 13;

/** Inhalt samt Innenabstand oben und unten zu hoch oder ein Wort zu breit? Mittig gesetzter Inhalt ragt auch nach oben. */
function laeuftUeber(inhalt: HTMLElement, oben: number, unten: number): boolean {
  const kinder = Array.from(inhalt.children) as HTMLElement[];
  const [erstes, letztes] = [kinder[0], kinder.at(-1)];
  if (!erstes || !letztes) return false;
  // 1 px Spielraum, weil offsetTop und offsetHeight runden.
  if (erstes.offsetTop < oben - 1 || letztes.offsetTop + letztes.offsetHeight > inhalt.clientHeight - unten + 1) return true;
  return kinder.some((k) => k.scrollWidth > k.clientWidth && k.clientWidth > 0);
}

// Silbentrennung bleibt eingeschaltet (REQ-111). Solange die Schrift groß genug bleibt, gilt sie nur für Wörter ab dieser
// Länge, also praktisch keines: Ein Wort, das nicht mehr in die Zeile passt, rückt ganz in die nächste.
const TRENNEN_AB = 'hyphenate-limit-chars';
const NUR_NOTFALLS = '41';

/** Passt alle Elemente `data-bingo-inhalt` unter `wurzel` ein; ohne Layout (Testumgebung) bleibt die Standardgröße. */
export function einpassen(wurzel: HTMLElement): void {
  let offen = Array.from(wurzel.querySelectorAll<HTMLElement>('[data-bingo-inhalt]'))
    .filter((inhalt) => inhalt.clientWidth > 0)
    .map((inhalt) => {
      const { paddingTop, paddingBottom } = getComputedStyle(inhalt);
      return { inhalt, max: Math.min(PX_MAX, inhalt.clientWidth * ANTEIL_MAX), oben: parseFloat(paddingTop) || 0, unten: parseFloat(paddingBottom) || 0 };
    });
  /** Verkleinert alle offenen Felder stufenweise, bis sie passen oder `mindestens` unterschritten wäre. */
  const verkleinern = (mindestens: number) => {
    for (let stufe = 0; stufe < STUFEN && offen.length > 0; stufe++) {
      const px = (max: number) => Math.round(max * STUFE ** stufe * 10) / 10;
      const dran = offen.filter((f) => px(f.max) >= mindestens);
      for (const f of dran) f.inhalt.style.fontSize = bingoSchriftgroesse(px(f.max));
      const passend = new Set(dran.filter((f) => !laeuftUeber(f.inhalt, f.oben, f.unten)));
      offen = offen.filter((f) => !passend.has(f));
    }
  };
  // Erst ohne Notumbruch: eine kleinere Schrift ist besser als ein ohne Trennstrich zerteiltes Wort.
  for (const f of offen) {
    f.inhalt.style.overflowWrap = 'normal';
    f.inhalt.style.setProperty(TRENNEN_AB, NUR_NOTFALLS);
  }
  verkleinern(PX_OHNE_TRENNUNG);
  for (const f of offen) f.inhalt.style.removeProperty(TRENNEN_AB);
  verkleinern(0);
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
