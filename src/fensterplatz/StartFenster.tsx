import type { CSSProperties, ReactNode } from 'react';
import { bildschirmrand, fensterFesteFarben as fest, schriftgroesse, szenenFarbe as f, ueberschriftSchrift, textstufe, type Fensterzeit } from '@/theme';
import { Gestirn, Himmelsbaender, Sterne, Wolke } from './Himmel';

const B = 412;
const H = 390;
/** Oberkante der Fensterbank in der Zeichnung. */
const BANK = 366;

const bereichStil: CSSProperties = {
  position: 'relative',
  // Bis an die Bildschirmränder; das Fenster behält auf jeder Breite sein Seitenverhältnis.
  margin: `0 calc(-1 * ${bildschirmrand})`,
  aspectRatio: `${B} / ${H}`,
};
const textStil: CSSProperties = {
  position: 'absolute',
  left: '14%',
  right: '14%',
  top: '20%',
  height: '29%',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
  gap: 4,
  textAlign: 'center',
};
const datumStil: CSSProperties = { margin: 0, ...textstufe('meta'), color: f('himmelnebenschrift') };
const grussStil: CSSProperties = {
  margin: 0,
  fontFamily: ueberschriftSchrift,
  fontSize: `calc(${schriftgroesse('seite')} * 1.4)`,
  fontWeight: 400,
  lineHeight: 1.1,
  textWrap: 'balance',
  overflowWrap: 'break-word',
  color: f('himmelschrift'),
};
const buchStil: CSSProperties = { position: 'absolute', left: '15%', bottom: `${((H - BANK) / H) * 100}%`, width: '25%' };

const SONNE: Record<Fensterzeit, readonly [number, number, number]> = {
  morgen: [318, 290, 30],
  tag: [332, 232, 19],
  abend: [318, 238, 25],
  nacht: [318, 238, 25],
};

/**
 * Kopf der Startseite im Stil „Fensterplatz“ (REQ-198): Bogenfenster mit dem Himmel der Tageszeit, Datum und Gruß im
 * Oberlicht. Das erste gerade gelesene Buch (`buch`) steht auf der Fensterbank.
 */
export default function StartFenster({ zeit, datum, gruss, grussAttribute, buch }: { zeit: Fensterzeit; datum: ReactNode; gruss: string; grussAttribute?: Record<string, string>; buch?: ReactNode }) {
  const [sx, sy, sr] = SONNE[zeit];
  return (
    <header data-start-kopf="" data-start-fenster={zeit} style={bereichStil}>
      <svg aria-hidden="true" viewBox={`0 0 ${B} ${H}`} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }}>
        <defs>
          <clipPath id="bz-startfenster">
            <path d={`M26 ${BANK}V196a180 180 0 0 1 360 0V${BANK}Z`} />
          </clipPath>
        </defs>
        <path d={`M12 ${BANK}V196a194 194 0 0 1 388 0V${BANK}Z`} fill={f('rahmenkante')} />
        <path d={`M19 ${BANK}V196a187 187 0 0 1 374 0V${BANK}Z`} fill={f('rahmen')} />
        <g clipPath="url(#bz-startfenster)">
          <g transform="translate(0 -8)">
            <Himmelsbaender b={B} h={400} kanten={[172, 226, 266, 298]} />
          </g>
          <Sterne b={B} h={430} />
          <Wolke x={70} y={176} s={0.9} />
          <Wolke x={262} y={46} s={0.7} />
          <Wolke x={222} y={222} s={0.7} />
          <Gestirn x={sx} y={sy} r={sr} zeit={zeit} />
          <g transform="translate(0 -8)">
            <path fill={f('huegel1')} d="M0 332C50 306 96 312 140 326S230 300 276 314 360 330 412 306V398H0Z" />
            <path fill={f('huegel2')} d="M0 352C60 330 120 350 176 344S290 326 412 346V398H0Z" />
            <path fill={f('huegel3')} d="M176 372l11-44 11 44zM194 374l13-58 13 58zM217 374l9-36 9 36zM236 374l12-50 12 50zM352 374l12-52 12 52zM372 374l10-40 10 40zM0 366C80 352 200 368 412 358V398H0Z" />
          </g>
        </g>
        <path stroke={f('rahmen')} strokeWidth={7} d={`M26 198H386M206 198V${BANK}`} />
        <path stroke={f('rahmenkante')} strokeWidth={1.5} d={`M26 195.500H386M203 201V${BANK}`} />
        <rect y={BANK} width={B} height={13} fill={f('holz')} />
        <rect y={BANK} width={B} height={3} fill={f('holzkante')} />
        <g transform="translate(286 314)">
          <path d="M10 0C4-10 16-14 10-26M26 0C20-10 32-14 26-26" fill="none" stroke={f('dampf')} strokeWidth={2.4} strokeLinecap="round" opacity={0.75} />
          <path d="M40 14c18-4 18 26-4 24" fill="none" stroke={fest.tasse} strokeWidth={5} />
          <path d="M-4 8H42V32a20 20 0 0 1-20 20H16A20 20 0 0 1-4 32Z" fill={fest.tasse} />
          <path d="M-4 8H8V52A20 20 0 0 1-4 32Z" fill={fest.tasseSchatten} />
        </g>
      </svg>
      <div style={textStil}>
        <p data-start-datum="" style={datumStil}>
          {datum}
        </p>
        <h1 data-start-gruss="" data-ueberschrift="" {...grussAttribute} style={grussStil}>
          {gruss}
        </h1>
      </div>
      {buch ? (
        <div data-buch-im-fenster="" style={buchStil}>
          {buch}
        </div>
      ) : null}
    </header>
  );
}
