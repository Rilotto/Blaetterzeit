/**
 * Jahresbingo (REQ-181 bis REQ-186): Datenmodell und Regeln ohne Darstellung und Speicher. Alle Funktionen liefern neue
 * Karten; unveränderte Felder behalten ihre Objektidentität, damit nur geänderte Felder neu gezeichnet werden.
 */
import { BINGO_AUFGABEN, type BingoAufgabe } from './bingoAufgaben';
import { istKalendertag, kalendertag, type Buch } from './buch';
import { beendeteBuecherImJahr, gelesenSortiert } from './startseite';

export const BINGO_GROESSEN = [3, 4, 5] as const;
export type BingoGroesse = (typeof BINGO_GROESSEN)[number];
export const STANDARD_BINGO_GROESSE: BingoGroesse = 5;
/** Höchstlänge einer Aufgabe in Zeichen (REQ-181, AK-3). */
export const BINGO_TEXT_MAX = 40;
/** Höchstzahl der Emojis je Feld (REQ-182). */
export const BINGO_EMOJI_MAX = 3;

/** Gestaltung eines Feldes, genau eine Art (REQ-182). `bildId` verweist auf die Bildablage des BingoRepository. */
export type Deko = { art: 'emoji'; wert: string } | { art: 'sticker'; wert: string } | { art: 'galerieSticker' | 'bild'; bildId: string };

export interface BingoGeschafft {
  buchId: string;
  /** Titel beim Markieren; bleibt, auch wenn das Buch gelöscht oder umbenannt wird (REQ-183). */
  titel: string;
  /** Kalendertag JJJJ-MM-TT. */
  datum: string;
}

/** Ein Feld ohne Text gilt als leer. */
export interface BingoFeld {
  text: string;
  deko?: Deko;
  geschafft?: BingoGeschafft;
}

export interface BingoKarte {
  /** Kalenderjahr, zugleich Schlüssel: höchstens eine Karte je Jahr (REQ-186). */
  jahr: number;
  groesse: BingoGroesse;
  /** Nach dem Start sind Aufgaben, Gestaltung, Größe und Anordnung fest. */
  gestartet: boolean;
  /** groesse × groesse Felder in Lesereihenfolge. */
  felder: BingoFeld[];
}

/** Zufallszahl von 0 (einschließlich) bis 1 (ausschließlich), wie Math.random. */
export type Zufall = () => number;

const LEER: BingoFeld = Object.freeze({ text: '' });
const istGroesse = (w: unknown): w is BingoGroesse => (BINGO_GROESSEN as readonly unknown[]).includes(w);
const auswahl = <T>(liste: readonly T[], zufall: Zufall): T | undefined => liste[Math.min(liste.length - 1, Math.floor(zufall() * liste.length))];
/** Vergleichsform einer Aufgabe: ohne Groß-/Kleinschreibung und Leerzeichen am Rand (REQ-181); „GROSSER“ = „Großer“. */
const vergleich = (text: string): string => text.trim().toLocaleLowerCase('de').replaceAll('ß', 'ss');

export const istAusgefuellt = (f: BingoFeld): boolean => f.text.trim() !== '';
export const ausgefuellt = (k: BingoKarte): number => k.felder.filter(istAusgefuellt).length;
export const geschafft = (k: BingoKarte): number => k.felder.filter((f) => f.geschafft).length;

// ---------- Anlegen (REQ-181) ----------

export const neueKarte = (jahr: number, groesse: BingoGroesse = STANDARD_BINGO_GROESSE): BingoKarte => ({
  jahr,
  groesse,
  gestartet: false,
  felder: Array.from({ length: groesse * groesse }, () => LEER),
});

/** Eingabe auf eine Zeile und höchstens BINGO_TEXT_MAX Zeichen begrenzen. */
export const bingoTextBegrenzen = (text: string): string => [...text.replace(/\s*[\r\n]+\s*/g, ' ')].slice(0, BINGO_TEXT_MAX).join('');

/** Anzahl ausgefüllter Felder, die beim Wechsel auf `groesse` verloren gingen. */
export const verlorenBei = (karte: BingoKarte, groesse: BingoGroesse): number => Math.max(0, ausgefuellt(karte) - groesse * groesse);

/** Neue Größe: ausgefüllte Felder rücken in Lesereihenfolge nach vorn, überzählige entfallen. */
export function groesseAendern(karte: BingoKarte, groesse: BingoGroesse): BingoKarte {
  if (karte.gestartet || groesse === karte.groesse) return karte;
  const voll = karte.felder.filter(istAusgefuellt);
  return { ...karte, groesse, felder: Array.from({ length: groesse * groesse }, (_, i) => voll[i] ?? LEER) };
}

