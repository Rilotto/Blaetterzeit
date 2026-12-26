# Review 0.18.8 (Sprint 18, Teil H: Figuren & Orte)

Stand 2026-12-26 · Branch `sprint-18/teil-h`

## Ergebnis
- REQ-190 bis REQ-197 auf „Implementiert“. Folgeänderungen REQ-043, 066, 105, 113, 122, 125, 127, 128, 157. Testbericht `testbericht-0.18.8.md`.
- Vom Tester gefundener Datenverlust (abgebrochenes Löschen des einzigen Buches einer Saga) behoben, dazu vier kleinere Punkte (Commit 4212db0). Abgesichert durch einen Unit-Test, der den Ablauf an jedem Schreibzugriff abbricht.
- Im Browser durchgespielt (390 px): Bild mit Ausschnitt, Figuren, gegenseitige Beziehung, Neuladen, Lieblingsfigur, Großansicht. Stile zusätzlich mit und ohne Bild, Ort, Szene, Nachtwald, 320 px.
- Kein Prototyp, keine APK (nicht angefordert).

## Auslegungen
- „Sichern“ steht fest am unteren Blattrand. „Alten Stand überschreiben“ behält das alte „Seit“ und gilt damit auch in früheren Bänden.
- Ohne Bandnummer gibt es keine Reihenfolge, dann ist alles sichtbar und trägt den Buchtitel.
- Reisetagebuch: zweites Polaroid zeigt die erste Beziehung mit Bild, sonst das nächste eigene Bild. Bildunterschriften entstehen aus Name und Band.
- Ein aus der Saga genommenes Buch zeigt deren Karten nicht mehr; sie bleiben bei der Saga.
- „Ausschnitt ändern“ beginnt mittig. Rollenverzierung und gedämpftes Bild für Verstorbene sind nicht enthalten.

## Bitte prüfen (APK)
- Kamera im Figurenblatt, Zoom mit zwei Fingern, Android-Zurück, Flüssigkeit des Schimmers.

## Offen
- Freigabe der Texte im Update-Fenster (0.18.8) durch den CEO.
- Sind alle Bücher einer Saga und danach die Saga gelöscht, bleiben ihre Karten gespeichert, sind aber nicht mehr erreichbar.
