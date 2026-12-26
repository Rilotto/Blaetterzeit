---
id: REQ-196
titel: Goldschimmer am Rand von Lieblingsfiguren
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **meine Lieblingsfiguren an einem goldenen Schimmer erkennen**, damit **sie edel hervorstechen**.

Quelle: `sprints/sprint-18/plan-0.18.8.md`; Schimmer vom CEO am 2026-12-26 bestätigt („voll cool, danke. Ja starte mit der Umsetzung.“). „**Auslegung**“: Ergänzung des Anforderungsmanagers, vom CEO noch nicht gesehen.

CEO (wörtlich): „Kannst du mir bitte einen Goldenen schimmer am rand animieren? Es soll weich und edel aussehen“

Maßgeblich: [bewegte Vorschau](referenzen/figuren-vorschau/schimmer.html).

## Anforderung (Satzschablone)

- Das System muss Lieblingsfiguren (REQ-192) mit einem goldenen Schimmer am Rand zeigen, in der Übersicht am Bild und auf der Karte je Stil (REQ-195): Reisetagebuch am Polaroid, Filmplakat am Blattrand, Sammelkarte am Goldrahmen.
- Der Schimmer muss aus einem umlaufenden Glanz (9 s je Umlauf) und einem an- und abschwellenden Schein (4,5 s) bestehen, wie in der Vorschau.
- Figuren, die keine Lieblingsfiguren sind, und Orte sowie Szenen dürfen keinen Schimmer haben. Der Goldrahmen der Sammelkarte bleibt bei ihnen sichtbar, aber ohne Glanz und Schein.
- Markieren und Aufheben als Lieblingsfigur muss den Schimmer sofort ein- bzw. ausschalten.
- Bei „Bewegungen reduzieren“ muss der Schimmer stillstehen, der goldene Rand bleibt sichtbar.
- Außerhalb des sichtbaren Bereichs muss die Bewegung ruhen.
- Hat eine Lieblingsfigur kein Bild, liegt der Schimmer in der Übersicht um die Fläche mit dem Anfangsbuchstaben, auf der Karte im Reisetagebuch um das Blatt (**Auslegung**, dort fehlt ohne Bild das Polaroid).

## Akzeptanzkriterien

### AK-1 Übersicht
- **Gegeben** „Mira“ ist Lieblingsfigur, „Otmar“ nicht
- **Wenn** die Übersicht betrachtet wird
- **Dann** hat nur „Miras“ Bild den Schimmer

### AK-2 Karte je Stil
- **Gegeben** die Karte von „Mira“
- **Wenn** sie im Reisetagebuch, Filmplakat bzw. als Sammelkarte betrachtet wird
- **Dann** liegt der Schimmer am Polaroid, am Blattrand bzw. am Goldrahmen

### AK-3 Kein Liebling
- **Gegeben** „Otmar“, ein Ort und eine Szene
- **Wenn** ihre Karten in jedem Stil betrachtet werden
- **Dann** haben sie keinen Schimmer, die Sammelkarte zeigt den Goldrahmen ohne Bewegung und Schein

### AK-4 Sofort ein und aus
- **Gegeben** die Karte von „Otmar“
- **Wenn** der Nutzer das Herz antippt und danach erneut antippt
- **Dann** erscheint der Schimmer sofort und verschwindet wieder

### AK-5 Dauer
- **Gegeben** eine Lieblingsfigur, „Bewegungen reduzieren“ ist aus
- **Wenn** der Schimmer geprüft wird
- **Dann** dauert ein Umlauf 9 s und ein An- und Abschwellen des Scheins 4,5 s, beides endlos
- **Und** bewegt werden nur `transform` und `opacity`

### AK-6 Bewegungen reduzieren
- **Gegeben** „Bewegungen reduzieren“ ist im System eingeschaltet
- **Wenn** Übersicht und Karte einer Lieblingsfigur betrachtet werden
- **Dann** ist der goldene Rand sichtbar und bewegt sich nicht

### AK-7 Außer Sicht
- **Gegeben** eine Lieblingsfigur in der Übersicht
- **Wenn** sie aus dem sichtbaren Bereich gescrollt und wieder hineingescrollt wird
- **Dann** ruht die Bewegung, solange sie nicht zu sehen ist, und läuft danach weiter

### AK-8 Lieblingsfigur ohne Bild
- **Gegeben** eine Lieblingsfigur ohne Bild
- **Wenn** Übersicht und Karte im Reisetagebuch betrachtet werden
- **Dann** liegt der Schimmer um die Fläche mit dem Anfangsbuchstaben bzw. um das Blatt

## Abgrenzung (nicht Teil dieses REQ)

- Schimmer für Orte, Szenen, Bücher oder andere Elemente; ein Schalter zum Abstellen; wählbare Farbe.
- Weichheit und Anmutung prüft der CEO in der App, sie sind kein Akzeptanzkriterium.

## Qualitätsanforderungen

- Scrollen der Übersicht bleibt mit zehn sichtbaren und weiteren Lieblingsfiguren ruckelfrei.
- Die Goldtöne sind zentral definiert und unabhängig vom Farbdesign (**Auslegung**).

## Abhängigkeiten

- **REQ-190** (Übersicht), **REQ-192** (Herz), **REQ-195** (Stile).

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-26 | Erstellt aus dem vom CEO bestätigten Plan 0.18.8 („Ja starte mit der Umsetzung“). Auslegungen markiert. Status „In Umsetzung“ (Festlegung Scrum Master) | Anforderungsmanager |
