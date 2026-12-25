# Review 0.18.7 (Sprint 18, Teil G: Bücher filtern, Speicherwarnung)

Stand 2026-12-25 · Branch `sprint-18/teil-g`

## Ergebnis
- REQ-187 bis REQ-189 auf „Implementiert“. Folgeänderungen REQ-020, 034, 036, 038, 111, 113, 179. Testbericht `testbericht-0.18.7.md`, Nachtest bestanden.
- Nach dem ersten Test ergänzt: Lesetest beim Öffnen, alle Migrationen nach einem Abbruch wiederholbar, Hinweis bei langem Laden, defekte Bilder einzeln abgefangen.
- Im Browser durchgespielt (412 px, Pergament und Nachtwald; vor den Ergänzungen): Filter wählen, zählen, übernehmen, verwerfen, zurücksetzen, kein Treffer, Reiterwechsel, Buch öffnen. Speicherwarnung mit künstlichem Fehler, auch 340 px.
- Verdacht „SQLCipher löscht eine beschädigte Datenbank“ im Quelltext von v4.17.0 geprüft und widerlegt. Am Gerät nicht getestet.
- Kein Prototyp, keine APK (nicht angefordert).

## Auslegungen
- Hinweis „n davon ohne Angabe zu Inhaltswarnungen“ direkt unter der Buchanzahl (dem CEO mitgeteilt).
- Der Trichter erscheint in „Alle“, „Noch zu lesen“, „Gerade am Lesen“ und „Wunschliste“, nicht in Sagas, Sammlungen und „Gelesen <Jahr>“.
- Hinweistext beim langen Laden: „Einen Moment, deine Bücher werden vorbereitet …“.
- Ein umbenanntes Genre bleibt unter altem Namen als aktiver Filter stehen, bis man ihn entfernt.

## Bitte prüfen (APK)
- Startgeschwindigkeit, Filterblatt mit Tastatur bei „Seitenzahl“, Android-Zurück.

## Offen
- Freigabe der Texte im Update-Fenster (0.18.7) durch den CEO.
- Fehlt ein Buch wegen einer ungültigen Zeile, verliert es beim Öffnen der Bibliothek seinen Regalplatz; Buch und Listen bleiben.
- `docs/traceability.md` ist seit längerem nicht neu erzeugt (volle Suite lokal zu lang); der Trace-Check läuft in der CI.
