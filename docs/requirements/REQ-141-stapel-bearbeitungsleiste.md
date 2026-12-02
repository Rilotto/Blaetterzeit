---
id: REQ-141
titel: Editor-Modus – Stapel in der Bearbeitungsleiste – Pille „Buch / Stapel“, Reihenfolge mit ↑ ↓, Stapel weicht als Einheit aus
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **einen ganzen Stapel auf einmal verschieben und die Reihenfolge der Bücher im Stapel ändern**, damit **ich Stapel nicht Buch für Buch umbauen muss**.

Quelle: Konzept „Bibliothek“ (Projekt-Dokument `claude/konzept-bibliothek.md`), vom CEO am 2026-12-01 blockweise entschieden, Abschnitte B2-5, B2-6, B4-3, B4-4, B4-8, Block 5 Teil B; Sprintplan Sprint 16 Teil B, Punkt 1. Beauftragt (wörtlich): „starte mit teil B“.

## Anforderung (Satzschablone)

Begriffe „Stapel“, „Auflage“, „Fuge“ und „Oberkante“ wie in REQ-140.

**Pille „Buch | Stapel“**
- Ist das ausgewählte Buch Teil eines Stapels, muss das System in der Bearbeitungsleiste (REQ-138) die Pille „Buch | Stapel“ zeigen. Beim Auswählen ist „Buch“ aktiv (**Auslegung**). Bei Büchern, die zu keinem Stapel gehören, gibt es die Pille nicht (**Auslegung**).
- „Buch“: Auswählen, Greifen und alle Reiter wirken auf das Einzelbuch (REQ-135, REQ-138, REQ-140).
- „Stapel“: Alle Bücher des Stapels sind hervorgehoben. Greifen nimmt den ganzen Stapel. Die Bücher behalten dabei ihre Lage und ihre Positionen zueinander.
- Die Reiter „Lage“ und „Maße“ wirken auch bei „Stapel“ auf das ausgewählte Einzelbuch. „Aus der Bibliothek entfernen“ wirkt bei „Stapel“ auf alle Bücher des Stapels (**Auslegung**).

**Stapel verschieben**
- Der gegriffene Stapel liegt waagerecht mittig unter dem Finger. Sein Zielplatz liegt unten auf dem Zielbrett, waagerecht mittig unter dem Zielpunkt. Maßgeblich ist die waagerechte Ausdehnung des Stapels, also vom linken Rand seines am weitesten links liegenden Buches bis zum rechten Rand des am weitesten rechts liegenden (**Auslegung**).
- Ein Stapel wird nur auf dem Brett abgelegt, nie auf oder in einem anderen Stapel. Für ihn gilt immer Fall 3 aus REQ-140 (Ausweichen) (**Auslegung**).
- Für jedes Buch des Stapels gelten die Platzregeln (REQ-136, REQ-140). Rahmen, Hinweise und Rückkehr sind wie in REQ-135.

**Ausweichen als Einheit**
- Muss ein Stapel beim Ziehen eines Buches oder Stapels ausweichen (REQ-135), dann muss er sich als Einheit verschieben. Alle seine Bücher rücken um dieselbe Strecke, und es gilt seine waagerechte Ausdehnung. Für die Ausweichrichtung zählt die Mitte dieser Ausdehnung.
- Eine Kette (REQ-135) setzt sich über Stapel hinweg fort.

**Reihenfolge mit ↑ ↓**
- Ist „Buch“ aktiv und das ausgewählte Buch Teil eines Stapels, muss das System „↑“ und „↓“ anbieten. Beim obersten Buch ist „↑“ nicht bedienbar, beim untersten „↓“ (**Auslegung**).
- „↑“ tauscht das Buch mit dem Buch direkt darüber, „↓“ mit dem direkt darunter. Jedes Buch behält seine waagerechte Position. Senkrecht liegen danach alle Bücher lückenlos aufeinander (**Auslegung**).
- Verletzt die neue Reihenfolge eine Regel aus REQ-136 oder REQ-140, muss das System „So lässt sich der Stapel nicht umsortieren“ zeigen und die Reihenfolge behalten. Ein seitliches Nachrutschen gibt es hier nicht (**Auslegung**).

**Speichern**
- Alle Änderungen sind Teil des Entwurfs (REQ-134). „✕“ der Bearbeitungsleiste setzt sie zurück wie in REQ-138.

## Akzeptanzkriterien

<!-- Lesehinweise wie REQ-140. Grundstapel S: „A“ (15,0 × 22,0 × 3,0) liegt bei 10,0–32,0 (0,0–3,0) auf Brett 1, darauf „B“ (15,0 × 20,0 × 2,0) bei 11,0–31,0 (3,0–5,0). -->

