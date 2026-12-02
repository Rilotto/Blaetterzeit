---
id: REQ-143
titel: Editor-Modus – Buch an seinem Platz fixieren: Eintrag im Reiter „Mehr“, Pin-Symbol, nicht greifbar, weicht nicht aus
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **einzelne Bücher an ihrem Platz festmachen**, damit **sie beim Umräumen der übrigen Bücher nicht versehentlich verrutschen**.

Quelle: Konzept „Bibliothek“ (Projekt-Dokument `claude/konzept-bibliothek.md`), vom CEO am 2026-12-01 blockweise entschieden, Abschnitte B4-5, B4-8, Block 5 Teil B; Sprintplan Sprint 16 Teil B, Punkt 3. Beauftragt (wörtlich): „starte mit teil B“.

## Anforderung (Satzschablone)

**Fixieren und lösen**
- Das System muss im Reiter „Mehr“ der Bearbeitungsleiste (REQ-138, im Konzept Menü „…“) den Eintrag „An seinem Platz fixieren“ anbieten, bei einem fixierten Buch stattdessen „Fixierung lösen“ (**Auslegung**: Menü „…“ = Reiter „Mehr“). Der Eintrag steht vor „Aus der Bibliothek entfernen“ (**Auslegung**).
- Ein fixiertes Buch muss im Editor-Modus ein Pin-Symbol tragen. In der normalen Ansicht ist das Pin-Symbol nicht zu sehen (**Auslegung**: Die normale Ansicht soll wie ein echtes Regal wirken).
- Fixieren und Lösen sind Teil des Entwurfs und werden mit „Fertig“ gespeichert (REQ-134, Feld „fixiert“, REQ-132). „✕“ der Bearbeitungsleiste setzt sie zurück wie in REQ-138.

**Wirkung**
- Ein fixiertes Buch lässt sich auswählen, aber nicht greifen. Beim Versuch zu greifen muss das System „Dieses Buch ist fixiert“ zeigen.
- Ein fixiertes Buch weicht nicht aus. Beim Ausweichen (REQ-135, REQ-141) wirkt es wie das Brettende: Die Kette endet davor. Reicht der Platz bis dorthin nicht, ist der Zielplatz nicht möglich. Es gibt dann keinen Rahmen, und beim Loslassen erscheint „Auf diesem Brett ist nicht genug Platz“ (**Auslegung**).
- **Im Stapel (REQ-140, REQ-141):**
  - Ein Stapel mit einem fixierten Buch weicht nicht aus und lässt sich bei „Stapel“ nicht greifen.
  - Ein Buch, auf dem (auch mittelbar) ein fixiertes Buch liegt, lässt sich nicht greifen, nicht umsortieren und nicht aus der Bibliothek entfernen, weil das fixierte Buch sonst nachrutschen müsste. Das System zeigt „Dieses Buch ist fixiert“ (**Auslegung**).
  - Ein fixiertes Buch lässt sich mit ↑ ↓ nicht umsortieren. Auf ein fixiertes Buch darf man etwas legen (**Auslegung**).
- Lage und Maße eines fixierten Buches lassen sich weiter ändern. Seine linke Kante und seine Unterkante bleiben dabei (**Auslegung**: fixiert ist der Platz, nicht die Gestalt).
- „Aus der Bibliothek entfernen“, das Entfernen aus der Liste und „Brett entfernen“ wirken auch auf fixierte Bücher (**Auslegung**). Wird ein Brett mit ↑ ↓ verschoben (REQ-144), wandert ein fixiertes Buch mit seinem Brett.

## Akzeptanzkriterien

<!-- Positionen in cm vom linken Brettende, Bücher mit Rücken vorn, Breite = Dicke. -->

### AK-1 Fixieren mit Pin-Symbol, dauerhaft nach „Fertig“
- **Gegeben** „Alpha“ ist im Editor-Modus ausgewählt und nicht fixiert
- **Wenn** der Nutzer im Reiter „Mehr“ „An seinem Platz fixieren“ antippt
- **Dann** trägt „Alpha“ ein Pin-Symbol und der Reiter „Mehr“ zeigt „Fixierung lösen“
- **Und** nach „Fertig“ und einem Neustart ist „Alpha“ weiterhin fixiert; in der normalen Ansicht ist kein Pin-Symbol zu sehen

