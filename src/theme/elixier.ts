// Stil „Elixier“ (REQ-204 bis REQ-208): Farben und Bilder der Alchemistennische.
// Farbwerte stehen nur in src/theme/. Die Bilder sind eigene Renderings aus freien Scans (CC0, Poly Haven und ambientCG),
// Herkunft: public/lizenzen/Elixier-Bilder.txt.
//
// Der Stil hat eine feste, dunkle Farbwelt: Die gerenderten Szenen passen nur zu ihr. Das gewählte Farbdesign bleibt
// gespeichert und gilt wieder, sobald ein anderer Stil aktiv ist.
import brett1 from '@/assets/elixier/brett-1.webp';
import brett2 from '@/assets/elixier/brett-2.webp';
import details from '@/assets/elixier/details.webp';
import efeuLinks from '@/assets/elixier/efeu-links.webp';
import efeuRechts from '@/assets/elixier/efeu-rechts.webp';
import exlibris from '@/assets/elixier/exlibris.webp';
import flakon1 from '@/assets/elixier/flakon-1.webp';
import flakon2 from '@/assets/elixier/flakon-2.webp';
import girlande from '@/assets/elixier/girlande.webp';
import glocke1 from '@/assets/elixier/glocke-1.webp';
import glocke2 from '@/assets/elixier/glocke-2.webp';
import glocke3 from '@/assets/elixier/glocke-3.webp';
import kastenOben from '@/assets/elixier/kasten-oben.webp';
import kastenReihe from '@/assets/elixier/kasten-reihe.webp';
import kastenUnten from '@/assets/elixier/kasten-unten.webp';
import kopf from '@/assets/elixier/kopf.webp';
import pergament from '@/assets/elixier/pergament.webp';
import reihe1 from '@/assets/elixier/reihe-1.webp';
import reihe2 from '@/assets/elixier/reihe-2.webp';
import rueckenPetrol from '@/assets/elixier/ruecken-petrol.webp';
import rueckenViolett from '@/assets/elixier/ruecken-violett.webp';
import runenkreis from '@/assets/elixier/runenkreis.webp';
import schild from '@/assets/elixier/schild.webp';
import schildBreit from '@/assets/elixier/schild-breit.webp';
import schublade from '@/assets/elixier/schublade.webp';
import start from '@/assets/elixier/start.webp';
import wand from '@/assets/elixier/wand.webp';
import { farbdesigns, farbVariablenAus, type FarbrubrikId } from './farben';

export const elixierBilder = {
  brett1, brett2, details, efeuLinks, efeuRechts, exlibris, flakon1, flakon2, girlande, glocke1, glocke2, glocke3,
  kastenOben, kastenReihe, kastenUnten, kopf, pergament, reihe1, reihe2, rueckenPetrol, rueckenViolett, runenkreis,
  schild, schildBreit, schublade, start, wand,
} as const;

/** Farben der Oberfläche; Rubriken ohne eigenen Wert (Bewertungskriterien, Flammen) wie in „Nachtwald“. */
export const elixierWerte: Partial<Record<FarbrubrikId, string>> = {
  hintergrund: '#140D13',
  kartenflaeche: '#1D1318',
  primaer: '#F2C77E',
  sekundaer: '#5A4129',
  tertiaer: '#D9C8E6',
  ghost: '#1B1217',
  ghostframe: '#5A4129',
  dunkelbraun: '#F8EBD3',
  gold: '#E0A84E',
};

/** Farben der Szenen: Tinte auf Pergament, Gravur im Messing, Licht hinter Büchern. */
export const elixierFarben = {
  tinte: '#2B1708',
  tinteLinie: '#4A2A1473',
  tinteFlaeche: '#4A2A141F',
  gravurSchatten: '0 1px 0 #FFE9BC99',
  leder: '#4A3060',
  lederschrift: '#F2C77E',
  goldlinie: '#B98545',
  knopf: '#3E2616',
  flaeche: '#160D12C2',
  flaecheDicht: '#1A1116F7',
  holzschrift: '#FFE3A6',
  holzschriftLeise: '#C9B099',
  textschatten: '0 1px 2px #080408F2, 0 0 10px #080408E0, 0 0 24px #080408B3',
  lichtGold: '#FFA63C',
  lichtViolett: '#A468FF',
  sessions: '#7450A6',
  beendet: '#2F8590',
  schleier: '#0C070E',
} as const;

/** Verlauf der Schreibschrift (Goldfolie). */
export const goldfolie = 'linear-gradient(176deg, #FFF3CF 18%, #F0C274 52%, #C98A3C 82%)';

/** Weicher Übergang einer Szene in die Mauer (Anteile der Höhe). */
export const szenenMaske = (oben: string, unten: string): string => `linear-gradient(transparent, #000 ${oben}, #000 calc(100% - ${unten}), transparent)`;

/** Leuchtender Rand um das Cover eines Lesetags. */
export const coverschein = (farbe: string): string => `0 0 0 1px ${farbe}, 0 0 7px 2px ${farbe}, 0 0 16px 4px color-mix(in srgb, ${farbe} 55%, transparent)`;

/** Lichtschein hinter einem Cover. */
export const buchschein = (farbe: string): string => `radial-gradient(closest-side, color-mix(in srgb, ${farbe} 78%, transparent), color-mix(in srgb, ${farbe} 26%, transparent) 62%, transparent)`;

/** Farb-CSS-Variablen des Stils. */
export const elixierVariablen = (): Record<string, string> => farbVariablenAus({ ...farbdesigns.nachtlektuere.werte, ...elixierWerte }, true);
