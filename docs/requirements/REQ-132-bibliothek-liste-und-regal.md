---
id: REQ-132
titel: Bibliothek – Liste und Regal sind eine Einheit, „nicht ausgestellt“, jedes Buch höchstens einmal, dauerhafte Speicherung
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich, dass **meine Bibliotheksliste und mein Regal immer zusammenpassen**, damit **ich nie ein Buch im Regal habe, das nicht in der Bibliothek ist, und erkenne, welche Bücher der Bibliothek noch nicht ausgestellt sind**.

Quelle: Konzept „Bibliothek“ (Projekt-Dokument `claude/konzept-bibliothek.md`), vom CEO am 2026-12-01 blockweise entschieden, Abschnitte B1-1, B1-2, B1-6 (Name), Architektur-Leitplanken, Block 5 Teil A. Beauftragt (wörtlich): „setze teil a bitte um“.

## Anforderung (Satzschablone)

**Einheit von Liste und Regal**
- Jede Liste der Art „Bibliothek“ (REQ-095) muss zugleich genau ein Ausstellungsregal haben.
- Jedes ausgestellte Buch muss auch in der Liste der Bibliothek stehen. Wird ein Buch ausgestellt, das noch nicht in der Liste steht, muss das System es in die Liste aufnehmen.
- Ein Buch, das in der Liste steht, aber nicht im Regal, ist **„nicht ausgestellt“**. Dieser Zustand wird nicht gespeichert, sondern aus Liste und Regal abgeleitet.
- Ein Buch, das außerhalb des Regals in die Liste aufgenommen wird (Blatt „Zu einer Bibliothek hinzufügen“ über die Pille der Buchdetails, REQ-096, Häkchen in der Listenübersicht der Buchdetails, REQ-097, oder Plus in der geöffneten Liste, REQ-098), muss „nicht ausgestellt“ sein (**Auslegung**: Das Regal wird nur im Editor-Modus verändert).
- Wird ein Buch aus der Liste genommen (Häkchen in REQ-097, Auswahl in REQ-098, Bücherauswahl REQ-137, „Aus der Bibliothek entfernen“ REQ-138), muss das System es auch aus dem Regal nehmen. Die übrigen Bücher bleiben an ihrem Platz (**Auslegung**).
- Wird ein Buch gelöscht (REQ-127), muss es aus Liste und Regal jeder Bibliothek verschwinden.
- **Entfernen außerhalb des Editors** (Häkchen in REQ-097, Auswahl in REQ-098, Löschen nach REQ-127): Lagen Bücher auf dem entfernten Buch, kommen sie sofort auf dessen Unterlage (Brett bzw. das Buch darunter), lückenlos wie in REQ-140. Muss eines davon danach seitlich nachrutschen, weil es zu wenig aufliegt, geschieht das erst beim nächsten Öffnen des Regals, ohne Hinweis. Ist Nachrutschen nicht möglich, wird es dabei „nicht ausgestellt“, ebenfalls ohne Hinweis (**Auslegung**, Entscheidung Scrum Master).
- Wird eine Bibliothek über „Liste löschen“ (REQ-098) gelöscht, muss das System ihr Regal mit allen Brettern und Einstellungen mitlöschen; die Bücher bleiben erhalten (**Auslegung**). War sie die zuletzt gewählte, zeigt der Reiter „Bibliothek“ danach eine andere Bibliothek bzw. legt nach REQ-131 eine neue an (**Auslegung**).

**Höchstens einmal pro Bibliothek**
- Ein Buch darf in einer Bibliothek höchstens einmal stehen, in der Liste wie im Regal.
- Dasselbe Buch darf in mehreren Bibliotheken stehen, in jeder mit eigenem Platz und eigener Lage.

**Name**
- Der Name gehört zur Bibliothek und muss überall gleich angezeigt werden: Kopf des Regals, Bibliotheksmenü (REQ-133), Bücherauswahl (REQ-137), Listenübersicht und geöffnete Liste (REQ-097, REQ-098) und Buchdetails (REQ-095). Eine Umbenennung an einer dieser Stellen gilt überall.

**Dauerhafte Speicherung**
- Das System muss pro Bibliothek dauerhaft speichern: Brettabstand, Wand und Regalbrett-Art; die Bretter mit Reihenfolge, Name und „gesperrt“; die ausgestellten Bücher mit Brett, waagerechter Position in cm, Lage, „liegt auf“ (REQ-140) und „fixiert“ (REQ-143).
- Randbedingung (Konzept, Architektur-Leitplanken; ADR-0002): Zugriff nur über eine Repository-Schnittstelle `RegalRepository` mit Vertragstests, SQLite mit Migration. Name und „gesperrt“ je Brett (REQ-144), „liegt auf“ (REQ-140) und „fixiert“ (REQ-143) je Objekt sind seit Teil B in Gebrauch. Das Feld „Art des Objekts“ hat bis Teil C bzw. bis zu den Dekoobjekten keine Funktion.

## Akzeptanzkriterien

### AK-1 Über die Buchdetails aufgenommen: nicht ausgestellt
- **Gegeben** die Bibliothek „Zuhause“ mit leerem Regal, das Buch „Alpha“ ist in keiner Bibliothek
- **Wenn** der Nutzer in den Buchdetails von „Alpha“ die Pille „+ Zu einer Bibliothek hinzufügen“ (REQ-095) antippt und im Blatt (REQ-096) „Zuhause“ auswählt und übernimmt
- **Dann** steht „Alpha“ in der Liste „Zuhause“ (Kopf zeigt „1 Buch“), aber nicht im Regal
- **Und** in der Bücherauswahl (REQ-137) trägt „Alpha“ die Kennzeichnung „nicht ausgestellt“

