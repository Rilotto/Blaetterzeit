---
id: REQ-051
titel: Reiter „Details“ – Aufbau mit fünf Abschnittsüberschriften
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **im Reiter „Details“ die Angaben zum Buch in klar überschriebenen Abschnitten sehen**, damit **ich mich schnell zurechtfinde**.

Vorgabe des CEO (wörtlich, 2026-11-15): „Hier gibts wie im Reiter Rezensionen auch so Überschriften. Hier sind diese: Genres, Tropes, Inhaltswarnungen, Sammlung und Bibliotheken, Ausgabe. Setze diese auf jeden Fall bitte mit um.“

Referenzbilder: [referenzen/REF-details-01-uebersicht.png](referenzen/REF-details-01-uebersicht.png), [referenzen/REF-details-02-ausgabe.png](referenzen/REF-details-02-ausgabe.png). Im Referenzbild lautet die vierte Überschrift „Sammlungen und Bibliotheken“; übernommen wird die Schreibweise des Referenzbilds. Die optische Übereinstimmung prüft der CEO im Prototyp; sie ist kein Akzeptanzkriterium.

## Anforderung (Satzschablone)

- Wenn der Reiter „Details“ (REQ-043) aktiv ist, muss das System dessen Bereich anstelle von „under construction :)“ anzeigen.
- Das System muss im Bereich „Details“ genau diese Überschriften in dieser Reihenfolge darstellen: „Genres“, „Tropes“, „Inhaltswarnungen“, „Sagas, Sammlungen und Bibliotheken“ (REQ-095), „Ausgabe“.
- Das System muss rechts neben den Überschriften „Genres“, „Tropes“ und „Inhaltswarnungen“ je ein „Bearbeiten“ wie im Referenzbild darstellen.
- Wenn der Nutzer ein „Bearbeiten“ antippt, muss das System das Auswahlfenster dieser Liste öffnen (REQ-170).
- Das System muss die Überschriften im selben Stil wie die Überschriften im Reiter „Rezension“ und farblich wie im Referenzbild darstellen, mit Farben aus zentralen Farbrubriken.

## Akzeptanzkriterien

### AK-1 Fünf Überschriften
- **Gegeben** die Buchdetails werden angezeigt
- **Wenn** der Nutzer den Reiter „Details“ antippt
- **Dann** stehen dort von oben nach unten „Genres“, „Tropes“, „Inhaltswarnungen“, „Sagas, Sammlungen und Bibliotheken“, „Ausgabe“ (REQ-095)

### AK-2 Kein Platzhaltertext
- **Gegeben** der Reiter „Details“ ist aktiv
- **Wenn** der Bereich betrachtet wird
- **Dann** steht dort kein „under construction :)“

### AK-3 „Bearbeiten“ öffnet das Auswahlfenster
- **Gegeben** der Reiter „Details“ ist aktiv, rechts neben „Genres“, „Tropes“ und „Inhaltswarnungen“ steht je „Bearbeiten“
- **Wenn** der Nutzer eines davon antippt
- **Dann** öffnet sich das Auswahlfenster „Genres“, „Tropes“ bzw. „Inhaltswarnungen“ (REQ-170), am Buch ändert sich dadurch nichts

## Abgrenzung (nicht Teil dieses REQ)

- Inhalte der Abschnitte (REQ-052 bis REQ-058).
- „Kaufen“ (REQ-013: nicht relevant).

## Qualitätsanforderungen

- Keine.

## Abhängigkeiten

- **REQ-043, REQ-044, REQ-047, REQ-170.**

## Offene Fragen

- Keine.

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-11-15 | Erstellt aus CEO-Vorgabe „Reiter Details“ | Anforderungsmanager |
| 2026-11-15 | CEO-Antwort 5: „Bearbeiten“ sichtbar ohne Funktion (neu AK-3); Funktion auf To-do-Liste (Could) | Anforderungsmanager |
| 2026-11-15 | Status „Abgestimmt“ (CEO 2026-11-15, über den Scrum Master: „Der Rest ist in Ordnung.“) | Anforderungsmanager |
| 2026-11-23 | An REQ-095 angepasst (Abgestimmt, CEO: „okay, freigegeben. Starte mit dem nächsten Prototypen“): Die vierte Überschrift heißt „Sagas, Sammlungen und Bibliotheken“ (Anforderung, AK-1). Anlass ist ein CI-Befund in Sprint 10. Status unverändert | Anforderungsmanager |
| 2026-12-22 | Mini-Änderung 0.18.3 (CEO: „1. ja 2. ja“): „Bearbeiten“ öffnet das Auswahlfenster (REQ-170), Anforderung und AK-3. Status unverändert | Anforderungsmanager |
