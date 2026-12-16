---
id: REQ-162
titel: Sammelbibliothek „Alle Bücher“ – enthält automatisch alle Bücher, neue Bücher unten rechts mit kurzem Leuchten, bearbeitbar, nicht löschbar
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **eine Bibliothek haben, in der automatisch alle meine Bücher stehen**, damit **ich meinen ganzen Bestand als Regal sehe, ohne jedes Buch selbst einräumen zu müssen**.

Quelle: CEO-Feedback zu 0.17.2 (Projekt-Dokument `claude/feedback-0.17.2.md`, Punkt 4), alle Punkte vom CEO im Chat entschieden; Umsetzung am 2026-12-16 freigegeben. Vorgaben: Sammelbibliothek „Alle Bücher“ enthält automatisch alle Bücher, auch den Bestand. Neue Bücher landen wie bisher unten rechts auf dem untersten Brett und leuchten kurz, mit Rücken nach vorn (danach frei änderbar). Wie jede Bibliothek bearbeitbar (umsortieren, Aussehen, Bücher herausnehmen – auch alle –, umbenennen). Einzige Bibliothek, die nicht gelöscht werden kann; bleibt auch leer bestehen. Herausgenommene Bücher bleiben draußen; neue Bücher kommen weiter automatisch hinein, auch nach Umbenennen. Einräumen des Bestands, Namensgleichheit und gelöschte Bücher legt der Anforderungsmanager als Auslegung fest.

## Anforderung (Satzschablone)

**Anlegen**
- Das System muss genau eine Sammelbibliothek führen. Sie ist eine Bibliothek wie jede andere (Liste und Regal, REQ-132), mit dem Anfangsnamen „Alle Bücher“.
- Das System muss die Sammelbibliothek beim ersten Start nach dem Update bzw. nach der Neuinstallation anlegen, unabhängig davon, ob der Reiter „Bibliothek“ geöffnet wird (**Auslegung**).
- Die Sammelbibliothek wird über eine interne Kennzeichnung erkannt, nicht über ihren Namen (**Auslegung**). Umbenennen ändert daher nichts an ihrem Verhalten.
- **Vorhandene Bibliothek „Alle Bücher“ wird übernommen** (**Auslegung** Scrum Master 2026-12-16, Anlass: der CEO hat bereits eine selbst angelegte Bibliothek „Alle Bücher“ mit 33 Büchern; ein Duplikat soll vermieden werden):
  - Gibt es beim ersten Start nach dem Update genau eine Bibliothek mit dem Namen „Alle Bücher“, muss das System **diese** zur Sammelbibliothek machen (sie erhält die interne Kennzeichnung). Gibt es mehrere gleichnamige, nimmt das System die älteste (zuerst angelegte; **Auslegung**). Der Namensvergleich erfolgt exakt nach dem gespeicherten Namen (**Auslegung**).
  - Name, Anordnung, Bretter (inkl. Namen und „gesperrt“), Aussehen, Brettabstand, Lagen, Stapel, fixierte und „nicht ausgestellte“ Bücher der übernommenen Bibliothek bleiben unverändert.
  - Alle gespeicherten Bücher, die noch nicht in ihrer Liste stehen, muss das System nach den Regeln für neue Bücher (unten, „Neue Bücher“) ergänzen: mit Rücken vorn auf dem untersten nicht gesperrten Brett am rechtesten freien Platz, bei Bedarf auf neuen Brettern darunter, zu hohe Bücher „nicht ausgestellt“, ohne Hinweis. Reihenfolge der Ergänzung nach Eintragungsdatum (REQ-041), älteste zuerst, nach REQ-137 von rechts nach links gereiht (**Auslegung**). Die ergänzten Bücher zeigen beim nächsten Anzeigen kurz den Leuchtrahmen wie neue Bücher.
  - Das Ergebnis wird sofort dauerhaft gespeichert. Weitere gleichnamige Bibliotheken bleiben normale Bibliotheken.
  - Gibt es keine Bibliothek „Alle Bücher“, legt das System die Sammelbibliothek neu an (unten, „Bestand beim Anlegen einräumen“).
