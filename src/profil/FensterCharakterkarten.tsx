import type { CSSProperties, ReactNode } from 'react';
import BlattUnten from '@/buchdetails/BlattUnten';
import { KARTENSTIL_NAMEN, KARTENSTILE, type Kartenstil } from '@/domain/figuren';
import { abstand, detailsFarbe, kartenFarben, kartenVorschauFarben, schimmerFarben, textstufe } from '@/theme';
import { knopf } from './blattStil';

const V = kartenVorschauFarben;
const T = kartenFarben.reisetagebuch;
const P = kartenFarben.filmplakat;
const S = kartenFarben.sammelkarte;

/** Gezeichnete, gesichtslose Figur vor Bergen, 60 × 90. */
function Figur({ x, y, breite, hoehe, kennung }: { x: number; y: number; breite: number; hoehe: number; kennung: string }) {
  return (
    <svg x={x} y={y} width={breite} height={hoehe} viewBox="0 0 60 90" preserveAspectRatio="xMidYMin slice">
      <defs>
        <linearGradient id={`himmel-${kennung}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={V.himmelOben} />
          <stop offset="0.55" stopColor={V.himmelMitte} />
          <stop offset="1" stopColor={V.himmelUnten} />
        </linearGradient>
      </defs>
      <rect width="60" height="90" fill={`url(#himmel-${kennung})`} />
      <circle cx="43" cy="17" r="8" fill={V.mond} opacity="0.9" />
      <path d="M0 58L12 44L22 52L32 40L44 54L60 42V90H0Z" fill={V.berge} opacity="0.45" />
      <path d="M30 22C19 22 16 31 16 42C16 54 13 60 11 68C20 75 40 75 49 68C47 60 44 54 44 42C44 31 41 22 30 22Z" fill={V.haar} />
      <path d="M26 48H34V58H26Z" fill={V.haut} />
      <ellipse cx="30" cy="39" rx="8.500" ry="11" fill={V.haut} />
      <path d="M21 41C21 30 25 27 32 27C37 28 39 33 39 41C41 31 38 24 30 24C22 24 19 31 21 41Z" fill={V.haar} />
      <path d="M-2 90C0 70 14 62 25 56L30 62L35 56C46 62 60 70 62 90Z" fill={V.gewand} />
    </svg>
  );
}

/** Textzeilen als Balken: [x, y, Breite, Höhe]. */
const Balken = ({ zeilen, farbe, deckkraft = 1 }: { zeilen: [number, number, number, number][]; farbe: string; deckkraft?: number }) =>
  zeilen.map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} rx={h / 2} fill={farbe} opacity={deckkraft} />);

