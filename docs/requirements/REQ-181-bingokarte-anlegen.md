---
id: REQ-181
titel: Bingo – Karte anlegen, ausfüllen, würfeln, anordnen und starten
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **mir eine Bingokarte mit eigenen oder gewürfelten Leseaufgaben anlegen**, damit **ich das Jahr über spielerisch lese**.

Quelle: `sprints/sprint-18/plan-0.18.6.md`; Konzept und Zusammenfassung vom CEO am 2026-12-25 bestätigt, Umsetzung beauftragt („Starte bitte mit der Umsetzung!“). „**Auslegung**“ hat der CEO noch nicht oder nur teilweise gesehen („**Auslegung SM**“: Scrum Master).

Bilder: [Anlegen, Bilder 1–2](referenzen/KONZEPT-018-6-anlegen.png), [interaktive Vorschau](referenzen/bingo-vorschau/index.html). Für das Aussehen gilt die Vorschau vor den Bildern, für das Verhalten dieser Text. Das „Freie Feld“ in Bild 1 entfällt.

## Anforderung (Satzschablone)

**Karte**
- Das System muss die Größen 3 × 3, 4 × 4 und 5 × 5 anbieten, Voreinstellung 5 × 5. Es gibt kein Freifeld. Leere Felder sind gestrichelt und zeigen „+“.
- Der Titel lautet bis zum Start „Neues Bingo“, danach „Bingo <Jahr>“.
- Das System muss jede Änderung am Entwurf sofort dauerhaft über die Repository-Schnittstelle speichern (ADR-0002). Eine neue Karte wird mit der ersten Änderung gespeichert, nicht schon beim Öffnen (**Auslegung SM**).
- Lässt sich das Bingo nicht laden oder eine Änderung nicht speichern, muss das System das melden und den gespeicherten Stand erhalten (AK-13, AK-14, **Auslegung SM**).

**Feld ausfüllen**
- Wenn der Nutzer ein Feld des Entwurfs kurz antippt, muss das System das Blatt „Feld ausfüllen“ öffnen: Vorschau des Feldes, Textfeld (höchstens 40 Zeichen), Gestaltung (REQ-182), „Vorschlag würfeln“, „Übernehmen“, bei ausgefülltem Feld auch „Leeren“.
- Eingaben ändern das Feld erst mit „Übernehmen“. „Leeren“ wirkt dagegen sofort und schließt das Blatt (**Auslegung SM**). „✕“, Abdunklung, Herunterziehen und Android-Zurück verwerfen die Eingabe. Ohne Text (auch nur Leerzeichen) ist „Übernehmen“ inaktiv (**Auslegung**).

**Würfeln**
- Die Vorschläge müssen genau die Aufgaben aus `sprints/sprint-18/bingo-aufgaben.txt` sein, Text und Emoji unverändert.
- „Vorschlag würfeln“ muss Text und Emoji im Blatt setzen, bei jedem Antippen einen anderen Vorschlag. „Rest würfeln“ muss alle leeren Felder füllen und ausgefüllte unverändert lassen.
- Der Würfel darf keine Aufgabe setzen, die schon auf der Karte steht, auch nicht als eigener Text. Groß-/Kleinschreibung und Leerzeichen am Rand zählen nicht. Selbst getippte Doppelte sind erlaubt (**Auslegung**).

**Anordnen und Größe ändern**
- „Mischen“ muss alle Felder zufällig anordnen, auch leere. Text und Gestaltung bleiben zusammen.
- Zieht der Nutzer ein Feld nach langem Drücken auf ein anderes, müssen beide den Platz tauschen. Mit der Tastatur geht das über Umschalt + Pfeiltasten.
- Beim Ändern der Größe rücken die Felder in Lesereihenfolge nach, ausgefüllte zuerst (**Auslegung SM**). Gehen dabei ausgefüllte Felder verloren, muss das System vorher nachfragen.

