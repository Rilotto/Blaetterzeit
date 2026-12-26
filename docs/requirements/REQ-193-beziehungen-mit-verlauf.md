---
id: REQ-193
titel: Beziehungen zwischen Figuren – gegenseitig oder einseitig, mit Verlauf über die Bände
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **Beziehungen zwischen Figuren festhalten und ihre Entwicklung über die Bände sehen**, damit **ich nachvollziehen kann, wie aus Feinden ein Paar wurde**.

Quelle: `sprints/sprint-18/plan-0.18.8.md`; Konzept vom CEO am 2026-12-26 bestätigt („Ja starte mit der Umsetzung“). „**Auslegung SM**“: Festlegung des Scrum Masters im Plan. „**Auslegung**“: Ergänzung des Anforderungsmanagers, vom CEO noch nicht gesehen.

CEO (wörtlich): „Ändert sich der Beziehungsstatus z.B. in Buch 2, wird das vermerkt aber der alte Beziehungsstatus nur auf Wunsch überschrieben.“ – „auch einseitig bitte -> vielleicht beim eintragen nachfragen?“

Bilder: [Anlegen, rechts](referenzen/KONZEPT-018-8-3-anlegen.jpg), [Ändern, links](referenzen/KONZEPT-018-8-4-aendern-und-bilder.jpg).

## Anforderung (Satzschablone)

**Anlegen**
- Das Blatt „Beziehung“ muss enthalten:
  - andere Figur (Bilder 2:3, Pflicht), ohne die Figur selbst (**Auslegung**)
  - Art: „Familie“, „Freunde“, „Liebe“, „Feinde“, „Verbündete“, „Mentor“ oder eigene; genau eine, Pflicht
  - „Gilt das auch umgekehrt?“ mit „Ja, für beide“ und „Nein, nur <Name>“, ohne Vorauswahl, Pflicht
  - „Seit“: die Bücher der Saga, vorausgewählt das aktuelle; ohne Saga ausgeblendet
  - Notiz (optional)
- Fehlt eine Pflichtangabe, darf „Sichern“ nichts speichern, und das Fehlende wird hervorgehoben.
- Mehrere Beziehungen zwischen denselben Figuren müssen möglich sein.

**Anzeige**
- Gegenseitige Beziehungen müssen auf beiden Karten stehen, einseitige nur auf der Karte der Figur, von der sie ausgehen, mit „einseitig“.
- Je Beziehung müssen Bild, Name, Notiz und alle bis zum geöffneten Band gültigen Stände mit „Band n“ untereinander stehen, der älteste zuerst, der aktuelle in Primär. Eine Beziehung ohne gültigen Stand darf nicht erscheinen. Angezeigt wird die Notiz des aktuellen Standes (**Auslegung**).

**Ändern und Löschen**
- „Beziehung ändern“ muss neue Art und Notiz anbieten und dazu die Wahl „Neuer Stand ab Band n“ (Voreinstellung) oder „Alten Stand überschreiben“. Band n ist das geöffnete Buch, ohne Bandnummer steht der Titel.
- „Neuer Stand“ muss den alten Stand behalten. „Überschreiben“ muss Art und Notiz des im geöffneten Band aktuellen Standes ersetzen; dessen „Seit“ bleibt (**Auslegung**), frühere Bände ab diesem „Seit“ zeigen damit die neue Art.
- Stammt der aktuelle Stand schon aus dem geöffneten Buch, muss er ohne Wahl ersetzt werden (**Auslegung SM**).
- Stände aus späteren Bänden bleiben unverändert und dürfen beim Ändern nicht erwähnt werden (**Auslegung**, folgt aus dem Spoilerschutz).
- Eine Änderung an einer gegenseitigen Beziehung gilt auf beiden Karten.
- „Beziehung löschen“ muss nach Rückfrage die Beziehung mit allen Ständen auf beiden Karten entfernen.
- „✕“ mit Änderungen fragt „Änderungen verwerfen?“ (wie REQ-191).

**Randbedingung**
- Beziehungen und Stände müssen so gespeichert sein, dass sich später für jeden Band eine Beziehungskarte ableiten lässt.

## Akzeptanzkriterien

### AK-1 Gegenseitig
- **Gegeben** „Mira“ und „Ruben“ in Band 1
- **Wenn** der Nutzer bei „Mira“ „Ruben“, „Feinde“, „Ja, für beide“ wählt und sichert
- **Dann** steht auf beiden Karten die jeweils andere Figur mit „Feinde, Band 1“, auch nach einem Neustart

### AK-2 Einseitig
- **Gegeben** „Mira“ und „Otmar“
- **Wenn** der Nutzer bei „Mira“ die eigene Art „vertraut ihm nicht“ mit „Nein, nur Mira“ sichert
- **Dann** steht sie auf „Miras“ Karte mit „einseitig“ und auf „Otmars“ Karte nicht

