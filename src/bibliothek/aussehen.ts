/**
 * Aussehen einer Bibliothek (REQ-147, REQ-148): zentraler Katalog der Wände und Regalbretter und das
 * Standard-Aussehen für neue Bibliotheken. Eine neue Wand bzw. ein neues Brett kommt nur als Katalogeintrag dazu;
 * Auswahl, Vorschau und Speicherung lesen ausschließlich diesen Katalog.
 * Speicher nur über die Repository-Schnittstellen (ADR-0002).
 */
import wandHellesHolz from '@/assets/bibliothek/wand-helles-holz.jpg';
import { STANDARD_BRETT_ART, STANDARD_WAND, standardRegal, type Regal } from '@/domain/regal';
import { elixierBilder } from '@/theme';
import type { RegalVariante } from '@/regal/regal';
import type { EinstellungRepository, RegalRepository } from '@/storage';

/** Eine Wand. `textur`: Bilddatei der App; `eigenesBild`: das hochgeladene Bild der Bibliothek. */
export type WandEintrag =
  | { id: string; name: string; art: 'textur'; bild: string }
  | { id: string; name: string; art: 'eigenesBild' }
  /** Gezeichneter Himmel der Tageszeit, nur im Stil „Fensterplatz“ (REQ-198). */
  | { id: string; name: string; art: 'himmel' };

/** Ein Regalbrett: Walnussbrett mit den Winkeln einer Variante aus REQ-125 („ohne“: ohne Winkel, REQ-153). */
export interface BrettEintrag {
  id: string;
  name: string;
  winkel: RegalVariante;
}

export const WAND_EIGENES_BILD = 'eigenes-bild';

/** Wände in der Reihenfolge der Auswahl (REQ-147). */
export const WAENDE: readonly WandEintrag[] = [
  { id: STANDARD_WAND, name: 'Helles Holz', art: 'textur', bild: wandHellesHolz },
  { id: WAND_EIGENES_BILD, name: 'Eigenes Bild', art: 'eigenesBild' },
];

/** Wand „Fensterhimmel“ (REQ-198): nur im Stil „Fensterplatz“ wählbar und sichtbar. */
export const WAND_FENSTERHIMMEL: WandEintrag = { id: 'fensterhimmel', name: 'Fensterhimmel', art: 'himmel' };

/**
 * Wand des Stils „Elixier“ (REQ-206) an der Stelle von „Helles Holz“ und mit derselben ID: Sie gilt ohne neue Wahl für jede
 * Bibliothek mit der Standardwand, und in anderen Stilen steht dort wieder „Helles Holz“.
 */
export const WAND_ALCHEMISTENNISCHE: WandEintrag = { id: STANDARD_WAND, name: 'Alchemistennische', art: 'textur', bild: elixierBilder.wand };

/** Wählbare Wände; im Stil „Fensterplatz“ zusätzlich der Fensterhimmel direkt hinter „Helles Holz“. */
export const waendeFuer = (fensterplatz: boolean, waende: readonly WandEintrag[] = WAENDE, elixier = false): readonly WandEintrag[] =>
  elixier ? [WAND_ALCHEMISTENNISCHE, ...waende.slice(1)] : fensterplatz ? [waende[0], WAND_FENSTERHIMMEL, ...waende.slice(1)] : waende;

/** Gezeigte Wand: Der Fensterhimmel erscheint in anderen Stilen als „Helles Holz“, die Wahl bleibt gespeichert. */
export const wandEintragFuer = (id: string | undefined, fensterplatz: boolean, elixier = false): WandEintrag =>
  elixier && wandEintrag(id).id === STANDARD_WAND ? WAND_ALCHEMISTENNISCHE : fensterplatz && id === WAND_FENSTERHIMMEL.id ? WAND_FENSTERHIMMEL : wandEintrag(id);

/** Regalbretter in der Reihenfolge der Auswahl (REQ-147, Varianten wie REQ-125). */
export const BRETTER: readonly BrettEintrag[] = [
  { id: STANDARD_BRETT_ART, name: 'Schlicht', winkel: 'schlicht' },
  { id: 'filigran', name: 'Filigran', winkel: 'filigran' },
  // Walnussbrett ohne Wandwinkel (REQ-153).
  { id: 'ohne', name: 'Ohne Halterung', winkel: 'ohne' },
];

