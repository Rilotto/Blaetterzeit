---
id: REQ-066
titel: Seite „Profil“ – Abschnitt „App“ mit Zeile „Design“
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **im Menüpunkt „Profil“ einen Abschnitt „App“ mit dem Eintrag „Design“**, damit **ich das Aussehen der App von dort aus wählen kann**.

CEO (2026-11-18, wörtlich): „In dem Reiter "profil" soll es nun einen neuen Abschnitt geben -> "App". In diesem soll es ein Untermenü geben (wie bei den Buchdetails -> Ausgabe). In diesem Untermenü ist unser erster Punkt: "Design".“
Abstimmung des Mockups des Scrum Masters (CEO, wörtlich): „Deine Ideen gefallen mir alle. Setzen wir so um.“

## Anforderung (Satzschablone)

- Das System muss in der Zielansicht des Menüpunkts „Profil“ einen Abschnitt mit der Überschrift „App“ in der Schriftgrößenstufe „Label“ (REQ-065) darstellen.
- Das System muss unter dieser Überschrift eine Karte darstellen, die die Zeilen „Design“, „Hintergrundbild“ (REQ-128), „Regalbretter“ (REQ-125), „Charakterkarten“ (REQ-195), „Buchschatten“ (REQ-157), „Deine Startseite“ (REQ-178), „Logo“ (REQ-122), „Autorennamen“ (REQ-156) und „Versionsinfo“ (REQ-113) in dieser Reihenfolge enthält (**Auslegung**: Reihenfolge an REQ-156 angeglichen) und genauso aussieht wie die Karte „Ausgabe“ in den Buchdetails (REQ-056): dieselbe Kartenfläche (heller als der Hintergrund) sowie dieselbe Zeilengestaltung, Trennlinien und Pfeile.
- Das System muss in der Zeile „Design“ rechts die aktuelle Wahl als „<Farbdesign> · <Schrift> ›“ anzeigen (z. B. „Pergament · Fraunces ›“). Bei unterschiedlicher Überschriften- und Text-Schrift steht als Schrift „<Überschriften> / <Text>“ (REQ-158).
- Wenn der Nutzer die Zeile „Design“ antippt, muss das System das Fenster „Design“ (REQ-067) öffnen.
- Die Zielansicht „Profil“ zeigt nicht mehr „under construction :)“.
- Das System muss alle Karten und Zeilen der Seite „Profil“ (Abschnitte „Du“, „Deine Bibliothek“, „App“) über die verfügbare Bildschirmbreite anzeigen, links und rechts mit demselben Abstand zum Bildschirmrand wie auf der Seite „Bücher“ (Bildschirmrand aus dem Abstandsraster, REQ-065) (CEO 2026-11-26).

## Akzeptanzkriterien

### AK-1 Abschnitt „App“ mit Karte und Zeile „Design“
- **Gegeben** die App ist geöffnet
- **Wenn** der Nutzer den Menüpunkt „Profil“ antippt
- **Dann** erscheint die Überschrift „App“ in der Stufe „Label“ und darunter eine Karte mit genau den Zeilen „Design“, „Hintergrundbild“ (REQ-128), „Regalbretter“ (REQ-125), „Charakterkarten“ (REQ-195), „Buchschatten“ (REQ-157), „Deine Startseite“ (REQ-178), „Logo“ (REQ-122), „Autorennamen“ (REQ-156) und „Versionsinfo“ (REQ-113), in dieser Reihenfolge
- **Und** „under construction :)“ wird nicht angezeigt
- **Und** die Karte verwendet für Fläche, Zeilen, Trennlinien und Pfeil (bei allen Zeilen) dieselben Farbrollen und dieselbe Gestaltung wie die Karte „Ausgabe“ (REQ-056); ihre Fläche hebt sich hell vom Hintergrund ab

### AK-2 Aktuelle Wahl in der Zeile
- **Gegeben** das Farbdesign „Salbeigarten“ und die Schrift „Systemschrift“ (Überschriften und Text) sind gewählt
- **Wenn** der Nutzer die Seite „Profil“ betrachtet
- **Dann** zeigt die Zeile „Design“ rechts „Salbeigarten · Systemschrift ›“
- **Und** nach einer anderen Wahl im Fenster „Design“ zeigt sie ohne Neustart die neue Wahl

### AK-3 Antippen öffnet das Fenster „Design“
- **Gegeben** die Seite „Profil“ ist geöffnet
- **Wenn** der Nutzer die Zeile „Design“ antippt
- **Dann** öffnet sich das Fenster „Design“

### AK-4 Volle Breite wie auf der Seite „Bücher“
- **Gegeben** die Seite „Profil“ mit den Abschnitten „Du“, „Deine Bibliothek“ und „App“, auf schmalem (360 px) und breitem (480 px) Bildschirm
- **Wenn** die Breite der Karten bzw. Zeilen gemessen wird
- **Dann** reicht jede Karte bzw. Zeile bis auf den Bildschirmrand-Abstand über die ganze Bildschirmbreite (keine feste Höchstbreite, nicht schmaler als der Inhaltsbereich)
- **Und** ihr linker und rechter Abstand zum Bildschirmrand ist gleich dem Abstand der Inhalte der Seite „Bücher“ zum Bildschirmrand

## Abgrenzung (nicht Teil dieses REQ)

