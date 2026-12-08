---
id: REQ-137
titel: Editor-Modus – Bücherauswahl mit Pillen, Suche und Haken, automatisches Platzieren mit Leuchtrahmen, Ziehen aus dem Fenster
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **Bücher aus meinem Bestand auswählen und mit einem Tipp ins Regal stellen oder direkt an ihren Platz ziehen**, damit **ich mein Regal schnell fülle und sofort sehe, was neu dazugekommen ist**.

Quelle: Konzept „Bibliothek“ (Projekt-Dokument `claude/konzept-bibliothek.md`), vom CEO am 2026-12-01 blockweise entschieden, Abschnitte B1-1, B4-1 (geändert 2026-12-01), B4-8, Block 5 Teil A („Bücherauswahl komplett, inklusive automatischem Platzieren mit Leuchtrahmen und Ziehen aus dem Fenster“); Sprintplan Teil A, Punkt 4. Beauftragt (wörtlich): „setze teil a bitte um“.

## Anforderung (Satzschablone)

**Öffnen und Aufbau**
- Das System muss die Bücherauswahl öffnen über das Plus der normalen Ansicht (REQ-133) und im Editor-Modus über „Bücher hinzufügen“ der Hand (REQ-134).
- Die Bücherauswahl ist ein Fenster von unten mit:
  - Titel „Hinzufügen zu ‚<Name>‘“, darunter „<n> in dieser Bibliothek“ (**Auslegung**, wie Prototyp), und „✕“,
  - Suchfeld; die Suche filtert nach Titel und Autor, ohne Groß-/Kleinschreibung (**Auslegung**),
  - Pillen „Bücher“, „Sagas“, „Autoren“, „Sammlungen“, „Nicht ausgestellt“; beim Öffnen ist „Bücher“ aktiv (**Auslegung**),
  - Anzahl der angezeigten Bücher, Sortierknopf „A–Z“/„Genre“ (nur bei „Bücher“ und „Nicht ausgestellt“, **Auslegung**) und „Alle drin“,
  - Schalter „Bücher ausblenden, die schon in dieser Bibliothek sind“,
  - Liste der Bücher mit Cover, Titel, Autor, Kennzeichnung und Haken,
  - Fußzeile mit Anzahl der Änderungen („1 Änderung“, „<n> Änderungen“, ohne Änderung „Noch keine Änderungen“, **Auslegung**) und „Hinzufügen“; „Hinzufügen“ ist ohne Änderung nicht bedienbar.
- Gruppierung der Liste (**Auslegung**, wie Prototyp):
  - „Bücher“: A–Z nach Titel bzw. bei „Genre“ nach Genre gruppiert, innerhalb A–Z.
  - „Sagas“: je Saga eine Gruppe (A–Z), darin nach Bandnummer (REQ-112); Bücher ohne Saga zuletzt unter „Einzelbände“.
  - „Autoren“: je Autor eine Gruppe, nach Nachname A–Z. Seit REQ-156 zählt das Feld „Nachname“, dann „Vorname“. Die Gruppenüberschrift zeigt den Namen im Format aus Profil › „Autorennamen“.
  - „Sammlungen“: zuerst die Sammlungen mit Anzahl; Antippen zeigt deren Bücher, „‹ Sammlungen“ führt zurück.
  - „Nicht ausgestellt“: nur Bücher, die in der Liste, aber nicht im Regal stehen (REQ-132).
  - Gruppen zeigen eine Überschrift mit Anzahl. Findet die Suche nichts, steht „Keine Bücher gefunden“.
- Kennzeichnung je Buch: „In dieser Bibliothek“, wenn es ausgestellt ist, „Nicht ausgestellt“, wenn es nur in der Liste steht, sonst keine.
- Haken: Bücher der Liste haben beim Öffnen einen Haken. Antippen eines Buches oder seines Hakens schaltet den Haken um. „Alle drin“ setzt bei allen gerade angezeigten Büchern den Haken (**Auslegung**). „Alle drin“ ist ein Umschalter „Alle drin“ / „Alle raus“ (REQ-152).
- „✕“, Antippen außerhalb des Fensters oder die Android-Zurück-Taste schließen das Fenster und verwerfen die Haken-Änderungen dieses Fensters (**Auslegung**).

