---
id: REQ-205
titel: Elixier – Startseite mit Jahreselixier, Lesebrett und Wochenbrett
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **meine aktuellen Bücher und mein Jahresziel in einer Szene sehen**, damit **ich sofort weiterlesen möchte**.

CEO (wörtlich): „unter der Prozentzahl eines jedes Buches soll der Titel stehen. Mehr nicht. Mit einem Klick auf die Prozentzahl kann ich die Seitenzahl aktualisieren. Beim Klick aufs Buchcover oder den Buchtitel komm ich in die Buchdetails.“

Quelle: Konzeptbilder „Elixier“ und Entscheidungen des CEO im Chat am 2026-12-28; Umsetzung am selben Tag beauftragt („Okay, das Design gefällt mir. Setze dies bitte für die gesamte App um“). **Auslegung** = vom Scrum Master festgelegt, dem CEO noch nicht einzeln gezeigt.

## Anforderung (Satzschablone)

- Das System muss oben das Jahreselixier zeigen: eine große, immer gleich gefüllte Flasche, deren Etikett gelesene Bücher und Ziel nennt („31 von 40 Büchern“), ohne Ziel „Ziel festlegen“. Antippen wirkt wie die Kachel „Jahresziel“ (REQ-104, REQ-123).
- Ist der Bereich „Jahresziel“ ausgeblendet (REQ-178), bleibt das Etikett leer (**Auslegung**).
- Bis zu drei gerade gelesene Bücher stehen auf einem Brett, das erste bei dreien in der Mitte. Darunter hängt je Buch ein Messingschild mit der Prozentzahl, darunter steht nur der Titel. Weitere Bücher folgen als Zeilen (**Auslegung**).
- Antippen der Prozentzahl öffnet „Aktuelle Seite“, ohne Seitenanzahl „Buchlänge“; Cover und Titel öffnen die Buchdetails.
- „Diese Woche“ zeigt an Lesetagen das Cover mit leuchtendem Rand: golden, am Tag des Beendens violett. An den übrigen Tagen steht ein leeres Fläschchen.

## Akzeptanzkriterien

### AK-1 Jahreselixier
- **Gegeben** das Ziel ist 40, ein Buch ist beendet
- **Wenn** die Startseite angezeigt wird
- **Dann** steht auf dem Etikett „1 von 40 Büchern“, ohne Ziel „Ziel festlegen“
- **Und** Antippen öffnet ohne Ziel das Blatt „Jahresziel“

### AK-2 Lesebrett
- **Gegeben** ein Buch mit Seitenanzahl wird gelesen
- **Wenn** seine Prozentzahl angetippt wird
- **Dann** öffnet sich „Aktuelle Seite“
- **Und** Cover und Titel öffnen die Buchdetails

### AK-3 Mehr als drei Bücher
- **Gegeben** vier Bücher werden gelesen
- **Wenn** die Startseite angezeigt wird
- **Dann** stehen drei auf dem Brett, das vierte folgt darunter mit seinem Fortschritt

### AK-4 Diese Woche
- **Gegeben** am Mittwoch wurde gelesen, heute nicht
- **Wenn** „Diese Woche“ angezeigt wird
- **Dann** leuchtet am Mittwoch das Cover, heute steht ein leeres Fläschchen

## Abgrenzung (nicht Teil dieses REQ)

- Füllstand der Elixiere nach dem Lesestand (CEO: „Dann lassen wir das mit den dynamischen Füllständen“).

## Abhängigkeiten

- REQ-102, REQ-103, REQ-104, REQ-123, REQ-178, REQ-204.

## Offene Fragen

- Keine.

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-28 | Erstellt aus den Konzeptbildern und CEO-Entscheidungen, umgesetzt in 0.19.1. Status „Implementiert“ | Scrum Master |
