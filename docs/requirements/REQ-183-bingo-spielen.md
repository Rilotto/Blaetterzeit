---
id: REQ-183
titel: Bingo – Feld vergrößern und mit Buch und Datum als geschafft markieren
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **ein Bingofeld mit einem gelesenen Buch als geschafft markieren**, damit **ich sehe, welches Buch welche Aufgabe erfüllt hat**.

Quelle: `sprints/sprint-18/plan-0.18.6.md`; Konzept und Zusammenfassung vom CEO am 2026-12-25 bestätigt, Umsetzung beauftragt („Starte bitte mit der Umsetzung!“). „**Auslegung**“ hat der CEO noch nicht oder nur teilweise gesehen („**Auslegung SM**“: Scrum Master).

Bilder: [Spielen, Bilder 4–6](referenzen/KONZEPT-018-6-spielen.png), [interaktive Vorschau](referenzen/bingo-vorschau/index.html), Stern [hell](referenzen/bingo-vorschau/stern-hell.png) und [dunkel](referenzen/bingo-vorschau/stern-dunkel.png). Bei Widerspruch gilt die Vorschau. „Nicht geschafft“ kommt gegenüber Bild 6 hinzu.

## Anforderung (Satzschablone)

**Vergrößern**
- Wenn der Nutzer ein Feld einer gestarteten Karte antippt, muss das System es aus seinem Platz heraus vergrößern. Erneutes Antippen, Antippen der Abdunklung und Android-Zurück schließen es ohne Änderung.
- Vor dem 01.01. des Kartenjahres lässt sich ein Feld nur ansehen, mit dem Hinweis „Spielbar ab 01.01.<Jahr>“ (REQ-186, **Auslegung SM**).

**Als geschafft markieren**
- Ein offenes Feld muss vergrößert die Aufgabe, „Welches Buch?“ mit Covern (waagerecht scrollbar, zuletzt beendete zuerst), „Geschafft am“ und „Geschafft“ zeigen. Das zuletzt beendete Buch ist vorausgewählt (Vorschau).
- Zur Auswahl stehen genau die Bücher mit Status *gelesen* und „Beendet am“ im Kartenjahr, die auf dieser Karte noch kein Feld füllen.
- „Geschafft am“ ist mit dem Beendet-Datum des gewählten Buches vorbelegt und änderbar, vom 01.01. bis 31.12. des Kartenjahres und nicht in der Zukunft. Das „Beendet am“ des Buches ändert sich dadurch nicht (**Auslegung**).
- Gibt es kein passendes Buch, muss das System „Du hast noch kein passendes Buch beendet“ zeigen, „Geschafft“ ist inaktiv.

**Geschafftes Feld**
- Das Feld muss ausgegraut sein (Farbrubrik GhostFrame) und statt Aufgabe und Gestaltung den Stern, den Buchtitel und das Datum als TT.MM.JJ zeigen. Der Stern folgt der Palette: helle mit `stern-hell.png`, dunkle mit `stern-dunkel.png`.
- Lange Buchtitel stehen im Feld in höchstens zwei Zeilen mit „…“, vergrößert vollständig (**Auslegung SM**).
- Vergrößert zeigt es Aufgabe, großen Stern, Buchtitel, Datum (TT.MM.JJJJ), „Ändern“ und „Nicht geschafft“.
- „Ändern“ muss Buch und Datum wieder wählbar machen. Das bisherige Buch ist vorausgewählt und bleibt wählbar, auch wenn es gelöscht oder nicht mehr gelesen ist (**Auslegung**). „Ändern“ und danach Zurück speichert nichts (**Auslegung SM**).
- „Nicht geschafft“ macht das Feld ohne Rückfrage wieder offen (**Auslegung**: ohne Rückfrage).
- Wird das Buch gelöscht, umbenannt oder ist es nicht mehr gelesen, bleibt das Feld geschafft. Titel und Datum sind am Feld gespeichert (**Auslegung SM**).

## Akzeptanzkriterien

### AK-1 Vergrößern und schließen
- **Gegeben** die laufende Karte mit dem offenen Feld „Spielt am Meer“
- **Wenn** der Nutzer es antippt
- **Dann** wächst es aus seinem Platz heraus und zeigt „Spielt am Meer“, „Welches Buch?“, „Geschafft am“, „Geschafft“
- **Und** erneutes Antippen, die Abdunklung bzw. Android-Zurück schließen es, das Feld bleibt offen

