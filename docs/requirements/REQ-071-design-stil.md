---
id: REQ-071
titel: Fenster „Design“ – dritte Pille „Stil“ mit „Klassisch“, „Fensterplatz“ und „Elixier“
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **neben Farben und Schrift auch den Stil der Formen wählen**, damit **ich die App wahlweise im heutigen Kartenstil oder im Stil „Fensterplatz“ nutzen kann**.

CEO (2026-11-18, wörtlich): „Lass uns im Reiter Profil -> Design noch eine weitere Pille einfügen: "Format". Hier soll unter anderem das bisherige Design in den Formen z.B. die Pillenform unter "klassisch" abgespeichert sein. Eine weitere Option soll Feuilleton sein.“ Auf die Frage, ob Feuilleton überall gilt: „ja überall“. Zum Vorschlag des Scrum Masters (Name „Stil“, Listendarstellung): „sieht super aus, übernehmen wir so!“

Erweitert REQ-067 (Fenster „Design“) und REQ-066 (Zeile „Design“). Name „Stil“ statt „Format“, damit keine Verwechslung mit „Format“ in der Karte „Ausgabe“ (REQ-056, REQ-058) entsteht.

## Anforderung (Satzschablone)

**Pille und Liste**
- Das System muss die Umschaltpille im Fenster „Design“ (REQ-067) um eine dritte Pille „Stil“ erweitern, Reihenfolge „Farben | Schriftart | Stil“.
- Wenn „Stil“ aktiv ist, muss das System darunter die Liste der Stile anzeigen.
- Das System muss Stile an genau einer zentralen Stelle definieren und „Klassisch“, „Fensterplatz“ (REQ-198) und „Elixier“ (REQ-204) in dieser Reihenfolge bereitstellen.
- Das System muss je Stil eine Zeile darstellen: links eine Mini-Skizze im jeweiligen Stil und in den aktuellen Farben (Filterreihe, Bucheintrag mit Cover und Fortschrittsbalken), rechts den Namen und darunter einen kurzen kursiven Satz:
  - „Klassisch“: „Karten, Pillen, weiche Schatten“
  - „Fensterplatz“: siehe REQ-198
  - „Elixier“: siehe REQ-204
- Das System muss beim aktiven Stil ein Häkchen darstellen und bei allen anderen einen leeren Kreis.

**Wirkung und Speicherung**
- Wenn der Nutzer einen Stil antippt, muss das System ihn sofort app-weit anwenden, ohne Neustart und ohne „Sichern“.
- Das System muss den gewählten Stil dauerhaft über die Repository-Schnittstelle (ADR-0002) speichern und nach einem Neustart wieder anwenden. Ohne Wahl gilt „Klassisch“.
- Stil, Farbdesign (REQ-068) und Schrift (REQ-069) müssen frei kombinierbar sein.
- „Klassisch“ ist der heutige Stil. Mit „Klassisch“ muss die App genau so aussehen wie ohne diesen REQ.

**Entfernter Stil „Feuilleton“ (CEO 2026-12-27)**
- Der Stil „Feuilleton“ ist seit 0.19.0 entfernt. War er gewählt, muss das System nach dem Update „Klassisch“ anzeigen; Farbdesign und Schrift bleiben.

**Zeile „Design“ im Profil**
- Das System muss in der Zeile „Design“ (REQ-066) rechts alle drei Wahlen anzeigen, in der Reihenfolge Farbdesign · Schrift · Stil, z. B. „Pergament · Fraunces · Fensterplatz ›“. Format der Schrift bei zwei Schriften nach REQ-158. (Reihenfolge = Auslegung des Anforderungsmanagers, entspricht der Pillenreihenfolge.)

## Akzeptanzkriterien

### AK-1 Dritte Pille „Stil“
- **Gegeben** das Fenster „Design“ ist offen
- **Wenn** der Nutzer die Umschaltpille betrachtet
- **Dann** zeigt sie „Farben“, „Schriftart“ und „Stil“ in dieser Reihenfolge
- **Und** nach Antippen von „Stil“ erscheint die Liste der Stile

### AK-2 Liste der Stile
- **Gegeben** „Stil“ ist aktiv
- **Wenn** der Nutzer die Liste betrachtet
- **Dann** stehen dort „Klassisch“ mit „Karten, Pillen, weiche Schatten“ (kursiv), „Fensterplatz“ (REQ-198) und „Elixier“ (REQ-204), je mit Mini-Skizze links
- **Und** der aktive Stil trägt ein Häkchen, die anderen einen leeren Kreis

### AK-3 Standard „Klassisch“ unverändert
- **Gegeben** der Nutzer hat noch nie einen Stil gewählt
- **Wenn** er die App öffnet
- **Dann** ist „Klassisch“ aktiv und die App sieht aus wie bisher

### AK-4 Sofort anwenden ohne Neustart
- **Gegeben** „Klassisch“ ist aktiv
- **Wenn** der Nutzer „Fensterplatz“ antippt
- **Dann** gilt der Stil ohne Neustart in der ganzen App
- **Und** das Häkchen wechselt zu „Fensterplatz“

### AK-5 Dauerhaft gespeichert
- **Gegeben** der Nutzer hat „Fensterplatz“ gewählt
- **Wenn** die App neu geladen oder neu gestartet wird
- **Dann** ist „Fensterplatz“ weiterhin aktiv