**„Hinzufügen“**
- „Hinzufügen“ muss alle Haken-Änderungen in den Entwurf übernehmen (REQ-134) und das Fenster schließen:
  - Neu angehakte Bücher kommen in die Liste und werden automatisch platziert (unten).
  - Bücher, deren Haken entfernt wurde, verlassen Liste und Regal (REQ-132).

**Automatisches Platzieren**
- Das System muss jedes neu angehakte Buch mit Rücken vorn auf das unterste nicht gesperrte Brett stellen (REQ-144), an den rechtesten freien Platz, an dem es nach den Platzregeln (REQ-136) passt: bündig am rechten Brettende bzw. bündig links neben dem nächsten Buch (**Auslegung**).
- Mehrere neue Bücher reihen sich in der Reihenfolge, in der sie angehakt wurden, von rechts nach links (**Auslegung**).
- Passt ein Buch nicht mehr auf das unterste nicht gesperrte Brett oder sind alle Bretter gesperrt, muss das System unter dem untersten Brett ein neues Brett anlegen und das Buch dort ganz rechts platzieren; weitere folgen links daneben.
- Ist ein Buch mit Rücken vorn höher als die Höhengrenze (REQ-136), muss das System es in die Liste aufnehmen, aber nicht ausstellen, und den Hinweis „Regalabstand für dieses Buch zu gering“ zeigen (bei mehreren nur einmal, **Auslegung**). Ein neues Brett wird dafür nicht angelegt.
- Danach muss das Regal zu den neu platzierten Büchern scrollen.

**Leuchtrahmen**
- Neu platzierte Bücher müssen einen goldenen, pulsierenden Leuchtrahmen haben, bis sie angetippt werden oder „Fertig“ gedrückt wird. Die Farbe kommt aus einer zentralen Farbrolle „Leuchtrahmen“ (Wert auf Zuruf änderbar, kein AK).

**Ziehen aus dem Fenster**
- Hält der Nutzer ein Buch in der Liste gedrückt (Haltedauer wie REQ-135), muss das Fenster verschwinden und das Buch mit Rücken vorn unter dem Finger liegen. Es lässt sich ins Regal ziehen wie in REQ-135 (Zielrahmen, Ausweichen, Auto-Scroll, Hinweise nach REQ-136).
- Beim Loslassen mit Rahmen kommt das Buch in die Liste (falls noch nicht drin) und steht am Zielplatz, ohne Leuchtrahmen (**Auslegung**: selbst platziert). Ohne Rahmen wird es nicht ausgestellt und nicht neu in die Liste aufgenommen.
- Nach dem Loslassen erscheint das Fenster wieder mit den bisherigen Haken-Änderungen; ein hineingezogenes Buch hat jetzt einen Haken und die Kennzeichnung „In dieser Bibliothek“ (**Auslegung**).
- Ist das Buch in dieser Bibliothek schon ausgestellt, wird es nicht gegriffen; das System zeigt „Dieses Buch steht schon in dieser Bibliothek“ (B4-8). Ein „nicht ausgestelltes“ Buch lässt sich ziehen.

## Akzeptanzkriterien

### AK-1 Aufbau des Fensters
- **Gegeben** die Bibliothek „Zuhause“ mit „Alpha“ (ausgestellt) und „Beta“ (nicht ausgestellt), gespeichert ist außerdem „Gamma“
- **Wenn** der Nutzer in der normalen Ansicht das Plus antippt
- **Dann** erscheint das Fenster „Hinzufügen zu ‚Zuhause‘“ mit „2 in dieser Bibliothek“, Suchfeld, den fünf Pillen („Bücher“ aktiv), „3 Bücher“, „A–Z“, „Alle drin“, dem Schalter und „Noch keine Änderungen“
- **Und** die Liste zeigt „Alpha“ (Haken, „In dieser Bibliothek“), „Beta“ (Haken, „Nicht ausgestellt“), „Gamma“ (ohne Haken, ohne Kennzeichnung)
- **Und** „Hinzufügen“ ist nicht bedienbar

