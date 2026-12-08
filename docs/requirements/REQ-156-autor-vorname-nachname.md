---
id: REQ-156
titel: Autor getrennt nach Vorname und Nachname (ein Autor je Buch), Anzeige wählbar in Profil › „Autorennamen“, Migration, alle Eingabewege, Anzeigen, Suche, Duplikatprüfung und Sortierungen
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **Vor- und Nachname eines Autors getrennt erfassen und wählen, ob die App „Vorname Nachname“ oder „Nachname, Vorname“ zeigt**, damit **Sortierung und Gruppierung nach Nachname immer stimmen und die Anzeige meinem Geschmack entspricht**.

Quelle: Nacharbeit 0.16.1, Punkt 12 (`sprints/sprint-16/nacharbeit-0.16.1.md`), vom CEO als Fix gewertet. CEO (2026-12-07): Autor getrennt nach Vorname und Nachname, ein Autor pro Buch; Anzeige wählbar im Profil › App, neue Zeile „Autorennamen“, „Vorname Nachname“ oder „Nachname, Vorname“, Standard „Vorname Nachname“. Beauftragt (wörtlich, 2026-12-07): „starte komplett mit der Umsetzung“.

## Anforderung (Satzschablone)

**Daten**
- Das System muss je Buch höchstens einen Autor mit den beiden optionalen Feldern „Vorname“ und „Nachname“ dauerhaft über die Repository-Schnittstelle speichern (ADR-0002). Ein Buch hat einen Autor, wenn mindestens eines der Felder nicht leer ist. Führende und folgende Leerzeichen werden entfernt (**Auslegung**).
- Das bisherige einzelne Autorfeld (REQ-008) entfällt nach der Migration.

**Migration** (SQLite in der APK und IndexedDB im Web, beim ersten Start nach dem Update, ohne Datenverlust)
- **Unklarer Fall:** Der Text enthält mehrere Autoren oder Zusätze. Das System legt den vollständigen Text unverändert ins Feld „Nachname“, „Vorname“ bleibt leer. Der Nutzer kann ihn in den Buchdetails korrigieren.
  - **Auslegung (Erkennung):** Als unklar gilt ein Text mit mehr als einem Komma, mit einem der Trenner „ und “, „ and “, „ & “, „;“ oder „/“, mit Klammern oder mit Kürzeln wie „Hrsg.“ oder „(Hg.)“. Ebenfalls unklar ist ein Text mit genau einem Komma, bei dem vor und nach dem Komma jeweils mehr als ein Wort steht.
- **Eindeutiger Fall „Nachname, Vorname“:** Steht genau ein Komma im Text, wird am Komma geteilt: davor der Nachname, danach der Vorname.
- **Sonstiger eindeutiger Fall:** Das letzte Wort ist der Nachname, alle Wörter davor sind der Vorname. Ein einzelnes Wort wird zum Nachnamen.
- Ein Buch ohne Autor bleibt ohne Autor. Kein Zeichen des bisherigen Autors geht verloren.

**Anzeige**
- Das System muss in der Karte „App“ der Seite „Profil“ (REQ-066) die Zeile „Autorennamen“ direkt unter „Logo“ zeigen (**Auslegung**: Platz). Rechts steht die aktuelle Wahl mit Pfeil, z. B. „Vorname Nachname ›“.
- Antippen öffnet ein Blatt „Autorennamen“ im Stil des Fensters „Bücherziel“ (REQ-125) mit den Einträgen „Vorname Nachname“ und „Nachname, Vorname“. Die aktive Wahl trägt einen Haken in „Primär“; Antippen übernimmt sofort und dauerhaft (**Auslegung**: Muster REQ-125).
- Standard ist „Vorname Nachname“.
- Das System muss jeden Autor überall im gewählten Format anzeigen: „Rebecca Yarros“ bzw. „Yarros, Rebecca“. Das gilt für Buchlisten und Übersichten, Buchdetails, Startseite, Reiter „Bibliothek“ und 3D-Ansicht, Statistik, Auswahl- und Suchfenster (z. B. Bücherauswahl, Rückfrage der Duplikatprüfung) sowie Gruppenüberschriften nach Autor.
- Fehlt ein Teil, zeigt das System nur den vorhandenen Teil ohne Komma, z. B. „Homer“. Fehlen beide, gilt das Buch als ohne Autor (Platzhalter „unbekannter Autor“ in den Buchdetails, REQ-094).

