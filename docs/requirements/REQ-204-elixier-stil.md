---
id: REQ-204
titel: Elixier – Stil mit Steinmauer, Efeu, festen Farben und eigenen Schriften
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **eine magische, gemütliche Alchemistennische als Stil wählen**, damit **sich die ganze App wie ein Ort zum Lesen anfühlt**.

CEO (wörtlich): „gern alles rund um die magische alchemie und magische pflanzen und vielleicht auch etwas stein“, „Fotorealismus“, zu den Knöpfen: „Geht das bitte etwas dezenter?“

Quelle: Konzeptbilder „Elixier“ und Entscheidungen des CEO im Chat am 2026-12-28; Umsetzung am selben Tag beauftragt („Okay, das Design gefällt mir. Setze dies bitte für die gesamte App um“). **Auslegung** = vom Scrum Master festgelegt, dem CEO noch nicht einzeln gezeigt.

## Anforderung (Satzschablone)

- Das System muss im Fenster „Design“ › „Stil“ (REQ-071) als dritten Stil „Elixier“ anbieten. Die übrigen Stile bleiben unverändert.
- Hinter allen Seiten steht fest eine geschlossene Steinmauer, an den Rändern wächst Efeu. Ein eigenes Hintergrundbild (REQ-128) hat Vorrang vor der Mauer (**Auslegung**).
- Der Stil hat feste, dunkle Farben. Unter „Farben“ steht statt der Farbdesigns ein Hinweis; das gewählte Farbdesign bleibt gespeichert (**Auslegung**: helle Paletten passen nicht zu den gerenderten Bildern).
- Knöpfe sind dunkel mit feiner Goldlinie, aktive nur etwas wärmer getönt.
- Ohne eigene Schriftwahl (REQ-158) gelten Pinyon Script für Gruß und Seitentitel, IM Fell English SC für Überschriften und EB Garamond für Text und Zahlen. Eine eigene Wahl bleibt, je Bereich getrennt.
- Das Update-Fenster (REQ-165) bleibt im Aussehen „Pergament“.

## Akzeptanzkriterien

### AK-1 Stil wählen
- **Gegeben** „Klassisch“ ist aktiv
- **Wenn** „Elixier“ angetippt wird
- **Dann** erscheinen sofort Mauer und Efeu, die Wahl ist gespeichert
- **Und** zurück in „Klassisch“ sind beide weg

### AK-2 Feste Farben
- **Gegeben** „Elixier“ ist aktiv, gewählt ist das Farbdesign „Salbeigarten“
- **Wenn** „Farben“ geöffnet wird
- **Dann** steht dort der Hinweis mit „Salbeigarten“ statt der Farbdesigns
- **Und** in „Klassisch“ gilt wieder „Salbeigarten“

### AK-3 Schriften
- **Gegeben** es ist keine eigene Schrift gewählt
- **Wenn** „Elixier“ aktiv ist
- **Dann** gelten IM Fell English für Überschriften und EB Garamond für Text, eine eigene Wahl bleibt erhalten

### AK-4 Eigenes Hintergrundbild
- **Gegeben** ein eigenes Hintergrundbild ist aktiv
- **Wenn** „Elixier“ aktiv ist
- **Dann** steht das eigene Bild statt der Mauer hinter den Seiten

### AK-5 Update-Fenster
- **Gegeben** „Elixier“ ist aktiv und eine Version wurde noch nicht gesehen
- **Wenn** das Update-Fenster erscheint
- **Dann** behält sein Knopf „Alles klar“ die Farben von „Pergament“

## Abgrenzung (nicht Teil dieses REQ)

- Szenen nach Tageszeit.

## Abhängigkeiten

- REQ-068, REQ-071, REQ-128, REQ-158, REQ-165.

## Offene Fragen

- Keine.

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-28 | Erstellt aus den Konzeptbildern und CEO-Entscheidungen, umgesetzt in 0.19.1. Status „Implementiert“ | Scrum Master |
