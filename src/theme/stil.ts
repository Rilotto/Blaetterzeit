// Zentrale Festlegung der Stile (REQ-071). Dies ist die EINZIGE Stelle im Code, an der Stile festgelegt werden.
// Neue Stile nur auf Zuruf des CEO.
//
// Funktionsweise: „Klassisch“ ist der bisherige Stil und steckt in den Inline-Stilen der Komponenten.
// Elemente, die ein Stil umformt, tragen eine Stil-Rolle (`data-stil-rolle`, mehrere durch Leerzeichen getrennt).
// Für jeden anderen Stil erzeugt `stilRegeln()` ein Stylesheet, das an `[data-stil="<id>"]` (gesetzt an <html>
// und an der App-Wurzel) hängt und die Inline-Werte per !important überschreibt. Komponenten fragen den Stil
// deshalb nie selbst ab. Die Mini-Skizzen im Fenster „Design“ nutzen dieselben Regeln über eigene Attribute
// (`data-stil-skizze`, `data-skizze-rolle`), damit die Skizze „Klassisch“ unabhängig vom App-Stil bleibt.

import { brettVerlauf, rubrikFarbe } from './farben';
import { szenenFarbe } from './fensterplatz';
import { ueberschriftSchrift } from './schrift';
import { schriftgroesse } from './typografie';

export type StilId = 'klassisch' | 'fensterplatz';

export interface Stil {
  /** Anzeigename in der Stil-Liste. */
  name: string;
  /** Kurzer kursiver Satz unter dem Namen. */
  satz: string;
}

/** Wählbare Stile (REQ-071). */
export const stile: Record<StilId, Stil> = {
  klassisch: { name: 'Klassisch', satz: 'Karten, Pillen, weiche Schatten' },
  fensterplatz: { name: 'Fensterplatz', satz: 'Fenster, Kerzen und ein Himmel, der mit dem Tag geht' },
};

/** Reihenfolge in der Stil-Liste (REQ-071). */
export const stilReihenfolge: readonly StilId[] = ['klassisch', 'fensterplatz'];

/** Stil ohne Nutzerwahl (REQ-071 AK-3). */
export const standardStil: StilId = 'klassisch';

export const istStilId = (wert: unknown): wert is StilId => typeof wert === 'string' && (stilReihenfolge as readonly string[]).includes(wert);

/**
 * Stil-Rollen: welche Art Element ein Stil umformen darf.
 * - karte: Karten-/Ghost-Fläche (ohne eigene Trennlinie)
 * - eintrag: Eintrag/Zeile einer Liste (Fläche weg, Trennlinie unten)
 * - seitentitel, buchtitel: große Titel
 * - leiste: Hintergrund einer Umschaltpille/Reiterleiste; leistenpille: die wandernde aktive Pille darin
 * - reiter: Filter bzw. Eintrag einer Umschaltpille (aktiv über aria-pressed/aria-selected/data-aktiv)
 * - chip: Status-Chip bzw. Statuspille (zeigt den aktuellen Status, gilt als aktiv)
 * - cover: Cover-Platzhalter
 * - balken, balkenfuellung: Fortschrittsbalken
 * - navigation, navmarke: untere Hauptnavigation und Hervorhebung hinter dem Icon (aktiv über data-highlight)
 * - blatt: Blätter, Fenster und Menüs, die über dem Inhalt liegen
 */
export type StilRolle =
  | 'karte'
  | 'eintrag'
  | 'seitentitel'
  | 'buchtitel'
  | 'leiste'
  | 'leistenpille'
  | 'reiter'
  | 'chip'
  | 'cover'
  | 'balken'
  | 'balkenfuellung'
  | 'navigation'
  | 'navmarke'
  | 'blatt';

/** Attribut für ein Element mit einer oder mehreren Stil-Rollen, z. B. `{...stilRolle('karte', 'eintrag')}`. */
export const stilRolle = (...rollen: StilRolle[]): { 'data-stil-rolle': string } => ({ 'data-stil-rolle': rollen.join(' ') });

/** Attribut für ein Element der Mini-Skizze im Fenster „Design“. */
export const skizzeRolle = (...rollen: StilRolle[]): { 'data-skizze-rolle': string } => ({ 'data-skizze-rolle': rollen.join(' ') });

type Deklarationen = Record<string, string>;

interface Regel {
  rolle: StilRolle;
  deklarationen: Deklarationen;
}

