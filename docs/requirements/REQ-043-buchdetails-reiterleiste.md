---
id: REQ-043
titel: Buchdetails – Reiterleiste mit wandernder Pille
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **in den Buchdetails über eine Reiterleiste zwischen Bereichen wechseln**, damit **ich Rezension, Notizbuch, Figuren & Orte und Details getrennt aufrufen kann**.

Vorgabe des CEO (wörtlich, 2026-11-13): „Die Graue Pille hat eine feste Breite (Bildschirmbreite), bei einem Klick auf das Icon wandert die Rote innenliegende Pille und es öffnet sich das andere Menü.“

Antworten des CEO (wörtlich, 2026-11-15):
- „Es gibt Rezension, Notizbuch (das mit dem Stift und den drei Linien), das Personensymbol steht für Figuren & Orte, das Info-i steht für Details. Das ist dann auch die Reihenfolge“
- „Die Leiste sitzt mit leichtem Abstand unterhalb der Statistik-Pille. Rezension ist beim Öffnen aktiv. Das Wandern der Pille soll smooth aussehen. Die Bezeichnung steht nur im aktiven Reiter.“
- Farben: „wie im Screenshot“
- Inhalt der übrigen Reiter (2026-11-15): „auch "unter construction :)"“

Referenzbilder: [referenzen/REF-rezension-01-bewertung.png](referenzen/REF-rezension-01-bewertung.png), [referenzen/REF-details-01-uebersicht.png](referenzen/REF-details-01-uebersicht.png). Aussehen, Farben und die Weichheit der Bewegung prüft der CEO im Prototyp; sie sind kein Akzeptanzkriterium.

## Anforderung (Satzschablone)

- Das System muss in den Buchdetails mit leichtem Abstand unterhalb der Statistik-Pille (REQ-026) eine Reiterleiste („graue Pille“) mit fester Breite in Bildschirmbreite darstellen.
- Das System muss in der Reiterleiste genau vier Reiter in dieser Reihenfolge darstellen: „Rezension“ (Stern), „Notizbuch“ (Stift mit drei Linien), „Figuren & Orte“ (Personensymbol), „Details“ (Info-i).
- Das System muss den aktiven Reiter durch eine innenliegende Pille („rote Pille“) mit Icon und Bezeichnung kennzeichnen; nicht aktive Reiter zeigen nur ihr Icon.
- Wenn die Buchdetails geöffnet werden, muss das System den Reiter „Rezension“ als aktiv darstellen.
- Wenn der Nutzer das Icon eines nicht aktiven Reiters antippt, muss das System die innenliegende Pille in einer fließenden Bewegung zu diesem Reiter wandern lassen und den zugehörigen Bereich anzeigen.
- Wenn der Reiter „Figuren & Orte“ aktiv ist, muss das System in dessen Bereich die Abschnitte „Figuren“ und „Orte“ anzeigen (REQ-190). Der Reiter „Notizbuch“ zeigt den Abschnitt „Zitate“ (REQ-105).
- Werden die Buchdetails über „Zitat des Tages“ geöffnet, ist der Reiter „Notizbuch“ aktiv (REQ-106). In allen anderen Fällen gilt „Rezension“.
- Die Breite der Reiterleiste darf sich beim Reiterwechsel nicht ändern.
- Das System muss Leiste, Pille, Icons und Schrift farblich wie im Referenzbild darstellen, mit Farben aus zentralen Farbrubriken.

## Akzeptanzkriterien

### AK-1 Lage und Breite
- **Gegeben** die Buchdetails werden angezeigt
- **Wenn** der Bereich unter der Statistik-Pille betrachtet wird
- **Dann** steht dort mit Abstand die Reiterleiste in Bildschirmbreite

### AK-2 Vier Reiter in fester Reihenfolge
- **Gegeben** die Reiterleiste wird angezeigt
- **Wenn** die Reiter von links nach rechts betrachtet werden
- **Dann** sind es genau „Rezension“, „Notizbuch“, „Figuren & Orte“, „Details“

### AK-3 Rezension beim Öffnen aktiv
- **Gegeben** ein beliebiges Buch
- **Wenn** dessen Buchdetails geöffnet werden (außer über „Zitat des Tages“, REQ-106)
- **Dann** ist der Reiter „Rezension“ aktiv und sein Bereich wird angezeigt

### AK-4 Bezeichnung nur im aktiven Reiter
- **Gegeben** ein Reiter ist aktiv
- **Wenn** die Reiterleiste betrachtet wird
- **Dann** zeigt nur der aktive Reiter seine Bezeichnung neben dem Icon
- **Und** die drei übrigen zeigen nur ihr Icon

