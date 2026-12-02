# Testbericht Sprint 16, Teil A (REQ-131 bis REQ-139, Anpassung REQ-097 AK-7)

Tester, 2026-12-01, Branch `sprint-16/bibliothek-teil-a` (nicht committet).

## Ergebnis kurz

**Nicht freigabefähig.** Alle AKs der REQ-131 bis REQ-139 sind durch Tests abgedeckt und bis auf REQ-135 AK-3 (Rahmen versetzt zum Finger) grün. Die Gesamtsuite hat aber 6 Regressionen in freigegebenen bzw. abgenommenen Regeln (REQ-003, REQ-065, REQ-111), alle verursacht durch `src/bibliothek/*`.

## Neue Akzeptanztests (tests/acceptance/)

| REQ | Datei | Tests | Ergebnis |
|---|---|---|---|
| REQ-131 | REQ-131-ausstellungsregal-grundgeruest.test.tsx | 17 | alle AK grün |
| REQ-132 | REQ-132-bibliothek-liste-und-regal.test.tsx | 12 | alle AK grün |
| REQ-133 | REQ-133-bibliothek-normale-ansicht.test.tsx | 22 | alle AK grün |
| REQ-134 | REQ-134-editor-modus-grundlagen.test.tsx | 28 | alle AK grün |
| REQ-135 | REQ-135-editor-auswaehlen-greifen-ziehen.test.tsx | 17 | **AK-3 rot** (F1), sonst grün |
| REQ-136 | REQ-136-platzregeln-und-hinweise.test.tsx | 13 | alle AK grün |
| REQ-137 | REQ-137-buecherauswahl-automatisch-platzieren.test.tsx | 18 | alle AK grün |
| REQ-138 | REQ-138-bearbeitungsleiste-grundversion.test.tsx | 13 | alle AK grün |
| REQ-139 | REQ-139-bretter-grundversion.test.tsx | 12 | alle AK grün |

Die Zahlen nennen die `it`-Aufrufe, `it.each` erzeugt zusätzliche Fälle. Speicherung läuft über die Repositories der App mit fake-indexeddb. „Neustart“ heißt: Module neu laden. Die Lage der Bretter ist über `getBoundingClientRect` gemockt.

Grenzfälle in der Kernlogik:
- Platzregeln: Rand links und rechts, Höhengrenze genau bzw. 0,5 cm darüber, Luftspalt bei 12 cm, Berühren 4,4 cm gegenüber 4,5 cm.
- Ausweichen: Kette bis genau ans Brettende, 1 cm mehr wird abgelehnt, Nachbar mit gleicher Mitte.
- Automatisches Platzieren: Lücke links, neues Brett, Reihenfolge des Anhakens.
- Mindestabstand: 23,5/27/27,01/13,5/13,6 cm.
- Entwurf: Neustart mitten im Editor ohne „Fertig“, Zurück an den Ausgangsplatz bzw. 0,5 cm daneben.

## Angepasste Alttests
- `REQ-097-…test.tsx` AK-7: auf das neue AK umgeschrieben (Listenübersicht aus den Buchdetails; der Menüpunkt zeigt das Regal). Der alte Test „Zielansicht ohne Bibliotheken“ ist ersetzt.
- `REQ-002-hauptnavigation.test.tsx`: Kommentar (Z. 711–716), Zielansicht „Bibliothek“ ist jetzt REQ-131.
- `REQ-098-geoeffnete-liste.test.tsx`: Kommentar (Z. 211).
- Weitere Tests mit dem Menüpunkt „Bibliothek“ als Ziel gibt es nicht. REQ-095/096/098/099/100 binden `BibliothekAnsicht` direkt als Listenübersicht ein, das gilt weiterhin.

## Vollständige Suite
`npm test` dauert länger als 10 Minuten und brach im Vordergrund ab. Deshalb lief die Suite in vier Teilen (`npx vitest run …`):
- unit/contract/grob/regression: 921 Tests, davon 1 rot
- acceptance in drei Teilen: 1177 Tests (3 rot), 935 Tests (1 rot), 922 Tests (2 rot)

Insgesamt **3955 Tests, 7 rot**. Typecheck (`tsc -b`) und Lint der Testdateien sind grün.

## Fehler