- Eine neu angelegte Sammelbibliothek übernimmt beim Anlegen Wand und Regalbrett des Standard-Aussehens (REQ-148) und den Standard-Brettabstand 30 cm (REQ-131).

**Bestand beim Anlegen einräumen** (**Auslegung**, aus den bestehenden Regeln REQ-137 und REQ-145; nur wenn keine Bibliothek „Alle Bücher“ übernommen wird)
- Beim Neuanlegen muss das System alle gespeicherten Bücher in die Liste der Sammelbibliothek aufnehmen.
- Das System muss sie mit Rücken vorn ausstellen, jedes direkt auf dem Brett, von links lückenlos (Berühren nach REQ-136), beginnend auf dem obersten Brett und auf den folgenden Brettern nach unten fortgesetzt (Leserichtung wie REQ-145).
- Reihenfolge: nach Eintragungsdatum (REQ-041), älteste zuerst; bei gleichem Datum Titel A–Z ohne Groß-/Kleinschreibung. So stehen die neuesten Bücher unten rechts, wo auch künftige neue Bücher landen.
- Abweichend von REQ-145 legt das System so viele Bretter an, wie nötig sind; es sind mindestens zwei Bretter (REQ-131).
- Ein Buch, das mit Rücken vorn höher ist als die Höhengrenze (REQ-136), wird übersprungen: Es steht in der Liste, ist aber „nicht ausgestellt“ (REQ-132). Beim Anlegen erscheint dazu kein Hinweis und kein Leuchtrahmen.
- Das Ergebnis wird sofort dauerhaft gespeichert (kein Entwurf, kein „Fertig“ nötig).
- Gibt es keine Bücher, ist die Sammelbibliothek leer mit zwei Brettern.

**Neue Bücher**
- Wenn ein neues Buch angelegt wird (alle Wege: Barcode, „Online suchen“, „Manueller Eintrag“; REQ-029 ff.), muss das System es in die Liste der Sammelbibliothek aufnehmen und nach den Regeln des automatischen Platzierens aus REQ-137 ausstellen: mit Rücken vorn auf dem untersten nicht gesperrten Brett am rechtesten freien Platz; passt es nicht, auf einem neu angelegten Brett darunter ganz rechts; ist es zu hoch, steht es in der Liste, aber „nicht ausgestellt“.
- **Auslegung:** Dabei erscheint kein Hinweis (das Anlegen geschieht außerhalb des Regals). Die Aufnahme wird sofort dauerhaft gespeichert.
- Das gilt auch, nachdem die Sammelbibliothek umbenannt wurde oder leer ist.
- Das neue Buch muss beim nächsten Anzeigen des Regals der Sammelbibliothek kurz den Leuchtrahmen (REQ-137) zeigen. **Auslegung:** „kurz“ = etwa 3 Sekunden (zentraler Standardwert, auf Zuruf änderbar) oder bis zum Antippen; das Regal zeigt dabei den Bereich mit dem neuen Buch. Kamen seit dem letzten Anzeigen mehrere Bücher hinzu, leuchten alle; gezeigt wird der Bereich des zuletzt angelegten. Danach leuchtet es nicht mehr, auch nicht nach einem Neustart.
- Lage und Platz eines neuen Buches sind danach wie bei jedem Buch im Editor-Modus frei änderbar.
- In andere Bibliotheken kommt ein neues Buch nicht automatisch.

**Bearbeiten wie jede Bibliothek**
- Die Sammelbibliothek muss sich wie jede Bibliothek bearbeiten lassen: Editor-Modus mit Umsortieren, Einräumen, Aussehen, Brettern (REQ-134 bis REQ-147), Umbenennen (REQ-133, REQ-098), Bücher hinzufügen und herausnehmen auf allen Wegen (REQ-097, REQ-098, REQ-137, REQ-138), auch alle Bücher auf einmal („Alle raus“, REQ-152).
- Sie erscheint wie jede Bibliothek im Bibliotheksmenü (A–Z, REQ-133), in der Listenübersicht „Bibliotheken“ (REQ-097) und in den Buchdetails (REQ-095).

