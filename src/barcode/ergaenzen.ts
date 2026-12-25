// Fehlende Angaben neuer Bücher aus den anderen Quellen ergänzen (REQ-175). Ohne Netz; die Abfragen laufen in ./suche.
import type { Vorbelegung } from '@/buchanlegen/eingabe';
import { PAPERBACK_MIN_HOEHE_MM } from './formatzuordnung';
import { isbn13 } from './isbn';
import { QUELLEN_REIHENFOLGE, type QuelleId, type Treffer } from './treffer';

/** Höchstdauer des Ergänzens nach dem Antippen eines Treffers in „Online suchen“ (REQ-175 AK-6). */
export const ERGAENZEN_FRIST_MS = 6000;

const MASSE = ['breiteMm', 'hoeheMm', 'dickeMm'] as const;
/** Quellen der Beschreibung, wichtigste zuerst; die DNB liefert keine. */
const BESCHREIBUNG_REIHENFOLGE: readonly QuelleId[] = ['google', 'openlibrary'];

/** Fehlt dem Treffer keine der ergänzbaren Angaben? */
export const vollstaendig = (t: Treffer): boolean =>
  !t.formatOhneHoehe && !!t.angaben.format && !!t.angaben.worumGehtEs && MASSE.every((m) => t.angaben[m] !== undefined);

/** Ergänzt fehlende Angaben aus `quellen` (alle gelten als dieselbe Ausgabe); vorhandene Werte bleiben. */
export function ergaenzenAus(ziel: Treffer, quellen: readonly Treffer[]): Treffer {
  const geordnet = QUELLEN_REIHENFOLGE.flatMap((q) => quellen.filter((t) => t.quelle === q));
  const angaben: Vorbelegung = { ...ziel.angaben };
  let ohneHoehe = ziel.formatOhneHoehe;
  if (!angaben.format) {
    const mitFormat = geordnet.find((t) => t.angaben.format);
    if (mitFormat) {
      angaben.format = mitFormat.angaben.format;
      if (mitFormat.angaben.unterformat) angaben.unterformat = mitFormat.angaben.unterformat;
      ohneHoehe = mitFormat.formatOhneHoehe;
    }
  }
  for (const m of MASSE) {
    const wert = angaben[m] ?? geordnet.find((t) => t.angaben[m] !== undefined)?.angaben[m];
    if (wert !== undefined) angaben[m] = wert;
  }
  if (!angaben.worumGehtEs) {
    const text = BESCHREIBUNG_REIHENFOLGE.map((q) => geordnet.find((t) => t.quelle === q && t.angaben.worumGehtEs)?.angaben.worumGehtEs).find(Boolean);
    if (text) angaben.worumGehtEs = text;
  }
  const { formatOhneHoehe: _alt, ...rest } = ziel;
  void _alt;
  // Weicher Einband ohne Höhe: Mit einer Höhe wird neu entschieden (AK-8).
  if (ohneHoehe && angaben.hoeheMm !== undefined) {
    angaben.unterformat = angaben.hoeheMm >= PAPERBACK_MIN_HOEHE_MM ? 'paperback' : 'taschenbuch';
    ohneHoehe = undefined;
  }
  return { ...rest, angaben, ...(ohneHoehe ? { formatOhneHoehe: true as const } : {}) };
}

/**
 * Ergänzt dem Treffer fehlende Angaben zu Format, Maßen und Beschreibung aus Treffern anderer Quellen mit derselben
 * ISBN (REQ-175). Der Einzelabruf desselben Google-Volumes gehört zum Treffer selbst: Seine Angaben kommen zuerst, und
 * seine Beschreibung ersetzt die unformatierte aus der Trefferliste.
 */
export function trefferErgaenzen(ziel: Treffer, andere: readonly Treffer[]): Treffer {
  const eigene = andere.filter((t) => t !== ziel && t.quelle === 'google' && ziel.quelle === 'google' && !!t.ausgabe && t.ausgabe === ziel.ausgabe);
  const text = eigene.find((t) => t.angaben.worumGehtEs)?.angaben.worumGehtEs;
  const selbst = ergaenzenAus(text ? { ...ziel, angaben: { ...ziel.angaben, worumGehtEs: text } } : ziel, eigene);
  const isbn = ziel.isbnAngenommen ? null : isbn13(ziel.angaben.isbn);
  if (isbn === null) return selbst;
  return ergaenzenAus(
    selbst,
    andere.filter((t) => t.quelle !== ziel.quelle && !t.isbnAngenommen && isbn13(t.angaben.isbn) === isbn),
  );
}
