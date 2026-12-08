---
id: REQ-149
titel: Menü „Aktuelle Seite“ – Zeile „Gelesen am“ mit Monatsansicht, Fortschritt für einen früheren Tag nachtragen
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **im Menü „Aktuelle Seite“ den Tag wählen, an dem ich gelesen habe**, damit **ich vergessene Lesetage nachtragen kann und Statistik, Lesetage und Serie stimmen**.

Quelle: Nacharbeit 0.16.1, Punkt 3 (`sprints/sprint-16/nacharbeit-0.16.1.md`, Projekt-Dokument `claude/feedback-0.16.1.md`). CEO (2026-12-07): „super wichtig“. Nachtrag zwischen Sitzungen vom CEO mit „ja“ bestätigt. Gestaltung (CEO wörtlich): „Bitte perfekt runde Kreise, keine Ellipsen. Lieber den Kalender etwas kleiner (immer rechtsbündig!)“. Beauftragt (wörtlich, 2026-12-07): „starte komplett mit der Umsetzung“.

## Anforderung (Satzschablone)

**Zeile „Gelesen am“**
- Das System muss im Menü „Aktuelle Seite“ (REQ-024) direkt unter dem Eingabefeld die Zeile „Gelesen am“ anzeigen. Rechts steht das gewählte Datum; beim Öffnen des Menüs ist immer heute gewählt.
- **Auslegung:** Ist heute gewählt, steht rechts „Heute“, sonst das Datum als „TT.MM.JJJJ“, z. B. „06.12.2026“.
- Das gilt überall, wo das Menü „Aktuelle Seite“ geöffnet wird, also in den Buchdetails (REQ-024) und auf der Startseite (REQ-102).

**Monatsansicht**
- Wenn der Nutzer die Zeile „Gelesen am“ antippt, muss das System darunter eine Monatsansicht aufklappen. Erneutes Antippen der Zeile klappt sie wieder zu (**Auslegung**).
- Die Monatsansicht zeigt beim Aufklappen den Monat des gewählten Datums, mit Monatsname und Jahr, den Wochentagen ab Montag (**Auslegung**) und den Pfeilen „‹“ und „›“ zum Blättern um einen Monat.
- Zukünftige Tage sind gesperrt und lassen sich nicht wählen. „›“ ist im aktuellen Monat nicht bedienbar (**Auslegung**).
- Heute ist umrandet. Das gewählte Datum ist als gefüllter Kreis in Farbrubrik „Primär“ hervorgehoben (**Auslegung**).
- Ein Punkt markiert jeden Tag, an dem es für dieses Buch mindestens eine Sitzung gibt (**Auslegung**).
- Antippen eines erlaubten Tages wählt ihn, zeigt ihn in der Zeile „Gelesen am“ und klappt die Monatsansicht zu (**Auslegung**).
- Es gibt nur ein Datum, keine Uhrzeit.

**Gestaltung** (CEO wörtlich: „Bitte perfekt runde Kreise, keine Ellipsen. Lieber den Kalender etwas kleiner (immer rechtsbündig!)“)
- Alle Tagesmarkierungen (Umrandung von heute, gewählter Tag, Punkt) müssen exakt kreisrund sein, also gleich breit wie hoch.
- Die Monatsansicht ist schmaler als die Breite des Menüs und steht rechtsbündig unter der Zeile „Gelesen am“.
- **Auslegung:** „etwas kleiner“ heißt höchstens 85 % der Inhaltsbreite des Menüs; die genaue Größe prüft der CEO im Prototyp.

