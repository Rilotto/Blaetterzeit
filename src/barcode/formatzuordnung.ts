// Zentrale Zuordnung der Formatangaben der Quellen zum Format der App (REQ-062 AK-10, REQ-118 AK-23).
// Eine Stelle für Barcode-Scan, „Online suchen“ und die Beschriftung in „Cover online suchen“.
// Die Listen der erkannten Angaben dürfen ohne REQ-Änderung erweitert werden.
import type { FormatId, UnterformatId } from '@/domain/ausgabe';

/** Grenze zwischen Paperback und Taschenbuch bei weichem Einband („kart.“, „Broschur“): Höhe ≥ 20 cm (REQ-062/REQ-118). */
export const PAPERBACK_MIN_HOEHE_MM = 200;

/** Unterformate, die eine Quelle liefern kann. */
export type QuellUnterformat = Extract<UnterformatId, 'hardcover' | 'paperback' | 'taschenbuch'>;

/**
 * Erkannte Angaben in Prüfreihenfolge (Groß-/Kleinschreibung egal). Hardcover zuerst („Hardcover with
 * Paperback-Insert“ = Hardcover), dann ausdrücklich Taschenbuch („Mass Market Paperback“), dann Paperback, zuletzt
 * weicher Einband ohne Größenangabe, der über die Höhe entschieden wird.
 */
export const FORMATANGABEN: readonly { art: QuellUnterformat | 'weich'; muster: RegExp }[] = [
  { art: 'hardcover', muster: /hardcover|hard cover|hardback|festeinband|fester einband|gebunden|\bgeb\.|\bgb\.|\bpp\.|pappband|leinen|\bln\./ },
  { art: 'taschenbuch', muster: /mass market|taschenbuch|\btb\./ },
  { art: 'paperback', muster: /paperback|\bpb\./ },
  { art: 'weich', muster: /softcover|soft cover|broschiert|broschur|kartoniert|flexibler einband|\bkart\.|\bkt\.|\bbr\./ },
];

export interface Formatzuordnung {
  unterformat: QuellUnterformat;
  /** true: weicher Einband ohne Höhe – beim Scan Taschenbuch (REQ-062), in der Cover-Beschriftung kein Format (REQ-118). */
  ohneHoehe?: true;
}

/**
 * Ordnet eine Formatangabe der Quelle zu (REQ-062 AK-10, REQ-118 AK-23): Hardcover-Angaben → Hardcover,
 * „Mass Market Paperback“/„Taschenbuch“ → Taschenbuch, „Paperback“ → Paperback, „kart.“/„kartoniert“/„Broschur“
 * u. ä. → bei Höhe ≥ 20 cm Paperback, darunter Taschenbuch, ohne Höhe Taschenbuch mit `ohneHoehe`.
 * Nicht zuordenbare Angaben (z. B. „Audio CD“) → undefined.
 */
export function formatZuordnen(angabe: string | undefined, hoeheMm?: number): Formatzuordnung | undefined {
  const t = angabe?.toLowerCase() ?? '';
  if (!t) return undefined;
  const art = FORMATANGABEN.find((f) => f.muster.test(t))?.art;
  if (!art) return undefined;
  if (art !== 'weich') return { unterformat: art };
  if (hoeheMm === undefined) return { unterformat: 'taschenbuch', ohneHoehe: true };
  return { unterformat: hoeheMm >= PAPERBACK_MIN_HOEHE_MM ? 'paperback' : 'taschenbuch' };
}

/** Format für den Manuellen Eintrag nach dem Scan (REQ-062 AK-10): „Print · <Unterformat>“ oder nichts. */
export function formatAus(angabe: string | undefined, hoeheMm?: number): { format?: FormatId; unterformat?: UnterformatId } {
  const z = formatZuordnen(angabe, hoeheMm);
  return z ? { format: 'print', unterformat: z.unterformat } : {};
}

/** Format für die Beschriftung „<Format> · <Quelle>“ (REQ-118 AK-23): ohne bestimmbares Format undefined. */
export function coverFormatAus(angabe: string | undefined, hoeheMm?: number): QuellUnterformat | undefined {
  const z = formatZuordnen(angabe, hoeheMm);
  return z && !z.ohneHoehe ? z.unterformat : undefined;
}