/** Ersetzt ein Feld des Entwurfs; ohne Text wird es leer (auch ohne Gestaltung). */
export function feldSetzen(karte: BingoKarte, index: number, feld: BingoFeld): BingoKarte {
  if (karte.gestartet || !karte.felder[index]) return karte;
  const text = feld.text.trim();
  const neu: BingoFeld = text === '' ? LEER : { text, ...(feld.deko ? { deko: feld.deko } : {}) };
  return { ...karte, felder: karte.felder.map((f, i) => (i === index ? neu : f)) };
}

/** Ordnet alle Felder zufällig an, auch leere (Fisher-Yates). */
export function mischen(karte: BingoKarte, zufall: Zufall): BingoKarte {
  if (karte.gestartet) return karte;
  const felder = [...karte.felder];
  for (let i = felder.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(zufall() * (i + 1)));
    [felder[i], felder[j]] = [felder[j], felder[i]];
  }
  return { ...karte, felder };
}

/** Tauscht zwei Felder samt Gestaltung. */
export function tauschen(karte: BingoKarte, a: number, b: number): BingoKarte {
  if (karte.gestartet || a === b || !karte.felder[a] || !karte.felder[b]) return karte;
  const felder = [...karte.felder];
  [felder[a], felder[b]] = [felder[b], felder[a]];
  return { ...karte, felder };
}

const freieAufgaben = (belegt: readonly string[]): BingoAufgabe[] => {
  const texte = new Set(belegt.map(vergleich));
  return BINGO_AUFGABEN.filter((a) => !texte.has(vergleich(a.text)));
};

/** Zufällige Aufgabe, die nicht auf der Karte steht; `ausser`: weitere ausgeschlossene Texte, z. B. der im Blatt. */
export function vorschlag(karte: BingoKarte, zufall: Zufall, ausser: string | readonly string[] = []): BingoAufgabe | undefined {
  return auswahl(freieAufgaben([...karte.felder.map((f) => f.text), ...(typeof ausser === 'string' ? [ausser] : ausser)]), zufall);
}

/** Füllt alle leeren Felder mit verschiedenen Aufgaben samt Emoji; ausgefüllte bleiben unverändert. */
export function restWuerfeln(karte: BingoKarte, zufall: Zufall): BingoKarte {
  if (karte.gestartet) return karte;
  const frei = freieAufgaben(karte.felder.map((f) => f.text));
  const felder = karte.felder.map((f) => {
    const a = istAusgefuellt(f) ? undefined : auswahl(frei, zufall);
    if (!a) return f;
    const text = vergleich(a.text);
    for (let i = frei.length - 1; i >= 0; i--) if (vergleich(frei[i].text) === text) frei.splice(i, 1);
    return { text: a.text, deko: { art: 'emoji', wert: a.emoji } } satisfies BingoFeld;
  });
  return { ...karte, felder };
}

/** Alle Felder ausgefüllt und noch nicht gestartet? */
export const startbar = (karte: BingoKarte): boolean => !karte.gestartet && karte.felder.every(istAusgefuellt);

export const starten = (karte: BingoKarte): BingoKarte => (startbar(karte) ? { ...karte, gestartet: true } : karte);

// ---------- Gestalten (REQ-182) ----------

// Ein Emoji: Flagge, Tastenziffer oder Bildzeichen samt Hautton, Variante, Flaggenkennung und Verbindungen (ZWJ).
// ©, ® und ™ zählen nur in der Emoji-Variante.
const ZEICHEN = '\\p{Extended_Pictographic}(?:\\uFE0F|\\p{Emoji_Modifier})?(?:[\\u{E0020}-\\u{E007F}]+)?';
const EMOJI = new RegExp(`\\p{Regional_Indicator}{2}|[0-9#*]\\uFE0F?\\u20E3|(?![©®™](?!\\uFE0F))${ZEICHEN}(?:\\u200D${ZEICHEN})*`, 'gu');

/** Behält nur Emojis, höchstens drei; ein zusammengesetztes Emoji zählt als eines (REQ-182, AK-3). */
export const emojisFiltern = (text: string): string => (text.match(EMOJI) ?? []).slice(0, BINGO_EMOJI_MAX).join('');

/** Anzahl der Emojis in einem gefilterten Text. */
export const emojiAnzahl = (text: string): number => (text.match(EMOJI) ?? []).length;

/** Bildkennung eines Feldes mit Bild oder Sticker aus der Galerie. */
export const dekoBildId = (deko: Deko | undefined): string | undefined => (deko && 'bildId' in deko ? deko.bildId : undefined);

/** Alle Bildkennungen der Karte. */
export const bildIds = (karte: BingoKarte | undefined): string[] => (karte?.felder ?? []).flatMap((f) => dekoBildId(f.deko) ?? []);

// ---------- Spielen und Reihen (REQ-183, REQ-184) ----------

