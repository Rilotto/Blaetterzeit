# Sprint 16 – Nacharbeit, Version 0.16.1 (Start 2026-12-07)

**Branch:** `fix/0.16.1`, basiert auf `main` (Version 0.16.0, PR #19). Kein Branch ist ahead.
**Auftrag CEO (2026-12-07):** Feedback zur APK 0.16.0 sammeln, besprechen und gesammelt umsetzen. Danach Prototyp, dann APK 0.16.1. Neue Funktionen kommen erst in 0.17.0. „starte komplett mit der Umsetzung“
**Quelle:** Projekt-Dokument `claude/feedback-0.16.1.md`, inhaltlich unten übernommen. Höchste REQ-Nummer vor Start: REQ-148.
**Punkt 9:** Der CEO verzichtet auf die vorherige Abgleich-Liste („komplett mit der Umsetzung“). Der Entwickler gleicht selbst mit dem klassischen Stil ab und listet die Änderungen im Review. Der CEO prüft sie im Prototyp.

## Punkte

### 1 – Bibliothek, Kopf: Schrift hell oder dunkel (Wunsch, voller Weg)
- Pro Bibliothek ist die Kopfschrift **hell oder dunkel**, einstellbar im Fenster **„Aussehen“**.
- Das gilt für Titel, Bücheranzahl, das Pfeilchen und die Kopfknöpfe (✕, Fertig, Lupe, Plus, Zauberstab).
- **Standard ist immer dunkel.**
- **Auslegung:**
  - Die Einstellung gehört nicht zum Profil-Standard (REQ-148).
  - Neue und bestehende Bibliotheken starten dunkel.
  - Sie ist Teil des Entwurfs und wird mit „Fertig“ gespeichert.
- Erweitert REQ-147 und REQ-133.

### 2 – Bücher, Pille „Für dich“: Reihenfolge (Wunsch, voller Weg)
- Im Blatt „‚Für dich‘ anpassen“ (REQ-114) steht vor jedem Abschnittsnamen ein Griff ≡. Per Drag and Drop ändert sich die Reihenfolge, der Haken zum Ein- und Ausblenden bleibt.
- **Auslegung:**
  - Die Reihenfolge gilt sofort auf der Seite „Bücher“ und wird dauerhaft gespeichert.
  - Ausgeblendete Abschnitte behalten ihren Platz.
  - Es gibt kein „Zurücksetzen“.

### 3 – Buchdetails, Menü „Aktuelle Seite“: Nachtragen mit Datum (Wunsch, voller Weg; CEO: „super wichtig“)
- Unter dem Eingabefeld (REQ-024) steht neu die Zeile **„Gelesen am“**, **Standard heute**.
- Antippen klappt eine **Monatsansicht** auf:
  - ‹ › blättert den Monat.
  - Zukünftige Tage sind gesperrt.
  - Heute ist umrandet.
  - Ein Punkt markiert Tage, an denen es für dieses Buch eine Sitzung gibt (**Auslegung**).
- **Nur Datum**, keine Uhrzeit.
- **Auslegung:** Die Sitzung erhält eine feste Uhrzeit des gewählten Tages, z. B. 12:00, damit die Statistik sie dem Tag zuordnet.
- **Nachtrag zwischen Sitzungen** (CEO „ja“): Ist heute schon Seite 250 eingetragen und wird für gestern 214 nachgetragen, bleibt die aktuelle Seite bei 250. Gestern zählt als Lesetag mit den Seiten bis 214.
  - Statistik, Lesetage, Serie und Kalender (REQ-026, 027, 084, 086–089) rechnen mit der zeitlichen Reihenfolge der Sitzungen.
  - Die Seiten eines Tages ergeben sich aus der Differenz zur vorherigen Sitzung.
- **Gestaltung** (CEO wörtlich): „Bitte perfekt runde Kreise, keine Ellipsen. Lieber den Kalender etwas kleiner (immer rechtsbündig!)“
  - Alle Tagesmarkierungen sind exakt kreisrund, also gleich breit und hoch.
  - Der Kalender ist etwas kleiner und rechtsbündig unter der Zeile.

### 4 – Buchdetails, Rezension/Rating: Abstände (Mini-Änderung)
- Die Abstände zwischen den Bewertungs-Icons werden auf **2/3** der heutigen Werte verkleinert.
- Den gewonnenen Platz bekommen die Texte (z. B. „Hauptfiguren“), **ohne Textumbruch**.
- **Auslegung:** Passt ein Text trotzdem nicht in eine Zeile, wird er wie bisher getrennt.

### 5 – Buchdetails, Ausgabe › Band: Kommazahlen (Wunsch, voller Weg)
- Zwischenbände sind möglich, z. B. **3,5**.
- Das Feld `buch.bandnummer` ist heute `INTEGER`, deshalb ist eine **Migration** nötig (SQLite und IndexedDB).
- **Auslegung:**
  - höchstens eine Nachkommastelle
  - Eingabe mit Komma oder Punkt
  - Anzeige mit Komma, ganze Zahlen ohne „,0“
  - Sortierung numerisch (3 < 3,5 < 4)
- Betrifft REQ-112, 056, 060, 062, die Saga-Sortierung und Einräumen (REQ-145).

### 6 – Start, Jahresziel-Kachel: Regalbreite (FEHLER)
- Abweichung von **REQ-124**: Das Brett muss höchstens so breit wie die Kachel sein, beide Wandwinkel sind sichtbar, nur die Bücher scrollen waagerecht.
- Ist-Zustand: Das Brett läuft mit den Büchern über den Rand, der zweite Winkel fehlt.
- Der Tester ergänzt einen Test, der die **Brettbreite** prüft, nicht nur die Breite der Kachel.

### 7 – Start, „Gerade am Lesen“: Prozent (Mini-Änderung an REQ-102)
- **Variante B** (CEO): Rechts neben dem Balken steht groß **„72 %“** in Primär (Serife). Darunter steht in „Schrift tertiär“ **„Seite 618 von 864“**, das ersetzt „618 / 864“.
- **Auslegung:**
  - ganze Prozent, kaufmännisch gerundet
  - im %-Modus ebenfalls „Seite x von y“
  - ohne Seitenanzahl keine Zeile

### 8 – Bibliothek: Navigationsleiste überlagert (FEHLER)
- Fenster und Leisten am unteren Rand im Reiter Bibliothek liegen unter der Android/Samsung-Navigationsleiste (Screenshot: „Hinzufügen“ unter den Systemtasten).
- Für **alle** betroffenen Elemente den sicheren Bereich beachten, wie es die übrigen Fenster der App bereits tun:
  - Bücherauswahl
  - Bearbeitungsleiste
  - Werkzeugleiste und Hinweis
  - Aussehen
  - Einräumen
  - Bretter
  - Bibliotheksmenü
  - Rückfrage
- Der Tester ergänzt einen Test.

### 9 – Bibliothek: Look and Feel im klassischen Stil (Wunsch, voller Weg)
- Der ganze Reiter kommt in den **klassischen Blätterzeit-Stil** der übrigen Reiter, **schmal und platzsparend**. Feuilleton ist **nicht** der Maßstab.
- Abzugleichen:
  - Pillen, Fenster von unten, Knöpfe, Eingabefelder, Haken
  - Schrift, Abstände, Karten, Schatten
  - zentrale Farben
- **Vorgabe Werkzeugleiste** (vom CEO angenommen):
  - eine helle, abgerundete Karte mit warmem Schatten
  - darin „+ Bücher hinzufügen“ als Primär-Pille
  - darunter die Werkzeuge mit Icon **und Beschriftung**: Verschieben, Einräumen, Deko, Aussehen, Bretter
  - das aktive Werkzeug in einer Sekundär-Pille, wie „Start“ in der Navigation
  - der Hinweis in einer Ghost-Karte mit gut lesbarer Schrift
- Pillen im Auswahlfenster, Bibliotheksmenü, Bearbeitungsleiste, Aussehen, Einräumen und Bretter wie in den übrigen Reitern.

### 10 – Bibliothek, Bücherauswahl: alle an/ab (Wunsch, voller Weg)
- „Alle drin“ (REQ-137) wird zum Umschalter **„Alle drin“ / „Alle raus“**.
- Er wirkt nur auf die angezeigten Bücher: aktuelle Pille, Sammlung, Suche, Ausblenden-Schalter.
- Sind alle angezeigten Bücher angehakt, heißt er „Alle raus“.
- Wirksam wird die Auswahl wie bisher erst mit „Hinzufügen“.

### 11 – Regalbretter ohne Halterung (Wunsch, voller Weg)
- Dritte Brett-Variante **„Ohne Halterung“** neben „Schlicht“ und „Filigran“: das Brett ohne die Wandwinkel.
- Wählbar beim Bücherziel (Profil › Regalbretter, REQ-125), im Fenster „Aussehen“ jeder Bibliothek (REQ-147) und im Standard-Aussehen (REQ-148).
- Die bestehende Auswahl bleibt erhalten.

### 12 – Autor: Vor- und Nachname getrennt (vom CEO als Fix gewertet, voller Weg, größter Punkt)
- Der Autor wird getrennt nach **Vorname** und **Nachname** gespeichert, **ein Autor pro Buch**.
- **Anzeige** wählbar im Profil › App, neue Zeile **„Autorennamen“**: „Vorname Nachname“ oder „Nachname, Vorname“. **Standard: „Vorname Nachname“.**
- **Betroffen:**
  - Buchmodell und Migration (SQLite, IndexedDB)
  - alle Eingabewege: manuell, Barcode-Scan, Online-Suche mit DNB/Open Library/Google Books, Bearbeiten in den Buchdetails mit zwei Feldern
  - alle Anzeigen: Listen, Details, Start, Bibliothek, 3D-Ansicht, Statistik, Auswahlfenster, Sagas/Autoren-Gruppierung
  - Suche
  - Duplikatprüfung (REQ-126)
  - Sortierungen „Nach Autor“ (Nachname) und „Vorname“ (REQ-145)
- **Auslegung:**
  - Die Migration teilt eindeutige Fälle auf: „Nachname, Vorname“ am Komma, sonst gilt das letzte Wort als Nachname.
  - Unklare Fälle (mehrere Autoren, Zusätze) landen vollständig im Nachnamen-Feld und sind in den Buchdetails korrigierbar. Es geht nichts verloren.
  - Fehlt ein Teil, wird nur der vorhandene Teil ohne Komma angezeigt.
  - Liefert eine Online-Quelle mehrere Autoren, wird nur der erste übernommen.

## Pakete (Reihenfolge)
- **Paket A, Bibliothek** (Punkte 1, 8, 9, 10, 11): parallel zu B und C.
- **Paket B, Buchdetails und Start** (Punkte 3, 4, 5, 6, 7): parallel zu A und C.
- **Paket C, „Für dich“** (Punkt 2): parallel zu A und B.
- **Paket D, Autorennamen** (Punkt 12): erst nach A bis C, weil es fast alle Anzeigen berührt.
- Danach CI, Review, Prototyp für den CEO, nach seiner Abnahme Version 0.16.1 und APK.
