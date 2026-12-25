# Review 0.18.6 (Sprint 18, Teil F: Jahresbingo)

Stand 2026-12-25 · Branch `sprint-18/teil-f`

## Ergebnis
- REQ-181 bis REQ-186 auf „Implementiert“, Folgeänderungen REQ-178 und REQ-113. Testbericht `testbericht-0.18.6.md`.
- Der Tester fand einen seltenen Datenverlust (Ladefehler → laufende Karte überschreibbar) und vier kleinere Punkte. Alle behoben und nachgetestet; der Schutz sitzt zusätzlich im Repository und ist im Vertragstest abgesichert.
- Im Browser durchgespielt (412 px, Pergament und Nachtwald, vor den Korrekturen): anlegen, würfeln, mischen, starten, Felder füllen, „Ändern“ und Zurück, Reihe und volle Karte feiern, Liste, Startseite kompakt und groß, Dezember, Neujahr, vergangene Jahre.
- Kein Prototyp, keine APK (nicht angefordert).

## Auslegungen
- Beim Verkleinern rücken ausgefüllte Felder nach; Rückfrage, wenn welche verloren gehen.
- Ein Feld bleibt geschafft, wenn das Buch gelöscht wird.
- In vergangenen Jahren lässt sich weiter nachtragen. Nie gestartete Entwürfe alter Jahre löscht die App.
- „Geschafft am“ ändert „Beendet am“ nicht. „Nicht geschafft“ wirkt ohne Rückfrage.
- Vergangene Karten sind nicht löschbar.
- „Deine Bingos“ steht in der Ansicht „Groß“ auch auf der Startseite.
- In Bingofeldern werden Wörter erst getrennt, wenn die Schrift sonst unter 8 px fiele (Abweichung von REQ-111).

## Bitte prüfen (APK)
- Animation flüssig, Datumsauswahl deutsch, Sticker und Bild aus der Galerie, Ziehen mit dem Finger, Emoji-Tastatur, Android-Zurück.

## Offen
- Freigabe der Texte im Update-Fenster (0.18.6) durch den CEO. Herkunft des Sterns ungeklärt.
- Lässt sich der Speicher gar nicht öffnen, arbeitet die ganze App wie bisher nur im Arbeitsspeicher (Befund 6). Das betrifft alle Daten, nicht nur das Bingo, und wird deshalb getrennt behandelt.
- Eine beschädigte Karte sperrt ihr Jahr dauerhaft (Befund 7). Mit „Bewegungen reduzieren“ kann der Stempel vor einem Speicherfehler kurz aufblitzen (Befund 8).
