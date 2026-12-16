/**
 * Sammelbibliothek „Alle Bücher“ (REQ-162): genau eine Bibliothek, die automatisch alle Bücher enthält.
 *
 * - Reine Logik (ohne UI und Speicher): Reihenfolge des Bestands, Einräumen beim Neuanlegen, Ergänzen fehlender Bücher.
 * - Abläufe über die Repository-Schnittstellen (ADR-0002): Einrichten beim ersten Start (übernimmt eine vorhandene
 *   Bibliothek „Alle Bücher“, sonst neu angelegt), Aufnehmen neuer Bücher, gemerkte Bücher für den Leuchtrahmen.
 * Erkannt wird die Sammelbibliothek an der Kennzeichnung `sammel` der Liste, nicht am Namen.
 */
import type { Buch } from '@/domain/buch';
import { istSammelbibliothek, neueListe, type Liste } from '@/domain/listen';
import { neuesBrett, standardRegal, type Regal } from '@/domain/regal';
import type { BookRepository, EinstellungRepository, ListenRepository, RegalRepository } from '@/storage';
import { regalFuerNeueBibliothek } from './aussehen';
import { masseAusBuechern } from './buchMasse';
import { EPS, brettbreiteCm, hoehengrenzeCm } from './konstanten';
import { automatischPlatzieren, sichtbareMasse, type RegalKontext } from './logik';

/** Anfangsname der Sammelbibliothek; zugleich der Name, unter dem eine vorhandene Bibliothek übernommen wird. */
export const SAMMELBIBLIOTHEK_NAME = 'Alle Bücher';
/** „Kurz leuchten“ neuer Bücher beim nächsten Anzeigen (REQ-162, Auslegung: etwa 3 s, auf Zuruf änderbar). */
export const SAMMEL_LEUCHTEN_MS = 3000;
/** Einstellung mit den noch nicht angezeigten neuen Büchern (Leuchtrahmen). */
export const SAMMEL_NEU_SCHLUESSEL = 'sammelbibliothekNeu' as const;

const titelVergleich = new Intl.Collator('de', { sensitivity: 'base', numeric: true });
const zeit = (b: Pick<Buch, 'eingetragenAm'>): number => {
  const t = b.eingetragenAm ? Date.parse(b.eingetragenAm) : NaN;
  return Number.isNaN(t) ? -Infinity : t;
};

/**
 * Reihenfolge des Bestands (REQ-162): nach Eintragungsdatum, älteste zuerst; bei gleichem Datum Titel A–Z ohne
 * Groß-/Kleinschreibung. Bücher ohne Eintragungsdatum gelten als die ältesten (Auslegung).
 */
export function nachEintragung<T extends Pick<Buch, 'id' | 'titel' | 'eingetragenAm'>>(buecher: readonly T[]): T[] {
  return [...buecher].sort((a, b) => zeit(a) - zeit(b) || titelVergleich.compare(a.titel, b.titel));
}

/**
 * Bestand beim Neuanlegen einräumen (REQ-162): mit Rücken vorn, direkt auf dem Brett, von links lückenlos, beginnend
 * auf dem obersten Brett und auf den folgenden fortgesetzt; so viele Bretter wie nötig (mindestens die vorhandenen).
 * Zu hohe bzw. zu breite Bücher werden übersprungen („nicht ausgestellt“). Gesperrte Bretter bleiben leer.
 */
export function bestandEinraeumen(
  regal: Regal,
  buchIds: readonly string[],
  ctx: RegalKontext,
  neueId: () => string = () => crypto.randomUUID(),
): { regal: Regal; nichtAusgestellt: string[] } {
  const l: Regal = { ...regal, einstellungen: { ...regal.einstellungen }, bretter: regal.bretter.map((b) => ({ ...b })), objekte: regal.objekte.map((o) => ({ ...o })) };
  const grenze = hoehengrenzeCm(l.einstellungen.brettabstandCm);
  const nicht: string[] = [];
  const belegt = new Set(l.objekte.map((o) => o.buchId));
  let bi = 0;
  let x = 0;
  const brett = () => {
    while (bi < l.bretter.length && l.bretter[bi].gesperrt) bi++;
    if (bi >= l.bretter.length) l.bretter.push(neuesBrett(neueId()));
    return l.bretter[bi];
  };
  for (const id of buchIds) {
    if (belegt.has(id)) continue;
    const { w, h } = sichtbareMasse(ctx.masse(id), 'ruecken');
    if (h > grenze + EPS || w > ctx.brettbreiteCm + EPS) {
      nicht.push(id);
      continue;
    }
    let b = brett();
    if (x + w > ctx.brettbreiteCm + EPS) {
      bi++;
      x = 0;
      b = brett();
    }
    l.objekte.push({ id: neueId(), art: 'buch', buchId: id, brettId: b.id, xCm: x, lage: 'ruecken', liegtAuf: null, fixiert: false });
    belegt.add(id);
    x += w;
  }
  return { regal: l, nichtAusgestellt: nicht };
}

// ---------- Abläufe über die Repository-Schnittstellen ----------

export interface SammelUmgebung {
  buecher: BookRepository;
  listen: ListenRepository;
  regale: RegalRepository;
  einstellungen: EinstellungRepository;
  /** Brettbreite in cm; ohne Angabe aus der Bildschirmbreite (REQ-131). */
  brettbreiteCm?: number;
}

const breite = (u: SammelUmgebung): number => u.brettbreiteCm ?? brettbreiteCm(typeof window !== 'undefined' && window.innerWidth > 0 ? window.innerWidth : 412);