const VORSCHAU: Record<Kartenstil, ReactNode> = {
  reisetagebuch: (
    <>
      <defs>
        <radialGradient id="papier-vorschau" cx="0.9" cy="0.8" r="0.8">
          <stop offset="0" stopColor={T.vergleich} />
          <stop offset="1" stopColor={T.grund} />
        </radialGradient>
      </defs>
      <rect width="108" height="220" fill="url(#papier-vorschau)" />
      {/* geschwungener Namenszug */}
      <path d="M11 29C13 18 19 13 20 18C20 24 16 30 15 29C17 21 22 17 23 20C23 24 21 29 24 28C27 27 27 22 30 23C32 24 28 29 31 28C34 27 35 22 37 23C39 25 35 29 39 28C41 27 42 24 44 24M50 28C48 20 54 13 63 15M54 21H61M58 28C60 22 65 22 64 26C63 29 59 29 60 26M65 23C64 28 67 29 69 26L73 14C70 20 69 29 72 28C75 27 75 23 78 23C80 25 77 29 81 28C84 27 86 24 91 24" fill="none" stroke={T.akzent} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      <Balken zeilen={[[11, 36, 32, 2.5]]} farbe={T.nebentext} deckkraft={0.6} />
      <g transform="rotate(6 82 78)">
        <rect x="64" y="52" width="38" height="58" fill={T.zettel} />
        <Figur x={67} y={55} breite={32} hoehe={44} kennung="tagebuch-klein" />
      </g>
      <g transform="rotate(-3 40 90)">
        <rect x="8" y="47" width="64" height="92" fill={T.zettel} stroke={T.linie} strokeOpacity="0.35" strokeWidth="0.5" />
        <Figur x={11} y={50} breite={58} hoehe={76} kennung="tagebuch" />
        <Balken zeilen={[[27, 131, 26, 2.5]]} farbe={T.text} deckkraft={0.6} />
      </g>
      <rect x="27" y="42" width="24" height="7" fill={T.klebebandRot} opacity="0.8" transform="rotate(-6 39 45)" />
      <rect x="74" y="48" width="21" height="6" fill={T.klebebandGruen} opacity="0.8" transform="rotate(12 84 51)" />
      <circle cx="89" cy="131" r="10" fill={T.akzent} stroke={T.akzent} strokeWidth="3" strokeDasharray="4 1.600" strokeLinejoin="round" />
      <circle cx="89" cy="131" r="6.500" fill="none" stroke={T.siegelSchrift} strokeWidth="0.8" opacity="0.7" />
      {[158, 170, 182, 194, 206].map((y, i) => (
        <g key={y}>
          <Balken zeilen={[[11, y - 4, 13 + (i % 3) * 5, 2.5]]} farbe={T.nebentext} deckkraft={0.6} />
          <Balken zeilen={[[30 + (i % 3) * 5, y - 4.5, 20 + ((i * 7) % 16), 3]]} farbe={T.text} deckkraft={0.75} />
          <path d={`M${28 + (i % 3) * 5} ${y + 1.500}H97`} stroke={T.linie} strokeWidth="0.8" strokeDasharray="1 1.500" />
        </g>
      ))}
    </>
  ),
  filmplakat: (
    <>
      <defs>
        <linearGradient id="plakat-vorschau" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.4" stopColor={P.grund} stopOpacity="0" />
          <stop offset="0.78" stopColor={P.grund} stopOpacity="0.88" />
          <stop offset="1" stopColor={P.grund} />
        </linearGradient>
      </defs>
      <rect width="108" height="220" fill={P.grund} />
      <Figur x={0} y={0} breite={108} hoehe={170} kennung="plakat" />
      <rect width="108" height="170.500" fill="url(#plakat-vorschau)" />
      <Balken zeilen={[[11, 138, 22, 2.5]]} farbe={P.akzent} />
      <Balken zeilen={[[11, 146, 38, 9], [11, 159, 66, 9]]} farbe={P.text} />
      <Balken zeilen={[[11, 175, 58, 2.5]]} farbe={P.text} deckkraft={0.75} />
      {[[11, 20], [34, 17], [54, 26]].map(([x, w]) => (
        <rect key={x} x={x} y="184" width={w} height="9" rx="4.500" fill="none" stroke={P.text} strokeOpacity="0.6" strokeWidth="0.8" />
      ))}
      <Balken zeilen={[[45, 206, 8, 2.5], [55, 206, 2.5, 2.5], [59.5, 206, 2.5, 2.5]]} farbe={P.text} deckkraft={0.8} />
    </>
  ),
  sammelkarte: (
    <>
      <defs>
        <radialGradient id="samt-vorschau" cx="0.5" cy="0.38" r="0.7">
          <stop offset="0" stopColor={V.gewand} />
          <stop offset="1" stopColor={S.grund} />
        </radialGradient>
        <clipPath id="karte-vorschau">
          <rect x="11.500" y="25.500" width="85" height="169" rx="4" />
        </clipPath>
      </defs>
      <rect width="108" height="220" fill="url(#samt-vorschau)" />
      <foreignObject x="8" y="22" width="92" height="176">
        <div style={{ height: '100%', borderRadius: '7px', background: schimmerFarben.rand }} />
      </foreignObject>
      <g clipPath="url(#karte-vorschau)">
        <rect x="11" y="25" width="86" height="170" fill={V.karte} />
        <Figur x={11} y={25} breite={86} hoehe={112} kennung="sammel" />
        <path d="M52 25H72L38 137H18Z" fill={S.herzRand} opacity="0.16" />
      </g>
      <rect x="11.500" y="136" width="85" height="1.500" fill={V.gold} />
      <path d="M21 30L27 33.500V41L21 44.500L15 41V33.500Z" fill={V.band} stroke={S.abzeichenRand} strokeWidth="1" />
      <path d="M17.800 35.500L19.300 37L21 34.500L22.700 37L24.200 35.500L23.600 39.500H18.400Z" fill={S.abzeichenSchrift} />
      <path d="M87 43C83.500 40 82.500 38 83.500 36.500C84.500 35 86.500 35.500 87 37C87.500 35.500 89.500 35 90.500 36.500C91.500 38 90.500 40 87 43Z" fill={V.band} stroke={S.herzRand} strokeWidth="1" />
      <Balken zeilen={[[18, 145, 48, 5]]} farbe={T.text} />
      <Balken zeilen={[[18, 154, 34, 2.5]]} farbe={T.nebentext} deckkraft={0.7} />
      <path d="M18 162H90" stroke={T.linie} strokeWidth="0.6" opacity="0.6" />
      {[30, 54, 78].map((x) => (
        <g key={x}>
          <circle cx={x} cy="171" r="3.500" fill="none" stroke={V.band} strokeWidth="1" />
          <Balken zeilen={[[x - 8, 178.5, 16, 3]]} farbe={T.text} deckkraft={0.85} />
          <Balken zeilen={[[x - 6, 184.5, 12, 2]]} farbe={T.nebentext} deckkraft={0.6} />
        </g>
      ))}
    </>
  ),
};

