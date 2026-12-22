import type { CSSProperties } from 'react';
import { fensterStil, hauptKnopfStil, hintergrundStil, useFensterSchliessen } from '@/components/Rueckfragefenster';
import type { VersionsAenderungen } from '@/domain/aenderungen';
import { abstand, farbVariablen, rubrikFarbe, stilRolle, textstufe } from '@/theme';
import AenderungsListe from './AenderungsListe';

// Immer in „Pergament“ (REQ-165, Ausnahme zu REQ-068): Das Fenster setzt die Farbvariablen dieses Designs für sich und
// seinen Inhalt neu. Abdunklung und App dahinter bleiben im gewählten Farbdesign.
const updateFensterStil = (): CSSProperties => ({
  ...(farbVariablen('klassisch') as CSSProperties),
  ...fensterStil,
  display: 'flex',
  flexDirection: 'column',
  // Nur der Inhalt scrollt; Überschrift und Knopf bleiben sichtbar (AK-8).
  overflowY: 'hidden',
  padding: `${abstand('xl')} ${abstand('l')} ${abstand('l')}`,
  backgroundColor: rubrikFarbe('hintergrund'),
  color: rubrikFarbe('dunkelbraun'),
});

const titelStil: CSSProperties = {
  flex: '0 0 auto',
  margin: `0 0 ${abstand('s')}`,
  ...textstufe('seite'),
  fontWeight: 700,
  lineHeight: 1.25,
  overflowWrap: 'break-word',
  color: rubrikFarbe('dunkelbraun'),
};

const inhaltStil: CSSProperties = { flex: '1 1 auto', minHeight: 0, overflowY: 'auto' };

interface Props {
  /** Name aus dem Profil (REQ-107); ohne Namen „Hey, das ist neu:“. */
  name?: string;
  /** Versionen mit ihren Änderungen, neueste zuerst. */
  versionen: VersionsAenderungen[];
  /** „Alles klar“, Tippen außerhalb und Android-Zurück. */
  onSchliessen: () => void;
}

/** Fenster „Hey <Name>, das ist neu:“ nach einem Update (REQ-165). */
export default function UpdateFenster({ name, versionen, onSchliessen }: Props) {
  const schliessen = useFensterSchliessen(onSchliessen);
  const titel = name ? `Hey ${name}, das ist neu:` : 'Hey, das ist neu:';
  return (
    <>
      <div data-update-hintergrund="" onClick={schliessen} style={hintergrundStil} />
      <div role="dialog" aria-modal="true" aria-label={titel} data-update-fenster="" {...stilRolle('blatt')} style={updateFensterStil()}>
        <h2 data-update-titel="" style={titelStil}>
          {titel}
        </h2>
        <div data-update-inhalt="" style={inhaltStil}>
          <AenderungsListe versionen={versionen} kompakt />
        </div>
        <button type="button" data-update-schliessen="" onClick={schliessen} style={{ ...hauptKnopfStil, flex: '0 0 auto' }}>
          Alles klar
        </button>
      </div>
    </>
  );
}