### AK-1 Pille nur bei Stapeln
- **Gegeben** der Stapel S, außerdem steht „P“ allein auf Brett 2
- **Wenn** der Nutzer im Editor-Modus „B“ auswählt
- **Dann** zeigt die Bearbeitungsleiste die Pille „Buch | Stapel“ mit aktivem „Buch“
- **Und** bei Auswahl von „P“ gibt es keine Pille

### AK-2 Ganzen Stapel verschieben
- **Gegeben** der Stapel S, Brett 2 ist leer
- **Wenn** der Nutzer „B“ auswählt, „Stapel“ antippt, erneut antippt und hält und den Stapel mit dem Zielpunkt bei 40,0 cm auf Brett 2 loslässt
- **Dann** sind während der Auswahl „A“ und „B“ hervorgehoben
- **Und** nach dem Loslassen liegt „A“ bei 29,0–51,0 cm auf Brett 2 und „B“ bei 30,0–50,0 cm auf „A“, Brett 1 ist leer

### AK-3 Stapel weicht als Einheit aus
- **Gegeben** der Stapel S, rechts daneben steht „P“ (Dicke 3,0, Rücken vorn) bei 32,0–35,0; „D“ (Dicke 4,0, Rücken vorn) ist gegriffen
- **Wenn** der Nutzer den Zielpunkt bei 9,0 cm über Brett 1 hält
- **Dann** steht der Rahmen bei 7,0–11,0 cm, „A“ liegt bei 11,0–33,0, „B“ bei 12,0–32,0 und „P“ steht bei 33,0–36,0
- **Und** nach dem Loslassen bleibt es so

### AK-4 Reihenfolge mit ↑ ↓
- **Gegeben** der Stapel S, darauf liegt „C“ (12,0 × 16,0 × 2,0) bei 14,0–30,0 (5,0–7,0)
- **Wenn** der Nutzer „B“ auswählt und „↑“ antippt
- **Dann** liegt „C“ bei 14,0–30,0 (3,0–5,0) auf „A“ und „B“ bei 11,0–31,0 (5,0–7,0) auf „C“
- **Und** tippt er stattdessen „↓“, liegt „B“ bei 11,0–31,0 (0,0–2,0) auf dem Brett, „A“ bei 10,0–32,0 (2,0–5,0) und „C“ bei 14,0–30,0 (5,0–7,0)
- **Und** beim obersten Buch ist „↑“ nicht bedienbar, beim untersten „↓“

### AK-5 Umsortieren nicht möglich
- **Gegeben** auf Brett 1 liegt „A“ (15,0 × 22,0 × 3,0) bei 10,0–32,0, darauf „G“ (10,0 × 14,0 × 2,0) bei 14,0–28,0
- **Wenn** der Nutzer „G“ auswählt und „↓“ antippt
- **Dann** erscheint „So lässt sich der Stapel nicht umsortieren“ und „A“ und „G“ liegen unverändert

### AK-6 Stapel aus der Bibliothek entfernen
- **Gegeben** der Stapel S
- **Wenn** der Nutzer „B“ auswählt, „Stapel“ antippt und im Reiter „Mehr“ „Aus der Bibliothek entfernen“ antippt
- **Dann** sind „A“ und „B“ weder im Regal noch in der Liste
- **Und** bei aktivem „Buch“ wird nur „B“ entfernt, „A“ bleibt liegen

## Abgrenzung (nicht Teil dieses REQ)

- Ablegen, Einfügen und Nachrutschen einzelner Bücher (REQ-140).
- Fixierte Bücher im Stapel (REQ-143).

## Qualitätsanforderungen

- Ausweichen als Einheit und Umsortieren müssen als reine Logik ohne Oberfläche testbar sein.
- „↑“, „↓“ und die Pille müssen auf einen einzelnen Tipp zuverlässig reagieren (Risiko „Touch“; Prüfung durch den CEO in der APK, kein AK).

## Abhängigkeiten

- **REQ-135, REQ-136, REQ-138, REQ-140**, **REQ-134** (Entwurf).
- Icons nach B4-14 im Stil der CEO-Icons, keine Icon-Bibliothek.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-01 | Erstellt aus dem Konzept „Bibliothek“ (B2-5, B2-6, B4-3, B4-4, B4-8, Block 5 Teil B), das der CEO am 2026-12-01 blockweise abgestimmt hat. Beauftragt (wörtlich): „starte mit teil B“. Auslegungen markiert („Buch“ beim Auswählen aktiv, keine Pille ohne Stapel, Reiter wirken auf Einzelbuch, Entfernen bei „Stapel“ entfernt alle, waagerechte Ausdehnung als Maß, Stapel nur aufs Brett, ↑/↓ an den Enden nicht bedienbar, waagerechte Position bleibt, kein Nachrutschen beim Umsortieren). Status „Abgestimmt“ | Anforderungsmanager |
