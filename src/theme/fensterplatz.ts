// Stil „Fensterplatz“ (REQ-198 bis REQ-202): eigene Farben je Tageszeit und die Farben der Fensterszenen.
// Farbwerte stehen nur in src/theme/; Szenen beziehen sie über `szenenFarbe()`.
//
// Zwei Wege zu den Farben:
//  - „eigene“ (Standard des Stils): Oberfläche und Himmel wechseln gemeinsam mit der Tageszeit.
//  - „palette“: Die Oberfläche folgt dem gewählten Farbdesign, der Himmel wechselt in Tönen dieser Palette.

import { farbdesigns, farbVariablen, farbVariablenAus, type FarbdesignId, type FarbrubrikId } from './farben';

/** Tageszeiten wie die des Grußes (REQ-101). */
export type Fensterzeit = 'morgen' | 'tag' | 'abend' | 'nacht';
export const FENSTERZEITEN: readonly Fensterzeit[] = ['morgen', 'tag', 'abend', 'nacht'];

/** Einstellung „Tageszeit“: automatisch nach der Uhr oder fest (REQ-199). */
export type FensterzeitWahl = 'auto' | Fensterzeit;
export const fensterzeitWahlen: readonly { id: FensterzeitWahl; name: string }[] = [
  { id: 'auto', name: 'Auto' },
  { id: 'morgen', name: 'Morgen' },
  { id: 'tag', name: 'Tag' },
  { id: 'abend', name: 'Abend' },
  { id: 'nacht', name: 'Nacht' },
];
export const istFensterzeitWahl = (w: unknown): w is FensterzeitWahl => fensterzeitWahlen.some((z) => z.id === w);

/** Einstellung „Farben“ des Stils: eigene Farben der Tageszeit oder das gewählte Farbdesign (REQ-200). */
export type FensterFarbwahl = 'eigene' | 'palette';
export const istFensterFarbwahl = (w: unknown): w is FensterFarbwahl => w === 'eigene' || w === 'palette';

export type SzenenFarbe =
  | 'himmel1' | 'himmel2' | 'himmel3' | 'himmel4' | 'himmel5' | 'himmel6'
  | 'huegel1' | 'huegel2' | 'huegel3'
  | 'rahmen' | 'rahmenkante' | 'dunkel' | 'holz' | 'holzkante'
  | 'gestirn' | 'krater' | 'wolke' | 'stern' | 'dampf'
  | 'himmelschrift' | 'himmelnebenschrift' | 'leiste'
  | 'haus' | 'hausoben' | 'hauswand' | 'hausglas' | 'hauszahl'
  | 'scheibeGelesen' | 'schein' | 'scheibeLeer' | 'scheibenrahmen' | 'kerze' | 'kerzeAus';

type Szene = Record<SzenenFarbe, string>;

/** Farben, die in jeder Tageszeit und Palette gleich bleiben (Kerze, Tasse, Pflanze). */
export const fensterFesteFarben = {
  flamme: '#E4694C',
  flammeInnen: '#FFDCC8',
  docht: '#4A3040',
  kerzenrand: '#7A4F62',
  wachs: '#DDB3AE',
  tasse: '#E8DDE0',
  tasseSchatten: '#C2B4C4',
  bankschrift: '#FFFFFF',
  busch: '#4E7A72',
  buchA: '#1C3B4A',
  buchB: '#8E4A5E',
} as const;

const variable = (f: SzenenFarbe): string => `--bz-fenster-${f}`;
/** CSS-Ausdruck einer Farbe der Fensterszenen. */
export const szenenFarbe = (f: SzenenFarbe): string => `var(${variable(f)})`;

/** Himmel der Tageszeit als CSS-Verlauf mit klaren Bändern (kleine Vorschauen). */
export const himmelVerlauf = `linear-gradient(to bottom, ${szenenFarbe('himmel1')} 0 20%, ${szenenFarbe('himmel2')} 20% 40%, ${szenenFarbe('himmel3')} 40% 56%, ${szenenFarbe('himmel4')} 56% 70%, ${szenenFarbe('himmel5')} 70% 84%, ${szenenFarbe('himmel6')} 84%)`;

