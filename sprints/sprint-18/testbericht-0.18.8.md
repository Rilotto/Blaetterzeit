# Testbericht 0.18.8 – Figuren & Orte, REQ-190 bis REQ-197

**Stand:** Branch `sprint-18/teil-h`, Code 7a87377. Datum 2026-12-26.
**Ausführung:** lokal REQ-190 bis 197, 043, 066, 105, 113, 122, 125, 127, 128, 157 mit zugehörigen Unit- und Vertragstests: 38 Dateien, 630 Tests. Im ersten Lauf 619 grün und 11 rot; nach der Korrektur von zwei Testdateien sind auch diese 11 grün (nur diese beiden Dateien im Repo erneut ausgeführt). Dazu REQ-106, 109, 180 bis 186, 189 und zwei Unit-Dateien zum Speicher: 261 von 261 grün. Typecheck grün, Lint nur Warnungen. `npm run verify`, volle Suite, Regression und CI hat der Tester nicht ausgeführt.
**`npm run trace`:** bricht ab, weil `test-results.json` fehlt (entsteht nur mit der vollen Suite). Stattdessen aus den Ergebnissen dieses Auftrags ausgezählt: Jedes AK von REQ-190 bis 197 hat mindestens einen grünen Test, keinen roten. Den vollen Abgleich macht die CI.

## Ergebnis je AK

| REQ | AKs | Tests | Ergebnis |
|---|---|---|---|
| REQ-190 Übersicht, Saga, Spoilerschutz | AK-1 bis AK-13 | 67 | bestanden; siehe Befund 1 |
| REQ-191 Figur anlegen, ändern, löschen | AK-1 bis AK-13 | 21 | bestanden |
| REQ-192 Charakterkarte ansehen | AK-1 bis AK-10 | 13 | bestanden; Gesten nur simuliert |
| REQ-193 Beziehungen mit Verlauf | AK-1 bis AK-12 | 20 | bestanden |
| REQ-194 Orte und Szenen | AK-1 bis AK-11 | 16 | bestanden |
| REQ-195 Kartenstile | AK-1 bis AK-8 | 19 | bestanden; Aussehen nur am Gerät |
| REQ-196 Goldschimmer | AK-1 bis AK-8 | 12 | bestanden; Aussehen nur am Gerät |
| REQ-197 Zitate mit Figuren | AK-1 bis AK-11 | 22 | bestanden |
| Geänderte Alt-REQs (oben) | alle | – | bestanden |

**Korrigierte Tests (Fehler im Testaufbau, nicht im Produkt):** REQ-195/AK-4 fand den Knopf der Buchrückseite außerhalb der Karte und sucht jetzt im Dialog der Karte. REQ-196 rief `act(async …)` ohne `await` auf (10 Tests), jetzt synchron. Die geprüften Erwartungen sind unverändert.

## Befunde

**1. Abgebrochenes Löschen des einzigen Buchs einer Saga: Karten gehen verloren (mittel, selten, Datenverlust).** `src/domain/figuren.ts`, `zuhause` und `vorBuchLoeschen`; `src/buchdetails/buchLoeschen.ts`, Zeilen 31 bis 43
- **Schritte:** Saga mit nur einem Buch und „Mira“. Buch löschen; der Vorgang bricht ab, nachdem das Buch aus der Saga genommen, aber bevor es entfernt ist (App beendet oder Fehler beim Bildlöschen). App neu starten oder eine Saga ändern, danach das Buch erneut löschen.
- **Erwartet:** „Mira“ bleibt bei der Saga (REQ-190 AK-9).
- **Tatsächlich:** Der Abgleich hält die Saga für leer und gibt „Mira“ dem Buch. Das zweite Löschen löscht sie samt Bildern. Mit einer Sonde auf Speicherebene bestätigt; ohne Abgleich dazwischen bleibt sie erhalten.

## Vermutungen (nur aus dem Code gelesen)

- **Eingaben während des Sicherns:** `src/figuren/BlattFigur.tsx`, Funktion `sichern`: Bei „+ Beziehung“ an einer neuen Figur bleibt das Blatt offen und wird danach mit dem Stand vom Antippen überschrieben. Was währenddessen getippt wurde, wäre weg.
- **Bild nach einem Lesefehler:** `src/figuren/useFiguren.ts`, `ausschnitt`: Ein einmal gescheitertes Laden wird gemerkt. Statt des Bildes steht der Anfangsbuchstabe, bis die Buchdetails neu geöffnet werden. Die Daten bleiben unberührt.
- **Alte Android-WebView:** `src/profil/HintergrundZuschnitt.tsx`, Zeile 38: Die Breite nutzt `cqw`/`cqh`. Kennt die WebView diese Einheiten nicht, hätte der Zuschnittrahmen keine Größe, auch bei Hintergrundbild und Bibliothek, wo es vorher ohne ging.

## Review des Diffs

- **Speicher, Migration 26, Bilder:** kein Befund. Unlesbare Karten werden weder überschrieben noch gelöscht, Bilder erst nach der Karte entfernt, neue bei Fehlern zurückgenommen.
- **Sichern und Löschen in den Blättern:** Doppeltipp gesperrt, bei Fehlern bleiben die Eingaben, verborgene Figuren und Szenen bleiben erhalten.
- **Verlauf, Spoilerschutz, `zitateVerknuepfen`:** kein Befund.
- **`BlattUnten`:** Neue Angaben sind freiwillig. Für alle Blätter mit festem Kopf reicht der Scrollbereich jetzt bis zum Blattrand, die Breite des Inhalts bleibt.
- **`HintergrundZuschnitt`:** in Chrome nachgemessen (nachgebautes CSS). Im geprüften Bildschirmverhältnis 360:760 ist der Rahmen von Hintergrundbild und Bibliothek so groß wie vorher; 2:3 und 3:2 sind jetzt unverzerrt.

## Gegenprobe

4 Fehler in einer Wegwerfkopie, alle erkannt: Spoilerschutz einen Band zu früh, Saga-Karten beim Löschen eines Buchs mitgelöscht, einseitige Beziehung auf beiden Karten, verborgene Figuren beim Sichern entfernt.

## Nicht geprüft

- **Echtes Android-Gerät:** SQLite und Bilddateien, Kamera, Zurück-Taste, Wischen und Zoom, flüssiger Schimmer.
- Darstellung der Stile in den Farbdesigns. Grobe Tests zu REQ-190 bis 197 fehlen noch, sie folgen bei der Abnahme.

## Empfehlung

Alle AKs sind lokal grün. Befund 1 vor der Freigabe beheben, weil dabei Karten verloren gehen. Danach stehen aus: grüne CI mit voller Suite und Regression, Sichtprüfung am Gerät.
