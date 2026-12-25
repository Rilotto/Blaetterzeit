/**
 * Buchfilter der Übersichten (REQ-187, REQ-188): Filterstand, Wirkung, angebotene Werte und Texte. Reine Fachlogik ohne
 * UI und Speicher. Nicht zu verwechseln mit der Filterleiste („Alle“, „Für dich“ …, REQ-006).
 */
import { datumTeile, FORMATE, SONDERAUSGABEN, UNTERFORMATE } from './ausgabe';
import { autorAufteilen, autorText, autorVergleich, type Autorname } from './autor';
import { LESESTATUS, type Buch, type LesestatusId } from './buch';
import { alleEintraege, vergleichsform, type Katalog, type KatalogArt } from './katalog';

export interface Buchfilter {
  status: LesestatusId[];
  genres: string[];
  /** Als einzige Eigenschaft müssen alle gewählten Werte passen. */
  tropes: string[];
  /** `print|hardcover|paperback|taschenbuch|kleinformat|ebook|hoerbuch`; „print“ trifft alle Print-Bücher. */
  formate: string[];
  sterne: number[];
  /** Bücher mit einer dieser Inhaltswarnungen verschwinden. */
  ohneWarnungen: string[];
  /** Grenzen einschließlich; vertauschte Werte gelten umgekehrt. */
  seitenVon?: number;
  seitenBis?: number;
  beendetJahre: number[];
  /** „Nachname, Vorname“. */
  autoren: string[];
  erscheinungsjahre: number[];
  verlage: string[];
  sonderausgaben: string[];
}

export const LEERER_FILTER: Buchfilter = {
  status: [],
  genres: [],
  tropes: [],
  formate: [],
  sterne: [],
  ohneWarnungen: [],
  beendetJahre: [],
  autoren: [],
  erscheinungsjahre: [],
  verlage: [],
  sonderausgaben: [],
};

/** Eigenschaften mit wählbaren Werten; die Seitenzahl hat stattdessen zwei Grenzen. */
export type Listenfeld = Exclude<keyof Buchfilter, 'seitenVon' | 'seitenBis'>;
export type Filterwert = string | number;

/** Reihenfolge wie im Blatt „Filter“. */
const FELDER_VOR_SEITEN = ['status', 'genres', 'tropes', 'formate', 'sterne', 'ohneWarnungen'] as const satisfies readonly Listenfeld[];
const FELDER_NACH_SEITEN = ['beendetJahre', 'autoren', 'erscheinungsjahre', 'verlage', 'sonderausgaben'] as const satisfies readonly Listenfeld[];
const LISTENFELDER: readonly Listenfeld[] = [...FELDER_VOR_SEITEN, ...FELDER_NACH_SEITEN];

const FORMATWERTE: readonly { id: string; name: string }[] = [FORMATE[0], ...UNTERFORMATE, ...FORMATE.slice(1)];

/** Vergleichsschlüssel: Schreibweisen, die als derselbe Eintrag gelten (REQ-170), ergeben denselben. */
const schluessel = (wert: Filterwert): string => (typeof wert === 'number' ? String(wert) : vergleichsform(wert));

const autorWert = (b: Autorname): string | undefined => autorText(b, 'nachname-vorname');

const vorhanden = <T extends Filterwert>(w: T | undefined): T[] => (w === undefined || w === '' ? [] : [w]);

/** Erscheinungsjahr; ein vollständiges Datum hat Vorrang wie in der Anzeige (REQ-092). */
const erschienenJahr = (b: Buch): number | undefined => (b.erscheinungsdatum ? datumTeile(b.erscheinungsdatum)?.[0] : undefined) ?? b.erscheinungsjahr;

/** Werte eines Buches je Eigenschaft; leer = keine Angabe. */
const WERTE: Record<Listenfeld, (b: Buch) => readonly Filterwert[]> = {
  status: (b) => [b.status],
  genres: (b) => b.genres ?? [],
  tropes: (b) => b.tropes ?? [],
  formate: (b) => (b.format === 'print' ? ['print', ...vorhanden(b.unterformat)] : vorhanden(b.format)),
  sterne: (b) => vorhanden(b.bewertungen?.sterne),
  ohneWarnungen: (b) => b.inhaltswarnungen ?? [],
  beendetJahre: (b) => vorhanden(b.beendetAm === undefined ? undefined : Number(b.beendetAm.slice(0, 4))),
  autoren: (b) => vorhanden(autorWert(b)),
  erscheinungsjahre: (b) => vorhanden(erschienenJahr(b)),
  verlage: (b) => vorhanden(b.verlag),
  sonderausgaben: (b) => vorhanden(b.sonderausgabe),
};

