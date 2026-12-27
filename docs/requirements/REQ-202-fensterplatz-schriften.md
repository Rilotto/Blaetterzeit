---
id: REQ-202
titel: Fensterplatz – Fraunces und Work Sans als Vorschlag
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **passende Schriften zum neuen Stil**, damit **alles aus einem Guss wirkt**.

CEO auf „Fraunces mit Work Sans als Vorgabe für Fensterplatz?“: „Ja“.

Quelle: Konzeptbilder „Fensterplatz“ und Entscheidungen des CEO im Chat am 2026-12-27; Umsetzung am selben Tag beauftragt („setze mir das bitte fix als Version 0.19.0 um“). **Auslegung** = vom Scrum Master festgelegt, dem CEO noch nicht einzeln gezeigt.

## Anforderung (Satzschablone)

- Solange der Nutzer für einen Bereich (REQ-158) keine Schrift gewählt hat, muss das System im Stil „Fensterplatz“ „Fraunces“ für Überschriften und „Work Sans“ für Text verwenden.
- Eine selbst gewählte Schrift muss erhalten bleiben, je Bereich getrennt. Das gilt auch für eine Wahl aus Versionen bis 0.16.1.
- In anderen Stilen gilt ohne Wahl weiter die Systemschrift.

## Akzeptanzkriterien

### AK-1 Ohne eigene Wahl
- **Gegeben** der Nutzer hat nie eine Schrift gewählt
- **Wenn** er „Fensterplatz“ wählt
- **Dann** gelten Fraunces und Work Sans
- **Und** zurück in „Klassisch“ gilt wieder die Systemschrift

### AK-2 Eigene Wahl bleibt
- **Gegeben** der Nutzer hat „EB Garamond“ für Überschriften gewählt
- **Wenn** er „Fensterplatz“ wählt
- **Dann** bleiben Überschriften in „EB Garamond“, Text steht in „Work Sans“

## Abgrenzung (nicht Teil dieses REQ)

- Neue Schriften, Great Vibes nur für den Gruß.

## Abhängigkeiten

- REQ-158, REQ-198.

## Offene Fragen

- Keine.

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-27 | Erstellt aus den Konzeptbildern und CEO-Entscheidungen, umgesetzt in 0.19.0. Status „Implementiert“ | Scrum Master |
