---
id: REQ-159
titel: Fenster „Design“ – fixierte Listen-Vorschau mit einem Buch, Leiste „Überschriften | Text“, feste Höhe 75 %
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **im Fenster „Design“ eine aussagekräftige Vorschau sehen, die beim Blättern stehen bleibt, und ein Fenster, das beim Reiterwechsel nicht springt**, damit **ich Farben, Schriften und Stil direkt an einer typischen Ansicht vergleichen kann**.

Quelle: Sprint 17 (0.17.0, Schwerpunkt Optik), Punkt S17-3, vom CEO am 2026-12-09 im Chat entschieden (Planung `sprint-17.md`). Grundsatz des CEO: Aufbau und Auswahl bleiben wie in 0.16.1 (REQ-067, REQ-068, REQ-069, REQ-071, REQ-110), damit das Gesamtdesign konsistent bleibt. Geändert werden nur Vorschau, Schrift-Unterteilung, Fensterhöhe und Inhalte. Referenzbild: „Design-Fenster Sprint 17 v5.png“ (2026-12-09); frühere Entwürfe (Kacheln, v3/v4) sind verworfen. Die optische Übereinstimmung prüft der CEO im Prototyp; sie ist kein Akzeptanzkriterium.

## Anforderung (Satzschablone)

**Aufbau von oben nach unten**
1. Ziehgriff, Kopf „Design“ mit X (unverändert, REQ-067).
2. **Live-Vorschau (neu, fixiert).**
3. Leiste „Farben | Schriftart | Stil“ (unverändert, REQ-067, REQ-071).
4. Inhalt des gewählten Reiters.

**Live-Vorschau**
- Das System muss unter dem Kopf eine listenartige Vorschau in einem dünn umrandeten Rahmen darstellen. Sie ersetzt die bisherige einzelne Mini-Buchkarte (REQ-067). Inhalt von oben nach unten:
  - Seitentitel „Bücher“ (Überschrift),
  - Filterleiste mit „Alle“, „Lese ich“, „Gelesen“,
  - Abschnittstitel „Gerade am Lesen“ (Überschrift, Farbrubrik „Primär“),
  - **genau ein Buch** mit Cover inklusive Buchschatten (REQ-157), Titel, Autor, Fortschrittsbalken und Prozentangabe rechts (CEO 0.17.2; bis 0.17.1 zwei Bücher).
- Die Vorschau muss das aktive Farbdesign, die Überschriften-Schrift (für Seitentitel und Abschnittstitel), die Text-Schrift (für alles andere) (REQ-158), den aktiven Stil (REQ-071) und den Buchschatten (REQ-157) zeigen und jeder Änderung sofort folgen.
- **Auslegung:** Das Buch ist ein festes Beispielbuch (Titel, Autor, Fortschritt und Cover legt der Entwickler fest), nicht aus dem Bestand des Nutzers. Die Filter der Vorschau sind nicht antippbar.
- Die Vorschau bleibt beim Scrollen oben stehen, ebenso die Leiste „Farben | Schriftart | Stil“.

**Leiste und Reiter**
- Die Leiste „Farben | Schriftart | Stil“ bleibt wie bisher (volle Breite, Fläche GhostFrame, wandernde Pille in „Primär“, aktive Schrift in „Hintergrund“, inaktive in „Tertiär“).
- **Farben:** unverändert: Leiste „Hell | Dunkel“ (REQ-110), darunter die Farbdesigns als Zeilen mit Name, fünf Farbkreisen (Hintergrund, Primär, Sekundär, Tertiär, Dunkelbraun) und Haken bzw. leerem Kreis (REQ-068 bzw. REQ-160).
- **Schriftart (neu unterteilt):** Das System muss unter „Schriftart“ eine Leiste „Überschriften | Text“ darstellen, die genauso aussieht und sich genauso verhält wie die Leiste „Hell | Dunkel“ (REQ-110, auch nach Stil). Darunter stehen die Schriften des gewählten Bereichs als Zeilen wie bisher (REQ-158).
- **Stil:** unverändert (REQ-071).
- Zeilen wie bisher: Kartenfläche mit Rahmen in „Sekundär“, gewählter Eintrag in „Ghost“ mit Rahmen in „Primär“, höchstens ein Eintrag pro Zeile.
- Beim Öffnen ist „Farben“ aktiv, und „Hell | Dunkel“ zeigt die Gruppe des aktiven Farbdesigns (wie bisher, REQ-110).
- **Auslegung:** Beim Wechsel auf „Schriftart“ ist zuerst „Überschriften“ aktiv. Die Wahl der Leiste „Überschriften | Text“ wird nicht gespeichert und ändert keine Schrift (Muster REQ-110).

**Fensterhöhe**
- Das System muss das Fenster „Design“ für alle Reiter mit einer festen Höhe von 75 % der Bildschirmhöhe darstellen, sodass es beim Reiterwechsel nicht springt.
- Passt ein Inhalt nicht hinein, muss nur der Inhalt des gewählten Reiters scrollen. Kopf, Vorschau und Leiste „Farben | Schriftart | Stil“ bleiben oben fixiert (CEO 2026-12-09).

**Wirkung**
- Das ganze Fenster nimmt eine gewählte Palette sofort an. Alle Änderungen gelten sofort, ohne „Sichern“; Schließen behält die Wahl (REQ-067 AK-4).

## Akzeptanzkriterien

