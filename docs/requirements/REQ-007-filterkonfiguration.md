---
id: REQ-007
titel: Filterkonfiguration unabhängig von der Darstellung
status: Implementiert
prioritaet: Must
art: randbedingung
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **CEO** möchte ich, **dass die Filter der Seite „Bücher“ aus einer flexiblen, von der Darstellung unabhängigen Filterkonfiguration erzeugt werden**, damit **ich im Laufe der Entwicklung ohne größere Änderungen Filter hinzufügen, umbenennen, entfernen und neu sortieren kann**.

Vorgabe des CEO (wörtlich, Auszug): „Ich möchte im Laufe der Entwicklung selbst festlegen, welche Filter überhaupt existieren, wie sie heißen und welche Bücher sie anzeigen.“ und „Erstelle eine flexible Datenstruktur für diese Filter, sodass ich später ohne größere Änderungen weitere Filter hinzufügen, umbenennen, entfernen oder neu sortieren kann im Laufe des Entwicklungsprozesses.“

## Anforderung (Satzschablone)

**Filterkonfiguration**
- Das System muss die Filter der Filterleiste (REQ-006) aus einer Filterkonfiguration erzeugen.
- Das System muss die Filterkonfiguration unabhängig von der visuellen Darstellung verwalten. Die Filterkonfiguration enthält keine Angaben zur Darstellung; die Darstellung enthält keine fest eingebauten Filter.
- Das System muss die Filterkonfiguration an einer zentralen Stelle festlegen.
- Das System muss je Filter in der Filterkonfiguration mindestens festlegen: den Namen (Beschriftung), die Position in der Reihenfolge und die zugeordnete Filterlogik.
- Das System muss eine beliebige Anzahl von Filtern in der Filterkonfiguration ermöglichen.
- Das System muss die Reihenfolge der Filter über die Filterkonfiguration festlegen.
- Das System muss es ermöglichen, Filter hinzuzufügen, umzubenennen, zu entfernen und neu zu sortieren, indem ausschließlich die Filterkonfiguration geändert wird.

**Pflege der Filterkonfiguration**
- Die Filterkonfiguration wird ausschließlich in der Entwicklung gepflegt: Der CEO gibt Änderungen im Chat vor, der Entwickler ändert die Filterkonfiguration (CEO: „Die Filter werden nur hier in der Entwicklung bearbeitet.“).
- Das System darf dem Nutzer keine Möglichkeit bieten, die Filterkonfiguration in der App zu ändern (CEO: „Die App soll dafür keine Anpassungsmöglichkeiten bekommen.“). Ausnahme seit 0.18.5 (CEO 2026-12-25): Der Nutzer kann die Reihenfolge der Pillen festlegen (REQ-180). Sie wird getrennt gespeichert und hat Vorrang vor der Reihenfolge der Filterkonfiguration.

**Aktuelle Filterkonfiguration (vom CEO festgelegt)**

| Position | Name | standardmäßig aktiv | Filterlogik |
|---|---|---|---|
| 1 | Alle | nein | alle Bücher, unabhängig vom Lesestatus (REQ-039) |
| 2 | Für dich | ja | Seite „Bücher“ mit den Abschnitten, die der Nutzer im Blatt „„Für dich“ anpassen“ als sichtbar gewählt hat (REQ-114; Standard: alle) |
| 3 | Gerade am Lesen | nein | Bücher mit Lesestatus *am lesen* (REQ-042) |
| 4 | Noch zu lesen | nein | Bücher gemäß Abschnittszuordnung „Noch zu lesen“ (REQ-009, REQ-040) |
| 5 | Wunschliste | nein | Bücher mit Lesestatus *Wunschliste* (REQ-179) |

