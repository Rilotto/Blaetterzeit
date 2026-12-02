---
id: REQ-146
titel: Editor-Modus – „→|←“ an jedem Brett: Bücher des Bretts lückenlos nach links zusammenschieben
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **die Lücken auf einem Brett mit einem Tipp schließen**, ohne die Reihenfolge zu ändern, damit **mein Regal ordentlich aussieht, ohne dass ich jedes Buch einzeln nachschieben muss**.

Quelle: Konzept „Bibliothek“ (Projekt-Dokument `claude/konzept-bibliothek.md`), vom CEO am 2026-12-01 blockweise abgestimmt, Abschnitte B4-10, B4-8; Sprintplan Sprint 16 Teil C, Punkt 1 („→|←“). Beauftragt (wörtlich): „starte bitte mit Teil C“ (2026-12-02).

## Anforderung (Satzschablone)

- Das System muss im Werkzeug „Funkeln“ (REQ-145) an jedem Brett die Schaltfläche „→|←“ zeigen (**Auslegung**: Der Sprintplan führt „→|←“ unter „Funkeln“; in anderen Werkzeugen und in der normalen Ansicht ist sie nicht zu sehen).
- Wenn der Nutzer „→|←“ an einem Brett antippt, muss das System die Objekte dieses Bretts lückenlos nach links rücken:
  - Die Reihenfolge von links nach rechts bleibt erhalten (**Auslegung**).
  - Jedes Objekt rückt so weit nach links, bis es das Brettende links, das Objekt links davon oder ein fixiertes Objekt berührt (Berühren und 2D-Rechtecke nach REQ-136, Überragen nach REQ-140 bleibt erlaubt) (**Auslegung**).
  - Ein Stapel rückt als Einheit und wird nicht aufgelöst (**Auslegung**, wie REQ-141).
  - Lage und Maße ändern sich nicht (**Auslegung**: anders als beim Einräumen, REQ-145).
- Fixierte Bücher (REQ-143) und Stapel mit einem fixierten Buch bleiben stehen. Die Objekte rechts davon rücken bis an sie heran, nie über sie hinweg (**Auslegung**).
- Ist das Brett gesperrt (REQ-144), muss das System „Dieses Brett ist gesperrt“ zeigen und nichts ändern.
- Gibt es auf dem Brett keine Lücke zu schließen, ändert sich nichts und es erscheint kein Hinweis (**Auslegung**).
- Das Zusammenschieben ist Teil des Entwurfs und wird erst mit „Fertig“ gespeichert (REQ-134).

## Akzeptanzkriterien

<!-- Positionen in cm vom linken Brettende. -->

### AK-1 Schaltfläche an jedem Brett, nur im Werkzeug „Funkeln“
- **Gegeben** eine Bibliothek mit drei Brettern, der Editor-Modus ist aktiv
- **Wenn** der Nutzer „Funkeln“ antippt
- **Dann** zeigt jedes der drei Bretter „→|←“
- **Und** im Werkzeug „Hand“ und in der normalen Ansicht ist „→|←“ nicht zu sehen

### AK-2 Lückenlos nach links, Reihenfolge und Lage bleiben
- **Gegeben** auf Brett 1 stehen „A“ (Rücken vorn, Dicke 3,0) bei 5,0–8,0 und „B“ (Cover vorn, Breite 15,0) bei 20,0–35,0
- **Wenn** der Nutzer an Brett 1 „→|←“ antippt
- **Dann** steht „A“ bei 0,0–3,0 mit Rücken vorn und „B“ bei 3,0–18,0 mit Cover vorn
- **Und** die anderen Bretter sind unverändert

### AK-3 Fixiertes Buch bleibt stehen
- **Gegeben** auf Brett 1 stehen „A“ (Dicke 3,0) bei 2,0–5,0, das fixierte „F“ bei 10,0–13,0 und „B“ (Dicke 4,0) bei 20,0–24,0
- **Wenn** der Nutzer an Brett 1 „→|←“ antippt
- **Dann** steht „A“ bei 0,0–3,0, „F“ bei 10,0–13,0 und „B“ bei 13,0–17,0

### AK-4 Stapel rückt als Einheit
- **Gegeben** auf Brett 1 liegt „A“ (15,0 × 22,0 × 3,0) bei 10,0–32,0, darauf „B“ (14,0 × 20,0 × 2,0) bei 11,0–31,0
- **Wenn** der Nutzer an Brett 1 „→|←“ antippt
- **Dann** liegt „A“ bei 0,0–22,0 und „B“ weiterhin auf „A“ bei 1,0–21,0

### AK-5 Gesperrtes Brett
- **Gegeben** Brett 1 ist gesperrt, darauf steht „A“ bei 5,0–8,0
- **Wenn** der Nutzer an Brett 1 „→|←“ antippt
- **Dann** erscheint „Dieses Brett ist gesperrt“ und „A“ steht weiterhin bei 5,0–8,0

### AK-6 Entwurf
- **Gegeben** der Nutzer hat Brett 1 zusammengeschoben
- **Wenn** er „Fertig“ antippt
- **Dann** bleibt die neue Anordnung auch nach einem Neustart
- **Und** nach „✕“ und „Verwerfen“ statt „Fertig“ stehen die Bücher wie vorher

## Abgrenzung (nicht Teil dieses REQ)

- Sortiertes Einräumen (REQ-145).
- Zusammenschieben nach rechts oder auf allen Brettern gleichzeitig (nicht beauftragt).

## Qualitätsanforderungen

- Das Zusammenschieben muss als reine Logik ohne Oberfläche testbar sein.
- „→|←“ muss auf einen einzelnen Tipp zuverlässig reagieren (Risiko „Touch“; Prüfung durch den CEO in der APK, kein AK).

## Abhängigkeiten

- **REQ-145** (Werkzeug „Funkeln“), **REQ-134** (Entwurf), **REQ-136** (Rechtecke, Berühren), **REQ-140, REQ-141** (Stapel), **REQ-143** (fixiert), **REQ-144** (gesperrt).
- Icon „→|←“ nach B4-14 im Stil der CEO-Icons, keine Icon-Bibliothek.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-02 | Erstellt aus dem Konzept „Bibliothek“ (B4-10, B4-8) und dem Sprintplan Sprint 16 Teil C, Punkt 1. Beauftragt (wörtlich): „starte bitte mit Teil C“. Auslegungen markiert (nur im Werkzeug „Funkeln“, Reihenfolge bleibt, Rücken bis zum Berühren, Stapel als Einheit, Lage bleibt, nie über fixierte Objekte hinweg, keine Lücke ohne Hinweis). Status „Abgestimmt“ | Anforderungsmanager |
