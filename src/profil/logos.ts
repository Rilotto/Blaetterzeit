// REQ-122: Zentrale Liste der Logos (App-Symbole). Reihenfolge Frühling, Sommer, Herbst, Winter; es erscheinen nur
// Logos, für die hier ein Eintrag in VORHANDENE_LOGOS steht. Ein neues Logo braucht: Vorlage in assets/logo/,
// Icons per scripts/icons/erzeuge-launcher-icons.py, activity-alias im Manifest, Alias in AppLogoPlugin.java und
// einen Eintrag hier. Das Fenster „Logo“ übernimmt es dann ohne weitere Änderung.
import logoHerbst from '@/assets/logos/logo-herbst.png';
import logoWinter from '@/assets/logos/logo-winter.png';

export type LogoId = 'fruehling' | 'sommer' | 'herbst' | 'winter';

/** Feste Reihenfolge im Fenster „Logo“. */
export const LOGO_REIHENFOLGE: readonly LogoId[] = ['fruehling', 'sommer', 'herbst', 'winter'];

/** Bezeichnungen im Fenster und in der Zeile „Logo“. */
export const LOGO_NAMEN: Readonly<Record<LogoId, string>> = {
  fruehling: 'Frühling',
  sommer: 'Sommer',
  herbst: 'Herbst',
  winter: 'Winter',
};

export interface LogoQuelle {
  /** Verkleinertes Logo-Bild (URL), erzeugt aus der Vorlage wie das Launcher-Icon. */
  bild: string;
  /** Name des activity-alias im Android-Manifest (ohne Paket), z. B. "LogoWinter". */
  alias: string;
}

/** Vorhandene Logos. Vorlagen: Herbst assets/logo/app-logo.png (REQ-120), Winter assets/logo/app-logo-winter.png. */
export const VORHANDENE_LOGOS: Readonly<Partial<Record<LogoId, LogoQuelle>>> = {
  herbst: { bild: logoHerbst, alias: 'LogoHerbst' },
  winter: { bild: logoWinter, alias: 'LogoWinter' },
};

export interface Logo extends LogoQuelle {
  id: LogoId;
  name: string;
}

/** Ausgangszustand ohne gespeicherte Wahl (auch nach Neuinstallation). */
export const STANDARD_LOGO: LogoId = 'herbst';

/** Vorhandene Logos in der festen Reihenfolge. */
export function logoListe(vorhanden: Readonly<Partial<Record<LogoId, LogoQuelle>>> = VORHANDENE_LOGOS): Logo[] {
  return LOGO_REIHENFOLGE.flatMap((id) => {
    const quelle = vorhanden[id];
    return quelle ? [{ id, name: LOGO_NAMEN[id], ...quelle }] : [];
  });
}

/** Gespeicherten Wert prüfen: nur vorhandene Logos gelten, sonst der Ausgangszustand. */
export function gueltigesLogo(wert: string | undefined, liste: readonly Logo[] = logoListe()): LogoId {
  return liste.find((l) => l.id === wert)?.id ?? STANDARD_LOGO;
}

/** Alias im Manifest zum Logo. */
export function aliasFuer(id: LogoId, liste: readonly Logo[] = logoListe()): string | undefined {
  return liste.find((l) => l.id === id)?.alias;
}

/** Logo zum aktiven Alias (Rückweg von Android); unbekannte Aliase ergeben undefined. */
export function logoFuerAlias(alias: string | undefined, liste: readonly Logo[] = logoListe()): LogoId | undefined {
  return liste.find((l) => l.alias === alias)?.id;
}
