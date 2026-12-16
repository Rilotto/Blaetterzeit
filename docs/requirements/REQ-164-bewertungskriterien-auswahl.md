---
id: REQ-164
titel: Bereich „Bewertung“ – Blatt „Bewertungskriterien“ über das Filtersymbol, Kriterien je Buch ein-/ausblenden und ordnen
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **je Buch festlegen, welche Bewertungskriterien in welcher Reihenfolge angezeigt werden**, damit **ich bei jedem Buch nur die Kriterien sehe, die für dieses Buch passen**.

CEO-Entscheidungen (2026-12-16, über den Scrum Master, verbindlich):
- Das Filtersymbol rechts neben der Überschrift „Bewertung“ (bisher ohne Funktion, REQ-044) öffnet ein Blatt zur Auswahl der 14 Bewertungskriterien.
- Kriterien per Haken ein- und ausblenden, Reihenfolge per Drag and Drop am Griff „≡“ vorn in der Zeile.
- „Sterne“ ist immer aktiv, nicht abwählbar und steht immer oben (ohne Griff, fester Haken).
- Die Auswahl gilt pro Buch individuell.
- Ausgeblendete Kriterien werden nur ausgeblendet; ein bereits gesetzter Wert bleibt gespeichert und erscheint beim Wiedereinblenden wieder.
- Haken und Reihenfolge werden erst mit „Speichern“ übernommen. Links ein „✕“, das abbricht und nichts speichert.
- Aufbau angelehnt an das Blatt „„Für dich“ anpassen“ (REQ-114, REQ-155).

Beauftragt (wörtlich, 2026-12-16): „starte mit der Umsetzung“. Löst den To-do-Eintrag „Filtersymbol Bewertung“ (2026-11-13) ab.

Hinweis zum Begriff: Der Bereich „Bewertung“ liegt im Reiter „Rezension“ der Buchdetails (REQ-043, REQ-044). Gemeint ist dieser Bereich.

## Anforderung (Satzschablone)

**Öffnen und Aufbau**
- Wenn der Nutzer im Bereich „Bewertung“ (REQ-044) das Filtersymbol antippt, muss das System von unten ein Blatt im Stil der übrigen Blätter der App öffnen (Aufbau wie Blatt „„Für dich“ anpassen“, REQ-114).
- Das System muss als Titel genau „Bewertungskriterien“ anzeigen (**Auslegung**: Titel vom CEO nicht vorgegeben, abgeleitet aus dem Inhalt; Wortlaut prüft der CEO im Prototyp).
- Das System muss links im Kopf des Blatts ein „✕“ zum Abbrechen anzeigen (CEO-Vorgabe).
- Das System muss die Schaltfläche „Speichern“ anzeigen (**Auslegung**: Platz und Gestaltung wie im Blatt „„Für dich“ anpassen“; die Lage prüft der CEO im Prototyp, kein AK).
- Das System muss je Bewertungskriterium (REQ-044, 14 Stück) eine Zeile mit dem Kriteriennamen und einem Haken (an/aus) anzeigen.
- Das System muss die Zeilen in der aktuell für dieses Buch geltenden Reihenfolge anzeigen.
- Das System muss die Zeile „Sterne“ immer als erste Zeile mit gesetztem Haken und ohne Griff anzeigen. Antippen von Name oder Haken bei „Sterne“ ändert nichts (**Auslegung**: kein Hinweis, da der feste Haken das bereits zeigt).
- Das System muss vor dem Namen jedes übrigen Kriteriums einen Griff „≡“ anzeigen.
- Das System muss die Kriterienliste aus der zentralen Kriteriendefinition erzeugen (**Auslegung**, wie REQ-114).

