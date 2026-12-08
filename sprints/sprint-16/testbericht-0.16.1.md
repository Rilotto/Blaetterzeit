# Testbericht 0.16.1

## Paket C – „Für dich“-Reihenfolge (REQ-155, REQ-114 angepasst)

Tester, 2026-12-07. Datei: `tests/acceptance/REQ-155-fuer-dich-reihenfolge.test.tsx` (22 Tests).
Lauf: `npx vitest run tests/acceptance/REQ-155* tests/acceptance/REQ-114* --reporter=dot` → **Tests 41 passed (41)**, 2 Dateien. Typecheck (`tsc -b`) 0 Fehler, `oxlint` auf der Testdatei sauber. Volle Suite nur in der CI (CEO-Vorgabe 2026-11-12).

| REQ/AK | Ergebnis |
|---|---|
| REQ-155/AK-1 Griff vor jedem Abschnitt, Haken bleibt | bestanden |
| REQ-155/AK-2 Ziehen wirkt sofort (inkl. Mitführen/Ausweichen, halbes Raster, erster/letzter Platz, Pfeiltasten, nur am Griff) | bestanden |
| REQ-155/AK-3 Dauerhaft nach Neustart; Haken ohne „Speichern“ verworfen | bestanden |
| REQ-155/AK-4 Schließen mit X: Reihenfolge bleibt, Haken verworfen | bestanden |
| REQ-155/AK-5 Ausgeblendete behalten Platz (auch überzogen, selbst verschoben, nach Neustart) | bestanden |
| REQ-155/AK-6 Neuer Abschnitt am Ende mit Haken, kein „Zurücksetzen“ | bestanden |
| REQ-155/AK-7 Antippen von Name/Griff ändert nur Haken bzw. nichts | bestanden |
| REQ-114 AK-1 bis AK-8 (unverändert) | bestanden |

**Gegenprobe:** 3/3 erkannt (Reihenfolge nicht gespeichert → 7 rot; Seite „Bücher“ ignoriert Reihenfolge → 13 rot; ausgeblendete IDs fallen aus der Reihenfolge → 3 rot).

**Fehler:** keine.

**Risiken / Hinweise (kein Fehler nach REQ):**
1. Die Ziehlogik liest den Zustand `ziehen` aus dem Render-Abschluss. Kommen `pointerdown`, `pointermove` und `pointerup` ohne Neuzeichnen dazwischen an, geht der Zug verloren (in jsdom nachgewiesen, wenn alle Ereignisse in einem `act` liegen). Auf dem Gerät ist das unwahrscheinlich, weil `pointerdown` synchron gerendert wird. Trotzdem sollte der CEO das in der APK prüfen (Qualitätsanforderung „mit einem Finger zuverlässig“).
2. Schlägt das Speichern der Reihenfolge fehl, gibt es nur `console.warn`. Die Anzeige zeigt dann die neue Reihenfolge, nach einem Neustart aber die alte.
3. Ziehen, Mitführen und kein Scrollen bzw. Schließen auf echtem Touch sind in jsdom nicht prüfbar (Raster fest 52 px). Das prüft der CEO in der APK.

## Paket B – Gelesen am / Nachtragen (REQ-149), Band mit Komma (REQ-150), Regalbrett (REQ-124 AK-6/AK-12)

