---
id: REQ-134
titel: Editor-Modus – Betreten, Werkzeugleiste, „Fertig“ speichert, „✕“/Zurück fragt „Änderungen verwerfen?“
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **mein Regal in einem eigenen Bearbeitungsmodus umgestalten und erst am Ende entscheiden, ob ich die Änderungen behalte**, damit **ich gefahrlos ausprobieren kann**.

Quelle: Konzept „Bibliothek“ (Projekt-Dokument `claude/konzept-bibliothek.md`), vom CEO am 2026-12-01 blockweise entschieden, Abschnitte „Vision des CEO“ (Editor-Modus: Zauberstab-Icon), B4-6, B4-8, B4-9 (Werkzeugleiste), Architektur-Leitplanken („Editor-Zustand ist ein Entwurf im Speicher. Erst ‚Fertig‘ schreibt ihn.“), Block 5 Teil A; Sprintplan Teil A, Punkte 3 und 7. Beauftragt (wörtlich): „setze teil a bitte um“.

## Anforderung (Satzschablone)

**Betreten**
- Das System muss den Editor-Modus über den Zauberstab bzw. das Plus der normalen Ansicht öffnen (REQ-133).
- Im Editor-Modus muss das System im Kopf statt Lupe, Plus und Zauberstab die Schaltflächen „✕“ und „Fertig“ zeigen. Titel und Anzahl bleiben sichtbar (**Auslegung**).
- Im Editor-Modus öffnet ein Tipp auf ein Buch nicht die 3D-Ansicht, sondern wählt es aus (REQ-135).

**Werkzeugleiste**
- Das System muss im Editor-Modus unten eine Werkzeugleiste mit Hand, Funkeln, Blatt, Palette und Bretter zeigen, in dieser Reihenfolge. Beim Betreten ist die Hand aktiv (**Auslegung**).
- Hand: Auswählen und Verschieben (REQ-135) und „Bücher hinzufügen“ (öffnet die Bücherauswahl, REQ-137) (**Auslegung**).
- Bretter: Werkzeug „Bretter“ (REQ-139).
- Funkeln: Einräumen (REQ-145) und „→|←“ (REQ-146). Palette: Aussehen (REQ-147).
- Blatt (Deko) kommt später. Antippen zeigt einen sichtbaren Platzhalter mit dem Text „Diese Funktion ist noch nicht umgesetzt“ und ändert am Regal nichts (**Auslegung**, Muster REQ-125).
- Icons nach B4-14: im Stil der CEO-Icons nachgezeichnet, keine Icon-Bibliothek.
- Darstellung seit 0.16.1 (REQ-154): Die Werkzeugleiste ist eine Karte mit der Pille „+ Bücher hinzufügen“. Die Werkzeuge tragen Icon und Beschriftung: Hand = „Verschieben“, Funkeln = „Einräumen“, Blatt = „Deko“, Palette = „Aussehen“, Bretter = „Bretter“. Das aktive Werkzeug steht in einer Sekundär-Pille.