**Sichern mit gewähltem Datum**
- Eine Sitzung für heute erhält wie bisher den Zeitpunkt des Sicherns (REQ-024).
- Eine Sitzung für einen früheren Tag erhält das gewählte Datum mit der festen Uhrzeit 12:00, damit Statistik und Kalender sie diesem Tag zuordnen (**Auslegung**). Gibt es am selben Tag mehrere Sitzungen mit gleichem Zeitpunkt, gilt die Reihenfolge des Anlegens (**Auslegung**).
- Sitzungen werden immer in zeitlicher Reihenfolge ausgewertet, nicht in der Reihenfolge des Anlegens.
- **Fall A, keine spätere Sitzung:** Gibt es für das Buch keine Sitzung an einem Tag nach dem gewählten Datum, verhält sich „Sichern“ genau wie in REQ-024: Der Fortschritt wird zur aktuellen Seite bzw. zum Prozentwert. Eine Sitzung entsteht nur, wenn der Fortschrittsanteil gegenüber dem gespeicherten Stand steigt (REQ-024). Einziger Unterschied ist das Datum der Sitzung.
- **Fall B, Nachtrag zwischen Sitzungen** (CEO „ja“): Gibt es eine Sitzung an einem späteren Tag, bleibt die aktuelle Seite bzw. der Prozentwert des Buches unverändert. Das System legt für den gewählten Tag eine Sitzung mit dem eingegebenen Fortschritt an.
  - Der eingegebene Fortschrittsanteil muss größer sein als der der zeitlich vorherigen Sitzung (ohne vorherige Sitzung: größer als 0). Er darf höchstens so groß sein wie der der nächsten späteren Sitzung (**Auslegung**).
  - Sonst speichert das System nichts, hebt das Eingabefeld hervor wie das ungültige Feld im Blatt „ISBN“ (REQ-063) und lässt das Menü offen (**Auslegung**).
  - Ein leeres Eingabefeld speichert in Fall B nichts und schließt das Menü (**Auslegung**). Den gespeicherten Fortschritt entfernt es nur in Fall A (REQ-024, REQ-093).
- Beispiel des CEO: Heute ist Seite 250 eingetragen. Wird für gestern 214 nachgetragen, bleibt die aktuelle Seite 250. Gestern zählt als Lesetag mit den Seiten bis 214.

**Wirkung auf Statistik, Lesetage, Serie und Kalender**
- Statistik, Lesetage, Serie und Kalender (REQ-026, REQ-027, REQ-084, REQ-086 bis REQ-089) müssen mit der zeitlichen Reihenfolge der Sitzungen rechnen.
- Die gelesenen Seiten einer Sitzung ergeben sich aus der Differenz zur zeitlich vorherigen Sitzung des Buches (ohne vorherige Sitzung: zu 0).
- Ein nachgetragener Tag zählt als Lesetag.

## Akzeptanzkriterien

### AK-1 Zeile „Gelesen am“, Standard heute
- **Gegeben** heute ist der 07.12.2026, ein Buch mit 400 Seiten
- **Wenn** der Nutzer das Menü „Aktuelle Seite“ in den Buchdetails öffnet, im zweiten Durchlauf auf der Startseite (REQ-102)
- **Dann** steht direkt unter dem Eingabefeld die Zeile „Gelesen am“ mit „Heute“
- **Und** nachdem zuvor der 05.12.2026 gewählt und das Menü ohne Sichern geschlossen wurde, zeigt sie beim erneuten Öffnen wieder „Heute“

### AK-2 Monatsansicht
- **Gegeben** heute ist der 07.12.2026, das Buch hat Sitzungen am 02.12.2026 und am 05.12.2026, das Menü ist offen
- **Wenn** der Nutzer „Gelesen am“ antippt
- **Dann** klappt eine Monatsansicht „Dezember 2026“ mit „‹“ und „›“ auf
- **Und** der 07.12. ist umrandet, der 02.12. und 05.12. tragen einen Punkt, der 08.12. bis 31.12. sind gesperrt, „›“ ist nicht bedienbar
- **Und** nach „‹“ zeigt sie „November 2026“, alle Tage sind wählbar

### AK-3 Tag wählen
- **Gegeben** die Monatsansicht „Dezember 2026“ ist aufgeklappt
- **Wenn** der Nutzer den 06.12. antippt, im zweiten Durchlauf den gesperrten 10.12.
- **Dann** zeigt die Zeile „Gelesen am“ „06.12.2026“ und die Monatsansicht ist zugeklappt
- **Und** im zweiten Durchlauf bleibt „Heute“ gewählt

### AK-4 Kreisrund und rechtsbündig
- **Gegeben** die Monatsansicht ist aufgeklappt, heute, ein gewählter Tag und ein Tag mit Punkt sind sichtbar
- **Wenn** die Markierungen und die Monatsansicht gemessen werden
- **Dann** ist bei jeder Markierung die Breite gleich der Höhe (± 0,5 px)
- **Und** die Monatsansicht ist schmaler als die Inhaltsbreite des Menüs, und ihr rechter Rand liegt bündig mit dem rechten Rand der Zeile „Gelesen am“