Tester, 2026-12-08. Neu: `tests/acceptance/REQ-149-gelesen-am-nachtragen.test.tsx` (38 Tests), `tests/acceptance/REQ-150-bandnummer-kommazahl.test.tsx` (42 Tests). Angepasst: REQ-124 (AK-6 Brett/Winkel außerhalb des Scrollbereichs, AK-12 neu, 3 Tests), REQ-112 AK-3/AK-9, REQ-096 AK-4, REQ-099 AK-6 (Beispiel „1,5“ durch „1,55“/„0,5“ ersetzt, REQ-099 zusätzlich: Scan „1.5“ wird „1,5“). `grep` nach weiteren „1,5 ungültig“: nur REQ-104/REQ-105 (Jahresziel bzw. Zitatseite, nicht betroffen).
Lauf: `npx vitest run tests/acceptance/REQ-149* REQ-150* REQ-112* REQ-096* REQ-099* REQ-124* REQ-102* REQ-044* REQ-024* REQ-08* tests/unit --reporter=dot` → **Test Files 1 failed | 83 passed (84), Tests 2 failed | 1136 passed (1138)**. Zusätzlich `tests/grob`, `tests/contract`, REQ-026/027/060/097/098/137/145 → 127 Dateien, 602 Tests grün. Typecheck (`tsc -b`) 0 Fehler, `oxlint` auf den Testdateien sauber. Volle Suite nur in der CI.

| REQ/AK | Ergebnis |
|---|---|
| REQ-149/AK-1 bis AK-9 (Buchdetails und Startseite, Grenzen 181/250, 0/1 ohne Vorgänger, leeres Feld Fall A/B, Jahreswechsel, Statistik 180/34/36, Serie 3, Kalender, Modus %) | bestanden |
| REQ-150/AK-1 bis AK-5, AK-7 (SQLite 15→16 und IndexedDB 12→13) | bestanden |
| REQ-150/AK-6 Übernahme aus Treffern | **nicht bestanden** (Fehler 1) |
| REQ-124/AK-6, AK-12 (Schlicht und Filigran, vor und nach dem Scrollen) | bestanden (strukturell, jsdom ohne Layout) |
| REQ-112, REQ-096, REQ-099 angepasst; REQ-044, REQ-102 Stichprobe | bestanden |

**Gegenprobe:** 5/5 erkannt (Untergrenze Nachtrag entfernt → 5 rot; Fall B ändert aktuelle Seite → 18 rot; Sitzungen nicht zeitlich sortiert → 2 rot; Band auf ganze Zahl gerundet → 16 rot; Migration ohne Datenübernahme → 1 rot).

