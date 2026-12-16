# Review 0.17.2

Stand 2026-12-16 · Branch `fix/0.17.2`

## Ergebnis
- CI `verify` (volle Suite) grün, `update-test` grün. `android-build` scheiterte zweimal an Maven Central (HTTP 429 „Too Many Requests“), kein Codefehler; wird wiederholt.
- REQ-161, 162, 163 auf „Implementiert“. Testbericht: `testbericht-0.17.2.md` (Gegenprobe 5/5 erkannt).
- Prototyp: „Blätterzeit 0.17.2 Prototyp (Entwurf)“.

## Umgesetzt
| Nr | REQ | Inhalt |
|---|---|---|
| 1 | REQ-158 | Great Vibes ca. 1,7-fach (bisher 1,3) |
| 2 | REQ-159 | Design-Vorschau mit einem Buch |
| 3 | REQ-161 | „Bei Thalia ansehen“ (Cover, Buchrücken, Schnitt in den Buchdetails; Reiter „Foto“ in der Bibliothek); öffnet `thalia.de/suche` im Browser des Systems (@capacitor/browser) |
| 4 | REQ-162 | Sammelbibliothek „Alle Bücher“: alle Bücher, neue unten rechts mit Rücken vorn, nicht löschbar; vorhandene gleichnamige Bibliothek wird übernommen, ohne umzuräumen |
| 5 | REQ-163 | Reiter „Farbe“: Buchfarbe überall für Flächen ohne Foto, Standard folgt dem Design, Farbfeld + Farbton-Regenbogen + Hex, 4 Lieblingsplätze |

## Auslegungen (zur Kenntnis)
- Bei Neuinstallation gibt es statt „Meine Bibliothek“ nur noch „Alle Bücher“.
- Ohne gemerkte Wahl öffnet der Reiter „Bibliothek“ die erste normale Bibliothek (A–Z); die Sammelbibliothek nur, wenn es keine andere gibt.
- Bestand wird nach Eintragungsdatum eingeräumt; Bücher ohne Datum zuerst.
- Thalia-Adresse: `https://www.thalia.de/suche?sq=<ISBN oder Titel Autor>`.
- Lieblingsplätze werden sofort gespeichert, die Buchfarbe erst mit „Fertig“.

## Bitte prüfen (APK, CEO)
1. Deine Bibliothek „Alle Bücher“ (33 Bücher): Anordnung unverändert, fehlende Bücher unten rechts ergänzt; „Liste löschen“ fehlt.
2. „Bei Thalia ansehen“ öffnet den Browser; Bild speichern und über „Aus Galerie auswählen“ übernehmen.
3. Reiter „Farbe“: Farbe wählen, Lieblingsplätze, „Standard“; Farbe in anderen Bibliotheken, Jahresziel-Regal und 3D-Ansicht.
4. Great Vibes größer, Design-Vorschau mit einem Buch.