export interface BingoReihe {
  /** z. B. „Zeile 5 horizontal“. */
  name: string;
  /** Feldnummern (0-basiert) entlang der Reihe. */
  felder: number[];
}

/** Alle möglichen Reihen: Zeilen, Spalten, Diagonalen (8, 10 bzw. 12). */
export function alleReihen(groesse: BingoGroesse): BingoReihe[] {
  const n = Array.from({ length: groesse }, (_, i) => i);
  return [
    ...n.map((z) => ({ name: `Zeile ${z + 1} horizontal`, felder: n.map((i) => z * groesse + i) })),
    ...n.map((s) => ({ name: `Spalte ${s + 1} vertikal`, felder: n.map((i) => i * groesse + s) })),
    { name: 'Diagonal von links oben', felder: n.map((i) => i * groesse + i) },
    { name: 'Diagonal von links unten', felder: n.map((i) => (groesse - 1 - i) * groesse + i) },
  ];
}

/** Spätestes Datum der Felder; `undefined`, solange eines nicht geschafft ist. */
function spaetestes(karte: BingoKarte, felder: readonly number[]): string | undefined {
  let datum = '';
  for (const i of felder) {
    const g = karte.felder[i]?.geschafft;
    if (!g) return undefined;
    if (g.datum > datum) datum = g.datum;
  }
  return datum || undefined;
}

/** Geschaffte Reihen nach Datum aufsteigend, bei gleichem Datum Zeilen, Spalten, Diagonalen (REQ-184). */
export function reihen(karte: BingoKarte): (BingoReihe & { datum: string })[] {
  return alleReihen(karte.groesse)
    .flatMap((r) => {
      const datum = spaetestes(karte, r.felder);
      return datum ? [{ ...r, datum }] : [];
    })
    .sort((a, b) => (a.datum < b.datum ? -1 : a.datum > b.datum ? 1 : 0));
}

/** Datum der ganzen Karte (spätestes Feld); `undefined`, solange nicht alle Felder geschafft sind. */
export const kartenDatum = (karte: BingoKarte): string | undefined => spaetestes(karte, [...karte.felder.keys()]);

/** „1 Reihe geschafft“ bzw. „n Reihen geschafft“ (REQ-185). */
export function reihenText(karte: BingoKarte): string {
  const n = reihen(karte).length;
  return `${n} ${n === 1 ? 'Reihe' : 'Reihen'} geschafft`;
}

/** Ablauf der Feier (REQ-184): Felder mit gleicher Nummer bewegen sich gleichzeitig. */
export interface BingoFeier {
  ganzeKarte: boolean;
  /** Feldnummer → Platz in der Abfolge (ab 0). */
  abfolge: ReadonlyMap<number, number>;
  /** Felder, die ihren Rahmen erst jetzt bekommen. */
  neueRahmen: ReadonlySet<number>;
}

/** Feier für Reihen bzw. Karte, die erst `nachher` voll sind; mehrere Reihen laufen gemeinsam. Ohne neue: `undefined`. */
export function bingoFeier(vorher: BingoKarte, nachher: BingoKarte): BingoFeier | undefined {
  const alt = reihen(vorher);
  const neu = reihen(nachher).filter((r) => !alt.some((a) => a.name === r.name));
  if (neu.length === 0) return undefined;
  const ganzeKarte = kartenDatum(nachher) !== undefined;
  const abfolge = new Map<number, number>();
  if (ganzeKarte) {
    const diagonale = (i: number) => (i % nachher.groesse) + Math.floor(i / nachher.groesse);
    [...nachher.felder.keys()].sort((a, b) => diagonale(a) - diagonale(b)).forEach((i, n) => abfolge.set(i, n));
  } else {
    for (const r of neu) r.felder.forEach((i, n) => abfolge.set(i, Math.min(n, abfolge.get(i) ?? n)));
  }
  const gerahmt = new Set(alt.flatMap((r) => r.felder));
  return { ganzeKarte, abfolge, neueRahmen: new Set(neu.flatMap((r) => r.felder).filter((i) => !gerahmt.has(i))) };
}

/**
 * Bücher zur Auswahl (REQ-183): im Kartenjahr beendet, zuletzt beendete zuerst, ohne die der übrigen geschafften Felder.
 * `feld`: Feld, das gerade geändert wird; sein eigenes Buch bleibt wählbar.
 */
export function waehlbareBuecher(karte: BingoKarte, buecher: readonly Buch[], feld?: number): Buch[] {
  const vergeben = new Set(karte.felder.flatMap((f, i) => (f.geschafft && i !== feld ? [f.geschafft.buchId] : [])));
  return gelesenSortiert(beendeteBuecherImJahr(buecher, karte.jahr)).filter((b) => !vergeben.has(b.id));
}

