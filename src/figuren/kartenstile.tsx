import type { ComponentType, CSSProperties } from 'react';
import type { Kartenstil } from '@/domain/figuren';
import { kartenFarben } from '@/theme';
import Filmplakat from './stile/Filmplakat';
import type { KartenStilProps } from './stile/gemeinsam';
import Reisetagebuch from './stile/Reisetagebuch';
import Sammelkarte from './stile/Sammelkarte';

export interface KartenStilBaustein {
  Inhalt: ComponentType<KartenStilProps>;
  /** Gestaltung der Blattfläche. */
  flaeche: { backgroundColor: string; backgroundImage?: string };
  /** Texte stehen direkt auf der Blattfläche, sonst auf einer eigenen Fläche des Stils. */
  aufFlaeche: boolean;
  /** Der Inhalt füllt das ganze Blatt bis unter den Kopf. */
  randlos: boolean;
  /** Farbe von Ziehgriff, Stift, „✕“ und leerem Herz. */
  symbolfarbe: string;
  /** Farbe des gefüllten Herzens im Kopf; `null`: Der Stil zeigt das Herz selbst; ohne Angabe Akzent. */
  herzfarbe?: string | null;
}

/** Gestaltung je Kartenstil (REQ-195). */
export const KARTENSTIL_BAUSTEINE: Record<Kartenstil, KartenStilBaustein> = {
  reisetagebuch: {
    Inhalt: Reisetagebuch,
    flaeche: { backgroundColor: kartenFarben.reisetagebuch.grund, backgroundImage: kartenFarben.reisetagebuch.papier },
    aufFlaeche: true,
    randlos: false,
    symbolfarbe: kartenFarben.reisetagebuch.nebentext,
  },
  filmplakat: {
    Inhalt: Filmplakat,
    flaeche: { backgroundColor: kartenFarben.filmplakat.grund },
    aufFlaeche: true,
    randlos: true,
    symbolfarbe: kartenFarben.filmplakat.text,
    herzfarbe: kartenFarben.filmplakat.text,
  },
  sammelkarte: {
    Inhalt: Sammelkarte,
    flaeche: { backgroundColor: kartenFarben.sammelkarte.grund, backgroundImage: kartenFarben.sammelkarte.wand },
    aufFlaeche: false,
    randlos: false,
    symbolfarbe: kartenFarben.sammelkarte.symbol,
    herzfarbe: null,
  },
};

/** Inhalt läuft oben weich unter den Kopf. */
const auslauf = 'linear-gradient(to bottom, transparent, black 16px)';
export const inhaltStil = (randlos: boolean, goldrand: number): CSSProperties =>
  randlos
    ? { position: 'absolute', inset: `${goldrand}px`, zIndex: 0, margin: 0, padding: 0, borderRadius: `${28 - goldrand}px ${28 - goldrand}px 0 0` }
    : { zIndex: 0, marginTop: 0, paddingTop: '12px', maskImage: auslauf, WebkitMaskImage: auslauf };