### AK-2 Aus der Liste genommen: auch aus dem Regal
- **Gegeben** „Alpha“ und „Beta“ sind in „Zuhause“ ausgestellt
- **Wenn** der Nutzer in den Buchdetails von „Alpha“ das Häkchen bei „Zuhause“ entfernt
- **Dann** ist „Alpha“ weder in der Liste noch im Regal von „Zuhause“
- **Und** „Beta“ steht unverändert an seinem Platz

### AK-3 Buch löschen
- **Gegeben** „Alpha“ ist in „Zuhause“ und „Büro“ ausgestellt
- **Wenn** der Nutzer „Alpha“ löscht (REQ-127)
- **Dann** steht „Alpha“ in keiner Liste und in keinem Regal mehr, auch nach einem Neustart

### AK-4 Höchstens einmal pro Bibliothek, mehrere Bibliotheken erlaubt
- **Gegeben** „Alpha“ ist in „Zuhause“ ausgestellt
- **Wenn** der Nutzer „Alpha“ in „Zuhause“ ein zweites Mal ausstellen will (Bücherauswahl, REQ-137)
- **Dann** steht „Alpha“ weiterhin genau einmal in Liste und Regal von „Zuhause“
- **Und** in „Büro“ lässt sich „Alpha“ zusätzlich ausstellen, mit eigenem Platz und eigener Lage

### AK-5 Bibliothek löschen
- **Gegeben** die Bibliothek „Büro“ mit zwei ausgestellten Büchern und drei Brettern
- **Wenn** der Nutzer „Büro“ über „Liste löschen“ (REQ-098) löscht und bestätigt
- **Dann** gibt es weder die Liste noch das Regal „Büro“, beide Bücher sind weiterhin vorhanden
- **Und** eine danach neu angelegte Bibliothek hat wieder zwei leere Bretter und 30 cm Brettabstand

### AK-6 Umbenennen gilt überall
- **Gegeben** die Bibliothek „Zuhause“ enthält „Alpha“
- **Wenn** der Nutzer sie im Regal (REQ-133) in „Wohnzimmer“ umbenennt
- **Dann** zeigen Kopf des Regals, Bibliotheksmenü, Listenübersicht „Bibliotheken“ und die Buchdetails von „Alpha“ den Namen „Wohnzimmer“

### AK-7 Dauerhafte Speicherung
- **Gegeben** in „Zuhause“ wurden im Editor-Modus drei Bretter, 35 cm Brettabstand und „Alpha“ auf Brett 2 bei 12,0 cm mit Cover vorn gespeichert („Fertig“, REQ-134)
- **Wenn** die App neu gestartet wird
- **Dann** zeigt das Regal von „Zuhause“ genau diesen Stand

## Abgrenzung (nicht Teil dieses REQ)

- Bedienung von Bücherauswahl, Editor, Bearbeitungsleiste und Brettern (REQ-134 bis REQ-139).
- Bedienung von Stapeln, Fixieren, Sperren und Benennen (REQ-140 bis REQ-144), Wand- und Brettauswahl (Teil C).

## Qualitätsanforderungen

- Bestehende Bibliotheken und ihre Bücher müssen nach der Migration erhalten bleiben; ihre Bücher sind danach „nicht ausgestellt“, ihr Regal hat zwei Bretter und 30 cm Brettabstand (**Auslegung**).

## Abhängigkeiten

- **REQ-095, REQ-097, REQ-098** (Listen, Listenübersicht, geöffnete Liste), **REQ-127** (Buch löschen), **ADR-0002.**
- **REQ-131** (Darstellung), **REQ-134** (Speichern erst bei „Fertig“), **REQ-137, REQ-138, REQ-139.**

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-01 | Erstellt aus dem Konzept „Bibliothek“ (B1-1, B1-2, B1-6, Architektur-Leitplanken, Block 5 Teil A), das der CEO am 2026-12-01 blockweise entschieden hat. Beauftragt (wörtlich): „setze teil a bitte um“. Auslegungen markiert (Aufnahme außerhalb des Regals = nicht ausgestellt, übrige Bücher bleiben am Platz, Bibliothek löschen löscht Regal, Migration bestehender Bibliotheken). Status „Abgestimmt“ | Anforderungsmanager |
| 2026-12-01 | Mini-Änderung (Testbefund R1): AK-1 an REQ-095 angeglichen. Ein Buch in keiner Bibliothek zeigt nur die Pille, deshalb führt der Weg über die Pille und das Blatt (REQ-096). Aufnahme über das Blatt im Anforderungssatz „nicht ausgestellt“ ergänzt. Status unverändert | Anforderungsmanager |
| 2026-12-01 | Anpassung für Teil B (Auftrag „starte mit teil B“): Felder Name, „gesperrt“, „liegt auf“, „fixiert“ jetzt in Gebrauch und Teil der dauerhaften Speicherung; Abgrenzung angepasst. AKs unverändert. Status unverändert | Anforderungsmanager |
| 2026-12-01 | Mini-Änderung (Entscheidung Scrum Master): Auslegung „Entfernen außerhalb des Editors“ ergänzt (aufliegende Bücher auf die Unterlage, Nachrutschen bzw. „nicht ausgestellt“ beim nächsten Öffnen ohne Hinweis). AKs unverändert. Status unverändert | Anforderungsmanager |