/** Erlaubter Bereich für „Geschafft am“: Kartenjahr, nicht in der Zukunft (REQ-183, AK-4). */
export function datumsbereich(karte: BingoKarte, heute: Date): { von: string; bis: string } {
  const ende = `${karte.jahr}-12-31`;
  const tag = kalendertag(heute);
  return { von: `${karte.jahr}-01-01`, bis: tag < ende ? tag : ende };
}

/** Markiert ein Feld als geschafft bzw. (ohne Angabe) wieder als offen; nur auf einer gestarteten Karte. */
export function geschafftSetzen(karte: BingoKarte, index: number, angabe: BingoGeschafft | undefined): BingoKarte {
  const alt = karte.felder[index];
  if (!karte.gestartet || !alt) return karte;
  const { geschafft: _alt, ...offen } = alt;
  void _alt;
  return { ...karte, felder: karte.felder.map((f, i) => (i === index ? (angabe ? { ...offen, geschafft: angabe } : offen) : f)) };
}

// ---------- Jahre (REQ-185, REQ-186) ----------

/** Jahre, für die sich Karten anlegen lassen: das laufende, im Dezember auch das nächste. */
export const anlegbareJahre = (heute: Date): number[] =>
  heute.getMonth() === 11 ? [heute.getFullYear(), heute.getFullYear() + 1] : [heute.getFullYear()];

/** Gestartet und das Kartenjahr hat begonnen (auch vergangene Jahre, zum Nachtragen). */
export const spielbar = (karte: BingoKarte, heute: Date): boolean => karte.gestartet && heute.getFullYear() >= karte.jahr;

/** Jahr, das Startseite und Bingo-Seite zuerst zeigen: das laufende, im Dezember ohne dessen Karte das nächste. */
export function vorgewaehltesJahr(karten: readonly BingoKarte[], heute: Date): number {
  const jahr = heute.getFullYear();
  return karten.some((k) => k.jahr === jahr) ? jahr : anlegbareJahre(heute).at(-1)!;
}

/** Nie gestartete Entwürfe vergangener Jahre; sie werden gelöscht (REQ-186, AK-9). */
export const abgelaufeneEntwuerfe = (karten: readonly BingoKarte[], heute: Date): BingoKarte[] =>
  karten.filter((k) => !k.gestartet && k.jahr < heute.getFullYear());

/** Gestartete Karten früherer Jahre, das jüngste zuerst (REQ-186). */
export const vergangeneKarten = (karten: readonly BingoKarte[], heute: Date): BingoKarte[] =>
  karten.filter((k) => k.gestartet && k.jahr < heute.getFullYear()).sort((a, b) => b.jahr - a.jahr);

export const spielbarAbText = (jahr: number): string => `Spielbar ab 01.01.${jahr}`;

// ---------- Speicherform ----------

function dekoAusDaten(d: unknown): Deko | undefined {
  const e = (d ?? {}) as { art?: unknown; wert?: unknown; bildId?: unknown };
  const text = (w: unknown): w is string => typeof w === 'string' && w !== '';
  if ((e.art === 'emoji' || e.art === 'sticker') && text(e.wert)) return { art: e.art, wert: e.wert };
  if ((e.art === 'galerieSticker' || e.art === 'bild') && text(e.bildId)) return { art: e.art, bildId: e.bildId };
  return undefined;
}

function geschafftAusDaten(d: unknown): BingoGeschafft | undefined {
  const e = (d ?? {}) as Partial<Record<keyof BingoGeschafft, unknown>>;
  return typeof e.buchId === 'string' && typeof e.titel === 'string' && istKalendertag(e.datum)
    ? { buchId: e.buchId, titel: e.titel, datum: e.datum }
    : undefined;
}

/** Prüft und kopiert eine Karte aus dem Speicher; Unbrauchbares ergibt `undefined`, unlesbare Felder gelten als leer. */
export function karteAusDaten(daten: unknown): BingoKarte | undefined {
  const e = (daten ?? {}) as Partial<Record<keyof BingoKarte, unknown>>;
  if (!Number.isInteger(e.jahr) || !istGroesse(e.groesse) || !Array.isArray(e.felder)) return undefined;
  const roh = e.felder as unknown[];
  const felder = Array.from({ length: e.groesse * e.groesse }, (_, i): BingoFeld => {
    const f = (roh[i] ?? {}) as Partial<Record<keyof BingoFeld, unknown>>;
    if (typeof f.text !== 'string' || f.text.trim() === '') return { text: '' };
    const deko = dekoAusDaten(f.deko);
    const g = geschafftAusDaten(f.geschafft);
    return { text: f.text, ...(deko ? { deko } : {}), ...(g ? { geschafft: g } : {}) };
  });
  return { jahr: e.jahr as number, groesse: e.groesse, gestartet: e.gestartet === true, felder };
}
