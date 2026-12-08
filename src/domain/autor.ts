/**
 * Autor als Vor- und Nachname (REQ-156): Aufteilen eines Namens (Migration, Online-Treffer), Anzeige im gewählten
 * Format, Suche, Vergleich und Sortierung. Reine Logik ohne UI und Speicher.
 */

/** Die beiden Teile des Autors eines Buches; jeder Teil optional, nie leer gespeichert. */
export interface Autorname {
  vorname?: string;
  nachname?: string;
}

/** Anzeigeformat „Autorennamen“ (Profil › App, REQ-156). */
export type Autorformat = 'vorname-nachname' | 'nachname-vorname';

export const AUTORFORMATE: readonly { id: Autorformat; name: string }[] = [
  { id: 'vorname-nachname', name: 'Vorname Nachname' },
  { id: 'nachname-vorname', name: 'Nachname, Vorname' },
];

/** Standard „Vorname Nachname“ (REQ-156). */
export const STANDARD_AUTORFORMAT: Autorformat = 'vorname-nachname';

export const istAutorformat = (w: unknown): w is Autorformat => AUTORFORMATE.some((f) => f.id === w);

export const autorformatName = (f: Autorformat): string => AUTORFORMATE.find((x) => x.id === f)?.name ?? '';

/** Getrimmter, nicht leerer Text oder undefined. */
const teil = (w: unknown): string | undefined => (typeof w === 'string' && w.trim() !== '' ? w.trim() : undefined);

/** Vor- und Nachname bereinigt: Leerzeichen am Rand entfernt, leere Teile fehlen. */
export function autorBereinigt(a: { vorname?: unknown; nachname?: unknown }): Autorname {
  const vorname = teil(a.vorname);
  const nachname = teil(a.nachname);
  return { ...(vorname ? { vorname } : {}), ...(nachname ? { nachname } : {}) };
}

/** Hat ein Buch einen Autor (mindestens ein Teil nicht leer)? */
export const hatAutor = (a: Autorname): boolean => !!(teil(a.vorname) || teil(a.nachname));

const wortzahl = (t: string): number => t.trim().split(/\s+/).filter(Boolean).length;

/**
 * Unklarer Fall (REQ-156, Auslegung): mehr als ein Komma, Trenner „ und “, „ and “, „ & “, „;“ oder „/“, Klammern,
 * Kürzel wie „Hrsg.“ oder „Hg.“, oder genau ein Komma mit jeweils mehr als einem Wort davor und danach.
 */
