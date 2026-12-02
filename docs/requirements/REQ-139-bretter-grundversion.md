---
id: REQ-139
titel: Editor-Modus – Bretter (Grundversion): „+“-Brett, Brett entfernen, Brettabstand-Regler mit Mindestwert
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **Bretter hinzufügen und entfernen und den Abstand zwischen den Brettern einstellen**, damit **mein Regal zu meinen Büchern passt**.

Quelle: Konzept „Bibliothek“ (Projekt-Dokument `claude/konzept-bibliothek.md`), vom CEO am 2026-12-01 blockweise entschieden, Abschnitte „Vision des CEO“ (Abstand pro Bibliothek einstellbar), B1-4, B3-6, B4-7 (teilweise), B4-8, Block 5 Teil A; Sprintplan Teil A, Punkt 6. Beauftragt (wörtlich): „setze teil a bitte um“.

## Anforderung (Satzschablone)

**„+“-Brett**
- Im Editor-Modus muss das System unter dem untersten Brett immer ein ausgegrautes Brett mit „+“ zeigen. In der normalen Ansicht ist es nicht zu sehen.
- Antippen muss ein neues leeres Brett unter dem bisher untersten anlegen (im Brettabstand). Das „+“-Brett rückt darunter.

**Werkzeug „Bretter“**
- Im Werkzeug „Bretter“ (REQ-134) muss das System an jedem nicht gesperrten Brett (REQ-144) „Brett entfernen“ anbieten, solange es mehr als ein Brett gibt (**Auslegung**: mindestens ein Brett bleibt).
- „Brett entfernen“ entfernt das Brett ohne Rückfrage (**Auslegung**: Verwerfen über „✕“ des Editors). Seine Bücher bleiben in der Liste und sind danach „nicht ausgestellt“ (REQ-132). Die Bretter darunter rücken mit ihren Büchern nach oben.
- Das Werkzeug zeigt einen Regler „Brettabstand“ mit dem aktuellen Wert in cm mit einer Nachkommastelle (z. B. „30,0 cm“). Bereich 15 bis 45 cm, Schrittweite 0,5 cm (**Auslegung**, Werte aus dem Prototyp, zentral definiert).
- Eine Änderung am Regler muss sofort für alle Bretter der Bibliothek gelten.

**Mindestwert**
- Der Brettabstand darf nicht kleiner werden als das höchste ausgestellte Objekt plus Luftspalt (B3-6), also nicht kleiner als der kleinste Reglerwert, bei dem die sichtbare Höhe jedes ausgestellten Buches höchstens die Höhengrenze (REQ-136) ist. Bei Stapeln zählt die Oberkante über dem Brett (REQ-140). Ohne ausgestellte Bücher gilt der untere Reglerwert 15 cm.
- Versucht der Nutzer, den Regler unter den Mindestwert zu ziehen, muss der Regler beim Mindestwert stoppen und das System den Hinweis „Kleiner geht nicht – das höchste Buch braucht den Platz“ zeigen.

**Speichern**
- Alle Änderungen sind Teil des Entwurfs und werden erst mit „Fertig“ gespeichert (REQ-134).

## Akzeptanzkriterien

### AK-1 „+“-Brett nur im Editor
- **Gegeben** eine Bibliothek mit zwei Brettern
- **Wenn** der Editor-Modus aktiv ist
- **Dann** steht unter Brett 2 ein ausgegrautes Brett mit „+“
- **Und** in der normalen Ansicht ist es nicht zu sehen

### AK-2 Brett hinzufügen
- **Gegeben** der Editor-Modus einer Bibliothek mit zwei Brettern
- **Wenn** der Nutzer das „+“-Brett antippt und „Fertig“ antippt
- **Dann** hat das Regal drei Bretter im Brettabstand, auch nach einem Neustart

### AK-3 Brett entfernen
- **Gegeben** drei Bretter, auf Brett 2 stehen „Alpha“ und „Beta“, auf Brett 3 „Gamma“
- **Wenn** der Nutzer im Werkzeug „Bretter“ bei Brett 2 „Brett entfernen“ antippt
- **Dann** gibt es zwei Bretter, „Gamma“ steht auf dem jetzt zweiten Brett an seiner bisherigen waagerechten Position
- **Und** „Alpha“ und „Beta“ sind in der Liste, aber „nicht ausgestellt“
- **Und** gibt es nur noch ein Brett, wird „Brett entfernen“ nicht angeboten

### AK-4 Brettabstand einstellen
- **Gegeben** Brettabstand 30,0 cm, das höchste ausgestellte Buch ist 20,0 cm hoch
- **Wenn** der Nutzer im Werkzeug „Bretter“ den Regler auf 35,0 cm stellt und „Fertig“ antippt
- **Dann** stehen alle Bretter 35,0 cm (206,5 dp ± 1 dp) auseinander, auch nach einem Neustart

### AK-5 Mindestwert mit Hinweis
- **Gegeben** Brettabstand 30,0 cm, das höchste ausgestellte Buch ist 23,5 cm hoch
- **Wenn** der Nutzer den Regler so weit wie möglich nach unten zieht
- **Dann** stoppt er bei 26,5 cm und es erscheint „Kleiner geht nicht – das höchste Buch braucht den Platz“
- **Und** bei einem höchsten Buch von 10,0 cm bzw. ohne ausgestellte Bücher lässt er sich bis 15,0 cm ziehen, ohne Hinweis

### AK-6 Liegende Bücher zählen mit ihrer sichtbaren Höhe
- **Gegeben** im Regal liegt nur „Alpha“ (15,0 × 22,0 × 3,0 cm) liegend, sichtbare Höhe 3,0 cm
- **Wenn** der Nutzer den Regler nach unten zieht
- **Dann** lässt er sich bis 15,0 cm ziehen

## Abgrenzung (nicht Teil dieses REQ)

- Brett einfügen, ↑ ↓, benennen, sperren, „+ Brett hinzufügen“, „− Leere entfernen“ (REQ-144).
- Aussehen der Bretter und Wand (Teil C).

## Qualitätsanforderungen

- Die Berechnung des Mindestwerts muss als reine Logik ohne Oberfläche testbar sein.

## Abhängigkeiten

- **REQ-131** (Brettabstand, „+“-Brett-Position), **REQ-132** („nicht ausgestellt“), **REQ-134** (Werkzeug, „Fertig“), **REQ-136** (Höhengrenze, Luftspalt).

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-01 | Erstellt aus dem Konzept „Bibliothek“ (Vision, B1-4, B3-6, B4-7 teilweise, B4-8, Block 5 Teil A), das der CEO am 2026-12-01 blockweise entschieden hat. Beauftragt (wörtlich): „setze teil a bitte um“. Auslegungen markiert (mindestens ein Brett, keine Rückfrage beim Entfernen, Reglerbereich 15–45 cm in 0,5-cm-Schritten, Anzeige mit einer Nachkommastelle). Status „Abgestimmt“ | Anforderungsmanager |
| 2026-12-01 | Anpassung für Teil B (Auftrag „starte mit teil B“): Mindestwert zählt bei Stapeln die Oberkante (REQ-140); „Brett entfernen“ nur an nicht gesperrten Brettern (REQ-144); Abgrenzung verweist auf REQ-144. AKs unverändert. Status unverändert | Anforderungsmanager |
