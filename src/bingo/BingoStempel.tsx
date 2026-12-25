import type { CSSProperties, Ref } from 'react';
import { beendetDatumText } from '@/domain/ausgabe';
import { bingoFarbe, bingoStempelDatumMiniGroesse, bingoStempelGroesse, schrift, textstufe } from '@/theme';

interface Props {
  art: 'reihe' | 'karte';
  /** Kalendertag JJJJ-MM-TT. */
  datum: string;
  mini?: boolean;
  ref?: Ref<HTMLDivElement>;
}

// Eigener Container: Die Schrift richtet sich nach der Kartenbreite. Der Stempel nimmt keine Berührung an.
const stempelStil: CSSProperties = {
  position: 'absolute',
  inset: 0,
  zIndex: 1,
  containerType: 'inline-size',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  pointerEvents: 'none',
};
const schraegStil: CSSProperties = { flex: '0 0 auto', transform: 'rotate(-32deg)', textAlign: 'center', whiteSpace: 'nowrap', color: bingoFarbe('stempel'), fontFamily: schrift };
const wortStil = (mini: boolean): CSSProperties => ({
  display: 'block',
  fontSize: bingoStempelGroesse,
  lineHeight: 0.95,
  fontWeight: 900,
  letterSpacing: '-.02em',
  WebkitTextStroke: `${mini ? 5 : 10}px ${bingoFarbe('stempelRand')}`,
  paintOrder: 'stroke fill',
});
const datumStil = (mini: boolean): CSSProperties => ({
  display: 'inline-block',
  marginTop: mini ? 0 : '4px',
  padding: mini ? '2px 7px' : '5px 16px',
  borderRadius: '99px',
  backgroundColor: bingoFarbe('stempel'),
  color: bingoFarbe('stempelRand'),
  ...(mini ? { fontSize: bingoStempelDatumMiniGroesse } : textstufe('titel')),
  lineHeight: 1.45,
  fontWeight: 700,
});

/** Schräger Stempel „BINGO!“ mit Datum über der Karte (REQ-184). */
export default function BingoStempel({ art, datum, mini = false, ref }: Props) {
  return (
    <div ref={ref} data-bingo-stempel={art} style={stempelStil}>
      <div style={schraegStil}>
        <b data-bingo-stempel-wort="" style={wortStil(mini)}>
          BINGO!
        </b>
        <span data-bingo-stempel-datum="" style={datumStil(mini)}>
          {beendetDatumText(datum)}
        </span>
      </div>
    </div>
  );
}
