---
id: REQ-142
titel: Editor-Modus – Reiter „Maße“ mit Lineal (↕ ↔, 0,1-cm-Schritte), Speichern sofort in den Buchdaten
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **die Maße eines Buches direkt im Regal mit einem Lineal anpassen**, damit **das Buch im Regal genau so groß ist wie mein echtes Exemplar**.

Quelle: Konzept „Bibliothek“ (Projekt-Dokument `claude/konzept-bibliothek.md`), vom CEO am 2026-12-01 blockweise entschieden, Abschnitte B4-5, B4-8, B4-13, Block 5 Teil B; Sprintplan Sprint 16 Teil B, Punkt 2. Beauftragt (wörtlich): „starte mit teil B“. CEO-Entscheidung 2026-12-01 zum Zeitpunkt des Speicherns (wörtlich): „nein direkt bei Änderung“.

## Anforderung (Satzschablone)

**Reiter „Maße“**
- Der Reiter „Maße“ der Bearbeitungsleiste (REQ-138) muss statt des bisherigen Platzhalters ein Lineal zeigen: einen Umschalter „↕“ / „↔“, den aktuellen Wert in cm mit einer Nachkommastelle (z. B. „22,0 cm“) und eine cm-Skala. Beim Öffnen des Reiters ist „↕“ aktiv (**Auslegung**).
- Die Skala lässt sich waagerecht verschieben. Der Wert ändert sich dabei in Schritten von 0,1 cm. Der Wertebereich ist zentral definiert, Standard 0,1 bis 60,0 cm (**Auslegung**; untere Grenze aus REQ-072 „größer 0“).

**Welches Maß**
- Das System muss je Lage das sichtbare Maß zeigen und ändern:

| Lage | „↕“ ändert | „↔“ ändert |
|---|---|---|
| Rücken vorn | Höhe | Dicke |
| Schnitt vorn | Höhe | Dicke |
| Cover vorn | Höhe | Breite |
| Liegend | Dicke | Höhe |

**Speichern sofort (CEO-Entscheidung)**
- Jede Änderung am Lineal muss das System sofort in den Buchdaten speichern, über die Repository-Schnittstelle der Bücher (`BookRepository`, ADR-0002). „Sichern“ oder „Fertig“ sind dafür nicht nötig.
- Gespeichert wird nur das geänderte Maß. Andere Maße, die nicht hinterlegt sind, bleiben Schätzwerte nach REQ-077 (**Auslegung**, wie REQ-072).
- Die neuen Maße gelten überall, wo die Maße des Buches verwendet werden: Zeile „Maße“ (REQ-072), Buchdarstellung (REQ-073), 3D-Modell (REQ-076), Jahresziel-Regal (REQ-124) und die Regale aller Bibliotheken.
- In anderen Bibliotheken bleibt das Buch an seinem gespeicherten Platz (linke Kante). Dort wird nichts automatisch umgeräumt (**Auslegung**).
- **„✕“ der Bearbeitungsleiste** muss die Maße auf den Stand beim Auswählen des Buches zurücksetzen und diesen Stand sofort speichern. War ein Maß beim Auswählen nicht hinterlegt, ist es danach wieder nicht hinterlegt (**Auslegung**).
- „Änderungen verwerfen?“ beim Verlassen des Editor-Modus (REQ-134) betrifft die Maße nicht. Eine reine Maßänderung zählt dort nicht als Änderung (**Auslegung**).
- Der Bildzuschnitt nach REQ-115 („nach gesicherter Änderung von Maßen“) erfolgt einmal, wenn die Bearbeitungsleiste mit „Sichern“ (oder gleichwertig) geschlossen wird und sich die Maße seit dem Auswählen geändert haben. Er erfolgt nicht bei jedem 0,1-cm-Schritt und nicht nach „✕“ (**Auslegung**, damit Fotos beim Verschieben der Skala nicht mehrfach beschnitten werden). Seit 0.18.2 entsteht das Bild dabei neu aus dem Ausgangsbild, falls vorhanden (REQ-169).