const reiheStil: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: abstand('l'), margin: `${abstand('l')} 0 0` };
const wahlStil: CSSProperties = { ...knopf, minWidth: 0, padding: 0, border: 'none', background: 'none', textAlign: 'center' };

interface Props {
  aktiv: Kartenstil;
  /** Antippen einer Vorschau: sofort übernehmen und dauerhaft speichern. */
  onWaehlen: (stil: Kartenstil) => void;
  onSchliessen: () => void;
}

/** Fenster „Charakterkarten“ (REQ-195): drei gezeichnete Vorschauen, Antippen gilt sofort für alle Figuren, Orte und Szenen. */
export default function FensterCharakterkarten({ aktiv, onWaehlen, onSchliessen }: Props) {
  return (
    <BlattUnten titel="Charakterkarten" onSchliessen={onSchliessen} ziehbar attribute={{ 'data-fenster-charakterkarten': '' }}>
      <div style={reiheStil}>
        {KARTENSTILE.map((stil) => {
          const an = stil === aktiv;
          return (
            <button
              key={stil}
              type="button"
              data-kartenstil={stil}
              aria-pressed={an}
              onClick={() => {
                if (!an) onWaehlen(stil);
              }}
              style={wahlStil}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 108 220"
                style={{
                  display: 'block',
                  width: '100%',
                  borderRadius: '13px',
                  outline: an ? `2.5px solid ${detailsFarbe('kachelGewaehltRahmen')}` : `1px solid ${detailsFarbe('kachelRahmen')}`,
                  outlineOffset: an ? '3px' : '0',
                }}
              >
                {VORSCHAU[stil]}
              </svg>
              <span style={{ display: 'block', marginTop: '13px', ...textstufe('meta'), lineHeight: 1.25, overflowWrap: 'break-word', fontWeight: an ? 600 : 400, color: detailsFarbe(an ? 'kachelGewaehltRahmen' : 'zeileBezeichnung') }}>
                {KARTENSTIL_NAMEN[stil]}
              </span>
            </button>
          );
        })}
      </div>
      <p style={{ margin: `${abstand('l')} 0 0`, ...textstufe('meta'), lineHeight: 1.5, textAlign: 'center', color: detailsFarbe('zeileWert') }}>Gilt für alle Figuren und Orte.</p>
    </BlattUnten>
  );
}
