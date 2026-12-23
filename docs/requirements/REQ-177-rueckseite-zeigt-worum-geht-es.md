---
id: REQ-177
titel: Rückseite ohne Foto zeigt den Text „Worum geht es?“, auch im 3D-Modell
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **auf der Rückseite ohne Foto den Text der Buchrückseite sehen**, damit **sie auch ohne Foto wie eine echte Buchrückseite wirkt**.

Quelle: `sprints/sprint-18/plan-0.18.4.md`; Konzept vom CEO am 2026-12-23 bestätigt („Ja sieht gut aus“), Umsetzung beauftragt. „**Auslegung**“ hat der CEO noch nicht gesehen.

CEO (2026-12-23, wörtlich): „Einfach als Formatierter Text, möglichst mittig. Bezüglich der Schriftgröße brauche ich deine Hilfe.“ Bestätigt: Schrift 14 bis 9, danach „ ...“.

Bild: [Rückseite, Bilder 4–6](referenzen/KONZEPT-018-4-rueckseite.png).

## Anforderung (Satzschablone)

**Vorrang**
- Das System muss auf der Rückseite (REQ-168) das Foto zeigen; ohne Foto den Text „Worum geht es?“ (REQ-176); ohne beides „Rückseite +“ wie bisher. Der „Klappentext“ erscheint dort nie.

**Darstellung**
- Das System muss den Text auf einer Fläche in Covergröße ohne gestrichelten Rahmen zeigen, in der Farbe der leeren Felder (REQ-014), mit Ecken und Schatten wie das Cover (REQ-157).
- Der Text muss waagerecht und senkrecht mittig in der starken Schriftfarbe stehen, mit Absätzen und ohne Silbentrennung. Der Abstand zwischen Absätzen ist kleiner als eine Leerzeile, die Zeilenhöhe beträgt etwa 1,35 (Richtwerte, die Optik prüft der CEO).

**Schriftgröße**
- Das System muss die größte Schrift zwischen 14 und 9 px wählen, bei der der ganze Text passt, in Schritten von 0,5 px (**Auslegung**: Schritt).
- Passt der Text auch bei 9 px nicht, muss das System ihn an einer Wortgrenze kürzen und mit „ ...“ enden lassen. Gekürzt wird nur die Anzeige, nicht der gespeicherte Text.
- Ändern sich Maße oder Text, muss das System die Anzeige sofort anpassen.

**Bedienung und 3D-Modell**
- Antippen, Doppeltipp und Wischen müssen wie in REQ-168 wirken. „Foto entfernen“ steht im Auswahlmenü nur bei hinterlegtem Foto.
- Das System muss ohne Foto, aber mit Text, denselben Text nach denselben Regeln auf der Rückseite des 3D-Modells (REQ-076) zeigen. Die Fläche hat auch dort die Farbe der leeren Felder statt „Primär“ bzw. Buchfarbe (**Auslegung**, Ausnahme zu REQ-163, damit der Text lesbar bleibt). Ohne beides bleibt das 3D-Modell wie bisher.

## Akzeptanzkriterien

### AK-1 Vorrang Foto, Text, „Rückseite +“
- **Gegeben** ein Buch mit Foto der Rückseite und Text „Worum geht es?“
- **Wenn** die Rückseite gezeigt wird
- **Dann** ist nur das Foto zu sehen
- **Und** nach „Foto entfernen“ ist der Text zu sehen, und nach Entfernen des Textes „Rückseite +“

### AK-2 Klappentext zählt nicht
- **Gegeben** ein Buch ohne Foto der Rückseite, nur mit „Klappentext“
- **Wenn** die Rückseite gezeigt wird
- **Dann** steht dort „Rückseite +“

### AK-3 Darstellung des Textes
- **Gegeben** ein Buch ohne Foto der Rückseite, „Worum geht es?“ mit zwei Absätzen
- **Wenn** die Rückseite gezeigt wird
- **Dann** stehen beide Absätze getrennt und mittig auf einer Fläche in Covergröße ohne gestrichelten Rahmen und ohne „Rückseite +“

### AK-4 Größte passende Schrift
- **Gegeben** Texte, die bis 14 px, bis höchstens 11,5 px bzw. erst bei 9 px ganz passen
- **Wenn** die Rückseite gezeigt wird
- **Dann** beträgt die Schrift 14, 11,5 bzw. 9 px, und der Text ist vollständig ohne „ ...“

### AK-5 Kürzen
- **Gegeben** ein Text, der bei 9 px nicht passt
- **Wenn** die Rückseite gezeigt wird
- **Dann** beträgt die Schrift 9 px, und der Text endet nach einem ganzen Wort mit „ ...“
- **Und** im Notizbuch steht der vollständige Text

### AK-6 Sofort angepasst
- **Gegeben** die Rückseite zeigt den Text
- **Wenn** der Nutzer den Text oder die Maße des Buches ändert und sichert
- **Dann** zeigt die Rückseite ohne erneutes Öffnen des Buches den neuen Text bzw. die zur neuen Fläche passende Schriftgröße

### AK-7 Bedienung wie bisher
- **Gegeben** die Rückseite zeigt den Text
- **Wenn** der Nutzer sie einmal antippt, doppelt antippt bzw. nach rechts wischt
- **Dann** erscheint das Auswahlmenü der Rückseite ohne „Foto entfernen“, öffnet sich die 3D-Ansicht bzw. ist das Cover zu sehen (REQ-168)

### AK-8 Rückseite im 3D-Modell
- **Gegeben** ein Buch mit Text ohne Foto der Rückseite, im zweiten Durchlauf mit beidem, im dritten ohne beides
- **Wenn** das 3D-Modell auf die Rückseite gedreht wird
- **Dann** zeigt sie den Text auf der Farbe der leeren Felder, das Foto bzw. die Fläche wie bisher (REQ-076, REQ-163)

## Abgrenzung (nicht Teil dieses REQ)

- Text auf der Rückseite in Regalen, Buchlisten und Bibliotheken.
- Einstellbare Schriftgröße, Ändern des Textes auf der Rückseite selbst.

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).

## Abhängigkeiten

- **REQ-168, REQ-076, REQ-163** (angepasst), **REQ-014, REQ-073, REQ-074, REQ-157** (unverändert), **REQ-176**.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-23 | Erstellt aus den CEO-Entscheidungen vom 2026-12-23 (Plan 0.18.4), Konzept bestätigt („Ja sieht gut aus“) und beauftragt. Auslegungen markiert. Status „In Umsetzung“ (Festlegung Scrum Master) | Anforderungsmanager |
