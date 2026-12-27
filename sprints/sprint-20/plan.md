# Sprint 20 – Version 0.20 (Sammelliste)

CEO, 2026-12-27: „Alles, was jetzt noch bei der 0.18. offen ist, soll in 0.20. verschoben werden.“ Alle Teile 0.18.1 bis 0.18.8 sind umgesetzt und gemergt. Offen geblieben ist laut den Reviews und Testberichten im Repo:

## Wunsch des CEO
- Dynamische Beziehungskarte zwischen den Figuren (REQ-193, `docs/todo.md`). Datenmodell ist vorbereitet. Braucht zuerst die Vision des CEO.

## Bekannte kleine Fehler
- Ist der Gerätespeicher voll, bleibt beim Bildwechsel das alte Bild ohne Meldung stehen (0.18.2).
- Wird ein Buch geöffnet, während sein Bild noch neu zugeschnitten wird, zeigt es bis zum nächsten Öffnen das alte Bild (0.18.2).
- Eine beschädigte Bingokarte sperrt ihr Jahr dauerhaft (0.18.6, Befund 7).
- Mit „Bewegungen reduzieren“ kann der Bingo-Stempel vor einem Speicherfehler kurz aufblitzen (0.18.6, Befund 8).
- Fehlt ein Buch wegen einer ungültigen Zeile, verliert es beim Öffnen der Bibliothek seinen Regalplatz (0.18.7).
- Sind alle Bücher einer Saga und danach die Saga gelöscht, bleiben ihre Charakterkarten unerreichbar gespeichert (0.18.8).

## Entscheidungen und Prüfungen des CEO
- Freigabe der Texte im Update-Fenster 0.18.2 bis 0.18.8.
- Herkunft des Bingo-Sterns klären (0.18.6).
- Geräteprüfungen aus den Abschnitten „Bitte prüfen (APK)“ der Reviews 0.18.1 bis 0.18.8.

## Technik
- `BlattBewertungskriterien` nutzt noch eine eigene Kopie der Zieh-Logik (0.18.5).
- `startbereiche.ts` bezieht einen Namen aus `src/buecher/` (0.18.5).
- `docs/traceability.md` ist seit längerem nicht neu erzeugt (0.18.7).

Erledigt und deshalb nicht übernommen: Rückfall auf den Arbeitsspeicher, wenn sich der Speicher nicht öffnen lässt (0.18.6, Befund 6), behoben mit REQ-189 in 0.18.7.

Die Projektdoku `claude/sprint-18.md` liegt nicht im Repo und ist hier nicht berücksichtigt.
