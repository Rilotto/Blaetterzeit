# Testbericht 0.18.3 – REQ-170 bis REQ-174

**Stand:** Branch `sprint-18/teil-c`, Code a5b2c98. Datum 2026-12-22.
**Ausführung:** lokal nur REQ-170 bis 174, die angepassten Alttests (REQ-013, 051–053, 064, 154, 168) sowie Migration 22, Vertrag Buchspeicher, `auswahlFenster` und `katalog`: 16 Dateien, 308 von 308 Tests grün. Typecheck grün, Lint nur für die fünf eigenen Dateien (ohne Meldung). `npm run verify`, volle Suite, Regression und CI stehen aus.

## Ergebnis je AK

| REQ | AKs | Tests | Ergebnis |
|---|---|---|---|
| REQ-170 Auswahlfenster | AK-1 bis AK-10 | 27 | bestanden |
| REQ-171 Eigene Einträge | AK-1 bis AK-10 | 25 | bestanden |
| REQ-172 Favoriten auswählen | AK-1 bis AK-6 | 10 | bestanden |
| REQ-173 Bearbeiten | AK-1 bis AK-10 | 25 | bestanden |
| REQ-174 Keine Warnungen | AK-1 bis AK-6 | 9 | bestanden |

Vier Tests erwarteten zuerst ‚…‘ statt „…“. Korrigiert nach Konzeptbild 4 und REF-auswahl-02.

## Fehler

1. **Umbenennen nach einem Abbruch nicht wiederholbar (gering, REQ-173).** `src/auswahl/buecherAendern.ts`: Die Bücher werden vor der Liste gespeichert.
   - Ablauf: „Chick-Lit“ in „Frauenroman“ umbenennen, die App wird beendet, nachdem mindestens ein Buch, aber noch nicht die Liste gespeichert ist. Danach erneut umbenennen.
   - Erwartet: Der zweite Versuch gelingt (so auch der Kommentar im Code).
   - Tatsächlich: „Gibt es schon“, weil „Frauenroman“ über das geänderte Buch schon in der Liste erscheint. Die übrigen Bücher behalten „Chick-Lit“.
   - Geprüft mit nachgestelltem Speicherstand, nicht durch echtes Beenden. Löschen ist nach Codelesung nicht betroffen.
2. **„A–Z“ schnell doppelt angetippt bleibt an (gering, REQ-170 AK-8).** `src/auswahl/AuswahlFenster.tsx`: Der zweite Tipp rechnet mit dem alten Stand, solange das Speichern des ersten läuft. Nachgestellt mit zwei Klicks unmittelbar nacheinander.

Beide sind nicht durch einen Test in der Suite belegt.

## Review des Diffs

- Warteschlange (REQ-173 AK-9): Änderungen vor, während und nach dem Umbenennen bzw. Löschen bleiben erhalten. Sie gilt nur für die geöffneten Buchdetails; „Zurück“ wartet darauf, Blätter verdecken die Navigation. Kein Befund.
- Teilfehler beim Löschen: Schlägt ein Buch oder die Liste fehl, wird alles zurückgesetzt, ein zweiter Versuch gelingt (2 neue Tests). Schlägt auch das Zurücksetzen fehl, gibt es nur eine Konsolenmeldung.
- Migration 22: legt nur eine Spalte an, wiederholbar, Bestandsdaten unverändert (Test des Entwicklers gelesen und ausgeführt). Kein Befund.
- `keineWarnungen` nie zusammen mit Warnungen: Die Oberfläche speichert nie beides. IndexedDB und Arbeitsspeicher bereinigen beim Speichern, SQLite erst beim Lesen. Kein Befund.
- Andere Wege, Bücher zu speichern: Manueller Eintrag legt nur neue Bücher an; Start und Bibliothek speichern das ganze Buch aus ihrem geladenen Stand. Einen Import von Büchern aus einer Datei habe ich nicht gefunden.
- Rahmen des Knopfs „Nichts, wovor zu warnen ist“ nach dem Aufheben: in fba48c8 auffällig (React-Warnung), in a5b2c98 behoben.

## Gegenprobe

4 Fehler in einer Wegwerfkopie. 3 sofort erkannt: Favorit bleibt beim Löschen, laufende Auswahl zieht nicht mit, `keineWarnungen` bleibt neben neuer Warnung. Nicht erkannt: Nachziehen in der Warteschlange abgeschaltet. Dafür 2 Tests zu REQ-173 AK-9 ergänzt, seitdem erkannt.

## Risiken

- Tastatur, Scrollen, übereinanderliegende Blätter und der Stil „Feuilleton“ sind in jsdom nicht beurteilbar; in der APK ansehen.

## Nachtrag Scrum Master
Fehler 1 und 2 sind mit e4b89d3 behoben, je ein Unit-Test. Beim Umbenennen prüft „Gibt es schon“ nur noch die gespeicherte Liste.
