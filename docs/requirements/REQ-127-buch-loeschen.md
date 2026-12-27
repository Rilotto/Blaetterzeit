---
id: REQ-127
titel: Buchdetails – „Buch löschen“ mit Rückfrage, vollständiges Entfernen
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **ein Buch löschen können**, damit **versehentlich oder doppelt angelegte Bücher verschwinden**.

CEO (2026-11-30, im Chat festgelegt): In den Buchdetails ganz unten „Buch löschen“ (Text in Primär, Feuilleton-Stil). Einfaches Fenster „‚<Titel>‘ wirklich löschen? Das lässt sich nicht rückgängig machen.“ mit „Löschen“ und „Abbrechen“. Gelöscht wird alles: Buchdaten, Cover und Fotos; das Buch verschwindet aus Listen, Sagas, Sammlungen; Jahresziel-Zählung, Regal und „Gelesene Bücher“ passen sich an. Danach zurück zur Seite, von der aus das Buch geöffnet wurde.

## Anforderung (Satzschablone)

**Aufruf**
- Das System muss in den Buchdetails im Reiter „Details“ (REQ-051) als letztes Element den Text „Buch löschen“ in der Farbrubrik „Primär“ anzeigen, als Text ohne Pille/Knopf, in allen Stilen gleich (**Auslegung**: Reiter „Details“; gleich in beiden Stilen).
- Wenn der Nutzer „Buch löschen“ antippt, muss das System ein Fenster mit „‚<Titel>‘ wirklich löschen? Das lässt sich nicht rückgängig machen.“ und den Knöpfen „Löschen“ und „Abbrechen“ anzeigen.

**Abbrechen**
- „Abbrechen“, Antippen außerhalb des Fensters und Android-Zurück schließen nur das Fenster; am Buch ändert sich nichts (**Auslegung**: Schließwege).

**Löschen**
- Wenn der Nutzer „Löschen“ antippt, muss das System das Buch über die Repository-Schnittstelle (ADR-0002) dauerhaft entfernen: alle Buchdaten, Frontcover, Rücken-, Schnitt- und Rückseitenbild (REQ-168) samt Ausgangsbildern (REQ-169) sowie alle zum Buch gehörenden Daten (Rezension, Notizbuch/Zitate, Lesefortschritt) (**Auslegung**: „alles“ umfasst auch diese). Karten einer Saga (Figuren und Orte) bleiben beim Löschen eines Buches erhalten, siehe REQ-190.
- Das Buch erscheint danach nirgends mehr: nicht in Buchlisten, Übersichten, Suche, Listen, Sagas, Sammlungen, Startseite, Regal (REQ-124) und Übersicht „Gelesene Bücher“ (REQ-123). Listen selbst bleiben bestehen, auch wenn sie leer werden (**Auslegung**).
- Alle Zählungen und Auswertungen ergeben sich danach aus den verbleibenden Büchern, insbesondere die Jahresziel-Zählung (REQ-104) und die Statistik (**Auslegung**: auch Statistik und Streaks).
- Danach muss das System die Seite anzeigen, von der aus die Buchdetails geöffnet wurden (z. B. „Bücher“, eine Übersicht, eine Liste, Startseite), in aktuellem Stand. Wurden die Buchdetails aus einer Ansicht dieses Buches geöffnet (z. B. 3D-Ansicht), führt das System zu der Seite darunter (**Auslegung**).

## Akzeptanzkriterien

### AK-1 Text ganz unten
- **Gegeben** die Buchdetails eines Buches, Reiter „Details“, Stil „Klassisch“ und im zweiten Durchlauf „Fensterplatz“
- **Wenn** der Nutzer ans Ende scrollt
- **Dann** steht als letztes Element „Buch löschen“ als Text in Primär

### AK-2 Rückfrage
- **Gegeben** ein Buch „Iron Flame“
- **Wenn** der Nutzer „Buch löschen“ antippt
- **Dann** erscheint „‚Iron Flame‘ wirklich löschen? Das lässt sich nicht rückgängig machen.“ mit „Löschen“ und „Abbrechen“

### AK-3 Abbrechen
- **Gegeben** die Rückfrage ist offen
- **Wenn** der Nutzer „Abbrechen“, im zweiten Durchlauf Android-Zurück betätigt
- **Dann** ist das Fenster geschlossen, die Buchdetails sind sichtbar und das Buch ist vorhanden

### AK-4 Alles gelöscht
- **Gegeben** Buch B mit Frontcover, Rückenbild, Rezension, Zitat, in Liste L, Saga S und Sammlung M
- **Wenn** der Nutzer B löscht und die App neu startet
- **Dann** gibt es B nicht mehr, gespeicherte Bilder und Daten von B sind entfernt
- **Und** L, S und M sowie die Buchlisten zeigen B nicht mehr; L besteht weiter

### AK-5 Zählungen passen sich an
- **Gegeben** Ziel 20, drei 2026 beendete Bücher, darunter B
- **Wenn** der Nutzer B löscht
- **Dann** zeigt die Jahresziel-Kachel 2 von 20, das Regal und „Gelesene Bücher“ zeigen B nicht mehr

### AK-6 Zurück zur Ausgangsseite
- **Gegeben** B wurde aus der Übersicht „Alle Bücher“, im zweiten Durchlauf aus einer Liste, im dritten über das Regal und „Bearbeiten“ der 3D-Ansicht geöffnet
- **Wenn** der Nutzer B löscht
- **Dann** ist die Übersicht „Alle Bücher“ bzw. die Liste bzw. die Startseite sichtbar, jeweils ohne B

## Abgrenzung (nicht Teil dieses REQ)

- Rückgängig machen, Papierkorb, Mehrfachlöschen.

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).

## Abhängigkeiten

- REQ-013, REQ-019, REQ-034, REQ-051, REQ-071, REQ-095–REQ-098, REQ-104, REQ-105, REQ-123, REQ-124, ADR-0002.

## Offene Fragen

- Keine.

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-11-30 | Erstellt (S15-2). Inhalte vom CEO am 2026-11-30 im Chat festgelegt. Auslegungen markiert (Reiter „Details“, beide Stile, Schließwege, Umfang inkl. Rezension/Zitate/Lesefortschritt, leere Listen bleiben, Statistik/Streaks neu berechnet, Rückweg aus 3D-Ansicht). Beauftragt (wörtlich): „setze den Sprint 15 so jetzt um“. Status „Abgestimmt“ | Anforderungsmanager |
| 2026-12-22 | Folgeänderung 0.18.2 (CEO-Entscheidungen 2026-12-22, Plan 0.18.2): Rückseitenfoto und Ausgangsbilder werden mitgelöscht (REQ-168, REQ-169). AKs unverändert. Status unverändert | Anforderungsmanager |
| 2026-12-26 | Anpassung 0.18.8 (REQ-190): Karten einer Saga bleiben beim Löschen eines Buches erhalten. Anforderung ergänzt, AKs unverändert. Status unverändert | Anforderungsmanager |
| 2026-12-27 | Stil „Feuilleton“ entfernt (REQ-071 AK-13), Verweise angepasst | Scrum Master |
