import type { CSSProperties, ReactNode } from 'react';
import { elixierBilder as b, elixierFarben as f, schriftgroesse, startFarbe, STATUSLEISTE, szenenMaske, textstufe, ueberschriftAttr, ueberschriftSchrift } from '@/theme';
import { flaechig, randlos } from './bild';

const anteil = (px: number, von: number): string => `${(px / von) * 100}%`;
const B = 412;
const H = 372;

const etikettStil: CSSProperties = {
  position: 'absolute',
  left: anteil(219, B),
  width: anteil(98, B),
  top: anteil(214, H),
  height: anteil(62, H),
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  margin: 0,
  padding: 0,
  border: 'none',
  background: 'none',
  fontFamily: 'inherit',
  textAlign: 'center',
  textShadow: 'none',
  color: f.tinte,
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};

/** Aufschrift des Jahreselixiers: gelesene Bücher und Ziel; ohne Ziel die Einladung, eines festzulegen. */
export const etikettText = (gelesen: number, ziel: number | undefined): readonly [string, string] =>
  ziel === undefined ? ['Ziel', 'festlegen'] : [`${gelesen} von ${ziel}`, 'Büchern'];

interface Props {
  datum: ReactNode;
  gruss: string;
  grussAttribute: Record<string, string>;
  /** Jahresziel auf dem Etikett; `undefined`, wenn der Bereich ausgeblendet ist. */
  jahr?: { gelesen: number; ziel: number | undefined; jahr: number; onAntippen: () => void };
}

/**
 * Kopf der Startseite im Stil „Elixier“ (REQ-205): Gruß über der Nische, darin das Jahreselixier. Die Flasche ist immer
 * gleich gefüllt, den Stand nennt das Etikett.
 */
export default function StartKopf({ datum, gruss, grussAttribute, jahr }: Props) {
  const maske = szenenMaske('12px', '30px');
  const text = jahr ? etikettText(jahr.gelesen, jahr.ziel) : undefined;
  return (
    <header data-start-kopf="" data-elixier-kopf="" style={{ position: 'relative', ...randlos, marginTop: `calc(-1 * ${STATUSLEISTE})`, aspectRatio: `${B} / ${H}` }}>
      <div aria-hidden="true" style={{ position: 'absolute', inset: 0, ...flaechig(b.start), maskImage: maske, WebkitMaskImage: maske }} />
      <div aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: '36%', background: `linear-gradient(color-mix(in srgb, ${f.schleier} 78%, transparent), color-mix(in srgb, ${f.schleier} 46%, transparent) 62%, transparent)` }} />
      <div style={{ position: 'absolute', left: '4%', right: '4%', top: `calc(${STATUSLEISTE} * 0.8 + 3.500%)`, textAlign: 'center' }}>
        <p data-start-datum="" style={{ margin: 0, ...textstufe('text'), lineHeight: 1.2, color: startFarbe('gruss') }}>
          {datum}
        </p>
        <h1 data-start-gruss="" data-schreibschrift="" {...ueberschriftAttr} {...grussAttribute} style={{ margin: 0, fontFamily: ueberschriftSchrift, fontSize: schriftgroesse('seite'), fontWeight: 400, lineHeight: 1.15, textWrap: 'balance', overflowWrap: 'break-word' }}>
          {gruss}
        </h1>
      </div>
      {jahr && text ? (
        <button type="button" data-jahreselixier={jahr.gelesen} data-ziel={jahr.ziel ?? ''} aria-label={`Jahresziel ${jahr.jahr}: ${jahr.ziel === undefined ? 'noch nicht festgelegt' : `${jahr.gelesen} von ${jahr.ziel} Büchern gelesen`}`} onClick={jahr.onAntippen} style={etikettStil}>
          <strong style={{ ...textstufe('titel'), fontWeight: 700, lineHeight: 1, whiteSpace: 'nowrap', fontVariantNumeric: 'lining-nums', color: 'inherit' }}>{text[0]}</strong>
          <span data-kapitaelchen="" style={{ ...textstufe('meta'), lineHeight: 1.1, color: 'inherit' }}>{text[1]}</span>
        </button>
      ) : null}
    </header>
  );
}
