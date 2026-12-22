/**
 * Lesefortschritt, Sitzungen und Streak eines Buches (REQ-023 bis REQ-027). Reine Fachlogik ohne UI und Speicher.
 */
import { kalendertag, type Buch, type Fortschrittsmodus, type Sitzung } from './buch';

/** Gespeicherter Fortschrittsmodus; ohne Angabe „seite“ (REQ-024, AK-3). */
export const modusVon = (buch: Buch): Fortschrittsmodus => buch.fortschrittsmodus ?? 'seite';

/** Ob ein Fortschrittsbalken angezeigt wird: nur mit Seitenanzahl (REQ-023). */
export const hatSeitenanzahl = (buch: Buch): boolean => buch.seitenanzahl !== undefined && buch.seitenanzahl > 0;

/**
 * Exakter Fortschritt in Prozent (0–100, nicht gerundet): Modus „Seite“ aktuelle Seite / Seitenanzahl,
 * Modus „%“ der Prozentwert. Ohne Seitenanzahl bzw. ohne Fortschritt 0 (REQ-023, REQ-026).
 */
export function fortschrittExakt(buch: Buch): number {
  if (!hatSeitenanzahl(buch)) return 0;
  const wert = modusVon(buch) === 'prozent' ? (buch.fortschrittProzent ?? 0) : ((buch.aktuelleSeite ?? 0) * 100) / buch.seitenanzahl!;
  return Math.min(100, Math.max(0, wert));
}

/** Kaufmännisch auf eine ganze Zahl gerundet (nur nichtnegative Werte). */
export const kaufmaennisch = (wert: number): number => Math.floor(wert + 0.5);

/**
 * Gesicherter Fortschritt als Seitenzahl für die Sitzung (REQ-084): Modus „Seite“ die aktuelle Seite,
 * Modus „%“ Prozent × Seitenanzahl / 100, kaufmännisch gerundet.
 */
export function seiteVon(buch: Buch): number {
  if (modusVon(buch) === 'prozent') return kaufmaennisch(((buch.fortschrittProzent ?? 0) * (buch.seitenanzahl ?? 0)) / 100);
  return buch.aktuelleSeite ?? 0;
}

/** Fortschritt als ganze Prozentzahl für die Statistik-Pille (REQ-026). */
export const fortschrittGerundet = (buch: Buch): number => kaufmaennisch(fortschrittExakt(buch));

/**
 * Buch für die ANZEIGE des Lesefortschritts (REQ-167): Bei Status *gelesen* steht der Fortschritt auf 100 %, sonst
 * unverändert. Nur für die Anzeige; gespeichert und berechnet (Sitzungen, Statistik) wird mit dem echten Lesestand.
 */
export const anzeigeStand = (buch: Buch): Buch =>
  buch.status === 'gelesen' ? { ...buch, aktuelleSeite: buch.seitenanzahl, fortschrittProzent: 100 } : buch;

/** Angezeigte ganze Prozentzahl der Statistik-Pille (REQ-026); *gelesen* immer 100, auch ohne Seitenanzahl (REQ-167). */
export const anzeigeProzent = (buch: Buch): number => (buch.status === 'gelesen' ? 100 : fortschrittGerundet(buch));

/**
 * Angabe unter dem Balken: „42 / 400“ bzw. „5 %“ (REQ-023). Ohne Fortschrittswert wie ein Buch ohne
 * Fortschritt „0 / <Seitenanzahl>“, auch wenn der gespeicherte Modus „%“ ist (REQ-023 AK-8, REQ-093 AK-7).
 */
export function fortschrittText(buch: Buch): string {
  if (modusVon(buch) === 'prozent' && buch.fortschrittProzent !== undefined) return `${buch.fortschrittProzent} %`;
  return `${buch.aktuelleSeite ?? 0} / ${buch.seitenanzahl ?? 0}`;
}

/**
 * Startseite „Gerade am Lesen“, Variante B (REQ-102, AK-2): groß „11 %“ (ganze Prozent, kaufmännisch) und darunter
 * „Seite 42 von 400“; im Modus „%“ ist die Seite Prozent × Seitenanzahl / 100, kaufmännisch. Ohne Fortschrittswert
 * „0 %“ und „Seite 0 von <Seitenanzahl>“.
 */
