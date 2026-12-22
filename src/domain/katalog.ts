/**
 * Listen der Genres, Tropes und Inhaltswarnungen („Katalog“, REQ-170 bis REQ-174): Einträge in Abschnitten, Favoriten
 * und Stellung von „A–Z“. Reine Logik ohne UI und Speicher; alle Funktionen liefern neue Objekte. Bücher speichern
 * die Namen der Einträge, nicht IDs.
 */
import type { Buch } from './buch';

export type KatalogArt = 'genres' | 'tropes' | 'inhaltswarnungen';

export interface KatalogAbschnitt {
  /** Mitgelieferte Abschnitte haben feste Kennungen, eigene eine UUID. */
  id: string;
  name: string;
  eintraege: string[];
}

export interface Katalog {
  /** Genres: genau ein Abschnitt (id „allgemein“), wird nicht als Abschnitt angezeigt. */
  abschnitte: KatalogAbschnitt[];
  /** Namen in der Reihenfolge, in der sie gewählt wurden. */
  favoriten: string[];
  az: boolean;
}

/** Fester Abschnitt „Allgemein“: nicht änderbar, nicht löschbar, steht am Ende. */
export const ALLGEMEIN_ID = 'allgemein';

/** Höchstens wählbare Einträge je Buch; undefined = keine Grenze (REQ-170). */
export const OBERGRENZE: Record<KatalogArt, number | undefined> = { genres: 10, tropes: 20, inhaltswarnungen: undefined };

/** Höchstlänge der Namen von Einträgen und Abschnitten (REQ-171). */
export const NAME_MAX = 40;

const abschnitt = (id: string, name: string, eintraege: string): KatalogAbschnitt => ({
  id,
  name,
  eintraege: eintraege ? eintraege.split(', ') : [],
});

const VORLAGEN: Record<KatalogArt, readonly KatalogAbschnitt[]> = {
  genres: [
    abschnitt(
      ALLGEMEIN_ID,
      'Allgemein',
      'Romanze, Romantasy, Dark Romance, Romantische Komödie, Sports Romance, Historischer Liebesroman, New Adult, Chick-Lit, Fantasy, Cozy Fantasy, Paranormal, Science-Fiction, Dystopie, Thriller, Psychothriller, Krimi, Cozy Crime, Horror, Gothic, Belletristik, Literarische Fiktion, Zeitgenössisch, Historisch, Young Adult, LGBTQ+, Klassiker, Drama, Lyrik, Comics & Manga, Sachbuch, Memoiren, Ratgeber, True Crime',
    ),
  ],
  tropes: [
    abschnitt(
      'romanze',
      'Romanze',
      'Enemies to lovers, Friends to lovers, Slow burn, Forced proximity, Only one bed, Fake dating, Marriage of convenience, Second chance, Forbidden love, Grumpy × sunshine, Age gap, Love triangle, He falls first, Touch her and die, Morally grey, Secret identity, Why choose, Small town, Workplace romance, Single parent',
    ),
    abschnitt('ton', 'Ton', 'Dark, Spicy, Cozy, Tearjerker, Funny, Slow paced, Fast paced'),
    abschnitt(
      'fantasy',
      'Fantasy',
      'Found family, Chosen one, Dragons, Fae, Magic academy, Tournament, Heist, Quest, Hidden royalty, Portal, Dark academia, Vampires, Witches, Retelling, Villain romance',
    ),
    abschnitt(
      'science-fiction',
      'Science-Fiction',
      'Space opera, First contact, Aliens, Alien romance, Alien invasion, Artificial intelligence, Robots & androids, Clones, Cyberpunk, Time loop, Multiverse, Generation ship, Space colonization, Post-apocalyptic, Rebellion, Hard sci-fi',
    ),
    abschnitt(
      'horror',
      'Horror',
      'Haunted house, Small town evil, Cursed object, Isolation, Descent into madness, Cosmic horror, Body horror, Possession, Final girl, Childhood friends',
    ),
    abschnitt(
      'thriller-krimi',
      'Thriller & Krimi',
      'Unreliable narrator, Twist ending, Cat and mouse, Serial killer, Locked room, Missing person, Cold case, Domestic thriller, Revenge, Captivity',
    ),
    abschnitt(
      ALLGEMEIN_ID,
      'Allgemein',
      'Coming of age, Family saga, Dual timeline, Multiple POV, Grief, Road trip, Time travel, Survival, War, Epistolary',
    ),
  ],
  inhaltswarnungen: [
    abschnitt('sexuelle-inhalte', 'Sexuelle Inhalte', 'Sexual violence, Dubious consent, Non-consent, Trafficking'),
    abschnitt('missbrauch', 'Missbrauch', 'Domestic abuse, Emotional abuse, Child abuse, Stalking, Kidnapping, Cheating'),
    abschnitt('gewalt', 'Gewalt', 'Violence, Blood and injury, Torture, Murder, Gun violence, War, Genocide'),
    abschnitt(
      'tod-und-krankheit',
      'Tod und Krankheit',
      'Death of a parent, Death of a child, Pregnancy loss, Abortion, Infertility, Terminal illness',
    ),
    abschnitt(
      'psychische-gesundheit',
      'Psychische Gesundheit',
      'Suicide, Suicidal thoughts, Self-harm, Eating disorder, Addiction, Depression',
    ),
    abschnitt('hass', 'Hass', 'Racism, Homophobia, Transphobia, Misogyny, Ableism, Slavery'),
    abschnitt('tiere', 'Tiere', 'Animal death, Animal cruelty'),
    abschnitt(ALLGEMEIN_ID, 'Allgemein', ''),
  ],
};