**F1 (REQ-135 AK-3, Abweichung)** – Der Rahmen ist nicht „versetzt zum Finger“, das gegriffene Buch verdeckt ihn.
- Datei: `src/bibliothek/BibliothekRegal.tsx`, `zielBerechnen` und Position von `data-gegriffen`.
- Ursache: Als Zielbrett gilt das Fach unter dem Finger, und das Buch wird mittig auf den Finger gezeichnet.
- Messwert: Buch 22 cm, Finger mittig im Fach 1. Das Buch reicht von y 123,6 bis 253,4, der Rahmen von y 147,2 bis 277. Damit ist der Rahmen zu etwa 80 % verdeckt.
- Zur bekannten Abweichung: Dass das Zielbrett unter dem Finger liegt, entspricht dem REQ-Text („auf dessen Fach … der Finger zeigt“). Zusammen mit „Buch liegt unter dem Finger“ kann dann aber „verdeckt den Rahmen nicht“ nicht erfüllt sein.
- Entscheidung nötig (Anforderungsmanager/CEO): das Buch versetzt zum Finger zeichnen, das Fach oberhalb des Fingers nehmen (wie im Prototyp) oder das AK anpassen.

**F2 (Regression REQ-003 AK-2)** – In `src/bibliothek/BibliothekRegal.tsx`, `Bearbeitungsleiste.tsx`, `Buecherauswahl.tsx` und `RegalBuchFlaeche.tsx` steht die Schrift als Literal `'Fraunces Variable', Fraunces, Georgia, serif` und als Inline-Style. Erlaubt ist das nur zentral in `src/theme/`. 3 Tests sind rot.

**F3 (Regression REQ-065 AK-4)** – Eigene Schriftgrößen außerhalb der zentralen Stufen, z. B. `fontSize: 12.5`, `11.5`, `22`, `15`, `16` in `src/bibliothek/*`. 1 Test ist rot.

**F4 (Regression REQ-111 AK-3)** – Verbotene Umbruchregel `overflowWrap: 'anywhere'` in `src/bibliothek/RegalBuchFlaeche.tsx`. Je 1 Test in acceptance und unit ist rot.

## Rückfragen an Anforderungsmanager
- **R1:** REQ-097 AK-7 und REQ-132 AK-1 setzen voraus, dass „Alpha“ in keiner Bibliothek ist, und der Nutzer tippt dann „In Bibliotheken“ an. Nach REQ-095 gibt es diese Zeile aber nur, wenn das Buch schon in einer Bibliothek ist, sonst erscheint die Pille. Die Tests lösen das so: „Alpha“ steht zusätzlich in „Büro“. REQ-132 AK-1 ist außerdem über die Pille (REQ-096) getestet. Bitte die Texte bereinigen.
- **R2:** REQ-131 AK-6 verlangt, dass das Hintergrundbild nicht zu sehen ist. In jsdom ist nur der Aufbau prüfbar: Die Wand liegt absolut und flächig über dem ganzen Reiter. Ob wirklich kein Bild durchscheint, z. B. unter der Navigation, muss der CEO in der APK prüfen.

## Code-Review (sonstige Hinweise, kein Fehler)
- Speichern geschieht nur in `fertig()`. Verwerfen und die Rückfrage bei der Hauptnavigation laufen über einen Wächter in `App.tsx`. Die Kopplung Liste/Regal ist an Listenübersicht, Blatt, geöffneter Liste, „Liste löschen“ und „Buch löschen“ eingebaut.
- „Bücher hinzufügen“ ist nur sichtbar, solange kein Buch ausgewählt ist, weil dann die Bearbeitungsleiste an dieser Stelle steht. Das ist vertretbar.

## Gegenprobe
5/5 eingebaute Fehler erkannt:
- Luftspalt ohne Minimum: REQ-136 AK-3/6
- Ausweichen ohne Kette: REQ-135 AK-4
- Entwurf sofort speichern: REQ-134 AK-4/6/8
- Auto-Platzieren oben statt unten: REQ-137 AK-4/5
- „Fertig“ ohne Herausnehmen aus der Liste: REQ-137 AK-8, REQ-138 AK-6

## Empfehlung
Nicht freigabefähig. F2 bis F4 muss der Entwickler beheben (Schrift und Größen aus `src/theme`, keine verbotene Umbruchregel). Zu F1 und R1 müssen Anforderungsmanager bzw. CEO entscheiden. Danach ist ein erneuter Volllauf nötig.

