# Review 0.18.5 (Sprint 18, Teil E)

Stand 2026-12-25 · Branch `sprint-18/teil-e`

## Ergebnis
- REQ-178 bis REQ-180 auf „Implementiert“, Folgeänderungen REQ-006, 007, 036, 039, 066, 113, 122, 128, 157. Testbericht `testbericht-0.18.5.md`: keine Fehler in der App gefunden.
- Erster CI-Lauf (ff4326a) rot: zwei veraltete Tests und das Skript des Update-Tests, das `aenderungen.ts` direkt lädt. Behoben; die Datei bleibt ohne Imports, ein Unit-Test sichert das ab.
- Im Browser durchgespielt (Pergament, 412 und 340 px): Sortieren, Ausblenden, Verwerfen, Speichern, Neustart, Wunschliste leer und gefüllt, beide Sortierungen, „Alle ansehen“ und Zurück, Pillen sortieren, „Für dich“ an letzter Stelle vollständig sichtbar, Ziehen über die höhere Zeile „Wunschliste“.
- Kein Prototyp, keine APK (nicht angefordert).

## Auslegungen
- „Alle ansehen“ auf der Startseite öffnet den Reiter „Bücher“ mit aktiver Pille „Wunschliste“. Zurück führt zur Startseite, solange dort keine andere Pille angetippt wurde.
- Der Sortierknopf der Übersicht „Wunschliste“ schaltet die Sortierung um und speichert sofort.
- Pillen-Reihenfolge gilt wie die Abschnitte sofort beim Ziehen.

## Bitte prüfen (APK)
- Ziehen am Griff mit dem Finger, Android-Zurück aus der Wunschliste.

## Offen
- Freigabe der Texte im Update-Fenster (0.18.5) durch den CEO.
- `startbereiche.ts` bezieht einen Namen aus `src/buecher/`; beim Bingo-Bereich im Blick behalten.
- `BlattBewertungskriterien` hat noch eine eigene Kopie der Zieh-Logik.
