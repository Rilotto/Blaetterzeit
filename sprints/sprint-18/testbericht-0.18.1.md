# Testbericht 0.18.1 – REQ-165 bis REQ-167 und Folgeänderungen

**Stand:** Branch `sprint-18/teil-a`, Code und Tests noch nicht eingecheckt (Arbeitsverzeichnis). Datum 2026-12-22.
**Ausführung:** lokal nur die 37 neuen und angepassten Testdateien (762 von 763 grün), in einer Kopie des Arbeitsverzeichnisses. Typecheck und oxlint (Tests) ohne Befund. Volle Suite und CI stehen aus.

## Ergebnis je AK

| REQ | AKs | Ergebnis |
|---|---|---|
| REQ-165 Update-Fenster | AK-1 bis AK-10 | bestanden |
| REQ-166 Versionsinfo | AK-1 bis AK-6 | bestanden |
| REQ-167 *gelesen* | AK-1 bis AK-9 | bestanden |
| REQ-085, REQ-066, REQ-022, REQ-084 (angepasst) | alle | bestanden |
| REQ-113 | AK-1 bis AK-4 | bestanden |
| REQ-113 | AK-5 | **nicht bestanden** (Fehler 1) |

## Fehler

1. **REQ-113 AK-5, Versionsnummer im Quellcode.** `src/storage/EinstellungRepository.ts`, Zeile 19: Der Kommentar nennt als Beispiel `"0.18.1"`. Erwartet: keine Fundstelle der aktuellen Version in `src/` außerhalb der Änderungseinträge. Keine Auswirkung für den Nutzer. Behebung: Beispiel aus dem Kommentar nehmen.

## Angepasste Tests

- REQ-085 (fein, grob) und REQ-084: Datum kommt aus der Abfrage statt automatisch; vorhandenes Datum bleibt.
- REQ-113, REQ-066: Pfeil, Fenster statt „nur Anzeige“, Version 0.18.1. Die Quellcode-Prüfung in REQ-113 AK-5 nimmt `src/domain/aenderungen.ts` aus, weil Versionsnummern dort Inhalt sind.
- REQ-022: Abfrage wird vor dem Verlassen der Buchdetails beantwortet.
- 29 Dateien, die die ganze App rendern: `zuletztGeseheneVersion` je Datei an einer Stelle vorbelegt, Prüfungen unverändert. Betroffene Dateien durch Beobachten des Fensters im Testlauf ermittelt; danach erscheint es nur noch in REQ-165.

## Review des Diffs

- 100 % entsteht nur in der Anzeige (`anzeigeStand`, `anzeigeProzent`); Sitzungen, Statistik und Speicher rechnen mit dem echten Lesestand.
- Der Einstellungsstand wird gelesen, bevor die App selbst Einstellungen schreibt. Eine Neuinstallation wird dadurch nicht als Update gewertet.
- Hinweis: Die Versionsüberschrift ist in „Versionsinfo“ größer und fett, im Update-Fenster klein. REQ-166 verlangt „dieselbe Darstellung“. Laut Code-Kommentar folgt das dem Konzept; bitte bestätigen oder REQ-Text anpassen.
- Hinweis: Auch ein Name im Profil gilt als Nutzerdaten. REQ-165 nennt nur Bücher oder Einstellungen; sinnvoll, aber nicht festgehalten.

## Gegenprobe

4 Fehler in einer Wegwerfkopie eingebaut, alle erkannt: erstes Update als Neuinstallation (12 Tests rot), zuletzt genutzte Version mit angezeigt (4), „JJJJ“ ergibt Dezember (2), *gelesen* überschreibt den Lesestand (1).

## Risiken

- Scrollen, Fensterhöhe und Farben nur in jsdom geprüft; Optik und Android-Zurück in der APK ansehen.
- Echtes Update von 0.17.3 auf dem Gerät nicht geprüft.

**Empfehlung:** freigabefähig, sobald Fehler 1 behoben und die CI vollständig grün ist.
