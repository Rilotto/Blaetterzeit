import { bildschirmrand, fensterFesteFarben as fest, schriftgroesse, szenenFarbe as f, ueberschriftSchrift, type Fensterzeit } from '@/theme';
import { STATUSLEISTE } from './Himmelskopf';
import { Gestirn, Himmelsbaender, Sterne, Wolke } from './Himmel';

/** Kopf des Profils im Stil „Fensterplatz“ (REQ-198): das eigene Fenster von außen. Abends und nachts brennt Licht. */
export default function HausSzene({ zeit, name }: { zeit: Fensterzeit; name?: string }) {
  return (
    <header data-profil-haus={zeit} style={{ marginTop: `calc(-1 * ${STATUSLEISTE})`, paddingTop: STATUSLEISTE, backgroundColor: f('himmel1') }}>
      <div style={{ position: 'relative', aspectRatio: '412 / 300', overflow: 'hidden' }}>
      <svg aria-hidden="true" viewBox="0 0 412 300" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }}>
        <Himmelsbaender b={412} h={300} kanten={[96, 168, 226]} />
        <Sterne b={400} h={300} />
        <Wolke x={118} y={112} s={0.9} />
        <Wolke x={20} y={172} s={0.7} />
        <Gestirn x={64} y={zeit === 'morgen' ? 226 : 138} r={17} zeit={zeit} />
        <path fill={f('huegel2')} d="M0 260C60 236 130 242 200 254S340 238 412 248V300H0Z" />
        <path fill={f('huegel3')} d="M16 278l15-64 15 64zM40 282l12-48 12 48zM128 282l14-58 14 58zM154 282l11-42 11 42z" />
        <g transform="translate(0 -8)">
          <path fill={f('dunkel')} d="M338 62h20v44h-20z" />
          <path fill={f('rahmenkante')} d="M334 58h28v8h-28z" />
          <path d="M348 50c-8-10 8-16 0-28" stroke={f('dampf')} strokeWidth={4} strokeLinecap="round" fill="none" opacity={0.6} />
          <path fill={f('holz')} d="M192 146L299 56 406 146 396 156 299 76 202 156Z" />
          <path fill={f('hauswand')} d="M212 146L299 76 386 146V296H212Z" />
          <circle cx={299} cy={116} r={11} fill={f('dunkel')} />
          <circle cx={299} cy={116} r={7.5} fill={f('himmel6')} />
          <path fill={f('dunkel')} d="M232 246V198a34 34 0 0 1 68 0v48Z" />
          <path data-hausfenster="" fill={f('hausglas')} d="M237 244V198a29 29 0 0 1 58 0v46Z" />
          <path fill={fest.buchA} d="M243 244V218h15v26z" />
          <circle cx={250.5} cy={228} r={3.5} fill={fest.flammeInnen} />
          <path fill={fest.buchB} d="M262 244v-20h5v20zM268 244v-23h6v23z" />
          <path fill={fest.tasse} d="M279 233h11v5q0 6-5.500 6T279 238z" />
          <path stroke={f('dunkel')} strokeWidth={3.5} d="M237 206H295M266 170V206" />
          <path fill={f('holzkante')} d="M226 244H306V252H226Z" />
          <path fill={f('holz')} stroke={f('dunkel')} strokeWidth={4} d="M326 298V216a22 22 0 0 1 44 0v82" />
          <circle cx={361} cy={256} r={3} fill={fest.flammeInnen} />
          <path fill={f('huegel3')} d="M0 292C90 276 230 294 412 284V312H0Z" />
          <g fill={fest.busch}>
            <circle cx={228} cy={288} r={11} />
            <circle cx={244} cy={284} r={14} />
            <circle cx={260} cy={289} r={10} />
          </g>
        </g>
        <rect y={288} width={412} height={12} fill={f('holz')} />
        <rect y={288} width={412} height={3} fill={f('holzkante')} />
      </svg>
      <h1
        data-profil-haus-name=""
        data-ueberschrift=""
        style={{
          position: 'absolute',
          left: bildschirmrand,
          top: '14%',
          width: '44%',
          margin: 0,
          fontFamily: ueberschriftSchrift,
          fontSize: `calc(${schriftgroesse('seite')} * 1.4)`,
          fontWeight: 400,
          lineHeight: 1.12,
          overflowWrap: 'break-word',
          color: f('himmelschrift'),
        }}
      >
        {name || 'Profil'}
      </h1>
      </div>
    </header>
  );
}