**Filterlogik (Rahmen, noch nicht ausgearbeitet)**
- Die Filterlogik je Filter arbeitet der CEO später pro Filter separat aus, einschließlich der Frage, welchen Teil der Seite der Filter beeinflusst (CEO: „ja, dies arbeiten wir aber pro Filter separat aus“).
- Grundlage für die spätere Auswahl der Bücher ist laut CEO der Lesestatus, den der Nutzer später in den Buchdetails angibt (CEO: „In den Buchdetails kann ich später einen Status angeben.“). Vorgesehene Werte (CEO: „Diese werden vorerst sein“): ungelesen, am lesen, gelesen, abgebrochen, Wunschliste (siehe Glossar „Lesestatus“).
- Welcher Filter welche Lesestatus auswählt, ist nicht festgelegt und nicht Teil dieses REQ.
- Ausnahme seit 2026-11-12: Die Filterlogik von „Alle“ und „Noch zu lesen“ bestimmt die Bücher der Übersichten (REQ-036, REQ-039, REQ-040). Auf der Seite „Bücher“ selbst gilt weiterhin:
- Im Grundgerüst bewirkt die Filterlogik keines Filters etwas Sichtbares (CEO: „aktuell soll […] erstmal nichts passieren, außer, dass ein Filter aktiv angezeigt wird.“). Die Zuordnung je Filter besteht trotzdem als Anknüpfungspunkt für die spätere Ausarbeitung.

## Akzeptanzkriterien

AK-1 bis AK-6 gelten ohne vom Nutzer gespeicherte Reihenfolge der Pillen (sonst REQ-180).

### AK-1 Filterleiste entspricht der Filterkonfiguration
- **Gegeben** die aktuelle Filterkonfiguration (Tabelle oben)
- **Wenn** die Filterleiste angezeigt wird
- **Dann** zeigt sie genau die Filter der Filterkonfiguration mit deren Namen in deren Reihenfolge

### AK-2 Filter hinzufügen nur über die Konfiguration
- **Gegeben** in der Filterkonfiguration wird ein weiterer Filter ergänzt
- **Wenn** die Filterleiste angezeigt wird
- **Dann** erscheint der neue Filter an der in der Konfiguration festgelegten Position
- **Und** dafür wurde nur die Filterkonfiguration geändert

### AK-3 Filter umbenennen nur über die Konfiguration
- **Gegeben** in der Filterkonfiguration wird der Name eines Filters geändert
- **Wenn** die Filterleiste angezeigt wird
- **Dann** trägt der Filter den neuen Namen
- **Und** dafür wurde nur die Filterkonfiguration geändert

### AK-4 Filter entfernen nur über die Konfiguration
- **Gegeben** in der Filterkonfiguration wird ein Filter entfernt
- **Wenn** die Filterleiste angezeigt wird
- **Dann** ist der entfernte Filter nicht mehr enthalten und die übrigen Filter behalten ihre Reihenfolge
- **Und** dafür wurde nur die Filterkonfiguration geändert

### AK-5 Filter neu sortieren nur über die Konfiguration
- **Gegeben** in der Filterkonfiguration wird die Reihenfolge der Filter geändert
- **Wenn** die Filterleiste angezeigt wird
- **Dann** stehen die Filter in der neuen Reihenfolge
- **Und** dafür wurde nur die Filterkonfiguration geändert

### AK-6 Beliebige Anzahl
- **Gegeben** eine Filterkonfiguration mit deutlich mehr Filtern als in der aktuellen Konfiguration (z. B. zehn)
- **Wenn** die Filterleiste angezeigt wird
- **Dann** enthält sie alle diese Filter in der festgelegten Reihenfolge

### AK-7 Konfiguration unabhängig von der Darstellung
- **Gegeben** die Filterkonfiguration
- **Wenn** ihr Inhalt geprüft wird
- **Dann** enthält sie keine Darstellungsangaben (z. B. Farben, Maße, Formen)
- **Und** die Darstellung der Filterleiste enthält keine fest eingebauten Filternamen

### AK-8 Jeder Filter hat eine zugeordnete Filterlogik
- **Gegeben** die Filterkonfiguration
- **Wenn** ein beliebiger Filter darin betrachtet wird
- **Dann** ist ihm eine Filterlogik zugeordnet, die beim Antippen des Filters ausgelöst wird (REQ-006, AK-10)
- **Und** im Grundgerüst bewirkt diese Filterlogik keine sichtbare Änderung der Seite „Bücher“ (Ausnahme „Alle“: öffnet die Übersicht, REQ-039)

### AK-9 Keine Bearbeitung der Filterkonfiguration in der App
- **Gegeben** die App ist geöffnet
- **Wenn** der Nutzer die gesamte App einschließlich der Seite „Bücher“ betrachtet
- **Dann** gibt es keine Möglichkeit, Filter hinzuzufügen, umzubenennen oder zu entfernen
- **Und** neu sortieren lassen sie sich nur im Blatt „„Für dich“ anpassen“ unter „Pillen“ (REQ-180)

