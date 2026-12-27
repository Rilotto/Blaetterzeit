import { szenenFarbe as f, type Fensterzeit } from '@/theme';
import { Gestirn, Himmelsbaender, Sterne, Wolke } from './Himmel';

const GESTIRN: Record<Fensterzeit, readonly [number, number, number]> = { morgen: [270, 610, 28], tag: [326, 150, 22], abend: [326, 200, 24], nacht: [326, 170, 24] };

/** Wand „Fensterhimmel“ der Bibliothek (REQ-198): großes Fenster hinter dem Regal, steht beim Scrollen still. */
export default function Himmelwand({ zeit }: { zeit: Fensterzeit }) {
  const [x, y, r] = GESTIRN[zeit];
  return (
    <svg data-himmelwand={zeit} aria-hidden="true" viewBox="0 0 412 812" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }}>
      <Himmelsbaender b={412} h={812} kanten={[250, 372, 474, 566, 640]} />
      <Sterne b={412} h={520} />
      <Wolke x={236} y={196} s={0.8} />
      <Wolke x={70} y={176} s={0.6} />
      <Wolke x={260} y={352} s={0.9} />
      <Gestirn x={x} y={y} r={r} zeit={zeit} />
      <path fill={f('huegel1')} d="M0 742C80 700 150 716 230 730S350 700 412 716V812H0Z" />
      <path fill={f('huegel2')} d="M0 780C100 750 260 780 412 756V812H0Z" />
      <path stroke={f('rahmen')} strokeWidth={7} d="M206 0V812" />
      <path stroke={f('rahmenkante')} strokeWidth={1.5} d="M203 0V812" />
    </svg>
  );
}