/** Frühere Werte, die auf einen Katalogeintrag zeigen (Teil A/B speicherten „walnuss“). */
const BRETT_ALIASE: Readonly<Record<string, string>> = { walnuss: STANDARD_BRETT_ART };

/** Wand zu einer gespeicherten ID; unbekannt → Standard „Helles Holz“. */
export const wandEintrag = (id: string | undefined): WandEintrag => WAENDE.find((w) => w.id === id) ?? WAENDE[0];
/** Regalbrett zu einer gespeicherten ID; unbekannt bzw. „walnuss“ → Standard „Schlicht“. */
export const brettEintrag = (id: string | undefined): BrettEintrag =>
  BRETTER.find((b) => b.id === (id && (BRETT_ALIASE[id] ?? id))) ?? BRETTER[0];

/** Wand- und Brett-ID wie im Katalog (für Vergleiche und die Markierung in der Auswahl). */
export const wandId = (id: string | undefined): string => wandEintrag(id).id;
export const brettId = (id: string | undefined): string => brettEintrag(id).id;

/** Wände, die als Standard im Profil wählbar sind: ohne „Eigenes Bild“ (REQ-148, Auslegung). */
export const STANDARD_WAENDE: readonly WandEintrag[] = WAENDE.filter((w) => w.art !== 'eigenesBild');

export interface Aussehen {
  wand: string;
  brett: string;
}

export const STANDARD_AUSSEHEN: Aussehen = { wand: STANDARD_WAND, brett: STANDARD_BRETT_ART };

/** Gespeicherte Standardwahl prüfen: nur Katalogeinträge, die im Profil angeboten werden; sonst Standard. */
export function gueltigesStandardAussehen(wand: string | undefined, brett: string | undefined): Aussehen {
  return {
    wand: waendeFuer(true, STANDARD_WAENDE).find((w) => w.id === wand)?.id ?? STANDARD_AUSSEHEN.wand,
    brett: BRETTER.find((b) => b.id === brett)?.id ?? STANDARD_AUSSEHEN.brett,
  };
}

/** Standard-Aussehen neuer Bibliotheken lesen (REQ-148); Lesefehler ergeben „Helles Holz“ und „Schlicht“. */
export async function standardAussehenLaden(einstellungen: EinstellungRepository): Promise<Aussehen> {
  try {
    const [wand, brett] = await Promise.all([einstellungen.lesen('bibliothekStandardWand'), einstellungen.lesen('bibliothekStandardBrett')]);
    return gueltigesStandardAussehen(wand, brett);
  } catch {
    return STANDARD_AUSSEHEN;
  }
}

/** Standard-Aussehen dauerhaft speichern (REQ-148, AK-3). */
export async function standardAussehenSpeichern(einstellungen: EinstellungRepository, a: Aussehen): Promise<void> {
  await einstellungen.speichern('bibliothekStandardWand', a.wand);
  await einstellungen.speichern('bibliothekStandardBrett', a.brett);
}

/** Wert der Zeile „Bibliothek“ im Fenster „Regalbretter“: „Helles Holz · Schlicht“ (REQ-148, AK-1). */
export const aussehenText = (a: Aussehen, fensterplatz = false, elixier = false): string => `${wandEintragFuer(a.wand, fensterplatz, elixier).name} · ${brettEintrag(a.brett).name}`;

/** Regal einer neuen Bibliothek mit dem Standard-Aussehen aus dem Profil (REQ-148). */
export async function regalFuerNeueBibliothek(listeId: string, einstellungen: EinstellungRepository): Promise<Regal> {
  return standardRegal(listeId, undefined, await standardAussehenLaden(einstellungen));
}

/**
 * Legt beim Anlegen einer Bibliothek ihr Regal mit dem Standard-Aussehen an (REQ-148: alle Wege zum Anlegen).
 * Ein schon vorhandenes Regal bleibt unverändert.
 */
export async function neueBibliothekAusstatten(listeId: string, regale: RegalRepository, einstellungen: EinstellungRepository): Promise<void> {
  if (await regale.regal(listeId)) return;
  await regale.regalSpeichern(await regalFuerNeueBibliothek(listeId, einstellungen));
}
