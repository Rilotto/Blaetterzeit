---
id: REQ-123
titel: Übersicht „Gelesen <Jahr>“ – im laufenden Jahr beendete Bücher, geöffnet über die Jahresziel-Kachel
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **von der Jahresziel-Kachel aus sehen, welche Bücher ich in diesem Jahr gelesen habe und wann**, damit **ich meinen Fortschritt zum Jahresziel nachvollziehen kann**.

CEO (2026-11-30, im Chat festgelegt): Mit Jahresziel öffnet das Antippen der Jahresziel-Kachel (außerhalb des Regals) eine neue Übersicht nach dem Muster der geöffneten Listen: Raster- und Listenansicht, Suchfeld, Anzahlzeile, Sortierknopf, kein Plus, keine Filterleiste. Inhalt: nur die im laufenden Jahr beendeten Bücher, gezählt wie die Kachel. Sortierung voreingestellt „Zuletzt beendet“, umschaltbar auf A–Z, bei gleichem Datum A–Z. Bei jedem Buch steht das Abschlussdatum. Antippen öffnet die Buchdetails, Zurück führt zur Übersicht. Ohne Ziel öffnet die Kachel weiterhin „Jahresziel festlegen“.

## Anforderung (Satzschablone)

**Aufruf**
- Wenn ein Jahresziel für das laufende Jahr gespeichert ist und der Nutzer die Jahresziel-Kachel der Startseite (REQ-104) außerhalb des Regals (REQ-124) antippt, muss das System die Übersicht „Gelesen <laufendes Jahr>“ öffnen.
- Ohne Jahresziel öffnet das Antippen der Kachel außerhalb des Regals weiterhin das Blatt „Jahresziel festlegen“ (REQ-104).

**Aufbau**
- Das System muss die Übersicht nach dem Muster einer geöffneten Liste (REQ-098) anzeigen: Raster- und Listenansicht (umschaltbar wie dort), Suchfeld, Anzahlzeile und Sortierknopf; im Raster immer drei Bücher nebeneinander (wie REQ-098).
- Das System darf in der Übersicht keine Plus-Schaltfläche und keine Filterleiste darstellen.
- Überschrift ist „Gelesen <laufendes Jahr>“, z. B. „Gelesen 2026“, ohne Stift-Symbol (**Auslegung**).
- Das System muss einen Zurück-Pfeil anzeigen; er und die Android-Zurück-Taste führen zur Startseite (**Auslegung**, wie REQ-098).

**Inhalt**
- Das System muss genau die Bücher anzeigen, die die Kachel zählt: Status *gelesen* und „Beendet am“ im laufenden Jahr (REQ-104, REQ-081), auch nachgetragene (REQ-085). Die Anzahlzeile zeigt dieselbe Zahl wie X der Kachel, bei aktiver Suche die Zahl der Treffer (wie REQ-098).
- Das Suchfeld filtert wie in den übrigen Übersichten (REQ-036 bis REQ-038) (**Auslegung**).
- Das System muss bei jedem Buch in Raster- und Listenansicht das Abschlussdatum („Beendet am“) im selben Format wie die Zeile „Beendet am“ der Buchdetails (REQ-085) anzeigen (**Auslegung**: zusätzlich zu Titel bzw. Autor, an der Stelle der übrigen Angaben unter dem Titel).

**Sortierung**
- Voreingestellt ist „Zuletzt beendet“: neuestes „Beendet am“ oben bzw. zuerst. Bei gleichem Datum A–Z nach Titel.
- Der Sortierknopf schaltet zwischen „Zuletzt beendet“ und „A–Z“ (nach Titel) um. Beim erneuten Öffnen der Übersicht gilt wieder „Zuletzt beendet“ (**Auslegung**).

**Navigation**
- Antippen eines Buches öffnet dessen Buchdetails; deren Zurück-Pfeil führt zurück zur Übersicht (wie REQ-098).

## Akzeptanzkriterien

