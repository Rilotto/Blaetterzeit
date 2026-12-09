---
id: REQ-148
titel: Profil – „Regalbretter“ › „Bibliothek“: Standard-Aussehen (Wand und Regalbrett) für neue Bibliotheken
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **im Profil festlegen, wie neue Bibliotheken aussehen**, damit **ich nicht jede neue Bibliothek einzeln gestalten muss**.

Quelle: Konzept „Bibliothek“ (Projekt-Dokument `claude/konzept-bibliothek.md`), vom CEO am 2026-12-01 blockweise abgestimmt, Abschnitt B4-12; Sprintplan Sprint 16 Teil C, Punkt 3. Aussehen nach CEO-Vorgabe vom 2026-12-01 (Brett wie beim Bücherziel, Wand Standard). Beauftragt (wörtlich): „starte bitte mit Teil C“ (2026-12-02).

## Anforderung (Satzschablone)

**Zeile „Bibliothek“ im Fenster „Regalbretter“ (REQ-125)**
- Die Zeile „Bibliothek“ muss rechts das Standard-Aussehen mit Pfeil zeigen, als „<Wand> · <Regalbrett>“, z. B. „Helles Holz · Schlicht ›“ (**Auslegung**: Format wie „Pergament · Fraunces ›“, REQ-066).
- Wenn der Nutzer „Bibliothek“ antippt, muss das System das Fenster „Bibliothek“ öffnen. Der bisherige Hinweis „Diese Funktion ist noch nicht umgesetzt“ entfällt.

**Fenster „Bibliothek“**
- Das System muss das Fenster als Blatt im Stil des Fensters „Bücherziel“ (REQ-125) darstellen: Titel „Bibliothek“, X-Schaltfläche und Zurück-Pfeil zum Fenster „Regalbretter“; X schließt beide Fenster.
- Darin stehen die Gruppen „Wand“ und darunter „Regalbrett“ (**Auslegung**: Gruppennamen wie in REQ-147). Jede Gruppe zeigt ihre Einträge aus dem Katalog (REQ-147) untereinander, je links eine kleine Vorschau und rechts der Name:
  - „Wand“: „Helles Holz“. „Eigenes Bild“ wird hier nicht angeboten (**Auslegung**: Ein eigenes Bild gehört zu einer Bibliothek; die Gruppe wächst mit neuen Texturen).
  - „Regalbrett“: „Schlicht“, „Filigran“, „Ohne Halterung“ (REQ-153).
  - Die Kopfschrift (REQ-151) gehört nicht zum Standard-Aussehen.
- Das System muss je Gruppe die aktive Wahl mit einem Haken in der Farbrubrik „Primär“ markieren.
- Wenn der Nutzer einen Eintrag antippt, muss das System ihn sofort übernehmen und dauerhaft über die Repository-Schnittstelle (ADR-0002) speichern. Es gibt kein „Sichern“; Schließen behält die Wahl (wie REQ-125).
- Ohne gespeicherte Wahl sind „Helles Holz“ und „Schlicht“ aktiv.

**Wirkung**
- Jede neu angelegte Bibliothek muss beim Anlegen Wand und Regalbrett des Standard-Aussehens übernehmen. Das gilt für alle Wege: „Neue Bibliothek“ im Bibliotheksmenü (REQ-133), „+“ der Listenübersicht und neue Bibliotheken aus den Buchdetails (REQ-096, REQ-097) und die automatisch angelegte „Meine Bibliothek“ (REQ-131) (**Auslegung**).
- Bestehende Bibliotheken behalten ihr Aussehen, auch wenn sich das Standard-Aussehen ändert.
- Die Wahl unter „Bibliothek“ und die Wahl unter „Bücherziel“ (REQ-125) sind unabhängig voneinander.

## Akzeptanzkriterien

### AK-1 Zeile „Bibliothek“ zeigt das Standard-Aussehen
- **Gegeben** keine gespeicherte Wahl
- **Wenn** der Nutzer im Profil „Regalbretter“ antippt
- **Dann** zeigt die Zeile „Bibliothek“ rechts „Helles Holz · Schlicht ›“

