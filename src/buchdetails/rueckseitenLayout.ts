// Zeilenumbruch und Messung des Textes „Worum geht es?“ auf der Rückseite (REQ-177). Buchdarstellung und 3D-Modell
// nutzen dasselbe Layout: Zeilen werden hier an Wortgrenzen gebildet (ohne Silbentrennung), nicht vom Browser.
import { useEffect, useMemo, useState } from 'react';
import { canvasVerfuegbar } from '@/bild/bildverarbeitung';
import { useDesign } from '@/design/designwahl';
import { absaetze } from '@/domain/buchtext';
import { SCHRIFT_MAX, SCHRIFT_MIN, textEinpassen, type EingepassterText } from '@/domain/rueckseitentext';
import { rueckseitenSchriftgroesse, schriften } from '@/theme';

/** Freier Rand der Fläche in px. */
export const TEXTRAND = { x: 10, y: 12 } as const;
/** Zeilenhöhe und zusätzlicher Abstand zwischen Absätzen als Faktor der Schriftgröße. */
export const ZEILENHOEHE = 1.35;
export const ABSATZABSTAND = 0.5;

/** Breite eines Textes in px bei der Schriftgröße `px`. */
export type Textmesser = (text: string, px: number) => number;

/** Zeile mit dem Zeichen, das im Text auf sie folgt (Leerzeichen, Umbruch oder nichts). */
export interface Zeile {
  text: string;
  danach: string;
}

/** Teilt ein Wort, das allein breiter als die Zeile ist, in passende Stücke. */
function wortTeilen(wort: string, breite: number, messen: (t: string) => number): string[] {
  const stuecke: string[] = [];
  let rest = '';
  for (const z of wort) {
    if (rest !== '' && messen(rest + z) > breite) {
      stuecke.push(rest);
      rest = z;
    } else rest += z;
  }
  return [...stuecke, rest];
}

/**
 * Bricht den Text auf die Breite um. `null`, wenn er höher als `hoehe` wird oder oberhalb der kleinsten Schrift ein
 * einzelnes Wort nicht in die Zeile passt (dann ist eine kleinere Schrift besser als ein zerteiltes Wort).
 */
export function umbrechen(text: string, px: number, breite: number, hoehe: number, messer: Textmesser): Zeile[][] | null {
  const messen = (t: string) => messer(t, px);
  const ergebnis: Zeile[][] = [];
  let zeilenzahl = 0;
  const zuHoch = () => (zeilenzahl * ZEILENHOEHE + ergebnis.length * ABSATZABSTAND) * px > hoehe + 0.01;
  for (const absatz of absaetze(text)) {
    const zeilen: Zeile[] = [];
    const ablegen = (t: string, danach: string) => {
      zeilen.push({ text: t, danach });
      zeilenzahl++;
    };
    for (const harte of absatz.split('\n')) {
      let zeile = '';
      for (const wort of harte.split(/\s+/).filter(Boolean)) {
        // Nach Binde- und Schrägstrichen im Wort darf umgebrochen werden.
        for (const [i, teil] of wort.split(/(?<=[^\s\-–—/][-–—/])(?=\S)/).entries()) {
          const trenner = i === 0 && zeile !== '' ? ' ' : '';
          if (messen(zeile + trenner + teil) <= breite) {
            zeile += trenner + teil;
            continue;
          }
          if (zeile !== '') ablegen(zeile, trenner);
          const stuecke = messen(teil) <= breite ? [teil] : wortTeilen(teil, breite, messen);
          if (stuecke.length > 1 && px > SCHRIFT_MIN) return null;
          for (const s of stuecke.slice(0, -1)) ablegen(s, '');
          zeile = stuecke[stuecke.length - 1];
          if (zuHoch()) return null;
        }
      }
      ablegen(zeile, '\n');
    }
    if (zuHoch()) return null;
    zeilen[zeilen.length - 1].danach = '';
    ergebnis.push(zeilen);
  }
  return ergebnis;
}

export interface Rueckseitenlayout extends EingepassterText {
  absaetze: Zeile[][];
  /** false: ohne Messung (kein Canvas), der Browser bricht selbst um. */
  gemessen: boolean;
  /** Schriftfolge und Vergrößerung durch die Schriftgröße des Geräts, für das Zeichnen auf ein Canvas. */
  folge: string;
  zoom: number;
}

