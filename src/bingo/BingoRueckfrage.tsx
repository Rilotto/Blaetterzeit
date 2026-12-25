import Rueckfragefenster, { hauptKnopfStil, nebenKnopfStil, rueckfrageTextStil } from '@/components/Rueckfragefenster';

interface Props {
  /** Zweck, z. B. „starten“ (Wert von `data-bingo-rueckfrage`). */
  art: string;
  text: string;
  ja: string;
  onJa: () => void;
  /** „Abbrechen“, Antippen außerhalb und Android-Zurück. */
  onNein: () => void;
}

/** Rückfragen des Jahresbingos (REQ-181): Größe verkleinern, Bingo starten, Karte löschen. */
export default function BingoRueckfrage({ art, text, ja, onJa, onNein }: Props) {
  return (
    <Rueckfragefenster name={text} kennung={`bingo-${art}`} onSchliessen={onNein}>
      <div data-bingo-rueckfrage={art}>
        <p style={rueckfrageTextStil}>{text}</p>
        <button type="button" data-rueckfrage-ja="" onClick={onJa} style={hauptKnopfStil}>
          {ja}
        </button>
        <button type="button" data-rueckfrage-nein="" onClick={onNein} style={nebenKnopfStil}>
          Abbrechen
        </button>
      </div>
    </Rueckfragefenster>
  );
}
