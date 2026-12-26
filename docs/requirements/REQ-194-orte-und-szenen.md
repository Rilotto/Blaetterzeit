---
id: REQ-194
titel: Orte und Szenen – anlegen, ansehen, ändern und löschen
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **Orte mit Bildern, Beschreibung und Szenen festhalten**, damit **ich wiederfinde, was wo und auf welcher Seite passiert ist**.

Quelle: `sprints/sprint-18/plan-0.18.8.md`; Konzept und Szenen vom CEO am 2026-12-26 bestätigt („Ja starte mit der Umsetzung“). „**Auslegung**“: Ergänzung des Anforderungsmanagers, vom CEO noch nicht gesehen.

CEO (wörtlich): „Ortbeschreibungen, Sagaweit, Bilder durchblättern und ein Textfeld, indem ich notieren kann, was hier passiert ist.“ – „Bei Orte würde ich noch gern Szenen hinterlegen können, auch mit Bildern und Beschreibung und Figuren. Und natürlich auf welcher Buchseite das abspielte“

Bilder: [Ort, links](referenzen/KONZEPT-018-8-5-ort-und-zitat.jpg), [Szenen](referenzen/KONZEPT-018-8-6-szenen.jpg). Hochformatige Szenenbilder und Bildunterschriften auf den Bildern gelten nicht, Bilder von Orten und Szenen sind 3:2.

## Anforderung (Satzschablone)

**Ort**
- Das Blatt „Neuer Ort“ / „Ort ändern“ muss enthalten: Bilder (3:2, sonst wie REQ-191), Name (Pflicht), Art (freier Text, z. B. „Stadt“), Erstes Auftreten (wie REQ-191), Beschreibung, „Figuren hier“ (Mehrfachauswahl).
- Antippen eines Ortes muss seine Karte öffnen, mit Stift, „✕“ und nur Ausgefülltem: Name, Art, Erstes Auftreten, Bilder, Beschreibung, Szenen, „Figuren hier“. Bilder, Großansicht, Verweise und Zurück wie REQ-192. Ein Herz gibt es nur bei Figuren.
- „Ort löschen“ muss nach Rückfrage den Ort samt Bildern, Szenen und deren Bildern entfernen. Figuren bleiben erhalten.

**Szene**
- Auf der Ortskarte muss „+ Szene“ stehen, auch wenn es noch keine Szene gibt (**Auslegung**: sonst wäre keine anlegbar).
- Das Blatt „Neue Szene“ / „Szene ändern“ muss enthalten: Titel (Pflicht), Bilder (3:2), „Was passiert?“, Buch (Bücher der Saga, vorausgewählt das aktuelle; ohne Saga ausgeblendet, **Auslegung**), Seite (optional, ganze Zahl ≥ 1), Figuren (Mehrfachauswahl).
- Leerer Name, leerer Titel oder eine ungültige Seite darf nicht gespeichert werden, das Feld wird in Primär hervorgehoben (wie REQ-063, REQ-105).
- Die Szenen müssen auf der Ortskarte nach Band und Seite sortiert stehen, ohne Seite am Ende ihres Bandes, sonst nach Anlegen; Szenen aus Büchern ohne Bandnummer am Schluss (**Auslegung**). Je Szene: Bild, „Band 1, S. 112“, Titel, Text.
- Antippen einer Szene muss sie mit allen Angaben und dem Namen des Ortes öffnen, mit Stift zum Ändern. „Szene löschen“ steht im Blatt „Szene ändern“, mit Rückfrage, und löscht auch ihre Bilder.
- Szenen und Orte müssen auch auf den Karten der beteiligten Figuren stehen.
- Verwerfen gilt für beide Blätter wie in REQ-191, Spoilerschutz und Zugehörigkeit wie in REQ-190.

## Akzeptanzkriterien

### AK-1 Ort anlegen
- **Gegeben** das Blatt „Neuer Ort“
- **Wenn** der Nutzer „Rabenturm“, Art „Turm“, eine Beschreibung und ein Bild einträgt, „Mira“ auswählt und sichert
- **Dann** steht „Rabenturm“ mit Bild 3:2 in allen Bänden ab dem Ersten Auftreten, auch nach einem Neustart
- **Und** seine Karte zeigt alle Angaben und „Mira“ unter „Figuren hier“, „Miras“ Karte zeigt „Rabenturm“ unter „Orte“

