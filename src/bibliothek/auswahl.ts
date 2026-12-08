// Bücherauswahl (REQ-137): Filter, Gruppierung, Kennzeichnung und Haken. Reine Logik ohne UI; Filter und
// Sortierungen sind austauschbare Bausteine (Konzept, Architektur-Leitplanken).
import { autorSchluessel, autorText, autorVergleich, hatAutor, STANDARD_AUTORFORMAT, titelOderAutorPasst, type Autorformat } from '@/domain/autor';
import type { Buch } from '@/domain/buch';
import { istBandnummer } from '@/domain/buch';
import type { Liste, Zugehoerigkeit } from '@/domain/listen';
import { alphabetisch } from '@/domain/uebersicht';

export type AuswahlPille = 'buecher' | 'sagas' | 'autoren' | 'sammlungen' | 'nicht';
export const AUSWAHL_PILLEN: readonly { id: AuswahlPille; text: string }[] = [
  { id: 'buecher', text: 'Bücher' },
  { id: 'sagas', text: 'Sagas' },
  { id: 'autoren', text: 'Autoren' },
  { id: 'sammlungen', text: 'Sammlungen' },
  { id: 'nicht', text: 'Nicht ausgestellt' },
];
export type AuswahlSortierung = 'az' | 'genre';
export const sortierknopfText = (s: AuswahlSortierung): string => (s === 'genre' ? 'Genre' : 'A–Z');
/** Sortierknopf nur bei „Bücher“ und „Nicht ausgestellt“ (Auslegung). */
export const mitSortierknopf = (p: AuswahlPille): boolean => p === 'buecher' || p === 'nicht';

export const EINZELBAENDE = 'Einzelbände';
export const OHNE_GENRE = 'Ohne Genre';
export const OHNE_AUTOR = 'Ohne Autor';
export const KEINE_BUECHER = 'Keine Bücher gefunden';
export const AUSBLENDEN_TEXT = 'Bücher ausblenden, die schon in dieser Bibliothek sind';

export type Kennzeichnung = 'In dieser Bibliothek' | 'Nicht ausgestellt';

/** Kennzeichnung je Buch (REQ-137): ausgestellt → „In dieser Bibliothek“, nur in der Liste → „Nicht ausgestellt“. */
export function kennzeichnung(buchId: string, inListe: ReadonlySet<string>, ausgestellt: ReadonlySet<string>): Kennzeichnung | null {
  if (ausgestellt.has(buchId)) return 'In dieser Bibliothek';
  if (inListe.has(buchId)) return 'Nicht ausgestellt';
  return null;
}

/** Fußzeile (REQ-137, Auslegung). */
export const aenderungenText = (n: number): string => (n === 0 ? 'Noch keine Änderungen' : n === 1 ? '1 Änderung' : `${n} Änderungen`);

/** Haken eines Buches: in der Liste XOR umgeschaltet. */
export const hakenGesetzt = (buchId: string, inListe: ReadonlySet<string>, umgeschaltet: ReadonlySet<string>): boolean =>
  inListe.has(buchId) !== umgeschaltet.has(buchId);

export interface AuswahlEingabe {
  buecher: readonly Buch[];
  listen: readonly Liste[];
  zug: readonly Zugehoerigkeit[];
  inListe: ReadonlySet<string>;
  ausgestellt: ReadonlySet<string>;
  pille: AuswahlPille;
  suche: string;
  ausblenden: boolean;
  sortierung: AuswahlSortierung;
  /** Geöffnete Sammlung (Pille „Sammlungen“). */
  sammlungId?: string;
  /** Anzeigeformat der Gruppenüberschriften „Autoren“ (REQ-156); ohne Angabe „Vorname Nachname“. */
  autorformat?: Autorformat;
}

export interface AuswahlGruppe {
  titel: string;
  buecher: Buch[];
}

export interface AuswahlErgebnis {
  /** Pille „Sammlungen“ ohne geöffnete Sammlung: die Sammlungen mit Anzahl. */
  sammlungen?: { liste: Liste; anzahl: number }[];
  gruppen: AuswahlGruppe[];
  /** Anzahl der angezeigten Bücher. */
  anzahl: number;
}

const vergleich = new Intl.Collator('de', { sensitivity: 'base', numeric: true });

