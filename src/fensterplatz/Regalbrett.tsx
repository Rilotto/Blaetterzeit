import { useFensterplatz } from '@/design/designwahl';
import { brettVerlauf } from '@/theme';

/**
 * Brett unter einem Cover im Raster der Übersichten (REQ-203). Es reicht je zur Hälfte in den Spaltenabstand, sodass eine
 * Reihe auf einem durchgehenden Brett steht; die Enden der Reihe rundet src/theme/stil.ts ab. Nur im Stil „Fensterplatz“.
 */
export default function Regalbrett({ abstand }: { abstand: string }) {
  if (!useFensterplatz()) return null;
  const rand = `calc(-0.5 * ${abstand} - 0.5px)`;
  return <div data-regalbrett="" aria-hidden="true" style={{ height: '9px', margin: `0 ${rand}`, background: brettVerlauf }} />;
}
