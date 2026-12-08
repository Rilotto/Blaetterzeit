---
id: REQ-151
titel: Bibliothek – Kopfschrift „Hell“ oder „Dunkel“ pro Bibliothek, wählbar im Fenster „Aussehen“, Standard „Dunkel“
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **für jede Bibliothek wählen, ob die Schrift im Kopf hell oder dunkel ist**, damit **Titel und Knöpfe auch auf einer dunklen Wand oder einem eigenen Bild gut lesbar sind**.

Quelle: Nacharbeit 0.16.1, Punkt 1 (`sprints/sprint-16/nacharbeit-0.16.1.md`). CEO (2026-12-07): Pro Bibliothek ist die Kopfschrift hell oder dunkel, einstellbar im Fenster „Aussehen“; gilt für Titel, Bücheranzahl, das Pfeilchen und die Kopfknöpfe (✕, Fertig, Lupe, Plus, Zauberstab); Standard ist immer dunkel. Beauftragt (wörtlich, 2026-12-07): „starte komplett mit der Umsetzung“.

## Anforderung (Satzschablone)

**Wahl im Fenster „Aussehen“ (REQ-147)**
- Das System muss im Fenster „Aussehen“ unter „Wand“ und „Regalbrett“ den Bereich „Kopfschrift“ mit den Einträgen „Dunkel“ und „Hell“ anbieten (**Auslegung**: Bereichs- und Eintragsnamen, Reihenfolge, Platz unter „Regalbrett“). Die aktuelle Wahl der Bibliothek ist markiert.
- Die Wahl folgt den Regeln von REQ-147: „Sichern“ übernimmt sie, „✕“ verwirft sie. Sie ist Teil des Entwurfs und wird erst mit „Fertig“ gespeichert. „Verwerfen“ im Editor verwirft sie (REQ-134).
- Die Vorschau im Fenster „Aussehen“ muss die Kopfschrift nicht zeigen (**Auslegung**). Sichtbar wird die Wahl im Kopf nach „Sichern“.

**Wirkung**
- Das System muss die gewählte Kopfschrift auf alle Elemente im Kopf des Reiters „Bibliothek“ anwenden: Titel (Name der Bibliothek), Bücheranzahl, das Pfeilchen am Titel (nur dort, wo es angezeigt wird, also in der normalen Ansicht; im Editor-Kopf gibt es wie bisher kein Pfeilchen, **Auslegung**), die Knöpfe Lupe, Plus und Zauberstab der normalen Ansicht (REQ-133) sowie „✕“ und „Fertig“ im Editor-Modus (REQ-134).
- „Dunkel“ entspricht der Darstellung bis Version 0.16.0 (**Auslegung**).
- „Hell“ färbt diese Elemente in der zentralen Farbrolle „Kopfschrift hell“. Sie ist in allen Farbdesigns gleich (wie die Holzfarben, REQ-124). Der Standardwert ist ein helles, fast weißes Creme. Er ist auf Zuruf änderbar und kein Akzeptanzkriterium (**Auslegung**).
- Fenster, Leisten, Bibliotheksmenü und Eingabefeld beim Umbenennen behalten ihre Farben (**Auslegung**: nur die Schrift und Knöpfe im Kopf).

**Pro Bibliothek und Standard**
- Die Kopfschrift gilt pro Bibliothek und wird mit ihr dauerhaft gespeichert (REQ-132, ADR-0002).
- Standard ist immer „Dunkel“. Neue Bibliotheken auf allen Wegen (REQ-148) und bestehende Bibliotheken ohne gespeicherte Wahl haben „Dunkel“.
- Die Kopfschrift gehört nicht zum Standard-Aussehen im Profil (REQ-148): Das Fenster „Bibliothek“ im Profil bietet sie nicht an, und die Zeile „Bibliothek“ zeigt sie nicht.

## Akzeptanzkriterien

### AK-1 Bereich „Kopfschrift“
- **Gegeben** die Bibliothek „Zuhause“ ohne gespeicherte Kopfschrift, der Editor-Modus ist aktiv
- **Wenn** der Nutzer das Fenster „Aussehen“ öffnet
- **Dann** gibt es unter „Regalbrett“ den Bereich „Kopfschrift“ mit „Dunkel“ (markiert) und „Hell“