**Fehler:**
1. Open-Library-Reihe mit Komma: `openLibraryTrefferLesen` mit `series: ['The Empyrean ; 3,5']` liefert Band **3** statt 3,5; `'The Empyrean ; 3,25'` liefert **3** statt keinen Band. Ursache: `reiheAusOl` trennt am Komma (`split(/\s*[;,#]\s*/)`) und zerlegt „3,5“ in „3“ und „5“. Mit Punkt („3.5“, „#3.5“) und bei der DNB ist alles korrekt.

**Risiken / Hinweise (kein Fehler nach REQ):**
1. Fall A an einem Tag, der schon eine Sitzung nach 12:00 hat: Die neue 12:00-Sitzung ordnet sich davor ein. Ist ihr Wert höher, rechnet die Statistik für diesen Tag mit dem niedrigeren späteren Wert.
2. Modus „%“ bei sehr kleinen Büchern: Der Nachtrag wird auf eine Seite gerundet und kann dieselbe Seite wie die Sitzung davor ergeben (0 Seiten am Tag).
3. Kreise, Breite ≤ 85 % und Rechtsbündigkeit sind nur über Stilangaben geprüft. Brettbreite und Winkel bei 360 px prüft der CEO im Prototyp.

## Paket A – Kopfschrift, „Alle drin/Alle raus“, „Ohne Halterung“, klassischer Stil, sicherer Bereich (REQ-151 bis REQ-154, REQ-131 AK-10)

Tester, 2026-12-08. Neue Dateien: `tests/acceptance/REQ-151-bibliothek-kopfschrift-hell-dunkel.test.tsx` (15), `REQ-152-buecherauswahl-alle-drin-alle-raus.test.tsx` (13), `REQ-153-regalbrett-ohne-halterung.test.tsx` (9), `REQ-154-bibliothek-klassischer-stil.test.tsx` (11), `REQ-131-sicherer-bereich-unten.test.tsx` (2).
Angepasste Alttests: REQ-125 AK-4/AK-7, REQ-132 AK-4 („Alle raus“ bei vollständig angehakter Liste), REQ-134 AK-1/AK-3 (Beschriftungen, „Deko“), REQ-147 AK-1, REQ-148 AK-2 (dritte Variante, keine Kopfschrift). Grep in `tests/` und `tests/grob/`: keine weiteren Stellen (keine groben Tests zu diesen REQs). REQ-124 AK-6 nicht angefasst (Paket B).
Lauf: `npx vitest run tests/acceptance/REQ-12[5]* tests/acceptance/REQ-13* tests/acceptance/REQ-14* tests/acceptance/REQ-15[1-4]* tests/unit --reporter=dot` → **Test Files 1 failed | 90 passed (91), Tests 1 failed | 1133 passed (1134)**. `tsc -b` 0 Fehler, `oxlint` sauber. Volle Suite nur in der CI.

| REQ/AK | Ergebnis |
|---|---|
| REQ-151 AK-1 bis AK-6 (inkl. Standard „Dunkel“ bei Bestand/SQLite v16→v17, ungültige Werte, alle Kopfelemente, zwei Farbdesigns) | bestanden |
| REQ-152 AK-1 bis AK-6 (Pille, Suche, Sammlung, Ausblenden, Fußzeile, ✕/außerhalb, „Hinzufügen“ + „Fertig“) | bestanden |
| REQ-153 AK-1 bis AK-4 (alle drei Stellen, Kachel/Regal ohne Winkel, Neustart, Bestand bleibt) | bestanden |
| REQ-154 AK-1, AK-3 bis AK-8 | bestanden (AK-8 als Abschätzung aus Stilen und zentralen Maßen) |
| REQ-154 AK-2 | **nicht bestanden** (F1) |
| REQ-131 AK-10 (strukturell, ganze App) | bestanden |
| REQ-125, 132, 133, 134, 137, 147, 148 (angepasst) | bestanden |

**Gegenprobe:** 4/4 erkannt (Standard-Kopfschrift „hell“ → 12 rot; „Alle raus“ wirkt auf alle Bücher → 4 rot; „ohne“ geht beim Laden verloren → 4 rot; Migration 17 fehlt → 2 rot).

**Fehler:**
1. **F1 REQ-154 AK-2:** Nach Antippen von „Aussehen“ ist die Werkzeugleiste ausgeblendet (`BibliothekRegal.tsx`: `{ed?.aussehen ? null : unten}`), also steht „Aussehen“ nicht in der Sekundär-Pille. Schritte: Editor öffnen → „Aussehen“ antippen. Erwartet: Werkzeugleiste mit „Aussehen“ in der Sekundär-Pille. Tatsächlich: keine Werkzeugleiste, nur die Ansicht „Aussehen“. Bei „Bretter“/„Einräumen“ funktioniert es. Falls das Ausblenden gewollt ist, muss der Anforderungsmanager AK-2 klären (anderes Werkzeug als Beispiel).

**Unklarheit (an Scrum Master):** REQ-151 AK-2 verlangt das Pfeilchen im Editor-Kopf in „Kopfschrift hell“, der Editor zeigt aber (wie bisher) kein Pfeilchen. Der Test prüft es nur, wenn es angezeigt wird.

**Risiken / Hinweise:**
1. „Hell“ (#FBF6EA) und „Dunkel“ (#FFFFFF, Rolle „Kopf Icon“) sind bei Lupe, Plus, Zauberstab und ✕ fast gleich. Nach REQ korrekt, sichtbar ändern sich nur Titel, Anzahl, Pfeilchen und „Fertig“. Der CEO sollte das im Prototyp prüfen.
2. Die Rückfrage „Änderungen verwerfen?“ ist mittig fixiert mit `maxHeight: 90vh`. Bei voller Höhe lägen nur etwa 46 dp unter dem Fenster (weniger als 48). Beim kurzen Text tritt das praktisch nicht auf.
3. AK-10 und AK-8 sind in jsdom nicht messbar (keine Insets, kein Layout). Lage über den Systemtasten und Höhe ≤ 229 dp sind in der APK zu prüfen.

## Paket D – Autor als Vor- und Nachname (REQ-156)

Tester, 2026-12-08. Neue Datei: `tests/acceptance/REQ-156-autor-vorname-nachname.test.tsx` (48 Tests, alle 11 AKs, mit Grenz- und Fehlerfällen; Migration SQLite 17→18 und IndexedDB 13→14 mit echtem SQL bzw. fake-indexeddb). Nach Hinweis des Scrum Masters nur Testnamen/Kommentare zur Profil-Reihenfolge angepasst: REQ-066, REQ-113, REQ-122, REQ-125, REQ-128 (AK-1, Tags unverändert).
Lauf: `npx vitest run tests/acceptance/REQ-156* tests/unit/autor.test.ts tests/contract/migrationAutor.test.ts --reporter=dot` → **Test Files 3 passed (3), Tests 77 passed (77)**. Die angepassten AK-1-Tests der fünf Alt-REQs: 15 passed. `tsc -b` 0 Fehler, `oxlint` sauber. Volle Suite nur in der CI.

| REQ/AK | Ergebnis |
|---|---|
| REQ-156 AK-1 bis AK-11 | bestanden |

**Gegenprobe:** 5/5 erkannt (Komma-Teilung vertauscht → 7 rot; Datenschritt der SQLite-Migration fehlt → 5 rot; „Nach Autor“ sortiert nach Vorname → 3 rot; Duplikatvergleich „Nachname Vorname“ → 2 rot; IndexedDB-Migration 14 leer → 1 rot).

**Fehler:** keine.

**Code-Review:**
- Alle bisherigen Anzeigeorte des Autors (Bücher, Buchdetails, Start, 3D, Bücherauswahl inkl. Gruppen, Barcode-Auswahlfenster, Online-Suchfenster) nutzen das Profilformat. Statistik und Duplikat-Rückfrage zeigen keinen Autor.
- Die alte SQLite-Spalte `autor` wird nach Migration 18 nirgends mehr gelesen oder geschrieben (`SPALTEN`, `UPDATE`, `ausZeile` nur `vorname`/`nachname`, kein `SELECT *`). Sie veraltet still, ein Auseinanderlaufen ist ohne Leser folgenlos.
- Alttests (Stichprobe REQ-008, 062, 094, 099, 117, 118, 126, 145, grob 008/038/094, unit duplikat): überwiegend reine Umstellung der Testdaten. Leicht abgeschwächt: REQ-008 prüft beim Entfernen bzw. „ohne Autor“ nur noch `not.toHaveProperty('nachname')`, nicht `vorname`. Treffer-Fixtures in REQ-062/117/118/126 sind jetzt vorab aufgeteilt, das Aufteilen der Quellen deckt REQ-156 AK-8 ab.

**Risiken / Hinweise:**
1. SQLite-Migration 18 läuft ohne Transaktion (wie alle bisherigen). Bricht die App zwischen `ALTER TABLE` und Eintrag der Schemaversion ab, scheitert der nächste Start an der schon vorhandenen Spalte. Das Zeitfenster ist durch die Zeilen-Updates jetzt länger.
2. Bücherauswahl-Suche (REQ-137): Titel und Autor werden jetzt getrennt durchsucht. Eine kombinierte Eingabe wie „wing yarros“ findet nichts mehr (vorher ja). REQ-137 verlangt das nicht ausdrücklich.
3. Bücher nur mit Vorname stehen bei „Nach Autor“ hinter allen mit Nachnamen, aber vor „ohne Autor“. Der REQ regelt das nicht.
4. AK-4 „3D-Ansicht aus dem Regal“ ist über die Buchdetails (Doppeltipp aufs Cover) geprüft, die dieselbe Komponente nutzen. Den Weg direkt aus dem Regal prüft der CEO im Prototyp.