/** Grenzen der Seitenzahl in richtiger Reihenfolge. */
function seitengrenzen({ seitenVon: von, seitenBis: bis }: Buchfilter): { von?: number; bis?: number } {
  return von !== undefined && bis !== undefined && von > bis ? { von: bis, bis: von } : { von, bis };
}

const mitSeiten = (f: Buchfilter): boolean => f.seitenVon !== undefined || f.seitenBis !== undefined;

/** Bücher, die zu allen gewählten Eigenschaften passen, in unveränderter Reihenfolge (REQ-188). */
export function filterAnwenden(buecher: readonly Buch[], filter: Buchfilter): Buch[] {
  const pruefungen: ((b: Buch) => boolean)[] = [];
  for (const feld of LISTENFELDER) {
    const gewaehlt = new Set((filter[feld] as readonly Filterwert[]).map(schluessel));
    if (gewaehlt.size === 0) continue;
    const werte = WERTE[feld];
    const trifft = (b: Buch) => werte(b).some((w) => gewaehlt.has(schluessel(w)));
    if (feld === 'ohneWarnungen') pruefungen.push((b) => !trifft(b));
    else if (feld === 'tropes') {
      pruefungen.push((b) => {
        const hat = new Set(werte(b).map(schluessel));
        return [...gewaehlt].every((g) => hat.has(g));
      });
    } else pruefungen.push(trifft);
  }
  if (mitSeiten(filter)) {
    const { von = 0, bis = Infinity } = seitengrenzen(filter);
    pruefungen.push(({ seitenanzahl: s }) => s !== undefined && s >= von && s <= bis);
  }
  return buecher.filter((b) => pruefungen.every((p) => p(b)));
}

/** Anzahl der aktiven Filter: jeder gewählte Wert einzeln, die Seitenzahl als einer (REQ-187). */
export const filterAnzahl = (filter: Buchfilter): number =>
  LISTENFELDER.reduce((summe, feld) => summe + filter[feld].length, mitSeiten(filter) ? 1 : 0);

/** Bücher ohne Angabe zu Inhaltswarnungen; „Nichts, wovor zu warnen ist“ zählt als Angabe (REQ-188). */
export const ohneWarnungsangabe = (buecher: readonly Buch[]): number =>
  buecher.filter((b) => !b.keineWarnungen && !b.inhaltswarnungen?.length).length;

export const istGewaehlt = (filter: Buchfilter, feld: Listenfeld, wert: Filterwert): boolean =>
  (filter[feld] as readonly Filterwert[]).some((w) => schluessel(w) === schluessel(wert));

/** Wählt einen Wert bzw. hebt ihn wieder auf. */
export function filterUmschalten(filter: Buchfilter, feld: Listenfeld, wert: Filterwert): Buchfilter {
  const bisher = filter[feld] as readonly Filterwert[];
  const neu = istGewaehlt(filter, feld, wert) ? bisher.filter((w) => schluessel(w) !== schluessel(wert)) : [...bisher, wert];
  return { ...filter, [feld]: neu };
}

/** Wählbarer Wert mit Anzeigetext. */
export interface Filteroption {
  wert: Filterwert;
  text: string;
}
export type Filteroptionen = Record<Listenfeld, Filteroption[]>;
export type AutorAnzeige = (a: Autorname) => string | undefined;

const benannt = (liste: readonly { id: string; name: string }[], wert: Filterwert): string => liste.find((e) => e.id === wert)?.name ?? String(wert);

/** Anzeigetext eines Werts ohne Zusatz (außer Autoren). */
function wertText(feld: Listenfeld, wert: Filterwert): string {
  if (feld === 'status') return LESESTATUS.find((s) => s.id === wert)?.bezeichnung ?? String(wert);
  if (feld === 'formate') return benannt(FORMATWERTE, wert);
  if (feld === 'sonderausgaben') return benannt(SONDERAUSGABEN, wert);
  return String(wert);
}

const textVergleich = new Intl.Collator('de', { sensitivity: 'base', numeric: true });

/**
 * Angebotene Werte (REQ-187): alle, die bei mindestens einem Buch vorkommen, dazu die in `filter` gewählten. Genres,
 * Tropes und Inhaltswarnungen in der Reihenfolge ihrer Listen, Namen A–Z, Jahre und Sterne absteigend.
 */
