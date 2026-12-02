---
id: REQ-144
titel: Editor-Modus – Bretter komplett: einfügen, sperren, benennen, mit ↑ ↓ verschieben, „+ Brett hinzufügen“, „− Leere entfernen“
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **mein Regal Brett für Brett ordnen, Bretter benennen und fertige Bretter sperren**, damit **ich mein Regal in Bereiche gliedern kann und Fertiges nicht versehentlich verändere**.

Quelle: Konzept „Bibliothek“ (Projekt-Dokument `claude/konzept-bibliothek.md`), vom CEO am 2026-12-01 blockweise entschieden, Abschnitte B1-4, B4-7, B4-8, Block 5 Teil B; Sprintplan Sprint 16 Teil B, Punkt 4. Beauftragt (wörtlich): „starte mit teil B“.

## Anforderung (Satzschablone)

**Pro Brett (Werkzeug „Bretter“, REQ-139)**
- Das System muss im Werkzeug „Bretter“ an jedem Brett anbieten: „Brett einfügen“, „Sperren“ bzw. „Entsperren“, „Benennen“, „↑“, „↓“ und „Brett entfernen“ (REQ-139).
- „Brett einfügen“ legt direkt unter diesem Brett ein neues leeres Brett an. Die Bretter darunter rücken mit ihren Büchern um einen Brettabstand nach unten (**Auslegung**).
- „↑“ tauscht das Brett mit dem Brett darüber, „↓“ mit dem darunter. Die Bücher wandern mit ihrem Brett und behalten ihre Positionen auf dem Brett. Beim obersten Brett ist „↑“ nicht bedienbar, beim untersten „↓“. Das Header-Brett ist nie beteiligt (**Auslegung**).
- „Benennen“ macht den Namen des Bretts zu einem Eingabefeld. Enter oder ein Tipp daneben übernimmt ihn. Ein leerer Name entfernt den Namen (**Auslegung**: Der Brettname ist freiwillig).
- Der Name muss am Brett zu sehen sein, im Editor-Modus und in der normalen Ansicht (**Auslegung**).

**Untere Leiste des Werkzeugs „Bretter“**
- Das System muss unten im Werkzeug „Bretter“ „+ Brett hinzufügen“ und „− Leere entfernen“ zeigen, zusätzlich zum Regler „Brettabstand“ (REQ-139).
- „+ Brett hinzufügen“ wirkt wie das „+“-Brett (REQ-139): Es legt unter dem untersten Brett ein neues leeres Brett an.
- „− Leere entfernen“ entfernt alle Bretter ohne Bücher, die nicht gesperrt sind. Mindestens ein Brett bleibt. Sind alle Bretter leer und nicht gesperrt, bleibt das oberste stehen (**Auslegung**). Gibt es kein entfernbares leeres Brett, ist „− Leere entfernen“ nicht bedienbar (**Auslegung**).