### AK-5 Reiterwechsel
- **Gegeben** der Reiter „Rezension“ ist aktiv
- **Wenn** der Nutzer das Icon eines anderen Reiters antippt
- **Dann** kennzeichnet die innenliegende Pille diesen Reiter mit seiner Bezeichnung
- **Und** der Bereich „Rezension“ wird nicht mehr angezeigt

### AK-6 Feste Breite
- **Gegeben** die Reiterleiste wird angezeigt
- **Wenn** der Nutzer nacheinander jeden Reiter antippt
- **Dann** bleibt die Breite der Reiterleiste unverändert

### AK-7 Fließende Bewegung
- **Gegeben** ein Reiter ist aktiv
- **Wenn** der Nutzer einen anderen Reiter antippt
- **Dann** bewegt sich die innenliegende Pille über einen Übergang zur neuen Stelle und springt nicht

### AK-8 Figuren & Orte zeigt Figuren und Orte, Notizbuch die Zitate
- **Gegeben** die Buchdetails werden angezeigt
- **Wenn** der Nutzer „Figuren & Orte“ bzw. (zweiter Durchlauf) „Notizbuch“ antippt
- **Dann** zeigt „Figuren & Orte“ die Abschnitte „Figuren“ und „Orte“ und kein „under construction :)“ (REQ-190)
- **Und** „Notizbuch“ zeigt den Abschnitt „Zitate“ und kein „under construction :)“ (REQ-105)

## Abgrenzung (nicht Teil dieses REQ)

- Inhalt des Reiters „Rezension“ (REQ-044 bis REQ-049).
- Inhalt der Reiter „Notizbuch“ (REQ-105, REQ-176) und „Figuren & Orte“ (REQ-190 bis REQ-197).
- Inhalt des Reiters „Details“ (REQ-051 ff.).

## Qualitätsanforderungen

- Keine messbaren Vorgaben; „smooth“ prüft der CEO im Prototyp.

## Abhängigkeiten

- **REQ-013:** Buchdetails. **REQ-026:** Statistik-Pille.
- **REQ-105, REQ-190:** Inhalt von „Notizbuch“ und „Figuren & Orte“ statt „under construction :)“ (Anforderung und AK-8 angepasst).
- **REQ-106 (Entwurf):** Über „Zitat des Tages“ öffnen die Buchdetails mit aktivem Reiter „Notizbuch“ (Ausnahme zu AK-3).

## Offene Fragen

- Keine.

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-11-13 | Erstellt (Entwurf aus CEO-Vorgabe „Pille Rezension“) | Anforderungsmanager |
| 2026-11-15 | CEO-Antworten 1, 2, 3, 8 eingearbeitet: vier Reiter, Lage, Startreiter, fließende Bewegung, Bezeichnung nur aktiv, Farben wie Screenshot, Must (neu AK-2 bis AK-4, AK-7) | Anforderungsmanager |
| 2026-11-15 | CEO-Antwort: übrige Reiter zeigen „under construction :)“ (neu AK-8) | Anforderungsmanager |
| 2026-11-15 | Reiter „Details“ erhält Inhalt (REQ-051 ff.) und zeigt kein „under construction :)“ mehr (AK-8 angepasst); Referenzbild REF-rezension-02-details.png (vom CEO gelöscht) durch REF-details-01-uebersicht.png ersetzt | Anforderungsmanager |
| 2026-11-15 | Status „Abgestimmt“ (CEO 2026-11-15, über den Scrum Master: „Der Rest ist in Ordnung.“) | Anforderungsmanager |
| 2026-11-24 | Verweise auf REQ-105 und REQ-106 (Entwurf) unter Abhängigkeiten ergänzt. AKs bleiben bis zur Abstimmung unverändert. Status unverändert | Anforderungsmanager |
| 2026-11-24 | An REQ-105 und REQ-106 angepasst (Abgestimmt, CEO: „sieht alles super aus! Danke!“): „Notizbuch“ zeigt „Zitate“ statt Platzhalter, über „Zitat des Tages“ öffnet „Notizbuch“ statt „Rezension“ (Anforderung, AK-3, AK-8). Status unverändert | Anforderungsmanager |
| 2026-12-26 | Anpassung 0.18.8 (REQ-190): „Figuren & Orte“ zeigt Figuren und Orte statt Platzhalter. Anforderung, AK-8, Abgrenzung und Abhängigkeiten angepasst. Status unverändert | Anforderungsmanager |
