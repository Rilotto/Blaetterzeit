---
id: REQ-165
titel: Update-Fenster „Hey <Name>, das ist neu:“ nach einem Update
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **nach einem Update sehen, was sich geändert hat**, damit **ich neue Funktionen kenne**.

Quelle: `sprints/sprint-18/plan-0.18.1.md`; Inhalt und Konzept vom CEO am 2026-12-22 bestätigt („alles perfekt“), Umsetzung beauftragt („ja bitte!“).

## Anforderung (Satzschablone)

**Wann**
- Wenn die App nach einem Update zum ersten Mal startet, muss das System automatisch das Update-Fenster mit den Änderungen aller Versionen anzeigen, die neuer sind als die zuletzt genutzte, neueste oben.
- Das System darf bei einer Neuinstallation kein Update-Fenster anzeigen. Es muss die installierte Version dann sofort als gesehen speichern (**Auslegung**, sonst gälte der zweite Start als Update). Automatisch eingespielte Demodaten gelten nicht als Nutzerdaten (**Auslegung**).
- Ist keine zuletzt genutzte Version gespeichert, enthält die App aber schon Nutzerdaten (Bücher, Einstellungen oder einen Namen im Profil), muss das System dies als Update werten und die Änderungen ab 0.18.1 anzeigen.
- Gibt es für die übersprungenen Versionen keinen Änderungseintrag, darf kein Fenster erscheinen (Auslegung Scrum Master). Die installierte Version gilt dann als gesehen (**Auslegung**).
- Das System muss die installierte Version erst mit dem Schließen des Fensters dauerhaft als gesehen speichern (ADR-0002). Schließen ist möglich über „Alles klar“, Android-Zurück und Tippen außerhalb (Auslegung Scrum Master).

**Aufbau**
- Das System muss das Fenster in der Bildschirmmitte anzeigen: Überschrift „Hey <Name>, das ist neu:“ (Name aus dem Profil, REQ-107; ohne Namen „Hey, das ist neu:“), je Version die kleine Überschrift „Version x.y.z“, darunter die Änderungen als Aufzählungspunkte untereinander, unten der Knopf „Alles klar“.
- Die Versionsüberschrift nennt immer alle drei Stellen, auch bei Patch 0 (**Auslegung**; das kürzere Format der Profil-Zeile nach REQ-113 bleibt).
- Jeder Punkt beginnt mit einem fetten Schlüsselwort mit Doppelpunkt in Farbrubrik „Primär“.
- Ist der Inhalt zu lang, muss das System nur ihn scrollbar machen; Überschrift und Knopf bleiben sichtbar.
- Das System muss das Fenster immer in den Farben des Farbdesigns „Pergament“ (REQ-160) anzeigen, unabhängig vom gewählten Farbdesign.

**Änderungseinträge**
- Die Änderungseinträge müssen an genau einer zentralen Stelle gepflegt werden und auch die „Versionsinfo“ (REQ-166) speisen (**Auslegung**).
- Für jede ausgelieferte Version ab 0.18.1 muss es einen Änderungseintrag mit mindestens einem Punkt geben. Ältere Versionen haben keinen.
- Texte für 0.18.1 (vom CEO bestätigt):
  - **Update-Fenster:** Nach jedem Update siehst du hier kurz, was sich geändert hat.
  - **Versionsinfo:** Alle Änderungen kannst du jederzeit im Profil nachlesen.
  - **Gelesen:** Fertige Bücher stehen jetzt automatisch auf 100 %.
  - **Beendet am:** Du wirst gefragt, wann du das Buch beendet hast. Ungefähr reicht auch.

## Akzeptanzkriterien

### AK-1 Erstes Update auf 0.18.1
- **Gegeben** keine zuletzt genutzte Version ist gespeichert, die App enthält ein Buch bzw. (zweiter Durchlauf) nur eine geänderte Einstellung
- **Wenn** Version 0.18.1 startet
- **Dann** erscheint das Update-Fenster mit „Version 0.18.1“ und genau den vier bestätigten Punkten in dieser Reihenfolge

