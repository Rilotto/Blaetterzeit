# Testbericht Sprint 17 (0.17.0)

**Tester**, Stand 2026-12-09, Branch `sprint-17/optik`, Code bis 75148f4.
Tests: `tests/acceptance/REQ-157-buchschatten.test.tsx`, `REQ-158-schrift-ueberschriften-text.test.tsx`, `REQ-159-fenster-design-vorschau-hoehe.test.tsx`, `REQ-160-farbdesigns-sprint-17.test.tsx`.

## Ausführung
Lokal liefen nur die 4 Dateien (CLAUDE.md, Token sparen): `npx vitest run …` → **1 failed | 102 passed (103)**. Typecheck ohne Fehler in diesen Dateien. Die volle Suite läuft nur in der CI (`npm run verify`). Ihr Ergebnis ist hier nicht bewertet.

## Ergebnis je REQ/AK
| REQ | AKs | Ergebnis |
|---|---|---|
| REQ-157 | AK-1 bis AK-7, AK-9 | bestanden |
| REQ-157 | AK-8 | **nicht bestanden** (F1). Bücher, Start, Buchdetails, Regal in 4 Lagen, Jahresziel-Regal und 3D sind grün |
| REQ-158 | AK-1 bis AK-10 | bestanden |
| REQ-159 | AK-1 bis AK-7 | bestanden |
| REQ-160 | AK-1 bis AK-7 | bestanden |

## Fehler
**F1 (REQ-157 AK-8, Auslegung Feuilleton): Blatt „Bücher auswählen“ verliert im Feuilleton den Buchschatten der Cover-Bilder.**
- **Ursache:** `src/listen/BlattBuecherWaehlen.tsx:128`. Das `<img>` mit Cover trägt `stilRolle('cover')`. Regel F5 setzt deshalb `box-shadow: none` und `border-radius: 0 !important`.
- **Schritte:** Stil „Feuilleton“ wählen, Buchschatten auf „Schatten“ rechts stellen, Liste öffnen, „Bücher auswählen“ öffnen.
- **Erwartet:** Bücher mit Bild zeigen Schatten C. Laut REQ bleiben nur Cover-Platzhalter ohne Schatten.
- **Tatsächlich:** kein Schatten.
- **Test:** `[REQ-157/AK-8] Stil „Feuilleton“ …`
- **Hinweis:** Die Rolle stand dort schon vor Sprint 17. Sie widerspricht aber REQ-157.

## Review des Diffs (7513324..HEAD, src)
- **Migration Schrift:** `schriftAusAlterWahl` liefert Fraunces nur bei altem Wert „fraunces“, sonst Systemschrift. Eine neue Wahl je Bereich hat Vorrang. Das ist korrekt.
- **Migration Farbdesign:** Die Kennungen `klassisch`, `salbei` und `nachtlektuere` bleiben bestehen und werden nur umbenannt (Pergament, Salbeigarten, Nachtwald). Gespeicherte Werte gelten damit unverändert. Das ist korrekt.
- **Schatten-Standard:** Er liegt bei Stellung 25 mit `0 2px 6px` und 25 %, also dem heutigen Wert, und 6 px Ecken bei 112 px, proportional. Dunkle Designs bekommen `#000000`. Das ist korrekt.
- **Fensterhöhe:** feste 75 %. Kopf, Vorschau und Leiste liegen außerhalb von `[data-design-inhalt]`. Das ist korrekt.
- **Suchfenster:** Es nutzt `buchForm(112)`. Das ist nur per Review geprüft, nicht per Test, weil das Öffnen der Online-Suche im Test aufwendig ist.

## Gegenprobe
4 eingebaute Fehler, alle 4 erkannt:
- Schrift-Migration: aus „nie gewählt“ wird Fraunces. 5 Tests rot.
- Farbdesign-Migration: salbei und nachtlektuere gehen verloren. 4 Tests rot.
- Standard: Papier mit 4 px statt dem heutigen Schatten. 6 Tests rot.
- Buchschatten wird nicht gespeichert. 1 Test rot.

## Risiken
- jsdom rechnet weder Layout noch Pixel. Wie Schatten und Schriften optisch wirken, prüft der CEO im Prototyp.

## Empfehlung
- REQ-158, REQ-159 und REQ-160 sind aus meiner Sicht freigabefähig, sobald die CI grün ist.
- REQ-157 ist erst freigabefähig, wenn F1 behoben ist.
