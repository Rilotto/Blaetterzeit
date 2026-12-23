# Sprint 18, Teil D – Version 0.18.4

**Basis:** `main` (1fa8f2b, 0.18.3). **Branch:** `sprint-18/teil-d`.
**Quelle:** Projekt-Dokument `claude/sprint-18.md`; Konzept (sechs Bilder) vom CEO am 2026-12-23 bestätigt („Ja sieht gut aus“), Umsetzung beauftragt. Kein Prototyp, keine APK angefordert.
**Bilder:** `docs/requirements/referenzen/KONZEPT-018-4-notizbuch.png` (Bilder 1–3), `KONZEPT-018-4-rueckseite.png` (Bilder 4–6).
**Pflichtprüfungen:** Kein Branch mit fehlendem Inhalt (`sprint-17/optik` 1 Commit voraus, laut Plan 0.18.1 vollständig in `main`). Höchste REQ-Nummer: 174.

| REQ | Inhalt | Weg |
|---|---|---|
| REQ-175 | Neue Bücher: Maße, Format und Beschreibung automatisch aus DNB, Open Library, Google Books ergänzen | voll |
| REQ-176 | Notizbuch: „Worum geht es?“ und „Klappentext“ | voll |
| REQ-177 | Rückseite ohne Foto zeigt „Worum geht es?“, auch in 3D | voll |
| REQ-062, 072, 105, 117, 130, 168, 076 | Folgeänderungen an betroffenen AKs, nur wo nötig | Mini |

## CEO-Entscheidungen (2026-12-23)
- Quellen nur Google Books, Open Library, DNB; **kein Thalia**. Auch das Format wird automatisch hinterlegt.
- Findet sich nichts, bleiben die Felder leer und verhalten sich wie bisher (Standardmaße nur als Schätzung, nie gespeichert).
- Nur bei neuen Büchern; vorhandene Bücher werden nie verändert.
- „Worum geht es?“ = Text der Buchrückseite, „Klappentext“ = Text innerhalb des Buches. Unter „Zitate“, auf- und einklappbar wie bei den Tropes, selbst einfüg- und änderbar, vorbefüllt soweit online vorhanden, Absätze bleiben erhalten.
- Online-Text kommt nach „Worum geht es?“, „Klappentext“ bleibt leer.
- Rückseite ohne Foto: formatierter Text, mittig, Schrift 14 bis 9, danach „ ...“.

## Ausgestaltung
### Ergänzen (REQ-175)
- Gilt beim Barcode-Scan und bei „Online suchen“, nicht bei „Cover online suchen“ und nicht beim Eintrag von Hand.
- Einem Treffer fehlende Angaben **Format/Unterformat, Breite, Höhe, Dicke, Beschreibung** werden aus Treffern anderer Quellen mit **derselben ISBN** ergänzt. Vorhandene Werte des Treffers werden nie überschrieben. Reihenfolge der Quellen: DNB, Open Library, Google Books; Beschreibung: Google Books, dann Open Library.
- Google Books: Maße und formatierte Beschreibung kommen nur beim Einzelabruf des Volumes (`/volumes/<id>`), deshalb ein Einzelabruf. Beim Scan geschieht das in der Suchphase; bei „Online suchen“ erst nach Antippen des Treffers, mit kurzer Ladeanzeige.
- **Auslegung SM:** Höchstens 6 Sekunden Wartezeit nach dem Antippen, danach und bei Fehlern geht es ohne Ergänzung weiter; ein zweites Antippen startet nichts doppelt; Zurück bricht ab. Treffer ohne ISBN: nur der Einzelabruf des eigenen Google-Volumes. Google-Volumes zählen nur bei übereinstimmender ISBN (ISBN-10 und ISBN-13 derselben Ausgabe gelten als gleich).
- **Auslegung SM:** Kam das Format aus „weicher Einband“ ohne Höhe (bisher Taschenbuch) und wird eine Höhe ergänzt, entscheidet diese neu: ab 20 cm Paperback, sonst Taschenbuch. Open Library: nur die Beschreibung des Ausgabe-Datensatzes, nicht die des Werks (meist englisch).
- **Auslegung SM:** Google-Maße gelten wie geliefert, Höhe und Breite werden nicht getauscht (Querformate).
- Beschreibung wandeln: `<p>`, `<br>`, Listenpunkte → Absätze/Zeilenumbrüche, übrige Tags entfernen, HTML-Entities auflösen, nie als HTML anzeigen. Höchstens eine Leerzeile, Ränder ohne Leerraum. Leer → keine Beschreibung.
- Der Text steht nicht im Blatt „Manueller Eintrag“, er wird beim Speichern des neuen Buches übernommen und ist danach im Notizbuch zu sehen.