### AK-6 Frei kombinierbar
- **Gegeben** „Fensterplatz“ ist aktiv
- **Wenn** der Nutzer ein anderes Farbdesign oder eine andere Schrift wählt
- **Dann** bleibt „Fensterplatz“ aktiv und die App zeigt den Stil in den neuen Farben bzw. der neuen Schrift
- **Und** die Mini-Skizzen der Stil-Liste zeigen die aktuellen Farben

### AK-10 Anzeige in der Zeile „Design“
- **Gegeben** Farbdesign „Salbeigarten“, Schrift „Fraunces“ (Überschriften und Text), Stil „Fensterplatz“ mit den Farben des Farbdesigns (REQ-200)
- **Wenn** der Nutzer die Seite „Profil“ betrachtet
- **Dann** zeigt die Zeile „Design“ rechts „Salbeigarten · Fraunces · Fensterplatz“, mit den eigenen Farben des Stils „Fraunces · Fensterplatz“

### AK-13 Entfernter Stil „Feuilleton“
- **Gegeben** vor dem Update war „Feuilleton“ gewählt
- **Wenn** die App nach dem Update startet
- **Dann** gilt „Klassisch“, das Farbdesign bleibt
- **Und** „Feuilleton“ steht nicht mehr in der Liste

## Abgrenzung (nicht Teil dieses REQ)

- Ein Editor für eigene Stile; neue Stile nur auf Zuruf des CEO an der zentralen Stelle.
- Änderungen an Farben oder Schriften (REQ-068, REQ-069).
- Verhalten und Inhalte der Elemente; der Stil ändert nur die Darstellung.

## Qualitätsanforderungen

- Tippflächen bleiben in beiden Stilen mindestens so groß wie in REQ-065 festgelegt (≥ 44 px).

## Abhängigkeiten

- REQ-066 (Zeile „Design“, Anzeige wird um den Stil erweitert), REQ-067 (Umschaltpille wird um „Stil“ erweitert), REQ-068, REQ-069 (gleiches Speicher- und Anwendungsmuster).
- Die bisherigen Darstellungs-REQs (u. a. REQ-002, REQ-006, REQ-010, REQ-021, REQ-023, REQ-043, REQ-056, REQ-065) beschreiben den Stil „Klassisch“ und bleiben dafür gültig.

## Offene Fragen

- Keine.

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-11-21 | CEO (wörtlich): „ebenso sind in diesem Stil auch die Bücher zu weit auseinander. Bitte vergleiche die Abmessungen jeder Oberfläche und bei Abweichungen, passe diese gemäß dem Stil Klassisch an.“ Neue Regel F8: gleiche Abmessungen wie „Klassisch“, nur die Optik ändert sich, Trennlinien im Raum von Kartenrand/-abstand, Tippflächen mindestens 44 px. Neu AK-12, AK-4 auf F1–F8. Status unverändert | Anforderungsmanager |
| 2026-11-21 | CEO (wörtlich): „Im Stil feuilleton sind jetzt die Titel der Bücher ziiieeeeemlich groß. Bitte übernehme die schriftgrößen aus dem Klassischen Stil für alle Texte und plane dies als fix für den nächsten Prototypen.“ F2 geändert: Schriftgrößen aller Texte wie „Klassisch“, Regel „Seitentitel und Buchtitel groß“ entfällt, normale Strichstärke bleibt. AK-7 angepasst. Status unverändert | Anforderungsmanager |
| 2026-11-21 | CEO (wörtlich): „ja das passt für mich so“. Neue Regel F7 als Ausnahme von F1: Blätter, Fenster und Menüs von unten behalten ihre Fläche, eckig, ohne Schatten, mit Linie oben. Neu AK-11, AK-4 auf F1–F7, AK-7 mit Verweis. Status unverändert | Anforderungsmanager |
| 2026-11-18 | F5 und AK-9: Cover-Platzhalter im Feuilleton nur als dünner Rahmen in GhostFrame, eckig (CEO: „B passt für mich“), löst den Widerspruch zu REQ-010 | Anforderungsmanager |
| 2026-11-18 | Erstellt aus CEO-Wunsch, CEO-Antwort („ja überall“) und dem vom CEO angenommenen Vorschlag des Scrum Masters. Status „Abgestimmt“ | Anforderungsmanager |
| 2026-12-09 | Mini-Änderung Sprint 17 (REQ-158, REQ-160): Farbdesign-Namen „Pergament“/„Salbeigarten“ in Beispiel und AK; der Stil „Klassisch“ behält seinen Namen. Status unverändert | Anforderungsmanager |
| 2026-12-27 | 0.19.0: dritter Stil „Fensterplatz“ (REQ-198), Liste und AK-2 ergänzt. Status unverändert | Scrum Master |
| 2026-12-27 | CEO (wörtlich): „lösche bitte komplett den Stil Feuilleton. Wenn jemand des Stil asugewählt hat, soll der klassische Stil angezeigt werden nach dem update.“ Regeln F1–F8 und AK-7, -8, -9, -11, -12 entfallen, neu AK-13; Datei umbenannt | Scrum Master |
| 2026-12-28 | Dritter Stil „Elixier“ (REQ-204) | Scrum Master |
