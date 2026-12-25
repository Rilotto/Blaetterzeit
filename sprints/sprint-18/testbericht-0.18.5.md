# Testbericht 0.18.5 – REQ-178 bis REQ-180

**Stand:** Branch `sprint-18/teil-e`, Code ff4326a. Datum 2026-12-25.
**Ausführung:** lokal REQ-178 bis 180 und die betroffenen REQ-006, 007, 036, 039, 066, 101–104, 106, 113, 114, 122, 125, 128, 155, 157, 159, dazu Migration 24 und Vertrag Buchspeicher: 23 Dateien, 558 von 558 Tests grün. Typecheck grün, Lint ohne Fehler. `npm run verify`, volle Suite, Regression und CI hat der Tester nicht ausgeführt; sie stehen für die Freigabe aus.

## Ergebnis je AK

| REQ | AKs | Tests | Ergebnis |
|---|---|---|---|
| REQ-178 Deine Startseite | AK-1 bis AK-8 | 23 | bestanden |
| REQ-179 Wunschliste | AK-1 bis AK-10 | 28 | bestanden; AK-7 „nur Cover geändert“ und „Anlegen mit Status Wunschliste“ nur an der Fachfunktion geprüft |
| REQ-180 Reihenfolge der Pillen | AK-1 bis AK-6 | 12 | bestanden; AK-5 mit nachgebildeten Maßen, zusätzlich am Gerät ansehen |

Angepasste Alttests: REQ-006, 007, 036, 066, 102, 113, 122, 125, 128, 157 (fein), REQ-006, 007, 104 (grob). `[REQ-007/AK-7]` blieb unverändert streng und ist grün.

Nachtrag nach roter CI (ff4326a): In REQ-154 (AK-Vergleich mit der Startseite) wartet der Test jetzt wirklich auf die Karte; REQ-008 AK-5 lässt nur das Stichwort „Wunschliste“ in `src/domain/aenderungen.ts` zu (Anzeigetext des Update-Fensters, Vorgabe Scrum Master).

## Fehler

Keine.

**Hinweis (gering, Architektur):** `src/domain/startbereiche.ts` importiert den Namen „Gerade am Lesen“ aus `src/buecher/filterKonfiguration.ts`. Die Fachlogik hängt damit an einem UI-Ordner. Heute ohne Wirkung und ohne Zirkelbezug; bei Teil F (Bingo) im Blick behalten.

## Review des Diffs

- **Zieh-Logik (`SortierListe`):** aus dem Blatt „Für dich“ übernommen. Einziger Unterschied: Die letzte Zeile misst ihre eigene Höhe statt des Abstands zur vorigen, nötig wegen der höheren Zeile „Wunschliste“; bei gleich hohen Zeilen dasselbe Ergebnis. REQ-114 und REQ-155 grün. Kein Befund.
- **Umschaltleiste:** Stile und Attribute im Fenster „Design“ wie vorher; REQ-159 grün. REQ-067, 069, 110 und 158 nicht ausgeführt (CI).
- **`wunschlisteSeit`:** Der Status wird nur an zwei Stellen gesetzt (Anlegen, Buchdetails), beide setzen den Zeitpunkt. Alle übrigen Speicherwege (Start, Bibliothek, Listen, Auswahlfenster) schreiben das vollständige Buch aus dem geladenen Stand und behalten ihn (aus dem Code gelesen). Kein Befund.
- **Verwerfen im Blatt „Deine Startseite“:** alle vier Wege verwerfen Reihenfolge und Haken; die Sortierung ist über „✕“ geprüft. Kein Befund.
- **Zurück-Verhalten:** zusätzlich fünf Sonden, vier davon mit echtem Browser-Verlauf (nicht eingecheckt): dreimal hin und zurück, Blatt über der Übersicht, Blatt mit „✕“, Buch mit offenem Blatt, Pillenwechsel. Alle wie erwartet. Nach dem Antippen einer anderen Pille führt Zurück nicht mehr zur Startseite; der REQ legt das nicht fest.
- **Migration 24:** eine Spalte, nach Abbruch wiederholbar, Bestand ohne Zeitpunkt (ausgeführt). Kein Befund.

## Gegenprobe

5 Fehler in einer Wegwerfkopie, alle erkannt: Zeitpunkt bei jeder Änderung neu, SQLite speichert Zeitpunkt nicht, Schließen speichert den Entwurf, neuer Bereich am Ende statt hinter dem Vorgänger, Pillenreihenfolge nicht gespeichert.

## Risiken

- **Am Gerät ansehen:** Ziehen über die höhere Zeile „Wunschliste“ (in den Tests sind alle Zeilen gleich hoch), aktive Pille am Rand, Umbruch von „Sortierung: A–Z | Neueste zuerst“ bei schmalem Bildschirm, Android-Zurück-Taste (geprüft wurde nur der Web-Weg).

## Empfehlung

Aus Sicht der lokalen Tests freigabefähig, sobald die CI mit voller Suite und Regression grün ist und die Sichtprüfung erledigt ist.