**Starten und löschen**
- „Bingo starten“ ist nur aktiv, wenn alle Felder ausgefüllt sind. Das System muss nachfragen und darauf hinweisen, dass die Karte danach fest ist. Danach lassen sich Aufgaben, Gestaltung, Größe und Anordnung nicht mehr ändern.
- Ganz unten auf der Bingo-Seite muss „Karte löschen“ stehen, für den Entwurf und die laufende Karte, mit Rückfrage (**Auslegung SM**, damit ein Fehlstart nicht das Jahr blockiert).

## Akzeptanzkriterien

### AK-1 Neue Karte
- **Gegeben** für 2027 gibt es keine Karte
- **Wenn** der Nutzer das Bingo 2027 anlegt
- **Dann** erscheint „Neues Bingo“ mit gewähltem 5 × 5 und 25 leeren Feldern mit „+“, ohne Freifeld
- **Und** bei 3 × 3 sind es 9, bei 4 × 4 sind es 16 Felder

### AK-2 Feld ausfüllen, ändern, leeren
- **Gegeben** ein leeres Feld
- **Wenn** der Nutzer es antippt, „Cover mit Blumen“ eingibt und „Übernehmen“ antippt
- **Dann** zeigt das Feld „Cover mit Blumen“
- **Und** es lässt sich erneut antippen und ändern; „Leeren“ macht daraus wieder ein leeres Feld mit „+“

### AK-3 Grenzen der Eingabe
- **Gegeben** das Blatt „Feld ausfüllen“
- **Wenn** der Nutzer 41 Zeichen eingibt bzw. nur Leerzeichen eingibt bzw. einen Text eingibt und mit „✕“ schließt
- **Dann** bleiben 40 Zeichen stehen bzw. ist „Übernehmen“ inaktiv bzw. bleibt das Feld unverändert

### AK-4 „Vorschlag würfeln“
- **Gegeben** das Blatt „Feld ausfüllen“
- **Wenn** der Nutzer „Vorschlag würfeln“ zweimal antippt
- **Dann** stehen jedes Mal Text und zugehöriges Emoji einer Aufgabe aus der Liste im Blatt, z. B. „Drachen“ mit 🐉, beim zweiten Mal eine andere
- **Und** das Feld ändert sich erst mit „Übernehmen“

### AK-5 „Rest würfeln“ ohne Doppelte
- **Gegeben** eine 5 × 5-Karte mit den eigenen Texten „ drachen “ und „Mein Lieblingsbuch“, sonst leer
- **Wenn** der Nutzer „Rest würfeln“ antippt
- **Dann** sind alle 25 Felder ausgefüllt, die zwei eigenen unverändert
- **Und** keine Aufgabe kommt doppelt vor, „Drachen“ wurde nicht gewürfelt

### AK-6 Aufgabenliste vollständig
- **Gegeben** die Datei `bingo-aufgaben.txt`
- **Wenn** sie mit den Vorschlägen der App verglichen wird
- **Dann** stimmen Gruppen, Emojis und Texte vollständig überein

### AK-7 „Mischen“
- **Gegeben** eine Karte mit 10 ausgefüllten und 15 leeren Feldern
- **Wenn** der Nutzer „Mischen“ antippt
- **Dann** enthält sie dieselben 10 Felder mit ihrer Gestaltung und 15 leere in zufälliger Anordnung

### AK-8 Felder tauschen
- **Gegeben** Feld 1 „Drachen“ und Feld 7 „Hörbuch“
- **Wenn** der Nutzer Feld 1 lange drückt und auf Feld 7 zieht
- **Dann** steht „Hörbuch“ auf Feld 1 und „Drachen“ auf Feld 7, alle anderen Felder bleiben
- **Und** kurzes Antippen öffnet weiterhin das Blatt

