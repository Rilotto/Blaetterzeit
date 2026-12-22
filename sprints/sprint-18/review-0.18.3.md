# Review 0.18.3 (Sprint 18, Teil C)

Stand 2026-12-22 · Branch `sprint-18/teil-c`

## Ergebnis
- REQ-170 bis REQ-174 auf „Implementiert“, Folgeänderungen REQ-051 bis 053, vier Kleinigkeiten (REQ-013, 064, 154, 168) erledigt. Testbericht `testbericht-0.18.3.md`; beide gemeldeten Fehler behoben.
- Sichtprüfung im Browser (Pergament, Nachtwald) entspricht den Konzeptbildern. Endstand im Browser durchgespielt: Trope mit neuem Abschnitt anlegen, umbenennen und löschen über zwei Bücher, „Keine Warnungen“, jeweils nach Neuladen, ohne Fehler.
- Kein Prototyp, keine APK (nicht angefordert).

## Auslegungen des Entwicklers
- Android-Zurück schließt app-weit nur noch das oberste Fenster.
- Beim Zurückgehen aus den Buchdetails bleibt die Scrollposition der Liste erhalten.
- Speicherfehler beim Umbenennen/Löschen: alles wird zurückgesetzt, Hinweis „Konnte nicht gespeichert/gelöscht werden“.
- Schreibweisen werden angeglichen („Found Family“ → „Found family“), sobald beim Buch gesichert wird.
- Fehlerfarbe in dunklen Paletten `#F2685E`.

## Bitte prüfen (APK)
- Suchfeld und „Neuer Trope“ mit eingeblendeter Tastatur.
- Android-Zurück bei übereinanderliegenden Fenstern.

## Offen
- Freigabe der Texte im Update-Fenster (0.18.3) durch den CEO.