### AK-1 Kachel mit Ziel öffnet die Übersicht
- **Gegeben** heute ist der 30.11.2026, für 2026 ist das Ziel 20 gespeichert
- **Wenn** der Nutzer die Jahresziel-Kachel außerhalb des Regals antippt
- **Dann** öffnet sich die Übersicht mit der Überschrift „Gelesen 2026“ ohne Stift
- **Und** sie zeigt Suchfeld, Anzahlzeile, Sortierknopf und Umschalter Raster/Liste, aber kein Plus und keine Filterleiste

### AK-2 Kachel ohne Ziel öffnet weiterhin das Blatt
- **Gegeben** für das laufende Jahr ist kein Ziel gespeichert
- **Wenn** der Nutzer die Kachel außerhalb des Regals antippt
- **Dann** öffnet sich das Blatt zum Festlegen des Jahresziels (REQ-104), nicht die Übersicht

### AK-3 Inhalt wie die Zählung der Kachel
- **Gegeben** Ziel 20 für 2026; Buch A *gelesen* beendet 03.02.2026, Buch B *gelesen* beendet 10.11.2026 (nachgetragen), Buch C *gelesen* beendet 28.12.2025, Buch D *am lesen*
- **Wenn** der Nutzer die Übersicht öffnet
- **Dann** zeigt sie genau A und B, die Anzahlzeile nennt 2, die Kachel zeigt „2 von 20 Büchern in 2026“

### AK-4 Sortierung „Zuletzt beendet“ und A–Z
- **Gegeben** Bücher „Zeta“ beendet 05.06.2026, „Beta“ beendet 05.06.2026, „Alpha“ beendet 01.03.2026
- **Wenn** der Nutzer die Übersicht öffnet
- **Dann** stehen sie in der Reihenfolge „Beta“, „Zeta“, „Alpha“
- **Und** nach Umschalten des Sortierknopfs auf „A–Z“ in der Reihenfolge „Alpha“, „Beta“, „Zeta“
- **Und** nach Schließen und erneutem Öffnen der Übersicht wieder „Beta“, „Zeta“, „Alpha“

### AK-5 Abschlussdatum bei jedem Buch
- **Gegeben** ein Buch mit „Beendet am“ 10.11.2026 in der Übersicht
- **Wenn** der Nutzer Raster- und danach Listenansicht betrachtet
- **Dann** steht beim Buch jeweils das Datum im selben Format wie in der Zeile „Beendet am“ seiner Buchdetails

### AK-6 Buchdetails und zurück
- **Gegeben** die Übersicht ist geöffnet
- **Wenn** der Nutzer ein Buch antippt und in dessen Buchdetails den Zurück-Pfeil antippt
- **Dann** sind zuerst die Buchdetails dieses Buches und danach wieder die Übersicht zu sehen
- **Und** der Zurück-Pfeil der Übersicht führt zur Startseite

### AK-7 Suche
- **Gegeben** die Übersicht mit „Alpha“ und „Beta“
- **Wenn** der Nutzer „alp“ in das Suchfeld eingibt
- **Dann** wird nur „Alpha“ angezeigt und die Anzahlzeile nennt 1

## Abgrenzung (nicht Teil dieses REQ)

- Frühere Jahre ansehen (spätere Idee, To-do-Liste).
- Bücher hinzufügen oder entfernen aus der Übersicht.
- Jahresziel ändern (Kachel ohne Ziel, REQ-104; Profil, REQ-121).

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).

## Abhängigkeiten

- **REQ-098** (Muster geöffnete Liste), **REQ-036 bis REQ-038**, **REQ-104** (Kachel; angepasst), **REQ-124** (Regal auf der Kachel), **REQ-081, REQ-085** (Zählung, „Beendet am“), ADR-0002.

## Offene Fragen

- Keine.

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-11-30 | Erstellt (S14-4). Inhalte vom CEO am 2026-11-30 im Chat festgelegt. Auslegungen markiert (Überschrift „Gelesen <Jahr>“ ohne Stift, Zurück zur Startseite, Suche wie Übersichten, Datumsposition, Sortierung beim Öffnen zurückgesetzt). Beauftragt (wörtlich): „alright, starte bitte mit der Umsetzung des Prototypen“. Status „Abgestimmt“ | Anforderungsmanager |