export function startFortschritt(buch: Buch): { prozent: string; seiten: string } {
  return { prozent: `${fortschrittGerundet(buch)} %`, seiten: `Seite ${seiteVon(buch)} von ${buch.seitenanzahl ?? 0}` };
}

/** Gespeicherter Eingabewert für das Menü „Aktuelle Seite“ im gespeicherten Modus; sonst leer (REQ-024). */
export function gespeicherteEingabe(buch: Buch): string {
  const wert = modusVon(buch) === 'prozent' ? buch.fortschrittProzent : buch.aktuelleSeite;
  return wert === undefined ? '' : String(wert);
}

/** Rechnet eine Eingabe beim Moduswechsel um (kaufmännisch gerundet); leer bleibt leer (REQ-024, AK-9). */
export function umrechnen(eingabe: string, von: Fortschrittsmodus, nach: Fortschrittsmodus, seitenanzahl: number): string {
  // Leer bleibt leer; ungültige Eingaben (keine ganze Zahl ab 0) bleiben stehen und werden beim Sichern abgelehnt.
  if (!/^\d+$/.test(eingabe) || von === nach || !(seitenanzahl > 0)) return eingabe;
  const wert = Number(eingabe);
  const ergebnis = nach === 'prozent' ? (wert * 100) / seitenanzahl : (wert * seitenanzahl) / 100;
  return String(kaufmaennisch(ergebnis));
}

/** Obergrenze der Eingabe im jeweiligen Modus (REQ-024: Seitenanzahl bzw. 100). */
export const obergrenze = (modus: Fortschrittsmodus, seitenanzahl: number): number => (modus === 'prozent' ? 100 : seitenanzahl);

export type FortschrittPruefung = { ok: true; wert: number } | { ok: false; grund: 'leer' | 'zuGross' | 'ungueltig' };

/** Prüft eine Eingabe im Menü „Aktuelle Seite“: ganze Zahl von 0 bis zur Obergrenze (REQ-024). */
export function fortschrittPruefen(eingabe: string, modus: Fortschrittsmodus, seitenanzahl: number): FortschrittPruefung {
  const text = eingabe.trim();
  if (text === '') return { ok: false, grund: 'leer' };
  if (!/^\d+$/.test(text)) return { ok: false, grund: 'ungueltig' };
  const wert = Number(text);
  if (wert > obergrenze(modus, seitenanzahl)) return { ok: false, grund: 'zuGross' };
  return { ok: true, wert };
}

/**
 * Ergebnis des Sicherns im Menü „Aktuelle Seite“: neuer Fortschritt und Modus; bei einer Erhöhung
 * des Fortschrittsanteils kommt eine Sitzung mit dem Zeitpunkt `jetzt` hinzu (REQ-024, AK-12/AK-13).
 */
export function fortschrittSichern(buch: Buch, modus: Fortschrittsmodus, wert: number, jetzt: Date): Buch {
  const vorher = fortschrittExakt(buch);
  const neu: Buch = { ...buch, fortschrittsmodus: modus };
  if (modus === 'prozent') {
    neu.fortschrittProzent = wert;
    delete neu.aktuelleSeite;
  } else {
    neu.aktuelleSeite = wert;
    delete neu.fortschrittProzent;
  }
  const nachher = fortschrittExakt(neu);
  const sitzungen: Sitzung[] = [...(buch.sitzungen ?? [])];
  if (nachher > vorher) sitzungen.push({ zeitpunkt: jetzt.toISOString(), seite: seiteVon(neu) });
  if (sitzungen.length > 0) neu.sitzungen = sitzungen;
  return neu;
}

// ---------------------------------------------------------------------------------------------------------------
// „Gelesen am“: Fortschritt für einen früheren Tag nachtragen (REQ-149)
// ---------------------------------------------------------------------------------------------------------------

/** Uhrzeit einer nachgetragenen Sitzung an einem früheren Tag (REQ-149, Auslegung). */
export const NACHTRAG_STUNDE = 12;

/** Lokaler Kalendertag „JJJJ-MM-TT“ → Date um 12:00 Uhr lokal; ungültig → undefined. */
export function tagAlsDatum(tag: string): Date | undefined {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(tag);
  if (!m) return undefined;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), NACHTRAG_STUNDE);
  return kalendertag(d) === tag ? d : undefined;
}

