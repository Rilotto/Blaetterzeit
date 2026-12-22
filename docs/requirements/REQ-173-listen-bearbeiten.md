---
id: REQ-173
titel: Genres, Tropes und Inhaltswarnungen bearbeiten – umbenennen, verschieben, löschen
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **Einträge und Abschnitte der Listen ändern und löschen**, damit **nur das darin steht, was ich brauche**.

Quelle: `sprints/sprint-18/plan-0.18.3.md`; Konzept vom CEO am 2026-12-22 bestätigt, Umsetzung beauftragt („1. ja 2. ja“). „**Auslegung**“ hat der CEO noch nicht gesehen.

Bilder: [Genres bearbeiten](referenzen/KONZEPT-018-3-3_Genres_bearbeiten.png) (der Stift fehlt dort, er steht wie in Bild 8 neben dem Papierkorb), [Rückfrage](referenzen/KONZEPT-018-3-4_Loeschen_Rueckfrage.png), [Tropes bearbeiten](referenzen/KONZEPT-018-3-8_Tropes_bearbeiten.png). Der Hinweis „Hier löschst du Genres, die du nicht brauchst.“ aus Bild 3 entfällt, weil man dort auch umbenennt und Bild 8 keinen hat (**Auslegung**).

## Anforderung (Satzschablone)

**Fenster**
- Wenn der Nutzer im Auswahlfenster (REQ-170) neben „Alle“ auf „Bearbeiten“ tippt, muss das System „Genres bearbeiten“, „Tropes bearbeiten“ bzw. „Inhaltswarnungen bearbeiten“ öffnen, mit „✕“ und Suchfeld („Genre suchen“ / „Trope suchen“ / „Warnung suchen“).
- Je Eintrag muss eine Zeile Name, Verwendung („in 4 Büchern“, „in 1 Buch“, „nicht verwendet“), Stift und Papierkorb zeigen. Das gilt auch für mitgelieferte Einträge.
- Genres stehen A–Z. Tropes und Inhaltswarnungen stehen nach Abschnitten, darin A–Z (**Auslegung**); die Abschnitte sind beim Öffnen eingeklappt (**Auslegung**, wie Bild 8), auch leere erscheinen (**Auslegung**), außer ein leeres „Allgemein“ bei Inhaltswarnungen (REQ-171).
- Abschnitte haben ebenfalls Stift und Papierkorb, außer „Allgemein“. Am Ende steht „+ Neuer Abschnitt“; es öffnet das Fenster „Neuer Abschnitt“ mit „Name“ und „Hinzufügen“ (**Auslegung**: Fenster und Texte).
- Beim Suchen erscheinen die Treffer als eine Liste von Zeilen ohne Abschnitte (**Auslegung**, wie REQ-170).

**Stift**
- Der Stift muss ein Fenster zum Ändern des Namens öffnen, bei Tropes und Inhaltswarnungen auch zum Wechsel des Abschnitts, bei Abschnitten nur für den Namen. Titel „Genre ändern“, „Trope ändern“, „Warnung ändern“, „Abschnitt ändern“, Knopf „Sichern“ (**Auslegung**: Texte). „+ Neuer Abschnitt“ gibt es auch dort (**Auslegung**, wie REQ-171).
- Der neue Name muss bei allen Büchern und bei den Favoriten gelten, an derselben Stelle der Reihenfolge (**Auslegung**).
- Duplikate (Vergleich wie REQ-171) muss das System mit „Gibt es schon“ ablehnen. Der eigene bisherige Name zählt nicht als Duplikat, „chick lit“ → „Chick-Lit“ ist also möglich (**Auslegung**). Für Namen gelten die Regeln aus REQ-171.
- „Gibt es schon“ prüft beim Umbenennen nur die gespeicherte Liste. Steht der neue Name nur bei Büchern (REQ-170, „Einträge außerhalb der Liste“), werden beide zusammengeführt (**Auslegung**, Entwickler).

