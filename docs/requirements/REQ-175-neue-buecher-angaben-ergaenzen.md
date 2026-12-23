---
id: REQ-175
titel: Neue Bücher – Maße, Format und Beschreibung aus DNB, Open Library und Google Books ergänzen
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **dass Maße, Format und der Text der Buchrückseite bei neuen Büchern möglichst von selbst ausgefüllt sind**, damit **ich weniger von Hand eintragen muss**.

Quelle: `sprints/sprint-18/plan-0.18.4.md`; Konzept vom CEO am 2026-12-23 bestätigt („Ja sieht gut aus“), Umsetzung beauftragt. „**Auslegung**“ hat der CEO noch nicht gesehen.

CEO (2026-12-23, wörtlich): „es soll auch bitte automatisch im Format hinterlegt werden, also ob es ein Hardcover, Paperback oder Taschenbuch etc. ist.“ Ohne Fund: „dann bleiben die Felder leer sprich verhalten sich wie bisher auch“. Umfang: „nur bei neuen Büchern“. Beschreibung: „Absätze sollen mit übernommen werden für eine bessere Lesbarkeit“.

## Anforderung (Satzschablone)

**Umfang**
- Das System muss beim Barcode-Scan (REQ-062) und bei „Online suchen“ (REQ-117) fehlende Angaben des gewählten Treffers ergänzen. Es ergänzt nicht bei „Cover online suchen“ (REQ-118) und nicht beim Eintrag von Hand.
- Das System darf bereits gespeicherte Bücher dadurch nie verändern.
- Quellen sind ausschließlich DNB, Open Library und Google Books.

**Ergänzen**
- Das System muss Format samt Unterformat, Breite, Höhe, Dicke und Beschreibung, soweit sie dem Treffer fehlen, einzeln aus Treffern anderer Quellen mit derselben ISBN ergänzen. ISBN-10 und ISBN-13 derselben Ausgabe gelten als gleich (**Auslegung**). Vorhandene Werte des Treffers bleiben unverändert.
- Reihenfolge der Quellen: DNB, Open Library, Google Books; für die Beschreibung: Google Books, dann Open Library.
- Das System muss für Maße und formatierte Beschreibung das passende Google-Volume einzeln abrufen. Ein Google-Volume zählt nur bei übereinstimmender ISBN (**Auslegung**). Die Beschreibung aus dem Einzelabruf hat Vorrang vor der unformatierten aus der Trefferliste desselben Volumes; sie gilt nicht als Überschreiben (**Auslegung**).
- Hat der Treffer keine ISBN, ruft das System nur bei einem Google-Treffer dessen eigenes Volume ab, sonst ergänzt es nichts (**Auslegung**).
- Von Open Library zählt nur die Beschreibung der Ausgabe, nicht die des Werks (**Auslegung**).
- Maße von Google Books gelten wie geliefert, Höhe und Breite werden nicht getauscht (**Auslegung**).
- Beruht das Format auf einer Angabe wie „kartoniert“ (REQ-062) ohne Höhe und wird eine Höhe ergänzt, muss das System neu entscheiden: ab 20 cm „Print · Paperback“, sonst „Print · Taschenbuch“ (**Auslegung**). Das gilt auch, wenn die Formatangabe selbst aus einer anderen Quelle ergänzt wurde; maßgeblich ist die endgültige Höhe des Treffers (**Auslegung SM**).
- Findet sich zu einer Angabe nichts, bleibt sie leer. Standardmaße erscheinen dann wie bisher nur als Schätzung und werden nicht gespeichert (REQ-072, REQ-077).

**Zeitpunkt**
- Beim Barcode-Scan muss das System während der Suche ergänzen, bei „Online suchen“ erst nach dem Antippen eines Treffers, mit sichtbarer Ladeanzeige.
- Nach dem Antippen darf das Ergänzen höchstens 6 Sekunden dauern. Danach und bei Fehlern muss das Blatt „Manueller Eintrag“ ohne Hinweis öffnen. Bis dahin eingetroffene Teilergebnisse werden übernommen; ist nichts eingetroffen, öffnet es ohne Ergänzung (**Auslegung SM**).
- Während der Ladeanzeige startet weiteres Antippen nichts. Zurück (REQ-116) bricht das Ergänzen ab; danach öffnet sich kein Blatt „Manueller Eintrag“ mehr (**Auslegung**).