### AK-1 Aufbau mit Listen-Vorschau
- **Gegeben** die Seite „Profil“
- **Wenn** der Nutzer „Design“ antippt
- **Dann** zeigt das Blatt von oben nach unten Ziehgriff, Kopf „Design“ mit X, die Vorschau, die Leiste „Farben | Schriftart | Stil“ und die Liste der Farbdesigns
- **Und** die Vorschau zeigt in einem dünn umrandeten Rahmen den Seitentitel „Bücher“, die Filter „Alle“, „Lese ich“, „Gelesen“, den Abschnittstitel „Gerade am Lesen“ in „Primär“ und genau ein Buch mit Cover, Titel, Autor, Fortschrittsbalken und Prozentangabe rechts
- **Und** eine einzelne Mini-Buchkarte gibt es nicht mehr

### AK-2 Vorschau folgt der Wahl
- **Gegeben** das Fenster „Design“ ist offen
- **Wenn** der Nutzer ein anderes Farbdesign, eine andere Überschriften-Schrift, eine andere Text-Schrift oder einen anderen Stil wählt
- **Dann** zeigt die Vorschau die Änderung sofort: Seitentitel und Abschnittstitel in der Überschriften-Schrift, Filter, Buchtitel, Autoren und Prozentangaben in der Text-Schrift
- **Und** das ganze Fenster nimmt ein gewähltes Farbdesign sofort an

### AK-3 Vorschau mit Buchschatten
- **Gegeben** im Fenster „Buchschatten“ (REQ-157) ist „Schatten“ ganz rechts und „Ecken“ auf 0 px eingestellt
- **Wenn** der Nutzer das Fenster „Design“ öffnet
- **Dann** zeigt das Cover des Vorschau-Buches Schatten C und eckige Ecken

### AK-4 Leiste „Überschriften | Text“
- **Gegeben** das Fenster „Design“ ist offen
- **Wenn** der Nutzer „Schriftart“ antippt
- **Dann** erscheint darunter die Leiste „Überschriften | Text“ mit aktivem „Überschriften“ und darunter die Schriften für Überschriften
- **Und** nach Antippen von „Text“ stehen dort die Schriften für Text, ohne dass sich eine Schrift der App ändert
- **Und** die Leiste sieht im jeweiligen Stil aus wie die Leiste „Hell | Dunkel“; bei „Farben“ und „Stil“ ist sie nicht zu sehen

### AK-5 Feste Höhe 75 %
- **Gegeben** das Fenster „Design“ ist offen
- **Wenn** der Nutzer zwischen „Farben“, „Schriftart“ und „Stil“ sowie zwischen „Hell“ und „Dunkel“ wechselt
- **Dann** ist das Fenster immer 75 % der Bildschirmhöhe hoch und ändert seine Höhe nicht

### AK-6 Nur der Inhalt des Reiters scrollt
- **Gegeben** das Fenster „Design“ zeigt eine Liste, die nicht in das Fenster passt
- **Wenn** der Nutzer in der Liste nach oben wischt
- **Dann** scrollt nur der Inhalt des Reiters
- **Und** Kopf, Vorschau und Leiste „Farben | Schriftart | Stil“ bleiben an ihrer Stelle sichtbar

### AK-7 Beim Öffnen „Farben“ mit Gruppe des aktiven Designs
- **Gegeben** ein dunkles Farbdesign ist aktiv
- **Wenn** der Nutzer das Fenster „Design“ öffnet
- **Dann** ist „Farben“ aktiv und „Dunkel“ ausgewählt

## Abgrenzung (nicht Teil dieses REQ)

- Welche Farbdesigns es gibt (REQ-160), welche Schriften es gibt und was als Überschrift gilt (REQ-158), Buchschatten (REQ-157).
- Inhalt und Verhalten des Reiters „Stil“ (REQ-071).

## Qualitätsanforderungen

- Tippflächen der Leiste „Überschriften | Text“ mindestens 44 px (REQ-065, REQ-071).

## Abhängigkeiten

Folgende Inhalte bestehender REQs werden mit Umsetzung dieses REQ abgelöst. Sie stehen auf „Implementiert“ bzw. „In Umsetzung“ und sind nicht eingefroren, deshalb ist kein `ersetzt` nötig. Sie wurden am 2026-12-09 nach der Bestätigung durch den CEO nachgezogen.
- **REQ-067:** „Mini-Buchkarte“ als Live-Vorschau (Anforderung, AK-1, AK-3) wird durch die Listen-Vorschau ersetzt. Alles Übrige bleibt.
- **REQ-069:** Die Schriftliste steht künftig unter der Leiste „Überschriften | Text“ (AK-1).
- Weitere: REQ-043, REQ-068/REQ-160, REQ-071 (F4), REQ-110 (Muster der Leiste), REQ-157, REQ-158.

## Offene Fragen

- Keine.

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-09 | Erstellt aus Sprint-17-Planung S17-3 (CEO-Entscheidungen 2026-12-09). Auslegungen: feste Beispielbücher und nicht antippbare Filter in der Vorschau, „Überschriften“ beim Wechsel auf „Schriftart“ zuerst aktiv und nicht gespeichert, Leiste „Farben | Schriftart | Stil“ scrollt mit. Status „Entwurf“ | Anforderungsmanager |
| 2026-12-09 | CEO-Antwort eingearbeitet: Leiste „Farben | Schriftart | Stil“ bleibt mit der Vorschau oben fixiert, nur der Reiterinhalt scrollt (Anforderung, AK-6). Vom CEO bestätigt. Status „Abgestimmt“ | Anforderungsmanager |
| 2026-12-16 | Mini-Änderung (0.17.2, CEO-Feedback `feedback-0.17.2.md`, Punkt 2): Vorschau zeigt nur noch ein Buch statt zwei (Titel, Anforderung, Auslegung, AK-1, AK-3). Status bleibt „Implementiert“ | Anforderungsmanager |
| 2026-12-27 | Stil „Feuilleton“ entfernt (REQ-071 AK-13), Verweise angepasst | Scrum Master |
