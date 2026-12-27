import { useState, type CSSProperties } from 'react';
import Himmelskopf from '@/fensterplatz/Himmelskopf';
import Kopfzeile from '@/buchdetails/Kopfzeile';
import Uebersicht from '@/buecher/Uebersicht';
import { beendetText } from '@/domain/ausgabe';
import type { Buch } from '@/domain/buch';
import { beendeteBuecherImJahr, gelesenSortiert, gelesenSortierText, gelesenSortierungUmschalten, gelesenTitel, STANDARD_GELESEN_SORTIERUNG } from '@/domain/startseite';
import { useZurueckTaste } from '@/plattform/zurueckTaste';
import type { AnsichtRepository } from '@/storage';
import { abstand, bildschirmrandPx, listenFarbe, stilRolle, ueberschrift, ueberschriftAttr } from '@/theme';

/** Kennung der gemerkten Ansicht Raster/Liste (REQ-037) dieser Übersicht. */
export const GELESEN_LISTE_ID = 'gelesen-jahr';

const kopfStil: CSSProperties = { display: 'flex', alignItems: 'center', gap: abstand('m'), padding: `${abstand('l')} ${bildschirmrandPx}px 0` };
const ueberschriftStil: CSSProperties = {
  minWidth: 0,
  margin: 0,
  ...ueberschrift('seite'),
  fontWeight: 700,
  lineHeight: 1.2,
  overflowWrap: 'break-word',
  color: listenFarbe('ueberschrift'),
};

interface Props {
  jahr: number;
  buecher: Buch[] | undefined;
  frontcover?: Record<string, string>;
  ansichtRepository: AnsichtRepository;
  /** Suchbegriff; bleibt beim Wechsel in die Buchdetails und zurück erhalten (wie REQ-098). */
  suche: string;
  onSuche: (s: string) => void;
  onBuchAntippen: (buch: Buch) => void;
  /** Zurück-Pfeil bzw. Android-Zurück: Startseite (REQ-123). */
  onZurueck: () => void;
}

/**
 * Übersicht „Gelesen <Jahr>“ (REQ-123) nach dem Muster der geöffneten Liste (REQ-098): Raster/Liste, Suchfeld,
 * Anzahl, Sortierknopf „Zuletzt beendet“ ↔ „A–Z“; ohne Plus, Filterleiste und Stift; Abschlussdatum je Buch.
 * Die Sortierung beginnt bei jedem Öffnen mit „Zuletzt beendet“.
 */
export default function GelesenUebersicht({ jahr, buecher, frontcover, ansichtRepository, suche, onSuche, onBuchAntippen, onZurueck }: Props) {
  const [sortierung, setSortierung] = useState(STANDARD_GELESEN_SORTIERUNG);
  const verlassen = useZurueckTaste(() => {
    onZurueck();
    return false;
  });
  const zurueck = () => {
    verlassen();
    onZurueck();
  };
  const titel = gelesenTitel(jahr);
  return (
    <div data-gelesen-uebersicht={jahr} data-sortierung={sortierung}>
      <Uebersicht
        listeId={GELESEN_LISTE_ID}
        listenname={titel}
        filter={[]}
        buecher={buecher}
        frontcover={frontcover}
        ansichtRepository={ansichtRepository}
        suche={suche}
        onSuche={onSuche}
        onFilter={() => {}}
        onBuchAntippen={(b) => {
          verlassen();
          onBuchAntippen(b);
        }}
        kopf={
          <Himmelskopf>
            <Kopfzeile onZurueck={zurueck} />
            <header style={kopfStil}>
              <h1 data-gelesen-titel="" {...ueberschriftAttr} {...stilRolle('seitentitel')} style={ueberschriftStil}>
                {titel}
              </h1>
            </header>
          </Himmelskopf>
        }
        ohneFilterleiste
        auswahl={(alle) => gelesenSortiert(beendeteBuecherImJahr(alle, jahr), sortierung)}
        sortierung={{ text: gelesenSortierText(sortierung), onAntippen: () => setSortierung(gelesenSortierungUmschalten) }}
        datum={(b) => beendetText(b.beendetAm)}
      />
    </div>
  );
}
