import type { CSSProperties, ReactNode } from 'react';
import type { KriteriumId } from '@/domain/bewertung';
import type { Buch } from '@/domain/buch';
import type { KatalogArt } from '@/domain/katalog';
import UnderConstruction from '@/views/UnderConstruction';
import Bewertung from './Bewertung';
import DeineRezension from './DeineRezension';
import DetailsBereich, { type ListenAbschnittProps } from './DetailsBereich';
import type { ReiterId } from './rezension';
import { abstand, rueckfrageFarbe, textstufe } from '@/theme';

const platzhalterStil: CSSProperties = { padding: `calc(${abstand('xl')} * 2) ${abstand('xl')}` };

interface Props {
  reiter: ReiterId;
  buch: Buch;
  onBewertungAntippen: (kriterium: KriteriumId, n: number) => void;
  /** Filtersymbol im Bereich „Bewertung“ (REQ-164). */
  onBewertungFilter?: () => void;
  onSchreiben: () => void;
  /** Reiter „Details“: Zeilen „Seiten“, „Format/Exemplar/Sonderausgabe“, „Preis“ (REQ-057 bis REQ-059). */
  onSeiten: () => void;
  onFormat: () => void;
  onPreis: () => void;
  /** Zeile „Maße“ angetippt (REQ-072). */
  onMasse?: () => void;
  /** Zeilen „Verlag“, „ISBN“ (REQ-063), „Hinzugefügt“ (REQ-064). */
  onVerlag?: () => void;
  onIsbn?: () => void;
  onHinzugefuegt?: () => void;
  /** Zeile „Beendet am“ (REQ-085). */
  onBeendet?: () => void;
  /** Zeile „Erschienen“ (REQ-092). */
  onErschienen?: () => void;
  /** Zeile „Band“ (REQ-112). */
  onBand?: () => void;
  /** Auswahlfenster für Genres, Tropes bzw. Inhaltswarnungen (REQ-170). */
  onAuswahl?: (art: KatalogArt) => void;
  /** Abschnitt „Sagas, Sammlungen und Bibliotheken“ (REQ-095). */
  listen?: ListenAbschnittProps;
  /** Inhalt des Reiters „Notizbuch“: „Zitate“ (REQ-105) und Buchtexte (REQ-176). */
  notizbuch?: ReactNode;
  /** „Buch löschen“ als letztes Element des Reiters „Details“ (REQ-127); ohne Angabe nicht angezeigt. */
  onLoeschen?: () => void;
}

// „Buch löschen“ (REQ-127, AK-1): Text in Primär ohne Pille/Knopf wie im Stil „Feuilleton“, in beiden Stilen gleich
// (keine Stil-Rolle, daher von den Stil-Regeln unberührt).
const buchLoeschenStil: CSSProperties = {
  display: 'block',
  margin: `${abstand('xl')} auto 0`,
  padding: abstand('m'),
  border: 'none',
  borderRadius: 0,
  background: 'none',
  boxShadow: 'none',
  fontFamily: 'inherit',
  ...textstufe('text'),
  fontWeight: 600,
  textAlign: 'center',
  color: rueckfrageFarbe('buchLoeschen'),
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
};

/** Inhalt des aktiven Reiters (REQ-043). Notizbuch: Zitate (REQ-105). Figuren & Orte: „under construction :)“. */
export default function ReiterBereich({ reiter, buch, onBewertungAntippen, onBewertungFilter, onSchreiben, onSeiten, onFormat, onPreis, onMasse, onVerlag, onIsbn, onHinzugefuegt, onBeendet, onErschienen, onBand, onAuswahl, listen, notizbuch, onLoeschen }: Props) {
  if (reiter === 'details') {
    return (
      <div role="tabpanel" aria-label="Details" data-reiter-bereich="details">
        <DetailsBereich
          buch={buch}
          onSeiten={onSeiten}
          onFormat={onFormat}
          onPreis={onPreis}
          onMasse={onMasse}
          onVerlag={onVerlag}
          onIsbn={onIsbn}
          onHinzugefuegt={onHinzugefuegt}
          onBeendet={onBeendet}
          onErschienen={onErschienen}
          onBand={onBand}
          onAuswahl={onAuswahl}
          listen={listen}
        />
        {onLoeschen ? (
          <button type="button" data-buch-loeschen="" onClick={onLoeschen} style={buchLoeschenStil}>
            Buch löschen
          </button>
        ) : null}
      </div>
    );
  }
  if (reiter === 'rezension') {
    return (
      <div role="tabpanel" aria-label="Rezension" data-reiter-bereich="rezension">
        <Bewertung bewertungen={buch.bewertungen} auswahl={buch.kriterienAuswahl} onAntippen={onBewertungAntippen} onFilter={onBewertungFilter} />
        <DeineRezension rezension={buch.rezension} onSchreiben={onSchreiben} />
      </div>
    );
  }
  if (reiter === 'notizbuch') {
    return (
      <div role="tabpanel" aria-label="Notizbuch" data-reiter-bereich="notizbuch">
        {notizbuch}
      </div>
    );
  }
  return (
    <div role="tabpanel" data-reiter-bereich={reiter} style={platzhalterStil}>
      <UnderConstruction />
    </div>
  );
}