### AK-3 Pflichtangaben
- **Gegeben** das Blatt „Beziehung“, neu geöffnet
- **Wenn** es betrachtet und „Sichern“ ohne Figur bzw. ohne Art bzw. ohne Antwort auf „Gilt das auch umgekehrt?“ angetippt wird
- **Dann** ist weder „Ja, für beide“ noch „Nein, nur <Name>“ vorausgewählt
- **Und** nichts ist gespeichert, das Fehlende ist hervorgehoben

### AK-4 „Seit“
- **Gegeben** eine Saga mit Band 1 und 2, geöffnet ist Band 2
- **Wenn** das Blatt geöffnet wird
- **Dann** ist bei „Seit“ „Band 2“ vorausgewählt und „Band 1“ wählbar
- **Und** bei einem Buch ohne Saga fehlt „Seit“

### AK-5 Mehrere Beziehungen
- **Gegeben** „Mira“ und „Lina“ mit „Familie“
- **Wenn** der Nutzer zusätzlich „Verbündete“ zwischen beiden sichert
- **Dann** stehen beide Beziehungen auf der Karte

### AK-6 Neuer Stand
- **Gegeben** „Feinde“ seit Band 1, gegenseitig, geöffnet ist Band 2
- **Wenn** der Nutzer „Liebe“ wählt, die Voreinstellung „Neuer Stand ab Band 2“ belässt und sichert
- **Dann** zeigen beide Karten in Band 2 „Feinde, Band 1“ und darunter in Primär „Liebe, Band 2“
- **Und** in Band 1 steht nur „Feinde, Band 1“

### AK-7 Alten Stand überschreiben
- **Gegeben** „Feinde“ seit Band 1, geöffnet ist Band 2
- **Wenn** der Nutzer „Liebe“ mit „Alten Stand überschreiben“ sichert
- **Dann** steht in Band 1 und 2 nur „Liebe, Band 1“

### AK-8 Stand aus demselben Buch
- **Gegeben** „Feinde“ seit Band 1 und „Liebe“ seit Band 2, geöffnet ist Band 2
- **Wenn** der Nutzer „Verbündete“ wählt
- **Dann** erscheint keine Wahl zwischen neuem Stand und Überschreiben
- **Und** nach „Sichern“ stehen „Feinde, Band 1“ und „Verbündete, Band 2“

### AK-9 Ändern vor einem späteren Stand
- **Gegeben** „Feinde“ seit Band 1 und „Liebe“ seit Band 3, geöffnet ist Band 2
- **Wenn** der Nutzer „Verbündete“ als neuen Stand sichert
- **Dann** zeigt Band 2 „Feinde“, „Verbündete“ und Band 3 „Feinde“, „Verbündete“, „Liebe“ in dieser Reihenfolge
- **Und** „Liebe“ war in Band 2 nirgends zu sehen

### AK-10 Spoilerschutz
- **Gegeben** eine Beziehung „Mira“ – „Ruben“ seit Band 2 und eine Beziehung „Mira“ – „Lina“ seit Band 1, „Lina“ mit Erstem Auftreten Band 2
- **Wenn** „Miras“ Karte aus Band 1 geöffnet wird
- **Dann** fehlen beide Beziehungen, in Band 2 erscheinen beide

### AK-11 Löschen
- **Gegeben** eine gegenseitige Beziehung mit zwei Ständen
- **Wenn** der Nutzer „Beziehung löschen“ antippt und bestätigt
- **Dann** fehlt sie in allen Bänden auf beiden Karten, die Figuren bleiben
- **Und** bricht er die Rückfrage ab, bleibt sie unverändert

### AK-12 Verwerfen
- **Gegeben** in „Beziehung ändern“ ist eine andere Art gewählt
- **Wenn** der Nutzer „✕“ antippt und das Verwerfen bestätigt
- **Dann** sind Art, Notiz und Stände unverändert

## Abgrenzung (nicht Teil dieses REQ)

- Dynamische Beziehungskarte (CEO: „Später möchte ich eine dynamische Beziehungskarte haben“).
- Wechsel zwischen einseitig und gegenseitig oder der beteiligten Figuren an einer bestehenden Beziehung; dafür löschen und neu anlegen (**Auslegung**).

## Qualitätsanforderungen

- Dauerhaft und offline (ADR-0002). Darstellung in allen Farbdesigns und Kartenstilen (REQ-068, REQ-195).

## Abhängigkeiten

- **REQ-190** (Spoilerschutz), **REQ-191** (Aufruf, Löschen einer Figur), **REQ-192** (Karte).

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-26 | Erstellt aus dem vom CEO bestätigten Plan 0.18.8 („Ja starte mit der Umsetzung“). Auslegungen markiert. Status „In Umsetzung“ (Festlegung Scrum Master) | Anforderungsmanager |
