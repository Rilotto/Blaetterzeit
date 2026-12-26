---
id: REQ-190
titel: Reiter „Figuren & Orte“ – Übersicht, sagaweite Karten und Spoilerschutz
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **im Reiter „Figuren & Orte“ alle Figuren und Orte meiner Saga sehen**, damit **ich in jedem Band auf dieselben Karten zugreife, ohne mich zu spoilern**.

Quelle: `sprints/sprint-18/plan-0.18.8.md`; Konzept vom CEO am 2026-12-26 bestätigt („Ja starte mit der Umsetzung“). „**Auslegung SM**“: Festlegung des Scrum Masters im Plan. „**Auslegung**“: Ergänzung des Anforderungsmanagers, vom CEO noch nicht gesehen.

CEO (wörtlich): „Diese Charakterkarten sollen bitte Sagaweit verfügbar sein. Also alle Bücher aus einer Saga sollen auf die gleichen Charakterkarten zugreifen können.“

Bild: [Übersicht und Karte](referenzen/KONZEPT-018-8-2-uebersicht-und-karte.jpg). Gezeigte Figuren sind Beispiele und werden nicht eingebaut.

## Anforderung (Satzschablone)

**Übersicht**
- Der Reiter „Figuren & Orte“ (REQ-043) muss die Abschnitte „Figuren“ (drei nebeneinander, Bild 2:3) und „Orte“ (zwei nebeneinander, Bild 3:2) zeigen, je Karte mit Name unter dem Bild.
- Jeder Abschnitt muss ein „+“ und als letztes, ohne Karten als einziges Feld das gestrichelte Feld „+ Figur“ bzw. „+ Ort“ haben. Beide öffnen das Blatt zum Anlegen (REQ-191, REQ-194).
- Ohne Bild muss eine Fläche in Ghost mit dem Anfangsbuchstaben des Namens stehen (**Auslegung SM**).
- Reihenfolge der Figuren: Lieblingsfiguren, dann Hauptfiguren, dann übrige, jeweils nach Anlegen. Orte nach Anlegen.

**Zugehörigkeit („sagaweit“)**
- Ist das Buch in einer Saga, müssen alle Bücher der Saga dieselben Karten teilen. Ist es in mehreren, zeigt es die Karten aller seiner Sagas; neue Karten gehören zur alphabetisch ersten (**Auslegung SM**).
- Ohne Saga gehören die Karten dem Buch. Kommt es in eine Saga, müssen sie zu dieser Saga wechseln.
- Wird ein Buch aus der Saga genommen oder gelöscht, müssen die Karten bei der Saga bleiben.
- Wird die Saga gelöscht oder leer, müssen die Karten wieder dem Buch ihres „Ersten Auftretens“ gehören. Gibt es dieses Buch nicht mehr, gehören sie dem Buch mit der niedrigsten Bandnummer unter denen, die zuletzt in der Saga waren. Gibt es auch keines davon, bleiben sie bei der leeren Saga und erscheinen, sobald sie wieder ein Buch hat (**Auslegung**, Lücke im Plan).
- Nur Karten eines gelöschten Buches ohne Saga darf das System mitlöschen. Es darf nie still Karten einer Saga verlieren.

**Spoilerschutz**
- Erstes Auftreten, Beziehungsstand, Status, Szene und Zitat gelten ab ihrem Buch. Im Buch mit Band X darf nur sichtbar sein, was aus Band ≤ X stammt. Maßgeblich ist die Bandnummer, auch mit Nachkommastelle (REQ-150).
- Fehlt einem der beiden Bücher die Bandnummer, muss der Eintrag sichtbar sein und den Buchtitel statt „Band n“ tragen (**Auslegung SM**).
- Ist das Buch eines Eintrags gelöscht, gelten die am Eintrag gespeicherte Bandnummer und der gespeicherte Titel weiter.
- Figuren und Orte dürfen erst ab ihrem Ersten Auftreten erscheinen, auch in Beziehungen, „Figuren hier“, Szenen und Vorschlägen.

## Akzeptanzkriterien

### AK-1 Leerer Reiter
- **Gegeben** ein Buch ohne Figuren und Orte
- **Wenn** der Nutzer „Figuren & Orte“ antippt
- **Dann** stehen dort „Figuren“ mit „+“ und dem Feld „+ Figur“ und „Orte“ mit „+“ und dem Feld „+ Ort“, kein „under construction :)“

### AK-2 Raster und Anfangsbuchstabe
- **Gegeben** vier Figuren, davon „Lina“ ohne Bild, und drei Orte
- **Wenn** der Reiter angezeigt wird
- **Dann** stehen drei Figuren (2:3) bzw. zwei Orte (3:2) nebeneinander, je mit Name darunter, „+ Figur“ bzw. „+ Ort“ am Ende
- **Und** „Lina“ zeigt eine Fläche in Ghost mit „L“

### AK-3 Reihenfolge
- **Gegeben** in dieser Reihenfolge angelegt: „A“ (Nebenfigur), „B“ (Hauptfigur), „C“ (ohne Rolle, Liebling), „D“ (Hauptfigur, Liebling), „E“ (Hauptfigur)
- **Wenn** die Übersicht angezeigt wird
- **Dann** lautet die Reihenfolge C, D, B, E, A

