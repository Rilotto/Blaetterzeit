---
id: REQ-201
titel: Fensterplatz – Lesetage auf der Startseite als Fenster mit Cover und Kerze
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

- Das System muss im Stil „Fensterplatz“ in „Diese Woche“ (REQ-103) jeden Tag als Bogenfenster zeigen: an Lesetagen das Cover (Regeln wie REQ-088) und davor eine brennende Kerze, die es überschneidet; an anderen Tagen ein leeres Fenster mit einer Kerze, die nicht brennt.
- Auch heute erscheint das Cover erst, wenn an dem Tag gelesen wurde. Heute trägt einen zusätzlichen Rahmen.
- Auf der Fensterbank stehen Wochentag und Tag („Mo 21“).
- Auf der Startseite steht neben der Serie statt der Flamme eine Kerze: brennend, ruhend oder aus wie in REQ-108; dazu „n Tage in Folge“ bzw. „1 Tag“, ohne Serie kein Text (**Auslegung**).
- Die Statistik zeigt im Kalender die Cover ohne Fenster und Kerzen wie in REQ-088, neben der Serie die Flamme.
- Das Diagramm (REQ-083, REQ-084) zeigt statt Balken Buchrücken, die auf einem Walnussbrett stehen: Höhe nach dem Wert, oben der Anteil „aus beendeten Büchern“. Bis zwölf Abschnitte steht der Wert über dem Buch; Hilfslinien und Skala entfallen. Ohne Wert bleibt der Platz leer. In „Klassisch“ bleiben die Balken.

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
- **Dann** zeigt der Kalender die Cover ohne Fenster und Kerzen, neben der Serie steht die Flamme
- **Und** das Diagramm zeigt Buchrücken auf einem Brett mit denselben Werten wie in „Klassisch“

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
| 2026-12-27 | CEO: Häuser und „Büsche“ gefallen nicht, im Kalender der Statistik wieder Cover statt Fenster mit Kerzen. Bis zur Auswahl eines neuen Diagramms schlichte Balken | Scrum Master |
| 2026-12-27 | CEO wählt aus drei Vorschlägen „Buchrücken“ für das Diagramm; Flamme statt Kerze neben der Serie in der Statistik (CEO: „ja bitte“) | Scrum Master |