const kopie = (k: Katalog): Katalog => ({
  abschnitte: k.abschnitte.map((a) => ({ ...a, eintraege: [...a.eintraege] })),
  favoriten: [...k.favoriten],
  az: k.az,
});

/** Mitgelieferte Liste (REQ-170), ohne Favoriten, „A–Z“ aus. */
export const standardKatalog = (art: KatalogArt): Katalog =>
  kopie({ abschnitte: [...VORLAGEN[art]], favoriten: [], az: false });

/** Vergleichsform eines Namens: ohne Unterschied bei Groß-/Kleinschreibung, Leerzeichen und Bindestrichen (REQ-171). */
export const vergleichsform = (name: string): string =>
  name.normalize('NFC').toLocaleLowerCase('de').replace(/[\s\-\u00AD\u2010-\u2015\u2212]+/gu, '');

const gleich = (a: string, b: string): boolean => vergleichsform(a) === vergleichsform(b);

/** Name ohne Leerraum an den Rändern, höchstens 40 Zeichen; '' = kein gültiger Name (REQ-171). */
export const nameBereinigen = (name: string): string =>
  [...name.trim()].slice(0, NAME_MAX).join('').trimEnd();

/** Alle Einträge in Listenreihenfolge. */
export const alleEintraege = (k: Katalog): string[] => k.abschnitte.flatMap((a) => a.eintraege);

/** Schreibweise des Eintrags in der ganzen Liste oder undefined (Duplikatsprüfung, REQ-171). */
export const findeEintrag = (k: Katalog, name: string): string | undefined =>
  alleEintraege(k).find((e) => gleich(e, name));

/** Abschnitt mit gleichem Namen (Vergleichsform) oder undefined. */
export const findeAbschnitt = (k: Katalog, name: string): KatalogAbschnitt | undefined =>
  k.abschnitte.find((a) => gleich(a.name, name));

/** Kennung des Abschnitts, in dem der Eintrag steht. */
export const abschnittVon = (k: Katalog, name: string): string | undefined =>
  k.abschnitte.find((a) => a.eintraege.some((e) => gleich(e, name)))?.id;

/** Gespeicherter Text → Katalog; fehlend oder unbrauchbar → mitgelieferte Liste. */
export function katalogAusText(art: KatalogArt, text: string | undefined): Katalog {
  let roh: Partial<Record<keyof Katalog, unknown>> | null;
  try {
    roh = text === undefined ? null : (JSON.parse(text) as typeof roh);
  } catch {
    roh = null;
  }
  if (!roh || typeof roh !== 'object' || !Array.isArray(roh.abschnitte)) return standardKatalog(art);
  const gesehen = new Set<string>();
  const ids = new Set<string>();
  const abschnitte: KatalogAbschnitt[] = [];
  for (const a of roh.abschnitte as Partial<KatalogAbschnitt>[]) {
    if (!a || typeof a.id !== 'string' || typeof a.name !== 'string' || !Array.isArray(a.eintraege) || ids.has(a.id)) {
      return standardKatalog(art);
    }
    ids.add(a.id);
    const eintraege = a.eintraege.filter((e): e is string => {
      if (typeof e !== 'string' || !e.trim() || gesehen.has(vergleichsform(e))) return false;
      gesehen.add(vergleichsform(e));
      return true;
    });
    abschnitte.push({ id: a.id, name: a.name, eintraege });
  }
  if (!ids.has(ALLGEMEIN_ID)) {
    if (art === 'genres') return standardKatalog(art);
    abschnitte.push({ id: ALLGEMEIN_ID, name: 'Allgemein', eintraege: [] });
  }
  const favoriten = Array.isArray(roh.favoriten)
    ? roh.favoriten.filter((f): f is string => typeof f === 'string' && gesehen.has(vergleichsform(f)))
    : [];
  return { abschnitte, favoriten: [...new Set(favoriten)], az: roh.az === true };
}

