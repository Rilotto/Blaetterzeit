import { memo, type CSSProperties } from 'react';
import sternDunkel from '@/assets/bingo/stern-dunkel.png';
import sternHell from '@/assets/bingo/stern-hell.png';
import { useDesign } from '@/design/designwahl';
import { emojiAnzahl, istAusgefuellt, type BingoFeld as Feld } from '@/domain/bingo';
import {
  bingoBildtextFlaeche,
  bingoEmojiGroesse,
  bingoFarbe,
  bingoPlusGroesse,
  bingoSchriftgroesse,
  bingoStandardSchriftPx,
  bingoStickerSchatten,
  farbdesignGruppe,
} from '@/theme';
import StickerBild from './StickerBild';

interface Props {
  feld: Feld;
  /** Platz auf der Karte (0-basiert); ohne Angabe ist es die Vorschau im Blatt. */
  index?: number;
  /** Bild zu `deko.bildId` (Data-URL); fehlt, solange es lädt. */
  bild?: string;
  /** Gehört zu einer geschafften Reihe: Rahmen in Primär (REQ-184). */
  inReihe?: boolean;
  /** Als Schaltfläche; das Antippen behandelt das Brett. */
  antippbar?: boolean;
  /** Mini-Karte (REQ-185, REQ-186): nur Fläche, Stern und Rahmen. */
  mini?: boolean;
}

const RAHMEN = 1.5;

const feldStil = (zustand: string, mini: boolean): CSSProperties => ({
  position: 'relative',
  display: 'block',
  boxSizing: 'border-box',
  width: '100%',
  minWidth: 0,
  aspectRatio: '1',
  margin: 0,
  padding: 0,
  borderRadius: mini ? '5px' : '10px',
  border: `${RAHMEN}px ${zustand === 'leer' && !mini ? 'dashed' : 'solid'} ${bingoFarbe(zustand === 'geschafft' ? 'geschafftFlaeche' : 'feldRahmen')}`,
  backgroundColor: zustand === 'leer' ? 'transparent' : bingoFarbe(zustand === 'geschafft' ? 'geschafftFlaeche' : 'feldFlaeche'),
  color: bingoFarbe(zustand === 'leer' ? 'leer' : zustand === 'geschafft' ? 'geschafftText' : 'feldText'),
  fontFamily: 'inherit',
});

const inhaltStil: CSSProperties = {
  position: 'absolute',
  inset: 0,
  boxSizing: 'border-box',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  // Einzeln ausgeschrieben, weil der Galerie-Sticker nur den oberen Abstand ändert.
  paddingTop: '5px',
  paddingRight: '3px',
  paddingBottom: '5px',
  paddingLeft: '3px',
  fontSize: bingoSchriftgroesse(bingoStandardSchriftPx),
  fontWeight: 600,
  lineHeight: 1.15,
  textAlign: 'center',
};
const zeileStil: CSSProperties = { display: 'block', width: '100%', minWidth: 0 };
// Lange Buchtitel kürzen statt winzig setzen; vergrößert steht der volle Titel.
const titelStil: CSSProperties = { ...zeileStil, flex: '0 0 auto', display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 2, overflow: 'hidden' };
const bildStil: CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', borderRadius: '8.5px' };
// Text unten auf halbdeckendem Grund; der Grund folgt den runden Ecken des Feldes.
const bildInhaltStil: CSSProperties = { ...inhaltStil, justifyContent: 'flex-end', paddingTop: 0, paddingRight: 0, paddingBottom: 0, paddingLeft: 0 };
const bildTextStil: CSSProperties = {
  ...zeileStil,
  boxSizing: 'border-box',
  padding: '3px',
  borderRadius: '0 0 8.5px 8.5px',
  backgroundColor: bingoBildtextFlaeche,
};
// Klebt schräg auf der rechten oberen Ecke; der Text darunter lässt ihm oben Platz.
const galerieStickerStil: CSSProperties = {
  position: 'absolute',
  top: '-13%',
  right: '-13%',
  zIndex: 1,
  width: '46%',
  height: '46%',
  objectFit: 'contain',
  transform: 'rotate(12deg)',
  filter: bingoStickerSchatten,
  pointerEvents: 'none',
};
const ringStil = (mini: boolean): CSSProperties => ({
  position: 'absolute',
  inset: `-${RAHMEN}px`,
  boxSizing: 'border-box',
  border: `${mini ? 1.5 : 2.5}px solid ${bingoFarbe('reihenRahmen')}`,
  borderRadius: mini ? '5px' : '10px',
  pointerEvents: 'none',
});