// Alle Abläufe je Listenspeicher nacheinander (auch bei gleichzeitigem Start aus App, Reiter und Anlegen).
const ketten = new WeakMap<ListenRepository, Promise<unknown>>();
function nacheinander<T>(listen: ListenRepository, schritt: () => Promise<T>): Promise<T> {
  const vorher = ketten.get(listen) ?? Promise.resolve();
  const p = vorher.catch(() => undefined).then(schritt);
  ketten.set(listen, p);
  return p;
}

/** Gemerkte neue Bücher (Leuchtrahmen beim nächsten Anzeigen der Sammelbibliothek). */
export async function sammelNeuLesen(einstellungen: EinstellungRepository): Promise<string[]> {
  try {
    const d: unknown = JSON.parse((await einstellungen.lesen(SAMMEL_NEU_SCHLUESSEL)) ?? '[]');
    return Array.isArray(d) ? d.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

async function sammelNeuMerken(einstellungen: EinstellungRepository, ids: readonly string[]): Promise<void> {
  if (ids.length === 0) return;
  const bisher = await sammelNeuLesen(einstellungen);
  await einstellungen.speichern(SAMMEL_NEU_SCHLUESSEL, JSON.stringify([...bisher.filter((id) => !ids.includes(id)), ...ids]));
}

/** Gemerkte neue Bücher verwerfen (nach dem Anzeigen: danach leuchten sie nicht mehr, auch nicht nach einem Neustart). */
export const sammelNeuLeeren = (einstellungen: EinstellungRepository): Promise<void> => einstellungen.speichern(SAMMEL_NEU_SCHLUESSEL, '[]');

/** Die Sammelbibliothek, falls es sie gibt. */
export const sammelbibliothekVon = (listen: readonly Liste[]): Liste | undefined => listen.find(istSammelbibliothek);

async function einrichten(u: SammelUmgebung): Promise<string> {
  const listen = await u.listen.listen();
  const vorhanden = sammelbibliothekVon(listen);
  if (vorhanden) return vorhanden.id;
  const buecher = await u.buecher.list();
  const ctx: RegalKontext = { brettbreiteCm: breite(u), masse: masseAusBuechern(buecher) };
  // Vorhandene Bibliothek „Alle Bücher“ übernehmen, bei mehreren die zuerst angelegte (Reihenfolge des Speichers).
  const uebernehmen = listen.find((l) => l.art === 'bibliothek' && l.name === SAMMELBIBLIOTHEK_NAME);
  if (uebernehmen) {
    const zug = await u.listen.zugehoerigkeiten();
    const drin = new Set(zug.filter((z) => z.listeId === uebernehmen.id).map((z) => z.buchId));
    const fehlend = nachEintragung(buecher.filter((b) => !drin.has(b.id))).map((b) => b.id);
    // Bestehende Bibliothek ohne Regal: fester Grundwert wie beim Laden des Reiters (REQ-147 AK-10).
    const regal = (await u.regale.regal(uebernehmen.id)) ?? standardRegal(uebernehmen.id);
    const p = automatischPlatzieren(regal, fehlend, ctx);
    for (const id of fehlend) await u.listen.zuordnen({ listeId: uebernehmen.id, buchId: id });
    await u.regale.regalSpeichern(p.regal);
    await sammelNeuMerken(u.einstellungen, p.platziert);
    // Kennzeichnung zuletzt: bricht der Ablauf ab, wird beim nächsten Start dieselbe Bibliothek übernommen.
    await u.listen.listeSpeichern({ ...uebernehmen, sammel: true });
    return uebernehmen.id;
  }
  const liste = neueListe('bibliothek', SAMMELBIBLIOTHEK_NAME);
  const r = bestandEinraeumen(await regalFuerNeueBibliothek(liste.id, u.einstellungen), nachEintragung(buecher).map((b) => b.id), ctx);
  await u.listen.listeSpeichern(liste);
  for (const b of buecher) await u.listen.zuordnen({ listeId: liste.id, buchId: b.id });
  await u.regale.regalSpeichern(r.regal);
  await u.listen.listeSpeichern({ ...liste, sammel: true });
  return liste.id;
}

/**
 * Legt die Sammelbibliothek an bzw. übernimmt eine vorhandene Bibliothek „Alle Bücher“ (REQ-162), falls es noch keine
 * gibt; liefert ihre ID. Mehrfacher Aufruf ist unschädlich.
 */
export function sammelbibliothekEinrichten(u: SammelUmgebung): Promise<string> {
  return nacheinander(u.listen, () => einrichten(u));
}

/**
 * Neues Buch in die Sammelbibliothek aufnehmen (REQ-162): in die Liste und nach dem automatischen Platzieren (REQ-137)
 * mit Rücken vorn unten rechts ausstellen, zu hoch → „nicht ausgestellt“; ohne Hinweis, sofort gespeichert. Das Buch
 * leuchtet beim nächsten Anzeigen der Sammelbibliothek kurz. Steht es schon darin, ändert sich nichts.
 */
export function neuesBuchInSammelbibliothek(buchId: string, u: SammelUmgebung): Promise<void> {
  return nacheinander(u.listen, async () => {
    const id = await einrichten(u);
    const zug = await u.listen.zugehoerigkeiten();
    if (zug.some((z) => z.listeId === id && z.buchId === buchId)) return;
    const buecher = await u.buecher.list();
    const regal = (await u.regale.regal(id)) ?? (await regalFuerNeueBibliothek(id, u.einstellungen));
    const p = automatischPlatzieren(regal, [buchId], { brettbreiteCm: breite(u), masse: masseAusBuechern(buecher) });
    await u.listen.zuordnen({ listeId: id, buchId });
    await u.regale.regalSpeichern(p.regal);
    await sammelNeuMerken(u.einstellungen, p.platziert);
  });
}
