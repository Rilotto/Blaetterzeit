---
id: REQ-191
titel: Figur anlegen, ändern und löschen – mit Bildern, Steckbrief und Status-Verlauf
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **Figuren mit Bildern und Angaben anlegen und später erweitern**, damit **ich mir merke, wer wer ist und was sich von Band zu Band ändert**.

Quelle: `sprints/sprint-18/plan-0.18.8.md`; Konzept vom CEO am 2026-12-26 bestätigt („Ja starte mit der Umsetzung“). „**Auslegung SM**“: Festlegung des Scrum Masters im Plan. „**Auslegung**“: Ergänzung des Anforderungsmanagers, vom CEO noch nicht gesehen.

Bild: [Anlegen, links](referenzen/KONZEPT-018-8-3-anlegen.jpg).

## Anforderung (Satzschablone)

**Blatt „Neue Figur“ / „Figur ändern“**
- „+“ und „+ Figur“ müssen das scrollbare Blatt „Neue Figur“ öffnen, der Stift der Karte (REQ-192) dasselbe Blatt vorbefüllt als „Figur ändern“.
- Es muss enthalten: Bilder, Name (Pflicht), Spitz-/Decknamen, Rolle, Erstes Auftreten und aufklappbar „Steckbrief“, „Eigenschaften“, „Beziehungen“ (REQ-193), „Mein Eindruck“ (mit Wunschbesetzung). Aufklappbares zeigt die Anzahl des Ausgefüllten, bei „Mein Eindruck“ entfällt sie (**Auslegung**, Konzeptbild).
- Rolle: „Hauptfigur“, „Love Interest“, „Nebenfigur“, „Antagonist“ oder „+ Eigene“; höchstens eine, durch erneutes Antippen abwählbar.
- Erstes Auftreten: die Bücher der Saga als Pillen „Band n“, ohne Bandnummer der Titel; vorausgewählt ist das aktuelle Buch. Ohne Saga ist es ausgeblendet und gilt das aktuelle Buch.
- „Sichern“ muss dauerhaft speichern. Ist der Name leer oder nur Leerzeichen, darf nichts gespeichert werden, und das Feld wird in Primär hervorgehoben wie in REQ-063 (**Auslegung**).
- Ist bei einer neuen Figur noch nichts gesichert, muss das Hinzufügen einer Beziehung die Figur vorher sichern; ohne Name gilt die Regel für den leeren Namen (**Auslegung** zur Alternative im Plan).

**Steckbrief, Status, Eigenschaften**
- Freie, leere erlaubte Textfelder: Alter, Geburtstag, Pronomen, Spezies/Volk, Beruf/Rang/Titel, Zugehörigkeit, Fähigkeiten/Magie, Begleiter, Aussehen. Dazu beliebig viele eigene Felder aus Bezeichnung und Wert, einzeln löschbar.
- Status: „lebt“, „verstorben“, „verschollen“, „unbekannt“ oder keiner, ohne Vorauswahl. Eine Änderung gilt ab dem Buch, aus dem heraus sie erfolgt; frühere Bände müssen den alten Stand zeigen. Eine zweite Änderung im selben Buch ersetzt den Stand dieses Buches (**Auslegung**, wie REQ-193).
- Eigenschaften: Pillen, frei eintippbar, einzeln entfernbar, mit Vorschlägen aus bereits verwendeten Eigenschaften (**Auslegung SM**). Dieselbe Eigenschaft steht je Figur nur einmal (**Auslegung**).

**Bilder**
- Bilder kommen aus Kamera oder Galerie über das vorhandene Auswahlmenü (REQ-015). Danach muss der Nutzer den Ausschnitt im Verhältnis 2:3 selbst wählen.
- Beliebig viele Bilder; eines ist Hauptfoto, umrandet und wählbar. Der Ausschnitt ist änderbar, jedes Bild einzeln löschbar. Wird das Hauptfoto gelöscht, wird das nächste Bild Hauptfoto (**Auslegung**).
- Gespeichert werden das ganze Bild (lange Seite höchstens 1600 px) und der Ausschnitt (lange Seite höchstens 800 px).

**Verwerfen und Löschen**
- „✕“, Abdunklung, Herunterziehen und Android-Zurück müssen bei Änderungen „Änderungen verwerfen?“ fragen, ohne Änderungen sofort schließen (**Auslegung**: alle Schließwege wie „✕“). Verwerfen lässt den zuletzt gesicherten Stand samt Bildern unverändert.
- Ganz unten in „Figur ändern“ muss „Figur löschen“ mit Rückfrage stehen. Es löscht die Figur samt Bildern und allen Beziehungen von und zu ihr und entfernt sie aus Szenen und Orten. Zitate behalten den Namen als Text.

## Akzeptanzkriterien

### AK-1 Nur der Name ist Pflicht
- **Gegeben** das Blatt „Neue Figur“
- **Wenn** der Nutzer nur „Mira“ einträgt und „Sichern“ antippt
- **Dann** steht „Mira“ in der Übersicht, auch nach einem Neustart

### AK-2 Leerer Name
- **Gegeben** das Blatt mit leerem Namen bzw. nur Leerzeichen
- **Wenn** der Nutzer „Sichern“ antippt
- **Dann** ist das Feld in Primär hervorgehoben, das Blatt bleibt offen, nichts ist gespeichert

### AK-3 Rolle
- **Gegeben** „Hauptfigur“ ist gewählt
- **Wenn** der Nutzer „Antagonist“ antippt bzw. „Hauptfigur“ erneut antippt bzw. über „+ Eigene“ „Erzählerin“ einträgt
- **Dann** ist nur „Antagonist“ bzw. keine Rolle bzw. nur „Erzählerin“ gewählt