/** Stern eines geschafften Feldes; helle und dunkle Paletten haben eine eigene Zeichnung (REQ-183, AK-11). */
export function BingoStern({ groesse, stil }: { groesse: string; stil?: CSSProperties }) {
  const art = farbdesignGruppe(useDesign().farbdesign);
  return (
    <img
      data-bingo-stern={art}
      src={art === 'dunkel' ? sternDunkel : sternHell}
      alt=""
      draggable={false}
      style={{ display: 'block', flex: '0 0 auto', width: groesse, height: groesse, objectFit: 'contain', ...stil }}
    />
  );
}

/** „20.03.27“ (REQ-183). */
const datumKurz = (tag: string): string => `${tag.slice(8, 10)}.${tag.slice(5, 7)}.${tag.slice(2, 4)}`;

function Inhalt({ feld, bild }: { feld: Feld; bild: string | undefined }) {
  const { text, deko, geschafft } = feld;
  if (geschafft) {
    return (
      <span data-bingo-inhalt="" style={inhaltStil}>
        <BingoStern groesse="3.2em" stil={{ marginBottom: '.2em' }} />
        <span data-bingo-buchtitel="" style={titelStil}>
          {geschafft.titel}
        </span>
        <span data-bingo-feld-datum="" style={{ ...zeileStil, fontWeight: 400 }}>
          {datumKurz(geschafft.datum)}
        </span>
      </span>
    );
  }
  if (deko?.art === 'bild') {
    return (
      <>
        {bild ? <img data-bingo-bild="" src={bild} alt="" draggable={false} style={bildStil} /> : null}
        <span data-bingo-inhalt="" style={bildInhaltStil}>
          {text ? (
            <span data-bingo-aufgabe="" style={bildTextStil}>
              {text}
            </span>
          ) : null}
        </span>
      </>
    );
  }
  return (
    <>
      <span data-bingo-inhalt="" style={{ ...inhaltStil, ...(deko?.art === 'emoji' ? { gap: '.6em' } : deko?.art === 'galerieSticker' ? { paddingTop: '26%' } : {}) }}>
        {deko?.art === 'emoji' ? (
          <span data-bingo-feld-emoji="" style={{ ...zeileStil, fontSize: bingoEmojiGroesse(emojiAnzahl(deko.wert)), lineHeight: 1, whiteSpace: 'nowrap' }}>
            {deko.wert}
          </span>
        ) : null}
        {deko?.art === 'sticker' ? <StickerBild id={deko.wert} groesse="3.05em" stil={{ marginBottom: '.3em' }} /> : null}
        <span data-bingo-aufgabe="" style={zeileStil}>
          {text}
        </span>
      </span>
      {deko?.art === 'galerieSticker' && bild ? <img data-bingo-galerie-sticker="" src={bild} alt="" draggable={false} style={galerieStickerStil} /> : null}
    </>
  );
}

/**
 * Ein Bingofeld in allen Zuständen: leer, offen mit Gestaltung, geschafft (REQ-181 bis REQ-184). Wird auf der Karte, in
 * der Vorschau des Blatts und als Mini-Feld verwendet. Nur geänderte Felder zeichnen neu; das Element bleibt dasselbe,
 * sodass Bewegungen direkt darauf laufen können.
 */
function BingoFeld({ feld, index, bild, inReihe = false, antippbar = false, mini = false }: Props) {
  const zustand = feld.geschafft ? 'geschafft' : istAusgefuellt(feld) || (index === undefined && feld.deko) ? 'offen' : 'leer';
  const Element = antippbar ? 'button' : 'div';
  const name = index === undefined ? 'Vorschau' : `Feld ${index + 1}: ${zustand === 'leer' ? 'leer' : feld.text}${zustand === 'geschafft' ? ', geschafft' : ''}`;
  return (
    <Element
      {...(antippbar ? { type: 'button' as const } : { role: 'img' })}
      aria-label={name}
      {...(index === undefined ? { 'data-bingo-vorschau': '' } : { 'data-bingo-feld': index })}
      data-zustand={zustand}
      data-deko={feld.deko?.art ?? 'ohne'}
      data-in-reihe={inReihe ? 'true' : undefined}
      style={{ ...feldStil(zustand, mini), ...(antippbar ? { cursor: 'pointer', WebkitTapHighlightColor: 'transparent', touchAction: 'manipulation' } : {}) }}
    >
      {mini ? (
        zustand === 'geschafft' ? <BingoStern groesse="100%" /> : null
      ) : zustand === 'leer' ? (
        <span aria-hidden="true" data-bingo-inhalt="" style={{ ...inhaltStil, fontWeight: 400 }}>
          <span style={{ ...zeileStil, fontSize: bingoPlusGroesse, lineHeight: 1 }}>+</span>
        </span>
      ) : (
        <Inhalt feld={feld} bild={bild} />
      )}
      {inReihe ? <span data-bingo-ring="" style={ringStil(mini)} /> : null}
    </Element>
  );
}

export default memo(BingoFeld);
