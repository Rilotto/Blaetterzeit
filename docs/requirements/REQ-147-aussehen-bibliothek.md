---
id: REQ-147
titel: Editor-Modus – Werkzeug „Palette“: Aussehen der Bibliothek (Wand „Helles Holz“ oder eigenes Bild, Regalbrett „Schlicht“/„Filigran“) mit Vorschau, pro Bibliothek
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **für jede Bibliothek Wand und Regalbrett wählen und vorher in einer Vorschau sehen**, damit **jedes Regal so aussieht, wie es mir gefällt**.

Quelle: Konzept „Bibliothek“ (Projekt-Dokument `claude/konzept-bibliothek.md`), vom CEO am 2026-12-01 blockweise abgestimmt, Abschnitt B4-11; Sprintplan Sprint 16 Teil C, Punkt 2. CEO-Vorgabe (2026-12-01, wörtlich): „nehme erstmal das Brett wie beim Bücherziel und Hintergrund bleibt leer sprich die default einstellung“. Beauftragt (wörtlich): „starte bitte mit Teil C“ (2026-12-02).

## Anforderung (Satzschablone)

**Ansicht „Aussehen“**
- Wenn der Nutzer im Editor-Modus das Werkzeug „Palette“ (REQ-134) antippt, muss das System die Ansicht „Aussehen“ öffnen mit einer Vorschau, „Sichern“ und „✕“ sowie den Bereichen „Wand“ und „Regalbrett“ (**Auslegung**: Bereichsnamen).
- Die Vorschau zeigt das Regal dieser Bibliothek mit der gerade gewählten Wand und dem gerade gewählten Regalbrett (**Auslegung**: Ausschnitt des eigenen Regals). Jede Wahl ist sofort in der Vorschau zu sehen; das Regal selbst ändert sich erst mit „Sichern“.
- Beim Öffnen sind die aktuelle Wand und das aktuelle Regalbrett der Bibliothek markiert.
- „Sichern“ muss die Wahl übernehmen und die Ansicht schließen. „✕“ muss die Wahl verwerfen und die Ansicht schließen. Die Android-Zurück-Taste wirkt wie „✕“ (**Auslegung**, wie REQ-134).

**Wand**
- Das System muss die Wände „Helles Holz“ (Standard, REQ-131) und „Eigenes Bild“ anbieten.
- „Eigenes Bild“ ohne gespeichertes Bild dieser Bibliothek öffnet die Galerie (REQ-016). Nach der Auswahl zeigt das System den Zuschnitt auf das Seitenverhältnis des Bildschirms (Hochformat) wie beim Hintergrundbild (REQ-128); „Übernehmen“ macht das Bild zur gewählten Wand, Abbrechen ändert nichts (**Auslegung**: wie S15-4, bleibt, weil es keine Texturen braucht).
- Hat die Bibliothek schon ein eigenes Bild, wählt „Eigenes Bild“ dieses Bild. Zusätzlich bietet das System „Anderes Bild“ an, das wie oben ein neues Bild wählt und das bisherige ersetzt (**Auslegung**: ein eigenes Bild je Bibliothek).
- Ohne Galeriezugriff verhält sich „Eigenes Bild“ wie REQ-016 bei verweigertem Zugriff.
- Ein eigenes Bild als Wand wird bildschirmfüllend und ohne Abdeckung (REQ-128) gezeigt und steht beim Scrollen still wie „Helles Holz“ (REQ-131) (**Auslegung**: ohne Abdeckung).
- Wie bisher ersetzt die Wand im Reiter „Bibliothek“ das app-weite Hintergrundbild (REQ-131).

**Regalbrett**
- Das System muss die Regalbretter „Schlicht“ und „Filigran“ anbieten: das Walnussbrett der Jahresziel-Kachel mit den Winkeln der Varianten aus REQ-125, in den Holz- und Eisen-Farbrollen aus REQ-124.
- Die gewählte Variante gilt für alle Bretter der Bibliothek, in der normalen Ansicht und im Editor-Modus. Header-Brett und „+“-Brett bleiben unverändert (**Auslegung**).
- Die Wahl im Profil unter „Bücherziel“ (REQ-125) und die Wahl hier sind unabhängig voneinander.
- Zusätzlich bietet das System die dritte Variante „Ohne Halterung“ an (REQ-153). Die Reihenfolge ist „Schlicht“, „Filigran“, „Ohne Halterung“.