**Herausgenommene Bücher bleiben draußen**
- Hat der Nutzer ein Buch aus der Sammelbibliothek herausgenommen, darf das System es nicht von selbst wieder aufnehmen, auch nicht nach Änderungen am Buch oder nach einem Neustart. Der Nutzer kann es jederzeit selbst wieder hinzufügen.
- Gelöschte Bücher verschwinden wie aus jeder Bibliothek (REQ-127, REQ-132).

**Nicht löschbar**
- Das System darf für die Sammelbibliothek keine Möglichkeit zum Löschen anbieten: Im Blatt „Liste bearbeiten“ (Stift, REQ-098) fehlt „Liste löschen“ (**Auslegung**: der Eintrag fehlt, statt gesperrt angezeigt zu werden). Alle anderen Bibliotheken bleiben löschbar.
- Die Sammelbibliothek bleibt auch ohne Bücher bestehen.

**Zuletzt gewählte Bibliothek**
- Bei einer Neuinstallation zeigt der Reiter „Bibliothek“ beim ersten Öffnen die Sammelbibliothek; eine „Meine Bibliothek“ (REQ-131) wird nicht mehr angelegt (**Auslegung**: es gibt immer schon eine Bibliothek). Bestehende Installationen zeigen weiter die zuletzt gewählte Bibliothek (REQ-131).

## Akzeptanzkriterien

<!-- Bildschirmbreite 412 dp → Brettbreite 64,4 cm, Brettabstand 30 cm (Höhengrenze 27,0 cm). Positionen in cm vom linken Brettende. -->

### AK-1 Anlegen mit dem Bestand
- **Gegeben** eine bestehende Installation mit den Büchern „Alt“ (eingetragen 2026-01-01, Dicke 3,0), „Mittel“ (2026-02-01, Dicke 2,0) und „Neu“ (2026-03-01, Dicke 4,0), alle 22,0 cm hoch, und der Bibliothek „Zuhause“
- **Wenn** die App nach dem Update startet und der Nutzer im Bibliotheksmenü „Alle Bücher“ wählt
- **Dann** stehen auf Brett 1 mit Rücken vorn „Alt“ bei 0,0–3,0, „Mittel“ bei 3,0–5,0 und „Neu“ bei 5,0–9,0, Brett 2 ist leer
- **Und** der Kopf zeigt „3 Bücher“, „Zuhause“ ist unverändert
- **Und** nach einem Neustart ist der Stand gleich

### AK-2 Großer Bestand: zusätzliche Bretter, zu hohe Bücher nicht ausgestellt
- **Gegeben** 50 Bücher (je 15,0 × 22,0 × 3,0) und „Riese“ (Höhe 28,0), keine Sammelbibliothek
- **Wenn** die App startet
- **Dann** stehen 21 Bücher auf Brett 1, 21 auf Brett 2 und 8 auf dem neu angelegten Brett 3, in Reihenfolge des Eintragungsdatums
- **Und** „Riese“ steht in der Liste, ist aber „nicht ausgestellt“; es erscheint kein Hinweis

### AK-3 Neues Buch unten rechts mit kurzem Leuchten
- **Gegeben** die Sammelbibliothek aus AK-1, eine andere Bibliothek ist gewählt
- **Wenn** der Nutzer über „Manueller Eintrag“ das Buch „Frisch“ (Dicke 2,0) anlegt und danach die Sammelbibliothek öffnet
- **Dann** steht „Frisch“ mit Rücken vorn bei 62,4–64,4 cm auf Brett 2 und zeigt den Leuchtrahmen
- **Und** nach etwa 3 Sekunden leuchtet es nicht mehr, auch nicht beim nächsten Öffnen
- **Und** in „Zuhause“ ist „Frisch“ nicht

