import type { CSSProperties } from 'react';
import CoverPlatzhalter from '@/components/CoverPlatzhalter';
import { buchFormAttr, coverFlaecheStilFuer } from '@/components/coverFlaeche';
import { RueckfragefensterOhneZurueck, hauptKnopfStil, nebenKnopfStil, rueckfrageTextStil } from '@/components/Rueckfragefenster';
import { formatText } from '@/domain/ausgabe';
import type { Buch } from '@/domain/buch';
import { abstand, rueckfrageFarbe, textstufe } from '@/theme';

/** Wortlaut der Rückfrage (REQ-126, Auslegung). */
export const DUPLIKAT_TEXT = 'Dieses Buch hast du schon';

const COVER_BREITE = 64;
const COVER_HOEHE = 96;

const ueberschriftStil: CSSProperties = {
  ...rueckfrageTextStil,
  ...textstufe('abschnitt'),
  fontWeight: 700,
  lineHeight: 1.25,
  color: rueckfrageFarbe('titel'),
};

const buchZeileStil: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: abstand('m'),
  marginTop: abstand('l'),
};

const coverStil: CSSProperties = {
  ...coverFlaecheStilFuer(COVER_BREITE, COVER_HOEHE),
  flex: '0 0 auto',
  display: 'block',
  objectFit: 'cover',
};

const buchtitelStil: CSSProperties = {
  margin: 0,
  ...textstufe('titel'),
  fontWeight: 600,
  lineHeight: 1.3,
  overflowWrap: 'break-word',
  color: rueckfrageFarbe('buchtitel'),
};

const formatStil: CSSProperties = {
  margin: `${abstand('xs')} 0 0`,
  ...textstufe('meta'),
  color: rueckfrageFarbe('format'),
};

interface Props {
  /** Das vorhandene Buch (bei mehreren das zuletzt eingetragene). */
  vorhanden: Buch;
  /** Frontcover des vorhandenen Buches; ohne Cover der Cover-Platzhalter (REQ-010). */
  cover?: string;
  onTrotzdemAnlegen: () => void;
  onVorhandenesOeffnen: () => void;
  /** „Abbrechen“ und Antippen außerhalb: nur schließen. Android-Zurück behandelt der Manuelle Eintrag. */
  onAbbrechen: () => void;
}

/** Rückfrage „Dieses Buch hast du schon“ beim Anlegen eines Buches (REQ-126). */
export default function DuplikatFenster({ vorhanden, cover, onTrotzdemAnlegen, onVorhandenesOeffnen, onAbbrechen }: Props) {
  const format = formatText(vorhanden);
  return (
    <RueckfragefensterOhneZurueck name={DUPLIKAT_TEXT} kennung="duplikat" onSchliessen={onAbbrechen}>
      <p data-duplikat-text="" style={ueberschriftStil}>
        {DUPLIKAT_TEXT}
      </p>
      <div data-duplikat-buch={vorhanden.id} style={buchZeileStil}>
        {cover ? (
          <img data-duplikat-cover="" {...buchFormAttr(COVER_BREITE)} src={cover} alt={vorhanden.titel} style={coverStil} />
        ) : (
          <CoverPlatzhalter breite={COVER_BREITE} hoehe={COVER_HOEHE} buchfarbe={vorhanden.buchfarbe} />
        )}
        <div style={{ minWidth: 0 }}>
          <p data-duplikat-titel="" style={buchtitelStil}>
            {vorhanden.titel}
          </p>
          {format ? (
            <p data-duplikat-format="" style={formatStil}>
              {format}
            </p>
          ) : null}
        </div>
      </div>
      <button type="button" data-duplikat-anlegen="" onClick={onTrotzdemAnlegen} style={hauptKnopfStil}>
        Trotzdem anlegen
      </button>
      <button type="button" data-duplikat-oeffnen="" onClick={onVorhandenesOeffnen} style={nebenKnopfStil}>
        Vorhandenes öffnen
      </button>
      <button type="button" data-duplikat-abbrechen="" onClick={onAbbrechen} style={nebenKnopfStil}>
        Abbrechen
      </button>
    </RueckfragefensterOhneZurueck>
  );
}