### AK-2 Fixiertes Buch lässt sich nicht greifen
- **Gegeben** „Alpha“ ist fixiert und ausgewählt
- **Wenn** der Nutzer „Alpha“ erneut antippt und hält und den Finger bewegt
- **Dann** erscheint „Dieses Buch ist fixiert“ und „Alpha“ bleibt an seinem Platz

### AK-3 Fixiertes Buch weicht nicht aus
- **Gegeben** auf Brett 1 stehen „A“ (10,0–13,0) und das fixierte „F“ (13,0–16,0), „D“ (Dicke 4,0) ist gegriffen
- **Wenn** der Nutzer den Zielpunkt bei 10,0 cm über Brett 1 hält und loslässt
- **Dann** war kein Rahmen zu sehen, es erscheint „Auf diesem Brett ist nicht genug Platz“, „A“ und „F“ stehen unverändert
- **Und** ist „F“ nicht fixiert, steht nach dem Loslassen „D“ bei 8,0–12,0, „A“ bei 12,0–15,0 und „F“ bei 15,0–18,0

### AK-4 Fixierung lösen
- **Gegeben** „Alpha“ ist fixiert und ausgewählt
- **Wenn** der Nutzer im Reiter „Mehr“ „Fixierung lösen“ antippt
- **Dann** ist das Pin-Symbol weg und „Alpha“ lässt sich greifen und verschieben

### AK-5 Fixiertes Buch im Stapel
- **Gegeben** auf Brett 1 liegt „A“ (15,0 × 22,0 × 3,0) bei 10,0–32,0, darauf das fixierte „B“ (15,0 × 20,0 × 2,0) bei 11,0–31,0
- **Wenn** der Nutzer „A“ auswählt und zu greifen versucht
- **Dann** erscheint „Dieses Buch ist fixiert“ und nichts bewegt sich
- **Und** „↑“ bei „A“ und „Aus der Bibliothek entfernen“ bei „A“ zeigen ebenfalls „Dieses Buch ist fixiert“ und ändern nichts
- **Und** bei „Stapel“ lässt sich der Stapel nicht greifen

### AK-6 Lage eines fixierten Buches ändern
- **Gegeben** „Alpha“ (15,0 × 22,0 × 3,0) ist fixiert und steht mit Rücken vorn bei 10,0–13,0, rechts ist frei
- **Wenn** der Nutzer „Cover vorn“ wählt
- **Dann** steht „Alpha“ mit Cover vorn bei 10,0–25,0 und ist weiterhin fixiert

## Abgrenzung (nicht Teil dieses REQ)

- Fixieren mehrerer Bücher auf einmal (Mehrfachauswahl, später).
- Gesperrte Bretter (REQ-144).

## Qualitätsanforderungen

- Die Wirkung von „fixiert“ auf Ausweichen und Nachrutschen muss als reine Logik ohne Oberfläche testbar sein.

## Abhängigkeiten

- **REQ-132** (Feld „fixiert“), **REQ-134, REQ-135, REQ-138, REQ-140, REQ-141, REQ-144.**
- Icons nach B4-14: Pin im Stil der CEO-Icons, keine Icon-Bibliothek.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-01 | Erstellt aus dem Konzept „Bibliothek“ (B4-5, B4-8, Block 5 Teil B), das der CEO am 2026-12-01 blockweise abgestimmt hat. Beauftragt (wörtlich): „starte mit teil B“. Auslegungen markiert (Menü „…“ = Reiter „Mehr“, Position des Eintrags, Pin nur im Editor, wirkt wie Brettende mit Hinweis „nicht genug Platz“, Regeln im Stapel, Lage und Maße bleiben änderbar, Entfernen wirkt auch auf fixierte Bücher, wandert mit seinem Brett). Status „Abgestimmt“ | Anforderungsmanager |