**Beschreibung**
- Das System muss die Beschreibung in reinen Text wandeln: Absätze, Zeilenumbrüche und Listenpunkte werden zu Absätzen bzw. neuen Zeilen (jeder Listenpunkt beginnt in einer neuen Zeile, vor der Liste ist eine Leerzeile erlaubt, **Auslegung SM**), übrige Auszeichnungen entfallen, HTML-Entities werden aufgelöst. Es bleibt höchstens eine Leerzeile in Folge und kein Leerraum am Anfang und Ende. Bleibt nichts übrig, gibt es keine Beschreibung.
- Das System muss die Beschreibung beim Anlegen des Buches als „Worum geht es?“ (REQ-176) speichern. „Klappentext“ bleibt leer. Im Blatt „Manueller Eintrag“ erscheint die Beschreibung nicht.

## Akzeptanzkriterien

### AK-1 Ergänzen beim Barcode-Scan
- **Gegeben** zur gescannten ISBN liefert die DNB nur Titel und Höhe 21,0 cm, Open Library „Hardcover“ und Google Books im Einzelabruf Breite 13,5 cm, Höhe 22,0 cm, Dicke 3,2 cm
- **Wenn** der Nutzer im Auswahlfenster den DNB-Treffer antippt
- **Dann** zeigt der Manuelle Eintrag „Print · Hardcover“ und „13,5 × 21,0 × 3,2 cm“

### AK-2 Vorrang des Treffers und Reihenfolge der Quellen
- **Gegeben** ein Google-Treffer ohne Format, aber mit Dicke 3,0 cm; DNB liefert zur selben ISBN „Hardcover“, Open Library „Paperback“ und Dicke 2,0 cm
- **Wenn** er ergänzt wird
- **Dann** sind Format „Print · Hardcover“ und Dicke 3,0 cm
- **Und** bei einem DNB-Treffer ohne Beschreibung, zu dem Google Books „Text G“ und Open Library „Text O“ liefern, ist die Beschreibung „Text G“; ohne Google-Beschreibung ist sie „Text O“

### AK-3 „Online suchen“ ergänzt nach dem Antippen
- **Gegeben** ein Treffer mit ISBN ohne Maße, Google Books liefert sie im Einzelabruf
- **Wenn** die Trefferliste angezeigt wird
- **Dann** gab es noch keinen Einzelabruf
- **Und** nach dem Antippen erscheint die Ladeanzeige, danach das Blatt „Manueller Eintrag“ mit den Maßen

### AK-4 Nur dieselbe Ausgabe
- **Gegeben** ein Treffer mit ISBN-13 9783551551672
- **Wenn** Google Books ein Volume mit ISBN-10 3551551677 und eines mit anderer ISBN liefert
- **Dann** wird nur aus dem ersten ergänzt

### AK-5 Treffer ohne ISBN
- **Gegeben** ein Google-Treffer ohne ISBN, im zweiten Durchlauf ein DNB-Treffer ohne ISBN
- **Wenn** der Nutzer ihn in „Online suchen“ antippt
- **Dann** wird nur dessen eigenes Volume abgerufen bzw. nichts ergänzt

### AK-6 Frist und Fehler
- **Gegeben** die Abfragen nach dem Antippen antworten nicht, im zweiten Durchlauf mit Fehler
- **Wenn** 6 Sekunden vergangen sind bzw. der Fehler eintritt
- **Dann** öffnet sich das Blatt „Manueller Eintrag“ mit den Angaben des Treffers, ohne Ergänzung und ohne Hinweis
- **Und** hat bis zum Fristablauf nur Open Library geantwortet und die Dicke 3,2 cm geliefert, ist diese übernommen (**Auslegung SM**)