### AK-2 Suche, Pillen und Schalter
- **Gegeben** das Fenster aus AK-1, „Gamma“ ist von „Rebecca Yarros“ und Band 1 der Saga „The Empyrean“
- **Wenn** der Nutzer „yarros“ sucht
- **Dann** steht nur „Gamma“ in der Liste
- **Und** nach Leeren der Suche zeigt „Sagas“ die Gruppe „The Empyrean“ mit „Gamma“ und „Einzelbände“ mit „Alpha“ und „Beta“, „Autoren“ eine Gruppe je Autor, „Nicht ausgestellt“ nur „Beta“
- **Und** mit eingeschaltetem Schalter zeigt „Bücher“ nur „Gamma“

### AK-3 Haken und „Alle drin“
- **Gegeben** das Fenster aus AK-1
- **Wenn** der Nutzer „Gamma“ antippt
- **Dann** hat „Gamma“ einen Haken und die Fußzeile zeigt „1 Änderung“, „Hinzufügen“ ist bedienbar
- **Und wenn** er „Gamma“ erneut antippt, steht wieder „Noch keine Änderungen“
- **Und wenn** er „Alle drin“ antippt, haben alle drei Bücher einen Haken

### AK-4 Automatisch platziert, ganz rechts auf dem untersten Brett
- **Gegeben** Brettbreite 64,4 cm, zwei Bretter, auf Brett 2 (unterstes) steht nur „Alpha“ bei 0,0–3,0 cm; „Gamma“ (Dicke 4,0) und „Delta“ (Dicke 2,0) sind nicht in der Liste
- **Wenn** der Nutzer erst „Gamma“, dann „Delta“ anhakt und „Hinzufügen“ antippt
- **Dann** schließt das Fenster, „Gamma“ steht mit Rücken vorn bei 60,4–64,4 cm und „Delta“ bei 58,4–60,4 cm auf Brett 2
- **Und** beide stehen in der Liste, der Kopf zeigt die neue Anzahl
- **Und** das Regal ist zu den beiden gescrollt

### AK-5 Unterstes Brett voll: neues Brett
- **Gegeben** auf dem untersten Brett ist nur noch 1,0 cm frei, „Gamma“ (Dicke 4,0) ist nicht in der Liste
- **Wenn** der Nutzer „Gamma“ anhakt und „Hinzufügen“ antippt
- **Dann** gibt es ein Brett mehr, „Gamma“ steht darauf ganz rechts

### AK-6 Zu hohes Buch: nicht ausgestellt mit Hinweis
- **Gegeben** Brettabstand 30 cm, „Riese“ ist 28,0 cm hoch und nicht in der Liste
- **Wenn** der Nutzer „Riese“ anhakt und „Hinzufügen“ antippt
- **Dann** erscheint „Regalabstand für dieses Buch zu gering“
- **Und** „Riese“ steht in der Liste, aber nicht im Regal (Kennzeichnung „Nicht ausgestellt“), es wurde kein Brett angelegt

### AK-7 Leuchtrahmen
- **Gegeben** „Gamma“ und „Delta“ wurden aus AK-4 automatisch platziert
- **Wenn** das Regal angezeigt wird
- **Dann** haben beide einen goldenen, pulsierenden Leuchtrahmen
- **Und** nach Antippen von „Gamma“ hat nur noch „Delta“ ihn
- **Und** nach „Fertig“ hat kein Buch mehr einen Leuchtrahmen

### AK-8 Haken entfernen
- **Gegeben** „Alpha“ ist ausgestellt
- **Wenn** der Nutzer in der Bücherauswahl den Haken bei „Alpha“ entfernt und „Hinzufügen“ antippt
- **Dann** ist „Alpha“ weder im Regal noch in der Liste
- **Und** nach „Fertig“ gilt das auch nach einem Neustart

