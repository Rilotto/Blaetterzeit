---
id: REQ-155
titel: Blatt „„Für dich“ anpassen“ – Reihenfolge der Abschnitte per Griff „≡“ und Drag and Drop ändern
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **die Reihenfolge der Abschnitte in „Für dich“ selbst festlegen**, damit **die Abschnitte, die mir am wichtigsten sind, oben stehen**.

Quelle: Nacharbeit 0.16.1, Punkt 2 (`sprints/sprint-16/nacharbeit-0.16.1.md`). CEO (2026-12-07): Im Blatt „„Für dich“ anpassen“ (REQ-114) steht vor jedem Abschnittsnamen ein Griff ≡; per Drag and Drop ändert sich die Reihenfolge, der Haken zum Ein- und Ausblenden bleibt. Beauftragt (wörtlich, 2026-12-07): „starte komplett mit der Umsetzung“.

## Anforderung (Satzschablone)

**Griff und Ziehen**
- Das System muss im Blatt „„Für dich“ anpassen“ vor jedem Abschnittsnamen einen Griff „≡“ anzeigen. Der Haken zum Ein- und Ausblenden bleibt in jeder Zeile (REQ-114).
- Wenn der Nutzer eine Zeile am Griff greift und nach oben oder unten zieht, muss das System die Zeile mitführen, die übrigen Zeilen ausweichen lassen und sie beim Loslassen an der neuen Stelle einordnen.
- Ziehen ist nur am Griff möglich. Antippen von Name oder Haken schaltet wie bisher den Haken um (**Auslegung**).

**Wirkung und Speichern** (Auslegungen der Nacharbeit)
- Die neue Reihenfolge gilt sofort auf der Seite „Bücher“ beim Filter „Für dich“ und wird sofort dauerhaft über die Repository-Schnittstelle gespeichert (ADR-0002), auch nach einem Neustart.
- Die Reihenfolge braucht kein „Speichern“. Schließen des Blatts ohne „Speichern“ verwirft nur die Haken-Änderungen (REQ-114), nicht die Reihenfolge (**Auslegung**, folgt aus „gilt sofort“).
- Ausgeblendete Abschnitte behalten ihren Platz in der Reihenfolge. Wird ein Abschnitt wieder eingeblendet, erscheint er an diesem Platz.
- Es gibt kein „Zurücksetzen“ auf die ursprüngliche Reihenfolge.
- Ohne gespeicherte Reihenfolge gilt die bisherige: „Noch zu lesen“, „Sagas“, „Sammlungen“, „Alle Bücher“. Ein künftig neuer Abschnitt erscheint am Ende der Reihenfolge (**Auslegung**).

## Akzeptanzkriterien

### AK-1 Griff vor jedem Abschnitt
- **Gegeben** keine gespeicherte Reihenfolge
- **Wenn** der Nutzer das Blatt „„Für dich“ anpassen“ öffnet
- **Dann** steht vor „Noch zu lesen“, „Sagas“, „Sammlungen“ und „Alle Bücher“ je ein Griff „≡“, jede Zeile hat weiterhin ihren Haken

### AK-2 Reihenfolge ändern wirkt sofort
- **Gegeben** das Blatt ist offen, Reihenfolge „Noch zu lesen“, „Sagas“, „Sammlungen“, „Alle Bücher“
- **Wenn** der Nutzer „Alle Bücher“ am Griff an die erste Stelle zieht und loslässt
- **Dann** zeigt das Blatt „Alle Bücher“, „Noch zu lesen“, „Sagas“, „Sammlungen“
- **Und** die Seite „Bücher“ zeigt bei „Für dich“ die Abschnitte in dieser Reihenfolge, ohne dass „Speichern“ angetippt wurde

### AK-3 Dauerhaft
- **Gegeben** der Stand nach AK-2
- **Wenn** die App neu gestartet wird
- **Dann** zeigen Seite „Bücher“ und Blatt die Reihenfolge „Alle Bücher“, „Noch zu lesen“, „Sagas“, „Sammlungen“

### AK-4 Schließen ohne „Speichern“
- **Gegeben** das Blatt ist offen; der Nutzer hat „Sagas“ an die erste Stelle gezogen und den Haken bei „Sammlungen“ entfernt
- **Wenn** er das Blatt mit X schließt
- **Dann** steht „Sagas“ auf der Seite „Bücher“ an erster Stelle
- **Und** „Sammlungen“ ist weiterhin sichtbar

### AK-5 Ausgeblendete Abschnitte behalten ihren Platz
- **Gegeben** Reihenfolge „Noch zu lesen“, „Sagas“, „Sammlungen“, „Alle Bücher“; „Sagas“ ist ausgeblendet und gespeichert
- **Wenn** der Nutzer „Alle Bücher“ an die erste Stelle zieht, später „Sagas“ wieder anhakt und „Speichern“ antippt
- **Dann** zeigt die Seite „Bücher“ „Alle Bücher“, „Noch zu lesen“, „Sagas“, „Sammlungen“

### AK-6 Kein Zurücksetzen, neuer Abschnitt am Ende
- **Gegeben** eine gespeicherte Reihenfolge, in der Entwicklung wird ein weiterer Abschnitt ergänzt
- **Wenn** der Nutzer das Blatt öffnet
- **Dann** steht der neue Abschnitt mit Haken an letzter Stelle, die übrige Reihenfolge ist unverändert
- **Und** das Blatt bietet kein „Zurücksetzen“

### AK-7 Antippen schaltet weiterhin nur den Haken
- **Gegeben** das Blatt ist offen
- **Wenn** der Nutzer den Namen „Sagas“ antippt, ohne zu ziehen
- **Dann** ändert sich nur dessen Haken, die Reihenfolge bleibt

## Abgrenzung (nicht Teil dieses REQ)

- Reihenfolge anderer Filterpillen oder Übersichten.
- Zurücksetzen der Reihenfolge.

## Qualitätsanforderungen

- Ziehen muss auf dem Handy mit einem Finger zuverlässig funktionieren, ohne dass das Blatt dabei scrollt oder sich schließt (Prüfung durch den CEO in der APK, kein AK).

## Abhängigkeiten

- **REQ-114** (Blatt; angepasst), **REQ-006, REQ-007, REQ-009, REQ-012, REQ-035**, ADR-0002.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-07 | Erstellt aus Nacharbeit 0.16.1, Punkt 2. CEO (2026-12-07): Griff ≡, Drag and Drop, Haken bleibt. Auslegungen der Nacharbeit (gilt sofort und dauerhaft, ausgeblendete behalten Platz, kein Zurücksetzen) und eigene (Ziehen nur am Griff, Reihenfolge unabhängig von „Speichern“, neuer Abschnitt am Ende). Beauftragt (wörtlich): „starte komplett mit der Umsetzung“. Status „Abgestimmt“ | Anforderungsmanager |