## Nachtest 2026-12-01 (geänderte AKs, Fixes F1–F4)
- **Angepasste Tests:** REQ-135 AK-2/AK-3/AK-8 (Zielpunkt 64 dp über dem Finger, Buch mittig unter dem Finger, Grenzwert ±4 dp an der Fachgrenze, Konstante `ZIELPUNKT_VERSATZ_DP` = 64, AK-8 mit Finger im Fach 1 und Zielpunkt über dem Header-Brett), REQ-097 AK-7 („Büro“ angehakt, „Zuhause“ nicht), REQ-132 AK-1 (Pille und Blatt, dazu ein Negativfall). In REQ-134/136/137/138/139 setzt die Hilfsfunktion `fingerY` jetzt den Zielpunkt in die Fachmitte, der Finger liegt 64 dp darunter.
- **Lauf:** `npx vitest run tests/acceptance/REQ-13* REQ-097* REQ-003* REQ-065* REQ-111* tests/unit --reporter=dot` ergab 70/70 Dateien und 808/808 Tests grün. `tsc` und `oxlint` sind sauber. Die volle Suite (`npm run verify`) lief lokal nicht, sie bleibt Aufgabe der CI.
- **Ergebnis:** F1–F4 sind behoben, R1 ist durch die AK-Änderungen erledigt.
- **Offen (R3, an den Anforderungsmanager):** Im Anforderungssatz von REQ-135 steht, der Rahmen werde „vom gegriffenen Buch nicht verdeckt“. Das widerspricht „Buch mittig unter dem Finger“ mit 64 dp Versatz. Ein 22 cm hohes Buch ist etwa 130 dp hoch und überdeckt den Rahmen deshalb teilweise. Liegt das Zielfach im Fach des Fingers, ist der Rahmen nicht einmal nach oben versetzt, denn er steht auf dem Brett. Der Test prüft nur, was AK-3 verlangt: Liegt der Zielpunkt im Fach über dem Finger, ragt der Rahmen oben über das Buch hinaus. Der Satz sollte bereinigt werden.
- **Empfehlung:** Freigabefähig unter zwei Bedingungen: CI-Volllauf grün und R3 geklärt. R3 betrifft nur den Text, nicht das Verhalten.

## Teil B (REQ-140 bis REQ-144), 2026-12-01
Grundlage: REQ-Texte nach dem Stand der Mini-Änderungen des SM (REQ-142 AK-5 „Lineal verschiebt nichts“, REQ-132 „Entfernen außerhalb des Editors“). Beides steht jetzt im REQ-Text, ein Hinweis an den Anforderungsmanager ist nicht mehr nötig.

**Neue Tests** in `tests/acceptance/`, jeweils Logik (Fachfunktionen aus `@/bibliothek/logik`) und Oberfläche (data-Attribute, fake-indexeddb, Neustart):
- REQ-140: 36 Tests, davon 3 zur Auslegung SM (b). Abgedeckt sind AK-1 bis AK-9, Grenzwert Auflage (68 %, 75 %, 74,6 %), Höhengrenze 24,0/24,1, Brettrand, mitrutschende Bücher und Nachrutschen unmöglich. Dazu kommen 3 Tests zur Auslegung SM (b): `buchEntfernen` legt die Bücher auf die Unterlage, beim Öffnen wird seitlich nachgerutscht bzw. „nicht ausgestellt“, jeweils ohne Hinweis.
- REQ-141: 17 Tests, AK-1 bis AK-6. Dazu Ausweichrichtung nach der Mitte der Ausdehnung, Rand, Einzelbuch bei „Buch“ und „✕“ nach ↑.
- REQ-142: 15 Tests, AK-1 bis AK-7. Geprüft werden Pfeiltasten, die Grenze 0,1, Speichern sofort über `BookRepository`, „✕“ beim Taschenbuch, AK-5 in der neuen Fassung, wirkungslose Auswahl bei gesperrtem „Sichern“, aufliegende Bücher auf der neuen Oberkante und genau ein Zuschnitt mit 3,6 : 22,0.
- REQ-143: 18 Tests, AK-1 bis AK-6. Dazu mittelbar fixiert, Stapel mit fixiertem Buch, Ablegen auf ein fixiertes Buch und „✕“ nach Fixieren.
- REQ-144: 24 Tests, AK-1 bis AK-9. Dazu Vorrang von „gesperrt“, volles unterstes Brett, Tipp daneben beim Benennen und Bretteränderungen als Entwurf.
- **Angepasst:** REQ-138 AK-7. „Maße“ zeigt jetzt das Lineal und keinen Platzhalter mehr. Eine `grep`-Suche in `tests/` (inkl. `tests/grob/`) nach „kommt in Teil B“, „Teil B)“ und dem Platzhalter „masse“ fand keine weiteren Alttests. `tests/grob/` enthält noch keine Tests für REQ-13x.

