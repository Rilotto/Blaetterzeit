---
id: REQ-133
titel: Reiter „Bibliothek“ – normale Ansicht: Kopf, Bibliotheksmenü (wechseln, neu, umbenennen), Tipp auf ein Buch öffnet die 3D-Ansicht
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **im Regal zwischen meinen Bibliotheken wechseln, neue anlegen, sie umbenennen und ein Buch zum Anschauen antippen**, damit **ich mehrere Regale pflegen und meine Bücher in 3D betrachten kann**.

Quelle: Konzept „Bibliothek“ (Projekt-Dokument `claude/konzept-bibliothek.md`), vom CEO am 2026-12-01 blockweise entschieden, Abschnitte B1-6, B1-7, Block 5 Teil A; Sprintplan Sprint 16 Teil A, Punkt 2. Beauftragt (wörtlich): „setze teil a bitte um“.

## Anforderung (Satzschablone)

**Kopf**
- Das System muss im Kopf der normalen Ansicht zeigen: den Namen der Bibliothek als Titel, darunter die Anzahl der Bücher in der Liste („<n> Bücher“, bei einem Buch „1 Buch“, wie REQ-036), eine Pille mit Lupe, ein Plus und einen Zauberstab.
- Die Anzahl zählt alle Bücher der Liste, ausgestellte und „nicht ausgestellte“ (**Auslegung**, wie die Anzahl in REQ-097).
- Die Pille mit Lupe ist ein Platzhalter: Antippen zeigt kurz den Hinweis „Diese Funktion ist noch nicht umgesetzt“ und ändert nichts (**Auslegung**, Muster REQ-125).
- Antippen des Plus öffnet den Editor-Modus (REQ-134) und darin sofort die Bücherauswahl (REQ-137).
- Antippen des Zauberstabs öffnet den Editor-Modus (REQ-134).
- Titel, Bücheranzahl, das Pfeilchen am Titel sowie Lupe, Plus und Zauberstab erscheinen in der Kopfschrift der Bibliothek, „Dunkel“ (Standard) oder „Hell“ (REQ-151).

**Bibliotheksmenü**
- Wenn der Nutzer den Titel antippt, muss das System das Bibliotheksmenü öffnen. Es zeigt:
  - alle Bibliotheken, je mit Name und Anzahl der Bücher, A–Z nach Name (**Auslegung**, wie REQ-097), mit Haken an der aktuell angezeigten,
  - „Neue Bibliothek“,
  - „Umbenennen“.
- Antippen einer Bibliothek zeigt deren Regal, schließt das Menü und merkt sie als zuletzt gewählte (REQ-131).
- Antippen außerhalb des Menüs schließt es ohne Änderung (**Auslegung**).
- „Neue Bibliothek“ legt eine leere Bibliothek an (zwei Bretter, Brettabstand 30 cm, Wand „Helles Holz“), zeigt sie an und macht sofort den Titel zum Eingabefeld wie bei „Umbenennen“, vorbelegt mit „Neue Bibliothek“ (**Auslegung**; gibt es den Namen schon, wird eine fortlaufende Zahl angehängt, z. B. „Neue Bibliothek 2“).
- „Umbenennen“ schließt das Menü und macht den Titel zum Eingabefeld mit dem aktuellen Namen. Enter oder ein Tipp daneben übernimmt den Namen dauerhaft; er gilt überall (REQ-132). Ein leerer Name wird nicht übernommen, der bisherige Name bleibt (**Auslegung**, wie REQ-098).

**Buch antippen**
- Wenn der Nutzer in der normalen Ansicht ein ausgestelltes Buch antippt, muss das System die vorhandene 3D-Ansicht (REQ-074 ff.) dieses Buches öffnen, wie beim Jahresziel-Regal (REQ-124 AK-7): verschwommenes Regal als Hintergrund und ✕, drehbares Modell, Titel, Autor und Pille „Bearbeiten“.
- ✕ bzw. die Android-Zurück-Taste führt zurück zum Regal (**Auslegung**).
- „Bearbeiten“ öffnet die Buchdetails mit aktivem Reiter „Details“. Deren Zurück-Pfeil führt zum Regal zurück (**Auslegung**).
- Hörbücher öffnen direkt ihre Buchdetails (wie REQ-124 AK-8).
- In der normalen Ansicht lassen sich Bücher nicht verschieben (**Auslegung**: Verschieben nur im Editor-Modus).

## Akzeptanzkriterien

### AK-1 Kopf der normalen Ansicht
- **Gegeben** die Bibliothek „Zuhause“ mit 3 Büchern in der Liste, davon 2 ausgestellt
- **Wenn** der Reiter „Bibliothek“ angezeigt wird
- **Dann** zeigt der Kopf „Zuhause“, „3 Bücher“, die Pille mit Lupe, das Plus und den Zauberstab
- **Und** bei einer Bibliothek mit einem Buch steht „1 Buch“

### AK-2 Lupe ist Platzhalter
- **Gegeben** die normale Ansicht
- **Wenn** der Nutzer die Pille mit Lupe antippt
- **Dann** erscheint kurz „Diese Funktion ist noch nicht umgesetzt“, sonst ändert sich nichts