**Gesperrtes Brett**
- Ein gesperrtes Brett muss im Editor-Modus gekennzeichnet sein, zum Beispiel mit einem Schloss-Symbol (**Auslegung**). In der normalen Ansicht hat die Sperre keine sichtbare Wirkung.
- Auf einem gesperrten Brett darf nichts abgelegt werden, weder durch Ziehen (REQ-135, REQ-137, REQ-141) noch durch automatisches Platzieren. Liegt der Zielpunkt im Fach eines gesperrten Bretts, zeigt das System keinen Rahmen. Beim Loslassen erscheint „Dieses Brett ist gesperrt“ und das Buch kehrt zurück.
- Auf einem gesperrten Brett darf nichts verschoben oder entfernt werden. Seine Bücher lassen sich auswählen, aber nicht greifen. Lage, Maße, Reihenfolge im Stapel und „Aus der Bibliothek entfernen“ zeigen beim Versuch „Dieses Brett ist gesperrt“ und ändern nichts (**Auslegung**: Auch das Lineal würde Nachbarn verschieben).
- Ein gesperrtes Brett bietet weder „Brett entfernen“ noch „↑“ / „↓“ an. „− Leere entfernen“ lässt es stehen.
- Ein gesperrtes Brett weicht nicht aus: „↑“ oder „↓“ eines anderen Bretts, das mit ihm tauschen würde, zeigt „Dieses Brett ist gesperrt“ und ändert nichts. „Brett einfügen“ und „Brett entfernen“ an anderen Brettern verschieben es mit, seine Reihenfolge zu den anderen Brettern bleibt erhalten (**Auslegung**).
- Der Brettabstand gilt auch für gesperrte Bretter (**Auslegung**).
- Bücher eines gesperrten Bretts lassen sich außerhalb des Editor-Modus (Buchdetails, REQ-097, REQ-098) und in der Bücherauswahl (Haken entfernen, REQ-137) weiter aus der Liste nehmen. Sie verschwinden dann auch vom Brett (**Auslegung**: Die Liste geht vor, REQ-132).
- **Automatisches Platzieren (REQ-137):** Neue Bücher kommen auf das unterste nicht gesperrte Brett. Ist es voll oder sind alle Bretter gesperrt, legt das System unter dem untersten Brett ein neues, nicht gesperrtes Brett an.
- „Dieses Brett ist gesperrt“ hat Vorrang vor allen Hinweisen aus REQ-136 und REQ-140 (**Auslegung**).

**Speichern**
- Alle Änderungen an Brettern (Reihenfolge, Name, gesperrt) sind Teil des Entwurfs und werden mit „Fertig“ gespeichert (REQ-134, REQ-132).

## Akzeptanzkriterien

### AK-1 Brett einfügen
- **Gegeben** drei Bretter, auf Brett 3 steht „Gamma“
- **Wenn** der Nutzer im Werkzeug „Bretter“ bei Brett 2 „Brett einfügen“ antippt
- **Dann** gibt es vier Bretter, Brett 3 ist leer und „Gamma“ steht auf Brett 4 an seiner bisherigen waagerechten Position

### AK-2 Brett mit ↑ ↓ verschieben
- **Gegeben** drei Bretter, auf Brett 1 steht „Beta“ bei 5,0 cm, auf Brett 2 „Alpha“ bei 20,0 cm
- **Wenn** der Nutzer bei Brett 2 „↑“ antippt und „Fertig“ antippt
- **Dann** steht „Alpha“ bei 20,0 cm auf Brett 1 und „Beta“ bei 5,0 cm auf Brett 2, auch nach einem Neustart
- **Und** bei Brett 1 ist „↑“ nicht bedienbar, bei Brett 3 „↓“

### AK-3 Brett benennen
- **Gegeben** Brett 1 hat keinen Namen
- **Wenn** der Nutzer bei Brett 1 „Benennen“ antippt, „Fantasy“ eingibt, Enter drückt und „Fertig“ antippt
- **Dann** ist am Brett 1 „Fantasy“ zu sehen, in der normalen Ansicht und nach einem Neustart
- **Und** nach erneutem „Benennen“ mit leerem Feld hat Brett 1 keinen Namen mehr

### AK-4 Gesperrtes Brett: nichts ablegen
- **Gegeben** Brett 1 ist gesperrt, „Alpha“ auf Brett 2 ist gegriffen
- **Wenn** der Nutzer den Zielpunkt über eine freie Stelle von Brett 1 hält und loslässt
- **Dann** war kein Rahmen zu sehen, es erscheint „Dieses Brett ist gesperrt“ und „Alpha“ steht wieder auf Brett 2
- **Und** Brett 1 ist im Editor-Modus als gesperrt gekennzeichnet

### AK-5 Gesperrtes Brett: nichts verschieben oder entfernen
- **Gegeben** Brett 1 ist gesperrt, darauf steht „Beta“
- **Wenn** der Nutzer „Beta“ auswählt und zu greifen versucht
- **Dann** erscheint „Dieses Brett ist gesperrt“ und „Beta“ bleibt an seinem Platz
- **Und** „Cover vorn“ und „Aus der Bibliothek entfernen“ zeigen bei „Beta“ ebenfalls „Dieses Brett ist gesperrt“ und ändern nichts
- **Und** Brett 1 bietet weder „Brett entfernen“ noch „↑“ / „↓“ an

