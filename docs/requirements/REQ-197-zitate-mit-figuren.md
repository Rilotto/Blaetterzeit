---
id: REQ-197
titel: Zitate mit Figuren verknüpfen – Vorschläge bei „Wer sagt es?“ und Zitate auf der Karte
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **Zitate mit der Figur verknüpfen, die sie sagt**, damit **ich vom Zitat zur Figur komme und auf ihrer Karte alle ihre Zitate sehe**.

Quelle: `sprints/sprint-18/plan-0.18.8.md`; Konzept vom CEO am 2026-12-26 bestätigt („Ja starte mit der Umsetzung“). „**Auslegung**“: Ergänzung des Anforderungsmanagers, vom CEO noch nicht gesehen.

CEO (wörtlich): „Die Zitate sollen jetzt verlinkt werden“. Das löst den Wunsch vom 2026-11-24 ein („gern später mit dem reiter figuren und orte verknüpfen“, REQ-105).

Bild: [Zitat, rechts](referenzen/KONZEPT-018-8-5-ort-und-zitat.jpg).

## Anforderung (Satzschablone)

**Vorschläge**
- Während der Nutzer bei „Wer sagt es?“ (REQ-105) tippt, muss das System passende Figuren mit Bild 2:3 und Name vorschlagen, dazu „Nur „<Eingabe>“ als Text eintragen“. Passend ist eine Figur, wenn ihr Name oder ein Beiname die Eingabe enthält, ohne Rücksicht auf Groß-/Kleinschreibung (**Auslegung**: enthält statt beginnt mit).
- Es dürfen nur im geöffneten Buch sichtbare Figuren vorgeschlagen werden (Spoilerschutz, REQ-190).
- Auswahl eines Vorschlags muss den Namen der Figur eintragen und das Zitat beim Sichern mit ihr verknüpfen, auch wenn über den Beinamen gesucht wurde.
- Freier Text muss möglich bleiben, auch ohne Antippen von „Nur … als Text eintragen“. Wird der Text eines verknüpften Zitats geändert oder geleert, muss die Verknüpfung gelöst werden.

**Anzeige**
- Im Notizbuch muss ein verknüpfter Name antippbar sein und die Karte der Figur öffnen, statt das Zitat zum Ändern zu öffnen. Ist die Figur in diesem Buch noch nicht sichtbar, muss der Name einfacher Text sein (**Auslegung**, folgt aus dem Spoilerschutz).
- Die Karte der Figur muss die verknüpften Zitate aller sichtbaren Bände mit Band und Seite zeigen, sortiert nach Band und Seite (**Auslegung**, wie Szenen in REQ-194).

**Vorhandene Zitate, Umbenennen, Löschen**
- Beim Sichern einer Figur muss das System nicht verknüpfte Zitate aus den Büchern, zu denen sie gehört, mit ihr verknüpfen, wenn „Wer sagt es?“ genau ihrem Namen entspricht (ohne Groß-/Kleinschreibung und Randleerzeichen). Beinamen zählen nicht. Tragen mehrere Figuren diesen Namen, darf nichts verknüpft werden.
- Hat der Nutzer „Nur … als Text eintragen“ gewählt, darf das System dieses Zitat nicht automatisch verknüpfen, bis er den Text bei „Wer sagt es?“ ändert oder eine Figur wählt (**Auslegung**).
- Umbenennen der Figur muss den Namen in allen verknüpften Zitaten mitändern.
- Löschen der Figur muss die Verknüpfung lösen, der Name bleibt als Text (REQ-191).

## Akzeptanzkriterien

### AK-1 Vorschläge beim Tippen
- **Gegeben** die Figuren „Mira Falkenrath“ (Beiname „Rabe“) und „Otmar Brand“
- **Wenn** der Nutzer bei „Wer sagt es?“ „mi“ bzw. „rab“ eintippt
- **Dann** erscheint jeweils „Mira Falkenrath“ mit Bild, nicht „Otmar Brand“
- **Und** darunter steht „Nur „mi“ als Text eintragen“ bzw. „Nur „rab“ als Text eintragen“

### AK-2 Verknüpfen
- **Gegeben** die Vorschläge aus AK-1
- **Wenn** der Nutzer „Mira Falkenrath“ antippt und „Sichern“ wählt
- **Dann** zeigt das Zitat „Mira Falkenrath“, und das Antippen des Namens öffnet ihre Karte, auch nach einem Neustart

### AK-3 Freier Text
- **Gegeben** die Eingabe „mi“
- **Wenn** der Nutzer „Nur „mi“ als Text eintragen“ antippt bzw. direkt sichert
- **Dann** steht am Zitat „mi“ als nicht antippbarer Text

