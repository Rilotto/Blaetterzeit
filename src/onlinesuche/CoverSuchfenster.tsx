// Fenster „Cover online suchen“ (REQ-118) mit Sprachfilter (REQ-119); Rahmen und Suche wie „Online suchen“.
import type { CSSProperties } from 'react';
import { COVER_SEITE, type CoverSeite, type CoverSuche, type CoverSuchlauf, type CoverZusatz } from '@/barcode/suche';
import { isbnNormalisieren } from '@/barcode/isbn';
import { COVER_QUELLEN_NAME, type Treffer } from '@/barcode/treffer';
import { unterformatName } from '@/domain/ausgabe';
import type { EinstellungRepository } from '@/storage';
import { coverBildStil, coverRahmenStil, quelleStil, Suchblatt, type Trefferseite } from './Suchfenster';

/** Hinweis ohne Cover (REQ-118, AK-10); ohne Internet wie „Online suchen“ („Keine Internetverbindung“, AK-11). */
export const KEIN_COVER_HINWEIS = 'Kein Cover gefunden';

/** Vorbelegung der Suchzeile (REQ-118): ISBN, sonst Titel und Autor durch ein Leerzeichen getrennt, sonst leer. */
export function coverSuchtext(angaben: { isbn?: string; titel?: string; autor?: string }): string {
  const isbn = angaben.isbn?.trim();
  if (isbn) return isbn;
  return [angaben.titel, angaben.autor]
    .map((w) => w?.trim() ?? '')
    .filter((w) => w !== '')
    .join(' ');
}

interface Props {
  suche: CoverSuche;
  /** Vorbelegung der Suchzeile (siehe {@link coverSuchtext}); nicht leer: Suche startet sofort. */
  vorbelegung: string;
  /** Titel und Autor des Buches bzw. der Eingaben für die Zusatzsuche bei ISBN-Suchtext (REQ-118 AK-18). */
  zusatz?: CoverZusatz;
  einstellungRepository?: EinstellungRepository;
  /** Zurück-Pfeil, Android-Zurück-Taste, Herunterziehen: Fenster zu, nichts geändert (REQ-118, AK-15). */
  onZurueck: () => void;
  /** Cover angetippt (Data-URL, noch nicht zugeschnitten); das Fenster ist dann bereits geschlossen. */
  onWahl: (cover: string) => void;
}

const quelleUnterCoverStil: CSSProperties = { ...quelleStil, marginTop: '4px', textAlign: 'center' };

/** Beschriftung unter einem Cover (REQ-118 AK-7/AK-23): „<Format> · <Quelle>“, ohne bestimmbares Format nur die Quelle. */
export function coverBeschriftung(t: Pick<Treffer, 'quelle' | 'coverFormat'>): string {
  const format = unterformatName(t.coverFormat);
  return format ? `${format} · ${COVER_QUELLEN_NAME[t.quelle]}` : COVER_QUELLEN_NAME[t.quelle];
}

/** Zusatz nur bei ISBN-Suchtext und vorhandenem Titel (REQ-118 AK-18); sonst nichts. */
export function zusatzFuer(text: string, zusatz: CoverZusatz | undefined): CoverZusatz | undefined {
  return isbnNormalisieren(text) && zusatz?.titel?.trim() ? zusatz : undefined;
}

const nurMitCover = (t: Treffer[]) => t.filter((x) => !!x.angaben.cover);

/** Seite eines Suchlaufs als {@link Trefferseite} mit „Mehr laden“, solange es weitere geben kann. */
function alsTrefferseite(lauf: CoverSuchlauf, seite: CoverSeite): Trefferseite {
  return {
    treffer: nurMitCover(seite.treffer),
    ...(seite.weitere ? { mehr: async () => alsTrefferseite(lauf, await lauf.naechste(COVER_SEITE)) } : {}),
  };
}

function coverKachel(t: Treffer) {
  return (
    <>
      <span data-buch-form="112" style={coverRahmenStil}>
        <img src={t.angaben.cover} alt="" data-treffer-cover="" style={coverBildStil} />
      </span>
      <span data-treffer-quelle="" style={quelleUnterCoverStil}>
        {coverBeschriftung(t)}
      </span>
    </>
  );
}

/**
 * Fenster „Cover online suchen“ (REQ-118): Sprachfilter, Suchzeile mit Vorbelegung und Autostart, Raster mit bis zu
 * 15 Covern (nur Treffer mit Cover), darunter klein die Quelle.
 */
export default function CoverSuchfenster({ suche, vorbelegung, zusatz, einstellungRepository, onZurueck, onWahl }: Props) {
  const suchen = async (text: string, sprachen: readonly string[]): Promise<Trefferseite> => {
    const z = zusatzFuer(text, zusatz);
    if (suche.starten) {
      const lauf = z ? suche.starten(text, sprachen, z) : suche.starten(text, sprachen);
      return alsTrefferseite(lauf, await lauf.naechste(COVER_SEITE));
    }
    // Einfache Suche ohne Nachladen: alle gelieferten Cover, seitenweise angezeigt.
    return { treffer: nurMitCover(await (z ? suche.suchen(text, sprachen, z) : suche.suchen(text, sprachen))) };
  };
  return (
    <Suchblatt
      art="cover"
      titel="Cover online suchen"
      suchen={suchen}
      seitengroesse={COVER_SEITE}
      keineTrefferHinweis={KEIN_COVER_HINWEIS}
      vorbelegung={vorbelegung}
      einstellungRepository={einstellungRepository}
      rasterName="Gefundene Cover"
      kachel={coverKachel}
      kachelName={(t) => `Cover: ${coverBeschriftung(t)}`}
      onZurueck={onZurueck}
      onWahl={(t) => {
        if (t.angaben.cover) onWahl(t.angaben.cover);
      }}
    />
  );
}