### AK-4 Neues Buch nach Umbenennen und bei vollem Brett
- **Gegeben** die Sammelbibliothek heißt nach Umbenennen „Mein Bestand“, auf dem untersten Brett ist nur noch 1,0 cm frei
- **Wenn** der Nutzer das Buch „Frisch“ (Dicke 2,0) anlegt
- **Dann** steht „Frisch“ in „Mein Bestand“ ganz rechts auf einem neuen untersten Brett

### AK-5 Herausgenommene Bücher bleiben draußen
- **Gegeben** der Nutzer hat „Alt“ über „Aus der Bibliothek entfernen“ (REQ-138) aus der Sammelbibliothek genommen und „Fertig“ gewählt
- **Wenn** er den Titel von „Alt“ ändert, die App neu startet und danach „Frisch“ anlegt
- **Dann** ist „Alt“ nicht in der Sammelbibliothek, „Frisch“ ist darin
- **Und** über die Bücherauswahl (REQ-137) kann er „Alt“ wieder hinzufügen

### AK-6 Alle Bücher herausnehmen, Bibliothek bleibt
- **Gegeben** die Sammelbibliothek mit drei Büchern
- **Wenn** der Nutzer in der Bücherauswahl „Alle raus“ (REQ-152), „Hinzufügen“ und „Fertig“ wählt
- **Dann** ist die Sammelbibliothek leer („0 Bücher“) und weiterhin im Bibliotheksmenü und in der Listenübersicht „Bibliotheken“
- **Und** ein danach angelegtes Buch steht wieder darin

### AK-7 Nicht löschbar
- **Gegeben** die Sammelbibliothek und die Bibliothek „Zuhause“
- **Wenn** der Nutzer die Sammelbibliothek als Liste öffnet (REQ-097) und den Stift antippt
- **Dann** zeigt das Blatt Namensfeld und „Sichern“, aber kein „Liste löschen“
- **Und** bei „Zuhause“ ist „Liste löschen“ vorhanden

### AK-8 Bearbeitbar wie jede Bibliothek
- **Gegeben** die Sammelbibliothek aus AK-1
- **Wenn** der Nutzer im Editor-Modus „Neu“ auf „Cover vorn“ stellt, eine andere Wand wählt (REQ-147), „Fertig“ wählt und die Bibliothek in „Mein Bestand“ umbenennt
- **Dann** gelten Lage, Wand und Name, auch nach einem Neustart

### AK-9 Vorhandene Bibliothek „Alle Bücher“ wird übernommen
- **Gegeben** eine bestehende Installation mit den Büchern aus AK-1 und der normalen Bibliothek „Alle Bücher“ mit einer vom Standard abweichenden Wand (REQ-147), drei Brettern und „Alt“ mit Cover vorn bei 10,0–25,0 cm auf Brett 1; „Mittel“ und „Neu“ sind nicht darin
- **Wenn** die App nach dem Update startet
- **Dann** gibt es genau eine Bibliothek „Alle Bücher“, und sie ist die Sammelbibliothek (im Blatt „Liste bearbeiten“ fehlt „Liste löschen“)
- **Und** Wand, drei Bretter und „Alt“ mit Cover vorn bei 10,0–25,0 cm auf Brett 1 sind unverändert
- **Und** auf Brett 3 stehen mit Rücken vorn „Mittel“ bei 62,4–64,4 cm und „Neu“ bei 58,4–62,4 cm
- **Und** ein danach angelegtes Buch kommt automatisch hinein

### AK-12 Mehrere Bibliotheken „Alle Bücher“
- **Gegeben** zwei normale Bibliotheken „Alle Bücher“, A (zuerst angelegt) und B
- **Wenn** die App nach dem Update startet
- **Dann** ist A die Sammelbibliothek, B bleibt eine normale, löschbare Bibliothek
- **Und** es wird keine weitere Bibliothek angelegt

### AK-10 Gelöschtes Buch verschwindet
- **Gegeben** „Mittel“ steht in der Sammelbibliothek
- **Wenn** der Nutzer „Mittel“ löscht (REQ-127)
- **Dann** steht „Mittel“ nicht mehr in der Sammelbibliothek, die übrigen Bücher bleiben an ihrem Platz