**Papierkorb**
- Bei einem Eintrag muss die Rückfrage „‚Chick-Lit‘ wirklich löschen?“ mit „Löschen“ und „Abbrechen“ erscheinen, bei Verwendung mit dem Zusatz „Das Genre wird auch bei 4 Büchern entfernt.“ Bei Tropes beginnt er mit „Der Trope“, bei Inhaltswarnungen mit „Die Warnung“, bei einem Buch heißt es „bei 1 Buch“ (**Auslegung**). „Löschen“ entfernt den Eintrag aus Liste, Büchern und Favoriten.
- Bei einem Abschnitt muss die Rückfrage „‚Western‘ wirklich löschen?“ erscheinen; enthält er etwas, mit dem Zusatz „Seine Einträge kommen nach ‚Allgemein‘.“ (**Auslegung**: Zusatz). „Löschen“ entfernt nur den Abschnitt; seine Einträge stehen danach in „Allgemein“ und bleiben bei Büchern und Favoriten.

**Wirkung**
- Änderungen müssen sofort und dauerhaft gelten; „✕“ im Auswahlfenster macht sie nicht rückgängig.
- Die laufende, ungesicherte Auswahl im Auswahlfenster muss mitziehen: Umbenanntes bleibt unter dem neuen Namen gewählt, Gelöschtes entfällt.
- Schlägt das Speichern einer Änderung fehl, muss das System „Konnte nicht gespeichert werden“ bzw. beim Löschen „Konnte nicht gelöscht werden“ zeigen und alles zurücksetzen: Liste, Favoriten und Bücher sind wie vorher (**Auslegung**, Entwickler).
- Ein bereits laufendes oder späteres Speichern der geöffneten Buchdetails darf den alten Namen bzw. den gelöschten Eintrag nicht wiederherstellen.
- Die Listen sind unabhängig: Änderungen am Trope „War“ betreffen nicht die Inhaltswarnung „War“.

## Akzeptanzkriterien

### AK-1 Genres bearbeiten
- **Gegeben** „Fantasy“ ist in 4 Büchern, „Krimi“ in 1, „Drama“ in keinem
- **Wenn** der Nutzer im Genre-Fenster „Bearbeiten“ antippt
- **Dann** stehen in „Genres bearbeiten“ alle Genres A–Z, auch die mitgelieferten, je mit Stift und Papierkorb
- **Und** dort steht „in 4 Büchern“, „in 1 Buch“ bzw. „nicht verwendet“; „krimi“ im Suchfeld zeigt nur die Zeile „Krimi“

### AK-2 Tropes nach Abschnitten
- **Gegeben** „Tropes bearbeiten“
- **Wenn** das Fenster betrachtet wird
- **Dann** haben alle Abschnitte außer „Allgemein“ Stift und Papierkorb, am Ende steht „+ Neuer Abschnitt“
- **Und** nach dem Aufklappen eines Abschnitts stehen seine Tropes A–Z mit Verwendung, Stift und Papierkorb

### AK-3 Umbenennen
- **Gegeben** „Chick-Lit“ ist Favorit, zwei Büchern zugeordnet und im Auswahlfenster ungesichert gewählt
- **Wenn** der Nutzer es über den Stift in „Frauenroman“ ändert und sichert
- **Dann** heißt es in Liste, Favoriten, laufender Auswahl und bei beiden Büchern „Frauenroman“, auch nach Neustart, „Chick-Lit“ gibt es nirgends mehr
- **Und** die Reihenfolge der Genres bei den Büchern ist unverändert

### AK-4 Duplikat beim Umbenennen
- **Gegeben** das Fenster zum Ändern von „Krimi“ bzw. (zweiter Durchlauf) des Abschnitts „Ton“
- **Wenn** der Nutzer „thriller“ bzw. „horror“ einträgt und sichert
- **Dann** steht dort „Gibt es schon“, das Fenster bleibt offen, nichts ist geändert
- **Und** „KRIMI“ wird für „Krimi“ angenommen