/**
 * Stil „Fensterplatz“ (REQ-198): Inhalte liegen ohne Karten auf dem Hintergrund, die Hauptnavigation ist abgesetzt.
 * Die Fensterszenen selbst stehen in src/fensterplatz/ und werden nur in diesem Stil gezeigt.
 */
function fensterplatzRegeln(): Regel[] {
  return [
    { rolle: 'karte', deklarationen: { 'background-color': 'transparent', 'box-shadow': 'none', 'border-color': 'transparent' } },
    { rolle: 'seitentitel', deklarationen: { 'font-weight': '400', 'font-size': `calc(${schriftgroesse('seite')} * 1.3 * var(--bz-ueberschrift-faktor))`, color: rubrikFarbe('dunkelbraun') } },
    { rolle: 'navigation', deklarationen: { 'background-color': szenenFarbe('leiste') } },
    { rolle: 'navmarke', deklarationen: { 'background-color': 'transparent' } },
  ];
}

/** Zusätzliche Regeln des Stils „Fensterplatz“ für Überschriften und Abstände der Hauptseiten. */
const fensterplatzZusatz = (): string => {
  const s = '[data-stil="fensterplatz"]';
  return [
    block([`${s} [data-start-abschnitt] [data-ueberschrift]`, `${s} [data-zitat-titel]`, `${s} [data-profil-ueberschrift]`], {
      'font-family': ueberschriftSchrift,
      'font-size': schriftgroesse('titel'),
      'font-weight': '600',
      'text-transform': 'none',
      'letter-spacing': 'normal',
      color: rubrikFarbe('dunkelbraun'),
    }),
    // Ohne Karte braucht der Inhalt keinen inneren Rand: volle Breite wie der übrige Seiteninhalt.
    block([`${s} [data-start-abschnitt] > [data-stil-rolle~="karte"]`, `${s} [data-seite="statistik"] > [data-stil-rolle~="karte"]`, `${s} [data-profil-abschnitt] > [data-stil-rolle~="karte"]`], {
      'padding-left': '0',
      'padding-right': '0',
    }),
    block([`${s} [data-statistik-karte]`, `${s} [data-start-abschnitt] > [data-stil-rolle~="karte"]`], { 'padding-top': '0', 'padding-bottom': '0' }),
    block([`${s} [data-abschnitt] [data-ueberschrift]`], { color: rubrikFarbe('dunkelbraun') }),
    block([`${s} [data-filter][aria-pressed="true"]`], { 'background-color': rubrikFarbe('primaer') }),
    // App-weit (REQ-203): Überschriften ohne Versalien, aktive Pillen in „Primär“, Holz statt Kartenflächen.
    block([`${s} [data-ueberschrift]`], { 'text-transform': 'none', 'letter-spacing': 'normal' }),
    block([`${s} [data-abschnitt-ueberschrift]`], { 'font-size': schriftgroesse('abschnitt'), color: rubrikFarbe('dunkelbraun') }),
    block([`${s} [data-buchdetails-titel]`, `${s} [data-stil-rolle~="blatt"]:not([data-update-fenster]) h2`], { 'font-family': ueberschriftSchrift, 'font-weight': '600' }),
    block([`${s} [data-stil-rolle~="reiter"][aria-pressed="true"]:not([data-kachel])`], { 'background-color': rubrikFarbe('primaer'), color: rubrikFarbe('hintergrund') }),
    block([`${s} [data-stil-rolle~="blatt"]:not([data-update-fenster])`], { 'box-shadow': `inset 0 5px 0 ${szenenFarbe('holz')}, inset 0 6.5px 0 ${szenenFarbe('holzkante')}, 0 -6px 24px color-mix(in srgb, ${szenenFarbe('dunkel')} 30%, transparent)` }),
    // Work Sans läuft breiter: „Figuren & Orte“ passt auch auf schmalen Geräten in die Pille.
    block([`${s} [data-reiter-bezeichnung]`, `${s} [data-zeitraum-pille]`], { 'font-size': `min(${schriftgroesse('meta')}, 3.5vw)` }),
    // Menüs decken vollständig, der Text dahinter scheint nicht durch.
    block([`${s} [role="menu"][data-stil-rolle~="blatt"]`], { 'background-color': rubrikFarbe('hintergrund'), 'backdrop-filter': 'none' }),
    // Listenansicht: Das Buch steht auf einem Brett.
    block([`${s} [data-listenkarte]`], { position: 'relative', 'align-items': 'flex-end', padding: '0 0 9px 4px', 'background-color': 'transparent', 'border-radius': '0', 'box-shadow': 'none' }),
    block([`${s} [data-liste-zeile]`], { position: 'relative', 'align-items': 'flex-end', 'padding-bottom': '9px', 'margin-bottom': '14px', 'border-bottom': 'none', 'box-shadow': 'none' }),
    block([`${s} [data-listenkarte]::after`, `${s} [data-liste-zeile]::after`], { content: '""', position: 'absolute', left: '0', right: '0', bottom: '0', height: '9px', 'border-radius': '4px', background: brettVerlauf }),
    // Raster mit drei Spalten: Nur die Enden einer Bretterreihe sind abgerundet.
    block([`${s} [data-rastereintrag]:nth-child(3n + 1) [data-regalbrett]`], { 'border-top-left-radius': '4px', 'border-bottom-left-radius': '4px' }),
    block([`${s} [data-rastereintrag]:nth-child(3n) [data-regalbrett]`, `${s} [data-rastereintrag]:last-child [data-regalbrett]`], { 'border-top-right-radius': '4px', 'border-bottom-right-radius': '4px' }),
    // Statistik-Kalender: Tage ohne Lesen behalten ihre Kachel.
    block([`${s} [data-kalender-tag][data-stil-rolle~="karte"]`], { 'background-color': rubrikFarbe('ghost') }),
    block([`${s} [data-liste-zeile] > *`], { 'margin-bottom': '0' }),
    block([`${s} [data-modus][aria-pressed="true"]`], { 'background-color': rubrikFarbe('primaer'), color: rubrikFarbe('hintergrund') }),
    block([`${s} [data-listenkarte] > :last-child`], { 'padding-bottom': '12px' }),
    block([`${s} [data-listenkarte] > :first-child`], { 'margin-bottom': '0' }),
    block([`${s} [data-statistik]`], { 'background-color': 'transparent', 'box-shadow': 'none' }),
    block([`${s} [data-seitenanzeige]`], { 'margin-top': '8px' }),
    // Bingofelder als Fenster.
    block([`${s} [data-bingo-feld]`, `${s} [data-bingo-vorschau]`], { 'border-top-left-radius': '22px', 'border-top-right-radius': '22px', 'border-bottom-left-radius': '3px', 'border-bottom-right-radius': '3px' }),
    // „Bibliothek“ bleibt auch auf schmalen Handys in einer Zeile.
    block([`${s} [data-stil-rolle~="navigation"] button`], { 'white-space': 'nowrap' }),
    // Titel stehen unter der Fensterbank, die Cover innerhalb des Rahmens (src/fensterplatz/Fensterbank.tsx).
    block([`${s} [data-fensterbank-inhalt] [data-buchtitel]`, `${s} [data-fensterbank-inhalt] [data-listentitel]`, `${s} [data-fensterbank-inhalt] [data-platzhaltertext]`], {
      'margin-top': '20px',
    }),
    block([`${s} [data-fensterbank-inhalt] > *`], { 'padding-left': '34px' }),
  ].join('\n');
};

/** Regeln je Stil; „Klassisch“ hat keine (bisheriges Aussehen aus den Inline-Stilen, REQ-071 AK-3). */
const regelnJeStil: Record<StilId, () => Regel[]> = {
  klassisch: () => [],
  fensterplatz: fensterplatzRegeln,
};

const block = (selektoren: string[], d: Deklarationen): string =>
  `${selektoren.join(',\n')} {\n${Object.entries(d)
    .map(([k, v]) => `  ${k}: ${v} !important;`)
    .join('\n')}\n}`;

function selektoren(stil: StilId, r: Regel): string[] {
  return [`[data-stil="${stil}"] [data-stil-rolle~="${r.rolle}"]`, `[data-stil-skizze="${stil}"] [data-skizze-rolle~="${r.rolle}"]`];
}

/** Stylesheet aller Stile (CSS-Text), wird einmal vom DesignAnbieter eingebunden. */
export function stilRegeln(): string {
  return stilReihenfolge
    .flatMap((stil) => regelnJeStil[stil]().map((r) => block(selektoren(stil, r), r.deklarationen)))
    .concat(fensterplatzZusatz())
    .join('\n');
}
