---
id: REQ-208
titel: Elixier – Buchdetails, Profil und alle Unterseiten
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **den Stil auf jeder Seite wiederfinden**, damit **die App aus einem Guss wirkt**.

CEO (wörtlich): „Mir ist Appweit wichtig. Es soll ja ein durchgängiges Design sein“; „Setze dies bitte für die gesamte App um“

Quelle: Konzeptbilder „Elixier“ und Entscheidungen des CEO im Chat am 2026-12-28; Umsetzung am selben Tag beauftragt („Okay, das Design gefällt mir. Setze dies bitte für die gesamte App um“). **Auslegung** = vom Scrum Master festgelegt, dem CEO noch nicht einzeln gezeigt.

## Anforderung (Satzschablone)

- Das System muss in den Buchdetails das Buch mit Rücken und Schnitt auf ein Brett zwischen Kerzen stellen. Am Brett hängt ein Messingschild mit der Prozentzahl; Antippen öffnet „Aktuelle Seite“, ohne Seitenanzahl „Buchlänge“.
- Der Fortschrittsbalken entfällt, die Statistik des Buches steht auf Pergament und nennt „268 von 704 Seiten“ statt der Prozentzahl. Die Flamme bleibt.
- Das Profil zeigt oben ein Exlibris mit dem Namen, ohne Namen „Blätterzeit“; Bibliothekswert und Jahresziel stehen auf Pergament.
- Listen, Bingo und „Gelesen“ haben oben ein Brett mit Kerzen und Elixieren. Blätter, Fenster und Menüs sind dunkel mit Goldkante.

## Akzeptanzkriterien

### AK-1 Buchdetails
- **Gegeben** Seite 120 von 300, „am lesen“
- **Wenn** die Buchdetails geöffnet werden
- **Dann** zeigt das Schild „40 %“ und die Statistik „120“ „von 300 Seiten“, ohne Fortschrittsbalken
- **Und** Antippen des Schilds öffnet „Aktuelle Seite“

### AK-2 Profil
- **Gegeben** der Name ist „Christine“
- **Wenn** das Profil angezeigt wird
- **Dann** steht er auf dem Exlibris

### AK-3 Unterseiten
- **Gegeben** „Elixier“ ist aktiv
- **Wenn** eine Listenübersicht geöffnet wird
- **Dann** steht oben das Brett mit Kerzen, in „Klassisch“ nicht

## Abgrenzung (nicht Teil dieses REQ)

- Logo der App (REQ-122).

## Abhängigkeiten

- REQ-014, REQ-023, REQ-026, REQ-097, REQ-121, REQ-181, REQ-203, REQ-204.

## Offene Fragen

- Keine.

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-28 | Erstellt aus den Konzeptbildern und CEO-Entscheidungen, umgesetzt in 0.19.1. Status „Implementiert“ | Scrum Master |