### AK-2 Fenster „Bibliothek“
- **Gegeben** das Fenster „Regalbretter“ ist offen, keine gespeicherte Wahl
- **Wenn** der Nutzer „Bibliothek“ antippt
- **Dann** erscheint kein Hinweis „Diese Funktion ist noch nicht umgesetzt“, sondern das Fenster „Bibliothek“ mit Titel, X und Zurück-Pfeil
- **Und** es zeigt die Gruppe „Wand“ mit „Helles Holz“ (Haken) und darunter die Gruppe „Regalbrett“ mit „Schlicht“ (Haken), „Filigran“ und „Ohne Halterung“, je mit kleiner Vorschau links und Name rechts
- **Und** „Eigenes Bild“ ist nicht zu sehen

### AK-3 Antippen übernimmt sofort und dauerhaft
- **Gegeben** das Fenster „Bibliothek“ ist offen, „Schlicht“ ist aktiv
- **Wenn** der Nutzer „Filigran“ antippt
- **Dann** trägt „Filigran“ den Haken, „Schlicht“ nicht mehr
- **Und** nach Zurück zeigt die Zeile „Bibliothek“ „Helles Holz · Filigran ›“, auch nach einem Neustart

### AK-4 Neue Bibliotheken übernehmen den Standard, bestehende nicht
- **Gegeben** die Bibliothek „Zuhause“ mit „Schlicht“, im Profil wird danach „Filigran“ gewählt
- **Wenn** der Nutzer im Bibliotheksmenü „Neue Bibliothek“ anlegt
- **Dann** zeigt die neue Bibliothek „Helles Holz“ und „Filigran“
- **Und** „Zuhause“ zeigt weiterhin „Schlicht“

### AK-5 Automatisch angelegte erste Bibliothek
- **Gegeben** es gibt keine Bibliothek, im Profil ist „Filigran“ gewählt
- **Wenn** der Nutzer den Menüpunkt „Bibliothek“ antippt
- **Dann** zeigt „Meine Bibliothek“ „Helles Holz“ und „Filigran“

### AK-6 Unabhängig vom Bücherziel
- **Gegeben** „Bücherziel“ und „Bibliothek“ stehen auf „Schlicht“
- **Wenn** der Nutzer unter „Bibliothek“ „Filigran“ wählt
- **Dann** zeigt die Zeile „Bücherziel“ weiterhin „Schlicht ›“ und die Jahresziel-Kachel „Schlicht“

### AK-7 Schließen und Zurück
- **Gegeben** das Fenster „Bibliothek“ ist offen und der Nutzer hat „Filigran“ gewählt
- **Wenn** er den Zurück-Pfeil antippt, im zweiten Durchlauf X
- **Dann** ist zuerst das Fenster „Regalbretter“ zu sehen, im zweiten Durchlauf die Seite „Profil“
- **Und** „Filigran“ bleibt jeweils aktiv

## Abgrenzung (nicht Teil dieses REQ)

- Aussehen einer einzelnen Bibliothek ändern (REQ-147).
- Eigenes Bild als Standard-Wand, weitere Wände und Bretter (später, mit Texturen des CEO).

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071); Holzfarben unabhängig vom Farbdesign (REQ-124).

## Abhängigkeiten

- **REQ-125** (Fenster „Regalbretter“; angepasst), **REQ-147** (Katalog, Wände, Bretter), **REQ-131, REQ-133, REQ-096, REQ-097** (Anlegen von Bibliotheken), **REQ-132** (Speicherung pro Bibliothek), ADR-0002.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-02 | Erstellt aus dem Konzept „Bibliothek“ (B4-12) und dem Sprintplan Sprint 16 Teil C, Punkt 3. Aussehen nach CEO-Vorgabe vom 2026-12-01. Beauftragt (wörtlich): „starte bitte mit Teil C“. Auslegungen markiert (Zeilenwert „Wand · Regalbrett“, Gruppennamen, kein „Eigenes Bild“ im Profil, gilt für alle Wege zum Anlegen). Status „Abgestimmt“ | Anforderungsmanager |
| 2026-12-07 | Nacharbeit 0.16.1, Punkte 1 und 11: dritte Variante „Ohne Halterung“ (REQ-153); Kopfschrift (REQ-151) ausdrücklich nicht Teil des Standard-Aussehens. AK-2 angepasst. CEO (2026-12-07): „starte komplett mit der Umsetzung“. Status unverändert | Anforderungsmanager |
| 2026-12-09 | Mini-Änderung Sprint 17 (REQ-160): Beispielname „Klassisch“ → „Pergament“. Status unverändert | Anforderungsmanager |
