# Testbericht 0.18.2 – REQ-168 und REQ-169

**Stand:** Branch `sprint-18/teil-b`, Code und Tests noch nicht eingecheckt (Arbeitsverzeichnis). Datum 2026-12-22.
**Ausführung:** lokal nur REQ-168, REQ-169 (2 Dateien) sowie `rueckseite`, `migrationRueckseite` und `bildspeicher`: 87 von 91 Tests grün. Die 4 roten sind neu und belegen Fehler 1. `npm run verify`, volle Suite, Regression und CI stehen aus.

## Ergebnis je AK

| REQ | AKs | Ergebnis |
|---|---|---|
| REQ-168 Rückseite des Buches | AK-1 bis AK-10 | bestanden |
| REQ-169 Neu aus dem Ausgangsbild | AK-1 bis AK-5, AK-7 bis AK-9 | bestanden |
| REQ-169 | AK-6 | **nicht bestanden** (Fehler 1) |

## Fehler

1. **REQ-169 AK-6, laufender Neuzuschnitt überschreibt eine neuere Änderung (mittel, Datenverlust).** `src/buchdetails/automatischerZuschnitt.ts`, Zeile 43 bis 53.
   - Ablauf: Format ändern, Buchdetails sofort über die Hauptnavigation verlassen (oder Maße mit dem Lineal sichern), Buch öffnen, Foto entfernen oder ersetzen, bevor der Neuzuschnitt fertig ist.
   - Erwartet: Foto bleibt entfernt bzw. das neue Foto bleibt.
   - Tatsächlich: Das alte Bild wird wieder gespeichert. Beim Ersetzen gehört das Ausgangsbild dann zum neuen, das gezeigte Bild zum alten Foto.
   - Ursache: Die Warteschlange `ausstehend` in `BuchDetails.tsx` gilt nur für die geöffnete Ansicht; `BibliothekRegal.tsx`, Zeile 554, wartet gar nicht auf andere Änderungen.
   - Das Zeitfenster ist die Dauer des Zuschnitts, auf dem Gerät nicht gemessen.
   - Behebung: Bildänderungen je Buch über eine gemeinsame Warteschlange führen. Nur vor dem Speichern zu prüfen, ob das Bild noch dasselbe ist, genügt für die Tests, kann aber bei zwei Neuzuschnitten kurz nacheinander das ältere Seitenverhältnis stehen lassen.

## Neue Tests

- REQ-169 AK-6: 4 Tests (Buchdetails verlassen / Lineal, jeweils Foto entfernen / ersetzen), derzeit rot. Der Fall „Lineal“ ruft die dort benutzte Funktion direkt auf, nicht die Oberfläche der Bibliothek.

## Review des Diffs

- Migration 21: Zeilen werden vor dem Löschen der alten Tabelle gezählt; Abbruch an jeder Stelle ist getestet. Kein Befund.
- Speicher voll: Das alte Bild bleibt, keine Datei bleibt liegen. Hinweis: Passt nur das Ausgangsbild nicht mehr, wird auch das neue Bild nicht übernommen. In den Buchdetails erscheint keine Meldung; im „Manuellen Eintrag“ wird das Buch ohne Cover angelegt. Die fehlende Meldung gab es schon vorher, der Fall wird durch den höheren Speicherbedarf wahrscheinlicher.
- Wischen, Klick danach, `pointercancel`, Buchwechsel und Löschen innerhalb derselben Buchdetails: kein Befund.

## Gegenprobe

4 Fehler in einer Wegwerfkopie eingebaut, alle erkannt (rote Tests ohne die 4 aus Fehler 1): Vorlage beim Ersetzen ohne neue Vorlage nicht entfernt, IndexedDB (1), Neuzuschnitt ignoriert Ecken (11), Migration kopiert nur Cover (5), Wischrichtung vertauscht (11).

## Risiken

- Wischen, Scrollen und Umdrehen nur in jsdom geprüft; in der APK ansehen.
- Echtes Update von 0.18.1 auf dem Gerät nicht geprüft.

**Empfehlung:** nicht freigabefähig, bis Fehler 1 behoben und die CI einschließlich Regression vollständig grün ist.

## Nachtrag Scrum Master

- Fehler 1 behoben (`src/buchdetails/bildWarteschlange.ts`), die 4 Tests sind unverändert grün.
- Volle Suite lokal: ein Fehler (REQ-065 AK-8, Abstand der Seitenanzeige nicht aus dem Raster). Behoben; danach die Dateien REQ-065, REQ-168 und `rueckseite` erneut grün. Endstand prüft die CI.