### AK-6 Gesperrtes Brett weicht nicht aus
- **Gegeben** drei Bretter, Brett 1 ist gesperrt
- **Wenn** der Nutzer bei Brett 2 „↑“ antippt
- **Dann** erscheint „Dieses Brett ist gesperrt“ und die Reihenfolge der Bretter bleibt

### AK-7 Entsperren
- **Gegeben** Brett 1 ist gesperrt
- **Wenn** der Nutzer bei Brett 1 „Entsperren“ antippt
- **Dann** ist die Kennzeichnung weg und Bücher lassen sich wieder auf Brett 1 ablegen und von dort greifen

### AK-8 Automatisches Platzieren überspringt gesperrte Bretter
- **Gegeben** zwei Bretter, Brett 2 ist gesperrt, Brett 1 ist leer, „Gamma“ (Dicke 4,0) ist nicht in der Liste
- **Wenn** der Nutzer „Gamma“ in der Bücherauswahl anhakt und „Hinzufügen“ antippt
- **Dann** steht „Gamma“ mit Rücken vorn bei 60,4–64,4 cm auf Brett 1
- **Und** sind beide Bretter gesperrt, gibt es danach ein drittes, nicht gesperrtes Brett mit „Gamma“ ganz rechts

### AK-9 „+ Brett hinzufügen“ und „− Leere entfernen“
- **Gegeben** vier Bretter, Brett 2 und Brett 4 sind leer, Brett 4 ist gesperrt
- **Wenn** der Nutzer „− Leere entfernen“ antippt
- **Dann** gibt es drei Bretter, das leere gesperrte Brett ist noch da
- **Und** „+ Brett hinzufügen“ legt danach unter dem untersten Brett ein neues leeres Brett an
- **Und** in einer Bibliothek mit drei leeren, nicht gesperrten Brettern bleibt nach „− Leere entfernen“ genau ein Brett

## Abgrenzung (nicht Teil dieses REQ)

- Aussehen der Bretter und Wand (Teil C).
- Verschieben von Brettern per Ziehen (nicht beauftragt).

## Qualitätsanforderungen

- Die Brett-Operationen und die Wirkung von „gesperrt“ müssen als reine Logik ohne Oberfläche testbar sein.
- Die Knöpfe pro Brett müssen auf einen einzelnen Tipp zuverlässig reagieren (Risiko „Touch“; Prüfung durch den CEO in der APK, kein AK).

## Abhängigkeiten

- **REQ-139** (Werkzeug „Bretter“, „+“-Brett, Brett entfernen, Regler), **REQ-132** (Felder Name, gesperrt), **REQ-134** (Entwurf), **REQ-135, REQ-137, REQ-138, REQ-140, REQ-141, REQ-142, REQ-143.**
- Icons nach B4-14: Schloss und Pfeile im Stil der CEO-Icons, keine Icon-Bibliothek.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-01 | Erstellt aus dem Konzept „Bibliothek“ (B1-4, B4-7, B4-8, Block 5 Teil B), das der CEO am 2026-12-01 blockweise abgestimmt hat. Beauftragt (wörtlich): „starte mit teil B“. Auslegungen markiert (Einfügen unter dem Brett, ↑/↓ an den Enden nicht bedienbar, leerer Name entfernt den Namen, Name in beiden Ansichten, Verhalten von „− Leere entfernen“, Schloss-Kennzeichnung, Sperre umfasst Lage, Maße, Stapel und Entfernen im Editor, „weicht nicht aus“ = kein Tauschen bei ↑/↓, Brettabstand gilt auch gesperrt, Liste geht vor, Vorrang des Hinweises). Status „Abgestimmt“ | Anforderungsmanager |