export const katalogAlsText = (k: Katalog): string => JSON.stringify(k);

/** Eintrag am Ende des Abschnitts (ohne Angabe „Allgemein“) anlegen; leerer oder schon vorhandener Name ändert nichts. */
export function eintragHinzufuegen(k: Katalog, name: string, abschnittId: string = ALLGEMEIN_ID): Katalog {
  const neu = kopie(k);
  const n = nameBereinigen(name);
  if (!n || findeEintrag(k, n) !== undefined) return neu;
  const ziel = neu.abschnitte.find((a) => a.id === abschnittId) ?? neu.abschnitte.find((a) => a.id === ALLGEMEIN_ID);
  ziel?.eintraege.push(n);
  return neu;
}

/** Neuer Abschnitt am Ende, aber vor „Allgemein“; bei gleichem Namen die Kennung des vorhandenen. */
export function abschnittHinzufuegen(k: Katalog, name: string): { katalog: Katalog; id: string } {
  const neu = kopie(k);
  const n = nameBereinigen(name);
  const vorhanden = findeAbschnitt(k, n);
  if (!n || vorhanden) return { katalog: neu, id: vorhanden?.id ?? ALLGEMEIN_ID };
  const id = crypto.randomUUID();
  const stelle = neu.abschnitte.findIndex((a) => a.id === ALLGEMEIN_ID);
  neu.abschnitte.splice(stelle < 0 ? neu.abschnitte.length : stelle, 0, { id, name: n, eintraege: [] });
  return { katalog: neu, id };
}

/** Eintrag an derselben Stelle umbenennen, auch bei den Favoriten; ein anderer Eintrag gleichen Namens verhindert es. */
export function eintragUmbenennen(k: Katalog, alt: string, neuerName: string): Katalog {
  const neu = kopie(k);
  const n = nameBereinigen(neuerName);
  const bisher = findeEintrag(k, alt);
  const belegt = findeEintrag(k, n);
  if (!n || bisher === undefined || (belegt !== undefined && belegt !== bisher)) return neu;
  const ersetzt = (liste: string[]) => liste.map((e) => (gleich(e, bisher) ? n : e));
  for (const a of neu.abschnitte) a.eintraege = ersetzt(a.eintraege);
  neu.favoriten = ersetzt(neu.favoriten);
  return neu;
}

/** Eintrag ans Ende eines anderen Abschnitts verschieben. */
export function eintragVerschieben(k: Katalog, name: string, abschnittId: string): Katalog {
  const neu = kopie(k);
  const bisher = findeEintrag(k, name);
  const ziel = neu.abschnitte.find((a) => a.id === abschnittId);
  if (bisher === undefined || !ziel || ziel.eintraege.includes(bisher)) return neu;
  for (const a of neu.abschnitte) a.eintraege = a.eintraege.filter((e) => e !== bisher);
  ziel.eintraege.push(bisher);
  return neu;
}

/** Eintrag aus Liste und Favoriten entfernen. */
export function eintragLoeschen(k: Katalog, name: string): Katalog {
  const neu = kopie(k);
  for (const a of neu.abschnitte) a.eintraege = a.eintraege.filter((e) => !gleich(e, name));
  neu.favoriten = neu.favoriten.filter((e) => !gleich(e, name));
  return neu;
}

