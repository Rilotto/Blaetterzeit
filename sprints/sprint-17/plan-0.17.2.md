# Version 0.17.2 – Nacharbeit zu Sprint 17

**Basis:** `main` nach PR #23 (0.17.1). **Branch:** `fix/0.17.2`.
**Quelle:** Projekt-Dokument `claude/feedback-0.17.2.md` (CEO-Entscheidungen 2026-12-13 bis 2026-12-16). Umsetzung und Prototyp vom CEO am 2026-12-16 beauftragt.

| Nr | REQ | Inhalt | Weg |
|---|---|---|---|
| 1 | REQ-158 | Great Vibes ca. 1,7-fach statt 1,3-fach | Mini |
| 2 | REQ-159 | Design-Vorschau mit einem Buch | Mini |
| 3 | REQ-161 | „Bei Thalia ansehen“ (Cover, Rücken, Schnitt, Reiter „Foto“) | voll |
| 4 | REQ-162 | Sammelbibliothek „Alle Bücher“ (nicht löschbar; vorhandene gleichnamige wird übernommen) | voll |
| 5 | REQ-163 | Reiter „Farbe“: Buchfarbe überall, Farbwähler, 4 Lieblingsplätze, Standard folgt dem Design | voll |
| – | REQ-010, 014, 015, 076, 098, 131, 138 | Folge-Mini-Änderungen | Mini |

Version: 0.17.2 (package.json, REQ-113).

## Risiken
- Migration „Alle Bücher“ auf dem Handy des CEO (33 Bücher, eigene Anordnung) darf nichts umräumen.
- Buchfarbe muss an allen Stellen greifen, an denen bisher die Design-Farbe für Flächen ohne Foto gilt.
- Externer Browser aus Capacitor (Thalia-Link).
