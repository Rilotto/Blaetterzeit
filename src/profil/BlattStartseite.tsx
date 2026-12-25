import { useState, type CSSProperties } from 'react';
import { kapselStil } from '@/buecher/Filterleiste';
import { STARTBEREICHE, startbereicheOrdnen, type StartbereichId } from '@/domain/startbereiche';
import { WUNSCH_SORTIERUNGEN, type WunschSortierung } from '@/domain/wunschliste';
import type { StartEinstellungen } from '@/start/startEinstellungen';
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
 * Blatt „Deine Startseite“ (REQ-178): Bereiche ziehen und ein- oder ausblenden, Sortierung der Wunschliste (REQ-179).
 * Alles ist Entwurf, bis der Nutzer „Speichern“ antippt.
 */
export default function BlattStartseite({ stand, geladen, onSpeichern, onSchliessen }: Props) {
  // `null`, solange nichts geändert wurde: dann gilt der gespeicherte Stand.
  const [neueReihenfolge, setNeueReihenfolge] = useState<StartbereichId[] | null>(null);
  const [neueSortierung, setNeueSortierung] = useState<WunschSortierung | null>(null);
  const reihenfolge = neueReihenfolge ?? stand.reihenfolge;
  const sortierung = neueSortierung ?? stand.sortierung;
  const haken = useHakenEntwurf(stand.reihenfolge.filter((id) => !stand.ausgeblendet.includes(id)));

  return (
    <AnpassenBlatt
      titel={STARTSEITE_TITEL}
      attribute={attribute}
      hinweis={haken.hinweis}
      geladen={geladen}
      onSpeichern={() => onSpeichern({ reihenfolge, ausgeblendet: reihenfolge.filter((id) => !haken.an(id)), sortierung })}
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
            <div role="group" aria-label="Sortierung der Wunschliste" style={sortierungStil}>
              <span style={sortierungTextStil}>Sortierung</span>
              {WUNSCH_SORTIERUNGEN.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={s.id === sortierung}
                  data-wunsch-sortierung={s.id}
                  onClick={() => setNeueSortierung(s.id)}
                  {...stilRolle('reiter')}
                  style={{ ...kapselStil(s.id === sortierung), ...sortierPilleStil }}
                >
                  {s.name}
                </button>
              ))}
            </div>
          ) : null
        }
      >
        {(b) => <HakenZeile name={b.name} an={haken.an(b.id)} onUmschalten={() => haken.umschalten(b.id)} attribute={{ 'data-startseite-bereich': b.id }} />}
      </SortierListe>
    </AnpassenBlatt>
  );
}

const sortierungStil: CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: abstand('s') };
const sortierungTextStil: CSSProperties = { ...textstufe('meta'), color: detailsFarbe('zeileBezeichnung') };
const sortierPilleStil: CSSProperties = { ...textstufe('meta'), lineHeight: 1, padding: `0 ${abstand('m')}` };
