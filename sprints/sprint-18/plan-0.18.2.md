# Sprint 18, Teil B – Version 0.18.2

**Basis:** `main` (5bbdd2e, 0.18.1). **Branch:** `sprint-18/teil-b`.
**Quelle:** Projekt-Dokument `claude/sprint-18.md`; Konzept in Worten samt Auslegungen vom CEO am 2026-12-22 bestätigt („1. ja 2. ja“), Umsetzung beauftragt. Kein Prototyp, keine APK angefordert.
**Pflichtprüfungen:** Kein Branch mit fehlendem Inhalt (`sprint-17/optik` ist 1 Commit voraus, laut Plan 0.18.1 vollständig in `main`). Höchste REQ-Nummer: 167.

| REQ | Inhalt | Weg |
|---|---|---|
| REQ-168 | Rückseite des Buches: Foto, Wischen, Seitenanzeige, 3D | voll |
| REQ-169 | Bilder nach Maßänderung aus dem Original neu zuschneiden | voll |
| REQ-014, 015, 017, 019, 076, 115, 127 u. a. | Folgeänderungen, Version 0.18.2 | Mini |

## CEO-Entscheidungen (2026-12-22)

### Rückseite (REQ-168)
- Unter dem Cover in den Buchdetails stehen mittig zwei Markierungen als Seitenanzeige (Screenshot des CEO): die aktive ist eine längliche Pille, die andere ein kleiner Punkt. Links = Cover, rechts = Rückseite.
- Wischen nach links im Cover zeigt die Rückseite, Wischen nach rechts wieder das Cover. Buchrücken und Schnitt bleiben stehen, nur die Mitte wechselt.
- Antippen der Rückseite öffnet das gewohnte Auswahlmenü: Scannen, Aus Galerie auswählen, Bei Thalia ansehen, mit Foto auch Foto entfernen. Danach Zuschnitt wie beim Cover, gleiches Seitenverhältnis wie das Cover.
- Ohne Foto: gestricheltes Feld „Rückseite +“ in der Art von „Buchrücken +“ und „Schnitt +“, Schrift waagerecht.
- Das Rückseitenfoto erscheint auch auf der Rückseite des 3D-Modells. Ohne Foto bleibt das 3D-Modell wie bisher.
- Der Rückseitentext als Ersatz für ein fehlendes Foto kommt erst mit Teil D (0.18.4) und ist hier Abgrenzung.
- **Auslegung SM:**
  - Beim Öffnen der Buchdetails steht immer das Cover vorn.
  - Der Wechsel ist als kurzes Umdrehen des Buches animiert („Wendefunktion“); bei reduzierter Bewegung (Systemeinstellung) ohne Animation.
  - Die beiden Markierungen lassen sich auch antippen.
  - Doppeltipp auf die Rückseite öffnet wie beim Cover die 3D-Ansicht (Hörbuch: Hinweis). Ein Wischen löst weder Auswahlmenü noch 3D-Ansicht aus. Senkrechtes Scrollen bleibt möglich.
  - „Cover online suchen“ und „Cover in Galerie speichern“ gibt es nur beim Cover.
  - Beim Löschen des Buches wird das Rückseitenfoto mitgelöscht.

### Bilder nach Maßänderung (REQ-169, ändert REQ-115)
- Zu jedem neu hinterlegten Bild (Cover, Buchrücken, Schnitt, Rückseite) speichert die App das Ausgangsbild und die gesetzten vier Eckpunkte. Online-Cover: Ausgangsbild ohne Eckpunkte.
- Ändert sich das maßgebliche Seitenverhältnis (Format, Maße, Seitenzahl), entsteht das Bild neu aus dem Ausgangsbild: mit Eckpunkten wird neu geradegezogen, ohne Eckpunkte mittig zugeschnitten. Dadurch geht nichts mehr verloren, auch Zurückändern stellt das Bild wieder her.
- Bereits gespeicherte Bilder haben kein Ausgangsbild: Sie werden wie bisher mittig beschnitten. Verzogene nimmt der CEO einmal neu auf. Höherer Speicherbedarf ist in Ordnung.
- **Auslegung SM:** Ausgangsbilder sind wie bisher auf 2000 px Kantenlänge begrenzt. Foto ersetzen oder entfernen und Buch löschen entfernen auch das Ausgangsbild. Gilt auch, wenn die Maße in der Bibliothek (Lineal, REQ-142) geändert werden, und für das Cover aus „Manueller Eintrag“.

