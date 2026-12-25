# Testbericht 0.18.6 – Jahresbingo, REQ-181 bis REQ-186

**Stand:** Branch `sprint-18/teil-f`, Code 8d7d1bf, verglichen mit 1087b4d. Datum 2026-12-25.
**Ausführung:** lokal REQ-181 bis 186, 178, 113, Unit- und Vertragstests zum Bingo, dazu die Tests zu Bereichen und Einstellungen der Startseite: 17 Dateien, 306 von 306 Tests grün. Typecheck grün, Lint ohne Fehler (nur Warnungen). `npm run verify`, volle Suite, Regression und CI hat der Tester nicht ausgeführt; sie stehen für die Freigabe aus.

## Ergebnis je AK

| REQ | AKs | Tests | Ergebnis |
|---|---|---|---|
| REQ-181 Karte anlegen | AK-1 bis AK-12 | 29 | Tests grün; Fehler 1 betrifft die dauerhafte Speicherung |
| REQ-182 Felder gestalten | AK-1 bis AK-10 | 27 | Tests grün; Bildverarbeitung mit nachgebildetem Canvas, Lage und Schräge des Stickers nur am Gerät |
| REQ-183 Spielen | AK-1 bis AK-11 | 26 | Tests grün; Wachsen aus dem Platz nur am Gerät |
| REQ-184 „BINGO!“ | AK-1 bis AK-10 | 17 | Tests grün; Aussehen und Flüssigkeit der Animation nur am Gerät |
| REQ-185 Startseite | AK-1 bis AK-9 | 20 | Tests grün |
| REQ-186 Jahre | AK-1 bis AK-9 | 19 | Tests grün |
| REQ-178 Deine Startseite (geändert) | AK-1 bis AK-8 | 23 | bestanden |
| REQ-113 Versionsinfo (geändert) | AK-1 bis AK-5 | 18 | bestanden |

Jedes AK hat mindestens einen Test. Ergänzt: Ziehen mit langem Drücken und nachgebildeten Maßen (REQ-181 AK-8), „heute“ und Jahreswechsel nach Ortszeit statt UTC (REQ-183 AK-4, REQ-186 AK-1). Die groben Tests zu REQ-181 bis 186 fehlen noch, sie folgen bei der Abnahme.

## Fehler

**1. Einmaliger Lesefehler führt zum Verlust der laufenden Karte (hoch, selten).** `src/bingo/useBingo.ts`, Zeilen 47–63
- **Schritte:** Karte 2027 läuft, ein Feld trägt ein Bild. Beim Öffnen scheitert einmal `alle()`, `bildListe()` oder `bildLoeschen()`. Danach die angebotene neue Karte ändern (ein Feld ausfüllen).
- **Erwartet:** Die gespeicherte Karte bleibt erhalten.
- **Tatsächlich:** Die App gilt als „ohne Karte“ und bietet „Bingo 2027 anlegen“ an. Die erste Änderung überschreibt die laufende Karte im Speicher mit einem Entwurf, ihr Bild ist gelöscht. Mit allen drei Stellen nachgestellt (Sonde auf `useBingo` mit dem Arbeitsspeicher-Repository, nicht eingecheckt).
- **Ursache:** Laden und Aufräumen stehen in einer Kette; jeder Fehler ergibt eine leere Liste, die sich ändern lässt. Schon ein Fehler beim bloßen Aufräumen reicht.

**2. Fehlgeschlagenes Speichern bleibt unbemerkt (mittel).** `src/bingo/useBingo.ts`, Zeilen 14–16 und 108–109
- Scheitert `speichern`, zeigt die App das Feld trotzdem als gespeichert; nach einem Neustart fehlt die Änderung. `feldMitBild` meldet dabei Erfolg, das Blatt schließt sich. Eine stille Konsolenmeldung nutzt die App auch an anderen Stellen.

**3. Unlesbare Karte verliert ihre Bilder (gering, aus dem Code gelesen).** `src/storage/SqliteBingoRepository.ts`, Zeilen 8–15, mit `useBingo.ts`, Zeilen 53–55
- Eine beschädigte Zeile lässt `alle()` stillschweigend weg. Das Aufräumen hält ihre Bilder dann für verwaist und löscht sie.

**4. Innenabstand nach dem Wechsel der Gestaltung (gering, Darstellung).** `src/bingo/BingoFeld.tsx`, Zeile 147
- Von „Sticker aus Galerie“ auf eine andere Gestaltung: React warnt vor `padding` zusammen mit `paddingTop`. Dem Feld kann bis zum Neuzeichnen der obere Abstand von 5 px fehlen.

**5. Offene Bingo-Seite über Neujahr (gering, aus dem Code gelesen).** `src/bingo/BingoSeite.tsx`, Zeile 74
- Das Jahr der Seite bleibt stehen. Ein Entwurf 2027 lässt sich nach Mitternacht weiter ausfüllen und starten, obwohl 2027 nicht mehr anlegbar ist (REQ-186 AK-1).

## Review des Diffs