**Wirkung im Regal**
- Das Buch muss im Regal sofort mit den neuen Maßen erscheinen. Seine linke Kante und seine Unterkante bleiben.
- Eine Änderung am Lineal darf kein anderes Objekt verschieben: Nachbarn weichen nicht aus, Stapel rutschen nicht nach, die Anordnung bleibt unverändert (**Auslegung** aus Konzept B4-13). Einzige Ausnahme: Bücher, die auf dem geänderten Buch liegen, bleiben lückenlos auf dessen neuer Oberkante (**Auslegung**, Stapelregel REQ-140).
- Passt das Buch mit den neuen Maßen nach den Platzregeln (REQ-136, REQ-140) nicht mehr an seinen Platz (Überschneidung mit einem Nachbarn, Überstand über den Brettrand, Höhengrenze, zu geringe Auflage – auch der Bücher, die darauf liegen), muss das System den Hinweis „Mit diesen Maßen passt das Buch hier nicht“ zeigen. „Sichern“ ist dann nicht bedienbar. Die Maße bleiben trotzdem gespeichert (CEO-Entscheidung); „✕“ setzt sie zurück.
- Solange „Sichern“ gesperrt ist, sind auch „Fertig“, das Auswählen eines anderen Buches und das Antippen einer freien Stelle wirkungslos (**Auslegung**). Der Nutzer kann ein anderes Maß wählen, die Lage ändern, das Buch an einen passenden Platz ziehen oder „✕“ antippen. Danach ist „Sichern“ wieder bedienbar, sobald das Buch passt.

## Akzeptanzkriterien

<!-- „Alpha“: 15,0 × 22,0 × 3,0 cm (B × H × D), alle Maße hinterlegt, Brettabstand 30 cm (Höhengrenze 27,0 cm), Brettbreite 64,4 cm. -->

### AK-1 Lineal mit Umschalter zeigt das sichtbare Maß
- **Gegeben** „Alpha“ steht mit Rücken vorn im Regal und ist ausgewählt
- **Wenn** der Nutzer den Reiter „Maße“ antippt
- **Dann** ist „↕“ aktiv und das Lineal zeigt „22,0 cm“; nach „↔“ zeigt es „3,0 cm“
- **Und** bei Cover vorn zeigt „↔“ „15,0 cm“, bei Schnitt vorn „3,0 cm“
- **Und** liegend zeigt „↕“ „3,0 cm“ und „↔“ „22,0 cm“

### AK-2 Skala verschieben in 0,1-cm-Schritten
- **Gegeben** „Alpha“ steht mit Rücken vorn, der Reiter „Maße“ zeigt „↕“ mit „22,0 cm“
- **Wenn** der Nutzer die Skala um 0,4 cm verschiebt
- **Dann** zeigt das Lineal „22,4 cm“ und „Alpha“ ist im Regal 132,2 dp hoch (± 1 dp)
- **Und** jeder angezeigte Wert hat genau eine Nachkommastelle, der kleinste erreichbare Wert ist „0,1 cm“

### AK-3 Sofort gespeichert, unabhängig von „Fertig“
- **Gegeben** der Nutzer hat die Höhe von „Alpha“ im Lineal auf 22,4 cm gestellt
- **Wenn** er ohne „Sichern“ den Editor über „✕“ verlässt
- **Dann** erscheint keine Rückfrage „Änderungen verwerfen?“, wenn sonst nichts geändert wurde
- **Und** die Zeile „Maße“ in den Buchdetails von „Alpha“ zeigt „15,0 × 22,4 × 3,0 cm“, auch nach einem Neustart
- **Und** wurde zusätzlich ein anderes Buch verschoben und „Verwerfen“ gewählt, bleibt die Höhe 22,4 cm

### AK-4 „✕“ der Bearbeitungsleiste setzt die Maße zurück
- **Gegeben** die Höhe von „Alpha“ wurde im Lineal von 22,0 auf 22,4 cm geändert
- **Wenn** der Nutzer in der Bearbeitungsleiste „✕“ antippt
- **Dann** ist die Höhe wieder 22,0 cm, auch in den Buchdetails und nach einem Neustart
- **Und** bei einem Taschenbuch ohne hinterlegte Maße, dessen Höhe geändert und dann mit „✕“ zurückgesetzt wurde, sind danach wieder keine Maße hinterlegt

