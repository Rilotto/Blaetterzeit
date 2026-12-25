import { useState, type CSSProperties } from 'react';
import { kapselStil } from '@/buecher/Filterleiste';
import { STARTBEREICHE, startbereicheOrdnen, type StartbereichId } from '@/domain/startbereiche';
import { WUNSCH_SORTIERUNGEN, type WunschSortierung } from '@/domain/wunschliste';
import { BINGO_ANSICHTEN, type BingoAnsicht, type StartEinstellungen } from '@/start/startEinstellungen';
import { abstand, detailsFarbe, stilRolle, textstufe } from '@/theme';
import AnpassenBlatt, { useHakenEntwurf } from './AnpassenBlatt';
import SortierListe, { HakenZeile } from './SortierListe';

export const STARTSEITE_TITEL = 'Deine Startseite';

interface Props {
  /** Gespeicherter Stand. */
  stand: StartEinstellungen;
  /** Ob `stand` schon geladen ist; vorher lässt sich nichts ändern oder speichern. */
  geladen: boolean;
  onSpeichern: (neu: StartEinstellungen) => void;
  onSchliessen: () => void;
}

const attribute = {
  hintergrund: { 'data-startseite-hintergrund': '' },
  blatt: { 'data-blatt-startseite': '' },
  titel: { 'data-startseite-titel': '' },
  schliessen: { 'data-startseite-schliessen': '' },
  speichern: { 'data-startseite-speichern': '' },
  hinweis: { 'data-startseite-hinweis': '' },
};

/**
 * Blatt „Deine Startseite“ (REQ-178): Bereiche ziehen und ein- oder ausblenden, Sortierung der Wunschliste (REQ-179),
 * Ansicht des Bingos (REQ-185).
 * Alles ist Entwurf, bis der Nutzer „Speichern“ antippt.
 */
export default function BlattStartseite({ stand, geladen, onSpeichern, onSchliessen }: Props) {
  // `null`, solange nichts geändert wurde: dann gilt der gespeicherte Stand.
  const [neueReihenfolge, setNeueReihenfolge] = useState<StartbereichId[] | null>(null);
  const [neueSortierung, setNeueSortierung] = useState<WunschSortierung | null>(null);
  const [neueAnsicht, setNeueAnsicht] = useState<BingoAnsicht | null>(null);
  const reihenfolge = neueReihenfolge ?? stand.reihenfolge;
  const sortierung = neueSortierung ?? stand.sortierung;
  const bingoAnsicht = neueAnsicht ?? stand.bingoAnsicht;
  const haken = useHakenEntwurf(stand.reihenfolge.filter((id) => !stand.ausgeblendet.includes(id)));

  return (
    <AnpassenBlatt
      titel={STARTSEITE_TITEL}
      attribute={attribute}
      hinweis={haken.hinweis}
      geladen={geladen}
      onSpeichern={() => onSpeichern({ reihenfolge, ausgeblendet: reihenfolge.filter((id) => !haken.an(id)), sortierung, bingoAnsicht })}
      onSchliessen={onSchliessen}
    >
      <SortierListe
        eintraege={reihenfolge.map((id) => STARTBEREICHE.find((b) => b.id === id)!)}
        name={(b) => b.name}
        verschiebbar={geladen}
        onReihenfolge={(ids) => setNeueReihenfolge(startbereicheOrdnen(ids))}
        label="Bereiche der Startseite"
        zeileAttribute={(id) => ({ 'data-startseite-zeile': id })}
        griffAttribute={(id) => ({ 'data-startseite-griff': id })}
        zusatz={(b) =>
          b.id === 'wunschliste' ? (
            <Wahl label="Sortierung der Wunschliste" text="Sortierung" eintraege={WUNSCH_SORTIERUNGEN} aktiv={sortierung} onWaehlen={setNeueSortierung} attribut="data-wunsch-sortierung" />
          ) : b.id === 'bingo' ? (
            <Wahl label="Ansicht des Bingos" text="Ansicht" eintraege={BINGO_ANSICHTEN} aktiv={bingoAnsicht} onWaehlen={setNeueAnsicht} attribut="data-start-bingo-ansicht" />
          ) : null
        }
      >
        {(b) => <HakenZeile name={b.name} an={haken.an(b.id)} onUmschalten={() => haken.umschalten(b.id)} attribute={{ 'data-startseite-bereich': b.id }} />}
      </SortierListe>
    </AnpassenBlatt>
  );
}

interface WahlProps<T extends string> {
  label: string;
  text: string;
  eintraege: readonly { id: T; name: string }[];
  aktiv: T;
  onWaehlen: (id: T) => void;
  /** Kennung je Pille, Wert ist die ID. */
  attribut: `data-${string}`;
}

/** Pillen unter einer Zeile, z. B. „Sortierung“ oder „Ansicht“. */
function Wahl<T extends string>({ label, text, eintraege, aktiv, onWaehlen, attribut }: WahlProps<T>) {
  return (
    <div role="group" aria-label={label} style={sortierungStil}>
      <span style={sortierungTextStil}>{text}</span>
      {eintraege.map((e) => (
        <button key={e.id} type="button" aria-pressed={e.id === aktiv} {...{ [attribut]: e.id }} onClick={() => onWaehlen(e.id)} {...stilRolle('reiter')} style={{ ...kapselStil(e.id === aktiv), ...sortierPilleStil }}>
          {e.name}
        </button>
      ))}
    </div>
  );
}

const sortierungStil: CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: abstand('s') };
const sortierungTextStil: CSSProperties = { ...textstufe('meta'), color: detailsFarbe('zeileBezeichnung') };
const sortierPilleStil: CSSProperties = { ...textstufe('meta'), lineHeight: 1, padding: `0 ${abstand('m')}` };