**Haken und Reihenfolge im Blatt**
- Wenn der Nutzer Name oder Haken eines Kriteriums außer „Sterne“ antippt, muss das System den Haken im Blatt umschalten; der Bereich „Bewertung“ ändert sich dadurch noch nicht.
- Wenn der Nutzer eine Zeile am Griff greift und nach oben oder unten zieht, muss das System die Zeile mitführen, die übrigen Zeilen ausweichen lassen und sie beim Loslassen an der neuen Stelle einordnen. Ziehen ist nur am Griff möglich (**Auslegung**, wie REQ-155).
- Das System darf kein Kriterium vor „Sterne“ einordnen; zieht der Nutzer eine Zeile über „Sterne“ hinaus, landet sie an zweiter Stelle (**Auslegung**).
- Das System muss auch Kriterien ohne Haken in der Reihenfolge führen und verschiebbar lassen. Wird ein Kriterium wieder eingeblendet, erscheint es an seinem Platz in der Reihenfolge (**Auslegung**, wie REQ-155).
- Es gibt keine Mindestanzahl weiterer Haken, weil „Sterne“ immer sichtbar ist (**Auslegung**).

**Speichern und Abbrechen**
- Wenn der Nutzer „Speichern“ antippt, muss das System Haken und Reihenfolge für dieses Buch dauerhaft über die Repository-Schnittstelle (ADR-0002) speichern, das Blatt schließen und im Bereich „Bewertung“ dieses Buches nur die angehakten Kriterien in der gespeicherten Reihenfolge anzeigen.
- Das System muss die gespeicherte Auswahl nach Verlassen der Buchdetails und nach einem Neustart der App wieder anwenden.
- Wenn der Nutzer „✕“ antippt, muss das System das Blatt schließen und alle Änderungen an Haken und Reihenfolge verwerfen; gespeicherte Auswahl und Bereich „Bewertung“ bleiben unverändert. Beim nächsten Öffnen zeigt das Blatt die gespeicherte Auswahl.
- Schließen über die Android-Zurück-Taste, Herunterziehen am Ziehgriff oder Tippen außerhalb des Blatts wirkt wie „✕“ (**Auslegung**, wie REQ-114). Bloßes Antippen des Ziehgriffs schließt nicht (**Auslegung**, wie REQ-114 AK-8).
- Hinweis zur Abweichung von REQ-155: Dort gilt eine neue Reihenfolge sofort ohne „Speichern“. Hier gilt nach CEO-Vorgabe auch die Reihenfolge erst mit „Speichern“.

**Pro Buch und Standard**
- Das System muss die Auswahl (Haken und Reihenfolge) je Buch getrennt führen; die Auswahl eines Buches wirkt nicht auf andere Bücher.
- Wenn für ein Buch keine eigene Auswahl gespeichert ist, muss das System alle 14 Kriterien in der Standardreihenfolge nach REQ-044 anzeigen (**Auslegung** Scrum Master, entspricht dem bisherigen Verhalten).
- Ein neu angelegtes Buch hat keine eigene Auswahl (**Auslegung**: keine Übernahme von einem anderen Buch).
- Kommt in der Entwicklung ein weiteres Kriterium hinzu, erscheint es bei Büchern mit eigener Auswahl angehakt am Ende der Reihenfolge (**Auslegung**, wie REQ-155 AK-6).

**Bewertungen bleiben erhalten**
- Das System darf beim Ausblenden eines Kriteriums dessen gesetzten Wert (REQ-045) nicht löschen oder verändern.
- Wenn ein ausgeblendetes Kriterium mit gesetztem Wert wieder eingeblendet und gespeichert wird, muss das System den bisherigen Wert samt Stufentext (REQ-048) wieder anzeigen.

**Wirkung auf andere Stellen** (**Auslegung**)
- Die Auswahl wirkt nur auf die Anzeige im Bereich „Bewertung“. Alle übrigen Stellen, die Bewertungswerte verwenden (z. B. die Sterne-Anzeige außerhalb des Bereichs „Bewertung“), bleiben unverändert. Da „Sterne“ nie ausgeblendet werden kann, ist die Sterne-Anzeige ohnehin nie betroffen.

