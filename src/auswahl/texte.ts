import { OBERGRENZE, type KatalogArt } from '@/domain/katalog';
import type { EinstellungSchluessel } from '@/storage';

interface Texte {
  /** Titel des Auswahlfensters. */
  titel: string;
  /** Einzelner Eintrag, z. B. „Genre suchen“. */
  einzahl: string;
  /** Titel des Fensters zum Anlegen. */
  neu: string;
  /** Satzanfang der Rückfrage beim Löschen. */
  mitArtikel: string;
  schluessel: EinstellungSchluessel;
  /** Mit aufklappbaren Abschnitten (Tropes, Inhaltswarnungen). */
  mitAbschnitten: boolean;
}

/** Texte und Speicherschlüssel je Liste (REQ-170 bis REQ-173). */
export const AUSWAHL_TEXTE: Record<KatalogArt, Texte> = {
  genres: { titel: 'Genres', einzahl: 'Genre', neu: 'Neues Genre', mitArtikel: 'Das Genre', schluessel: 'katalogGenres', mitAbschnitten: false },
  tropes: { titel: 'Tropes', einzahl: 'Trope', neu: 'Neuer Trope', mitArtikel: 'Der Trope', schluessel: 'katalogTropes', mitAbschnitten: true },
  inhaltswarnungen: {
    titel: 'Inhaltswarnungen',
    einzahl: 'Warnung',
    neu: 'Neue Warnung',
    mitArtikel: 'Die Warnung',
    schluessel: 'katalogInhaltswarnungen',
    mitAbschnitten: true,
  },
};

export const KEINE_WARNUNGEN_KNOPF = 'Nichts, wovor zu warnen ist';

export const zaehlerText = (art: KatalogArt, anzahl: number): string => {
  const grenze = OBERGRENZE[art];
  return grenze === undefined ? `${anzahl} ausgewählt` : `${anzahl} von ${grenze}`;
};

export const favoritenText = (anzahl: number): string => (anzahl === 1 ? '1 Favorit' : `${anzahl} Favoriten`);

const beiBuechern = (n: number): string => (n === 1 ? '1 Buch' : `${n} Büchern`);

export const verwendungText = (n: number): string => (n === 0 ? 'nicht verwendet' : `in ${beiBuechern(n)}`);

/** Rückfrage „‚Chick-Lit‘ wirklich löschen?“, bei Verwendung mit zweiter Zeile (REQ-173). */
export const eintragLoeschenText = (art: KatalogArt, name: string, anzahl: number): string =>
  `„${name}“ wirklich löschen?${anzahl > 0 ? `\n${AUSWAHL_TEXTE[art].mitArtikel} wird auch bei ${beiBuechern(anzahl)} entfernt.` : ''}`;

export const abschnittLoeschenText = (name: string, mitEintraegen: boolean): string =>
  `„${name}“ wirklich löschen?${mitEintraegen ? '\nSeine Einträge kommen nach „Allgemein“.' : ''}`;
