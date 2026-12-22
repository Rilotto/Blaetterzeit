# Review 0.18.2 (Sprint 18, Teil B)

Stand 2026-12-22 · Branch `sprint-18/teil-b`

## Ergebnis
- REQ-168 (Rückseite) und REQ-169 (Ausgangsbilder) auf „Implementiert“. Testbericht `testbericht-0.18.2.md`, Gegenprobe 4/4 erkannt.
- Fehler 1 aus dem Testbericht (laufender Neuzuschnitt überschreibt eine neuere Bildänderung) ist behoben: gemeinsame Warteschlange je Buch (`src/buchdetails/bildWarteschlange.ts`). Die vier dafür geschriebenen Tests sind unverändert grün.
- Sichtprüfung im Browser anhand von Bildschirmfotos: Cover, Umdrehen, leere Rückseite, Auswahlmenü, Foto, 3D-Rückseite. Danach wurde der inaktive Punkt der Seitenanzeige kräftiger gefärbt (ohne neues Bildschirmfoto).
- Kein Prototyp, keine APK (nicht angefordert).

## Bekannte Punkte
- Wird ein Buch geöffnet, während ein Neuzuschnitt aus einer anderen Ansicht läuft, zeigt es bis zum nächsten Öffnen das alte Bild. Gespeichert ist das richtige.
- Ist der Gerätespeicher voll, bleibt das alte Bild ohne Meldung stehen (schon vorher so).
- Migration 21 und das Wischen sind noch nicht auf einem Android-Gerät geprüft.

## Bitte prüfen (APK)
- Update von einer älteren Version: Alle bisherigen Bilder sind noch da.
- Wischen über das Cover, Foto der Rückseite, 3D-Ansicht.
- Neues Foto, dann Maße ändern und zurückändern.

## Offen
- Freigabe der Texte im Update-Fenster (0.18.2) durch den CEO.
