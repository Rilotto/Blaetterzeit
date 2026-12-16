---
id: REQ-138
titel: Editor-Modus – Bearbeitungsleiste (Grundversion): Reiter „Lage“, „Aus der Bibliothek entfernen“, „Sichern“/„✕“, Platzhalter-Reiter
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **für ein ausgewähltes Buch die Lage ändern oder es aus der Bibliothek nehmen**, damit **ich jedes Buch so ausstelle, wie ich es möchte**.

Quelle: Konzept „Bibliothek“ (Projekt-Dokument `claude/konzept-bibliothek.md`), vom CEO am 2026-12-01 blockweise entschieden, Abschnitte B2-3, B4-5, B4-6, B4-9 (Reiter der Bearbeitungsleiste), Block 5 Teil A; Sprintplan Teil A, Punkt 5. Beauftragt (wörtlich): „setze teil a bitte um“.

## Anforderung (Satzschablone)

**Öffnen und Aufbau**
- Wenn ein Buch ausgewählt wird (REQ-135), muss das System die Bearbeitungsleiste öffnen, mit „Sichern“ und „✕“ sowie den Reitern „Maße“, „Lage“, „Farbe“, „Foto“ und „Mehr“ in dieser Reihenfolge. Beim Öffnen ist „Lage“ aktiv (**Auslegung**).

**Reiter „Lage“**
- Der Reiter zeigt „Cover vorn“, „Rücken vorn“, „Schnitt vorn“ und „Liegend“; die aktuelle Lage ist markiert.
- Antippen einer anderen Lage muss das Buch sofort in dieser Lage zeigen (REQ-131). Die linke Kante des Buches bleibt dabei an ihrer Stelle; wird es breiter, weichen rechte Nachbarn nach rechts aus wie in REQ-135 (**Auslegung**).
- Ist die neue Lage dort nach den Platzregeln (REQ-136) nicht möglich, muss das System den passenden Hinweis zeigen und die bisherige Lage behalten.

**Reiter „Mehr“**
- Der Reiter zeigt „Aus der Bibliothek entfernen“ in Rot (Farbrolle für Warnungen, Wert auf Zuruf änderbar).
- Antippen muss das Buch aus Regal und Liste nehmen (Entwurf, REQ-134) und die Leiste schließen. Eine Rückfrage gibt es nicht (**Auslegung**: Verwerfen ist über „✕“ des Editors möglich).

**Reiter „Maße“ und Platzhalter-Reiter**
- „Maße“ zeigt das Lineal (REQ-142). „Farbe“ zeigt die Buchfarbe (REQ-163), „Foto“ den Eintrag „Bei Thalia ansehen“ (REQ-161). Seit 0.17.2 zeigt kein Reiter mehr „später“.
- Weitere Einträge im Reiter „Mehr“ und in der Leiste: Fixieren (REQ-143), Pille „Buch | Stapel“ und ↑ ↓ (REQ-141).

**„Sichern“ und „✕“**
- „Sichern“ übernimmt alle Änderungen seit dem Auswählen dieses Buches in den Entwurf, schließt die Leiste und hebt die Auswahl auf.
- „✕“ setzt alle Änderungen seit dem Auswählen dieses Buches zurück (Lage, Verschieben, ausgewichene Nachbarn), schließt die Leiste und hebt die Auswahl auf (**Auslegung**, wie Prototyp).
- Antippen einer freien Stelle oder eines anderen Buches wirkt wie „Sichern“ (**Auslegung**).
- Endgültig gespeichert wird erst mit „Fertig“ (REQ-134). Ausnahme: Maße speichert das Lineal sofort, „✕“ setzt sie nach REQ-142 zurück.

## Akzeptanzkriterien

### AK-1 Aufbau
- **Gegeben** „Alpha“ steht mit Rücken vorn im Regal, der Editor-Modus ist aktiv
- **Wenn** der Nutzer „Alpha“ antippt
- **Dann** öffnet sich die Bearbeitungsleiste mit „Sichern“, „✕“ und den Reitern „Maße“, „Lage“, „Farbe“, „Foto“, „Mehr“
- **Und** „Lage“ ist aktiv und zeigt „Cover vorn“, „Rücken vorn“ (markiert), „Schnitt vorn“, „Liegend“

### AK-2 Lage wechseln und sichern
- **Gegeben** „Alpha“ (15,0 × 22,0 × 3,0 cm) steht mit Rücken vorn bei 10,0–13,0 cm auf Brett 1, rechts daneben „Beta“ bei 13,0–16,0
- **Wenn** der Nutzer „Cover vorn“ und dann „Sichern“ antippt
- **Dann** steht „Alpha“ mit Cover vorn bei 10,0–25,0 cm und „Beta“ bei 25,0–28,0 cm
- **Und** nach „Fertig“ gilt das auch nach einem Neustart

