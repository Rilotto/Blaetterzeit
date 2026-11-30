# Testbericht Sprint 15

## Paket A – REQ-126 Duplikatsprüfung, REQ-127 Buch löschen

Tester, 2026-11-30, Branch `sprint-15/umsetzung`. REQ-124 AK-11 war eine Mini-Änderung beim Entwickler und wurde hier nicht getestet.

**Tests:** `tests/acceptance/REQ-126-duplikatspruefung.test.tsx` (25), `tests/acceptance/REQ-127-buch-loeschen.test.tsx` (16).
Lokal: `npx vitest run tests/acceptance/REQ-126 tests/acceptance/REQ-127 --reporter=dot` → **41/41 grün**. `tsc -b` und `oxlint` ohne Befund.
Volle Suite (`npm run verify`) nicht lokal gelaufen (CEO-Vorgabe 2026-11-12). Sicherheitsnetz ist die CI.

| REQ/AK | Ergebnis | Geprüft |
|---|---|---|
| 126/AK-1 | bestanden | ISBN mit/ohne Bindestrich, ISBN-10↔13, „x“/„X“, Leerzeichen; 979-Grenzfall kein Duplikat; UI: Rückfrage, nichts gespeichert |
| 126/AK-2 | bestanden | gleicher Titel/Autor, andere ISBN → ohne Rückfrage angelegt |
| 126/AK-3 | bestanden | Angleichung „fourth-wing“/„REBECCA  YARROS.“; anderer Autor kein Duplikat; Umlaute/Akzente unterschieden; Autor fehlt bei einem/beiden |
| 126/AK-4 | bestanden | Cover, Titel, „Print · Hardcover“, Knopfreihenfolge; Platzhalter ohne Cover, ohne Format keine Formatzeile; mehrere → zuletzt eingetragenes |
| 126/AK-5 | bestanden | beide Bücher, neues mit allen Eingaben und Cover, danach Buchdetails |
| 126/AK-6 | bestanden | Details des vorhandenen Buches, nichts angelegt, Zurück → „Bücher“ |
| 126/AK-7 | bestanden | Abbrechen, Android-Zurück, außen tippen: Eingaben und Cover bleiben; erneutes Hinzufügen fragt wieder |
| 126/AK-8 | bestanden | Barcode-Scan und „Online suchen“ → Rückfrage |
| 127/AK-1 | bestanden | letztes Element im Reiter „Details“, Primär, ohne Knopfform, Klassisch und Feuilleton gleich; nicht in anderen Reitern |
| 127/AK-2 | bestanden | Wortlaut mit Titel, Knöpfe „Löschen“/„Abbrechen“ |
| 127/AK-3 | bestanden | Abbrechen, Android-Zurück, außen tippen: Buch und Cover bleiben |
| 127/AK-4 | bestanden | Buch, 3 Bilder, Zitat, Zugehörigkeit zu Liste/Saga/Sammlung weg, Daten anderer Bücher unberührt; Listen bleiben (auch leer); nach Neustart nirgends sichtbar; ausstehendes Speichern holt Buch nicht zurück |
| 127/AK-5 | bestanden | „2 von 20“, Regal und „Gelesen 2026“ ohne B |
| 127/AK-6 | bestanden | zurück zu „Alle Bücher“, Liste, Startseite (Regal → 3D → Bearbeiten), zusätzlich „Gelesen 2026“ |

**Offener Punkt des Entwicklers (Liste aus den eigenen Buchdetails):** Das ist REQ-konform. Nach dem Löschen erscheint die Liste, also die Seite, von der aus geöffnet wurde. Beim Zurückgehen schließen sich die äußeren Details des gelöschten Buches und führen zu deren Ausgangsseite. Das entspricht „erscheint danach nirgends mehr“. Ein Test dafür ist vorhanden. Schönheitsfehler: Die äußeren Details sind für einen Moment sichtbar, bis das Neuladen das Löschen erkennt.

**Fehler:** keine.

**Hinweise/Risiken (kein Fehler):**
1. Laut Kommentar liefert `isbnSchluessel` für einen Wert „ohne Ziffern“ `undefined`. Tatsächlich wird nur ein leerer Wert so behandelt. Ein Platzhalter wie „n/a“ gilt damit als ISBN. Das Risiko ist gering, falls das ISBN-Feld Eingaben prüft.
2. Kann die Bücherliste nicht gelesen werden, legt der Eintrag das Buch ohne Rückfrage an. Das ist bewusst so umgesetzt und sinnvoll, im REQ aber nicht geregelt.
3. Das Löschen läuft nicht atomar. Die Buchdaten werden zuletzt entfernt, sodass ein erneuter Versuch möglich ist.

