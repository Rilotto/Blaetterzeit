import type { CSSProperties } from 'react';
import { abstand, buchdetailsFarbe, seitenanzeigePunkt } from '@/theme';
import { SEITENANZEIGE_HOEHE } from './masse';
import type { Buchseite } from './wenden';

// Maße nach Bildvorlage des CEO: aktive Markierung als Pille, die andere als Punkt. Orientierungswerte.
const MARKIERUNG = 8;
const PILLE_BREITE = 26;
/** Breite der Schaltflächen: mindestens die zentrale Tippfläche (REQ-065), damit sich beide nicht überdecken. */
const TASTE_BREITE = 48;

const leisteStil: CSSProperties = { display: 'flex', justifyContent: 'center', height: `${SEITENANZEIGE_HOEHE}px` };

const tasteStil = (links: boolean, aktiv: boolean): CSSProperties => ({
  boxSizing: 'border-box',
  display: 'flex',
  alignItems: 'center',
  justifyContent: links ? 'flex-end' : 'flex-start',
  // Gleicher Außenrand neben beiden Markierungen: Das Paar steht genau mittig, egal welche Seite aktiv ist.
  width: `${TASTE_BREITE + (aktiv ? PILLE_BREITE - MARKIERUNG : 0)}px`,
  height: '100%',
  margin: 0,
  padding: links ? `0 ${abstand('xs')} 0 0` : `0 0 0 ${abstand('xs')}`,
  border: 'none',
  background: 'none',
  cursor: 'pointer',
  touchAction: 'manipulation',
  WebkitTapHighlightColor: 'transparent',
});

const markierungStil = (aktiv: boolean): CSSProperties => ({
  display: 'block',
  flex: '0 0 auto',
  width: `${aktiv ? PILLE_BREITE : MARKIERUNG}px`,
  height: `${MARKIERUNG}px`,
  borderRadius: `${MARKIERUNG / 2}px`,
  backgroundColor: aktiv ? buchdetailsFarbe('seitenanzeigeAktiv') : seitenanzeigePunkt,
});

const SEITEN: { seite: Buchseite; name: string }[] = [
  { seite: 'cover', name: 'Cover zeigen' },
  { seite: 'rueckseite', name: 'Rückseite zeigen' },
];

/** Seitenanzeige unter dem Buch (REQ-168): links Cover, rechts Rückseite; Antippen wechselt die Seite. */
export default function Seitenanzeige({ seite, onSeite }: { seite: Buchseite; onSeite: (seite: Buchseite) => void }) {
  return (
    <div data-seitenanzeige="" role="group" aria-label="Seite des Buches" style={leisteStil}>
      {SEITEN.map((s, i) => {
        const aktiv = s.seite === seite;
        return (
          <button
            key={s.seite}
            type="button"
            data-seite={s.seite}
            aria-label={s.name}
            aria-current={aktiv ? 'true' : undefined}
            onClick={() => (aktiv ? undefined : onSeite(s.seite))}
            style={tasteStil(i === 0, aktiv)}
          >
            <span data-markierung={aktiv ? 'pille' : 'punkt'} style={markierungStil(aktiv)} />
          </button>
        );
      })}
    </div>
  );
}