**Entwurf, „Fertig“ und Verwerfen**
- Alle Änderungen im Editor-Modus (Platz, Lage, Stapel, Fixierung, Bretter mit Name und Sperre, Brettabstand, Aufnahme in die und Entfernen aus der Liste) sind ein Entwurf. Ausnahme: Maße aus dem Lineal speichert das System sofort; sie sind nicht Teil des Entwurfs und zählen nicht als „Änderung“ (REQ-142). Das System darf sie erst bei „Fertig“ dauerhaft speichern (**Auslegung** für Listenänderungen: „Endgültig gespeichert wird erst bei ‚Fertig‘“, B4-6).
- Während des Editor-Modus zeigen Regal und Anzahl im Kopf den Stand des Entwurfs (**Auslegung**).
- „Fertig“ muss den Entwurf dauerhaft speichern, Leuchtrahmen entfernen (REQ-137) und zur normalen Ansicht zurückkehren.
- „✕“ muss ohne Änderungen sofort zur normalen Ansicht zurückkehren. Mit Änderungen muss das System fragen: „Änderungen verwerfen?“ mit „Verwerfen“ und „Weiter bearbeiten“ (**Auslegung** der Schaltflächen, wie Prototyp). „Verwerfen“ verwirft den Entwurf und kehrt zur normalen Ansicht zurück; „Weiter bearbeiten“ bleibt im Editor-Modus mit unverändertem Entwurf.
- Die Android-Zurück-Taste muss sich im Editor-Modus wie „✕“ verhalten. Ist gerade die Bücherauswahl oder die Bearbeitungsleiste offen, schließt sie zuerst diese (**Auslegung**, Verhalten wie deren „✕“).
- Tippt der Nutzer mit Änderungen auf einen anderen Menüpunkt der Hauptnavigation, muss dieselbe Rückfrage erscheinen; „Verwerfen“ führt dann zum angetippten Menüpunkt (**Auslegung**: „Verlässt man den Editor ohne ‚Fertig‘, fragt die App“).
- Als „Änderung“ gilt jeder Unterschied des Entwurfs zum gespeicherten Stand (**Auslegung**: Ein Buch an seinen Ausgangsplatz zurückzuziehen ist keine Änderung).

## Akzeptanzkriterien

### AK-1 Editor-Modus betreten
- **Gegeben** die normale Ansicht der Bibliothek „Zuhause“
- **Wenn** der Nutzer den Zauberstab antippt
- **Dann** zeigt der Kopf „Zuhause“, die Anzahl, „✕“ und „Fertig“, aber weder Lupe noch Plus noch Zauberstab
- **Und** unten steht die Werkzeugleiste mit „Verschieben“ (Hand), „Einräumen“ (Funkeln), „Deko“ (Blatt), „Aussehen“ (Palette) und „Bretter“, „Verschieben“ ist aktiv (Darstellung REQ-154)

### AK-2 Tipp auf ein Buch im Editor öffnet keine 3D-Ansicht
- **Gegeben** der Editor-Modus ist aktiv, „Alpha“ ist ausgestellt
- **Wenn** der Nutzer „Alpha“ antippt
- **Dann** öffnet sich keine 3D-Ansicht, „Alpha“ ist ausgewählt (REQ-135)

### AK-3 Platzhalter-Werkzeug „Blatt“
- **Gegeben** der Editor-Modus ist aktiv
- **Wenn** der Nutzer „Deko“ (Blatt) antippt
- **Dann** zeigt ein sichtbarer Platzhalter „Diese Funktion ist noch nicht umgesetzt“
- **Und** am Regal hat sich nichts geändert, „✕“ verlässt den Editor ohne Rückfrage

### AK-4 „Fertig“ speichert dauerhaft
- **Gegeben** im Editor-Modus wurde „Alpha“ von Brett 1 auf Brett 2 verschoben
- **Wenn** der Nutzer „Fertig“ antippt
- **Dann** zeigt die normale Ansicht „Alpha“ auf Brett 2, auch nach einem Neustart

### AK-5 „✕“ ohne Änderungen
- **Gegeben** der Editor-Modus ist aktiv, nichts wurde geändert
- **Wenn** der Nutzer „✕“ antippt
- **Dann** erscheint keine Rückfrage, die normale Ansicht wird angezeigt

### AK-6 „✕“ mit Änderungen: Verwerfen und Weiter bearbeiten
- **Gegeben** im Editor-Modus wurde „Alpha“ verschoben und „Beta“ über die Bücherauswahl hinzugefügt
- **Wenn** der Nutzer „✕“ antippt
- **Dann** erscheint „Änderungen verwerfen?“
- **Und wenn** er „Weiter bearbeiten“ wählt, bleibt der Editor-Modus mit „Alpha“ am neuen Platz und „Beta“ im Regal aktiv
- **Und wenn** er danach erneut „✕“ und „Verwerfen“ wählt, steht „Alpha“ am alten Platz und „Beta“ ist weder im Regal noch in der Liste, auch nach einem Neustart