**Gegenprobe (5 Fehler: ISBN-10→13 entfernt, verschiedene ISBN als gleich, Zitate nicht gelöscht, Listenzugehörigkeit bleibt, Rückfrage übersprungen):** 5/5 erkannt.

**Empfehlung:** freigabefähig, sobald die CI (`npm run verify`, volle Suite) grün ist.

## Paket C – REQ-128 Hintergrundbild, Zeilenreihenfolge Profil (REQ-066, REQ-113, REQ-122, REQ-125)

Tester, 2026-11-30, Branch `sprint-15/umsetzung`. Lokal nur die betroffenen REQs (CEO-Vorgabe 2026-11-12):
`npx vitest run tests/acceptance/REQ-128 REQ-066 REQ-113 REQ-122 REQ-125 --reporter=dot` → 5 Dateien, 110/110 grün (REQ-128: 31 Tests). `tsc -b` und `oxlint tests/acceptance/` grün. Volle Suite: nur CI.

| REQ/AK | Ergebnis |
|---|---|
| REQ-128/AK-1 Zeile, Reihenfolge, Wert, Fensteraufbau | bestanden |
| REQ-128/AK-2 Hochladen, Zuschnitt (Querformat, Zoom/Verschieben, Abbrechen, Galerie null/Fehler), Neustart | bestanden |
| REQ-128/AK-3 Wechseln, „Kein Bild“, Löschen mit Rückfrage, Neustart | bestanden |
| REQ-128/AK-4 Bild + 60 %-Schicht auf Start, Bücher, Statistik, Profil, Buchdetails; Blätter einfarbig | bestanden |
| REQ-128/AK-5 Regler 20 %/0/100, Voreinstellung 60, Neustart, unlesbare Werte | bestanden |
| REQ-128/AK-6 dunkles/helles Farbdesign behält Bild, Schicht in Palettenfarbe; ohne Bild einfarbig | bestanden |
| REQ-066/113/122/125 AK-1 (Reihenfolge mit „Hintergrundbild“) | Alttests angepasst, bestanden |

**Fehler**
1. `tests/unit/regalAnsicht.test.tsx:147` (Entwickler-Datei) erwartet noch `['design','regalbretter','logo','versionsinfo']` → rot, CI wird rot. Entwickler muss anpassen.

**Risiken / Hinweise (keine AK-Verletzung im Test)**
- `HintergrundZuschnitt.uebernehmen`: schlägt das Ausschneiden fehl, wird per `.catch(() => bild)` das **unbeschnittene Original** gespeichert (AK-2 verlangt Bildschirmverhältnis). Darstellung bleibt wegen `background-size: cover` brauchbar; Vorschlag: Fehler melden statt Original speichern.
- Feststehend/z-index −1 hinter `main` und Wirkung im echten WebView (Scrollen, alle Stile) sind in jsdom nicht prüfbar → manuell auf dem Gerät prüfen.
- Ablage im Bildbereich „cover“ unter eigener UUID: derzeit keine Aufräumroutine, die sie entfernen könnte; bei künftigen Aufräumfunktionen beachten.

**Gegenprobe** (Wegwerfkopie, nur Kernlogik): 5/5 erkannt – Wahl nicht gespeichert, aktives Bild bleibt nach Löschen aktiv, neues Bild nicht aktiv, Abdeckung nicht gespeichert, Bilddatei nicht gelöscht.

**Empfehlung:** REQ-128 und die Reihenfolge-Anpassungen fachlich freigabefähig, sobald Fehler 1 behoben ist und die CI (`npm run verify`) grün ist.

## Paket B – REQ-130 Google Books, REQ-129 Cover in Galerie speichern (Tester, 2026-11-30)

