---
id: REQ-126
titel: Duplikatsprüfung beim Anlegen eines Buches mit Rückfrage
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **beim Anlegen gewarnt werden, wenn ich das Buch schon habe**, damit **ich keine ungewollten Doppelungen erzeuge**.

CEO (2026-11-30, im Chat festgelegt): Prüfung beim Speichern eines neuen Buches auf allen Wegen (manuell, Barcode-Scan, Online-Suche). Duplikat = gleiche ISBN; hat eines der beiden Bücher keine ISBN, zählen Titel und Autor (ohne Unterschied bei Groß-/Kleinschreibung, Leerzeichen und Satzzeichen). Auch bei anderem Format wird nachgefragt; die Abfrage zeigt das vorhandene Buch mit Cover, Titel und Format. Knöpfe „Trotzdem anlegen“, „Vorhandenes öffnen“, „Abbrechen“ (zurück in die Eingabe, nichts geht verloren).

## Anforderung (Satzschablone)

**Zeitpunkt**
- Wenn der Nutzer im Blatt „Manueller Eintrag“ „Hinzufügen“ antippt und die Pflichtangaben erfüllt sind (REQ-031), muss das System vor dem Anlegen prüfen, ob ein Duplikat vorhanden ist. Das gilt für alle Wege, die dort enden: manuell (REQ-030), Barcode-Scan (REQ-062), Online-Suche (REQ-117) (**Auslegung**: alle Wege enden im Manuellen Eintrag).
- Ohne Duplikat legt das System das Buch wie bisher ohne Rückfrage an.

**Duplikat-Regel**
- Haben beide Bücher eine ISBN, ist das vorhandene Buch genau dann ein Duplikat, wenn die ISBNs gleich sind. ISBN-10 und die zugehörige ISBN-13 gelten als gleich; Bindestriche, Leerzeichen und Groß-/Kleinschreibung von „X“ werden ignoriert (**Auslegung**). Gleiche Titel bei verschiedenen ISBNs sind kein Duplikat (**Auslegung**).
- Hat eines der beiden Bücher keine ISBN, ist es ein Duplikat, wenn Titel und Autor nach Angleichung übereinstimmen. Angleichung: Groß-/Kleinschreibung, Leerzeichen und Satzzeichen werden ignoriert; Umlaute und Akzente bleiben unterschieden (**Auslegung**). Fehlt bei beiden der Autor, entscheidet der Titel allein; fehlt er nur bei einem, ist es kein Duplikat (**Auslegung**). Seit 0.16.1 (REQ-156) ist „Autor“ der aus Vorname und Nachname zusammengesetzte Name „Vorname Nachname“, unabhängig von der Aufteilung auf die Felder.
- Format, Lesestatus und alle übrigen Angaben spielen keine Rolle.

**Rückfrage**
- Bei einem Duplikat muss das System das Buch nicht anlegen und ein Fenster mit dem Text „Dieses Buch hast du schon“ (**Auslegung**: Wortlaut) anzeigen. Es zeigt das vorhandene Buch mit Cover (sonst Cover-Platzhalter, REQ-010), Titel und Format (z. B. „Print · Hardcover“; ohne Format entfällt die Zeile, **Auslegung**).
- Gibt es mehrere Duplikate, zeigt das System das zuletzt eingetragene (REQ-041) (**Auslegung**).
- Knöpfe in dieser Reihenfolge: „Trotzdem anlegen“, „Vorhandenes öffnen“, „Abbrechen“.
- „Trotzdem anlegen“: Das System legt das Buch mit allen Eingaben und vorgemerkten Bildern an, genau wie ohne Duplikat (REQ-031).
- „Vorhandenes öffnen“: Das System legt nichts an, verwirft die Eingaben, schließt das Blatt und öffnet die Buchdetails des vorhandenen Buches; deren Zurück-Pfeil führt zur Seite „Bücher“ (**Auslegung**).
- „Abbrechen“, Antippen außerhalb des Fensters und Android-Zurück: Das System schließt nur das Fenster; das Blatt „Manueller Eintrag“ zeigt alle Eingaben und vorgemerkten Bilder unverändert, es wird nichts angelegt (**Auslegung**: Schließwege).

## Akzeptanzkriterien