### AK-2 Bücher zur Auswahl
- **Gegeben** Karte 2027; „Der Hafen“ (*gelesen*, 20.03.2027), „Inselsommer“ (*gelesen*, 15.03.2027), „Glasherz“ (*gelesen*, 10.03.2027, füllt schon ein Feld), „Alt“ (*gelesen*, 30.12.2026), „Ohne Datum“ (*gelesen*, kein Beendet-Datum), „Offen“ (*am lesen*)
- **Wenn** der Nutzer ein offenes Feld vergrößert
- **Dann** stehen genau „Der Hafen“, „Inselsommer“ in dieser Reihenfolge zur Wahl

### AK-3 Datum vorbelegt
- **Gegeben** die Auswahl aus AK-2
- **Wenn** das Feld sich öffnet bzw. der Nutzer „Inselsommer“ antippt
- **Dann** steht bei „Geschafft am“ 20.03.2027 bzw. 15.03.2027

### AK-4 Grenzen des Datums
- **Gegeben** Karte 2027, heute ist der 25.03.2027
- **Wenn** der Nutzer „Geschafft am“ ändert
- **Dann** sind 01.01.2027 und 25.03.2027 möglich, 31.12.2026 und 26.03.2027 nicht
- **Und** das „Beendet am“ des Buches bleibt unverändert

### AK-5 Als geschafft markieren
- **Gegeben** „Der Hafen“ ist gewählt, Datum 20.03.2027
- **Wenn** der Nutzer „Geschafft“ antippt
- **Dann** schließt sich die Vergrößerung, das Feld ist ausgegraut und zeigt Stern, „Der Hafen“ und „20.03.27“
- **Und** das gilt auch nach einem Neustart

### AK-6 Kein passendes Buch
- **Gegeben** kein Buch erfüllt die Bedingungen
- **Wenn** der Nutzer ein offenes Feld vergrößert
- **Dann** steht dort „Du hast noch kein passendes Buch beendet“, und „Geschafft“ ist inaktiv

### AK-7 Geschafftes Feld vergrößert
- **Gegeben** das Feld „Spielt im Winter“, geschafft mit „Winterkinder“ am 19.01.2027
- **Wenn** der Nutzer es antippt
- **Dann** zeigt es „Spielt im Winter“, den großen Stern, „Winterkinder“, „19.01.2027“, „Ändern“ und „Nicht geschafft“

### AK-8 Ändern
- **Gegeben** das Feld aus AK-7
- **Wenn** der Nutzer über „Ändern“ das Buch „Der Hafen“ und den 21.03.2027 wählt und bestätigt
- **Dann** zeigt das Feld „Der Hafen“ und „21.03.27“, und „Winterkinder“ steht für andere Felder wieder zur Wahl
- **Und** nur das Datum zu ändern, ist ebenfalls möglich

### AK-9 Nicht geschafft
- **Gegeben** das Feld aus AK-7
- **Wenn** der Nutzer „Nicht geschafft“ antippt
- **Dann** ist das Feld wieder offen, zeigt Aufgabe und Gestaltung, und „Winterkinder“ steht wieder zur Wahl

### AK-10 Buch gelöscht oder nicht mehr gelesen
- **Gegeben** das Feld aus AK-7
- **Wenn** „Winterkinder“ gelöscht bzw. auf *ungelesen* gesetzt wird
- **Dann** bleibt das Feld geschafft mit „Winterkinder“ und „19.01.27“

### AK-11 Stern je Palette
- **Gegeben** ein geschafftes Feld
- **Wenn** „Pergament“ bzw. „Nachtwald“ aktiv ist
- **Dann** erscheint der Stern aus `stern-hell.png` bzw. `stern-dunkel.png`

## Abgrenzung (nicht Teil dieses REQ)

- Automatisches Erkennen, welches Buch zu welcher Aufgabe passt.
- Dasselbe Buch auf mehreren Feldern einer Karte.
- Vibration (**Auslegung SM**).

## Qualitätsanforderungen

- Vergrößern und Schließen ruckelfrei wie in der Vorschau (nur `transform` und `opacity`), bei „Bewegungen reduzieren“ ohne Bewegung.
- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).

## Abhängigkeiten

- **REQ-181** (gestartete Karte), **REQ-184** (Reihen und Animation), **REQ-186** (ab wann spielbar, vergangene Jahre), **REQ-008**, **REQ-085** (Beendet am, unverändert), ADR-0002.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-25 | Erstellt aus dem vom CEO bestätigten Plan 0.18.6 und beauftragt. Auslegungen markiert. Status „In Umsetzung“ (Festlegung Scrum Master) | Anforderungsmanager |
| 2026-12-25 | Festlegungen Scrum Master als Auslegung: „Ändern“ und Zurück, nur ansehen vor dem 01.01., lange Buchtitel, keine Vibration | Anforderungsmanager |