**Neue Tests:** `tests/acceptance/REQ-130-google-books-dritte-quelle.test.tsx` (35), `tests/acceptance/REQ-129-cover-in-galerie-speichern.test.tsx` (11).
**Angepasste Alttests** (Erwartung nur auf drei Quellen erweitert, nicht abgeschwächt): REQ-062 AK-1/AK-8 (3 Anfragen, davon 1 an googleapis.com), REQ-116 AK-3/AK-4/AK-7 (3), REQ-118 AK-2 (3), AK-5 (eigene Bilddatei je Cover, sonst byteidentisch), AK-16 (Google `langRestrict=de`), AK-18 (6 bzw. 3, je Quelle geprüft), REQ-119 AK-6 (3; Google ohne Einschränkung bei beiden Sprachen), AK-7 (3, Google `langRestrict=en`), REQ-015 AK-2 und `tests/grob/REQ-015-grob.test.tsx` (Menüliste mit „Cover in Galerie speichern“ vor „Foto entfernen“). grep: keine weiteren betroffenen Tests.

**Lauf (lokal, nur betroffene REQs + Units):** `npx vitest run … --reporter=dot` → 29 Dateien, 506 Tests grün; `tsc -b` grün; oxlint ohne Fehler (nur Warnungen in src/). Volle Suite: CI.

| REQ | AK | Ergebnis |
|---|---|---|
| REQ-130 | AK-1 … AK-6 | bestanden |
| REQ-129 | AK-1 … AK-3 | bestanden |
| REQ-015, 062, 116, 117, 118, 119 (geänderte AKs) | alle | bestanden |

**Befunde (keine roten Tests):**
1. *Klärung (REQ-130 „Cover aller Quellen nach Qualität“):* Die Qualitätsordnung wirkt nur in einem Fenster von 30 Kandidaten der Grundreihenfolge (Seite 15 + Vorrat 15). Ein großes Cover an Position > 30 der Grundreihenfolge erscheint nicht auf Seite 1, obwohl die Suchtreffer bereits vorliegen. Vertretbare Auslegung (Bilder müssen erst geladen werden), steht aber nicht im REQ → an Anforderungsmanager zur Auslegung/Bestätigung.
2. *Gering:* DNB und Open Library nicht erreichbar, Google erreichbar, aber ohne Treffer → Hinweis „Keine Internetverbindung“, obwohl eine Quelle erreichbar war. Kein AK verletzt.
3. *Risiko:* je Google-Treffer in der Cover-Suche eine zusätzliche Einzelabfrage `/volumes/<id>` (bis zu 80 je Suche). Ohne API-Schlüssel droht das Kontingent (HTTP 429); der Ausweichweg (Bild aus der Suche) ist getestet.
4. *Gering:* „byteidentisch“ wird über die gleiche Data-URL geprüft. Gleiche Bytes mit anderem MIME-Typ gelten nicht als Duplikat.
5. *Nicht testbar in jsdom:* das native Plugin (MediaStore, Album „Blätterzeit“) und der Web-Download für REQ-129. Bitte auf dem Gerät prüfen.

**Gegenprobe** (Wegwerfkopie, Kernlogik): 5/5 erkannt – Google angehängt statt abwechselnd, Fläche aufsteigend, Byte-Duplikat nicht entfernt, Google-Ausfall wirft Fehler, Treffer ohne Sprachangabe nicht hinten.

**Empfehlung:** REQ-129 und REQ-130 freigabefähig, wenn die CI (`npm run verify`) grün ist. Befund 1 vorher durch den Anforderungsmanager als Auslegung bestätigen lassen.

### Nachtrag: Alttest REQ-031 nach REQ-126 (2026-11-30)
- `[REQ-031/AK-1] zwei … gleichem Titel …`: Test erwartet jetzt nach dem zweiten „Hinzufügen“ das Duplikat-Fenster (vorher noch kein zweites Buch) und tippt „Trotzdem anlegen“; die Kernaussage (2 Bücher, verschiedene IDs) ist unverändert. Lauf `tests/acceptance` + `tests/grob`: 237 Dateien und 3026 Tests grün, es mussten keine weiteren Alttests angepasst werden. Lauf REQ-031 + REQ-126: 58/58 grün.
- `tests/unit/automatischerZuschnitt.test.tsx`: 3× einzeln (11/11) und mit `tests/unit` (514/514) grün, Fehler nicht nachgestellt. Vermutliche Ursache für das Wackeln (Entwickler): `waitFor(() => document.querySelector(...)!)` (Z. 94, 123–125) wirft nicht, wenn das Element fehlt, und gibt dann sofort `null` zurück. Unter Last folgt daraus ein Klick bzw. `querySelector` auf `null`. Dazu kommen feste Wartezeiten von 15 und 100 ms. Abhilfe: im Callback `expect(el).toBeTruthy()` oder `findBy…` verwenden.