export function istUnklarerAutor(text: string): boolean {
  const t = text.trim();
  const kommas = (t.match(/,/g) ?? []).length;
  if (kommas > 1) return true;
  if (/\s(?:und|and|&)\s/i.test(` ${t} `) || /[;/]/.test(t)) return true;
  if (/[()[\]]/.test(t)) return true;
  if (/(?:^|[\s(])(?:Hrsg|Hg)\./i.test(t)) return true;
  if (kommas === 1) {
    const [vor, nach] = t.split(',');
    if (wortzahl(vor) > 1 && wortzahl(nach) > 1) return true;
  }
  return false;
}

/**
 * Teilt einen Autornamen auf (Migration und Online-Treffer, REQ-156):
 * - unklarer Fall: ganzer Text in „Nachname“, „Vorname“ leer;
 * - genau ein Komma: davor Nachname, danach Vorname;
 * - sonst: letztes Wort Nachname, alle Wörter davor Vorname; ein einzelnes Wort ist der Nachname.
 */
export function autorAufteilen(text: string | undefined): Autorname {
  const t = (text ?? '').trim();
  if (!t) return {};
  if (istUnklarerAutor(t)) return { nachname: t };
  if (t.includes(',')) {
    const [vor, nach] = t.split(',');
    return autorBereinigt({ vorname: nach, nachname: vor });
  }
  const woerter = t.split(/\s+/);
  const nachname = woerter.pop();
  return autorBereinigt({ vorname: woerter.join(' '), nachname });
}

/**
 * Autor im gewählten Format (REQ-156): „Rebecca Yarros“ bzw. „Yarros, Rebecca“. Fehlt ein Teil, nur der vorhandene
 * ohne Komma; fehlen beide, undefined.
 */
export function autorText(a: Autorname, format: Autorformat = STANDARD_AUTORFORMAT): string | undefined {
  const v = teil(a.vorname);
  const n = teil(a.nachname);
  if (!v && !n) return undefined;
  if (!v || !n) return v ?? n;
  return format === 'nachname-vorname' ? `${n}, ${v}` : `${v} ${n}`;
}

/**
 * Findet der Suchbegriff den Autor (REQ-156)? Vorname, Nachname und beide Reihenfolgen, ohne Groß-/Kleinschreibung.
 * `begriff` wird getrimmt und klein geschrieben erwartet bzw. hier angeglichen.
 */
export function autorPasst(a: Autorname, begriff: string): boolean {
  const s = begriff.trim().toLocaleLowerCase('de');
  if (!s) return true;
  const v = teil(a.vorname) ?? '';
  const n = teil(a.nachname) ?? '';
  if (!v && !n) return false;
  return [`${v} ${n}`, `${n} ${v}`, `${n}, ${v}`].some((x) => x.trim().toLocaleLowerCase('de').includes(s));
}

/**
 * Kombinierte Suche in Titel und Autor (REQ-137, REQ-156): wie bisher „<Titel> <Autor>“ als ein Text, damit z. B.
 * „wing yarros“ „Fourth Wing“ von Rebecca Yarros findet. Der Autor zählt in jeder Reihenfolge („Vorname Nachname“,
 * „Nachname Vorname“, „Nachname, Vorname“); dazu Titel bzw. Autor allein.
 */
export function titelOderAutorPasst(titel: string, a: Autorname, begriff: string): boolean {
  const s = begriff.trim().toLocaleLowerCase('de');
  if (!s) return true;
  const t = titel.toLocaleLowerCase('de');
  if (t.includes(s) || autorPasst(a, s)) return true;
  const v = teil(a.vorname) ?? '';
  const n = teil(a.nachname) ?? '';
  if (!v && !n) return false;
  return [`${v} ${n}`, `${n} ${v}`, `${n}, ${v}`].some((x) => `${t} ${x.trim().toLocaleLowerCase('de')}`.includes(s));
}

const vergleich = new Intl.Collator('de', { sensitivity: 'base', numeric: true });

/** Text A–Z ohne Groß-/Kleinschreibung; leere Texte zuletzt. */
function textZuletzt(a: string, b: string): number {
  if (!a || !b) return (a ? 0 : 1) - (b ? 0 : 1);
  return vergleich.compare(a, b);
}

/** „Nach Autor“ bzw. Gruppen „Autoren“ (REQ-156): Nachname, dann Vorname, A–Z; ohne Autor zuletzt. */
export function autorVergleich(a: Autorname, b: Autorname): number {
  const ha = hatAutor(a);
  const hb = hatAutor(b);
  if (!ha || !hb) return (ha ? 0 : 1) - (hb ? 0 : 1);
  return textZuletzt(teil(a.nachname) ?? '', teil(b.nachname) ?? '') || textZuletzt(teil(a.vorname) ?? '', teil(b.vorname) ?? '');
}

/**
 * „Vorname“ (REQ-156): Vorname, dann Nachname, A–Z; fehlt der Vorname, zählt der Nachname an seiner Stelle
 * (Auslegung). Ohne Autor zuletzt.
 */
export function vornameVergleich(a: Autorname, b: Autorname): number {
  const ha = hatAutor(a);
  const hb = hatAutor(b);
  if (!ha || !hb) return (ha ? 0 : 1) - (hb ? 0 : 1);
  const erst = (x: Autorname) => teil(x.vorname) ?? teil(x.nachname) ?? '';
  return vergleich.compare(erst(a), erst(b)) || textZuletzt(teil(a.nachname) ?? '', teil(b.nachname) ?? '');
}

/** Vergleichstext für die Duplikatprüfung (REQ-126, REQ-156): „Vorname Nachname“. */
export const autorVergleichstext = (a: Autorname): string => [teil(a.vorname), teil(a.nachname)].filter(Boolean).join(' ');

/** Schlüssel eines Autors für Gruppen (gleiche Person = gleicher Vor- und Nachname, ohne Groß-/Kleinschreibung). */
export const autorSchluessel = (a: Autorname): string =>
  `${(teil(a.nachname) ?? '').toLocaleLowerCase('de')}\u0000${(teil(a.vorname) ?? '').toLocaleLowerCase('de')}`;

/** Objekt ohne Autor-Teile und mit den neuen (bereinigten) Teilen; beide leer entfernt den Autor. */
export function autorSetzen<T extends Autorname>(objekt: T, a: { vorname?: string; nachname?: string }): T {
  const { vorname: _v, nachname: _n, ...rest } = objekt;
  void _v;
  void _n;
  return { ...rest, ...autorBereinigt(a) } as T;
}