### AK-7 Android-Zurück wie „✕“
- **Gegeben** im Editor-Modus wurde „Alpha“ verschoben, keine Leiste und kein Fenster ist offen
- **Wenn** der Nutzer die Android-Zurück-Taste drückt
- **Dann** erscheint „Änderungen verwerfen?“
- **Und** ohne Änderungen führt die Zurück-Taste direkt zur normalen Ansicht

### AK-8 Verlassen über die Hauptnavigation
- **Gegeben** im Editor-Modus wurde „Alpha“ verschoben
- **Wenn** der Nutzer den Menüpunkt „Start“ antippt
- **Dann** erscheint „Änderungen verwerfen?“
- **Und** nach „Verwerfen“ wird die Startseite angezeigt, im Regal steht „Alpha“ am alten Platz

### AK-9 Zurück an den Ausgangsplatz ist keine Änderung
- **Gegeben** im Editor-Modus wurde „Alpha“ verschoben und danach wieder an genau seinen Ausgangsplatz gezogen
- **Wenn** der Nutzer „✕“ antippt
- **Dann** erscheint keine Rückfrage

## Abgrenzung (nicht Teil dieses REQ)

- Einräumen und „→|←“ (Funkeln, REQ-145, REQ-146), Aussehen (Palette, REQ-147); Deko (Blatt) – später.
- Mehrfachauswahl (später).

## Qualitätsanforderungen

- „✕“ und „Fertig“ müssen auf einen einzelnen Tipp zuverlässig reagieren (Sprintplan, Risiko „Touch“; Prüfung durch den CEO in der APK, kein AK).

## Abhängigkeiten

- **REQ-131, REQ-132, REQ-133, REQ-135 bis REQ-139.**
- **REQ-002** (Hauptnavigation bleibt im Editor-Modus sichtbar; **Auslegung**).

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-01 | Erstellt aus dem Konzept „Bibliothek“ (Vision, B4-6, B4-8, B4-9, Architektur-Leitplanken, Block 5 Teil A), das der CEO am 2026-12-01 blockweise entschieden hat. Beauftragt (wörtlich): „setze teil a bitte um“. Auslegungen markiert (Kopf im Editor, Hand aktiv, Platzhaltertext, Listenänderungen erst bei „Fertig“, Schaltflächen „Verwerfen“/„Weiter bearbeiten“, Zurück-Taste schließt zuerst offene Leiste, Rückfrage auch bei Hauptnavigation, Definition „Änderung“). Status „Abgestimmt“ | Anforderungsmanager |
| 2026-12-01 | Anpassung für Teil B (Auftrag „starte mit teil B“; CEO zum Lineal wörtlich: „nein direkt bei Änderung“): Entwurf umfasst Stapel, Fixierung, Brettname und Sperre; Maße sind ausgenommen (REQ-142). AKs unverändert. Status unverändert | Anforderungsmanager |
| 2026-12-02 | Anpassung für Teil C (CEO: „starte bitte mit Teil C“): Funkeln und Palette sind keine Platzhalter mehr (REQ-145 bis REQ-147); nur Blatt bleibt Platzhalter. Anforderung, AK-3 und Abgrenzung geändert. Status unverändert | Anforderungsmanager |
| 2026-12-07 | Nacharbeit 0.16.1, Punkt 9: Werkzeugleiste als Karte mit „+ Bücher hinzufügen“ und beschrifteten Werkzeugen (REQ-154). AK-1 (Beschriftungen) und AK-3 (Name „Deko“) angepasst, Funktion unverändert. CEO (2026-12-07): „starte komplett mit der Umsetzung“. Status unverändert | Anforderungsmanager |