### AK-9 Schließen ohne „Hinzufügen“
- **Gegeben** in der Bücherauswahl wurden „Gamma“ angehakt und „Alpha“ abgehakt
- **Wenn** der Nutzer „✕“ antippt
- **Dann** schließt das Fenster, Liste und Regal sind unverändert

### AK-10 Ziehen aus dem Fenster
- **Gegeben** die Bücherauswahl ist offen, „Gamma“ ist nicht in der Liste, Brett 1 ist leer
- **Wenn** der Nutzer „Gamma“ in der Liste gedrückt hält, auf Brett 1 zieht und mit Rahmen loslässt
- **Dann** war das Fenster während des Ziehens verschwunden und „Gamma“ lag mit Rücken vorn unter dem Finger
- **Und** „Gamma“ steht am Zielplatz auf Brett 1 ohne Leuchtrahmen und ist in der Liste
- **Und** das Fenster erscheint wieder, „Gamma“ hat einen Haken und „In dieser Bibliothek“

### AK-11 Bereits ausgestellt / nicht ausgestellt
- **Gegeben** „Alpha“ ist ausgestellt, „Beta“ ist nicht ausgestellt
- **Wenn** der Nutzer „Alpha“ im Fenster gedrückt hält
- **Dann** erscheint „Dieses Buch steht schon in dieser Bibliothek“ und es wird nichts gegriffen
- **Und** „Beta“ lässt sich gedrückt halten und ins Regal ziehen; danach ist es ausgestellt

## Abgrenzung (nicht Teil dieses REQ)

- Sperren von Brettern (REQ-144); deren Wirkung auf das automatische Platzieren steht oben, AK dazu in REQ-144.
- Weitere Filter und Sortierungen (erweiterbar, später).

## Qualitätsanforderungen

- Das automatische Platzieren muss als reine Logik ohne Oberfläche testbar sein (Konzept, Architektur-Leitplanken).
- Filter und Sortierungen sind austauschbare Bausteine (Konzept, Architektur-Leitplanken; kein AK).

## Abhängigkeiten

- **REQ-132** (Liste und Regal), **REQ-134** (Entwurf, „Fertig“), **REQ-135** (Ziehen), **REQ-136** (Platzregeln, Hinweise), **REQ-131** (Darstellung).
- **REQ-095, REQ-112** (Sagas, Sammlungen, Bandnummer), **REQ-010** (Cover-Platzhalter).

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-01 | Erstellt aus dem Konzept „Bibliothek“ (B1-1, B4-1 geändert 2026-12-01, B4-8, Block 5 Teil A), das der CEO am 2026-12-01 blockweise entschieden hat. Beauftragt (wörtlich): „setze teil a bitte um“. Auslegungen markiert (Untertitel, Suche, Start-Pille, Sortierknopf, Texte der Fußzeile, Gruppierung, „Alle drin“, Verwerfen beim Schließen, rechtester freier Platz, Reihenfolge, Hinweis einmal, kein Leuchtrahmen beim Ziehen, Fenster erscheint wieder). Konzept-Auslegungen „neues Brett“ und „zu hoch → nicht ausgestellt“ übernommen. Status „Abgestimmt“ | Anforderungsmanager |
| 2026-12-01 | Anpassung für Teil B (Auftrag „starte mit teil B“): „unterstes Brett“ → „unterstes nicht gesperrtes Brett“ (REQ-144), Teil-A-Klammer und Abgrenzung angepasst. AKs unverändert. Status unverändert | Anforderungsmanager |
| 2026-12-07 | Nacharbeit 0.16.1, Punkte 10 und 12: „Alle drin“ wird Umschalter „Alle drin“/„Alle raus“ (REQ-152); Gruppierung „Autoren“ nach dem Feld „Nachname“ (REQ-156). AKs unverändert. CEO (2026-12-07): „starte komplett mit der Umsetzung“. Status unverändert | Anforderungsmanager |
