---
id: REQ-166
titel: Profil – „Versionsinfo“ öffnet die Änderungen aller Versionen
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **die Änderungen aller Versionen im Profil nachlesen**, damit **ich sie auch nach dem Schließen des Update-Fensters wiederfinde**.

Quelle: `sprints/sprint-18/plan-0.18.1.md`; Inhalt und Konzept vom CEO am 2026-12-22 bestätigt („alles perfekt“), Umsetzung beauftragt („ja bitte!“).

CEO (wörtlich): „Soll auch wie die anderen Menüs mit einem Pfeil hinter der versionsnummer sein und dann in einem neuen Fenster wieder angezeigt werden.“

## Anforderung (Satzschablone)

- Das System muss in der Zeile „Versionsinfo“ (REQ-113) hinter der Versionsnummer einen Pfeil „›“ wie bei den anderen Zeilen der Karte „App“ anzeigen.
- Wenn der Nutzer die Zeile antippt, muss das System von unten ein Fenster mit dem Titel „Versionsinfo“ und „✕“ öffnen, gestaltet wie die anderen Fenster von unten und im gewählten Farbdesign.
- Das Fenster muss alle Versionen mit Änderungseintrag (REQ-165) zeigen, neueste oben, mit Versionsüberschrift und Punkten in derselben Darstellung wie im Update-Fenster. Der Inhalt ist scrollbar, der Titel und „✕“ bleiben sichtbar (**Auslegung**).
- Das Fenster schließt über „✕“ sowie wie die anderen Fenster über Android-Zurück und Tippen außerhalb (**Auslegung**).
- Öffnen und Schließen dürfen nicht beeinflussen, ob das Update-Fenster erscheint (**Auslegung**).

## Akzeptanzkriterien

### AK-1 Pfeil
- **Gegeben** die Seite „Profil“ ist geöffnet
- **Wenn** die Zeile „Versionsinfo“ betrachtet wird
- **Dann** steht hinter der Versionsnummer ein Pfeil „›“ wie bei „Design“

### AK-2 Fenster öffnen
- **Gegeben** die Seite „Profil“ ist geöffnet
- **Wenn** der Nutzer „Versionsinfo“ antippt
- **Dann** öffnet sich von unten ein Fenster mit dem Titel „Versionsinfo“ und „✕“

### AK-3 Alle Versionen, neueste oben
- **Gegeben** Einträge für 0.18.1, 0.18.2 und 0.19.0
- **Wenn** das Fenster offen ist
- **Dann** stehen dort „Version 0.19.0“, „Version 0.18.2“ und „Version 0.18.1“ in dieser Reihenfolge mit allen Punkten, auch bereits gesehene

### AK-4 Darstellung und Farbdesign
- **Gegeben** das Farbdesign „Nachtwald“ ist gewählt
- **Wenn** das Fenster offen ist
- **Dann** ist es in den Farben von „Nachtwald“, und jeder Punkt beginnt mit einem fetten Schlüsselwort mit Doppelpunkt in „Primär“

### AK-5 Scrollen
- **Gegeben** der Inhalt ist höher als das Fenster
- **Wenn** der Nutzer scrollt
- **Dann** ist auch der letzte Punkt erreichbar, Titel und „✕“ bleiben sichtbar

### AK-6 Schließen
- **Gegeben** das Fenster ist offen
- **Wenn** der Nutzer „✕“ antippt, Android-Zurück nutzt bzw. außerhalb tippt (je ein Durchlauf)
- **Dann** ist das Fenster zu und die Seite „Profil“ sichtbar

## Abgrenzung (nicht Teil dieses REQ)

- Inhalt und Pflege der Änderungseinträge (REQ-165), Versionsnummer und Versionsquelle (REQ-113).

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).

## Abhängigkeiten

- **REQ-165**, **REQ-113, REQ-066** (Pfeil; angepasst).

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-22 | Erstellt aus den CEO-Entscheidungen vom 2026-12-22 (Plan 0.18.1). Auslegungen markiert (Titel und „✕“ bleiben sichtbar, Schließen-Wege, kein Einfluss auf das Update-Fenster). Vom CEO bestätigt und beauftragt („alles perfekt“, „ja bitte!“). Status „In Umsetzung“ (Festlegung Scrum Master) | Anforderungsmanager |