### AK-4 Alle Bände teilen die Karten
- **Gegeben** eine Saga mit Band 1 und Band 2, im Buch Band 1 wurde „Mira“ angelegt
- **Wenn** der Nutzer in Band 2 „Mira“ umbenennt
- **Dann** zeigen beide Bände dieselbe Karte mit dem neuen Namen, auch nach einem Neustart

### AK-5 Buch in mehreren Sagas
- **Gegeben** ein Buch in den Sagas „Zeta“ und „Alpha“, beide mit Karten
- **Wenn** der Nutzer dort eine Figur anlegt
- **Dann** zeigt das Buch die Karten beider Sagas, und die neue Figur erscheint auch in den übrigen Büchern von „Alpha“, nicht in denen von „Zeta“

### AK-6 Buch ohne Saga kommt in eine Saga
- **Gegeben** ein Buch ohne Saga mit „Mira“
- **Wenn** es als Band 1 in eine Saga mit Band 2 aufgenommen wird
- **Dann** erscheint „Mira“ auch in Band 2

### AK-7 Buch verlässt die Saga oder wird gelöscht
- **Gegeben** „Mira“ gehört zu einer Saga mit Band 1 und 2, Erstes Auftreten Band 1
- **Wenn** Band 1 aus der Saga genommen bzw. gelöscht wird
- **Dann** zeigt Band 2 „Mira“ weiterhin mit allen Angaben und Bildern
- **Und** nach dem Löschen steht als Erstes Auftreten weiter „Band 1“
- **Und** das herausgenommene Buch zeigt „Mira“ nicht mehr

### AK-8 Saga gelöscht oder leer
- **Gegeben** eine Saga mit Band 1 und 2, „Mira“ (Erstes Auftreten Band 1) und „Otmar“ (Band 2)
- **Wenn** die Saga gelöscht wird bzw. beide Bücher herausgenommen werden
- **Dann** zeigt Band 1 nur „Mira“ und Band 2 nur „Otmar“, je mit allen Angaben und Bildern
- **Und** wurde Band 1 vorher gelöscht, zeigt Band 2 beide

### AK-9 Letztes Buch der Saga gelöscht
- **Gegeben** eine Saga mit nur einem Buch und „Mira“
- **Wenn** das Buch gelöscht und danach ein anderes in die Saga aufgenommen wird
- **Dann** zeigt dieses „Mira“, sofern der Spoilerschutz es erlaubt

### AK-10 Buch ohne Saga gelöscht
- **Gegeben** ein Buch ohne Saga mit Figur, Ort, Szene, Beziehung und Bildern
- **Wenn** es gelöscht wird (REQ-127)
- **Dann** sind diese Karten samt Bildern entfernt, Karten anderer Bücher und Sagas unverändert

### AK-11 Spoilerschutz nach Band
- **Gegeben** Bände 1, 2, 2,5 und 3; „Ruben“ hat Erstes Auftreten Band 2,5
- **Wenn** der Reiter in jedem Band betrachtet wird
- **Dann** fehlt „Ruben“ in Band 1 und 2 und erscheint in Band 2,5 und 3
- **Und** in Band 1 und 2 erscheint er auch nicht in Beziehungen, „Figuren hier“, Szenen und Vorschlägen

### AK-12 Ohne Bandnummer
- **Gegeben** „Ruben“ mit Erstem Auftreten in „Nebelbuch“ ohne Bandnummer
- **Wenn** er in Band 1 derselben Saga betrachtet wird
- **Dann** ist er sichtbar, und als Erstes Auftreten steht „Nebelbuch“

### AK-13 Gelöschtes Buch und Bandnummer
- **Gegeben** „Ruben“ mit Erstem Auftreten in Band 2, Band 2 wird gelöscht
- **Wenn** der Reiter in Band 1 bzw. Band 3 betrachtet wird
- **Dann** fehlt „Ruben“ in Band 1 und erscheint in Band 3 mit „Band 2“

## Abgrenzung (nicht Teil dieses REQ)

- Dynamische Beziehungskarte (CEO: später), Suche und Umsortieren von Hand.
- Spoilerschutz für Angaben ohne Buchbezug: Bilder, Name, Rolle, Steckbrief außer Status, Eigenschaften, Beschreibung, Mein Eindruck. Sie sind ab dem Ersten Auftreten in allen Bänden gleich.

## Qualitätsanforderungen

- Dauerhaft und offline über die Repository-Schnittstelle (ADR-0002). Unlesbare Datensätze darf das System nie überschreiben und ihre Bilder nie löschen.
- Die Übersicht lädt nur Bildausschnitte, nicht die ganzen Bilder.
- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).

## Abhängigkeiten

- **REQ-043** (AK-8 angepasst), **REQ-191 bis REQ-197**, **REQ-095 bis REQ-098** (Sagas), **REQ-112, REQ-150** (Bandnummer), **REQ-127** (Buch löschen: Karten einer Saga gehören nicht zum Buch), ADR-0002.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-26 | Erstellt aus dem vom CEO bestätigten Plan 0.18.8 („Ja starte mit der Umsetzung“). Auslegungen markiert. Status „In Umsetzung“ (Festlegung Scrum Master) | Anforderungsmanager |