### AK-5 Nachtragen ohne spätere Sitzung
- **Gegeben** ein Buch mit 400 Seiten, aktuelle Seite 100 aus einer Sitzung am 03.12.2026, heute ist der 07.12.2026
- **Wenn** der Nutzer den 05.12.2026 wählt, 150 einträgt und „Sichern“ antippt
- **Dann** ist die aktuelle Seite 150
- **Und** es gibt eine neue Sitzung am 05.12.2026 um 12:00 mit 150

### AK-6 Nachtrag zwischen Sitzungen (Beispiel des CEO)
- **Gegeben** ein Buch mit 400 Seiten; Sitzung am 05.12.2026 mit Seite 180, Sitzung heute (07.12.2026) mit Seite 250; aktuelle Seite 250
- **Wenn** der Nutzer den 06.12.2026 wählt, 214 einträgt und „Sichern“ antippt
- **Dann** ist die aktuelle Seite weiterhin 250
- **Und** es gibt eine Sitzung am 06.12.2026 um 12:00 mit 214

### AK-7 Statistik rechnet in zeitlicher Reihenfolge
- **Gegeben** der Stand nach AK-6
- **Wenn** die Statistik (REQ-084, REQ-086, REQ-087) und der Kalender (REQ-088) für Dezember 2026 betrachtet werden
- **Dann** zählen für den 05.12. 180 Seiten, für den 06.12. 34 Seiten und für den 07.12. 36 Seiten
- **Und** der 06.12. ist ein Lesetag, die Serie bis heute umfasst 05.12. bis 07.12. (3 Tage), und der Kalender zeigt das Buch am 06.12.

### AK-8 Ungültiger Nachtrag
- **Gegeben** Sitzungen am 05.12.2026 mit 180 und am 07.12.2026 mit 250
- **Wenn** der Nutzer den 06.12.2026 wählt und 260 bzw. (zweiter Durchlauf) 170 einträgt und „Sichern“ antippt
- **Dann** ist das Eingabefeld hervorgehoben, das Menü bleibt offen, es entsteht keine Sitzung und die aktuelle Seite bleibt 250

### AK-9 Modus „%“
- **Gegeben** ein Buch mit 400 Seiten im Modus „%“, Sitzung heute mit 50 %
- **Wenn** der Nutzer für gestern 30 einträgt und „Sichern“ antippt
- **Dann** bleibt der Prozentwert 50 und es gibt gestern eine Sitzung mit 30 %

## Abgrenzung (nicht Teil dieses REQ)

- Uhrzeit wählen, Sitzungen bearbeiten oder löschen.
- Nachtragen in der Zukunft.
- Ändern von „Beendet am“ (REQ-085).

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).
- Die zeitliche Auswertung der Sitzungen muss als reine Logik ohne Oberfläche testbar sein (**Auslegung**).

## Abhängigkeiten

- **REQ-024** (Menü „Aktuelle Seite“; angepasst), **REQ-102** (Menü von der Startseite), **REQ-026, REQ-027, REQ-084, REQ-086 bis REQ-089, REQ-103, REQ-108, REQ-109** (Auswertung der Sitzungen), **REQ-063** (Hervorhebung), **REQ-093** (Leeren), ADR-0002.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-07 | Erstellt aus Nacharbeit 0.16.1, Punkt 3. CEO (2026-12-07): „super wichtig“, Nachtrag zwischen Sitzungen „ja“, Gestaltung wörtlich übernommen. Beauftragt (wörtlich): „starte komplett mit der Umsetzung“. Auslegungen markiert (Anzeige „Heute“/Datum, Zuklappen, Wochenbeginn Montag, „›“ gesperrt, gewählter Tag gefüllt, Punkt je Sitzungstag, Auswahl klappt zu, 12:00, Reihenfolge bei gleichem Zeitpunkt, Grenzen und leeres Feld im Fall B, Breite höchstens 85 %). Status „Abgestimmt“ | Anforderungsmanager |
