/**
 * Änderungseinträge je Version (REQ-165). Einzige Stelle, an der sie gepflegt werden; sie speisen das Update-Fenster
 * (REQ-165) und das Fenster „Versionsinfo“ (REQ-166). Jede ausgelieferte Version ab 0.18.1 braucht einen Eintrag
 * mit mindestens einem Punkt, ältere Versionen haben keinen.
 */
export interface Aenderung {
  /** Hervorgehobenes Schlüsselwort ohne Doppelpunkt. */
  stichwort: string;
  text: string;
}

export interface VersionsAenderungen {
  /** Vollständige Version mit drei Stellen, z. B. „0.18.1“. */
  version: string;
  punkte: Aenderung[];
}

/** Alle Änderungseinträge, neueste Version zuerst. */
export const AENDERUNGEN: VersionsAenderungen[] = [
  {
    version: '0.18.1',
    punkte: [
      { stichwort: 'Update-Fenster', text: 'Nach jedem Update siehst du hier kurz, was sich geändert hat.' },
      { stichwort: 'Versionsinfo', text: 'Alle Änderungen kannst du jederzeit im Profil nachlesen.' },
      { stichwort: 'Gelesen', text: 'Fertige Bücher stehen jetzt automatisch auf 100 %.' },
      { stichwort: 'Beendet am', text: 'Du wirst gefragt, wann du das Buch beendet hast. Ungefähr reicht auch.' },
    ],
  },
];

const stellen = (version: string): number[] => version.trim().split('.').map((t) => Number.parseInt(t, 10) || 0);

/** Vergleicht zwei Versionen zahlenweise je Stelle: < 0, wenn a älter ist, 0 bei gleicher Version, > 0, wenn a neuer ist. */
export function versionVergleichen(a: string, b: string): number {
  const [x, y] = [stellen(a), stellen(b)];
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? 0) - (y[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

/** Einträge neuer als `gesehen` bis einschließlich `aktuell`, neueste zuerst; `gesehen` undefined = alle bis `aktuell`. */
export function aenderungenSeit(
  gesehen: string | undefined,
  aktuell: string,
  liste: readonly VersionsAenderungen[] = AENDERUNGEN,
): VersionsAenderungen[] {
  return liste
    .filter((v) => (gesehen === undefined || versionVergleichen(v.version, gesehen) > 0) && versionVergleichen(v.version, aktuell) <= 0)
    .sort((a, b) => versionVergleichen(b.version, a.version));
}