### AK-11 Neuinstallation
- **Gegeben** eine neu installierte App ohne Bücher
- **Wenn** der Nutzer den Reiter „Bibliothek“ öffnet
- **Dann** wird die leere Sammelbibliothek „Alle Bücher“ mit zwei Brettern angezeigt
- **Und** es gibt keine Bibliothek „Meine Bibliothek“

## Abgrenzung (nicht Teil dieses REQ)

- Weitere automatisch gefüllte Bibliotheken oder Regeln wie „Füllt sich selbst“ (Referenz-Bibliotheksmenü, später).
- Automatisches Aufnehmen neuer Bücher in andere Bibliotheken.
- Eine besondere Position oder Kennzeichnung der Sammelbibliothek in Bibliotheksmenü und Listenübersicht.

## Qualitätsanforderungen

- Das Anlegen mit einem Bestand von 500 Büchern muss den App-Start nicht spürbar verzögern (Prüfung durch den CEO in der APK, kein AK).
- Das Einräumen beim Anlegen und das Platzieren neuer Bücher müssen als reine Logik ohne Oberfläche testbar sein (wie REQ-137, REQ-145).
- Speicherung über die Repository-Schnittstellen (ADR-0002, `RegalRepository`), Migration ohne Datenverlust bestehender Bibliotheken.

## Abhängigkeiten

- **REQ-131** (erste Bibliothek „Meine Bibliothek“ entfällt bei Neuinstallation; nachgezogen), **REQ-132** (Liste und Regal, „nicht ausgestellt“, Löschen), **REQ-133** (Bibliotheksmenü, doppelte Namen), **REQ-098** („Liste löschen“ entfällt für die Sammelbibliothek; nachgezogen), **REQ-097, REQ-095**.
- **REQ-137** (automatisches Platzieren, Leuchtrahmen), **REQ-145** (Einräumen, Leserichtung), **REQ-136** (Höhengrenze), **REQ-144** (gesperrte Bretter), **REQ-147, REQ-148** (Aussehen), **REQ-152** („Alle raus“).
- **REQ-029, REQ-031, REQ-062, REQ-117** (Wege zum Anlegen eines Buches), **REQ-041** (Eintragungsdatum), **REQ-127** (Buch löschen), ADR-0002.
- Begriff: Der Abschnitt bzw. die Übersicht „Alle Bücher“ der Seite „Bücher“ (REQ-035, REQ-036) ist etwas anderes als die Sammelbibliothek (Glossar).

## Offene Fragen

- Keine.

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-16 | Erstellt aus CEO-Feedback 0.17.2 (`feedback-0.17.2.md`, Punkt 4), vom CEO im Chat entschieden, Umsetzung am 2026-12-16 freigegeben. Auslegungen markiert (Anlegen beim ersten Start, Erkennung über interne Kennzeichnung, Namensgleichheit → „Alle Bücher 2“, Einräumen des Bestands nach Eintragungsdatum mit zusätzlichen Brettern ohne Hinweis, kein Hinweis bei neuen Büchern, „kurz leuchten“ = etwa 3 s beim nächsten Anzeigen, „Liste löschen“ fehlt, Neuinstallation ohne „Meine Bibliothek“). Status „Abgestimmt“ | Anforderungsmanager |
| 2026-12-16 | Auslegung Namensgleichheit geändert (Scrum Master, Anlass: CEO hat bereits eine eigene Bibliothek „Alle Bücher“ mit 33 Büchern, kein Duplikat): Eine vorhandene Bibliothek „Alle Bücher“ (bei mehreren die älteste) wird zur Sammelbibliothek; Anordnung, Bretter, Aussehen und Lagen bleiben, fehlende Bücher werden nach den Regeln für neue Bücher ergänzt. „Alle Bücher 2“ entfällt. AK-9 neu gefasst, AK-12 neu. Status „Abgestimmt“ | Anforderungsmanager |
