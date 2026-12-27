---
id: REQ-201
titel: Fensterplatz – Lesetage als Fenster mit Cover und Kerze, Balken als Häuser
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **meine Lesetage als erleuchtete Fenster sehen**, damit **mein Streak schön aussieht und zum Lesen einlädt**.

CEO (wörtlich): „So ein Cover im Fenster bei "Diese Woche" und nebendran und überscheidend eine Kerze oder Flamme.“ Auf „Cover schon vor dem Lesen zeigen?“: „nein“.

Quelle: Konzeptbilder „Fensterplatz“ und Entscheidungen des CEO im Chat am 2026-12-27; Umsetzung am selben Tag beauftragt („setze mir das bitte fix als Version 0.19.0 um“). **Auslegung** = vom Scrum Master festgelegt, dem CEO noch nicht einzeln gezeigt.

## Anforderung (Satzschablone)

- Das System muss im Stil „Fensterplatz“ in „Diese Woche“ (REQ-103) und im Kalender der Statistik (REQ-088, Woche und Monat) jeden Tag als Bogenfenster zeigen: an Lesetagen das Cover (Regeln wie REQ-088) und davor eine brennende Kerze, die es überschneidet; an anderen Tagen ein leeres Fenster mit einer Kerze, die nicht brennt.
- Auch heute erscheint das Cover erst, wenn an dem Tag gelesen wurde. Heute trägt einen zusätzlichen Rahmen.
- Auf der Fensterbank steht in der Woche Wochentag und Tag („Mo 21“), im Monat der Tag.
- Neben der Serie steht statt der Flamme eine Kerze: brennend, ruhend oder aus wie in REQ-108; auf der Startseite dazu „n Tage in Folge“ bzw. „1 Tag“, ohne Serie kein Text (**Auslegung**).
- Das Balkendiagramm (REQ-083, REQ-084) zeigt die Balken als Häuser vor dem Himmel, „aus beendeten Büchern“ als obere Stockwerke. Bis zwölf Balken steht der Wert über dem Haus, dafür entfallen Hilfslinien und Skala (**Auslegung**). Werte und Verhältnisse bleiben gleich.

## Akzeptanzkriterien

### AK-1 Lesetag
- **Gegeben** am Mittwoch wurde gelesen
- **Wenn** „Diese Woche“ angezeigt wird
- **Dann** zeigt das Fenster „Mi 23“ das Cover und eine brennende Kerze

### AK-2 Heute noch nicht gelesen
- **Gegeben** heute wurde noch nicht gelesen, gestern schon
- **Wenn** „Diese Woche“ angezeigt wird
- **Dann** ist das heutige Fenster umrandet, ohne Cover, die Kerze brennt nicht
- **Und** nach dem Eintragen von heute zeigt es Cover und brennende Kerze

### AK-3 Statistik
- **Gegeben** „Fensterplatz“ ist aktiv
- **Wenn** die Statistik für Woche bzw. Monat angezeigt wird
- **Dann** zeigt der Kalender Fenster
- **Und** das Diagramm zeigt Häuser mit denselben Werten wie in „Klassisch“

## Abgrenzung (nicht Teil dieses REQ)

- Der Jahreskalender (REQ-089) behält seine Form in den Farben des Stils.

## Abhängigkeiten

- REQ-083, REQ-084, REQ-087, REQ-088, REQ-103, REQ-108, REQ-198.

## Offene Fragen

- Keine.

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-27 | Erstellt aus den Konzeptbildern und CEO-Entscheidungen, umgesetzt in 0.19.0. Status „Implementiert“ | Scrum Master |