**Kopfschrift**
- Unter „Regalbrett“ steht der Bereich „Kopfschrift“ mit „Dunkel“ und „Hell“ (REQ-151).

**Themes und Katalog**
- Themes entfallen vorerst, bis der CEO Texturen liefert (**Auslegung**, Sprintplan).
- Wände und Regalbretter kommen aus einem zentralen Katalog. Eine neue Wand oder ein neues Brett kommt nur als Katalogeintrag dazu und erscheint dann ohne weitere Änderung in der Auswahl (Sprintplan).

**Pro Bibliothek und Speichern**
- Wand (einschließlich eigenem Bild) und Regalbrett gelten pro Bibliothek (Felder aus REQ-132).
- Neue Bibliotheken erhalten das Standard-Aussehen aus dem Profil (REQ-148).
- Bestehende Bibliotheken ohne gespeichertes Aussehen haben „Helles Holz“ und „Schlicht“ (**Auslegung**).
- Die mit „Sichern“ übernommene Wahl ist Teil des Entwurfs und wird erst mit „Fertig“ gespeichert; „✕“ des Editors mit „Verwerfen“ verwirft sie, auch ein neu gewähltes eigenes Bild (REQ-134) (**Auslegung**: wie alle Änderungen im Editor-Modus).

## Akzeptanzkriterien

### AK-1 Ansicht „Aussehen“
- **Gegeben** die Bibliothek „Zuhause“ mit „Helles Holz“ und „Schlicht“, der Editor-Modus ist aktiv
- **Wenn** der Nutzer „Palette“ antippt
- **Dann** erscheint die Ansicht „Aussehen“ mit Vorschau, „Sichern“, „✕“ und den Bereichen „Wand“ („Helles Holz“, „Eigenes Bild“), „Regalbrett“ („Schlicht“, „Filigran“, „Ohne Halterung“, REQ-153) und „Kopfschrift“ (REQ-151)
- **Und** „Helles Holz“ und „Schlicht“ sind markiert, Themes gibt es nicht

### AK-2 Regalbrett wählen und sichern
- **Gegeben** die Ansicht „Aussehen“ von „Zuhause“ ist offen
- **Wenn** der Nutzer „Filigran“ antippt
- **Dann** zeigt die Vorschau Bretter mit verschnörkelten Winkeln, das Regal dahinter zeigt weiterhin „Schlicht“
- **Und wenn** er „Sichern“ und danach „Fertig“ antippt, zeigen alle Bretter von „Zuhause“ in der normalen Ansicht „Filigran“, auch nach einem Neustart

### AK-3 „✕“ verwirft
- **Gegeben** in der Ansicht „Aussehen“ wurde „Filigran“ gewählt
- **Wenn** der Nutzer „✕“ antippt
- **Dann** schließt die Ansicht und das Regal zeigt weiterhin „Schlicht“
- **Und** beim erneuten Öffnen ist „Schlicht“ markiert

### AK-4 Eigenes Bild als Wand
- **Gegeben** die Ansicht „Aussehen“ von „Zuhause“, ein Galeriebild im Querformat, ein app-weites Hintergrundbild ist aktiv (REQ-128)
- **Wenn** der Nutzer „Eigenes Bild“ wählt, das Bild auswählt, „Übernehmen“, „Sichern“ und „Fertig“ antippt
- **Dann** ist das Bild im Seitenverhältnis des Bildschirms die Wand von „Zuhause“, ohne Abdeckung
- **Und** beim Scrollen bewegen sich nur Bretter und Bücher, das Bild steht still, das app-weite Hintergrundbild ist im Reiter „Bibliothek“ nicht zu sehen
- **Und** nach einem Neustart ist das Bild weiterhin die Wand

### AK-5 Abbrechen der Bildwahl
- **Gegeben** die Ansicht „Aussehen“ mit „Helles Holz“
- **Wenn** der Nutzer „Eigenes Bild“ wählt und in der Galerie bzw. im Zuschnitt abbricht
- **Dann** ist weiterhin „Helles Holz“ markiert und die Vorschau unverändert

