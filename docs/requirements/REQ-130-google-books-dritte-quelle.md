---
id: REQ-130
titel: Google Books als dritte Quelle für „Online suchen“, Barcode-Scan und „Cover online suchen“; Cover nach Qualität
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **mehr und bessere Treffer bei der Online-Suche**, damit **ich mehr Bücher und hochwertigere Cover finde**.

CEO (2026-11-30, im Chat festgelegt): Google Books als dritte Quelle bei „Cover online suchen“ und „Online suchen“ (Buch hinzufügen), damit auch beim Barcode-Scan; Sprachfilter gilt auch hier. Cover-Treffer gemischt nach Qualität (hochauflösende zuerst, egal welche Quelle); darunter Format und Quelle als Text, z. B. „Google Books“ bzw. „Hardcover · Google Books“. Gleiche Cover nur einmal; „Mehr laden“ wie bisher.

Hinweis: REQ-062, REQ-116, REQ-117, REQ-118, REQ-119 sind nicht freigegeben und wurden direkt angepasst (kein „ersetzt“).

## Anforderung (Satzschablone)

**Quelle**
- Das System muss zusätzlich zur DNB und Open Library bei Google Books suchen, über die öffentliche Volumes-Schnittstelle ohne API-Schlüssel (**Auslegung**), gleichzeitig mit den anderen Quellen, in: „Online suchen“ (REQ-116/117), Barcode-Scan (REQ-062), „Cover online suchen“ (REQ-118, ISBN- und Titel/Autor-Suche wie dort).
- Übermittelt werden nur die Angaben, die die jeweiligen REQs schon erlauben (Suchtext bzw. ISBN, Titel/Autor der Zusatzsuche, Sprachauswahl, gelieferte Kennungen).
- Der Sprachfilter (REQ-119) gilt für Google Books wie für die anderen Quellen, in „Online suchen“ und „Cover online suchen“; der Barcode-Scan bleibt ohne Sprachfilter (**Auslegung**, wie REQ-062).
- Fehler oder Ausfall von Google Books wird wie bei den anderen Quellen ohne Hinweis übergangen.
- Quellenbezeichnung überall „Google Books“.

**„Online suchen“ und Barcode-Scan**
- Reihenfolge abwechselnd DNB, Open Library, Google Books, DNB, … mit Auffüllen (**Auslegung**: Erweiterung der bisherigen Regel REQ-117); keine Zusammenführung über Quellen; seit 0.18.4 werden nur fehlende Angaben eines Treffers ergänzt (REQ-175).
- Übernahme der Angaben wie REQ-062; Format aus Google Books nur, wenn eine nach REQ-062 zuordenbare Angabe vorliegt, sonst leer (**Auslegung**), sofern keine andere Quelle es ergänzt (REQ-175).
- Seit 0.18.4 ruft das System für Maße und Beschreibung das passende Volume einzeln über dessen Kennung ab (REQ-175).

**„Cover online suchen“: Qualität**
- Das System muss die Cover aller Quellen nach Qualität ordnen: größere Bildfläche (Breite × Höhe in Pixeln des gelieferten Bildes) zuerst, unabhängig von der Quelle. Bei gleicher Fläche gilt die bisherige Reihenfolge (abwechselnd DNB, Open Library, Google Books; innerhalb einer Quelle ISBN- vor Titel-Treffern) (**Auslegung**: Maß der Qualität, Gleichstand).
- Von Google Books fordert das System das größte angebotene Bild an (**Auslegung**).
- Treffer ohne Sprachangabe bleiben hinter allen mit passender Sprache (REQ-119), untereinander ebenfalls nach Qualität.
- „Mehr laden“ wie bisher (je 15); bereits angezeigte Cover bleiben an ihrem Platz, nachgeladene werden nach derselben Regel dahinter angehängt (**Auslegung**).
- Gleiche Cover nur einmal: gleiche Bild-URL, gleiche Ausgabe/Volume-Kennung oder byteidentische Bilddatei, auch über Quellen hinweg; es bleibt das zuerst eingeordnete (**Auslegung**).
- Beschriftung „<Format> · Google Books“ bzw. „Google Books“; Format über die zentrale Zuordnung (REQ-062/REQ-118), ohne zuordenbare Angabe nur die Quelle.

