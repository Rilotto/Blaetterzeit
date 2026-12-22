/**
 * Entscheidet beim Start, ob das Update-Fenster erscheint (REQ-165). Reine Logik über die Repository-Schnittstellen
 * (ADR-0002), ohne UI.
 */
import { aenderungenSeit, versionVergleichen, type VersionsAenderungen } from '@/domain/aenderungen';
import { EINSTELLUNG_SCHLUESSEL, type EinstellungRepository } from '@/storage';

/** Einstellung mit der zuletzt gesehenen Version, z. B. „0.18.1“. */
export const GESEHENE_VERSION_SCHLUESSEL = 'zuletztGeseheneVersion' as const;

export interface Einstellungsstand {
  /** Zuletzt gesehene Version; undefined, wenn noch keine gespeichert ist. */
  gesehen?: string;
  /** Ob außer der gesehenen Version irgendeine Einstellung gespeichert ist. */
  einstellungen: boolean;
}

/**
 * Stand der Einstellungen beim Start. Muss gelesen werden, bevor die App selbst Einstellungen schreibt (z. B. Zitat des
 * Tages, Sammelbibliothek), sonst sähe eine Neuinstallation wie ein Update aus.
 */
export async function einstellungsstandLesen(repo: EinstellungRepository): Promise<Einstellungsstand> {
  const werte = await Promise.all(EINSTELLUNG_SCHLUESSEL.map((s) => repo.lesen(s)));
  const gesehen = werte[EINSTELLUNG_SCHLUESSEL.indexOf(GESEHENE_VERSION_SCHLUESSEL)];
  return {
    ...(gesehen ? { gesehen } : {}),
    einstellungen: EINSTELLUNG_SCHLUESSEL.some((s, i) => s !== GESEHENE_VERSION_SCHLUESSEL && werte[i] !== undefined),
  };
}

export interface UpdateErgebnis {
  /** Anzuzeigende Versionen, neueste zuerst; leer = kein Fenster. */
  versionen: VersionsAenderungen[];
  /** Ohne Fenster: installierte Version sofort als gesehen speichern (Neuinstallation bzw. kein Eintrag). */
  sofortMerken: boolean;
}

/**
 * - Gespeicherte Version: alle Einträge danach bis zur installierten Version.
 * - Keine gespeicherte Version: mit Nutzerdaten ein Update von einer Version vor 0.18.1, sonst eine Neuinstallation.
 * `nutzerdaten` (Bücher ohne Demodaten, Name) wird nur gefragt, wenn der Einstellungsstand nicht schon entscheidet.
 */
export async function updatePruefen(
  stand: Einstellungsstand,
  nutzerdaten: () => Promise<boolean>,
  aktuell: string,
  liste: readonly VersionsAenderungen[],
): Promise<UpdateErgebnis> {
  const { gesehen } = stand;
  if (gesehen !== undefined && versionVergleichen(aktuell, gesehen) <= 0) return { versionen: [], sofortMerken: false };
  if (gesehen === undefined && !stand.einstellungen && !(await nutzerdaten())) return { versionen: [], sofortMerken: true };
  const versionen = aenderungenSeit(gesehen, aktuell, liste);
  return { versionen, sofortMerken: versionen.length === 0 };
}