### AK-3 „Liegend“
- **Gegeben** „Alpha“ aus AK-2 steht mit Rücken vorn bei 10,0–13,0 cm, rechts ist frei
- **Wenn** der Nutzer „Liegend“ wählt
- **Dann** liegt „Alpha“ 22,0 cm breit und 3,0 cm hoch bei 10,0–32,0 cm auf dem Brett

### AK-4 Lage nicht möglich
- **Gegeben** „Alpha“ (15,0 × 22,0 × 3,0 cm) steht mit Rücken vorn bei 60,0–63,0 cm, Brettbreite 64,4 cm
- **Wenn** der Nutzer „Cover vorn“ wählt
- **Dann** erscheint „Das Buch passt hier nicht aufs Brett“ und „Alpha“ bleibt mit Rücken vorn bei 60,0–63,0 cm

### AK-5 „✕“ setzt zurück
- **Gegeben** „Alpha“ wurde ausgewählt, auf „Cover vorn“ umgestellt und auf Brett 2 verschoben
- **Wenn** der Nutzer in der Bearbeitungsleiste „✕“ antippt
- **Dann** steht „Alpha“ wieder mit Rücken vorn an seinem Platz auf Brett 1, auch alle Nachbarn wie vorher, und die Leiste ist geschlossen

### AK-6 Aus der Bibliothek entfernen
- **Gegeben** „Alpha“ ist ausgewählt
- **Wenn** der Nutzer im Reiter „Mehr“ „Aus der Bibliothek entfernen“ antippt
- **Dann** ist „Alpha“ weder im Regal noch in der Liste, die Anzahl im Kopf ist um 1 kleiner, die Leiste ist geschlossen
- **Und** nach „Fertig“ gilt das auch nach einem Neustart; nach „✕“ des Editors und „Verwerfen“ ist „Alpha“ wieder da

### AK-7 Kein Platzhalter-Reiter mehr
- **Gegeben** die Bearbeitungsleiste ist offen
- **Wenn** der Nutzer nacheinander „Maße“, „Farbe“ und „Foto“ antippt
- **Dann** zeigt keiner der Reiter „später“
- **Und** „Maße“ zeigt das Lineal (REQ-142), „Farbe“ die Farbauswahl (REQ-163), „Foto“ „Bei Thalia ansehen“ (REQ-161)
- **Und** durch das bloße Wechseln der Reiter ändert sich am Buch nichts

## Abgrenzung (nicht Teil dieses REQ)

- Lineal und Maße (REQ-142), „Buch | Stapel“ und Pfeile ↑ ↓ (REQ-141), Fixieren (REQ-143).
- Inhalt der Reiter „Farbe“ (REQ-163) und „Foto“ (REQ-161); „Größe/Position übertragen“, „Größe für neue Bücher“ (später).

## Qualitätsanforderungen

- „Sichern“ und „✕“ müssen auf einen einzelnen Tipp zuverlässig reagieren (Sprintplan, Risiko „Touch“, To-do „Zu prüfen in der nächsten APK“; Prüfung durch den CEO, kein AK).

## Abhängigkeiten

- **REQ-131** (Lagen), **REQ-132** (Entfernen aus Liste und Regal), **REQ-134, REQ-135, REQ-136.**
- Icons nach B4-14: „mehr“ vom CEO, übrige (Lage, Lineal, Palette, Mülleimer) im Stil der CEO-Icons nachgezeichnet; „kamera“ vom CEO.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-01 | Erstellt aus dem Konzept „Bibliothek“ (B2-3, B4-5, B4-6, B4-9, Block 5 Teil A), das der CEO am 2026-12-01 blockweise entschieden hat. Beauftragt (wörtlich): „setze teil a bitte um“. Auslegungen markiert (Start-Reiter „Lage“, linke Kante bleibt beim Lagewechsel, keine Rückfrage beim Entfernen, „✕“ setzt alles seit dem Auswählen zurück, Tipp daneben = „Sichern“). Status „Abgestimmt“ | Anforderungsmanager |
| 2026-12-01 | Anpassung für Teil B (Auftrag „starte mit teil B“): Platzhalter „kommt in Teil B“ im Reiter „Maße“ entfällt, dort jetzt das Lineal (REQ-142); Verweise auf REQ-141, REQ-143; Ausnahme Maße beim Speichern. AK-7 angepasst. Status unverändert | Anforderungsmanager |
| 2026-12-16 | Folge-Mini-Änderung (0.17.2): Platzhalter „später“ in „Farbe“ und „Foto“ entfällt, Inhalte aus REQ-163 bzw. REQ-161. Anforderung, AK-7 und Abgrenzung angepasst. Status unverändert | Anforderungsmanager |