### AK-4 Text ändern löst die Verknüpfung
- **Gegeben** ein mit „Mira Falkenrath“ verknüpftes Zitat
- **Wenn** der Nutzer „Wer sagt es?“ zu „Miras Mutter“ ändert bzw. leert und sichert
- **Dann** ist der Name nicht mehr antippbar bzw. fehlt, und das Zitat steht nicht mehr auf „Miras“ Karte
- **Und** ändert er nur Zitattext oder Seite, bleibt die Verknüpfung

### AK-5 Zitate auf der Karte
- **Gegeben** verknüpfte Zitate aus Band 1 S. 112, Band 1 S. 20 und Band 2 S. 5
- **Wenn** die Karte aus Band 2 bzw. Band 1 geöffnet wird
- **Dann** stehen dort „Band 1, S. 20“, „Band 1, S. 112“, „Band 2, S. 5“ in dieser Reihenfolge bzw. nur die beiden aus Band 1

### AK-6 Vorhandene Zitate verknüpfen
- **Gegeben** Zitate der Saga mit „ mira falkenrath “, „Mira“ und „Rabe“, jeweils nur Text
- **Wenn** der Nutzer die Figur „Mira Falkenrath“ mit Beiname „Rabe“ sichert
- **Dann** ist nur das erste verknüpft
- **Und** ein gleichnamiges Zitat in einem Buch außerhalb der Saga bleibt Text

### AK-7 Mehrdeutiger Name
- **Gegeben** zwei Figuren „Lina“ und ein Zitat mit „Lina“ als Text
- **Wenn** eine der beiden gesichert wird
- **Dann** bleibt das Zitat Text

### AK-8 Umbenennen
- **Gegeben** zwei Zitate in Band 1 und 2, verknüpft mit „Mira Falkenrath“
- **Wenn** der Nutzer die Figur in „Mira Aster“ umbenennt
- **Dann** zeigen beide Zitate „Mira Aster“, auch in „Zitat des Tages“ (REQ-106)

### AK-9 Figur löschen
- **Gegeben** ein verknüpftes Zitat
- **Wenn** die Figur gelöscht wird
- **Dann** bleibt das Zitat mit ihrem Namen als nicht antippbarem Text

### AK-10 Spoilerschutz
- **Gegeben** „Ruben“ mit Erstem Auftreten Band 2 und ein Zitat in Band 1 mit „Ruben“
- **Wenn** in Band 1 „Ru“ eingetippt bzw. das Notizbuch betrachtet wird
- **Dann** wird „Ruben“ nicht vorgeschlagen, und der Name am Zitat ist nicht antippbar

### AK-11 „Nur als Text“ bleibt Text
- **Gegeben** ein Zitat, bei dem der Nutzer „Nur „Mira“ als Text eintragen“ gewählt und gesichert hat
- **Wenn** danach die Figur „Mira“ gesichert wird, auch nach einem Neustart oder einer Änderung nur der Seite des Zitats
- **Dann** bleibt „Mira“ am Zitat nicht antippbarer Text
- **Und** wählt der Nutzer am Zitat die Figur „Mira“ aus und sichert, ist es verknüpft
- **Und** ändert er stattdessen den Text zu „Lina“ und sichert ihn ohne „Nur … als Text eintragen“, wird das Zitat beim nächsten Sichern der eindeutigen Figur „Lina“ verknüpft

## Abgrenzung (nicht Teil dieses REQ)

- Zitate von der Karte aus anlegen, Zitate mit Orten oder Szenen verknüpfen, mehrere Sprecher je Zitat.
- Antippen der Kachel „Zitat des Tages“ (REQ-106, unverändert).

## Qualitätsanforderungen

- Dauerhaft und offline (ADR-0002). Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).

## Abhängigkeiten

- **REQ-105** (Blatt „Zitat“, angepasst), **REQ-106**, **REQ-190** (Spoilerschutz), **REQ-191** (Sichern, Löschen), **REQ-192** (Karte).

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-26 | Erstellt aus dem vom CEO bestätigten Plan 0.18.8 („Ja starte mit der Umsetzung“). Auslegungen markiert. Status „In Umsetzung“ (Festlegung Scrum Master) | Anforderungsmanager |
| 2026-12-26 | Nachtrag Scrum Master (Auslegung): „Nur … als Text eintragen“ verhindert das automatische Verknüpfen. Anforderung ergänzt, AK-11 neu. Status unverändert | Anforderungsmanager |
