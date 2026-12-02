// Zentrale Werte des Ausstellungsregals (REQ-131, REQ-135, REQ-136, REQ-139). Werte auf Zuruf änderbar.
export { STANDARD_BRETTABSTAND_CM } from '@/domain/regal';

/** Maßstab: 1 cm entspricht 5,9 dp (REQ-131, REQ-136 AK-6). */
export const MASSSTAB_DP_JE_CM = 5.9;
/** Rand links und rechts neben dem Brett in dp (REQ-131, Auslegung). */
export const BRETT_RAND_DP = 16;
/** Luftspalt: 10 % des Brettabstands, mindestens 1,5 cm (REQ-136). */
export const LUFTSPALT_ANTEIL = 0.1;
export const MIN_LUFTSPALT_CM = 1.5;
/** Regler „Brettabstand“ (REQ-139, Auslegung). */
export const BRETTABSTAND_MIN_CM = 15;
export const BRETTABSTAND_MAX_CM = 45;
export const BRETTABSTAND_SCHRITT_CM = 0.5;
/** Haltedauer zum Greifen (REQ-135, REQ-137; Auslegung). */
export const HALTEDAUER_MS = 400;
/** Zielpunkt-Versatz: Der Zielpunkt liegt so viele dp senkrecht oberhalb des Fingers (REQ-135, Auslegung 64 dp). */
export const ZIELPUNKT_VERSATZ_DP = 64;
/** Bewegung, ab der ein Druck kein Tipp bzw. kein Halten mehr ist (px). */
export const TIPP_TOLERANZ_PX = 8;
/** Randzone für Auto-Scroll in dp (REQ-135, Auslegung) und Schrittweite je Takt. */
export const AUTOSCROLL_RAND_DP = 48;
export const AUTOSCROLL_SCHRITT_PX = 8;
export const AUTOSCROLL_TAKT_MS = 16;
/** Einblenddauer eines Hinweises (REQ-136, Auslegung ~2 s). */
export const HINWEIS_MS = 2000;
/** Dicke eines Bretts in dp (Oberkante + Körper wie im Jahresziel-Regal). */
export const BRETT_DICKE_DP = 9;
/** Rechenungenauigkeit beim Vergleich von cm-Werten. */
export const EPS = 1e-6;
/** Positionen gelten als gleich, wenn sie weniger als 0,01 cm auseinanderliegen (REQ-134 AK-9). */
export const POSITION_TOLERANZ_CM = 0.01;

/** Luftspalt in cm für einen Brettabstand (REQ-136). */
export const luftspaltCm = (brettabstandCm: number): number => Math.max(MIN_LUFTSPALT_CM, LUFTSPALT_ANTEIL * brettabstandCm);
/** Höhengrenze = Brettabstand − Luftspalt (REQ-136). 30 → 27,0; 12 → 10,5. */
export const hoehengrenzeCm = (brettabstandCm: number): number => brettabstandCm - luftspaltCm(brettabstandCm);
/** cm → dp. */
export const dp = (cm: number): number => cm * MASSSTAB_DP_JE_CM;
/** Brettbreite in cm aus der Bildschirmbreite in dp (REQ-131 AK-5: 412 → 64,4 cm). */
export const brettbreiteCm = (bildschirmbreiteDp: number): number =>
  Math.max(0, bildschirmbreiteDp - 2 * BRETT_RAND_DP) / MASSSTAB_DP_JE_CM;

/** Mindestauflage eines aufliegenden Buches: Anteil seiner sichtbaren Breite (REQ-140). */
export const MIN_AUFLAGE = 0.75;
/** Lineal (REQ-142): Wertebereich, Schrittweite und Maßstab der Skala in px je cm (Prototyp `RPX`). */
export const LINEAL_MIN_CM = 0.1;
export const LINEAL_MAX_CM = 60;
export const LINEAL_SCHRITT_CM = 0.1;
export const LINEAL_PX_JE_CM = 110;
/** Sichtbarer Ausschnitt der Skala links und rechts vom Wert in cm. */
export const LINEAL_SICHT_CM = 2.5;

/** Hinweistexte wörtlich nach B4-8 (REQ-133, REQ-134, REQ-136, REQ-137, REQ-139 bis REQ-144). */
export const HINWEISE = {
  rand: 'Das Buch passt hier nicht aufs Brett',
  hoehe: 'Regalabstand für dieses Buch zu gering',
  auflage: 'Das Buch liegt hier nicht sicher auf',
  platz: 'Auf diesem Brett ist nicht genug Platz',
  umsortieren: 'So lässt sich der Stapel nicht umsortieren',
  masse: 'Mit diesen Maßen passt das Buch hier nicht',
  fixiert: 'Dieses Buch ist fixiert',
  gesperrt: 'Dieses Brett ist gesperrt',
  schon: 'Dieses Buch steht schon in dieser Bibliothek',
  min: 'Kleiner geht nicht – das höchste Buch braucht den Platz',
  nichtUmgesetzt: 'Diese Funktion ist noch nicht umgesetzt',
} as const;
export type HinweisSchluessel = keyof typeof HINWEISE;

export const VERWERFEN_FRAGE = 'Änderungen verwerfen?';
export const MEINE_BIBLIOTHEK = 'Meine Bibliothek';
export const NEUE_BIBLIOTHEK = 'Neue Bibliothek';

/** „1 Buch“, „<n> Bücher“ (wie REQ-036). */
export const buecherAnzahlText = (n: number): string => (n === 1 ? '1 Buch' : `${n} Bücher`);
/** Wert in cm mit einer Nachkommastelle und Komma, z. B. „30,0 cm“ (REQ-139). */
export const cmText = (cm: number): string => `${cm.toFixed(1).replace('.', ',')} cm`;
