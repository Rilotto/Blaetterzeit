import type { FlammenZustand } from '@/domain/fortschritt';
import { fensterFesteFarben as fest, szenenFarbe as f } from '@/theme';

/** Flamme mit dem Docht unten bei (0, 0); etwa 13 × 19 groß. */
const Flammenform = ({ matt = false }: { matt?: boolean }) => (
  <g opacity={matt ? 0.45 : 1}>
    <path fill={matt ? f('kerzeAus') : fest.flamme} d="M0 0C-6 0-7-6-4.5-10-3-12-1-14 0-19 3-14 7-10 6-5 5.5-2 3 0 0 0Z" />
    {matt ? null : <path fill={fest.flammeInnen} d="M0-1C-3-1-3.5-5-1.5-7.500-.5-9 .3-10 .6-12 2.5-8 4-6 3-3 2.5-1.5 1.5-1 0-1Z" />}
  </g>
);

/** Brennende Kerze vor dem Cover eines Lesetags (REQ-201). */
export const KerzeBrennt = () => (
  <svg aria-hidden="true" data-kerze="an" viewBox="0 0 17 49" style={{ display: 'block', width: '100%', height: '100%', overflow: 'visible' }}>
    <path fill={f('kerze')} stroke={fest.kerzenrand} d="M3 49V27q0-1.500 1.500-1.500h8q1.500 0 1.500 1.500V49Z" />
    <path fill={fest.wachs} d="M3.500 27h10v3q-1.500 5-3 .5-1.500 6-3.500.5-1.500 2-3.500-.5z" />
    <path stroke={fest.docht} strokeWidth={1.4} d="M8.500 26v-4" />
    <g transform="translate(8.500 24) scale(1.25)">
      <Flammenform />
    </g>
  </svg>
);

/** Kleine, nicht brennende Kerze an Tagen ohne Lesen (REQ-201). */
export const KerzeAus = () => (
  <svg aria-hidden="true" data-kerze="aus" viewBox="0 0 10 18" style={{ display: 'block', width: '100%', height: '100%' }}>
    <path fill={f('kerzeAus')} d="M0 18V5h10v13Z" />
    <path stroke={f('kerzeAus')} strokeWidth={1.5} d="M5 5V0" />
  </svg>
);

/** Kerze der Serie neben „Diese Woche“ und „Serie“; Zustand wie die Flamme (REQ-108). */
export const SerienKerze = ({ zustand }: { zustand: FlammenZustand }) => (
  <svg aria-hidden="true" data-serienkerze={zustand} width={14} height={28} viewBox="0 0 16 32" style={{ display: 'block', flex: '0 0 auto', overflow: 'visible' }}>
    <path fill={f('kerze')} stroke={f('scheibenrahmen')} d="M3 32V21h10v11Z" />
    <path stroke={fest.docht} strokeWidth={1.4} d="M8 21v-3" />
    {zustand === 'inaktiv' ? null : (
      <g transform="translate(8 20)">
        <Flammenform matt={zustand === 'ausgegraut'} />
      </g>
    )}
  </svg>
);