### AK-5 Breiter: Nachbarn weichen nicht aus
- **Gegeben** „Alpha“ steht mit Rücken vorn bei 10,0–13,0 cm, „Beta“ (Dicke 3,0) bei 13,0–16,0
- **Wenn** der Nutzer „↔“ von 3,0 auf 3,5 cm stellt
- **Dann** reicht „Alpha“ von 10,0 bis 13,5 cm und „Beta“ steht unverändert bei 13,0–16,0 cm
- **Und** es erscheint „Mit diesen Maßen passt das Buch hier nicht“, „Sichern“ ist nicht bedienbar, die Dicke 3,5 cm ist in den Buchdaten gespeichert
- **Und** steht „Beta“ stattdessen bei 14,0–17,0 cm, passt „Alpha“ mit 3,5 cm: kein Hinweis, „Sichern“ ist bedienbar, „Beta“ bleibt bei 14,0–17,0 cm

### AK-6 Passt nicht mehr: Hinweis, „Sichern“ gesperrt
- **Gegeben** „Alpha“ steht mit Rücken vorn, Brettabstand 30 cm
- **Wenn** der Nutzer „↕“ auf 27,1 cm stellt
- **Dann** erscheint „Mit diesen Maßen passt das Buch hier nicht“, „Sichern“ und „Fertig“ sind nicht bedienbar
- **Und** die Höhe 27,1 cm ist in den Buchdaten gespeichert
- **Und** nach Zurückstellen auf 27,0 cm ist „Sichern“ wieder bedienbar

### AK-7 Bildzuschnitt nur einmal beim Sichern
- **Gegeben** „Alpha“ hat ein Foto des Buchrückens und steht mit Rücken vorn
- **Wenn** der Nutzer „↔“ von 3,0 über 3,4 auf 3,6 cm stellt und „✕“ antippt
- **Dann** ist das Foto des Buchrückens unverändert
- **Und** stellt er stattdessen 3,6 cm ein und tippt „Sichern“, ist das Foto einmal auf das Seitenverhältnis 3,6 : 22,0 zugeschnitten (REQ-115)

## Abgrenzung (nicht Teil dieses REQ)

- Blatt „Maße“ in den Buchdetails (REQ-072) bleibt unverändert.
- „Größe/Position übertragen“, „Größe für neue Bücher“ (später).
- Automatisches Umräumen in anderen Bibliotheken.

## Qualitätsanforderungen

- Das Verschieben der Skala muss dem Finger ohne sichtbare Verzögerung folgen (Prüfung durch den CEO in der APK, kein AK).

## Abhängigkeiten

- **REQ-072** (Maße, Speicherung), **REQ-077** (Standardmaße), **REQ-115** (Zuschnitt), **REQ-138** (Bearbeitungsleiste, „Sichern“/„✕“), **REQ-134** (Entwurf, Rückfrage), **REQ-136, REQ-140** (Platzregeln, Stapel).
- **Randbedingung (ADR-0002):** Speichern über `BookRepository`.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-01 | Erstellt aus dem Konzept „Bibliothek“ (B4-5, B4-8, B4-13, Block 5 Teil B), das der CEO am 2026-12-01 blockweise abgestimmt hat. Beauftragt (wörtlich): „starte mit teil B“. CEO-Entscheidung (wörtlich): „nein direkt bei Änderung“ → Maße werden sofort gespeichert. Auslegungen markiert (Start „↕“, Wertebereich 0,1–60,0 cm, nur geändertes Maß gespeichert, kein Umräumen in anderen Bibliotheken, „✕“ setzt zurück und speichert sofort, Maße nicht Teil von „Änderungen verwerfen?“, Bildzuschnitt einmal beim Sichern, Stapelregel, Sperre von „Fertig“ und Auswahl bei gesperrtem „Sichern“). Status „Abgestimmt“ | Anforderungsmanager |
| 2026-12-01 | Mini-Änderung (Entscheidung Scrum Master, abgeleitet aus Konzept B4-13): Das Lineal verschiebt keine Objekte mehr; passt das Buch nicht, gilt Hinweis + gesperrtes „Sichern“, Anordnung unverändert. Satz zum Ausweichen der Nachbarn ersetzt, AK-5 neu gefasst. Auslegung: aufliegende Bücher bleiben auf der neuen Oberkante. Status unverändert | Anforderungsmanager |
| 2026-12-22 | Folgeänderung 0.18.2 (CEO-Entscheidungen 2026-12-22, Plan 0.18.2): Bildzuschnitt beim Sichern aus dem Ausgangsbild, falls vorhanden (REQ-169). AKs unverändert. Status unverändert | Anforderungsmanager |
