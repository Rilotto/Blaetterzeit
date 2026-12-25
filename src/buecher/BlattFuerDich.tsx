import { useState } from 'react';
import AnpassenBlatt, { HINWEIS_MS, useHakenEntwurf } from '@/profil/AnpassenBlatt';
import { zeileNameStil, zeileStil } from '@/profil/blattStil';
import SortierListe, { HakenZeile, ZEILEN_RASTER } from '@/profil/SortierListe';
import Umschaltleiste from '@/profil/Umschaltleiste';
import { detailsFarbe, stilRolle } from '@/theme';
import { geordneteAbschnitte, sichtbareAbschnitte, type AbschnittDefinition } from './abschnitte';
import { personalisierbarerFilterName } from './filterKonfiguration';

export { MINDESTENS_EINER_HINWEIS } from '@/profil/AnpassenBlatt';
/** Titel des Blatts (REQ-114). */
export const FUER_DICH_TITEL = `„${personalisierbarerFilterName}“ anpassen`;
/** So lange bleibt der Hinweis „Mindestens ein Abschnitt …“ sichtbar. */
export const FUER_DICH_HINWEIS_MS = HINWEIS_MS;
/** Zeilenraster in px, falls die Zeilen nicht messbar sind (REQ-155). */
export const FUER_DICH_ZEILEN_RASTER = ZEILEN_RASTER;

type Reiter = 'abschnitte' | 'pillen';
const REITER: readonly { id: Reiter; name: string }[] = [
  { id: 'abschnitte', name: 'Abschnitte' },
  { id: 'pillen', name: 'Pillen' },
];

const attribute = {
  hintergrund: { 'data-fuer-dich-hintergrund': '' },
  blatt: { 'data-blatt-fuer-dich': '' },
  titel: { 'data-fuer-dich-titel': '' },
  schliessen: { 'data-fuer-dich-schliessen': '' },
  speichern: { 'data-fuer-dich-speichern': '' },
  hinweis: { 'data-fuer-dich-hinweis': '' },
};

interface Props {
  /** Abschnitte der Seite „Bücher“ in Seitenreihenfolge (zentrale Liste). */
  abschnitte: readonly AbschnittDefinition[];
  /** Gespeicherte ausgeblendete Abschnitts-IDs. */
  ausgeblendet: readonly string[];
  /** Gespeicherte Reihenfolge der Abschnitts-IDs (REQ-155); leer = Standardreihenfolge. */
  reihenfolge?: readonly string[];
  /** Neue Reihenfolge nach dem Ziehen (REQ-155): gilt sofort, unabhängig von „Speichern“. */
  onReihenfolge?: (reihenfolge: string[]) => void;
  /** Filterpillen in ihrer aktuellen Reihenfolge (REQ-180). */
  pillen: readonly { id: string; name: string }[];
  /** Neue Reihenfolge der Pillen: gilt sofort, unabhängig von „Speichern“ (REQ-180). */
  onPillenReihenfolge: (reihenfolge: string[]) => void;
  /** Ob die gespeicherte Auswahl schon geladen ist; vorher ist „Speichern“ ohne Wirkung. */
  geladen?: boolean;
  /** „Speichern“: neue ausgeblendete IDs (nur bekannte Abschnitte). */
  onSpeichern: (ausgeblendet: string[]) => void;
  /** Schließen ohne Speichern (X, Zurück-Taste, Herunterziehen, Tippen außerhalb): Haken verwerfen. */
  onSchliessen: () => void;
}

/**
 * Blatt „„Für dich“ anpassen“: „Abschnitte“ mit Haken, die „Speichern“ übernimmt (REQ-114), und Reihenfolge per Griff
 * (REQ-155); „Pillen“ mit der Reihenfolge der Filterleiste (REQ-180). Öffnet immer mit „Abschnitte“.
 */
export default function BlattFuerDich({
  abschnitte,
  ausgeblendet,
  reihenfolge = [],
  onReihenfolge,
  pillen,
  onPillenReihenfolge,
  geladen = true,
  onSpeichern,
  onSchliessen,
}: Props) {
  const [reiter, setReiter] = useState<Reiter>('abschnitte');
  const haken = useHakenEntwurf(sichtbareAbschnitte(abschnitte, ausgeblendet).map((a) => a.id));

  return (
    <AnpassenBlatt
      titel={FUER_DICH_TITEL}
      attribute={attribute}
      hinweis={haken.hinweis && reiter === 'abschnitte'}
      geladen={geladen}
      onSpeichern={() => onSpeichern(abschnitte.filter((a) => !haken.an(a.id)).map((a) => a.id))}
      onSchliessen={onSchliessen}
    >
      <Umschaltleiste
        eintraege={REITER}
        aktiv={reiter}
        onWaehlen={setReiter}
        label="Was anpassen"
        knopfAttribute={(id) => ({ 'data-fuer-dich-reiter': id })}
      />
      {reiter === 'abschnitte' ? (
        <SortierListe
          key="abschnitte"
          eintraege={geordneteAbschnitte(abschnitte, reihenfolge)}
          name={(a) => a.titel}
          verschiebbar={geladen && onReihenfolge !== undefined}
          onReihenfolge={(ids) => onReihenfolge?.(ids)}
          label={`Abschnitte in „${personalisierbarerFilterName}“`}
          listeAttribute={{ 'data-fuer-dich-liste': '' }}
          zeileAttribute={(id) => ({ 'data-fuer-dich-zeile': id })}
          griffAttribute={(id) => ({ 'data-fuer-dich-griff': id })}
        >
          {(a) => (
            <HakenZeile
              name={a.titel}
              an={haken.an(a.id)}
              onUmschalten={() => haken.umschalten(a.id)}
              attribute={{ 'data-fuer-dich-abschnitt': a.id }}
              nameAttribute={{ 'data-fuer-dich-name': '' }}
            />
          )}
        </SortierListe>
      ) : (
        <SortierListe
          key="pillen"
          eintraege={pillen}
          name={(p) => p.name}
          verschiebbar={geladen}
          onReihenfolge={onPillenReihenfolge}
          label="Reihenfolge der Pillen"
          listeAttribute={{ 'data-pillen-liste': '' }}
          zeileAttribute={(id) => ({ 'data-pillen-zeile': id })}
          griffAttribute={(id) => ({ 'data-pillen-griff': id })}
        >
          {(p) => (
            <div {...stilRolle('eintrag')} style={pilleStil}>
              <span style={zeileNameStil}>{p.name}</span>
            </div>
          )}
        </SortierListe>
      )}
    </AnpassenBlatt>
  );
}

const pilleStil = {
  ...zeileStil(false),
  flex: '1 1 auto',
  minWidth: 0,
  cursor: 'default',
  backgroundColor: detailsFarbe('kachelGewaehltFlaeche'),
};
