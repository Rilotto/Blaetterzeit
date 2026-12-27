import { szenenFarbe as f, type Fensterzeit } from '@/theme';

// Gemeinsame Zeichnungen der Fensterszenen (REQ-198). Alle Farben kommen aus src/theme/fensterplatz.ts.

const STERNE: readonly (readonly [number, number, number])[] = [
  [0.17, 0.32, 1.6], [0.25, 0.14, 1.4], [0.5, 0.06, 1.8], [0.73, 0.13, 1.4], [0.84, 0.31, 1.7], [0.64, 0.08, 1.2], [0.34, 0.09, 1.2],
];

/** Sterne auf einer Fläche der Größe b × h (nachts und abends sichtbar, tagsüber durchsichtig). */
export const Sterne = ({ b, h }: { b: number; h: number }) => (
  <g fill={f('stern')}>
    {STERNE.map(([x, y, r]) => (
      <circle key={`${x}-${y}`} cx={x * b} cy={y * h} r={r} />
    ))}
  </g>
);

/** Kleine Wolke (morgens und tagsüber sichtbar). */
export const Wolke = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <path fill={f('wolke')} opacity={0.85} transform={`translate(${x} ${y}) scale(${s})`} d="M0 18a9 9 0 0 1 5-17 14 14 0 0 1 26-3 11 11 0 0 1 17 9 6 6 0 0 1-1 11z" />
);

/** Sonne oder Mond; nachts mit Kratern. */
export const Gestirn = ({ x, y, r, zeit }: { x: number; y: number; r: number; zeit: Fensterzeit }) => (
  <g data-gestirn={zeit === 'nacht' || zeit === 'abend' ? 'mond' : 'sonne'}>
    <circle cx={x} cy={y} r={r} fill={f('gestirn')} />
    {zeit === 'nacht' ? (
      <g fill={f('krater')}>
        <circle cx={x - r * 0.32} cy={y - r * 0.24} r={r * 0.2} />
        <circle cx={x + r * 0.32} cy={y + r * 0.24} r={r * 0.26} />
        <circle cx={x + r * 0.16} cy={y - r * 0.48} r={r * 0.12} />
      </g>
    ) : null}
  </g>
);

/** Himmel in sechs weichen Bändern; `kanten` = Oberkanten der Bänder 2 bis 6. */
export const Himmelsbaender = ({ b, h, kanten }: { b: number; h: number; kanten: readonly number[] }) => (
  <>
    <rect width={b} height={h} fill={f('himmel1')} />
    {kanten.map((y, i) => (
      <path
        key={y}
        fill={f(`himmel${Math.min(6, i + 2)}` as 'himmel2')}
        d={`M0 ${y}C${b * 0.22} ${y - 20} ${b * 0.36} ${y + 18} ${b * 0.58} ${y - 2}S${b * 0.87} ${y - 10} ${b} ${y + 4}V${h}H0Z`}
      />
    ))}
  </>
);
