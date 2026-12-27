/**
 * Schlüssel der App-Einstellungen (REQ-068: Farbdesign, REQ-069: Schrift, REQ-071: Stil,
 * REQ-079: gemerkte Zeitraum-Pille der Statistik, REQ-106: gemerkte Wahl des Zitats des Tages als JSON,
 * REQ-114: in „Für dich“ ausgeblendete Abschnitte der Seite „Bücher“ als JSON-Liste der Abschnitts-IDs,
 * REQ-155: Reihenfolge der Abschnitte in „Für dich“ als JSON-Liste der Abschnitts-IDs, z. B. ["sagas","noch-zu-lesen"],
 * REQ-119: Sprachauswahl der Online-Suchen als JSON-Liste der Sprachcodes, z. B. ["ger","eng"],
 * REQ-122: gewähltes Logo (App-Symbol) als Logo-ID, z. B. "winter",
 * REQ-125: gewählte Variante des Regalbretts „Bücherziel“, z. B. "filigran",
 * REQ-128: Hintergrundbild – hochgeladene Bilder als JSON-Liste ihrer UUIDs (zuletzt hochgeladenes zuerst),
 *          aktives Bild als UUID ("" = „Kein Bild“) und Stärke der Abdeckung in Prozent 0–100, z. B. "60"),
 * REQ-131: zuletzt gewählte Bibliothek im Reiter „Bibliothek“ als Listen-UUID,
 * REQ-148: Standard-Aussehen neuer Bibliotheken als Katalog-IDs von Wand und Regalbrett, z. B. "helles-holz", "filigran",
 * REQ-156: Anzeigeformat „Autorennamen“, "vorname-nachname" (Standard) oder "nachname-vorname",
 * REQ-158: Überschriften- bzw. Text-Schrift als Schrift-ID, z. B. "ebgaramond" („schrift“ = Wahl bis 0.16.1, nur noch gelesen),
 * REQ-157: Buchschatten als JSON, z. B. {"schatten":25,"ecken":6},
 * REQ-163: vier Lieblingsplätze der Buchfarbe als JSON-Liste, z. B. ["#RRGGBB",null,null,null],
 * REQ-162: neu in die Sammelbibliothek aufgenommene, noch nicht angezeigte Bücher (Leuchtrahmen) als JSON-Liste der
 *          Buch-UUIDs in Reihenfolge des Aufnehmens,
 * REQ-165: zuletzt gesehene Version (Update-Fenster), dreistellig,
 * REQ-170: Listen der Genres, Tropes und Inhaltswarnungen mit Abschnitten, Favoriten und Stellung von „A–Z“ als JSON
 *          (src/domain/katalog.ts); fehlend = mitgelieferte Liste,
 * REQ-178: ausgeblendete Bereiche der Startseite und Reihenfolge aller Bereiche als JSON-Listen (src/domain/startbereiche.ts),
 * REQ-179: Sortierung der Wunschliste, "az" oder "neueste",
 * REQ-180: Reihenfolge der Filterpillen als JSON-Liste der Filter-IDs,
 * REQ-185: Ansicht des Bingos auf der Startseite, "kompakt" oder "gross",
 * REQ-199: Tageszeit des Stils „Fensterplatz“, "auto", "morgen", "tag", "abend" oder "nacht",
 * REQ-200: Farben des Stils „Fensterplatz“, "eigene" (Standard) oder "palette" (gewähltes Farbdesign),
 * REQ-195: Kartenstil der Figuren, Orte und Szenen, z. B. "reisetagebuch" (src/domain/figuren.ts).
 */
export const EINSTELLUNG_SCHLUESSEL = [
  'farbdesign',
  'schrift',
  'stil',
  'statistikZeitraum',
  'zitatDesTages',
  'fuerDichAusgeblendet',
  'fuerDichReihenfolge',
  'onlineSucheSprachen',
  'logo',
  'regalBuecherziel',
  'hintergrundBilder',
  'hintergrundBild',
  'hintergrundAbdeckung',
  'bibliothekZuletzt',
  'bibliothekStandardWand',
  'bibliothekStandardBrett',
  'autorennamen',
  'schriftUeberschrift',
  'schriftText',
  'buchschatten',
  'buchfarbeLieblingsplaetze',
  'sammelbibliothekNeu',
  'zuletztGeseheneVersion',
  'katalogGenres',
  'katalogTropes',
  'katalogInhaltswarnungen',
  'startAusgeblendet',
  'startReihenfolge',
  'wunschlisteSortierung',
  'filterReihenfolge',
  'startBingoAnsicht',
  'kartenstil',
  'fensterplatzZeit',
  'fensterplatzFarben',
] as const;

export type EinstellungSchluessel = (typeof EINSTELLUNG_SCHLUESSEL)[number];

/**
 * Speicher-Schnittstelle für App-Einstellungen (ADR-0002). Werte sind Zeichenketten (z. B. die ID des
 * gewählten Farbdesigns); ob ein Wert gültig ist, prüft der Aufrufer.
 * Komponenten sprechen nur mit dieser Schnittstelle, nie direkt mit localStorage o. Ä.
 *
 * Jede Implementierung MUSS tests/contract/einstellungRepository.contract.ts bestehen.
 */
export interface EinstellungRepository {
  /** Gespeicherter Wert; `undefined`, wenn noch nichts gewählt wurde. */
  lesen(schluessel: EinstellungSchluessel): Promise<string | undefined>;
  /** Speichert den Wert dauerhaft (überschreibt). */
  speichern(schluessel: EinstellungSchluessel, wert: string): Promise<void>;
}