**Eingabewege**
- Manueller Eintrag (REQ-030, REQ-060): Statt eines Autorfelds gibt es die Felder „Vorname“ und „Nachname“ (**Auslegung**: Reihenfolge Vorname, dann Nachname).
- Buchdetails (REQ-094): Antippen des Autors öffnet das Blatt mit den Feldern „Vorname“ und „Nachname“, vorbefüllt. „Sichern“ speichert beide. Sind beide leer, wird der Autor entfernt.
- Barcode-Scan (REQ-062) und Online-Suche (REQ-116, REQ-117, REQ-130) mit DNB, Open Library und Google Books: Liefert eine Quelle mehrere Autoren, übernimmt das System nur den ersten. Seinen Namen teilt es nach den Regeln der Migration auf und befüllt damit die beiden Felder des Manuellen Eintrags (**Auslegung**: gleiche Regeln). Liefert die Quelle Vor- und Nachname getrennt, übernimmt das System sie direkt (**Auslegung**).

**Suche**
- Wo nach Autor gesucht wird (z. B. Bücherauswahl, REQ-137), muss das System Vorname, Nachname und beide Reihenfolgen finden: „yarros“, „rebecca“, „rebecca yarros“ und „yarros rebecca“ finden „Rebecca Yarros“ (**Auslegung**). Groß- und Kleinschreibung zählen nicht.

**Duplikatprüfung (REQ-126)**
- Der Autorenvergleich nutzt Vorname und Nachname zusammen in der Reihenfolge „Vorname Nachname“, angeglichen wie in REQ-126 (**Auslegung**). Damit ist „Rebecca | Yarros“ gleich „ | Rebecca Yarros“.

**Sortierungen und Gruppierung**
- „Nach Autor“ (REQ-145) und die Gruppierung „Autoren“ (REQ-137) sortieren nach „Nachname“, dann nach „Vorname“, A–Z, ohne Groß-/Kleinschreibung.
- „Vorname“ (REQ-145) sortiert nach „Vorname“, dann nach „Nachname“. Fehlt der Vorname, zählt der Nachname an seiner Stelle (**Auslegung**).
- Bücher ohne Autor stehen jeweils zuletzt.
- Die Sortierung hängt nicht vom gewählten Anzeigeformat ab.

## Akzeptanzkriterien

### AK-1 Manueller Eintrag mit zwei Feldern
- **Gegeben** das Blatt „Manueller Eintrag“ ist offen
- **Wenn** der Nutzer Titel, Seitenzahl, Vorname „Rebecca“ und Nachname „Yarros“ einträgt und „Hinzufügen“ antippt
- **Dann** hat das neue Buch den Vornamen „Rebecca“ und den Nachnamen „Yarros“, die Buchdetails zeigen „Rebecca Yarros“, auch nach einem Neustart

### AK-2 Ändern und Leeren in den Buchdetails
- **Gegeben** ein Buch mit „Ann“ | „Leckie“
- **Wenn** der Nutzer den Autor antippt
- **Dann** zeigt das Blatt „Vorname“ „Ann“ und „Nachname“ „Leckie“
- **Und** nach Ändern auf „Anne“ und „Sichern“ zeigt die Autorzeile „Anne Leckie“
- **Und** nach Leeren beider Felder und „Sichern“ steht „unbekannter Autor“

### AK-3 Zeile „Autorennamen“
- **Gegeben** keine gespeicherte Wahl
- **Wenn** der Nutzer die Karte „App“ im Profil betrachtet und „Autorennamen“ antippt
- **Dann** steht „Autorennamen“ direkt unter „Logo“ mit „Vorname Nachname ›“
- **Und** das Blatt zeigt „Vorname Nachname“ (Haken) und „Nachname, Vorname“
- **Und** nach Antippen von „Nachname, Vorname“ trägt dieser den Haken, auch nach einem Neustart

### AK-4 Anzeige überall im gewählten Format
- **Gegeben** „Fourth Wing“ von „Rebecca“ | „Yarros“ ist *am lesen*, im Jahr beendet und ausgestellt; „Nachname, Vorname“ ist gewählt
- **Wenn** der Nutzer Buchdetails, Seite „Bücher“, Startseite („Gerade am Lesen“), die 3D-Ansicht aus dem Regal und die Bücherauswahl betrachtet
- **Dann** steht überall „Yarros, Rebecca“
- **Und** nach Wechsel auf „Vorname Nachname“ steht überall „Rebecca Yarros“

### AK-5 Fehlender Teil ohne Komma
- **Gegeben** „Nachname, Vorname“ ist gewählt; Buch A hat nur den Nachnamen „Homer“, Buch B nur den Vornamen „Sappho“
- **Wenn** die Buchdetails angezeigt werden
- **Dann** steht bei A „Homer“ und bei B „Sappho“, jeweils ohne Komma

### AK-6 Migration eindeutiger Fälle
- **Gegeben** vor dem Update die Autoren „Rebecca Yarros“, „Yarros, Rebecca“, „J. R. R. Tolkien“, „Homer“ und ein Buch ohne Autor, gespeichert in SQLite bzw. (zweiter Durchlauf) IndexedDB
- **Wenn** die App nach dem Update startet
- **Dann** sind Vorname | Nachname: „Rebecca“ | „Yarros“, „Rebecca“ | „Yarros“, „J. R. R.“ | „Tolkien“, leer | „Homer“; das letzte Buch hat keinen Autor