## Akzeptanzkriterien

### AK-1 Filtersymbol öffnet das Blatt
- **Gegeben** die Buchdetails eines Buches ohne eigene Auswahl, Reiter „Rezension“ aktiv
- **Wenn** der Nutzer das Filtersymbol neben der Überschrift „Bewertung“ antippt
- **Dann** ist von unten ein Blatt mit dem Titel „Bewertungskriterien“, einem „✕“ links im Kopf und der Schaltfläche „Speichern“ geöffnet
- **Und** es enthält die 14 Kriterien in der Reihenfolge Sterne, Tempo, Weltenbau, Spice, Spannung, Action, Hauptfiguren, Nebenfiguren, Plot Twist, Tränen, Romantik, Humor, Grusel, Dialoge, jeweils mit gesetztem Haken

### AK-2 „Sterne“ fest oben
- **Gegeben** das Blatt ist geöffnet
- **Wenn** die Zeile „Sterne“ betrachtet und ihr Name bzw. Haken angetippt wird
- **Dann** steht „Sterne“ an erster Stelle, hat keinen Griff und der Haken bleibt gesetzt
- **Und** jede der übrigen 13 Zeilen hat einen Griff „≡“ vor dem Namen

### AK-3 Ausblenden mit „Speichern“
- **Gegeben** das Blatt ist geöffnet, alle Haken sind gesetzt
- **Wenn** der Nutzer die Haken bei „Spice“ und „Grusel“ entfernt und „Speichern“ antippt
- **Dann** ist das Blatt geschlossen
- **Und** der Bereich „Bewertung“ zeigt 12 Kriterien ohne „Spice“ und „Grusel“, die übrigen in unveränderter Reihenfolge

### AK-4 Reihenfolge mit „Speichern“
- **Gegeben** das Blatt ist geöffnet, Standardreihenfolge
- **Wenn** der Nutzer „Dialoge“ am Griff an die zweite Stelle zieht und loslässt
- **Dann** zeigt das Blatt Sterne, Dialoge, Tempo, Weltenbau, … , Grusel
- **Und** der Bereich „Bewertung“ zeigt noch die Standardreihenfolge
- **Und** nach Antippen von „Speichern“ zeigt der Bereich „Bewertung“ Sterne, Dialoge, Tempo, Weltenbau, … , Grusel

### AK-5 Nicht vor „Sterne“
- **Gegeben** das Blatt ist geöffnet, Standardreihenfolge
- **Wenn** der Nutzer „Humor“ am Griff über „Sterne“ hinaus ganz nach oben zieht und loslässt
- **Dann** steht „Sterne“ an erster und „Humor“ an zweiter Stelle

### AK-6 „✕“ verwirft alles
- **Gegeben** gespeichert ist keine eigene Auswahl; das Blatt ist geöffnet, der Nutzer hat den Haken bei „Tempo“ entfernt und „Dialoge“ an die zweite Stelle gezogen
- **Wenn** er „✕“ antippt (zweiter Durchlauf: Android-Zurück-Taste)
- **Dann** ist das Blatt geschlossen und der Bereich „Bewertung“ zeigt alle 14 Kriterien in der Standardreihenfolge
- **Und** beim erneuten Öffnen ist der Haken bei „Tempo“ gesetzt und „Dialoge“ steht an letzter Stelle

### AK-7 Wert bleibt beim Ausblenden erhalten
- **Gegeben** für ein Buch ist „Spice“ = 4 gesetzt
- **Wenn** der Nutzer „Spice“ ausblendet und speichert, später wieder anhakt und speichert
- **Dann** zeigt „Spice“ wieder den Wert 4 mit Stufentext „Ziemlich heiß“
- **Und** zwischenzeitlich bleibt der gespeicherte Wert von „Spice“ unverändert 4

