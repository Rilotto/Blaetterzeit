---
id: REQ-171
titel: Eigene Genres, Tropes, Inhaltswarnungen und Abschnitte anlegen, mit Duplikatsprüfung
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **eigene Einträge anlegen und sie Abschnitten zuordnen, auch neuen**, damit **die Listen zu meinen Büchern passen**.

Quelle: `sprints/sprint-18/plan-0.18.3.md`; Konzept vom CEO am 2026-12-22 bestätigt, Umsetzung beauftragt („1. ja 2. ja“). „**Auslegung SM (neu)**“ und „**Auslegung**“ hat der CEO noch nicht gesehen.

Bilder: [Zeile „hinzufügen“](referenzen/REF-auswahl-02-hinzufuegen.png) (ohne Hinweistext), [Neuer Trope](referenzen/KONZEPT-018-3-6_Neuer_Trope.png), [Neuer Abschnitt](referenzen/KONZEPT-018-3-7_Neuer_Abschnitt.png).

## Anforderung (Satzschablone)

**Zeile „hinzufügen“ und Duplikatsprüfung**
- Steht im Suchfeld des Auswahlfensters (REQ-170) Text, muss das System die Zeile „‚<Text>‘ hinzufügen“ mit „+“ zeigen, auch wenn es Teiltreffer gibt (**Auslegung**).
- Gibt es den Eintrag schon in der ganzen Liste (alle Abschnitte), muss statt der Zeile der vorhandene Eintrag erscheinen. Verglichen wird ohne Unterschied bei Groß-/Kleinschreibung, Leerzeichen und Bindestrichen. Die drei Listen werden getrennt geprüft.

**Anlegen**
- Genres: „+“ muss das Genre anlegen und auswählen.
- Tropes und Inhaltswarnungen: „+“ muss das Fenster „Neuer Trope“ bzw. „Neue Warnung“ öffnen, mit „Name“ (vorbefüllt mit dem Suchtext), „Abschnitt“ als Pillen (genau einer gewählt, Vorauswahl „Allgemein“) und „+ Neuer Abschnitt“ mit Eingabefeld. „Hinzufügen“ muss Eintrag und ggf. neuen Abschnitt anlegen und den Eintrag auswählen.
- „Allgemein“ ist fest vorhanden. Bei Inhaltswarnungen erscheint er im Auswahlfenster und unter „Bearbeiten“ erst, wenn er etwas enthält; im Fenster „Neue Warnung“ ist er immer wählbar (**Auslegung**, wegen der Vorauswahl).
- Neue Abschnitte stehen am Ende, aber vor „Allgemein“ (**Auslegung**).
- Danach ist das Suchfeld leer, und bei Tropes und Inhaltswarnungen ist der Abschnitt des neuen Eintrags aufgeklappt (**Auslegung**).

**Regeln**
- Das System muss auch im Fenster Einträge und Abschnittsnamen auf Duplikate prüfen. Bei einem Duplikat legt „Hinzufügen“ nichts an und zeigt am Feld „Gibt es schon“ (**Auslegung**, Wortlaut wie REQ-173).
- Namen haben höchstens 40 Zeichen, Leerraum an den Rändern entfällt (**Auslegung SM (neu)**). Bei leerem Namen, auch des neuen Abschnitts, ist „Hinzufügen“ blass und wirkungslos (**Auslegung**).
- Neue Einträge bleiben in der Liste, auch wenn das Auswahlfenster danach ohne „Sichern“ geschlossen wird; nur die Zuordnung zum Buch hängt an „Sichern“ (**Auslegung SM (neu)**).
- Ist die Grenze (REQ-170) erreicht, wird der Eintrag angelegt, aber nicht ausgewählt (**Auslegung SM (neu)**).
- „✕“, Abdunklung und Android-Zurück schließen nur das Fenster „Neuer Trope“/„Neue Warnung“ ohne Anlegen; das Auswahlfenster bleibt mit Auswahl offen (**Auslegung**).

## Akzeptanzkriterien

### AK-1 Genre anlegen
- **Gegeben** das Genre-Fenster, „test“ gibt es nicht
- **Wenn** der Nutzer „ test “ eingibt und in der Zeile „‚test‘ hinzufügen“ „+“ antippt
- **Dann** ist das Suchfeld leer, „test“ steht gewählt am Ende von „Alle“, der Zähler ist um 1 gestiegen
- **Und** es hat sich kein weiteres Fenster geöffnet

