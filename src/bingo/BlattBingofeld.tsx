import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { standardBildquelle, type Bildquelle } from '@/bild/bildquelle';
import { bildVerkleinern } from '@/bild/bildverarbeitung';
import iconGalerie from '@/assets/icons/icon-galerie.png';
import BlattUnten, { blattEingabeStil, blattHinweisStil, sichernStil } from '@/buchdetails/BlattUnten';
import Icon from '@/components/Icon';
import Symbolbild from '@/components/Symbolbild';
import { bingoTextBegrenzen, emojisFiltern, istAusgefuellt, type BingoFeld as Feld, type Deko } from '@/domain/bingo';
import type { BingoAufgabe } from '@/domain/bingoAufgaben';
import Umschaltleiste from '@/profil/Umschaltleiste';
import { abstand, bingoFarbe, textstufe } from '@/theme';
import BingoFeld from './BingoFeld';
import { useEinpassen } from './einpassen';
import { STICKER, STICKER_IDS, type StickerId } from './sticker';
import StickerBild from './StickerBild';
import { aktionStil, textKnopfStil } from './stile';
import { NICHT_GESPEICHERT } from './useBingo';

/** Längste Bildseite gespeicherter Bilder und Sticker in px (REQ-182, AK-8). */
export const BINGO_BILD_MAX = 800;
const BILD_FEHLER = 'Das Bild lässt sich nicht verwenden. Probier ein anderes.';

const DEKO_ARTEN = [
  { id: 'ohne', name: 'Ohne' },
  { id: 'emoji', name: 'Emoji' },
  { id: 'sticker', name: 'Sticker' },
  { id: 'bild', name: 'Bild' },
] as const;
type DekoArt = (typeof DEKO_ARTEN)[number]['id'];

/** Bild im Entwurf: schon gespeichert (mit Kennung) oder neu und noch nirgends abgelegt. */
interface EntwurfBild {
  bildId?: string;
  url: string | undefined;
}

/** Ergebnis des Blatts: fertiges Feld oder ein neues Bild, das der Aufrufer erst ablegt. */
export type FeldErgebnis = { feld: Feld } | { text: string; art: 'bild' | 'galerieSticker'; neuesBild: string };

interface Props {
  feld: Feld;
  /** Gespeichertes Bild des Feldes (Data-URL). */
  bild: string | undefined;
  /** Neuer Vorschlag, der nicht auf der Karte steht und anders ist als der Text im Blatt. */
  wuerfeln: (text: string) => BingoAufgabe | undefined;
  /** Übernimmt das Feld; `false`, wenn sich Bild oder Karte nicht speichern ließ (das Blatt bleibt dann offen). */
  onUebernehmen: (ergebnis: FeldErgebnis) => boolean | Promise<boolean>;
  onLeeren: () => void;
  onSchliessen: () => void;
  /** Galerie; in Tests ersetzbar. */
  bildquelle?: Bildquelle;
}

const vorschauStil: CSSProperties = { width: '132px', margin: `${abstand('s')} auto ${abstand('l')}` };
const textStil: CSSProperties = { ...blattEingabeStil, height: '72px', padding: `${abstand('m')} ${abstand('l')}`, textAlign: 'left', lineHeight: 1.4, resize: 'none' };
const emojiStil: CSSProperties = { ...blattEingabeStil, marginTop: abstand('m'), ...textstufe('abschnitt') };
const rasterStil: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(52px, 1fr))', gap: abstand('s'), marginTop: abstand('m') };
const stickerStil = (gewaehlt: boolean): CSSProperties => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  boxSizing: 'border-box',
  aspectRatio: '1',
  margin: 0,
  padding: abstand('xs'),
  borderRadius: '14px',
  border: `2px solid ${gewaehlt ? bingoFarbe('stickerGewaehlt') : 'transparent'}`,
  background: 'none',
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
});

/** Gestaltung des Entwurfs; nichts gewählt gilt als „Ohne“ (REQ-182). Ein neues Bild hat noch keine Kennung. */
function dekoAus(art: DekoArt, emoji: string, sticker: StickerId | EntwurfBild | null, foto: EntwurfBild | null): Deko | undefined {
  if (art === 'emoji' && emoji) return { art, wert: emoji };
  if (art === 'bild' && foto) return { art, bildId: foto.bildId ?? '' };
  if (art !== 'sticker' || !sticker) return undefined;
  return typeof sticker === 'string' ? { art, wert: sticker } : { art: 'galerieSticker', bildId: sticker.bildId ?? '' };
}

