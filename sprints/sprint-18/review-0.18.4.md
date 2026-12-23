# Review 0.18.4 (Sprint 18, Teil D)

Stand 2026-12-23 · Branch `sprint-18/teil-d`

## Ergebnis
- REQ-175 bis REQ-177 auf „Implementiert“, Folgeänderungen REQ-062, 072, 076, 113, 116, 117, 130, 163, 168. Testbericht `testbericht-0.18.4.md`: keine schweren oder mittleren Fehler.
- CI für 9905f6a grün (verify, android-build, update-test).
- Sichtprüfung im Browser: Notizbuch, Blatt, Rückseite kurz/mittel/gekürzt, 3D-Rückseite (Pergament), Rückseite in Nachtwald. Entspricht den Konzeptbildern.
- Nicht geprüft: echte Antworten der Online-Dienste (in der Arbeitsumgebung gesperrt), Hardcover in 3D, Android-Gerät.
- Kein Prototyp, keine APK (nicht angefordert).

## Auslegungen
- Beim Scan höchstens drei Google-Einzelabrufe; bei „Online suchen“ höchstens 6 Sekunden Wartezeit, bis dahin Eingetroffenes wird übernommen.
- Die 3D-Rückseite mit Text hat die Farbe der leeren Felder, nicht die Buchfarbe.
- Ein Reiterwechsel klappt „Worum geht es?“ und „Klappentext“ wieder ein.
- Hinnehmbar (geringer Befund): Der Scan kann im ungünstigsten Fall rund 6 Sekunden länger dauern als bisher.

## Bitte prüfen (APK)
- Neues Buch per Scan und über „Online suchen“: Format, Maße, „Worum geht es?“ mit Absätzen.
- Rückseitentext auf dem Handy lesbar, auch mit vergrößerter Geräteschrift.
- Textblatt mit eingeblendeter Tastatur.

## Offen
- Freigabe der Texte im Update-Fenster (0.18.4) durch den CEO.