- **Migration 25 und IndexedDB 17:** nur neue Tabellen und Stores, Bestand bleibt, nach Abbruch wiederholbar (ausgeführt). Kein Befund.
- **Gleichzeitiges Speichern:** Zugriffe laufen je Speicher nacheinander, gespeichert wird der jüngste Stand. Kein Befund (aus dem Code gelesen).
- **Aufräumen der Bilder:** Bilder gestarteter Karten früherer Jahre bleiben (ausgeführt). Ausnahmen: Fehler 1 und 3.
- **Alte Entwürfe:** gelöscht werden nur nie gestartete früherer Jahre. Kein Befund.
- **Datum:** überall Ortszeit; REQ-183 bis 186 und die Unit-Tests zusätzlich mit Auckland und Los Angeles grün. Kein Befund.
- **Gelöschtes Buch, ein Buch nur ein Feld, Rücknahme, Bingo-Datum:** wie im REQ. Kein Befund.
- **Export und Import:** hat die App nicht. Unter Android ist die Systemsicherung an (`allowBackup`, unverändert); ob Bingo-Bilder darin landen, ist nicht geprüft.

## Gegenprobe

5 Fehler in einer Wegwerfkopie, alle erkannt: Aufräumen löscht Bilder alter Jahre, Diagonale falsch, Datum in UTC, vergebene Bücher wieder wählbar, gestartete Karten beim Jahreswechsel gelöscht.

## Nicht geprüft

- **Echtes Android-Gerät:** SQLite und Bilddateien auf dem Gerät, Galerie, Emoji-Tastatur, Zurück-Taste, Ziehen mit dem Finger, Flüssigkeit der Animation.
- Lesbarkeit langer Texte in 5 × 5 und Darstellung in allen Farbdesigns.

## Empfehlung

Noch nicht freigabefähig: Fehler 1 zuerst beheben, Fehler 2 möglichst mit. Danach Nachtest, grüne CI mit voller Suite und Regression sowie die Sichtprüfung am Gerät.

## Nachtest (2026-12-25)

**Stand:** c072df2, dazu die noch nicht eingecheckten Tests und REQ-Texte (REQ-181 AK-13, AK-14).
**Ausführung:** Bingo, REQ-181 bis 186, 178, 113, alle Tests rund um die Startseite und die neuen groben Tests: 43 Dateien, 659 von 659 grün. Typecheck grün, Lint ohne Fehler (nur Warnungen). Volle Suite, `npm run verify` und CI hat der Tester nicht ausgeführt.

| Befund | Ergebnis |
|---|---|
| 1 Lesefehler führt zu Kartenverlust | behoben, Tests zu AK-13 |
| 2 Speicherfehler unbemerkt | behoben, Tests zu AK-14; Bildfeld nur im Unit-Test des Entwicklers |
| 3 Unlesbare Karte verliert Bilder | behoben, Vertragstests des Entwicklers für IndexedDB und SQLite |
| 4 Innenabstand | behoben, aus dem Code gelesen |
| 5 Seite über Neujahr offen | behoben, Unit-Tests des Entwicklers |

- **AK-13 und AK-14:** bestanden, 17 Tests in `REQ-181-bingo-fehlerfaelle.test.tsx`.
- **REQ-186 AK-2:** Vorbereitung angepasst (alte Karte vorher löschen), Prüfungen unverändert.
- **Grobe Tests:** REQ-181 bis 186 vorhanden.
- **`uhr.tsx`:** fragt die Uhr zusätzlich bei der Rückkehr in die App ab; neu gezeichnet wird nur bei neuer Minute. Kein Befund.
- **Gegenprobe:** 2 Fehler (Ladefehler ergibt leere Karte, Speicherfehler ohne Rücknahme), beide erkannt.

### Neue Befunde

**6. Speicher lässt sich gar nicht öffnen (mittel, selten, Entscheidung nötig).** `src/storage/RueckfallBingoRepository.ts`
- Scheitert schon das Einrichten des Speichers, wechselt die App in den Arbeitsspeicher. Die Kachel bietet dann „Bingo 2027 anlegen“ an statt der Meldung aus AK-13 (mit einer Sonde nachgestellt). Die gespeicherte Karte bleibt unberührt, neue Eingaben sind nach dem Neustart weg. Der Rückfall folgt laut Code REQ-034 AK-7; das gilt dort aber nur für den Web-Prototyp, der Code nutzt ihn auch auf Android.

**7. Unlesbare Karte sperrt ihr Jahr dauerhaft (gering, aus dem Code gelesen).** `src/bingo/useBingo.ts`
- „Erneut versuchen“ hilft bei beschädigten Daten nicht, und löschen lässt sich die Karte in der App nicht. Datenverlust gibt es dabei nicht.

**8. Feier beginnt vor dem Ergebnis des Speicherns (gering).** `src/bingo/BingoSpiel.tsx`
- Bei „Bewegungen reduzieren“ steht der Stempel sofort und verschwindet erst mit dem Fehler (Sonde: Fehler nach 500 ms). Mit Bewegung beginnt die Feier erst nach gut 1,2 s, dort fällt es nur bei noch späterem Fehler auf (aus dem Code gelesen).

### Empfehlung nach dem Nachtest

Aus Testersicht abnahmefähig, wenn Befund 6 als Verhalten bestätigt oder behoben wird. Vor der Freigabe stehen weiter aus: grüne CI mit voller Suite und Regression, Sichtprüfung am Gerät.
