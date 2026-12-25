---
id: REQ-184
titel: Bingo – „BINGO!“ mit Animation, Stempel und Liste „Deine Bingos“
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **eine volle Reihe gefeiert und dokumentiert sehen**, damit **sich jedes Bingo lohnt und ich später weiß, wann es war**.

Quelle: `sprints/sprint-18/plan-0.18.6.md`; Konzept und Zusammenfassung vom CEO am 2026-12-25 bestätigt, Umsetzung beauftragt („Starte bitte mit der Umsetzung!“). „**Auslegung**“ hat der CEO noch nicht gesehen.

CEO (2026-12-25, wörtlich): „Ich hätte es noch gerne "flüssiger" also eher geschmeideiger.“ – „ich würde aber gerne noch wie eine art Dokumentation darunter haben wollen. Z.B. Zeile 5 horizontal: Bingo am xx.xx.xxxx.“

Bild: [interaktive Vorschau](referenzen/bingo-vorschau/index.html), maßgeblich für die Animation.

## Anforderung (Satzschablone)

**Reihen**
- Eine Reihe ist jede Zeile, jede Spalte und jede der beiden Diagonalen, also 8 bei 3 × 3, 10 bei 4 × 4, 12 bei 5 × 5. Sie ist geschafft, wenn alle ihre Felder geschafft sind. Ihr Datum ist das späteste Datum ihrer Felder.
- Felder geschaffter Reihen müssen dauerhaft einen Rahmen in Primär tragen.

**Animation und Stempel**
- Wenn ein geschafftes Feld eine neue Reihe vollendet, muss das System die Animation der Vorschau zeigen: Sterne nacheinander, Rahmen, diagonaler Stempel „BINGO!“ mit Datum, Konfetti.
- Vollendet ein Feld mehrere Reihen, gibt es eine gemeinsame Animation. Der Stempel zeigt das späteste Datum (**Auslegung**).
- Der Stempel einer Reihe muss beim nächsten Antippen der Karte verschwinden. Dieses Antippen öffnet kein Feld (Vorschau). Nach einem Neustart erscheint er nicht wieder.
- Bis der Stempel steht, nimmt die Karte kein Antippen an (**Auslegung**, Festlegung Scrum Master).
- Ist die ganze Karte geschafft, muss das System die größere Animation der Vorschau zeigen. Der Stempel bleibt dauerhaft, mit dem spätesten Datum aller Felder. Felder lassen sich trotzdem vergrößern.
- Die Animation läuft nur beim Schaffen, nicht beim Öffnen der Seite und nicht bei „Ändern“.
- Bei „Bewegungen reduzieren“ muss der Stempel ohne Bewegung und ohne Konfetti erscheinen.
- Wird ein Feld „Nicht geschafft“ (REQ-183), entfallen Rahmen, Eintrag und Stempel, soweit Reihe oder Karte nicht mehr voll sind (**Auslegung**).

**Liste „Deine Bingos“**
- Unter der Karte muss das System je geschaffter Reihe Name und „Bingo am TT.MM.JJJJ“ zeigen, nach Datum aufsteigend: „Zeile 5 horizontal“, „Spalte 2 vertikal“, „Diagonal von links oben“, „Diagonal von links unten“, zuletzt „Ganze Karte“. Bei gleichem Datum gilt die Reihenfolge Zeilen, Spalten, Diagonalen (**Auslegung**).
- Bei voller Karte stehen dort alle Reihen und zusätzlich „Ganze Karte“ (**Auslegung**, Festlegung Scrum Master).
- Ohne geschaffte Reihe ist die Liste ausgeblendet.

## Akzeptanzkriterien

### AK-1 Alle Reihen werden erkannt
- **Gegeben** Karten mit 3 × 3, 4 × 4 und 5 × 5
- **Wenn** genau die Felder einer Zeile, Spalte oder Diagonale geschafft sind
- **Dann** gilt genau diese Reihe als geschafft, bei insgesamt 8, 10 bzw. 12 möglichen Reihen
- **Und** fehlt eines ihrer Felder, gilt sie nicht als geschafft