### Notizbuch (REQ-176, Bilder 1–3)
- Reihenfolge: „Zitate“, „Worum geht es?“, „Klappentext“. Überschriften wie „Zitate“, mit Pfeil. Beim Öffnen des Buches sind beide eingeklappt, unabhängig voneinander.
- Aufgeklappt mit Text: Karte wie bei den Zitaten, linksbündig, nicht kursiv, Absätze sichtbar. Antippen öffnet das Blatt. Ohne Text: gestrichelte Pille „+ Text hinzufügen“ bei „Worum geht es?“ und „+ Klappentext hinzufügen“.
- Blatt: Titel wie Abschnitt, großes mehrzeiliges Feld, „Sichern“. „✕“, Abdunklung und Android-Zurück verwerfen. Leeres Feld sichern entfernt den Text (keine Rückfrage). Leerraum am Rand entfällt, Absätze bleiben, keine Längengrenze.
- Texte werden mit dem Buch gelöscht.

### Rückseite (REQ-177, Bilder 4–6)
- Vorrang: Foto → Text „Worum geht es?“ → „Rückseite +“ wie bisher.
- Fläche ohne gestrichelten Rahmen in der Farbe der leeren Felder, Ecken und Schatten wie das Cover (REQ-157); Text waagerecht und senkrecht mittig, starke Schriftfarbe, Zeilenhöhe ca. 1,35, Abstand zwischen Absätzen kleiner als eine Leerzeile, keine Silbentrennung.
- Größte Schrift zwischen 14 und 9 px, bei der alles passt. Reicht 9 nicht, wird an einer Wortgrenze gekürzt und endet mit „ ...“. Änderung von Maßen oder Text passt sofort an.
- Antippen öffnet das Auswahlmenü der Rückseite wie bisher, Doppeltipp 3D, Wischen wie bisher.
- 3D-Modell: ohne Foto, aber mit Text zeigt die Rückseite denselben Text (gleiche Regeln). Ohne beides wie bisher.

### Update-Fenster, Einträge 0.18.4 (Entwurf SM, Freigabe durch CEO offen)
- **Maße und Format:** Neue Bücher füllen sich jetzt öfter von selbst aus.
- **Worum geht es?:** Den Text der Rückseite findest du im Notizbuch, wenn es ihn online gibt.
- **Klappentext:** Den Text aus dem Buchinneren kannst du dort selbst eintragen.
- **Rückseite:** Ohne Foto zeigt sie jetzt den Text aus „Worum geht es?“.

## Schnittstellen-Absprache Entwickler / Tester
- Buchfelder `worumGehtEs?: string`, `klappentext?: string` (`src/domain/buch.ts`); SQLite Migration 23, Spalten `worum_geht_es`, `klappentext` (TEXT, NULL). `Vorbelegung.worumGehtEs?: string`.
- `src/domain/buchtext.ts`: `buchtextAusHtml(roh: string | undefined): string | undefined`, `buchtextNormal(text: string): string | undefined` (Eingabe von Hand), `absaetze(text: string): string[]`.
- `src/domain/rueckseitentext.ts`: `SCHRIFT_MAX = 14`, `SCHRIFT_MIN = 9`, `textEinpassen(text, passt: (text: string, px: number) => boolean): { text: string; px: number; gekuerzt: boolean }` (reine Logik, Messung wird übergeben; Schritt 0,5).
- `src/barcode/ergaenzen.ts`: `trefferErgaenzen(ziel: Treffer, andere: readonly Treffer[]): Treffer` (rein). `OnlineSuche.ergaenzen?(t: Treffer): Promise<Treffer>`; `ERGAENZEN_FRIST_MS = 6000`; `isbnSucheMit(...).suchen` liefert bereits ergänzte Treffer. HTTP über den vorhandenen `HttpClient`.
- Kennungen: Abschnitte `[data-notizbuch-abschnitt="worum|klappentext"]`, Überschrift-Schaltfläche mit `aria-expanded`; Text `button[data-buchtext="worum|klappentext"]`; Pille `[data-buchtext-hinzufuegen="worum|klappentext"]`; Feld `textarea[data-buchtext-feld]`, `[data-blatt-sichern="buchtext"]`. Ladeanzeige `[data-ergaenzen]` mit `role="status"`. Rückseite: `[data-rueckseitentext]` mit `data-schrift="<px>"` und `data-gekuerzt="true"` bei Kürzung.
- `package.json`, `package-lock.json` 0.18.4; Eintrag in `src/domain/aenderungen.ts`.

## Risiken
- Mehr Anfragen an Google Books (Kontingent ohne Schlüssel): Fehler still übergehen.
- jsdom misst keine Texthöhe: Einpassen als reine Logik testen, Darstellung prüft der SM im Browser.
- Migration 23 darf keine Daten verändern.
