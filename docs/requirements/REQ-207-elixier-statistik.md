---
id: REQ-207
titel: Elixier – Statistik mit Pergament, Lederrücken und Setzkasten
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **meine Statistik wie ein Kuriositätenkabinett sehen**, damit **der Rückblick Freude macht**.

CEO (wörtlich): „Grundsätzlich gefällt mir das Design“; zur Statistik im Konzept: „Okay, das Design gefällt mir.“

Quelle: Konzeptbilder „Elixier“ und Entscheidungen des CEO im Chat am 2026-12-28; Umsetzung am selben Tag beauftragt („Okay, das Design gefällt mir. Setze dies bitte für die gesamte App um“). **Auslegung** = vom Scrum Master festgelegt, dem CEO noch nicht einzeln gezeigt.

## Anforderung (Satzschablone)

- Das System muss die Kacheln „Seiten“ und „Bücher“ auf Pergament zeigen; die große Zahl darunter entfällt, weil sie den Wert der Kachel wiederholt.
- Das Diagramm zeigt Buchrücken aus Leder auf einem Brett: violett „in Sessions“, darüber petrol „aus beendeten Büchern“. Werte und Legende wie REQ-084.
- Der Kalender für Woche und Monat ist ein Setzkasten: je Tag ein Fach mit Tageszahl, je Woche eine Reihe, an Lesetagen das Cover mit leuchtendem Rand (REQ-205). Heute ist unterstrichen.
- Der Jahreskalender (REQ-089) behält seine Form in den Farben des Stils (**Auslegung**).

## Akzeptanzkriterien

### AK-1 Kennzahlen
- **Gegeben** „Elixier“ ist aktiv
- **Wenn** die Statistik angezeigt wird
- **Dann** stehen beide Kacheln auf Pergament, die große Zahl fehlt
- **Und** in „Klassisch“ ist sie da

### AK-2 Lederrücken
- **Gegeben** an einem Tag stammen Seiten aus Sessions
- **Wenn** das Diagramm angezeigt wird
- **Dann** steht dort ein violetter Buchrücken mit demselben Wert wie in „Klassisch“

### AK-3 Setzkasten
- **Gegeben** der Monat Dezember 2026 ist gewählt
- **Wenn** der Kalender angezeigt wird
- **Dann** hat der Setzkasten fünf Reihen und 31 Fächer mit Tageszahl, an Lesetagen steht das Cover

## Abgrenzung (nicht Teil dieses REQ)

- Neue Kennzahlen.

## Abhängigkeiten

- REQ-081 bis REQ-089, REQ-204, REQ-205.

## Offene Fragen

- Keine.

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-28 | Erstellt aus den Konzeptbildern und CEO-Entscheidungen, umgesetzt in 0.19.1. Status „Implementiert“ | Scrum Master |