**Lauf** (`--reporter=dot`):
- `npx vitest run tests/acceptance/REQ-14`: 5/5 Dateien, 110/110 Tests grün.
- `npx vitest run tests/acceptance/REQ-13 tests/unit`: 752 Tests, davon 751 grün. Rot war nur `tests/unit/automatischerZuschnitt.test.tsx` („Gegenstück: save gelingt“), einzeln zweimal grün. Das ist ein Timing-Flake unter Last (R4) und liegt außerhalb von Teil B.
- `tsc` und `oxlint` sind sauber. `npm run verify` (volle Suite) lief lokal nicht, das prüft die CI.

**Ergebnis je AK:** REQ-140 AK-1 bis AK-9, REQ-141 AK-1 bis AK-6, REQ-142 AK-1 bis AK-7, REQ-143 AK-1 bis AK-6 und REQ-144 AK-1 bis AK-9 sind bestanden.

**Gegenprobe:** 5 von 5 eingebauten Fehlern wurden erkannt (Auflage 70 %, kein seitliches Nachrutschen, Lineal speichert nicht sofort, fixiertes Buch weicht aus, Einfügen ohne Hochrücken).

**Fehler:** keine.

**Hinweise und Risiken:**
- **R4:** `automatischerZuschnitt.test.tsx` ist unter Last flackernd. Die CI beobachten.
- **R5 (Review `BibliothekRegal.tsx`, Laden):** Objekte, deren Buch nicht mehr in der Liste steht, filtert der Ladepfad heraus, ohne `liegtAuf` der Bücher darauf umzuhängen. Die verwaiste Referenz setzt diese Bücher auf y = 0. `regalBereinigen` überspringt sie, weil die Unterlage fehlt. Möglich sind dann Überschneidungen mit dem Buch darunter. Das tritt nur ein, wenn die Liste ohne `RegalRepository.buchEntfernen` geändert wurde, z. B. bei einem Abbruch zwischen den beiden Aufrufen. Die regulären Pfade rufen beides auf. Niedriges Risiko, Empfehlung an den Entwickler: im Filter dieselbe Umhängung wie `ohneBuch` verwenden.
- REQ-142 AK-3, „Zeile ‚Maße‘ in den Buchdetails“: geprüft sind die Werte im `BookRepository` nach dem Neustart, nicht die gerenderte Zeile der Buchdetails. Diese ist durch REQ-072 abgedeckt.

**Empfehlung:** Freigabefähig, sobald der CI-Volllauf grün ist.

## Teil C (REQ-145 bis REQ-148), 2026-12-02

**Neue Tests** in `tests/acceptance/`, jeweils Logik (`sortieren`, `einraeumen`, `zusammenschieben`, `einraeumenHinweis`, `neueBibliothekAusstatten`) und Oberfläche (data-Attribute, fake-indexeddb, Neustart):
- REQ-145: 44 Tests, AK-1 bis AK-15. Dazu: Nachname als letztes Wort, leerer Autor, erstes Genre, erste Saga nach A–Z, Bände ohne Nummer, Rückenfoto vor Cover, unbunt hell → dunkel, Lücke genau passend, Höhengrenze 27,0 genau, Überlauf über ein gesperrtes Brett hinweg, „Ein Brett“ ohne Überlauf auf andere Bretter, „Überrasch mich“ bei jedem Tipp neu.
- REQ-146: 15 Tests, AK-1 bis AK-6. Dazu: Reihenfolge bleibt trotz passender Lücke, Stapel mit fixiertem Buch bleibt, Stapel mit drei Büchern, keine Lücke ohne Hinweis.
- REQ-147: 15 Tests, AK-1 bis AK-10. Dazu: Zurück-Taste wie „✕“, verworfenes eigenes Bild wird nicht abgelegt, Grenzfall bestehende Bibliothek ohne gespeichertes Regal.
- REQ-148: 14 Tests, AK-1 bis AK-7. Dazu: ungültige gespeicherte Werte, Bücherziel ändert den Standard nicht, bestehende Bibliothek behält ihr Aussehen nach Standardwechsel, Zurück-Taste.
- **Angepasst:** REQ-125 AK-2/AK-3 (Zeile „Bibliothek“ zeigt „Helles Holz · Schlicht ›“ und öffnet das Fenster „Bibliothek“) und REQ-134 AK-3 (nur „Blatt“ ist Platzhalter, Funkeln und Palette nicht mehr). Eine `grep`-Suche in `tests/` (inkl. `tests/grob/`) nach „noch nicht umgesetzt“, `data-regalbretter-hinweis`, `data-platzhalter="werkzeug"` und `wertRechts('bibliothek')` fand sonst nur den Unit-Test des Entwicklers (`tests/unit/bibliothekRegal.test.tsx`, bereits angepasst). `tests/grob/` enthält keine Tests zu REQ-125/13x.