### AK-2 Neue Reihe wird gefeiert
- **Gegeben** in Zeile 5 fehlt nur noch ein Feld, die übrigen tragen Daten bis zum 15.03.2027
- **Wenn** der Nutzer es mit dem 20.03.2027 als geschafft markiert
- **Dann** läuft die Animation, und schräg über der Karte steht „BINGO!“ mit „20.03.2027“
- **Und** die fünf Felder tragen einen Rahmen in Primär

### AK-3 Datum ist das späteste der Reihe
- **Gegeben** in Zeile 5 fehlt ein Feld, ein anderes trägt den 20.03.2027
- **Wenn** der Nutzer das fehlende Feld mit dem 01.02.2027 als geschafft markiert
- **Dann** zeigen Stempel und Liste den 20.03.2027

### AK-4 Stempel verschwindet, Rahmen bleibt
- **Gegeben** der Stempel aus AK-2
- **Wenn** der Nutzer ein Feld der Karte antippt
- **Dann** verschwindet der Stempel, kein Feld vergrößert sich, die Rahmen bleiben
- **Und** erst das nächste Antippen vergrößert ein Feld

### AK-5 Mehrere Reihen zugleich
- **Gegeben** ein Feld fehlt sowohl in Zeile 1 als auch in Spalte 1
- **Wenn** der Nutzer es als geschafft markiert
- **Dann** gibt es genau eine Animation und einen Stempel, beide Reihen tragen Rahmen und stehen in der Liste

### AK-6 Ganze Karte
- **Gegeben** es fehlt nur noch ein Feld der Karte, das späteste Datum ist der 28.12.2027
- **Wenn** der Nutzer es als geschafft markiert
- **Dann** läuft die größere Animation, und der Stempel „BINGO!“ mit „28.12.2027“ bleibt auch nach Antippen und Neustart
- **Und** die Liste endet mit „Ganze Karte“, „Bingo am 28.12.2027“

### AK-7 Keine Animation ohne neue Reihe
- **Gegeben** eine Karte mit einer geschafften Reihe
- **Wenn** der Nutzer die Seite öffnet, ein Feld dieser Reihe über „Ändern“ ändert oder ein Feld ohne neue Reihe schafft
- **Dann** erscheinen weder Animation noch Stempel

### AK-8 „Bewegungen reduzieren“
- **Gegeben** „Bewegungen reduzieren“ ist im System aktiv
- **Wenn** eine neue Reihe geschafft wird
- **Dann** erscheinen Rahmen und Stempel mit Datum sofort, ohne Bewegung und Konfetti

### AK-9 Liste „Deine Bingos“
- **Gegeben** „Spalte 2 vertikal“ wurde am 02.05.2027 und „Zeile 5 horizontal“ am 20.03.2027 geschafft
- **Wenn** der Nutzer die Karte betrachtet
- **Dann** steht darunter „Deine Bingos“ mit „Zeile 5 horizontal – Bingo am 20.03.2027“ und danach „Spalte 2 vertikal – Bingo am 02.05.2027“
- **Und** ohne geschaffte Reihe fehlt die Liste samt Überschrift

### AK-10 Reihe entfällt wieder
- **Gegeben** die ganze Karte ist geschafft
- **Wenn** der Nutzer ein Feld auf „Nicht geschafft“ setzt
- **Dann** entfallen der Stempel und in der Liste „Ganze Karte“ sowie alle Reihen mit diesem Feld
- **Und** einen Rahmen tragen nur noch Felder, die zu einer weiterhin vollen Reihe gehören
- **Und** schafft er es erneut, läuft die Animation wieder

## Abgrenzung (nicht Teil dieses REQ)

- Ton, Teilen des Bingos, Benachrichtigungen.

## Qualitätsanforderungen

- Die Animation bewegt nur über `transform` und `opacity`, zeichnet die Karte währenddessen nicht neu und braucht keine neue Abhängigkeit.
- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).

## Abhängigkeiten

- **REQ-183** (Felder schaffen), **REQ-185** (Animation auf der Startseite in „Groß“), **REQ-186** (vergangene Jahre).

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-25 | Erstellt aus dem vom CEO bestätigten Plan 0.18.6 und beauftragt. Auslegungen markiert. Status „In Umsetzung“ (Festlegung Scrum Master) | Anforderungsmanager |
| 2026-12-25 | Festlegungen Scrum Master als Auslegung: kein Antippen, bis der Stempel steht; Liste bei voller Karte | Anforderungsmanager |