### AK-9 Größe ändern
- **Gegeben** eine 4 × 4-Karte mit 10 ausgefüllten Feldern
- **Wenn** der Nutzer 3 × 3 wählt und die Rückfrage bestätigt
- **Dann** bleiben die ersten 9 ausgefüllten Felder in Lesereihenfolge
- **Und** lehnt er ab, bleibt die Karte unverändert 4 × 4
- **Und** mit nur 9 ausgefüllten Feldern oder beim Wechsel auf 5 × 5 gibt es keine Rückfrage und keinen Verlust

### AK-10 Entwurf übersteht Neustart
- **Gegeben** ein Entwurf 4 × 4 mit drei ausgefüllten Feldern
- **Wenn** die App ohne weiteres Zutun neu gestartet wird
- **Dann** sind Größe, Texte, Gestaltung und Anordnung unverändert

### AK-11 „Bingo starten“
- **Gegeben** eine Karte für 2027
- **Wenn** noch ein Feld leer ist bzw. alle ausgefüllt sind und der Nutzer „Bingo starten“ antippt und bestätigt
- **Dann** ist „Bingo starten“ inaktiv bzw. heißt die Seite „Bingo 2027“, und Größe, „Rest würfeln“, „Mischen“, Tauschen und „Feld ausfüllen“ sind nicht mehr möglich
- **Und** lehnt er die Rückfrage ab, bleibt die Karte ein Entwurf

### AK-12 „Karte löschen“
- **Gegeben** ein Entwurf bzw. eine laufende Karte für 2027
- **Wenn** der Nutzer „Karte löschen“ antippt und bestätigt
- **Dann** gibt es für 2027 keine Karte mehr, auch nach einem Neustart, und eine neue lässt sich anlegen
- **Und** lehnt er ab, bleibt die Karte unverändert

### AK-13 Laden schlägt fehl (**Auslegung SM**)
- **Gegeben** eine gespeicherte Karte
- **Wenn** sich das Bingo auch beim zweiten Versuch nicht laden lässt
- **Dann** zeigen Kachel und Bingo-Seite „Dein Bingo konnte nicht geladen werden“ und „Erneut versuchen“
- **Und** nichts lässt sich anlegen oder ändern, die gespeicherte Karte bleibt unverändert
- **Und** ein Fehler nur beim Aufräumen (alte Entwürfe, Bilddateien) hat keinen Einfluss auf das Laden

### AK-14 Speichern schlägt fehl (**Auslegung SM**)
- **Gegeben** eine Karte, als Entwurf oder laufend
- **Wenn** sich eine Änderung nicht speichern lässt
- **Dann** erscheint „Konnte nicht gespeichert werden. Bitte versuche es erneut.“, und die Karte zeigt den zuletzt gespeicherten Stand
- **Und** es gibt keine Feier (REQ-184)

## Abgrenzung (nicht Teil dieses REQ)

- Eigene Aufgaben in die Vorschlagsliste aufnehmen, Karte teilen oder drucken.
- Vergangene Karten löschen.

## Qualitätsanforderungen

- Lange Texte müssen auch in 5 × 5 vollständig im Feld stehen, die Schrift passt sich an (Silbentrennung REQ-111). Wörter werden erst getrennt, wenn die Schrift sonst unter 8 px fiele (**Auslegung SM**).
- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).

## Abhängigkeiten

- **REQ-182** (Gestaltung), **REQ-183** (Spielen), **REQ-185** (Zugang), **REQ-186** (Jahre), **REQ-111**, ADR-0002.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-25 | Erstellt aus dem vom CEO bestätigten Plan 0.18.6 und beauftragt. Auslegungen markiert. Status „In Umsetzung“ (Festlegung Scrum Master) | Anforderungsmanager |
| 2026-12-25 | Festlegungen Scrum Master als Auslegung: AK-13 (Laden), AK-14 (Speichern) neu; „Leeren“, erstes Speichern, Worttrennung präzisiert | Anforderungsmanager |
