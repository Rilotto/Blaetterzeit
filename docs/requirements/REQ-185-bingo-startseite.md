---
id: REQ-185
titel: Bingo – Bereich auf der Startseite, kompakt oder groß, und Bingo-Seite
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **mein Bingo auf der Startseite sehen, klein oder groß**, damit **ich meinen Stand im Blick habe und schnell weiterspiele**.

Quelle: `sprints/sprint-18/plan-0.18.6.md`; Konzept und Zusammenfassung vom CEO am 2026-12-25 bestätigt, Umsetzung beauftragt („Starte bitte mit der Umsetzung!“). „**Auslegung**“ hat der CEO noch nicht gesehen.

Bilder: [Startseite, Bild 3](referenzen/KONZEPT-018-6-anlegen.png), [interaktive Vorschau](referenzen/bingo-vorschau/index.html) („Kompakt“, „Groß“). Für den Platz auf der Startseite gilt dieser Text, nicht Bild 3.

## Anforderung (Satzschablone)

**Bereich und Ansicht**
- Das System muss auf der Startseite den Bereich „Bingo“ führen, im Standard hinter „Jahresziel“, nach dem Update sichtbar (Platz und Sichtbarkeit: REQ-178).
- Im Blatt „Deine Startseite“ muss unter der Zeile „Bingo“ die Wahl „Ansicht: Kompakt | Groß“ stehen, Voreinstellung „Kompakt“. Sie gilt erst mit „Speichern“ und bleibt dauerhaft gespeichert (ADR-0002). Sie ist auch bei ausgeblendetem Bereich bedienbar (**Auslegung**, wie REQ-179).

**Laufende Karte**
- „Kompakt“ muss Mini-Karte, „Bingo <Jahr>“, „7 von 25“ und „1 Reihe geschafft“ bzw. „n Reihen geschafft“ zeigen. Antippen öffnet die Bingo-Seite.
- „Groß“ muss die ganze Karte zeigen. Felder lassen sich dort wie auf der Bingo-Seite vergrößern und schaffen, samt Animation (REQ-183, REQ-184). Auch die Liste „Deine Bingos“ steht dort unter der Karte (**Auslegung**, Festlegung Scrum Master). Die Überschrift öffnet die Bingo-Seite.

**Keine laufende Karte** (in beiden Ansichten gleich)
- Ohne Karte muss die Kachel „Bingo <Jahr> anlegen“ zeigen, bei einem Entwurf „Bingo <Jahr> weiter ausfüllen“ mit „9 von 25 Feldern ausgefüllt“. Antippen öffnet die Bingo-Seite mit dieser Karte.
- Das Jahr ist das laufende. Gibt es im Dezember für das laufende Jahr weder Karte noch Entwurf, ist es das nächste Jahr. Ein Entwurf des laufenden Jahres geht vor (**Auslegung**).
- Ist in diesem Fall die Karte des nächsten Jahres schon gestartet, muss die Kachel „Bingo <Jahr>“ mit „Spielbar ab 01.01.<Jahr>“ zeigen (**Auslegung**).

**Bingo-Seite**
- Die Bingo-Seite muss eine vollwertige Seite sein, der Menüpunkt „Start“ ist aktiv. Zurück führt zur Startseite, beim Anlegen auch „✕“ (Bild 1). Der Entwurf bleibt dabei erhalten.

## Akzeptanzkriterien

### AK-1 Bereich nach dem Update
- **Gegeben** es ist keine Einstellung der Startseite gespeichert
- **Wenn** Version 0.18.6 die Startseite zeigt
- **Dann** steht der Bereich „Bingo“ zwischen „Jahresziel“ und „Zitat des Tages“, in der Ansicht „Kompakt“

