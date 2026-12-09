# Sprint 17 – Optik (Version 0.17.0)

**Basis:** `main` nach PR #21 (0.16.1, abgenommen 2026-12-08). Kein Branch liegt vor `main`.
**Branch:** `sprint-17/optik`
**Planung mit dem CEO:** Projekt-Dokument `claude/sprint-17.md` (2026-12-08/09). Referenzbild Design-Fenster: „Design-Fenster Sprint 17 v5.png“.
**REQs:** REQ-157 bis REQ-160, vom CEO am 2026-12-09 bestätigt (Status jetzt „In Umsetzung“), dazu Mini-Änderungen an REQ-003, 009, 065, 066, 067, 068, 069, 071, 102, 110, 122, 125, 128, 148.

## Sprintziel
Die App bekommt mehr Gestaltungsfreiheit: einstellbarer Buchschatten, getrennte Schriften für Überschriften und Text mit drei neuen Schriften, ein Design-Fenster mit fixierter Live-Vorschau und elf überarbeitete Farbdesigns.

## Umfang
| REQ | Inhalt | Weg |
|---|---|---|
| REQ-157 | Buchschatten: Profilzeile zwischen „Regalbretter“ und „Logo“, Regler „Schatten“ (Aus → heute → Papier → Schwebend) und „Ecken“ (0–12 px), Standard = heutiges Aussehen, überall außer 3D-Ansicht | voll |
| REQ-158 | Schrift getrennt für Überschriften/Text, neu Great Vibes (nur Überschriften), Work Sans, EB Garamond; Migration (Fraunces nur bei ausdrücklicher Wahl, sonst System) | voll |
| REQ-159 | Design-Fenster: fixierte Listen-Vorschau (2 Bücher) + fixierte Leiste „Farben \| Schriftart \| Stil“, Unterleiste „Überschriften \| Text“, feste Höhe 75 % | voll |
| REQ-160 | Farbdesigns: Klassisch→Pergament, Salbei→Salbeigarten (neue Werte), Nachtlektüre→Nachtwald, neu Teerose, Rauchquarz, Elfenbein, Gothic Romance; Migration der Auswahl | voll |
| Mini | Folge-Anpassungen bestehender REQs (Namen, Reihenfolge Karte „App“, Schrift-Standard, Mini-Buchkarte entfällt) | Mini |

## Risiken
- Viele Alttests nennen alte Namen („Klassisch“, „Salbei“, „Nachtlektüre“), Fraunces als Standard oder die Mini-Buchkarte → vor dem Commit per grep suchen und anpassen.
- Schriften lokal einbinden (APK-Größe, Lizenz OFL im Repo ablegen).
- Buchschatten muss an allen Cover-Stellen zentral greifen (coverFlaeche, Regal, Suchfenster, Bibliothek).
