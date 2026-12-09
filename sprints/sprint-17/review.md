# Review Sprint 17 – Optik (0.17.0)

Stand 2026-12-09 · Branch `sprint-17/optik`

## Ergebnis
- CI für `sprint-17/optik` ist grün: verify, android-build und update-test. Der Android-Build brauchte einen zweiten Lauf, weil Maven Central kurz mit 429 geantwortet hat (kein Codefehler).
- Volle Suite lokal grün: 4661 Tests, 0 Fehler. `trace:write` OK (160 REQs).
- REQ-157 bis REQ-160 stehen auf „Implementiert“. Grobe Tests folgen bei der Abnahme.
- Testbericht: `testbericht.md`. Gegenprobe 4/4 erkannt (Schrift-Migration, Farbdesign-Migration, Schatten-Standard, Speichern Buchschatten). Fehler F1 aus dem Testbericht (Feuilleton, Blatt „Bücher auswählen“) ist mit Commit 6618dbd behoben, der Test ist grün.
- Nach der ersten CI wurden außerdem drei Alttests nachgezogen bzw. behoben: REQ-007 AK-7 (Abschnittstitel der Vorschau aus der Filterkonfiguration), REQ-014 AK-1 (Ecken auch ohne Design-Anbieter), REQ-125 AK-1 (Reihenfolge mit „Buchschatten“).

## Umgesetzt
| REQ | Inhalt |
|---|---|
| REQ-157 | Buchschatten: Profil › App, Zeile zwischen „Regalbretter“ und „Logo“; Regler „Schatten“ (Aus → heutiger Schatten als Standard → Papier → Schwebend) und „Ecken“ (0–12 px, Standard 6 px, proportional zur Coverbreite); überall außer 3D-Ansicht; dunkle Designs mit schwarzem, kräftigerem Schatten |
| REQ-158 | Schrift getrennt für Überschriften und Text; neu Great Vibes (nur Überschriften, ca. 30 % größer), Work Sans, EB Garamond, lokal eingebunden (Lizenzen in `public/lizenzen/`); Migration: Fraunces nur bei ausdrücklicher Wahl, sonst Systemschrift |
| REQ-159 | Fenster „Design“: fixierte Listen-Vorschau (2 Bücher) und Leiste „Farben \| Schriftart \| Stil“, Unterleiste „Überschriften \| Text“, feste Höhe 75 % |
| REQ-160 | Farbdesigns: Pergament (bisher Klassisch), Salbeigarten (bisher Salbei, neue Werte), Nachtwald (ersetzt Nachtlektüre), neu Teerose, Elfenbein, Gothic Romance, Rauchquarz; gespeicherte Wahl bleibt (Kennungen unverändert) |

## Auslegungen (zur Kenntnis)
- Als Überschrift gelten Seitentitel (ohne Buchtitel in den Buchdetails), Bibliotheksnamen, alle Abschnittstitel inkl. der kleinen Label-Titel auf Start, Profil und in den Buchdetails sowie der Zeitraum-Titel der Statistik. Fenster- und Blatttitel bleiben Text.
- Buchdetails: Das große Cover hatte bisher einen eigenen großen Schatten (0 10px 24px) und 10 px Ecken; jetzt gilt auch dort der Buchschatten mit proportionalen Ecken.
- Ausstellungsregal: Statt des bisherigen Seitenschattens gilt der Buchschatten mit Ecken für alle Lagen.
- Filter „Alle | Lese ich | Gelesen“ der Design-Vorschau sind feste Beispieltexte.

## Bitte prüfen (CEO)
1. Profil › App › „Buchschatten“: Regler bewegen, Wirkung in Bücherliste, Start, Buchdetails, Jahresziel-Regal und Bibliothek ansehen; „Auf Standard zurücksetzen“.
2. Profil › App › „Design“ › „Schriftart“: Great Vibes für Überschriften wählen, besonders die kleinen Label-Titel (Großbuchstaben) ansehen.
3. „Design“ › „Farben“: alle elf Paletten durchschalten, Vorschau und Leiste bleiben oben stehen.
4. Nach dem Update: bisherige Palette und Schrift unverändert.

## Offen
- Grobe Tests je REQ beim Abnehmen (Tester).
- Template-Tabellen in `claude/architektur-und-prozess.md` (Projekt) an den neuen Stand angleichen.