/** Liste der Bücher für Pille, Suche, Schalter und Sortierung (REQ-137). */
export function auswahlListe(e: AuswahlEingabe): AuswahlErgebnis {
  const q = e.suche.trim().toLowerCase();
  // Suche in Titel und Autor gemeinsam (wie bisher „<Titel> <Autor>“); Autor in beiden Reihenfolgen (REQ-156).
  let bs = e.buecher.filter((b) => !q || titelOderAutorPasst(b.titel, b, q));
  if (e.ausblenden) bs = bs.filter((b) => !e.inListe.has(b.id));
  if (e.pille === 'nicht') bs = bs.filter((b) => e.inListe.has(b.id) && !e.ausgestellt.has(b.id));
  if (e.pille === 'sammlungen') {
    const samm = e.listen.filter((l) => l.art === 'sammlung');
    if (!e.sammlungId || !samm.some((l) => l.id === e.sammlungId)) {
      return {
        sammlungen: [...samm]
          .sort((a, b) => vergleich.compare(a.name, b.name))
          .map((liste) => ({ liste, anzahl: e.zug.filter((z) => z.listeId === liste.id && e.buecher.some((b) => b.id === z.buchId)).length })),
        gruppen: [],
        anzahl: 0,
      };
    }
    const ids = new Set(e.zug.filter((z) => z.listeId === e.sammlungId).map((z) => z.buchId));
    bs = bs.filter((b) => ids.has(b.id));
  }
  const gruppenNach = (schluessel: (b: Buch) => string[], ordnen: (a: string, b: string) => number, innen: (x: Buch[]) => Buch[]) => {
    const m = new Map<string, Buch[]>();
    for (const b of bs) for (const k of schluessel(b)) m.set(k, [...(m.get(k) ?? []), b]);
    return [...m.keys()].sort(ordnen).map((titel) => ({ titel, buecher: innen(m.get(titel)!) }));
  };
  let gruppen: AuswahlGruppe[];
  if (e.pille === 'sagas') {
    const sagas = e.listen.filter((l) => l.art === 'saga');
    const band = (b: Buch) => (istBandnummer(b.bandnummer) ? b.bandnummer : Number.MAX_SAFE_INTEGER);
    gruppen = gruppenNach(
      (b) => {
        const namen = sagas.filter((s) => e.zug.some((z) => z.listeId === s.id && z.buchId === b.id)).map((s) => s.name);
        return namen.length ? namen : [EINZELBAENDE];
      },
      (a, b) => (a === EINZELBAENDE ? 1 : b === EINZELBAENDE ? -1 : vergleich.compare(a, b)),
      (x) => alphabetisch(x).sort((a, b) => band(a) - band(b)),
    );
  } else if (e.pille === 'autoren') {
    // Je Autor eine Gruppe, nach Nachname, dann Vorname A–Z; „Ohne Autor“ zuletzt (REQ-156). Überschrift im
    // gewählten Format.
    const format = e.autorformat ?? STANDARD_AUTORFORMAT;
    const m = new Map<string, Buch[]>();
    for (const b of bs) {
      const k = hatAutor(b) ? autorSchluessel(b) : '';
      m.set(k, [...(m.get(k) ?? []), b]);
    }
    gruppen = [...m.values()]
      .sort((x, y) => autorVergleich(x[0], y[0]))
      .map((x) => ({ titel: hatAutor(x[0]) ? (autorText(x[0], format) ?? OHNE_AUTOR) : OHNE_AUTOR, buecher: alphabetisch(x) }));
  } else if (e.sortierung === 'genre' && mitSortierknopf(e.pille)) {
    gruppen = gruppenNach(
      (b) => [b.genres?.[0] ?? OHNE_GENRE],
      (a, b) => (a === OHNE_GENRE ? 1 : b === OHNE_GENRE ? -1 : vergleich.compare(a, b)),
      alphabetisch,
    );
  } else {
    gruppen = bs.length ? [{ titel: '', buecher: alphabetisch(bs) }] : [];
  }
  return { gruppen, anzahl: bs.length };
}

/** „Alle drin“ (REQ-137): bei allen angezeigten Büchern den Haken setzen. Liefert die neuen Umschaltungen. */
export function alleDrin(angezeigt: readonly string[], inListe: ReadonlySet<string>, umgeschaltet: ReadonlySet<string>): Set<string> {
  const neu = new Set(umgeschaltet);
  for (const id of angezeigt) if (!hakenGesetzt(id, inListe, neu)) {
    if (neu.has(id)) neu.delete(id);
    else neu.add(id);
  }
  return neu;
}

/** Alle angezeigten Bücher angehakt (REQ-152)? Ohne angezeigte Bücher: nein. */
export const alleAngehakt = (angezeigt: readonly string[], inListe: ReadonlySet<string>, umgeschaltet: ReadonlySet<string>): boolean =>
  angezeigt.length > 0 && angezeigt.every((id) => hakenGesetzt(id, inListe, umgeschaltet));

/** „Alle raus“ (REQ-152): bei allen angezeigten Büchern den Haken entfernen. Liefert die neuen Umschaltungen. */
export function alleRaus(angezeigt: readonly string[], inListe: ReadonlySet<string>, umgeschaltet: ReadonlySet<string>): Set<string> {
  const neu = new Set(umgeschaltet);
  for (const id of angezeigt) if (hakenGesetzt(id, inListe, neu)) {
    if (neu.has(id)) neu.delete(id);
    else neu.add(id);
  }
  return neu;
}

/** Beschriftung des Umschalters (REQ-152). */
export const alleUmschaltenText = (alleAn: boolean): string => (alleAn ? 'Alle raus' : 'Alle drin');
