import { useState } from 'react';
import BlattUnten from '@/buchdetails/BlattUnten';
import { sucheEintraege, type Katalog, type KatalogArt } from '@/domain/katalog';
import { abstand, auswahlFarbe, textstufe } from '@/theme';
import { EintragPillen, Fuss, Suchfeld, angezeigt, ueberschriftStil } from './bausteine';
import { AUSWAHL_TEXTE, favoritenText } from './texte';

interface Props {
  art: KatalogArt;
  katalog: Katalog;
  onSichern: (favoriten: string[]) => void;
  onSchliessen: () => void;
}

/** Fenster „Favoriten auswählen“ (REQ-172). */
export default function FavoritenFenster({ art, katalog, onSichern, onSchliessen }: Props) {
  const [favoriten, setFavoriten] = useState(katalog.favoriten);
  const [suche, setSuche] = useState('');
  const texte = AUSWAHL_TEXTE[art];
  const pillen = {
    gewaehlt: new Set(favoriten),
    mitStern: true,
    onAntippen: (n: string) => setFavoriten((alt) => (alt.includes(n) ? alt.filter((f) => f !== n) : [...alt, n])),
  };
  const unveraendert = favoriten.length === katalog.favoriten.length && favoriten.every((f, i) => f === katalog.favoriten[i]);
  return (
    <BlattUnten
      titel="Favoriten auswählen"
      onSchliessen={onSchliessen}
      nurInhaltScrollt
      hoch
      ohneAbdunklung
      ebene={1}
      attribute={{ 'data-favoriten-fenster': '' }}
      oben={
        <>
          <p style={{ margin: `0 0 ${abstand('m')}`, ...textstufe('text'), lineHeight: 1.3, color: auswahlFarbe('zaehler') }}>Tippe an, was ganz oben stehen soll.</p>
          <Suchfeld beschriftung={`${texte.einzahl} suchen`} wert={suche} onWert={setSuche} />
        </>
      }
      fuss={<Fuss zaehler={favoritenText(favoriten.length)} knopf="Sichern" gesperrt={unveraendert} onAntippen={() => onSichern(favoriten)} />}
    >
      {suche.trim() ? (
        <EintragPillen namen={sucheEintraege(katalog, suche)} {...pillen} />
      ) : (
        katalog.abschnitte
          .filter((a) => a.eintraege.length > 0)
          .map((a) =>
            texte.mitAbschnitten ? (
              <section key={a.id} data-auswahl-abschnitt={a.id} style={{ marginBottom: abstand('l') }}>
                <h3 style={ueberschriftStil}>{a.name}</h3>
                <EintragPillen namen={angezeigt(katalog, a)} {...pillen} />
              </section>
            ) : (
              <EintragPillen key={a.id} namen={angezeigt(katalog, a)} {...pillen} />
            ),
          )
      )}
    </BlattUnten>
  );
}
