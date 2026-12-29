import { useElixier, useFensterplatz } from '@/design/designwahl';
import { brettVerlauf, elixierBilder } from '@/theme';

/**
 * Brett unter einem Cover im Raster der Übersichten (REQ-203). Es reicht je zur Hälfte in den Spaltenabstand, sodass eine
 * Reihe auf einem durchgehenden Brett steht; die Enden der Reihe rundet src/theme/stil.ts ab. In den Stilen „Fensterplatz“ und
 * „Elixier“ (REQ-206).
 */
export default function Regalbrett({ abstand }: { abstand: string }) {
  const elixier = useElixier();
  if (!useFensterplatz() && !elixier) return null;
  const rand = `calc(-0.5 * ${abstand} - 0.5px)`;
  if (elixier) return <div data-regalbrett="" aria-hidden="true" style={{ position: 'relative', zIndex: -1, height: '22px', margin: `-7px ${rand} 0`, background: `url("${elixierBilder.brett1}") center / 400px 100%` }} />;
  return <div data-regalbrett="" aria-hidden="true" style={{ height: '9px', margin: `0 ${rand}`, background: brettVerlauf }} />;
}