### AK-2 Kompakt
- **Gegeben** die laufende 5 × 5-Karte 2027 mit 7 geschafften Feldern und einer geschafften Reihe
- **Wenn** der Nutzer die Startseite betrachtet
- **Dann** zeigt der Bereich die Mini-Karte mit 7 markierten Feldern, „Bingo 2027“, „7 von 25“ und „1 Reihe geschafft“
- **Und** bei zwei Reihen steht dort „2 Reihen geschafft“, ohne Reihe „0 Reihen geschafft“
- **Und** Antippen öffnet die Bingo-Seite

### AK-3 Ansicht umstellen
- **Gegeben** das Blatt „Deine Startseite“ mit „Kompakt“
- **Wenn** der Nutzer unter „Bingo“ „Groß“ wählt und „Speichern“ antippt
- **Dann** zeigt die Startseite die ganze Karte, auch nach einem Neustart
- **Und** schließt er das Blatt stattdessen mit „✕“, bleibt „Kompakt“

### AK-4 Groß direkt spielbar
- **Gegeben** die Ansicht „Groß“, in Zeile 1 fehlt ein Feld
- **Wenn** der Nutzer es auf der Startseite antippt und als geschafft markiert
- **Dann** läuft die Animation mit Stempel auf der Startseite, und die Bingo-Seite zeigt denselben Stand
- **Und** Antippen der Überschrift „Bingo 2027“ öffnet die Bingo-Seite

### AK-5 Keine Karte
- **Gegeben** heute ist der 10.03.2027, es gibt keine Karte für 2027
- **Wenn** der Nutzer die Startseite betrachtet und die Kachel antippt
- **Dann** steht dort „Bingo 2027 anlegen“, und es öffnet sich die Bingo-Seite mit „Neues Bingo“ für 2027

### AK-6 Entwurf
- **Gegeben** ein Entwurf 5 × 5 für 2027 mit 9 ausgefüllten Feldern
- **Wenn** der Nutzer die Startseite betrachtet
- **Dann** zeigt die Kachel „Bingo 2027 weiter ausfüllen“ und „9 von 25 Feldern ausgefüllt“, Antippen öffnet den Entwurf

### AK-7 Dezember ohne laufende Karte
- **Gegeben** heute ist der 05.12.2027, für 2027 gibt es weder Karte noch Entwurf
- **Wenn** für 2028 nichts, ein Entwurf bzw. eine gestartete Karte vorhanden ist
- **Dann** zeigt die Kachel „Bingo 2028 anlegen“, „Bingo 2028 weiter ausfüllen“ bzw. „Bingo 2028“ mit „Spielbar ab 01.01.2028“

### AK-8 Dezember mit laufender Karte
- **Gegeben** heute ist der 05.12.2027, die Karte 2027 läuft, für 2028 gibt es einen Entwurf
- **Wenn** der Nutzer die Startseite betrachtet
- **Dann** zeigt der Bereich weiterhin die Karte 2027

### AK-9 Bingo-Seite und zurück
- **Gegeben** die Bingo-Seite, geöffnet von der Startseite
- **Wenn** der Nutzer sie betrachtet und Zurück bzw. Android-Zurück antippt
- **Dann** ist der Menüpunkt „Start“ aktiv, und danach ist die Startseite zu sehen

## Abgrenzung (nicht Teil dieses REQ)

- Eigener Menüpunkt für Bingo, Bingo in der Statistik.
- Sortieren und Ausblenden der Bereiche (REQ-178).

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071), Hintergrundbild wie auf den übrigen vollwertigen Seiten (REQ-128).

## Abhängigkeiten

- **REQ-178** (Standardreihenfolge angepasst), **REQ-179** (Muster der Wahl im Blatt), **REQ-181, REQ-183, REQ-184, REQ-186**, ADR-0002.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-25 | Erstellt aus dem vom CEO bestätigten Plan 0.18.6 und beauftragt. Auslegungen markiert. Status „In Umsetzung“ (Festlegung Scrum Master) | Anforderungsmanager |
| 2026-12-25 | Festlegung Scrum Master als Auslegung: „Deine Bingos“ in „Groß“ auch auf der Startseite | Anforderungsmanager |