export function filteroptionen(buecher: readonly Buch[], filter: Buchfilter, kataloge: Record<KatalogArt, Katalog>, autor: AutorAnzeige): Filteroptionen {
  /** Vorkommende und gewählte Werte je Schlüssel in der zuerst gefundenen Schreibweise. */
  const sammeln = (feld: Listenfeld): Map<string, Filterwert> => {
    const werte = new Map<string, Filterwert>();
    const merken = (w: Filterwert) => {
      const s = schluessel(w);
      if (!werte.has(s)) werte.set(s, w);
    };
    for (const b of buecher) WERTE[feld](b).forEach(merken);
    (filter[feld] as readonly Filterwert[]).forEach(merken);
    return werte;
  };
  const option = (feld: Listenfeld) => (wert: Filterwert): Filteroption => ({ wert, text: wertText(feld, wert) });
  const nachListe = (feld: Listenfeld, liste: readonly Filterwert[]): Filteroption[] => {
    const werte = sammeln(feld);
    const inListe = liste.filter((w) => werte.delete(schluessel(w)));
    // Nur bei Büchern vorhandene Werte stehen wie im Auswahlfenster am Ende (REQ-170, AK-10).
    return [...inListe, ...werte.values()].map(option(feld));
  };
  const absteigend = (feld: Listenfeld): Filteroption[] => [...sammeln(feld).values()].sort((a, b) => Number(b) - Number(a)).map(option(feld));

  const autoren = new Map<string, { wert: string; name: Autorname }>();
  for (const b of buecher) {
    const wert = autorWert(b);
    if (wert !== undefined && !autoren.has(schluessel(wert))) autoren.set(schluessel(wert), { wert, name: b });
  }
  for (const wert of filter.autoren) if (!autoren.has(schluessel(wert))) autoren.set(schluessel(wert), { wert, name: autorAufteilen(wert) });

  const formate = nachListe('formate', FORMATWERTE.map((f) => f.id));
  const printOhneUnterformat = buecher.some((b) => b.format === 'print' && !b.unterformat);
  return {
    status: nachListe('status', LESESTATUS.map((s) => s.id)),
    genres: nachListe('genres', alleEintraege(kataloge.genres)),
    tropes: nachListe('tropes', alleEintraege(kataloge.tropes)),
    formate: formate.filter((f) => f.wert !== 'print' || printOhneUnterformat || filter.formate.includes('print')),
    sterne: absteigend('sterne'),
    ohneWarnungen: nachListe('ohneWarnungen', alleEintraege(kataloge.inhaltswarnungen)),
    beendetJahre: absteigend('beendetJahre'),
    autoren: [...autoren.values()].sort((a, b) => autorVergleich(a.name, b.name)).map((a) => ({ wert: a.wert, text: autor(a.name) ?? a.wert })),
    erscheinungsjahre: absteigend('erscheinungsjahre'),
    verlage: [...sammeln('verlage').values()].sort((a, b) => textVergleich.compare(String(a), String(b))).map(option('verlage')),
    sonderausgaben: nachListe('sonderausgaben', SONDERAUSGABEN.map((s) => s.id)),
  };
}

/** Text der Seitenzahl: „ab 200 Seiten“, „bis 400 Seiten“, „200–400 Seiten“ (REQ-188). */
export function seitenText(filter: Buchfilter): string {
  const { von, bis } = seitengrenzen(filter);
  if (von === undefined) return bis === undefined ? '' : `bis ${bis} Seiten`;
  return bis === undefined ? `ab ${von} Seiten` : `${von}–${bis} Seiten`;
}

function pillenText(feld: Listenfeld, wert: Filterwert, buecher: readonly Buch[], autor: AutorAnzeige): string {
  const text = wertText(feld, wert);
  if (feld === 'autoren') {
    const buch = buecher.find((b) => schluessel(autorWert(b) ?? '') === schluessel(wert));
    return autor(buch ?? autorAufteilen(text)) ?? text;
  }
  if (feld === 'sterne') return wert === 1 ? '1 Stern' : `${text} Sterne`;
  if (feld === 'ohneWarnungen') return `Ohne: ${text}`;
  if (feld === 'beendetJahre') return `Beendet ${text}`;
  if (feld === 'erscheinungsjahre') return `Erschienen ${text}`;
  return text;
}

/** Ein aktiver Filter als Pille unter der Suche (REQ-188). */
export interface AktiverFilter {
  id: string;
  text: string;
  /** Filterstand ohne diesen Filter. */
  ohne: Buchfilter;
}

/** Alle aktiven Filter in der Reihenfolge des Blatts; Autoren im gewählten Format (REQ-156). */
export function aktiveFilter(filter: Buchfilter, buecher: readonly Buch[], autor: AutorAnzeige): AktiverFilter[] {
  const pillen = (felder: readonly Listenfeld[]): AktiverFilter[] =>
    felder.flatMap((feld) =>
      filter[feld].map((wert) => ({ id: `${feld}:${wert}`, text: pillenText(feld, wert, buecher, autor), ohne: filterUmschalten(filter, feld, wert) })),
    );
  const seiten = mitSeiten(filter) ? [{ id: 'seiten', text: seitenText(filter), ohne: { ...filter, seitenVon: undefined, seitenBis: undefined } }] : [];
  return [...pillen(FELDER_VOR_SEITEN), ...seiten, ...pillen(FELDER_NACH_SEITEN)];
}