### AK-5 Abschnitt wechseln
- **Gegeben** „Small town“ im Abschnitt „Romanze“ ist drei Büchern zugeordnet
- **Wenn** der Nutzer über den Stift „Horror“ wählt und sichert
- **Dann** steht „Small town“ nur noch in „Horror“, die drei Bücher haben den Trope weiterhin

### AK-6 Eintrag löschen
- **Gegeben** „Chick-Lit“ ist Favorit, 4 Büchern zugeordnet und im Auswahlfenster ungesichert gewählt; „Drama“ ist nicht verwendet
- **Wenn** der Nutzer bei „Chick-Lit“ den Papierkorb antippt
- **Dann** steht dort „‚Chick-Lit‘ wirklich löschen? Das Genre wird auch bei 4 Büchern entfernt.“, bei „Drama“ nur die Frage
- **Und** nach „Löschen“ fehlt „Chick-Lit“ in Liste, Favoriten, laufender Auswahl und bei allen 4 Büchern, auch nach Neustart; nach „Abbrechen“ ist nichts geändert

### AK-7 Abschnitt löschen
- **Gegeben** der Abschnitt „Western“ mit „Cowboy“, der einem Buch zugeordnet ist
- **Wenn** der Nutzer den Abschnitt löscht und bestätigt
- **Dann** gibt es „Western“ nicht mehr, „Cowboy“ steht in „Allgemein“ und ist dem Buch weiterhin zugeordnet

### AK-8 Abschnitt umbenennen und anlegen
- **Gegeben** „Tropes bearbeiten“
- **Wenn** der Nutzer „Ton“ in „Stimmung“ umbenennt und über „+ Neuer Abschnitt“ „Western“ anlegt
- **Dann** enthält „Stimmung“ die sieben Tropes von „Ton“, und „Western“ steht leer vor „Allgemein“, auch nach Neustart
- **Und** im Auswahlfenster erscheint das leere „Western“ nicht

### AK-9 Sofort wirksam, kein Überschreiben
- **Gegeben** die Buchdetails eines Buches mit „Chick-Lit“ sind offen, unmittelbar vor dem Umbenennen bzw. Löschen wurde dort eine andere Angabe geändert
- **Wenn** der Nutzer „Chick-Lit“ umbenennt bzw. löscht, das Auswahlfenster mit „✕“ schließt und danach eine weitere Angabe ändert
- **Dann** zeigen Buchdetails und Speicher den neuen Namen bzw. kein „Chick-Lit“, und beide anderen Änderungen sind gespeichert

### AK-10 Listen unabhängig
- **Gegeben** ein Buch mit Trope „War“ und Inhaltswarnung „War“
- **Wenn** der Nutzer den Trope „War“ löscht
- **Dann** hat das Buch weiterhin die Inhaltswarnung „War“, und sie steht weiterhin in deren Liste

## Abgrenzung (nicht Teil dieses REQ)

- Abschnitte umsortieren, mehrere Einträge zusammenführen, mitgelieferte Listen wiederherstellen.

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).

## Abhängigkeiten

- **REQ-170, REQ-171, REQ-172, REQ-174**, **REQ-127** (Muster der Rückfrage), ADR-0002.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-22 | Erstellt aus den CEO-Entscheidungen vom 2026-12-22 (Plan 0.18.3), Konzept bestätigt und beauftragt („1. ja 2. ja“). Auslegungen markiert. Status „In Umsetzung“ (Festlegung Scrum Master) | Anforderungsmanager |
| 2026-12-22 | Auslegungen des Entwicklers ergänzt: Hinweise und Zurücksetzen bei Speicherfehlern, Zusammenführen beim Umbenennen. AKs unverändert | Anforderungsmanager |
| 2026-12-22 | Umgesetzt und getestet (Testbericht 0.18.3), Status „Implementiert“ | Scrum Master |