/** Gültige Sitzungen eines Buches zeitlich aufsteigend; gleicher Zeitpunkt in der Reihenfolge des Anlegens (REQ-149). */
export function sitzungenZeitlich(buch: Pick<Buch, 'sitzungen'>): { ms: number; seite?: number }[] {
  return (buch.sitzungen ?? [])
    .map((s) => ({ ms: Date.parse(s.zeitpunkt), seite: s.seite }))
    .filter((s) => !Number.isNaN(s.ms))
    .sort((a, b) => a.ms - b.ms);
}

/** Kalendertage „JJJJ-MM-TT“, an denen das Buch mindestens eine Sitzung hat (Punkte der Monatsansicht, REQ-149). */
export function sitzungstage(buch: Pick<Buch, 'sitzungen'>): Set<string> {
  return new Set(sitzungenZeitlich(buch).map((s) => kalendertag(new Date(s.ms))));
}

/**
 * Fall B (REQ-149): Das Buch hat eine Sitzung an einem Tag nach `tag`. Dann bleibt der Fortschritt des Buches
 * unverändert und es wird nur eine Sitzung nachgetragen. Für heute (oder später) immer false.
 */
export function istNachtrag(buch: Pick<Buch, 'sitzungen'>, tag: string, jetzt: Date): boolean {
  if (tag >= kalendertag(jetzt)) return false;
  return sitzungenZeitlich(buch).some((s) => kalendertag(new Date(s.ms)) > tag);
}

export type SichernAmErgebnis = { ok: true; buch: Buch } | { ok: false };

/**
 * „Sichern“ im Menü „Aktuelle Seite“ mit gewähltem Tag „Gelesen am“ (REQ-149). `wert` ist eine bereits geprüfte
 * Eingabe (`fortschrittPruefen`).
 * - Heute: wie REQ-024, Sitzung mit dem Zeitpunkt `jetzt`.
 * - Früherer Tag ohne spätere Sitzung (Fall A): wie REQ-024, die Sitzung erhält den Tag um 12:00 Uhr lokal.
 * - Früherer Tag mit späterer Sitzung (Fall B): Fortschritt des Buches bleibt, nur eine Sitzung am Tag um 12:00 Uhr
 *   kommt hinzu. Der Anteil muss größer als der der zeitlich vorherigen Sitzung (ohne: größer als 0) und höchstens so
 *   groß wie der der nächsten späteren Sitzung sein, sonst `{ ok: false }` (nichts speichern).
 * Sitzungen ohne Seitenangabe (vor REQ-084) begrenzen den Nachtrag nicht.
 */
export function fortschrittSichernAm(buch: Buch, modus: Fortschrittsmodus, wert: number, tag: string, jetzt: Date): SichernAmErgebnis {
  if (tag >= kalendertag(jetzt)) return { ok: true, buch: fortschrittSichern(buch, modus, wert, jetzt) };
  const zeitpunkt = tagAlsDatum(tag);
  if (!zeitpunkt) return { ok: false };
  if (!istNachtrag(buch, tag, jetzt)) return { ok: true, buch: fortschrittSichern(buch, modus, wert, zeitpunkt) };

  const seiten = buch.seitenanzahl ?? 0;
  if (!(seiten > 0)) return { ok: false };
  const anteil = modus === 'prozent' ? wert / 100 : wert / seiten;
  const ms = zeitpunkt.getTime();
  const mitSeite = sitzungenZeitlich(buch).filter((s) => s.seite !== undefined);
  const vorher = mitSeite.filter((s) => s.ms <= ms).at(-1);
  const nachher = mitSeite.find((s) => s.ms > ms);
  const untergrenze = vorher ? vorher.seite! / seiten : 0;
  if (!(anteil > untergrenze)) return { ok: false };
  if (nachher && anteil > nachher.seite! / seiten) return { ok: false };

  const seite = modus === 'prozent' ? kaufmaennisch((wert * seiten) / 100) : wert;
  const sitzungen: Sitzung[] = [...(buch.sitzungen ?? []), { zeitpunkt: zeitpunkt.toISOString(), seite }];
  return { ok: true, buch: { ...buch, sitzungen } };
}

/**
 * Fortschritt leeren (REQ-024 AK-8, REQ-093 AK-7): aktuelle Seite und Prozentwert entfallen.
 * Der gespeicherte Fortschrittsmodus bleibt erhalten (REQ-024: Modus pro Buch gespeichert).
 * Es entsteht keine Sitzung; bisherige Sitzungen bleiben unverändert.
 */