### AK-6 Anderes Bild und zurück zu „Helles Holz“
- **Gegeben** „Zuhause“ hat das eigene Bild A als Wand
- **Wenn** der Nutzer in „Aussehen“ „Anderes Bild“ wählt, Bild B übernimmt, sichert und „Fertig“ antippt
- **Dann** ist B die Wand von „Zuhause“
- **Und** wählt er danach „Helles Holz“, sichert und tippt „Fertig“, zeigt „Zuhause“ wieder „Helles Holz“; „Eigenes Bild“ wählt danach wieder B

### AK-7 Pro Bibliothek
- **Gegeben** die Bibliotheken „Zuhause“ und „Büro“, beide mit „Helles Holz“ und „Schlicht“
- **Wenn** der Nutzer für „Zuhause“ „Filigran“ und ein eigenes Bild sichert und „Fertig“ antippt
- **Dann** zeigt „Zuhause“ „Filigran“ und das Bild, „Büro“ weiterhin „Helles Holz“ und „Schlicht“

### AK-8 Verwerfen im Editor
- **Gegeben** in „Aussehen“ wurde „Filigran“ gewählt und gesichert
- **Wenn** der Nutzer „✕“ des Editors und „Verwerfen“ antippt
- **Dann** zeigt das Regal „Schlicht“, auch nach einem Neustart
- **Und** ohne andere Änderungen fragt „✕“ nach dem Sichern in „Aussehen“ „Änderungen verwerfen?“

### AK-9 Unabhängig vom Bücherziel
- **Gegeben** im Profil ist für „Bücherziel“ „Schlicht“ gewählt (REQ-125)
- **Wenn** der Nutzer in „Zuhause“ „Filigran“ sichert und „Fertig“ antippt
- **Dann** zeigt die Jahresziel-Kachel weiterhin „Schlicht“

### AK-10 Bestehende Bibliotheken
- **Gegeben** eine Bibliothek, die vor diesem REQ angelegt wurde
- **Wenn** der Nutzer sie öffnet
- **Dann** zeigt sie „Helles Holz“ und „Schlicht“

## Abgrenzung (nicht Teil dieses REQ)

- Standard-Aussehen für neue Bibliotheken im Profil (REQ-148).
- Weitere Wände, Bretter und Themes, sobald der CEO Texturen liefert.
- Abdeckung, mehrere eigene Bilder je Bibliothek, Bilder aus der Kamera.

## Qualitätsanforderungen

- Wand und Regalbrett werden über einen zentralen Katalog angeboten; ein neuer Eintrag braucht keine Änderung an Auswahl, Vorschau oder Speicherung (Randbedingung aus dem Sprintplan; Prüfung im Code-Review, kein AK).
- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071); Holz- und Eisenfarben unabhängig vom Farbdesign (REQ-124).

## Abhängigkeiten

- **REQ-131** (Wand, Bretter; angepasst), **REQ-132** (Felder Wand und Regalbrett-Art), **REQ-134** (Werkzeug „Palette“, Entwurf; angepasst), **REQ-124, REQ-125** (Brett-Varianten, Farbrollen), **REQ-016, REQ-128** (Galerie, Zuschnitt auf Bildschirmformat), **REQ-148** (Standard-Aussehen), ADR-0002.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-02 | Erstellt aus dem Konzept „Bibliothek“ (B4-11) und dem Sprintplan Sprint 16 Teil C, Punkt 2. Aussehen nach CEO-Vorgabe vom 2026-12-01 („nehme erstmal das Brett wie beim Bücherziel und Hintergrund bleibt leer sprich die default einstellung“). Beauftragt (wörtlich): „starte bitte mit Teil C“. Auslegungen markiert (Bereichsnamen, Vorschau als Ausschnitt des eigenen Regals, Zurück-Taste wie „✕“, eigenes Bild wie S15-4, ein Bild je Bibliothek mit „Anderes Bild“, ohne Abdeckung, Header-Brett und „+“-Brett unverändert, Themes entfallen, Bestand „Helles Holz“/„Schlicht“, Wahl Teil des Entwurfs). Status „Abgestimmt“ | Anforderungsmanager |
| 2026-12-07 | Nacharbeit 0.16.1, Punkte 1 und 11: Bereich „Kopfschrift“ (REQ-151) und dritte Brett-Variante „Ohne Halterung“ (REQ-153) ergänzt. AK-1 angepasst. CEO (2026-12-07): „starte komplett mit der Umsetzung“. Status unverändert | Anforderungsmanager |