### AK-1 Gleiche ISBN, auch ISBN-10/13 und Bindestriche
- **Gegeben** vorhanden ist ein Buch mit ISBN „978-3-551-55167-2“
- **Wenn** der Nutzer ein Buch mit ISBN „9783551551672“, im zweiten Durchlauf mit der zugehörigen ISBN-10 „3-551-55167-7“ hinzufügen will
- **Dann** erscheint jeweils die Rückfrage, und es ist noch kein neues Buch angelegt

### AK-2 Verschiedene ISBN trotz gleichem Titel
- **Gegeben** vorhanden ist „Fourth Wing“ von „Rebecca Yarros“ mit ISBN A
- **Wenn** der Nutzer „Fourth Wing“ von „Rebecca Yarros“ mit ISBN B hinzufügt
- **Dann** wird das Buch ohne Rückfrage angelegt

### AK-3 Ohne ISBN: Titel und Autor angeglichen
- **Gegeben** vorhanden ist „Fourth Wing“ von „Rebecca Yarros“ mit ISBN A
- **Wenn** der Nutzer ohne ISBN „fourth-wing“ mit Vorname „REBECCA “ und Nachname „ YARROS.“ hinzufügen will
- **Dann** erscheint die Rückfrage
- **Und** bei Titel „Fourth Wing“ mit Vorname „Jennifer L.“ und Nachname „Armentrout“ erscheint keine Rückfrage

### AK-4 Anderes Format zählt als Duplikat
- **Gegeben** vorhanden ist ein Buch mit ISBN X, Format „Print · Hardcover“, mit Cover
- **Wenn** der Nutzer dieselbe ISBN mit Format „E-Book“ hinzufügen will
- **Dann** zeigt die Rückfrage das Cover, den Titel und „Print · Hardcover“ des vorhandenen Buches sowie die Knöpfe „Trotzdem anlegen“, „Vorhandenes öffnen“, „Abbrechen“

### AK-5 Trotzdem anlegen
- **Gegeben** die Rückfrage ist offen
- **Wenn** der Nutzer „Trotzdem anlegen“ antippt
- **Dann** gibt es beide Bücher, das neue mit allen Eingaben und vorgemerktem Cover

### AK-6 Vorhandenes öffnen
- **Gegeben** die Rückfrage ist offen
- **Wenn** der Nutzer „Vorhandenes öffnen“ antippt
- **Dann** sind die Buchdetails des vorhandenen Buches offen und es wurde kein neues Buch angelegt

### AK-7 Abbrechen behält die Eingaben
- **Gegeben** im Manuellen Eintrag sind Titel, Autor, ISBN eingetragen und ein Cover vorgemerkt; die Rückfrage ist offen
- **Wenn** der Nutzer „Abbrechen“ antippt, im zweiten Durchlauf Android-Zurück betätigt
- **Dann** ist das Blatt „Manueller Eintrag“ mit allen Eingaben und dem vorgemerkten Cover sichtbar und kein Buch wurde angelegt

### AK-8 Alle Wege
- **Gegeben** vorhanden ist ein Buch mit ISBN X
- **Wenn** der Nutzer X per Barcode-Scan, im zweiten Durchlauf per „Online suchen“ übernimmt und „Hinzufügen“ antippt
- **Dann** erscheint jeweils die Rückfrage

## Abgrenzung (nicht Teil dieses REQ)

- Prüfung beim Ändern vorhandener Bücher (REQ-063, REQ-094).
- Zusammenführen von Duplikaten; Suche nach bereits vorhandenen Duplikaten.

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).

## Abhängigkeiten

- REQ-030, REQ-031, REQ-032, REQ-041, REQ-062, REQ-063, REQ-117, REQ-010.

## Offene Fragen

- Keine.

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-11-30 | Erstellt (S15-1). Inhalte vom CEO am 2026-11-30 im Chat festgelegt. Auslegungen markiert (Prüfung bei „Hinzufügen“, ISBN-Normalisierung, Angleichung ohne Umlaut-Gleichsetzung, Autor fehlt, Wortlaut, mehrere Duplikate, Rückwege). Beauftragt (wörtlich): „setze den Sprint 15 so jetzt um“. Status „Abgestimmt“ | Anforderungsmanager |
| 2026-12-07 | Nacharbeit 0.16.1, Punkt 12: Autor besteht aus Vorname und Nachname (REQ-156); Vergleich über „Vorname Nachname“. Anforderung ergänzt, AK-3 auf zwei Felder umgestellt. CEO (2026-12-07): „starte komplett mit der Umsetzung“. Status unverändert | Anforderungsmanager |
