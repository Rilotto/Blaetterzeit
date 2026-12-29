/**
 * Änderungseinträge je Version (REQ-165). Einzige Stelle, an der sie gepflegt werden; sie speisen das Update-Fenster
 * (REQ-165) und das Fenster „Versionsinfo“ (REQ-166). Jede ausgelieferte Version ab 0.18.1 braucht einen Eintrag
 * mit mindestens einem Punkt, ältere Versionen haben keinen.
 *
 * Reine Datendatei: keine Imports. scripts/update-test/sicht.mjs lädt sie direkt mit Node, das Importe ohne
 * Dateiendung und „@/“ nicht auflöst.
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
    version: '0.19.1',
    punkte: [
      { stichwort: 'Elixier', text: 'Ein neuer Stil mit alten Steinen, Efeu und Kerzenlicht. Du findest ihn im Profil unter „Design“ › „Stil“.' },
      { stichwort: 'Jahreselixier', text: 'Die große Flasche auf der Startseite zeigt dir, wie weit dein Jahresziel ist.' },
      { stichwort: 'Lesestand', text: 'Tippe im Stil „Elixier“ auf die Prozentzahl unter dem Buch, um deine Seite einzutragen.' },
      { stichwort: 'Sagas', text: 'Sie stehen dort unter Glasglocken, Sammlungen liegen in Schubladen.' },
      { stichwort: 'Bibliothek', text: 'Aus der Wand „Helles Holz“ wird in „Elixier“ eine Alchemistennische.' },
    ],
  },
  {
    version: '0.19.0',
    punkte: [
      { stichwort: 'Fensterplatz', text: 'Ein neuer Stil für die ganze App. Du findest ihn im Profil unter „Design“ › „Stil“.' },
      { stichwort: 'Tageszeiten', text: 'Himmel und Farben wechseln mit dem Tag. Du kannst auch eine Tageszeit festhalten.' },
      { stichwort: 'Kerzen', text: 'An jedem Lesetag steht dein Buch im Fenster und eine Kerze brennt.' },
      { stichwort: 'Farben', text: 'Alle bisherigen Paletten passen auch zum neuen Stil.' },
      { stichwort: 'Fensterhimmel', text: 'Mit Fensterplatz gibt es ihn auch als Wand für deine Bibliotheken.' },
      { stichwort: 'Regalbretter', text: 'Sie sind jetzt aus dunklem Walnussholz mit runden Ecken.' },
      { stichwort: 'Feuilleton', text: 'Diesen Stil gibt es nicht mehr. War er gewählt, siehst du jetzt „Klassisch“.' },
    ],
  },
  {
    version: '0.18.8',
    punkte: [
      { stichwort: 'Charakterkarten', text: 'Lege Figuren mit Bildern, Steckbrief und Beziehungen an, für die ganze Saga.' },
      { stichwort: 'Orte und Szenen', text: 'Halte fest, was wo passiert ist, mit Bildern, Figuren und Buchseite.' },
      { stichwort: 'Spoilerschutz', text: 'Figuren, Beziehungen und Szenen erscheinen erst ab dem Band, in dem sie vorkommen.' },
      { stichwort: 'Kartenstile', text: 'Wähle im Profil zwischen Reisetagebuch, Filmplakat und Sammelkarte.' },
      { stichwort: 'Zitate', text: 'Verknüpfe deine Zitate mit der Figur, die sie sagt.' },
    ],
  },
  {
    version: '0.18.7',
    punkte: [
      { stichwort: 'Filter', text: 'Finde Bücher nach Genre, Tropes, Format, Sternen und mehr. Tippe dafür auf den Trichter neben der Suche.' },
      { stichwort: 'Inhaltswarnungen', text: 'Blende Bücher mit Themen aus, die du nicht lesen möchtest.' },
      { stichwort: 'Sicherheit', text: 'Kann die App deine Bücher einmal nicht laden, sagt sie dir jetzt Bescheid.' },
    ],
  },
  {
    version: '0.18.6',
    punkte: [
      { stichwort: 'Bingo', text: 'Leg dir ein Jahresbingo mit eigenen Aufgaben an oder lass den Würfel entscheiden.' },
      { stichwort: 'Sticker', text: 'Verschönere deine Felder mit Emojis, 24 gezeichneten Stickern oder eigenen Bildern.' },
      { stichwort: 'BINGO!', text: 'Hast du eine Reihe voll, wird gefeiert. Alle Bingos stehen mit Datum unter der Karte.' },
      { stichwort: 'Startseite', text: 'Dein Bingo steht kompakt oder groß auf der Startseite, einstellbar im Profil.' },
    ],
  },
  {
    version: '0.18.5',
    punkte: [
      { stichwort: 'Deine Startseite', text: 'Im Profil legst du fest, was auf der Startseite steht und in welcher Reihenfolge.' },
      { stichwort: 'Wunschliste', text: 'Deine Wunschbücher siehst du jetzt auf der Startseite und über eine eigene Pille bei „Bücher“.' },
      { stichwort: 'Pillen sortieren', text: 'Die Reihenfolge änderst du bei „Bücher“ über das Reglersymbol unter „Pillen“.' },
    ],
  },
  {
    version: '0.18.4',
    punkte: [
      { stichwort: 'Maße und Format', text: 'Neue Bücher füllen sich jetzt öfter von selbst aus.' },
      { stichwort: 'Worum geht es?', text: 'Den Text der Rückseite findest du im Notizbuch, wenn es ihn online gibt.' },
      { stichwort: 'Klappentext', text: 'Den Text aus dem Buchinneren kannst du dort selbst eintragen.' },
      { stichwort: 'Rückseite', text: 'Ohne Foto zeigt sie jetzt den Text aus „Worum geht es?“.' },
    ],
  },
  {
    version: '0.18.3',
    punkte: [
      { stichwort: 'Genres', text: 'Tippe in den Buchdetails auf „Genres hinzufügen“ und wähle aus.' },
      { stichwort: 'Tropes', text: '88 Tropes in Abschnitten, eigene kannst du ergänzen.' },
      { stichwort: 'Inhaltswarnungen', text: 'Markiere, wovor ein Buch warnen sollte.' },
      { stichwort: 'Favoriten', text: 'Deine liebsten Einträge stehen auf Wunsch ganz oben.' },
    ],
  },
  {
    version: '0.18.2',
    punkte: [
      { stichwort: 'Rückseite', text: 'Wische über das Cover, um dein Buch umzudrehen.' },
      { stichwort: 'Rückseitenfoto', text: 'Tippe auf die Rückseite, um ein Foto hinzuzufügen. In 3D siehst du es auch.' },
      { stichwort: 'Buchmaße', text: 'Neue Bilder passen sich automatisch an, wenn du die Maße änderst.' },
      { stichwort: 'Verzogene Bilder', text: 'Füge ältere Bilder einmal neu hinzu, dann klappt es auch bei ihnen.' },
    ],
  },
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