### AK-8 Pro Buch getrennt
- **Gegeben** für Buch A sind „Spice“ ausgeblendet und „Dialoge“ an zweiter Stelle gespeichert, Buch B hat keine eigene Auswahl
- **Wenn** die Buchdetails von Buch B im Reiter „Rezension“ angezeigt werden
- **Dann** zeigt der Bereich „Bewertung“ alle 14 Kriterien in der Standardreihenfolge
- **Und** bei Buch A weiterhin die gespeicherte Auswahl

### AK-9 Dauerhaft gespeichert
- **Gegeben** der Stand von Buch A aus AK-8
- **Wenn** die App neu gestartet und die Buchdetails von Buch A geöffnet werden
- **Dann** fehlt „Spice“ im Bereich „Bewertung“ und „Dialoge“ steht an zweiter Stelle
- **Und** im Blatt ist der Haken bei „Spice“ nicht gesetzt und „Dialoge“ steht an zweiter Stelle

### AK-10 Ausgeblendetes Kriterium behält seinen Platz
- **Gegeben** für ein Buch ist „Tempo“ ausgeblendet und gespeichert, Reihenfolge sonst Standard
- **Wenn** der Nutzer „Dialoge“ an die zweite Stelle zieht, „Tempo“ wieder anhakt und „Speichern“ antippt
- **Dann** zeigt der Bereich „Bewertung“ Sterne, Dialoge, Tempo, Weltenbau, …

### AK-11 Ziehgriff antippen schließt nicht
- **Gegeben** das Blatt ist geöffnet
- **Wenn** der Nutzer den Ziehgriff nur antippt
- **Dann** bleibt das Blatt geöffnet

## Abgrenzung (nicht Teil dieses REQ)

- Eine app-weite Standardauswahl für alle Bücher oder das Übernehmen der Auswahl von einem Buch auf ein anderes.
- „Zurücksetzen“ auf die Standardreihenfolge.
- Eigene, neue Bewertungskriterien anlegen oder umbenennen.
- Löschen von Bewertungswerten beim Ausblenden.
- Optik über die genannten Inhalte hinaus; Gestaltung prüft der CEO im Prototyp.

## Qualitätsanforderungen

- Ziehen muss auf dem Handy mit einem Finger zuverlässig funktionieren, ohne dass das Blatt dabei scrollt oder sich schließt (wie REQ-155; Prüfung durch den CEO in der APK, kein AK).
- Bei 14 Zeilen muss die Liste im Blatt scrollbar sein, sodass „Speichern“ und „✕“ erreichbar bleiben (**Auslegung**; Prüfung durch den CEO im Prototyp, kein AK).

## Abhängigkeiten

- **REQ-044:** Filtersymbol und Standardreihenfolge (Folge-Mini-Änderung dort: Anforderung zum Filtersymbol, AK-2 und AK-4 angepasst).
- **REQ-045:** Werte bleiben gespeichert; Folge-Mini-Änderung dort: Abgrenzung aktualisiert.
- **REQ-046, REQ-048:** Icons, Farben, Stufentexte unverändert.
- **REQ-114, REQ-155:** Muster des Blatts (Haken, Griff, Ziehen). Abweichung: Reihenfolge erst mit „Speichern“, „✕“ links.
- ADR-0002 (Repository-Schnittstelle), REQ-034 (Buchdatenspeicherung).

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-16 | Erstellt aus CEO-Entscheidungen vom 2026-12-16 (Filtersymbol öffnet Blatt, Haken und Griff, „Sterne“ fest oben, pro Buch, Werte bleiben, „Speichern“ und „✕“ links). Auslegung Scrum Master: ohne eigene Auswahl alle 14 in Standardreihenfolge. Eigene Auslegungen markiert (Titel, Lage „Speichern“, nicht vor „Sterne“, Schließen-Wege, neues Kriterium am Ende, Wirkung nur im Bereich „Bewertung“). Beauftragt (wörtlich): „starte mit der Umsetzung“. Status „Abgestimmt“ | Anforderungsmanager |
