import type { ComponentType } from 'react';
import type { MenuePunktId, NavigationsZiel } from '@/navigation/menu';
import BibliothekRegal, { type NavigationsWaechter } from '@/bibliothek/BibliothekRegal';
import BuecherAnsicht from './BuecherAnsicht';
import ProfilAnsicht from './ProfilAnsicht';
import StatistikAnsicht from './StatistikAnsicht';
import StartAnsicht from '@/start/StartAnsicht';

/** Gemeinsame Props aller Zielansichten der Hauptnavigation. */
export interface AnsichtProps {
  /** Wechselt den Menüpunkt (z. B. Startseite „Diese Woche“ → „Statistik“, REQ-103). */
  navigieren?: (id: MenuePunktId, ziel?: NavigationsZiel) => void;
  /** Wohin innerhalb der Ansicht, wenn eine andere Ansicht hierher geführt hat. */
  ziel?: NavigationsZiel;
  /** Registriert einen Wächter für die Hauptnavigation, z. B. Rückfrage im Editor der Bibliothek (REQ-134 AK-8). */
  navigationAbfangen?: (w: NavigationsWaechter | null) => void;
}

/** Ansichten ohne Navigationswunsch ignorieren `navigieren` (alle ihre Props sind optional). */
const ohneNavigation = (ansicht: ComponentType): ComponentType<AnsichtProps> => ansicht as ComponentType<AnsichtProps>;

/**
 * Zuordnung Menüpunkt -> Ansicht. Bekommt ein Menüpunkt später eine eigene
 * Ansicht, wird nur hier der Platzhalter ersetzt.
 */
export const ansichten: Record<MenuePunktId, ComponentType<AnsichtProps>> = {
  // Startseite statt „under construction :)“ (REQ-101).
  start: StartAnsicht,
  buecher: BuecherAnsicht,
  // Ausstellungsregal statt Listenübersicht „Bibliotheken“ (REQ-131; REQ-097 angepasst).
  bibliothek: BibliothekRegal,
  statistik: ohneNavigation(StatistikAnsicht),
  profil: ohneNavigation(ProfilAnsicht),
};
