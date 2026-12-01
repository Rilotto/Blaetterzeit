# Sprint 16 – Review Teil A (2026-12-01)

**Branch:** `sprint-16/bibliothek-teil-a`, basiert auf `sprint-15/umsetzung`. Der PR enthält deshalb Sprint 15 und Teil A.
**Ergebnis:** REQ-131 bis REQ-139 haben den Status „Implementiert“. Die CI ist grün (verify, android-build).
**Lokale Volllauf-Suite:** 3959/3960 Tests. Der eine Ausreißer ist der zeitabhängige Unit-Test `automatischerZuschnitt` (REQ-115, nicht aus Sprint 16); in der CI ist er grün.
**Gegenprobe:** 5/5 eingebaute Fehler erkannt.

## Umgesetzt
- **REQ-131 Regal:** Maßstab 5,9 dp/cm, Header-Brett, zwei Bretter, vier Lagen, Wand „Helles Holz“ (steht beim Scrollen fest), Luftspalt 10 %, mindestens 1,5 cm.
- **REQ-132 Liste = Regal:** „nicht ausgestellt“, jedes Buch höchstens einmal pro Bibliothek. Speicher über `RegalRepository` (SQLite, IndexedDB, InMemory), Migration.
- **REQ-133 normale Ansicht:** Bibliotheksmenü mit Wechseln, „Neue Bibliothek“ und „Umbenennen“. Ein Tipp auf ein Buch öffnet die 3D-Ansicht; bei Hörbüchern öffnen sich die Buchdetails.
- **REQ-134 Editor:** Werkzeugleiste (Funkeln, Blatt und Palette als Platzhalter), „Fertig“ und „✕“/Zurück mit „Änderungen verwerfen?“.
- **REQ-135 Ziehen:** Antippen, dann halten. Das Buch liegt unter dem Finger, der gestrichelte Rahmen zeigt den Zielplatz 64 dp darüber. Nachbarn weichen als Kette aus, am Rand scrollt das Regal automatisch.
- **REQ-136 Platzregeln und Hinweistexte.**
- **REQ-137 Bücherauswahl:**
  - Pillen, Suche, „Alle drin“.
  - Neue Bücher landen unten rechts mit Leuchtrahmen.
  - Bücher lassen sich direkt aus dem Fenster ziehen.
- **REQ-138 Bearbeitungsleiste:** Lage wählen, „Aus der Bibliothek entfernen“, „Sichern“/„✕“. Maße, Farbe und Foto sind Platzhalter.
- **REQ-139 Bretter:** „+“-Brett, Brett entfernen, Brettabstand mit Mindestwert.
- **REQ-097:** Der Menüpunkt „Bibliothek“ zeigt jetzt das Regal. Die Übersicht „Bibliotheken“ bleibt über die Buchdetails erreichbar.

## Auslegungen (Scrum Master/Anforderungsmanager)
- **Bibliotheken anlegen und benennen:**
  - Beim Öffnen erscheint die zuletzt gewählte Bibliothek. Gibt es noch keine, wird „Meine Bibliothek“ angelegt.
  - Ein leerer Name wird nicht übernommen.
- **Anzeige und Darstellung:**
  - „X Bücher“ zählt auch Bücher, die nicht ausgestellt sind.
  - Die Wand ersetzt im Reiter „Bibliothek“ das Hintergrundbild.
  - Buchrücken und Cover verwenden feste Schriftstufen und die im Profil gewählte Schrift.
- **Bearbeiten und Speichern:**
  - Auch Änderungen an der Liste gelten erst nach „Fertig“.
  - Entfernen eines Buches und eines Bretts geschieht ohne Rückfrage.
  - Mindestens ein Brett bleibt immer bestehen.
- **Ziehen und Brettabstand:**
  - Haltedauer 0,4 s, Zielpunkt 64 dp über dem Finger.
  - Regler für den Brettabstand: 15–45 cm in Schritten von 0,5 cm.

## Bitte prüfen (im nächsten Prototyp bzw. in der APK)
- Wie sich das Ziehen mit dem Zielpunkt über dem Finger anfühlt.
- Ob die Titel auf sehr dünnen Buchrücken lesbar sind (Kürzung).
- Ob „Sichern“ und „✕“ zuverlässig schließen (To-do „Zu prüfen in der nächsten APK“).

## Offen
- Teil B (Stapel, Lineal, Fixieren, Bretter komplett) und Teil C (Einräumen, Aussehen; die Texturen liefert der CEO).
- Lineal: Werden die Maße erst bei „Fertig“ gespeichert? (Entscheidung des CEO steht aus.)
- Die Auslieferung als signierte APK folgt nach Teil C, zusammen mit Sprint 15.