### AK-7 Doppeltes Antippen und Zurück
- **Gegeben** die Ladeanzeige ist sichtbar
- **Wenn** der Nutzer erneut einen Treffer antippt
- **Dann** startet keine weitere Abfrage und das Blatt „Manueller Eintrag“ öffnet sich nur einmal
- **Und** geht er stattdessen zurück, öffnet es sich auch nach Eintreffen der Antworten nicht

### AK-8 Weicher Einband mit ergänzter Höhe
- **Gegeben** ein Treffer „kartoniert“ ohne Höhe
- **Wenn** die Höhe 20,0 cm bzw. 19,9 cm ergänzt wird
- **Dann** ist das Format „Print · Paperback“ bzw. „Print · Taschenbuch“
- **Und** hat ein Treffer ohne Format die Höhe 21,0 cm und wird „kartoniert“ aus einer anderen Quelle ohne Höhe ergänzt, ist das Format „Print · Paperback“ (**Auslegung SM**)

### AK-9 Nichts gefunden
- **Gegeben** keine Quelle liefert Maße, Format oder Beschreibung
- **Wenn** das Buch hinzugefügt wird
- **Dann** sind Format, Maße und „Worum geht es?“ nicht gespeichert, und die Zeile „Maße“ verhält sich wie bisher (REQ-072)

### AK-10 Beschreibung als Text mit Absätzen
- **Gegeben** die Beschreibung `<p>Mira &amp; Jon</p><p><b>Teil 1</b><br>Das Meer</p><ul><li>Mut</li></ul>`
- **Wenn** sie übernommen wird
- **Dann** steht „Mira & Jon“ in einem eigenen Absatz, „Teil 1“ und „Das Meer“ in zwei Zeilen und „Mut“ in einer neuen Zeile (davor ist eine Leerzeile erlaubt, **Auslegung SM**), ohne Tags und ohne mehr als eine Leerzeile in Folge
- **Und** `<p> </p>` ergibt keine Beschreibung

### AK-11 Übernahme in das neue Buch
- **Gegeben** ein übernommener Treffer mit Beschreibung
- **Wenn** das Blatt „Manueller Eintrag“ offen ist
- **Dann** ist die Beschreibung dort nicht zu sehen
- **Und** nach „Hinzufügen“ steht sie im Notizbuch unter „Worum geht es?“, auch nach Neustart, und „Klappentext“ ist leer

### AK-12 Vorhandene Bücher bleiben unverändert
- **Gegeben** ein gespeichertes Buch ohne Maße, Format und Texte
- **Wenn** die App aktualisiert, das Buch geöffnet oder dafür „Cover online suchen“ benutzt wird
- **Dann** sind Maße, Format und Texte weiterhin leer

## Abgrenzung (nicht Teil dieses REQ)

- Thalia als Datenquelle (CEO-Entscheidung 2026-12-23).
- Nachträgliches Ergänzen vorhandener Bücher.
- Automatisches Füllen des Klappentexts.
- Ergänzen weiterer Angaben (z. B. Verlag, Preis, Seiten).

## Qualitätsanforderungen

- Datenschutz: Für das Ergänzen gehen nur die ISBN und die von der Quelle gelieferte Kennung an die Dienste, keine Angaben des Nutzers oder seiner Bücher.

## Abhängigkeiten

- **REQ-062, REQ-072, REQ-116, REQ-117, REQ-130** (angepasst), **REQ-077, REQ-118** (unverändert), **REQ-176**, ADR-0002, ADR-0003.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-23 | Erstellt aus den CEO-Entscheidungen vom 2026-12-23 (Plan 0.18.4), Konzept bestätigt („Ja sieht gut aus“) und beauftragt. Auslegungen markiert. Status „In Umsetzung“ (Festlegung Scrum Master) | Anforderungsmanager |
| 2026-12-23 | Auslegungen des Scrum Masters nachgetragen: Teilergebnisse bei Fristablauf (AK-6), ergänzter weicher Einband nach endgültiger Höhe (AK-8), Listenpunkte (AK-10). Vom CEO noch nicht gesehen. Status unverändert | Anforderungsmanager |