### AK-7 Migration unklarer Fälle
- **Gegeben** vor dem Update die Autoren „Neil Gaiman, Terry Pratchett“, „Ilona Andrews & Gordon Andrews“, „Le Guin, Ursula K.“ und „Grimm (Hrsg.)“
- **Wenn** die App nach dem Update startet
- **Dann** steht jeweils der vollständige Text unverändert im Feld „Nachname“, „Vorname“ ist leer
- **Und** in den Buchdetails lässt er sich auf zwei Felder aufteilen

### AK-8 Barcode-Scan und Online-Suche
- **Gegeben** ein Treffer liefert die Autoren „Rebecca Yarros“ und „Jane Doe“, ein zweiter „Yarros, Rebecca“
- **Wenn** der Nutzer den ersten bzw. zweiten Treffer übernimmt
- **Dann** zeigt der Manuelle Eintrag jeweils Vorname „Rebecca“ und Nachname „Yarros“; „Jane Doe“ wird nicht übernommen

### AK-9 Suche
- **Gegeben** „Gamma“ von „Rebecca“ | „Yarros“, die Bücherauswahl ist offen
- **Wenn** der Nutzer „rebecca“, „yarros“, „rebecca yarros“ bzw. „yarros rebecca“ sucht
- **Dann** zeigt die Liste jeweils „Gamma“

### AK-10 Duplikatprüfung
- **Gegeben** vorhanden ist „Fourth Wing“ von „Rebecca“ | „Yarros“ ohne ISBN
- **Wenn** der Nutzer ohne ISBN „Fourth Wing“ mit Vorname leer und Nachname „Rebecca Yarros“ hinzufügen will, im zweiten Durchlauf mit „Jennifer L.“ | „Armentrout“
- **Dann** erscheint im ersten Durchlauf die Rückfrage (REQ-126), im zweiten nicht

### AK-11 Sortierung und Gruppierung
- **Gegeben** „Eins“ von „Anna“ | „Zeller“, „Zwei“ von „Bernd“ | „Adler“, „Drei“ von „Carl“ | „Adler“, „Vier“ ohne Autor; „Nachname, Vorname“ ist gewählt
- **Wenn** der Nutzer beim Einräumen „Nach Autor“, danach „Vorname“ antippt (REQ-145) und in der Bücherauswahl die Pille „Autoren“ wählt (REQ-137)
- **Dann** ist die Reihenfolge zuerst „Zwei“, „Drei“, „Eins“, „Vier“, danach „Eins“, „Zwei“, „Drei“, „Vier“
- **Und** die Gruppen heißen in dieser Reihenfolge „Adler, Bernd“, „Adler, Carl“, „Zeller, Anna“

## Abgrenzung (nicht Teil dieses REQ)

- Mehrere Autoren je Buch, Rollen (Übersetzer, Herausgeber).
- Automatische Korrektur unklarer Fälle nach der Migration.

## Qualitätsanforderungen

- Kein Datenverlust bei der Migration (AK-6, AK-7, Update-Test der CI).
- Aufteilung und Formatierung des Namens müssen als reine Logik ohne Oberfläche testbar sein (**Auslegung**).
- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).

## Abhängigkeiten

- **REQ-008** (Buchdaten), **REQ-094** (Blatt Autor; angepasst), **REQ-126** (Duplikatprüfung; angepasst), **REQ-137, REQ-145** (Gruppierung, Sortierungen; angepasst), **REQ-030, REQ-060, REQ-062, REQ-116, REQ-117, REQ-130** (Eingabewege), **REQ-028, REQ-037, REQ-102, REQ-133, REQ-074** (Anzeigen), **REQ-066, REQ-125** (Profil, Blattmuster), ADR-0002.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-07 | Erstellt aus Nacharbeit 0.16.1, Punkt 12 (vom CEO als Fix gewertet). CEO (2026-12-07): Vor- und Nachname getrennt, ein Autor pro Buch, Zeile „Autorennamen“, Standard „Vorname Nachname“. Auslegungen der Nacharbeit (Migration am Komma bzw. letztes Wort, unklare Fälle ins Nachnamen-Feld, fehlender Teil ohne Komma, nur erster Autor) und eigene (Erkennung unklarer Fälle, Platz der Zeile, Blattmuster, Feldreihenfolge, Aufteilung der Online-Treffer, Suche in beiden Reihenfolgen, Duplikatvergleich, Sortierung „Vorname“ ohne Vorname). Beauftragt (wörtlich): „starte komplett mit der Umsetzung“. Status „Abgestimmt“ | Anforderungsmanager |
