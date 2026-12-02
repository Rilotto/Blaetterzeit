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

---

# Review Teil B (2026-12-01)

**Branch:** `sprint-16/bibliothek-teil-b`, baut auf Teil A auf.
**Ergebnis:** REQ-140 bis REQ-144 sind „Implementiert“. Lokaler Volllauf 4119/4119 Tests grün. Gegenprobe 5/5. Der flaky Unit-Test zum Zuschnitt (REQ-115) ist stabilisiert.

## Umgesetzt
- **REQ-140 Stapel:**
  - Bücher oben drauf legen oder mit Einfügelinie an eine Stelle im Stapel einfügen.
  - Auflage mindestens 75 %.
  - Nachrutschen beim Herausnehmen, auch außerhalb des Editors. Das seitliche Bereinigen passiert beim nächsten Öffnen.
  - Überragen niedrigerer Nachbarn ist erlaubt.
- **REQ-141 Stapel in der Leiste:** „Buch | Stapel“, ↑ ↓. Ein Stapel weicht als Einheit aus.
- **REQ-142 Lineal:**
  - ↕/↔ mit verschiebbarer Skala in 0,1-cm-Schritten.
  - Speichert sofort.
  - Verschiebt nichts. Passt das Buch nicht mehr, erscheint ein Hinweis und „Sichern“ ist gesperrt.
  - „✕“ setzt zurück.
  - Der Zuschnitt (REQ-115) läuft einmal beim „Sichern“.
- **REQ-143 Fixieren:** Pin im Editor. Ein fixiertes Buch lässt sich nicht greifen und weicht nicht aus.
- **REQ-144 Bretter komplett:** einfügen, sperren, benennen, ↑ ↓, „+ Brett hinzufügen“, „− Leere entfernen“.

## Auslegungen
- **Stapel:**
  - Ein Buch nur auf liegenden Büchern ablegen.
  - Die Höhe des Zielpunkts entscheidet: oben drauf, einfügen oder ausweichen.
  - Ein ganzer Stapel wird nur aufs Brett gelegt.
- **Lineal:**
  - Startet mit ↕, Bereich 0,1–60 cm.
  - Bei E-Books und Hörbüchern ändert sich im Regal nichts (Taschenbuchmaß).
  - Bücher auf dem geänderten Buch bleiben lückenlos darauf.
- **Bretter:**
  - „Brett einfügen“ legt das neue Brett darunter an.
  - Ein gesperrtes Brett wird bei ↑ ↓ nicht getauscht.
  - Ein leerer Name entfernt den Namen.
  - Haken in der Bücherauswahl und in den Buchdetails wirken auch auf gesperrten Brettern.

---

# Review Teil C (2026-12-02)

**Branch:** `sprint-16/bibliothek-teil-c`, basiert auf main (Teil A und B gemergt).
**Ergebnis:** REQ-145 bis REQ-148 sind „Implementiert“. Lokaler Volllauf: 4240/4240 grün. CI grün. Gegenprobe 5/5.

## Umgesetzt
- **REQ-145 Automatisch einräumen:**
  - 8 Sortierungen plus „Dann nach …“, für die ganze Bibliothek oder ein Brett.
  - Fixierte Bücher und gesperrte Bretter bleiben unberührt.
  - Stapel werden aufgelöst, danach Rücken vorn.
  - Überlauf wird „nicht ausgestellt“, mit Hinweis.
- **REQ-146 „→|←“:** schiebt die Bücher eines Bretts lückenlos nach links. Stapel bleiben dabei zusammen, fixierte Bücher bleiben stehen.
- **REQ-147 Aussehen (Palette):**
  - Wand: „Helles Holz“ oder ein eigenes Bild (hochladen und zuschneiden).
  - Brett: Walnuss „Schlicht“ oder „Filigran“.
  - Vorschau mit „Sichern“ und „✕“, pro Bibliothek.
  - Themes entfallen vorerst.
- **REQ-148 Standard-Aussehen im Profil:**
  - Zeile „Bibliothek“ unter „Regalbretter“ für neue Bibliotheken.
  - Bestehende Bibliotheken behalten „Helles Holz“ und „Schlicht“.
- **Migration 15:** Spalte `wand_bild`.

## Auslegungen
- **Einräumen:**
  - Ein Tipp auf die Sortierung führt sie sofort aus. Die Grundeinstellung ist „Ganze Bibliothek“ und „Dann nach Titel“.
  - Es wird kein neues Brett angelegt.
  - Die Lücke vor einem fixierten Buch bleibt frei.
- **Farbe:**
  - Die Farbe wird aus dem Rückenfoto gelesen (Canvas, nur auf dem Gerät prüfbar). Ohne Foto gilt „Primär“.
  - Reihenfolge Rot → Violett, unbunte Farben zuletzt.
- **Aussehen:** Wand und Brett stehen untereinander. Die Vorschau zeigt keine Bücher.
- **Profil:** zeigt „Wand · Brett“. Im Profil gibt es kein eigenes Bild.

## Bitte prüfen (APK)
- „Nach Farbe“ mit echten Rückenfotos.
- Eigenes Bild als Wand.
- Das app-weite Hintergrundbild ist im Reiter „Bibliothek“ nicht sichtbar.