/** Abschnitt umbenennen; „Allgemein“ und ein schon vergebener Name bleiben unverändert. */
export function abschnittUmbenennen(k: Katalog, id: string, name: string): Katalog {
  const neu = kopie(k);
  const n = nameBereinigen(name);
  const belegt = findeAbschnitt(k, n);
  const ziel = neu.abschnitte.find((a) => a.id === id);
  if (n && ziel && id !== ALLGEMEIN_ID && (!belegt || belegt.id === id)) ziel.name = n;
  return neu;
}

/** Abschnitt löschen; seine Einträge kommen ans Ende von „Allgemein“. „Allgemein“ selbst bleibt. */
export function abschnittLoeschen(k: Katalog, id: string): Katalog {
  const neu = kopie(k);
  const weg = neu.abschnitte.find((a) => a.id === id);
  const allgemein = neu.abschnitte.find((a) => a.id === ALLGEMEIN_ID);
  if (!weg || !allgemein || weg === allgemein) return neu;
  allgemein.eintraege.push(...weg.eintraege);
  neu.abschnitte = neu.abschnitte.filter((a) => a !== weg);
  return neu;
}

/** Namen A–Z (deutsche Sortierung). */
export const sortiertAZ = (namen: readonly string[]): string[] =>
  [...namen].sort((a, b) => a.localeCompare(b, 'de', { sensitivity: 'base', numeric: true }));

/** Einträge, die den Text enthalten (Vergleichsform), in Listenreihenfolge bzw. A–Z (REQ-170). */
export function sucheEintraege(k: Katalog, text: string): string[] {
  const t = vergleichsform(text);
  const treffer = t ? alleEintraege(k).filter((e) => vergleichsform(e).includes(t)) : [];
  return k.az ? sortiertAZ(treffer) : treffer;
}

/** Einträge aller Bücher, die in der Liste fehlen, am Ende von „Allgemein“ ergänzt (REQ-170, AK-10). */
export function katalogMitBuechern(k: Katalog, art: KatalogArt, buecher: readonly Buch[]): Katalog {
  const neu = kopie(k);
  const allgemein = neu.abschnitte.find((a) => a.id === ALLGEMEIN_ID);
  const bekannt = new Set(alleEintraege(k).map(vergleichsform));
  for (const name of buecher.flatMap((b) => b[art] ?? [])) {
    if (bekannt.has(vergleichsform(name))) continue;
    bekannt.add(vergleichsform(name));
    allgemein?.eintraege.push(name);
  }
  return neu;
}

/** Anzahl der Bücher je Eintrag (Schlüssel: Vergleichsform). */
export function verwendung(art: KatalogArt, buecher: readonly Buch[]): Map<string, number> {
  const anzahl = new Map<string, number>();
  for (const b of buecher) {
    for (const v of new Set((b[art] ?? []).map(vergleichsform))) anzahl.set(v, (anzahl.get(v) ?? 0) + 1);
  }
  return anzahl;
}

/** Einträge mit den meisten Büchern, meiste zuerst, bei Gleichstand A–Z (REQ-170). */
export function haeufigGenutzt(art: KatalogArt, buecher: readonly Buch[], max = 6): string[] {
  const anzahl = verwendung(art, buecher);
  const namen = new Map<string, string>();
  for (const n of buecher.flatMap((b) => b[art] ?? [])) if (!namen.has(vergleichsform(n))) namen.set(vergleichsform(n), n);
  return sortiertAZ([...namen.values()])
    .sort((a, b) => (anzahl.get(vergleichsform(b)) ?? 0) - (anzahl.get(vergleichsform(a)) ?? 0))
    .slice(0, max);
}

/**
 * Buch mit umbenanntem (`neu`) bzw. entferntem (`neu` undefined) Eintrag dieser Liste (REQ-173), an derselben Stelle der
 * Reihenfolge. Ohne den Eintrag dasselbe Objekt.
 */
export function buchEintragErsetzen(buch: Buch, art: KatalogArt, alt: string, neu: string | undefined): Buch {
  const bisher = buch[art];
  if (!bisher?.some((n) => gleich(n, alt))) return buch;
  const namen = bisher.flatMap((n) => (gleich(n, alt) ? (neu === undefined ? [] : [neu]) : [n]));
  const { [art]: _alt, ...rest } = buch;
  void _alt;
  const eindeutig = namen.filter((n, i) => namen.findIndex((m) => gleich(m, n)) === i);
  return eindeutig.length > 0 ? { ...rest, [art]: eindeutig } : rest;
}