**Lauf** (`--reporter=dot`): `npx vitest run tests/acceptance/REQ-12 tests/acceptance/REQ-13 tests/acceptance/REQ-14 tests/unit tests/grob` ergab 199 Dateien und 1327 Tests, davon 1326 grün und 1 rot (F1). `tsc -b` und `oxlint` sind sauber. Die volle Suite prüft die CI.

**Ergebnis je AK:** REQ-145 AK-1 bis AK-15, REQ-146 AK-1 bis AK-6 und REQ-148 AK-1 bis AK-7 sind bestanden. REQ-147 AK-1 bis AK-9 sind bestanden, AK-10 ist **nicht bestanden** (F1). Die angepassten Tests REQ-125 AK-2/AK-3 und REQ-134 AK-3 sind grün.

**Gegenprobe:** 5 von 5 eingebauten Fehlern wurden erkannt (fixierte Bücher werden bewegt, Höhengrenze ignoriert, gesperrte Bretter werden eingeräumt, „Dann nach …“ ignoriert, „→|←“ ignoriert fixierte Bücher).

**Fehler:**
- **F1 (REQ-147 AK-10, Anforderung „Bestehende Bibliotheken ohne gespeichertes Aussehen haben ‚Helles Holz‘ und ‚Schlicht‘“; REQ-148 „Bestehende Bibliotheken behalten ihr Aussehen“).** Datei: `src/bibliothek/BibliothekRegal.tsx`, Ladepfad `gespeichert ?? (await regalFuerNeueBibliothek(id, einstellungen))`.
  - Schritte: Eine Bibliotheksliste ist schon vorhanden, wurde aber nie im Reiter „Bibliothek“ geöffnet, hat also kein Regal (z. B. vor Teil A über die Listen angelegt). Im Profil wird „Filigran“ als Standard gewählt. Danach wird die Bibliothek geöffnet.
  - Erwartet: „Helles Holz“ und „Schlicht“.
  - Tatsächlich: „Filigran“. Jede Bibliothek ohne gespeichertes Regal übernimmt beim ersten Öffnen den aktuellen Profil-Standard.
  - Test: `REQ-147/AK-10 Grenzfall …`.
  - Lösungsidee: Nur „Meine Bibliothek“ aus `ersteBibliothek` bekommt den Standard. Alle anderen Bibliotheken ohne Regal bekommen `standardRegal(id)`.
  - Falls der Scrum Master das Verhalten als gewollt ansieht, muss der Anforderungsmanager die Auslegung im REQ klären.

**Hinweise und Risiken:**
- R6: „Nach Farbe“ ohne Foto nutzt die Farbrolle „Primär“ des 3D-Modells. Damit stehen alle Bücher ohne Foto mit gleicher Farbe nebeneinander. Das entspricht REQ-076. In jsdom ist die Farbe nicht auflösbar, solche Bücher stehen dort zuletzt. Die echte Farbauswertung über Canvas ist nur in der APK prüfbar.
- R7: REQ-147 AK-4 „app-weites Hintergrundbild im Reiter nicht zu sehen“ ist nur auf Komponentenebene geprüft (die Wand liegt außerhalb des Scrollbereichs, das Bild ist ohne Abdeckung). Die App-Ebene deckt REQ-131 ab. Der Zuschnitt ist über das Seitenverhältnis des Rahmens geprüft, nicht über die Pixel.
- R8: `BlattZuListe`/`Listenuebersicht` nutzen `standardEinstellungRepository()` fest (nicht injizierbar). Das Profil nutzt eine eigene Instanz. Beide liegen auf localStorage und sind daher konsistent. Die Wege „+“ und Buchdetails sind nur über `neueBibliothekAusstatten` geprüft, nicht über die Oberfläche.

**Empfehlung:** Nicht freigabefähig, bis F1 behoben (oder per REQ-Klärung entschieden) und die CI grün ist.