### AK-2 Neuinstallation
- **Gegeben** eine neu installierte App ohne Nutzerdaten
- **Wenn** sie startet, der Nutzer ein Buch anlegt und sie erneut startet
- **Dann** erscheint bei keinem der beiden Starts ein Update-Fenster

### AK-3 Übersprungene Versionen
- **Gegeben** zuletzt genutzt wurde 0.18.1; Einträge gibt es für 0.18.1, 0.18.2 und 0.19.0
- **Wenn** Version 0.19.0 startet
- **Dann** zeigt das Fenster „Version 0.19.0“ und darunter „Version 0.18.2“ mit ihren Punkten, nicht 0.18.1

### AK-4 Kein Update oder kein Eintrag
- **Gegeben** die installierte Version ist die zuletzt genutzte bzw. (zweiter Durchlauf) neuer, aber ohne Eintrag für die übersprungenen Versionen
- **Wenn** die App startet
- **Dann** erscheint kein Update-Fenster

### AK-5 Erst nach dem Schließen gesehen
- **Gegeben** das Update-Fenster ist offen
- **Wenn** die App ohne Schließen des Fensters beendet und neu gestartet wird
- **Dann** erscheint das Fenster erneut
- **Und** nach dem Schließen über „Alles klar“, Android-Zurück bzw. Tippen außerhalb (je ein Durchlauf) erscheint es beim nächsten Start nicht mehr

### AK-6 Überschrift mit und ohne Namen
- **Gegeben** im Profil ist „Christine“ hinterlegt bzw. (zweiter Durchlauf) kein Name
- **Wenn** das Update-Fenster erscheint
- **Dann** lautet die Überschrift „Hey Christine, das ist neu:“ bzw. „Hey, das ist neu:“

### AK-7 Darstellung der Punkte
- **Gegeben** das Update-Fenster ist offen
- **Wenn** die Punkte betrachtet werden
- **Dann** stehen sie als Aufzählung untereinander, und jeder beginnt mit einem fetten Schlüsselwort mit Doppelpunkt in „Primär“

### AK-8 Langer Inhalt
- **Gegeben** die Änderungen passen nicht auf den Bildschirm
- **Wenn** der Nutzer im Fenster scrollt
- **Dann** sind alle Punkte erreichbar, und Überschrift und „Alles klar“ bleiben sichtbar

### AK-9 Immer Pergament-Farben
- **Gegeben** das Farbdesign „Nachtwald“ ist gewählt
- **Wenn** das Update-Fenster erscheint
- **Dann** haben Fläche, Schrift, Schlüsselwörter und Knopf die Farben von „Pergament“, die App dahinter bleibt in „Nachtwald“

### AK-10 Eintrag für jede Version
- **Gegeben** die Versionsquelle nach REQ-113 enthält eine Version ab 0.18.1
- **Wenn** die Änderungseinträge geprüft werden
- **Dann** gibt es für genau diese Version einen Eintrag mit mindestens einem Punkt, jeder mit Schlüsselwort und Text

## Abgrenzung (nicht Teil dieses REQ)

- Änderungen vor 0.18.1.
- Prüfung auf neuere Versionen, Herunterladen von Updates.

## Qualitätsanforderungen

- Funktioniert ohne Internetverbindung (**Auslegung**).

## Abhängigkeiten

- **REQ-107** (Name), **REQ-113** (Versionsquelle), **REQ-160** (Pergament), **REQ-166** (gleiche Einträge), **REQ-068** (Ausnahme beim Farbdesign), ADR-0002.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-22 | Erstellt aus den CEO-Entscheidungen vom 2026-12-22 (Plan 0.18.1). Auslegungen markiert (Neuinstallation sofort gesehen, Demodaten sind keine Nutzerdaten, fehlender Eintrag gilt als gesehen, drei Stellen, eine zentrale Quelle, offline). Vom CEO bestätigt und beauftragt („alles perfekt“, „ja bitte!“). Status „In Umsetzung“ (Festlegung Scrum Master) | Anforderungsmanager |
