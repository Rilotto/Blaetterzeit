# Review 0.17.3

Stand 2026-12-16 · Branch `fix/0.17.3` (baut auf `fix/0.17.2` auf)

## Ergebnis
- CI auf 139db1d komplett grün (verify mit voller Suite, android-build, update-test).
- REQ-164 auf „Implementiert“. Testbericht `testbericht-0.17.3.md`: 32/32, Gegenprobe 4/4 erkannt.
- Kein Prototyp (CEO-Wunsch).

## Umgesetzt
- REQ-164: Filtersymbol im Bereich „Bewertung“ öffnet das Blatt „Bewertungskriterien“: Haken zum Ein-/Ausblenden, Griff ≡ zum Sortieren, „Sterne“ fest oben. Pro Buch gespeichert; Werte ausgeblendeter Kriterien bleiben erhalten. Übernommen mit „Speichern“, „✕“ (auch Zurück, Herunterziehen, Tippen außerhalb) verwirft.
- REQ-044: Folge-Mini (AK-2, AK-4). Version 0.17.3.

## Bitte prüfen (APK)
- Sortieren per Finger im Blatt, „Sterne“ bleibt oben; Speichern/✕; ausgeblendetes Kriterium mit Wert wieder einblenden.
