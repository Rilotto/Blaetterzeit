---
id: REQ-206
titel: Elixier – Sagas unter Glas, Sammlungen als Schubladen, Alchemistennische in der Bibliothek
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **meine Sagas und Sammlungen als besondere Stücke sehen**, damit **sie sich von einzelnen Büchern unterscheiden**.

CEO (wörtlich): „Können wir (falls vorhanden) das Cover der Saga in einem kleinen Bilderrahmen in der Glasglocke (mit der Pflanze!) reinstellen?“

Quelle: Konzeptbilder „Elixier“ und Entscheidungen des CEO im Chat am 2026-12-28; Umsetzung am selben Tag beauftragt („Okay, das Design gefällt mir. Setze dies bitte für die gesamte App um“). **Auslegung** = vom Scrum Master festgelegt, dem CEO noch nicht einzeln gezeigt.

## Anforderung (Satzschablone)

- Das System muss Buchreihen auf ein altes Brett mit Kerzen stellen, die Titel darunter; im Raster der Übersichten steht jede Reihe auf einem Brett.
- Jede Saga steht als Glasglocke mit Pflanze und Bilderrahmen auf der Seite „Bücher“. Im Rahmen ist das Bild der Saga (REQ-100), sonst das Cover ihres ersten Bandes; ohne beides bleibt der Rahmen leer. Das Schild nennt Name und „gelesen von allen“ Bänden.
- Jede Sammlung ist eine Apothekerschublade, deren Schild Name und Anzahl der Bücher nennt.
- In der Bibliothek heißt die Standardwand im Stil „Elixier“ „Alchemistennische“ und zeigt die Steinmauer; in anderen Stilen steht dort wieder „Helles Holz“. Die Kopfschrift ist vor ihr hell (**Auslegung**).
- Bücher ohne Foto des Rückens stehen in dunklem Leder mit goldener Schrift im Regal (**Auslegung**).

## Akzeptanzkriterien

### AK-1 Saga
- **Gegeben** eine Saga ohne eigenes Bild, Band 1 hat ein Cover und ist gelesen, Band 2 nicht
- **Wenn** „Bücher“ angezeigt wird
- **Dann** steht das Cover von Band 1 im Rahmen, das Schild nennt „1 von 2“
- **Und** Antippen öffnet die Saga

### AK-2 Eigenes Saga-Bild
- **Gegeben** die Saga hat ein eigenes Bild
- **Wenn** „Bücher“ angezeigt wird
- **Dann** steht dieses im Rahmen; ohne Bild und Cover bleibt der Rahmen leer

### AK-3 Sammlung
- **Gegeben** eine Sammlung mit zwei Büchern
- **Wenn** „Bücher“ angezeigt wird
- **Dann** ist sie eine Schublade mit ihrem Namen und „2“

### AK-4 Bibliothek
- **Gegeben** eine Bibliothek mit der Standardwand
- **Wenn** der Stil gewechselt wird
- **Dann** heißt die Wand in „Elixier“ „Alchemistennische“, sonst „Helles Holz“, ohne neue Speicherung

## Abgrenzung (nicht Teil dieses REQ)

- Frei platzierbare Dekoration im Regal (geplant als eigener Sprint).

## Abhängigkeiten

- REQ-009, REQ-012, REQ-097, REQ-100, REQ-147, REQ-151, REQ-204.

## Offene Fragen

- Keine.

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-28 | Erstellt aus den Konzeptbildern und CEO-Entscheidungen, umgesetzt in 0.19.1. Status „Implementiert“ | Scrum Master |