### AK-4 Erstes Auftreten
- **Gegeben** eine Saga mit Band 1, Band 2 und „Nebelbuch“ ohne Bandnummer, geöffnet ist Band 2
- **Wenn** „Neue Figur“ geöffnet wird
- **Dann** stehen „Band 1“, „Band 2“ und „Nebelbuch“ zur Wahl, vorausgewählt „Band 2“
- **Und** bei einem Buch ohne Saga fehlt „Erstes Auftreten“, gespeichert wird dieses Buch

### AK-5 Steckbrief und eigene Felder
- **Gegeben** das Blatt „Figur ändern“
- **Wenn** der Nutzer Alter „21“ und zwei eigene Felder einträgt, eines davon löscht und sichert
- **Dann** sind Alter und genau ein eigenes Feld gespeichert, und „Steckbrief“ zeigt „2 ausgefüllt“

### AK-6 Status mit Verlauf
- **Gegeben** „Otmar“ hat in Band 1 den Status „lebt“
- **Wenn** der Nutzer ihn aus Band 2 heraus auf „verstorben“ ändert und sichert
- **Dann** zeigt Band 1 „lebt“, Band 2 und 3 zeigen „verstorben“
- **Und** wird er danach in Band 2 auf „verschollen“ geändert, zeigen Band 2 und 3 „verschollen“, Band 1 weiter „lebt“

### AK-7 Status in einem früheren Band ändern
- **Gegeben** der Stand „lebt“ ab Band 1 und „verstorben“ ab Band 3
- **Wenn** der Nutzer in Band 2 „verschollen“ sichert
- **Dann** zeigen Band 1 „lebt“, Band 2 „verschollen“, Band 3 „verstorben“

### AK-8 Eigenschaften
- **Gegeben** eine andere Figur hat die Eigenschaft „loyal“
- **Wenn** der Nutzer „lo“ eintippt, den Vorschlag „loyal“ wählt und zusätzlich „stur“ einträgt
- **Dann** hat die Figur die Pillen „loyal“ und „stur“, und jede lässt sich wieder entfernen

### AK-9 Bild mit Ausschnitt
- **Gegeben** ein Galeriebild mit 4000 × 3000 px
- **Wenn** der Nutzer es wählt, den Ausschnitt verschiebt, übernimmt und sichert
- **Dann** zeigt die Übersicht genau diesen Ausschnitt in 2:3 (höchstens 800 px), und das ganze Bild ist mit 1600 × 1200 px gespeichert

### AK-10 Hauptfoto, Ausschnitt ändern, Bild löschen
- **Gegeben** drei Bilder, das erste ist Hauptfoto
- **Wenn** der Nutzer das zweite zum Hauptfoto macht, dessen Ausschnitt ändert, das dritte löscht und sichert
- **Dann** ist das zweite umrandet und steht mit neuem Ausschnitt in der Übersicht, das dritte ist samt Datei entfernt
- **Und** wird danach das Hauptfoto gelöscht, wird das verbliebene Bild Hauptfoto

### AK-11 Verwerfen
- **Gegeben** in „Figur ändern“ sind Name und Bilder geändert, ein Bild ist gelöscht
- **Wenn** der Nutzer „✕“ antippt und das Verwerfen bestätigt
- **Dann** zeigt die Karte unverändert den alten Stand mit allen alten Bildern, neue Bilder sind nicht gespeichert
- **Und** bricht er die Rückfrage ab, bleibt das Blatt mit den Änderungen offen
- **Und** ohne Änderungen schließt „✕“ ohne Rückfrage

### AK-12 Löschen
- **Gegeben** „Ruben“ mit zwei Bildern, einer Beziehung zu „Mira“, beteiligt an einer Szene und einem Ort, verknüpft mit einem Zitat
- **Wenn** der Nutzer „Figur löschen“ antippt und bestätigt
- **Dann** fehlen „Ruben“, seine Bilder und die Beziehung in allen Bänden, auch nach einem Neustart
- **Und** Szene und Ort bestehen ohne ihn weiter, das Zitat zeigt „Ruben“ als nicht antippbaren Text
- **Und** wird die Rückfrage abgebrochen, bleibt alles unverändert

### AK-13 Beziehung bei neuer Figur
- **Gegeben** „Neue Figur“ mit dem Namen „Mira“, noch nicht gesichert
- **Wenn** der Nutzer eine Beziehung hinzufügt
- **Dann** ist „Mira“ gespeichert, und das Blatt „Beziehung“ öffnet sich

## Abgrenzung (nicht Teil dieses REQ)

- Beziehungen (REQ-193), Lieblingsfigur per Herz (REQ-192), Bildunterschriften, Bilder aus dem Internet.
- Verlauf für andere Angaben als Status und Beziehungen.

## Qualitätsanforderungen

- Keine verwaisten Bilder nach Löschen, Verwerfen oder Abbruch.
- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).

## Abhängigkeiten

- **REQ-190** (Zugehörigkeit, Spoilerschutz), **REQ-192, REQ-193, REQ-194, REQ-197**, **REQ-015, REQ-016** (Bildquelle), ADR-0002.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-26 | Erstellt aus dem vom CEO bestätigten Plan 0.18.8 („Ja starte mit der Umsetzung“). Auslegungen markiert. Status „In Umsetzung“ (Festlegung Scrum Master) | Anforderungsmanager |