## Akzeptanzkriterien

### AK-1 Drei Quellen bei „Online suchen“
- **Gegeben** DNB liefert D1–D2, Open Library O1–O2, Google Books G1–G3
- **Wenn** der Nutzer in „Online suchen“ sucht
- **Dann** zeigt das Raster D1, O1, G1, D2, O2, G2, G3; jeder Treffer nennt seine Quelle, bei G „Google Books“

### AK-2 Barcode-Scan
- **Gegeben** nur Google Books liefert zur gescannten ISBN einen Treffer
- **Wenn** der Barcode erkannt ist
- **Dann** zeigt das Auswahlfenster diesen Treffer mit Quelle „Google Books“; Antippen füllt den Manuellen Eintrag wie REQ-062
- **Und** an Google Books wurden nur die ISBN und beim Einzelabruf (REQ-175) die von Google gelieferte Kennung übermittelt, ohne API-Schlüssel

### AK-3 Sprachfilter
- **Gegeben** nur „Deutsch“ gewählt; Google Books liefert G1 (deutsch), G2 (englisch)
- **Wenn** in „Online suchen“ bzw. „Cover online suchen“ gesucht wird
- **Dann** enthält die Anfrage an Google Books die Sprachauswahl, G1 erscheint, G2 nicht

### AK-4 Cover nach Qualität gemischt
- **Gegeben** Cover D1 400 × 600, O1 800 × 1200, G1 1000 × 1500, D2 800 × 1200, alle in gewählter Sprache
- **Wenn** die Cover-Suche abgeschlossen ist
- **Dann** zeigt das Raster G1, O1, D2, D1

### AK-5 Beschriftung und Duplikate
- **Gegeben** G1 ohne Formatangabe, G2 mit „Hardcover“; G3 ist byteidentisch mit O1
- **Wenn** die Cover angezeigt werden
- **Dann** steht unter G1 „Google Books“, unter G2 „Hardcover · Google Books“
- **Und** von O1/G3 erscheint genau ein Cover

### AK-6 Ausfall von Google Books
- **Gegeben** Google Books antwortet mit Fehler, DNB und Open Library liefern Treffer
- **Wenn** gesucht wird
- **Dann** erscheinen deren Treffer ohne Hinweis

## Abgrenzung (nicht Teil dieses REQ)

- API-Schlüssel, Anmeldung bei Google; weitere Quellen; Qualitätsordnung in „Online suchen“.

## Qualitätsanforderungen

- Keine zusätzlichen Nutzerdaten an Google Books (wie REQ-116, REQ-118 AK-16).

## Abhängigkeiten

- REQ-062, REQ-116, REQ-117, REQ-118, REQ-119 (jeweils angepasst).

## Offene Fragen

- Keine.

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-11-30 | Erstellt (S15-5). Inhalte vom CEO am 2026-11-30 im Chat festgelegt. Auslegungen markiert (öffentliche API ohne Schlüssel, Barcode ohne Sprachfilter, Reihenfolge mit drei Quellen, Qualität = Bildfläche, Gleichstand, größtes Google-Bild, Mehr laden, Duplikat auch byteidentisch, Format nur bei zuordenbarer Angabe). Beauftragt (wörtlich): „setze den Sprint 15 so jetzt um“. Status „Abgestimmt“ | Anforderungsmanager |
| 2026-12-23 | Folgeänderung 0.18.4 (Plan 0.18.4, CEO-bestätigt): Einzelabruf des Volumes und Ergänzen fehlender Angaben (REQ-175). Anforderung, AK-2 angepasst. Status unverändert | Anforderungsmanager |