/** Mischt zwei Farben (#RRGGBB); `t` = Anteil der zweiten. */
export function mischen(a: string, b: string, t: number): string {
  const teile = (c: string) => [1, 3, 5].map((i) => Number.parseInt(c.slice(i, i + 2), 16));
  const [x, y] = [teile(a), teile(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

interface Zeitfarben {
  dunkel: boolean;
  werte: Partial<Record<FarbrubrikId, string>>;
  szene: Szene;
}

/** Eigene Farben des Stils je Tageszeit (Konzept vom 2026-12-27). Standardwerte auf Zuruf. */
export const fensterplatzFarben: Record<Fensterzeit, Zeitfarben> = {
  morgen: {
    dunkel: false,
    werte: {
      hintergrund: '#F7EAE7', kartenflaeche: '#FFF8F5', primaer: '#96395A', sekundaer: '#EBD3D3', tertiaer: '#67516A',
      ghost: '#F1DFDD', ghostframe: '#DCC2C5', dunkelbraun: '#35263A', gold: '#D07F6C',
    },
    szene: {
      himmel1: '#C6CEE8', himmel2: '#D5D2E8', himmel3: '#E8D3E3', himmel4: '#F6CFD0', himmel5: '#F9C2B4', himmel6: '#FCDCC8',
      huegel1: '#C09DB6', huegel2: '#9A8CB0', huegel3: '#73749A',
      rahmen: '#FFFBF9', rahmenkante: '#DDBFC2', dunkel: '#4A3A58', holz: '#A06A76', holzkante: '#C6929A',
      gestirn: '#FFF6F0', krater: '#FFF6F0', wolke: '#FFFFFF', stern: '#FFFFFF00', dampf: '#8F7F98',
      himmelschrift: '#35263A', himmelnebenschrift: '#4E3B55', leiste: '#FFF8F5',
      haus: '#DB8A78', hausoben: '#9C3B60', hauswand: '#F3DEDC', hausglas: '#F9C9B4', hauszahl: '#35263A',
      scheibeGelesen: '#F6CFD0', schein: '#F59F8C', scheibeLeer: '#E3DCEB', scheibenrahmen: '#CFA6AF', kerze: '#FFFBF9', kerzeAus: '#B5A5BC',
    },
  },
  tag: {
    dunkel: false,
    werte: {
      hintergrund: '#E8EFF5', kartenflaeche: '#F9FBFD', primaer: '#963A56', sekundaer: '#CDDCE8', tertiaer: '#475A70',
      ghost: '#DAE5EE', ghostframe: '#B9CBD9', dunkelbraun: '#1D2C40', gold: '#D07F6C',
    },
    szene: {
      himmel1: '#93C2E0', himmel2: '#A5CDE6', himmel3: '#B9D9EC', himmel4: '#CEE5F1', himmel5: '#DDEDF5', himmel6: '#EAF4F8',
      huegel1: '#8DB3A4', huegel2: '#66978A', huegel3: '#477A73',
      rahmen: '#FFFFFF', rahmenkante: '#A7C0D2', dunkel: '#33475E', holz: '#946671', holzkante: '#BB8A92',
      gestirn: '#FFF7F1', krater: '#FFF7F1', wolke: '#FFFFFF', stern: '#FFFFFF00', dampf: '#FFFFFF',
      himmelschrift: '#1D2C40', himmelnebenschrift: '#2F4257', leiste: '#F9FBFD',
      haus: '#E2937F', hausoben: '#A23C62', hauswand: '#F4F1F2', hausglas: '#BFDCEB', hauszahl: '#1D2C40',
      scheibeGelesen: '#C3DDEC', schein: '#F6B3A2', scheibeLeer: '#D9E5ED', scheibenrahmen: '#A3BACB', kerze: '#FFFFFF', kerzeAus: '#9DB1C0',
    },
  },
  abend: {
    dunkel: true,
    werte: {
      hintergrund: '#232A45', kartenflaeche: '#2C3453', primaer: '#F3B899', sekundaer: '#39426A', tertiaer: '#BFC3D9',
      ghost: '#2E3657', ghostframe: '#46507A', dunkelbraun: '#F3ECE8', gold: '#C9628C',
    },
    szene: {
      himmel1: '#1F2750', himmel2: '#2E3565', himmel3: '#4A4379', himmel4: '#7B5284', himmel5: '#B96C86', himmel6: '#EBA08F',
      huegel1: '#5A4672', huegel2: '#333A63', huegel3: '#252B4C',
      rahmen: '#171D33', rahmenkante: '#39426A', dunkel: '#171D33', holz: '#7A4F5C', holzkante: '#A56F76',
      gestirn: '#FBE3D6', krater: '#FBE3D6', wolke: '#FFFFFF00', stern: '#F3ECE8', dampf: '#FBE3D6',
      himmelschrift: '#F3ECE8', himmelnebenschrift: '#DAD5E6', leiste: '#171D33',
      haus: '#F3B899', hausoben: '#B9507A', hauswand: '#39426A', hausglas: '#F3B899', hauszahl: '#FFF6F1',
      scheibeGelesen: '#46345F', schein: '#B4607C', scheibeLeer: '#1A2143', scheibenrahmen: '#4C5686', kerze: '#F6E6DF', kerzeAus: '#8C86A6',
    },
  },
  nacht: {
    dunkel: true,
    werte: {
      hintergrund: '#11152A', kartenflaeche: '#1A1F38', primaer: '#E0A08E', sekundaer: '#262C4C', tertiaer: '#A9AECA',
      ghost: '#1C213C', ghostframe: '#343B60', dunkelbraun: '#ECE8EF', gold: '#A85A7A',
    },
    szene: {
      himmel1: '#0D1230', himmel2: '#131A3D', himmel3: '#1A224B', himmel4: '#222B59', himmel5: '#2C3566', himmel6: '#364072',
      huegel1: '#20264A', huegel2: '#171D3B', huegel3: '#0F142C',
      rahmen: '#070A16', rahmenkante: '#2B325A', dunkel: '#070A16', holz: '#543B4C', holzkante: '#765463',
      gestirn: '#F4ECF0', krater: '#D3C6D2', wolke: '#FFFFFF00', stern: '#ECE8EF', dampf: '#C5C5DA',
      himmelschrift: '#ECE8EF', himmelnebenschrift: '#C5C5DA', leiste: '#0A0D1B',
      haus: '#D9937F', hausoben: '#8E3F62', hauswand: '#262D50', hausglas: '#EDAE93', hauszahl: '#ECE8EF',
      scheibeGelesen: '#2C2247', schein: '#9A4E66', scheibeLeer: '#0B0F22', scheibenrahmen: '#363E68', kerze: '#EBD9D6', kerzeAus: '#5C5C7E',
    },
  },
};

const WEISS = '#FFFFFF';
const SCHWARZ = '#000000';
const NACHTSCHWARZ = '#0B0B14';

/** Szenenfarben in Tönen eines Farbdesigns (REQ-200): Der Himmel wechselt, die Palette bleibt erkennbar. */
export function szeneAusPalette(design: FarbdesignId, zeit: Fensterzeit): Szene {
  const { werte: w, dunkel } = farbdesigns[design];
  // Kräftiger und lichter Ton der Palette; dunkle Farbdesigns haben sie vertauscht.
  const [tief, licht] = dunkel ? [w.sekundaer, w.primaer] : [w.primaer, w.sekundaer];
  const schatten = mischen(tief, NACHTSCHWARZ, 0.8);
  const hellerHimmel = zeit === 'morgen' || zeit === 'tag';
  const rotUeberBlau = Number.parseInt(licht.slice(1, 3), 16) - Number.parseInt(licht.slice(5, 7), 16);
  const warm = !dunkel && rotUeberBlau > 30;
  const verlauf = (a: string, b: string) => [0, 1, 2, 3, 4, 5].map((i) => mischen(a, b, i / 5));
  const roh =
    zeit === 'tag'
      ? warm
        ? verlauf(mischen(mischen(tief, licht, 0.68), WEISS, 0.2), mischen(licht, WEISS, 0.74))
        : verlauf(mischen(tief, WEISS, 0.6), mischen(licht, WEISS, 0.62))
      : zeit === 'morgen'
        ? verlauf(mischen(tief, WEISS, 0.7), mischen(licht, '#F8BFAE', 0.55))
        : zeit === 'abend'
          ? [
              mischen(tief, schatten, 0.72), mischen(tief, schatten, 0.48), mischen(tief, schatten, 0.2),
              mischen(tief, licht, 0.16), mischen(tief, licht, 0.38), mischen(tief, licht, 0.62),
            ]
          : [1, 0.9, 0.8, 0.68, 0.58, 0.48].map((t) => mischen(tief, schatten, t));
  const natur = fensterplatzFarben[zeit].szene;
  const anteil = zeit === 'nacht' ? 0.35 : warm && hellerHimmel ? 0 : 0.18;
  const himmel = roh.map((f, i) => mischen(f, natur[`himmel${i + 1}` as SzenenFarbe], anteil));
  const erde = dunkel ? w.sekundaer : w.tertiaer;
  const huegel = hellerHimmel ? [0.5, 0.3, 0.08].map((t) => mischen(erde, WEISS, t)) : [0.5, 0.72, 0.9].map((t) => mischen(tief, schatten, t));
  const holz = mischen(tief, '#80594C', 0.55);
  return {
    ...natur,
    himmel1: himmel[0], himmel2: himmel[1], himmel3: himmel[2], himmel4: himmel[3], himmel5: himmel[4], himmel6: himmel[5],
    huegel1: huegel[0], huegel2: huegel[1], huegel3: huegel[2],
    rahmen: dunkel ? mischen(w.hintergrund, SCHWARZ, 0.45) : w.kartenflaeche,
    rahmenkante: mischen(w.ghostframe, w.tertiaer, 0.15),
    dunkel: dunkel ? mischen(w.hintergrund, SCHWARZ, 0.5) : w.dunkelbraun,
    holz,
    holzkante: mischen(holz, WEISS, 0.24),
    // Schrift am Himmel richtet sich nach dem Himmel, nicht nach der Oberfläche.
    himmelschrift: hellerHimmel ? (dunkel ? w.hintergrund : w.dunkelbraun) : '#FFF6F0',
    himmelnebenschrift: hellerHimmel ? (dunkel ? w.hintergrund : mischen(w.tertiaer, w.dunkelbraun, 0.75)) : '#EBDDD6',
    leiste: dunkel ? mischen(w.hintergrund, SCHWARZ, 0.35) : w.kartenflaeche,
    haus: dunkel ? w.primaer : mischen(w.primaer, licht, 0.35),
    hausoben: dunkel ? mischen(w.sekundaer, w.primaer, 0.3) : mischen(w.primaer, SCHWARZ, 0.25),
    hauswand: hellerHimmel ? mischen(w.kartenflaeche, dunkel ? WEISS : w.sekundaer, 0.12) : mischen(schatten, licht, 0.18),
    hausglas: hellerHimmel ? mischen(licht, WEISS, 0.5) : '#F3B899',
    hauszahl: hellerHimmel ? (dunkel ? w.hintergrund : w.dunkelbraun) : '#FFF6F0',
    scheibeGelesen: dunkel ? mischen(tief, schatten, 0.35) : mischen(licht, WEISS, 0.35),
    schein: mischen(licht, '#E98A78', dunkel ? 0.35 : 0.6),
    scheibeLeer: dunkel ? mischen(w.hintergrund, SCHWARZ, 0.4) : w.ghost,
    scheibenrahmen: mischen(w.ghostframe, w.tertiaer, 0.28),
    kerze: dunkel ? '#F6E9E4' : WEISS,
    kerzeAus: mischen(w.ghostframe, w.tertiaer, 0.5),
  };
}

export interface FensterStand {
  farben: FensterFarbwahl;
  zeit: Fensterzeit;
}

/** Ist die Oberfläche dunkel (Schatten, Buchschatten)? */
export const fensterDunkel = (design: FarbdesignId, stand: FensterStand): boolean =>
  stand.farben === 'eigene' ? fensterplatzFarben[stand.zeit].dunkel : farbdesigns[design].dunkel;

/** Alle Farb-CSS-Variablen des Stils: Rubriken der Oberfläche und Farben der Szenen. */
export function fensterVariablen(design: FarbdesignId, stand: FensterStand): Record<string, string> {
  const eigene = fensterplatzFarben[stand.zeit];
  const basis =
    stand.farben === 'eigene'
      ? // Rubriken ohne eigenen Wert (Bewertungskriterien, Flammen) wie in „Pergament“ bzw. „Nachtwald“.
        farbVariablenAus({ ...farbdesigns[eigene.dunkel ? 'nachtlektuere' : 'klassisch'].werte, ...eigene.werte }, eigene.dunkel)
      : farbVariablen(design);
  const szene = stand.farben === 'eigene' ? eigene.szene : szeneAusPalette(design, stand.zeit);
  return { ...basis, ...Object.fromEntries(Object.entries(szene).map(([f, wert]) => [variable(f as SzenenFarbe), wert])) };
}