### Update-Fenster, Einträge 0.18.2 (Entwurf SM, Freigabe durch CEO offen)
- **Rückseite:** Wische über das Cover, um dein Buch umzudrehen.
- **Rückseitenfoto:** Tippe auf die Rückseite, um ein Foto hinzuzufügen. In 3D siehst du es auch.
- **Buchmaße:** Neue Bilder passen sich automatisch an, wenn du die Maße änderst.
- **Verzogene Bilder:** Füge ältere Bilder einmal neu hinzu, dann klappt es auch bei ihnen.

## Schnittstellen-Absprache Entwickler / Tester
- `src/storage/ImageStore.ts`: `BILDBEREICHE = ['ruecken', 'cover', 'schnitt', 'rueckseite']`.
  `interface Bildvorlage { bild: string; ecken?: Ecken }` (Ecken normiert 0…1, Typ aus `@/bild/entzerren`; ohne Ecken = mittiger Zuschnitt).
  `put(buchId, bereich, dataUrl, vorlage?: Bildvorlage | 'behalten')`: ohne Angabe wird eine vorhandene Vorlage entfernt, `'behalten'` lässt sie stehen.
  `getVorlage(buchId, bereich): Promise<Bildvorlage | undefined>`. `remove` entfernt Bild und Vorlage.
- SQLite: Migration 21. `buch_bild` muss `rueckseite` zulassen (CHECK), alle vorhandenen Zeilen bleiben erhalten. Vorlagen in neuer Tabelle `buch_bild_vorlage`. Migrationen laufen **ohne Transaktion**: Jeder Schritt muss nach einem Abbruch an beliebiger Stelle wiederholbar sein, ohne Datenverlust.
- `src/buchdetails/automatischerZuschnitt.ts`: Signatur von `bilderNeuZuschneiden(speicher, buchId, alt, neu)` bleibt; nutzt Vorlage, sonst mittiger Zuschnitt.
- `src/buchdetails/masse.ts`: `seitenverhaeltnis('rueckseite', m)` = wie Cover; `bereichName.rueckseite` = „Rückseite“.
- Buchdetails: Mitte ist `[data-bereich="cover"]` bzw. nach dem Wenden `[data-bereich="rueckseite"]`; nur die sichtbare Seite ist im DOM bedienbar (die andere fehlt oder ist `inert`/`aria-hidden`, dann ohne `data-bereich`). Wischfläche `[data-wendeflaeche]` um die Mitte mit Pointer-Ereignissen (`pointerdown`/`pointermove`/`pointerup`), Schwelle 40 px waagerecht und waagerecht > senkrecht; `touch-action: pan-y`.
- Seitenanzeige `[data-seitenanzeige]` mit zwei Schaltflächen `[data-seite="cover"]` und `[data-seite="rueckseite"]` (aria-label „Cover zeigen“/„Rückseite zeigen“, aktive mit `aria-current="true"`).
- Leere Rückseite: `[data-bereich-beschriftung]` mit „Rückseite +“.
- 3D: `flaechenInhalte(titel, bilder).hinten` = `{ art: 'bild', bild }`, wenn `bilder.rueckseite` vorhanden, sonst wie bisher.
- `src/domain/aenderungen.ts`: Eintrag 0.18.2; `package.json`, `package-lock.json` auf 0.18.2.