/**
 * Größte passende Schrift und Zeilen für eine Fläche von `breite` × `hoehe` px; ohne Messer in der größten Schrift.
 * `zoom`: So viel größer als angegeben zeigt das Gerät Texte an; der Rand wächst nicht mit.
 */
export function rueckseitenLayout(text: string, breite: number, hoehe: number, messer?: Textmesser, zoom = 1): Omit<Rueckseitenlayout, 'folge' | 'zoom'> {
  if (!messer) {
    const zeilen = absaetze(text).map((a) => a.split('\n').map((t, i, alle) => ({ text: t, danach: i < alle.length - 1 ? '\n' : '' })));
    return { text, px: SCHRIFT_MAX, gekuerzt: false, absaetze: zeilen, gemessen: false };
  }
  const innen = [(breite - 2 * TEXTRAND.x) / zoom, (hoehe - 2 * TEXTRAND.y) / zoom] as const;
  const ergebnis = textEinpassen(text, (t, px) => umbrechen(t, px, ...innen, messer) !== null);
  // Passt nicht einmal ein Wort (winzige Fläche), wird es trotzdem gezeigt und am Rand abgeschnitten.
  return { ...ergebnis, absaetze: umbrechen(ergebnis.text, ergebnis.px, innen[0], Infinity, messer) ?? [], gemessen: true };
}

let kontext: CanvasRenderingContext2D | null | undefined;
function textmesser(folge: string): Textmesser | undefined {
  if (!canvasVerfuegbar()) return undefined;
  kontext ??= document.createElement('canvas').getContext('2d');
  const ctx = kontext;
  if (!ctx) return undefined;
  return (text, px) => {
    ctx.font = `${px}px ${folge}`;
    return ctx.measureText(text).width;
  };
}

/** Schriftgröße der Probe; groß, damit Rundung nicht auffällt. */
const PROBE_PX = 100;

/**
 * Vergrößerung von Texten in der WebView durch die Schriftgröße des Geräts, die ein Canvas nicht kennt: Breite einer
 * Probe im Dokument im Vergleich zum Canvas.
 */
function schriftzoom(folge: string): number {
  const messer = textmesser(folge);
  if (!messer) return 1;
  const probe = document.createElement('span');
  probe.textContent = 'Blätterzeit';
  Object.assign(probe.style, { position: 'absolute', visibility: 'hidden', whiteSpace: 'nowrap', fontWeight: '400', fontSize: rueckseitenSchriftgroesse(PROBE_PX), fontFamily: folge });
  document.body.appendChild(probe);
  const zoom = probe.getBoundingClientRect().width / messer(probe.textContent, PROBE_PX);
  probe.remove();
  // Kleine Abweichungen sind Rundung.
  return Number.isFinite(zoom) && zoom > 0 && Math.abs(zoom - 1) > 0.03 ? zoom : 1;
}

/** Zählt hoch, sobald die Schrift nachgeladen ist, damit neu gemessen wird. */
function useSchriftstand(folge: string, text: string): number {
  const [stand, setStand] = useState(0);
  useEffect(() => {
    const fonts = typeof document === 'undefined' ? undefined : document.fonts;
    if (!fonts?.load) return;
    let aktiv = true;
    const neu = () => {
      if (aktiv) setStand((n) => n + 1);
    };
    const angabe = `${SCHRIFT_MAX}px ${folge}`;
    if (!fonts.check(angabe, text)) void fonts.load(angabe, text).then(neu, () => undefined);
    fonts.addEventListener?.('loadingdone', neu);
    return () => {
      aktiv = false;
      fonts.removeEventListener?.('loadingdone', neu);
    };
  }, [folge, text]);
  return stand;
}

/** Layout des Textes in der gewählten Text-Schrift; neu bei geändertem Text, geänderter Fläche oder Schrift. */
export function useRueckseitenLayout(text: string, breite: number, hoehe: number): Rueckseitenlayout {
  const { folge } = schriften[useDesign().schriftText];
  const stand = useSchriftstand(folge, text);
  return useMemo(() => {
    const zoom = schriftzoom(folge);
    return { ...rueckseitenLayout(text, breite, hoehe, textmesser(folge), zoom), folge, zoom };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, breite, hoehe, folge, stand]);
}