### AK-2 „Hell“ wählen, sichern, speichern
- **Gegeben** das Fenster „Aussehen“ von „Zuhause“ ist offen
- **Wenn** der Nutzer „Hell“ wählt und „Sichern“ antippt
- **Dann** sind „✕“, „Fertig“, Titel und Bücheranzahl im Kopf in der Farbrolle „Kopfschrift hell“
- **Und** im Editor-Kopf wird wie bisher kein Pfeilchen angezeigt (**Auslegung**)
- **Und** nach „Fertig“ sind in der normalen Ansicht Titel, Bücheranzahl, Pfeilchen, Lupe, Plus und Zauberstab in „Kopfschrift hell“, auch nach einem Neustart

### AK-3 Verwerfen
- **Gegeben** „Hell“ wurde in „Aussehen“ gewählt und gesichert
- **Wenn** der Nutzer „✕“ des Editors und „Verwerfen“ antippt
- **Dann** ist der Kopf wieder „Dunkel“
- **Und** wählt er in „Aussehen“ „Hell“ und tippt dort „✕“, bleibt der Kopf „Dunkel“

### AK-4 Pro Bibliothek
- **Gegeben** „Zuhause“ hat „Hell“, „Büro“ hat keine gespeicherte Wahl
- **Wenn** der Nutzer im Bibliotheksmenü „Büro“ wählt
- **Dann** ist der Kopf von „Büro“ „Dunkel“
- **Und** zurück bei „Zuhause“ ist er „Hell“

### AK-5 Standard immer „Dunkel“
- **Gegeben** im Profil ist das Standard-Aussehen „Helles Holz · Filigran“ gewählt (REQ-148)
- **Wenn** der Nutzer eine neue Bibliothek anlegt
- **Dann** hat sie die Kopfschrift „Dunkel“
- **Und** das Fenster „Bibliothek“ im Profil enthält keinen Bereich „Kopfschrift“

### AK-6 Unabhängig vom Farbdesign
- **Gegeben** „Zuhause“ hat „Hell“
- **Wenn** der Nutzer nacheinander ein helles und ein dunkles Farbdesign wählt (REQ-068, REQ-110)
- **Dann** haben die Elemente im Kopf jeweils dieselbe Farbe aus der Farbrolle „Kopfschrift hell“

## Abgrenzung (nicht Teil dieses REQ)

- Kopfschrift im Standard-Aussehen des Profils (REQ-148).
- Eigene Farbwahl für die Kopfschrift, Schriftart oder -größe.

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).

## Abhängigkeiten

- **REQ-147** (Fenster „Aussehen“, Entwurf; angepasst), **REQ-133** (Kopf der normalen Ansicht; angepasst), **REQ-134** (Kopf im Editor), **REQ-132** (Speicherung pro Bibliothek), **REQ-148** (Standard-Aussehen, nicht betroffen), ADR-0002.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-07 | Erstellt aus Nacharbeit 0.16.1, Punkt 1. CEO (2026-12-07): Kopfschrift hell oder dunkel pro Bibliothek im Fenster „Aussehen“, Standard immer dunkel. Auslegungen aus der Nacharbeit (nicht im Profil-Standard, Bestand dunkel, Teil des Entwurfs) und eigene (Bereichs- und Eintragsnamen, keine Vorschau der Kopfschrift, „Dunkel“ = bisherige Darstellung, Farbrolle „Kopfschrift hell“ unabhängig vom Farbdesign, Fenster und Leisten unverändert). Beauftragt (wörtlich): „starte komplett mit der Umsetzung“. Status „Abgestimmt“ | Anforderungsmanager |
| 2026-12-08 | Mini-Änderung AK-2 (Entscheidung Scrum Master, als Auslegung markiert): Im Editor-Kopf wird wie bisher kein Pfeilchen angezeigt; das Pfeilchen folgt der Kopfschrift nur in der normalen Ansicht. Anforderungstext entsprechend präzisiert. | Anforderungsmanager |
