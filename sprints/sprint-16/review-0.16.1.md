# Review 0.16.1 (Nacharbeit Sprint 16)

Stand 2026-12-08 · Branch `fix/0.16.1`

## Ergebnis
- CI für `fix/0.16.1` ist grün: verify, android-build und update-test (Update der installierten App inkl. Migration 18).
- Die volle Suite lokal ist grün: 341 Testdateien, 4549 Tests. `trace:write` ist OK.
- REQ-149 bis REQ-156 stehen auf „Implementiert“. Grobe Tests folgen bei der Abnahme.
- Testbericht: `testbericht-0.16.1.md`. Die Gegenproben haben alle eingebauten Fehler erkannt, in Paket A 4/4 und in Paket D 5/5.

## Umgesetzt (12 Feedback-Punkte)
| Nr. | Punkt | REQ |
|---|---|---|
| 1 | Kopfschrift hell/dunkel im Fenster „Aussehen“, Standard dunkel | REQ-151 |
| 2 | „Für dich“-Reihenfolge mit Griff ≡ und Ziehen | REQ-155 |
| 3 | „Gelesen am“ mit Monatskalender, Seiten nachtragen | REQ-149 |
| 4 | Abstände der Rating-Icons, Texte ohne Umbruch | REQ-112/099 angepasst |
| 5 | Bandnummer mit Komma | REQ-150 |
| 6 | Regalbrett des Jahresziels nicht breiter als die Kachel | REQ-124 |
| 7 | „Gerade am Lesen“ Variante B | REQ-096 angepasst |
| 8 | Fenster halten die Samsung-Navigationsleiste frei | REQ-131 AK-10 |
| 9 | Bibliothek im klassischen Blätterzeit-Stil, Werkzeugleiste als Karte | REQ-154 |
| 10 | „Alle drin/Alle raus“ je Filter | REQ-152 |
| 11 | Brett „Ohne Halterung“ | REQ-153 |
| 12 | Autor als Vor- und Nachname, Profilzeile „Autorennamen“ | REQ-156 |

## Auslegungen (zur Kenntnis)
- Während das Fenster „Aussehen“ offen ist, ist die Werkzeugleiste ausgeblendet. Danach ist „Verschieben“ aktiv.
- Im Editor-Kopf gibt es kein Pfeilchen.
- Online-Treffer übernehmen nur den ersten Autor. Angaben wie „Hg.“ oder „X und Y“ gelten als unklar.
- Die Suche findet auch „Nachname, Vorname“ und Kombinationen aus Titel und Autor.

## Offene Punkte
- Bücher mit nur einem Vornamen stehen bei „Nach Autor“ ganz hinten. Der REQ regelt diesen Fall nicht.
- Nur auf dem Gerät zu prüfen sind:
  - runde Kreise im Kalender
  - Ziehen bei „Für dich“
  - Höhe der Werkzeugleiste
  - Tippflächen der Rating-Icons
- Nachtrag auf einen Tag mit einer späteren Sitzung: Die Tagesseiten können sich dadurch verschieben.
- Aus `claude/todo.md`: Sichern/✕ im Editor auf dem Gerät prüfen.