export function fortschrittEntfernen(buch: Buch): Buch {
  const neu: Buch = { ...buch };
  delete neu.aktuelleSeite;
  delete neu.fortschrittProzent;
  return neu;
}

/** Prüft die Seitenanzahl im Menü „Buchlänge“: ganze Zahl ab 1 (REQ-025). */
export function seitenanzahlPruefen(eingabe: string): { ok: true; wert: number } | { ok: false; grund: 'leer' | 'ungueltig' } {
  const text = eingabe.trim();
  if (text === '') return { ok: false, grund: 'leer' };
  if (!/^\d+$/.test(text) || Number(text) < 1) return { ok: false, grund: 'ungueltig' };
  return { ok: true, wert: Number(text) };
}

/** Kalendertag nach lokaler Gerätezeit als Schlüssel „JJJJ-M-T“ (REQ-027, AK-6). */
const tagSchluessel = (d: Date): string => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

/** Derselbe lokale Kalendertag um `tage` verschoben (sommerzeitfest über das Kalenderdatum). */
const tagVerschieben = (d: Date, tage: number): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate() + tage, 12);

/** Lesetage (Schlüssel „JJJJ-M-T“) aus Sitzungen; mehrere Sitzungen am Tag zählen einmal. */
function lesetagSchluessel(sitzungen: readonly Sitzung[] | undefined): Set<string> {
  const tage = new Set<string>();
  for (const s of sitzungen ?? []) {
    const d = new Date(s.zeitpunkt);
    if (!Number.isNaN(d.getTime())) tage.add(tagSchluessel(d));
  }
  return tage;
}

/** Zustand der Flamme des Gesamt-Streaks (REQ-108). */
export type FlammenZustand = 'aktiv' | 'ausgegraut' | 'inaktiv';

/**
 * Zustand der Gesamt-Streak-Flamme (REQ-108): „aktiv“ (angezündet), wenn heute ein Lesetag ist; „ausgegraut“, wenn
 * gestern, aber heute noch nicht gelesen wurde; sonst „inaktiv“ (erloschen, 0).
 */
export function flammenZustand(sitzungen: readonly Sitzung[] | undefined, jetzt: Date): FlammenZustand {
  const tage = lesetagSchluessel(sitzungen);
  if (tage.has(tagSchluessel(tagVerschieben(jetzt, 0)))) return 'aktiv';
  if (tage.has(tagSchluessel(tagVerschieben(jetzt, -1)))) return 'ausgegraut';
  return 'inaktiv';
}

/**
 * „Längste Serie“ (REQ-109): längste lückenlose Folge von Lesetagen über die gesamte Historie,
 * unabhängig von heute. Mehrere Sitzungen am selben Kalendertag zählen als ein Tag.
 */
export function laengsterStreak(sitzungen: readonly Sitzung[] | undefined): number {
  const tage = lesetagSchluessel(sitzungen);
  let rekord = 0;
  for (const schluessel of tage) {
    const [j, m, t] = schluessel.split('-').map(Number);
    const tag = new Date(j, m - 1, t, 12);
    // Nur am Beginn einer Folge zählen (Vortag ist kein Lesetag).
    if (tage.has(tagSchluessel(tagVerschieben(tag, -1)))) continue;
    let laenge = 0;
    for (let d = tag; tage.has(tagSchluessel(d)); d = tagVerschieben(d, 1)) laenge += 1;
    rekord = Math.max(rekord, laenge);
  }
  return rekord;
}

/**
 * Streak eines Buches: Anzahl lückenlos aufeinanderfolgender Lesetage (lokale Kalendertage mit mindestens
 * einer Sitzung), die heute oder gestern enden; sonst 0 (REQ-027).
 */
export function streak(sitzungen: readonly Sitzung[] | undefined, jetzt: Date): number {
  const tage = lesetagSchluessel(sitzungen);
  let tag = tagVerschieben(jetzt, 0);
  if (!tage.has(tagSchluessel(tag))) {
    tag = tagVerschieben(tag, -1);
    if (!tage.has(tagSchluessel(tag))) return 0;
  }
  let anzahl = 0;
  while (tage.has(tagSchluessel(tag))) {
    anzahl += 1;
    tag = tagVerschieben(tag, -1);
  }
  return anzahl;
}