/** Blatt „Feld ausfüllen“ (REQ-181, REQ-182). Alles ist Entwurf, bis der Nutzer „Übernehmen“ antippt. */
export default function BlattBingofeld({ feld, bild, wuerfeln, onUebernehmen, onLeeren, onSchliessen, bildquelle }: Props) {
  const alt = feld.deko;
  const gespeichert = alt && 'bildId' in alt ? { bildId: alt.bildId, url: bild } : null;
  const [text, setText] = useState(feld.text);
  const [art, setArt] = useState<DekoArt>(alt ? (alt.art === 'galerieSticker' ? 'sticker' : alt.art) : 'ohne');
  const [emoji, setEmoji] = useState(alt?.art === 'emoji' ? alt.wert : '');
  const [sticker, setSticker] = useState<StickerId | EntwurfBild | null>(alt?.art === 'sticker' ? (alt.wert as StickerId) : alt?.art === 'galerieSticker' ? gespeichert : null);
  const [foto, setFoto] = useState<EntwurfBild | null>(alt?.art === 'bild' ? gespeichert : null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [beschaeftigt, setBeschaeftigt] = useState(false);
  const quelle = useMemo(() => bildquelle ?? standardBildquelle(() => Promise.resolve(null)), [bildquelle]);

  const eigenes = art === 'bild' ? foto : art === 'sticker' && typeof sticker === 'object' ? sticker : null;
  const bildArt = art === 'bild' ? ('bild' as const) : ('galerieSticker' as const);
  const vorschau = useMemo<Feld>(() => {
    const deko = dekoAus(art, emoji, sticker, foto);
    return { text: text.trim(), ...(deko ? { deko } : {}) };
  }, [text, art, emoji, sticker, foto]);
  const vorschauRef = useRef<HTMLDivElement>(null);
  useEinpassen(vorschauRef, vorschau);

  const ausGalerie = async () => {
    if (beschaeftigt) return;
    setBeschaeftigt(true);
    setFehler(null);
    try {
      const roh = await (quelle.galerieOriginal ?? quelle.galerie).call(quelle);
      if (roh === null) return;
      const url = await bildVerkleinern(roh, BINGO_BILD_MAX, art === 'bild');
      if (art === 'bild') setFoto({ url });
      else setSticker({ url });
    } catch {
      setFehler(BILD_FEHLER);
    } finally {
      setBeschaeftigt(false);
    }
  };

  const vorschlagen = () => {
    const a = wuerfeln(text);
    if (!a) return;
    setText(a.text);
    setEmoji(a.emoji);
    setArt('emoji');
  };

  const gueltig = text.trim() !== '' && !beschaeftigt;
  const uebernehmen = async () => {
    if (!gueltig) return;
    if (eigenes && eigenes.bildId === undefined && eigenes.url !== undefined) {
      setBeschaeftigt(true);
      const ok = await onUebernehmen({ text, art: bildArt, neuesBild: eigenes.url });
      // Bei Erfolg schließt der Aufrufer das Blatt.
      if (!ok) {
        setBeschaeftigt(false);
        setFehler(NICHT_GESPEICHERT);
      }
      return;
    }
    void onUebernehmen({ feld: vorschau });
  };

  const galerieKnopf = (
    <button type="button" data-bingo-galerie="" disabled={beschaeftigt} onClick={() => void ausGalerie()} style={{ ...aktionStil(!beschaeftigt), marginTop: abstand('m') }}>
      <Icon datei="icon-galerie.png" url={iconGalerie} farbe={bingoFarbe('aktionSchrift')} groesse={20} />
      Aus Galerie
    </button>
  );

  return (
    <BlattUnten
      titel="Feld ausfüllen"
      onSchliessen={onSchliessen}
      ziehbar
      nurInhaltScrollt
      attribute={{ 'data-blatt-bingofeld': '' }}
      fuss={
        <button
          type="button"
          data-bingo-uebernehmen=""
          disabled={!gueltig}
          onClick={() => void uebernehmen()}
          style={{ ...sichernStil, marginTop: abstand('s'), ...(gueltig ? {} : { opacity: 0.45, cursor: 'default' }) }}
        >
          Übernehmen
        </button>
      }
    >
      <div ref={vorschauRef} style={vorschauStil}>
        <BingoFeld feld={vorschau} bild={eigenes?.url} />
      </div>
      <textarea data-bingo-text="" aria-label="Aufgabe" rows={2} value={text} onChange={(e) => setText(bingoTextBegrenzen(e.target.value))} style={textStil} />
      <Umschaltleiste eintraege={DEKO_ARTEN} aktiv={art} onWaehlen={setArt} label="Gestaltung" knopfAttribute={(id) => ({ 'data-bingo-deko': id })} />
      {art === 'emoji' ? (
        <input data-bingo-emoji="" type="text" aria-label="Emojis, höchstens drei" autoComplete="off" value={emoji} onChange={(e) => setEmoji(emojisFiltern(e.target.value))} style={emojiStil} />
      ) : null}
      {art === 'sticker' ? (
        <>
          <div role="group" aria-label="Sticker" style={rasterStil}>
            {STICKER_IDS.map((id) => (
              <button key={id} type="button" data-bingo-sticker={id} aria-label={STICKER[id][0]} aria-pressed={sticker === id} onClick={() => setSticker(id)} style={stickerStil(sticker === id)}>
                <StickerBild id={id} groesse="100%" />
              </button>
            ))}
          </div>
          {galerieKnopf}
        </>
      ) : null}
      {art === 'bild' ? galerieKnopf : null}
      {fehler ? (
        <p role="alert" data-bingo-bildfehler="" style={blattHinweisStil}>
          {fehler}
        </p>
      ) : null}
      <button type="button" data-bingo-wuerfeln="" onClick={vorschlagen} style={{ ...aktionStil(), marginTop: abstand('m') }}>
        <Symbolbild name="wuerfel" farbe={bingoFarbe('aktionSchrift')} groesse={20} />
        Vorschlag würfeln
      </button>
      {istAusgefuellt(feld) ? (
        <button type="button" data-bingo-leeren="" onClick={onLeeren} style={textKnopfStil}>
          Leeren
        </button>
      ) : null}
    </BlattUnten>
  );
}
