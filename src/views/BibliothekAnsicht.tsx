import ListenNavigation, { type ListenNavigationProps } from '@/listen/ListenNavigation';

/**
 * Listenübersicht „Bibliotheken“ ohne Buchbezug (REQ-097), also ohne Häkchen und ohne Feld „Band“. Seit REQ-131 ist sie
 * nicht mehr die Zielansicht des Menüpunkts „Bibliothek“ (das ist das Ausstellungsregal, src/bibliothek/BibliothekRegal).
 * Repositories in Tests ersetzbar.
 */
export default function BibliothekAnsicht(props: Omit<ListenNavigationProps, 'start' | 'onZurueck'>) {
  return <ListenNavigation start={{ art: 'uebersicht', listenArt: 'bibliothek' }} {...props} />;
}