### AK-2 Pflichtfelder
- **Gegeben** ein Ort ohne Namen bzw. eine Szene ohne Titel (leer oder nur Leerzeichen)
- **Wenn** der Nutzer „Sichern“ antippt
- **Dann** ist das Feld in Primär hervorgehoben und nichts gespeichert

### AK-3 Nur Ausgefülltes
- **Gegeben** ein Ort nur mit Name und Erstem Auftreten
- **Wenn** seine Karte betrachtet wird
- **Dann** gibt es keine Beschreibung und kein „Figuren hier“, aber „+ Szene“

### AK-4 Szene anlegen
- **Gegeben** die Karte „Rabenturm“, geöffnet aus Band 2
- **Wenn** der Nutzer über „+ Szene“ „Das Geständnis“, „Ruben erzählt ihr alles.“, Seite 87, „Mira“ und „Ruben“ sichert
- **Dann** war „Band 2“ vorausgewählt, und die Ortskarte zeigt die Szene mit „Band 2, S. 87“, Titel und Text
- **Und** sie steht auf den Karten von „Mira“ und „Ruben“

### AK-5 Seite
- **Gegeben** das Blatt „Neue Szene“ mit Titel
- **Wenn** als Seite „0“, „-1“ bzw. „1,5“ und danach nichts eingetragen und gesichert wird
- **Dann** wird bei den ersten drei nichts gespeichert und das Feld hervorgehoben, ohne Seite wird gespeichert und nur „Band 2“ angezeigt

### AK-6 Reihenfolge der Szenen
- **Gegeben** Szenen in dieser Reihenfolge angelegt: Band 2 S. 10, Band 1 ohne Seite, Band 1 S. 200, Band 1 S. 15
- **Wenn** die Ortskarte aus Band 2 betrachtet wird
- **Dann** lautet die Reihenfolge Band 1 S. 15, Band 1 S. 200, Band 1 ohne Seite, Band 2 S. 10

### AK-7 Szene ansehen und ändern
- **Gegeben** die Szene aus AK-4 mit zwei Bildern
- **Wenn** der Nutzer sie antippt, über den Stift die Seite auf 88 ändert und sichert
- **Dann** zeigt sie Titel, „Band 2, S. 88“, „Rabenturm“, durchwischbare Bilder, Text und beide Figuren

### AK-8 Szene löschen
- **Gegeben** die Szene aus AK-4
- **Wenn** der Nutzer in „Szene ändern“ „Szene löschen“ antippt und bestätigt
- **Dann** fehlt sie samt Bildern auf der Ortskarte und bei den Figuren, Ort und Figuren bleiben
- **Und** ohne Bestätigung bleibt sie

### AK-9 Ort löschen
- **Gegeben** „Rabenturm“ mit Bildern, zwei Szenen mit Bildern und „Mira“ unter „Figuren hier“
- **Wenn** der Nutzer „Ort löschen“ antippt und bestätigt
- **Dann** fehlen Ort, Szenen und alle ihre Bilder in allen Bänden, „Mira“ bleibt ohne diese Einträge erhalten
- **Und** ohne Bestätigung bleibt alles

### AK-10 Spoilerschutz
- **Gegeben** „Rabenturm“ ab Band 1 mit Szenen aus Band 1 und 2; an der ersten ist „Ruben“ beteiligt, Erstes Auftreten Band 2
- **Wenn** die Karte aus Band 1 betrachtet wird
- **Dann** steht dort nur die Szene aus Band 1, ohne „Ruben“

### AK-11 Verwerfen
- **Gegeben** Änderungen in „Ort ändern“ bzw. „Szene ändern“, darunter ein gelöschtes Bild
- **Wenn** der Nutzer „✕“ antippt und das Verwerfen bestätigt
- **Dann** ist der gesicherte Stand samt Bildern unverändert

## Abgrenzung (nicht Teil dieses REQ)

- Lieblingsorte, Landkarte, Bildunterschriften, Szenen ohne Ort, Verschieben einer Szene an einen anderen Ort.

## Qualitätsanforderungen

- Keine verwaisten Bilder. Darstellung in allen Farbdesigns und Kartenstilen (REQ-068, REQ-195).

## Abhängigkeiten

- **REQ-190, REQ-191** (Bilder, Erstes Auftreten, Verwerfen), **REQ-192** (Karte, Großansicht), **REQ-195**, ADR-0002.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-26 | Erstellt aus dem vom CEO bestätigten Plan 0.18.8 („Ja starte mit der Umsetzung“). Auslegungen markiert. Status „In Umsetzung“ (Festlegung Scrum Master) | Anforderungsmanager |