- Weitere Abschnitte oder Zeilen der Seite „Profil“. Die Zeile „Versionsinfo“ regelt REQ-113, die Zeile „Hintergrundbild“ REQ-128, die Zeile „Regalbretter“ REQ-125, die Zeile „Charakterkarten“ REQ-195, die Zeile „Buchschatten“ REQ-157, die Zeile „Logo“ REQ-122, die Zeile „Autorennamen“ REQ-156, den Abschnitt „Du“ REQ-107, den Abschnitt „Deine Bibliothek“ REQ-121. Die Breitenregel (AK-4) gilt für alle Abschnitte.
- Inhalt des Fensters „Design“ (REQ-067 bis REQ-069).

## Qualitätsanforderungen

- Keine.

## Abhängigkeiten

- REQ-002 (Menüpunkt „Profil“): Die Zielansicht ist ab jetzt definiert. Sonst bleibt REQ-002 unverändert.
- REQ-056 (Stil der Karte „Ausgabe“), REQ-065 (Schriftgrößenstufe „Label“), REQ-067 bis REQ-069.

## Offene Fragen

- Keine.

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-11-18 | Erstellt aus der CEO-Anforderung und dem angenommenen Mockup. Status „Abgestimmt“ (CEO, wörtlich: „Deine Ideen gefallen mir alle. Setzen wir so um.“) | Anforderungsmanager |
| 2026-11-18 | Karte wie „Ausgabe“ präzisiert (gleiche helle Fläche, Zeilen, Trennlinien, Pfeil), AK-1 ergänzt. CEO zum Prototyp: „Schau mal bitte das Menü bei App an... da ist der Menühintergrund nicht in einem helleren / weißeren Ton wie bei den Buchdetails -> Ausgabe.... da gefällt mir das Menüdesign total gut. Können wir das bitte hier auch übernehmen?“ Status unverändert | Anforderungsmanager |
| 2026-11-25 | An REQ-113 angepasst: Karte „App“ mit zweiter Zeile „Versionsinfo“ unter „Design“. CEO (wörtlich): „in dieser ist immer die jeweilige Appversion fest hinterlegt und kann auch nicht geändert werden manuell. Die App hat aktuell 0.11“. Anforderung und AK-1 geändert. Beauftragt (wörtlich): „okay, setze bitte Sprint 11 um als Prototypen“. Status „Abgestimmt“ | Anforderungsmanager |
| 2026-11-26 | Mini-Änderung: Zeilen im Reiter „Profil“ in voller Breite, Randabstand wie im Reiter „Bücher“ (Anforderung ergänzt, neu AK-4, gilt für alle Profil-Abschnitte). Inhalte vom CEO am 2026-11-26 im Chat festgelegt, Umsetzung beauftragt. Status „Abgestimmt“ (vorher „In Umsetzung“) | Anforderungsmanager |
| 2026-11-30 | S14-1/S14-6: Karte „App“ mit vier Zeilen „Design“, „Regalbretter“, „Logo“, „Versionsinfo“ (REQ-125, REQ-122). Anforderung, AK-1 und Abgrenzung geändert. Inhalte vom CEO am 2026-11-30 im Chat festgelegt. Beauftragt (wörtlich): „alright, starte bitte mit der Umsetzung des Prototypen“. Status „Abgestimmt“ | Anforderungsmanager |
| 2026-11-30 | S15-4: Karte „App“ mit fünf Zeilen, „Hintergrundbild“ (REQ-128) nach „Design“. Anforderung, AK-1 und Abgrenzung geändert. Inhalte vom CEO am 2026-11-30 im Chat festgelegt. Beauftragt (wörtlich): „setze den Sprint 15 so jetzt um“. Status „Abgestimmt“ | Anforderungsmanager |
| 2026-12-08 | Mini-Änderung (0.16.1): Reihenfolge an REQ-156 angeglichen, „Autorennamen“ zwischen „Logo“ und „Versionsinfo“ (**Auslegung**, abgeleitet aus REQ-156). Anforderung, AK-1 und Abgrenzung angepasst. Status unverändert | Anforderungsmanager |
| 2026-12-09 | Mini-Änderung Sprint 17 (REQ-157): Zeile „Buchschatten“ zwischen „Regalbretter“ und „Logo“ ergänzt. Anforderung und AK-1 angepasst. Status unverändert | Anforderungsmanager |
| 2026-12-09 | Mini-Änderung Sprint 17 (REQ-158, REQ-160): Beispiel „Klassisch“ → „Pergament“, „Salbei“ → „Salbeigarten“, Schriftformat bei zwei Schriften. Anforderung und AK angepasst. Status unverändert | Anforderungsmanager |
| 2026-12-22 | Mini-Änderung (0.18.1): Zeile „Versionsinfo“ hat jetzt einen Pfeil (REQ-166). AK-1 angepasst. Status unverändert | Anforderungsmanager |
| 2026-12-25 | Mini-Änderung 0.18.5 (REQ-178): Zeile „Deine Startseite“ zwischen „Buchschatten“ und „Logo“. Anforderung und AK-1 angepasst. Status unverändert | Anforderungsmanager |
| 2026-12-26 | Mini-Änderung 0.18.8 (REQ-195): Zeile „Charakterkarten“ zwischen „Regalbretter“ und „Buchschatten“. Anforderung, AK-1 und Abgrenzung angepasst. Status unverändert | Anforderungsmanager |
