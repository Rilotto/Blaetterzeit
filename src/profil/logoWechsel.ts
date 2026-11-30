// REQ-122: Wechsel des Launcher-Icons und Logo-Wahl (Laden, Übernehmen).
// Android-App: natives Capacitor-Plugin „AppLogo“ (android/.../AppLogoPlugin.java) schaltet per
// PackageManager.setComponentEnabledSetting genau einen activity-alias ein. Web-Build: kein Launcher-Icon,
// die Wahl wird nur gespeichert (Auslegung REQ-122).
import { Capacitor, registerPlugin } from '@capacitor/core';
import type { EinstellungRepository } from '@/storage';
import { aliasFuer, gueltigesLogo, logoFuerAlias, logoListe, type Logo, type LogoId } from './logos';

/** Schnittstelle zum Launcher-Icon; in Tests ersetzbar. */
export interface LogoWechsler {
  /** true in der Android-App (Icon wechselt), false im Web-Build (nur speichern). */
  readonly android: boolean;
  /** Stellt das Launcher-Icon auf den Alias um. */
  setzen(alias: string): Promise<void>;
  /** Aktiver Alias laut Android; undefined, wenn unbekannt (Web). */
  aktiv(): Promise<string | undefined>;
}

interface AppLogoPlugin {
  setzen(optionen: { alias: string }): Promise<void>;
  aktiv(): Promise<{ alias: string }>;
}

/** Android-App: natives Plugin. */
export function nativerLogoWechsler(): LogoWechsler {
  const plugin = registerPlugin<AppLogoPlugin>('AppLogo');
  return {
    android: true,
    setzen: (alias) => plugin.setzen({ alias }),
    aktiv: async () => (await plugin.aktiv()).alias,
  };
}

/** Web-Build: kein Icon-Wechsel. */
export const webLogoWechsler: LogoWechsler = {
  android: false,
  setzen: async () => {},
  aktiv: async () => undefined,
};

let standard: LogoWechsler | undefined;
/** Wechsler der laufenden Plattform. */
export function standardLogoWechsler(): LogoWechsler {
  standard ??= Capacitor.isNativePlatform() ? nativerLogoWechsler() : webLogoWechsler;
  return standard;
}

/** Hinweis unter der Liste im Fenster „Logo“ (REQ-122 AK-5, AK-6). */
export function logoHinweis(android: boolean): string {
  return android
    ? 'Beim Wechsel kann sich die App kurz schließen und das neue Symbol einige Sekunden brauchen.'
    : 'Das App-Symbol wechselt nur in der Android-App.';
}

/**
 * Aktives Logo beim Start. Ohne gespeicherte Wahl: Herbst. Meldet Android einen anderen aktiven Alias (z. B. weil
 * die App beim Wechsel geschlossen wurde, bevor die Wahl gespeichert war), gilt das tatsächlich gezeigte Icon und
 * wird nachgespeichert – Zeile und Startbildschirm stimmen so immer überein.
 */
export async function logoLaden(
  repository: EinstellungRepository,
  wechsler: LogoWechsler,
  liste: readonly Logo[] = logoListe(),
): Promise<LogoId> {
  const gespeichert = gueltigesLogo(await repository.lesen('logo'), liste);
  if (!wechsler.android) return gespeichert;
  let nativ: LogoId | undefined;
  try {
    nativ = logoFuerAlias(await wechsler.aktiv(), liste);
  } catch (fehler) {
    console.warn('Aktives Logo nicht lesbar:', fehler);
  }
  if (nativ && nativ !== gespeichert) {
    await repository.speichern('logo', nativ);
    return nativ;
  }
  return gespeichert;
}

/**
 * Übernimmt ein Logo: speichert die Wahl dauerhaft (ADR-0002) und fordert danach genau einmal den Icon-Wechsel an.
 * Das bereits aktive Logo ändert nichts (Rückgabe false). Erst speichern, dann umstellen: Schließt Android die App
 * beim Wechsel, ist die Wahl schon gesichert.
 */
export async function logoUebernehmen(
  neu: LogoId,
  aktuell: LogoId,
  repository: EinstellungRepository,
  wechsler: LogoWechsler,
  liste: readonly Logo[] = logoListe(),
): Promise<boolean> {
  if (neu === aktuell) return false;
  const alias = aliasFuer(neu, liste);
  if (!alias) return false;
  await repository.speichern('logo', neu);
  await wechsler.setzen(alias);
  return true;
}