### AK-2 Duplikat bei der Eingabe
- **Gegeben** das Fenster für Genres bzw. Tropes
- **Wenn** der Nutzer „science fiction“, „CHICKLIT“ bzw. bei Tropes „slow-burn“ eingibt (je ein Durchlauf)
- **Dann** erscheint „Science-Fiction“, „Chick-Lit“ bzw. „Slow burn“ und keine Zeile „hinzufügen“
- **Und** bei „Slow“ stehen „Slow burn“, „Slow paced“ und die Zeile „‚Slow‘ hinzufügen“

### AK-3 Trope mit vorhandenem Abschnitt
- **Gegeben** das Trope-Fenster mit „Bodyguard romance“ im Suchfeld
- **Wenn** der Nutzer „+“ antippt
- **Dann** öffnet sich „Neuer Trope“ mit Name „Bodyguard romance“, gewählt ist nur „Allgemein“
- **Und** wählt er „Romanze“, ist nur noch „Romanze“ gewählt; nach „Hinzufügen“ steht der Trope gewählt am Ende des aufgeklappten Abschnitts „Romanze“

### AK-4 Trope mit neuem Abschnitt
- **Gegeben** „Neuer Trope“ ist mit „Cowboy“ geöffnet
- **Wenn** der Nutzer „+ Neuer Abschnitt“ antippt, „Western“ eingibt und „Hinzufügen“ antippt
- **Dann** gibt es den Abschnitt „Western“ vor „Allgemein“ mit „Cowboy“ gewählt, auch nach Neustart

### AK-5 Duplikate im Fenster
- **Gegeben** „Neuer Trope“ ist geöffnet
- **Wenn** der Nutzer als Name „slow burn“ bzw. (zweiter Durchlauf) als neuen Abschnitt „ALLGEMEIN“ einträgt und „Hinzufügen“ antippt
- **Dann** steht am betroffenen Feld „Gibt es schon“, das Fenster bleibt offen, und nichts wurde angelegt

### AK-6 „Allgemein“ bei Inhaltswarnungen
- **Gegeben** noch keine Warnung in „Allgemein“
- **Wenn** der Nutzer „Clowns“ über „Neue Warnung“ mit der Vorauswahl hinzufügt
- **Dann** fehlte „Allgemein“ vorher im Auswahlfenster und steht dort nun mit „Clowns“

### AK-7 Eintrag bleibt ohne „Sichern“
- **Gegeben** „test“ wurde im Genre-Fenster angelegt und ist gewählt
- **Wenn** der Nutzer das Fenster mit „✕“ schließt und wieder öffnet, auch nach Neustart
- **Dann** steht „test“ ungewählt in „Alle“, und das Buch hat das Genre „test“ nicht

### AK-8 Grenze erreicht
- **Gegeben** 10 Genres sind gewählt
- **Wenn** der Nutzer „test“ anlegt
- **Dann** steht „test“ ungewählt in „Alle“, der Zähler zeigt „10 von 10“

### AK-9 Länge und leerer Name
- **Gegeben** Suchfeld bzw. die beiden Felder im Fenster „Neuer Trope“
- **Wenn** der Nutzer 41 Zeichen bzw. nur Leerzeichen eingibt
- **Dann** entsteht kein Name mit mehr als 40 Zeichen; bei nur Leerzeichen fehlt die Zeile „hinzufügen“ bzw. ist „Hinzufügen“ blass und wirkungslos

### AK-10 Fenster ohne Anlegen schließen
- **Gegeben** im Trope-Fenster ist „Dragons“ gewählt, „Neuer Trope“ ist geöffnet
- **Wenn** der Nutzer „✕“, Abdunklung bzw. Android-Zurück benutzt (je ein Durchlauf)
- **Dann** ist nur „Neuer Trope“ zu, nichts wurde angelegt, „Dragons“ ist weiterhin gewählt

## Abgrenzung (nicht Teil dieses REQ)

- Ändern, Verschieben und Löschen (REQ-173).
- Abschnitte bei Genres.

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).

## Abhängigkeiten

- **REQ-170, REQ-173**, ADR-0002.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-22 | Erstellt aus den CEO-Entscheidungen vom 2026-12-22 (Plan 0.18.3), Konzept bestätigt und beauftragt („1. ja 2. ja“). Auslegungen markiert. Status „In Umsetzung“ (Festlegung Scrum Master) | Anforderungsmanager |
| 2026-12-22 | Umgesetzt und getestet (Testbericht 0.18.3), Status „Implementiert“ | Scrum Master |