### AK-3 Bibliotheksmenü und Wechseln
- **Gegeben** die Bibliotheken „Zuhause“ (3 Bücher, angezeigt) und „Büro“ (1 Buch)
- **Wenn** der Nutzer den Titel antippt
- **Dann** zeigt das Menü „Büro · 1 Buch“ und „Zuhause · 3 Bücher“ mit Haken bei „Zuhause“, dazu „Neue Bibliothek“ und „Umbenennen“
- **Und wenn** er „Büro“ antippt, schließt das Menü und das Regal von „Büro“ wird angezeigt

### AK-4 Neue Bibliothek
- **Gegeben** die Bibliothek „Zuhause“
- **Wenn** der Nutzer im Bibliotheksmenü „Neue Bibliothek“ antippt, „Urlaub“ eingibt und Enter drückt
- **Dann** wird die leere Bibliothek „Urlaub“ mit zwei Brettern angezeigt, der Kopf zeigt „0 Bücher“
- **Und** „Urlaub“ steht im Bibliotheksmenü und in der Listenübersicht „Bibliotheken“ (REQ-097), auch nach einem Neustart

### AK-5 Umbenennen
- **Gegeben** die Bibliothek „Zuhause“ wird angezeigt
- **Wenn** der Nutzer im Bibliotheksmenü „Umbenennen“ antippt, den Namen in „Wohnzimmer“ ändert und daneben tippt
- **Dann** zeigt der Titel „Wohnzimmer“, auch nach einem Neustart
- **Und wenn** er den Namen leert und Enter drückt, bleibt „Wohnzimmer“

### AK-6 Tipp auf ein Buch öffnet die 3D-Ansicht
- **Gegeben** das Taschenbuch „Alpha“ ist ausgestellt, die normale Ansicht ist aktiv
- **Wenn** der Nutzer „Alpha“ antippt
- **Dann** öffnet sich die 3D-Ansicht von „Alpha“ mit Titel, Autor und „Bearbeiten“ über dem verschwommenen Regal
- **Und** ✕ führt zum Regal zurück, ohne dass sich das Regal verändert hat

### AK-7 „Bearbeiten“ führt zu den Buchdetails
- **Gegeben** die 3D-Ansicht von „Alpha“ ist aus dem Regal geöffnet
- **Wenn** der Nutzer „Bearbeiten“ antippt
- **Dann** öffnen sich die Buchdetails von „Alpha“ mit aktivem Reiter „Details“
- **Und** deren Zurück-Pfeil führt zum Regal zurück

### AK-8 Hörbuch
- **Gegeben** ein Hörbuch ist ausgestellt
- **Wenn** der Nutzer es in der normalen Ansicht antippt
- **Dann** öffnen sich dessen Buchdetails, keine 3D-Ansicht

### AK-9 Plus und Zauberstab
- **Gegeben** die normale Ansicht
- **Wenn** der Nutzer den Zauberstab antippt
- **Dann** ist der Editor-Modus (REQ-134) aktiv, ohne Bücherauswahl
- **Und wenn** er stattdessen in der normalen Ansicht das Plus antippt, ist der Editor-Modus aktiv und die Bücherauswahl (REQ-137) geöffnet

## Abgrenzung (nicht Teil dieses REQ)

- Suche über die Lupe (später).
- Weitere Einträge des Bibliotheksmenüs der Referenz (Bücher, Buchrücken, Füllt sich selbst, Als Bild teilen, Wert, Aussehen, Standardmäßig öffnen, Löschen) – Teil C bzw. später. Löschen bleibt über „Liste löschen“ (REQ-098) möglich.

## Qualitätsanforderungen

- Knöpfe im Kopf und im Menü müssen auf einen einzelnen Tipp zuverlässig reagieren (Sprintplan, Risiko „Touch“; Prüfung durch den CEO in der APK, kein AK).

## Abhängigkeiten

- **REQ-074, REQ-075, REQ-076, REQ-078** (3D-Ansicht), **REQ-124 AK-7/AK-8** (Muster), **REQ-013** (Buchdetails), **REQ-036** (Anzahlformat).
- **REQ-131, REQ-132, REQ-134, REQ-137.**
- Icons nach B4-14: Lupe und Plus vom CEO (`src/assets/icons`), Zauberstab im Stil der CEO-Icons nachgezeichnet, keine Icon-Bibliothek.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-01 | Erstellt aus dem Konzept „Bibliothek“ (B1-6, B1-7, Block 5 Teil A), das der CEO am 2026-12-01 blockweise entschieden hat. Beauftragt (wörtlich): „setze teil a bitte um“. Auslegungen markiert (Anzahl inkl. nicht ausgestellter, Lupe-Hinweis, Reihenfolge A–Z, Name „Neue Bibliothek“, leerer Name, Rückwege der 3D-Ansicht, kein Verschieben in der normalen Ansicht). Status „Abgestimmt“ | Anforderungsmanager |
| 2026-12-07 | Nacharbeit 0.16.1, Punkt 1: Kopf erscheint in der Kopfschrift der Bibliothek (REQ-151). AKs unverändert. CEO (2026-12-07): „starte komplett mit der Umsetzung“. Status unverändert | Anforderungsmanager |
