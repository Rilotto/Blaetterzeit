// Einpassen des Textes „Worum geht es?“ auf die Rückseite des Buches (REQ-177). Reine Logik, die Messung wird übergeben.

/** Größte und kleinste Schrift in px und Schrittweite dazwischen. */
export const SCHRIFT_MAX = 14;
export const SCHRIFT_MIN = 9;
export const SCHRIFT_SCHRITT = 0.5;
/** Ende eines gekürzten Textes. */
export const KUERZUNG = ' ...';

export interface EingepassterText {
  text: string;
  px: number;
  gekuerzt: boolean;
}

/**
 * Größte Schrift, bei der der ganze Text passt. Passt er auch bei {@link SCHRIFT_MIN} nicht, wird er nach dem letzten
 * noch passenden Wort gekürzt und endet mit {@link KUERZUNG} (mindestens ein Wort bleibt).
 */
export function textEinpassen(text: string, passt: (text: string, px: number) => boolean): EingepassterText {
  for (let px = SCHRIFT_MAX; px >= SCHRIFT_MIN; px -= SCHRIFT_SCHRITT) {
    if (passt(text, px)) return { text, px, gekuerzt: false };
  }
  const wortenden = [...text.matchAll(/\S+/g)].map((m) => m.index + m[0].length);
  const gekuerzt = (woerter: number) => text.slice(0, wortenden[woerter - 1] ?? 0) + KUERZUNG;
  let passend = 1;
  let zuViele = Math.max(wortenden.length, 2);
  while (zuViele - passend > 1) {
    const mitte = (passend + zuViele) >> 1;
    if (passt(gekuerzt(mitte), SCHRIFT_MIN)) passend = mitte;
    else zuViele = mitte;
  }
  return { text: gekuerzt(passend), px: SCHRIFT_MIN, gekuerzt: true };
}