## Abgrenzung (nicht Teil dieses REQ)

- Inhalt der Filterlogik je Filter (welche Bücher, welcher Teil der Seite). Wird pro Filter separat ausgearbeitet.
- Eine Bearbeitung der Filterkonfiguration durch den Nutzer in der App (CEO: „Die App soll dafür keine Anpassungsmöglichkeiten bekommen.“).
- Die Zahl, die im Referenzbild hinter einem Filter steht. Sie ist kein Bestandteil eines Filters (CEO: „Die Zahl hinter dem Filter soll ignoriert werden.“).
- Erfassung des Lesestatus in den Buchdetails (CEO: „später“).
- Darstellung und Bedienung der Filterleiste (REQ-006).

## Qualitätsanforderungen

- Keine. Der CEO hat keine messbaren Qualitätsvorgaben genannt.

## Abhängigkeiten

- **REQ-006 (Filterleiste):** stellt die Filter dieser Konfiguration dar und löst ihre Filterlogik aus.
- **Lesestatus (Glossar):** Grundlage der späteren Filterlogik. Ein eigener REQ entsteht, sobald der CEO die Buchdetails definiert.
- **ADR-0002 (Speicherzugriff nur über Repository-Schnittstellen):** zu beachten, falls die Filterkonfiguration gespeichert wird.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. Nummern entsprechen der Fragenliste an den CEO vom 2026-11-09. -->

- Keine.

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-11-09 | Erstellt (Entwurf aus der Vorgabe des CEO, Punkte 1 bis 3 und 10, flexible Datenstruktur, Antworten zu Filtern, Reihenfolge, Standardfilter und Lesestatus) | Anforderungsmanager |
| 2026-11-09 | Antworten des CEO eingearbeitet. F1: Priorität „Must“ bestätigt, Vorläufigkeitsvermerk entfernt. F7: Filterkonfiguration wird nur in der Entwicklung gepflegt, keine Bearbeitung in der App (neuer Abschnitt „Pflege der Filterkonfiguration“, neu AK-9, Abgrenzung ergänzt); Zahl hinter Filtern wird ignoriert (Abgrenzung). Filterlogik bewirkt im Grundgerüst nichts Sichtbares, Zuordnung bleibt als Anknüpfungspunkt (AK-8 ergänzt). Keine offenen Fragen mehr; Status bleibt „Entwurf“ bis zur ausdrücklichen Bestätigung durch den CEO | Anforderungsmanager |
| 2026-11-09 | Vom CEO bestätigt („ja“), Status „Abgestimmt“. Inhalt unverändert | Anforderungsmanager |
| 2026-11-12 | CEO-Antworten zu REQ-039/REQ-040: neuer Filter „Alle“ an Position 1 („an erster Stelle vor "Für Dich"“), Filterlogik „alle Bücher“; Filterlogik „Noch zu lesen“ = Abschnittszuordnung (wirkt in den Übersichten). Tabelle, Filterlogik-Rahmen und AK-8 angepasst. REQ nicht eingefroren; Statuswechsel durch den Scrum Master | Anforderungsmanager |
| 2026-11-12 | CEO-Antwort Runde 3: „Für dich“ = Seite „Bücher“ wie gehabt, „Gerade am Lesen“ = Status *am lesen* (REQ-042). Tabelle angepasst | Anforderungsmanager |
| 2026-11-25 | Filterlogik „Für dich“: zeigt nur die im Blatt „„Für dich“ anpassen“ gewählten Abschnitte (REQ-114). Das ist eine Einstellung der Abschnitte, keine Bearbeitung der Filterkonfiguration; AK-9 gilt unverändert. AKs unverändert, Status unverändert | Anforderungsmanager |
| 2026-12-25 | Mini-Änderung 0.18.5 (REQ-179, REQ-180): Filter „Wunschliste“ an Position 5; Nutzer kann die Reihenfolge der Pillen ändern (CEO: „die Reihenfolge der Pillen festlegen und jederzeit ändern“). Anforderung, Tabelle, AK-9 angepasst, Geltung von AK-1 bis AK-6 ergänzt. Status unverändert | Anforderungsmanager |
