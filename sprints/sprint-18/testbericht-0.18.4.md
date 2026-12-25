# Testbericht 0.18.4 – REQ-175 bis REQ-177

**Stand:** Branch `sprint-18/teil-d`, Code 9905f6a. Datum 2026-12-23.
**Ausführung:** lokal nur REQ-175 bis 177 und die betroffenen REQ-062, 072, 076, 105, 113, 116, 117, 130, 163, 168: 13 Dateien, 431 von 431 Tests grün. Danach 2 Tests ergänzt (REQ-175 AK-6, REQ-176 AK-5) und nur diese beiden Dateien erneut ausgeführt: 73 von 73 grün. Dazu Migration 23 und Vertrag Buchspeicher: 76 von 76 grün. Typecheck grün, Lint für `tests/acceptance` ohne Meldung. `npm run verify`, volle Suite, Regression und CI stehen aus.

## Ergebnis je AK

| REQ | AKs | Tests | Ergebnis |
|---|---|---|---|
| REQ-175 Angaben ergänzen | AK-1 bis AK-12 | 55 | bestanden |
| REQ-176 Notizbuch-Texte | AK-1 bis AK-10 | 18 | bestanden |
| REQ-177 Rückseite mit Text | AK-1 bis AK-8 | 34 | Logik bestanden, AK-3 bis AK-6 und AK-8 zusätzlich im Browser ansehen |

Angepasste Alttests: REQ-062 AK-9, REQ-113 AK-2, REQ-130 AK-2.

## Fehler

Keine schweren oder mittleren.

1. **Barcode-Suche kann länger dauern (gering, REQ-175 AK-1).** `src/barcode/suche.ts`: Die Google-Einzelabrufe beginnen erst nach der Google-Trefferliste und haben eine eigene Frist von 6 s. Im ungünstigsten Fall erscheint das Auswahlfenster nach rund 21 s statt bisher 15 s (danach Cover wie bisher). Aus dem Code gelesen, nicht gemessen. Kein AK verletzt, der REQ nennt für den Scan keine Frist.

## Review des Diffs

- **Gleichzeitiges Speichern:** Die Buchdetails speichern nacheinander und jeweils auf dem neuesten Stand. Neuer Test: beide Texte bei langsamem Speicher kurz nacheinander gesichert, keiner geht verloren. Start und Bibliothek speichern weiterhin das ganze Buch aus ihrem geladenen Stand (unverändert); dafür gibt es keinen eigenen Test mit den neuen Texten.
- **Migration 23:** legt nur zwei Spalten an, nach Abbruch wiederholbar, Bestandsbuch unverändert (ausgeführt). Kein Befund.
- **Ergänzen:** Doppeltipp, neue Suche und „Mehr laden“ sind während der Ladeanzeige gesperrt; Zurück verwirft das Ergebnis, bereits laufende Abfragen enden im Hintergrund. Teilergebnisse zählen bis 5,9 s. Kein Befund.
- **HTML-Umwandlung:** 12 Proben mit Skripten, Ereignis-Attributen, SVG und maskierten Tags: nichts ausgeführt, Ausgabe nur als Text. In den geänderten Dateien wird nirgends HTML eingesetzt. Kein Befund.
- **Bestandsbücher:** Ergänzt wird nur in Barcode-Suche und „Online suchen“, gespeichert nur beim Anlegen. Öffnen und „Cover online suchen“ ändern nichts (Test). Kein Befund.
- **Einpassen:** 1500 zufällige Texte und Flächen mit nachgestellter Zeichenbreite: kein Wort verloren, keine Zeile zu breit, nie zu hoch. Kein Befund.

## Gegenprobe

5 Fehler in einer Wegwerfkopie, alle erkannt: Vorrang des Treffers weg, ISBN-Vergleich weg, Doppeltipp-Sperre weg, SQLite speichert Klappentext nicht, Sichern entfernt beide Texte.

## Risiken

- **Im Browser bzw. in der APK ansehen:** Die 3D-Rückseite wird auf ein Canvas gezeichnet; die Tests sehen nur den hinterlegten Text, nicht das Bild (sichtbar, richtig herum, scharf, mittig). Ebenso echte Schriftgröße, Kürzung, Anpassung nach geänderten Maßen und vergrößerte Geräteschrift.
- Die Antworten der drei Dienste sind nachgestellt; mit echten Diensten habe ich nicht geprüft.
