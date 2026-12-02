# Sprint 16 – Reiter „Bibliothek“ (Teil A: Das Regal funktioniert)

**Basis:** Branch `sprint-15/umsetzung` (Sprint 15 fertig, CI grün, noch nicht gemergt; CEO-Vorgabe 2026-12-01: „nutze als Basis bitte sprint 15“).
**Branch:** `sprint-16/bibliothek-teil-a`
**Konzept:** Projekt-Dokument `claude/konzept-bibliothek.md`, mit dem CEO am 2026-12-01 blockweise abgestimmt (Block 1–5). Die Abschnittsnummern B1-x … B4-x unten beziehen sich darauf.
**Prototyp-Referenz (Verhalten, nicht Code):** Artefakt „Blätterzeit Bibliothek“, lokale Kopie `/home/claude/proto/index.html`.
**Auslieferung:** erst nach Teil C, zusammen mit Sprint 15, als ein Prototyp mit signierter Release-APK.
**Status der REQs:** Der CEO hat das Konzept abgestimmt und am 2026-12-01 „setze teil a bitte um“ gesagt. Die REQs entstehen 1:1 aus dem Konzept und gehen direkt in den Status „Abgestimmt“. Ableitungen sind als **Auslegung** markiert.

## Sprintziel Teil A
Im Reiter „Bibliothek“ steht ein maßstabsgetreues Regal. Der CEO kann Bücher hinzufügen, frei verschieben (mit Ausweichen und Kollisionsprüfung), die Lage ändern und Bücher entfernen. In der normalen Ansicht öffnet ein Tipp die 3D-Ansicht.

## Umfang Teil A
1. **Grundgerüst** (B1-1 bis B1-4, B1-3 Maßstab)
   - Bibliotheksliste und Regal sind dieselbe Bibliothek. Status „nicht ausgestellt“ (in der Liste, aber nicht im Regal) wird abgeleitet.
   - Jedes Buch höchstens einmal pro Bibliothek.
   - Maßstab 5,9 dp/cm, zentral. Brettbreite = Bildschirmbreite minus Rand. Brettabstand Standard 30 cm.
   - Header-Brett, das beim Scrollen stehen bleibt. Standard: zwei Bretter.
   - Vier Lagen: Rücken vorn, Cover vorn, Schnitt vorn, liegend. Schnitt und Rücken ohne Foto wie im 3D-Modell, mit Foto das Foto.
   - Standardwand „Helles Holz“ (CEO-Datei: `/mnt/user-data/uploads/4edbb010-image.png`). Die Wand steht beim Scrollen still, Walnuss-Bretter wie im Jahresziel-Regal.
   - Datenspeicher: neue Schnittstelle `RegalRepository` (ADR-0002) mit Vertragstests, SQLite mit Migration. Gespeichert werden pro Bibliothek Einstellungen (Abstand, Wand, Brett), Bretter (Reihenfolge, Name, gesperrt) und Objekte (Art, Brett, x in cm, Ausrichtung, liegt auf, fixiert). Die Felder für Teil B und C werden schon angelegt.
2. **Normale Ansicht** (B1-6, B1-7)
   - Titel antippen öffnet das Bibliotheksmenü: Bibliotheken mit Anzahl und Haken, „Neue Bibliothek“, „Umbenennen“ (Titel wird zum Eingabefeld). Der Name gilt überall, auch in den Buchdetails.
   - Tipp auf ein Buch öffnet die vorhandene `Ansicht3d`; „Bearbeiten“ führt zu den Buchdetails mit Reiter „Details“. Hörbücher öffnen direkt die Buchdetails.
   - Kopf: Titel, „X Bücher“, Pille mit Lupe (Platzhalter), Plus (Editor plus Bücherauswahl) und Zauberstab (Editor).
3. **Editor-Grundlagen** (B2, B3-1, B3-2, B3-4, B4-2, B4-6, B4-8)
   - Antippen wählt ein Buch aus. Erneut antippen und halten greift es. Das Buch liegt unter dem Finger, ein gestrichelter Rahmen versetzt zum Finger zeigt den Zielplatz.
   - Ziehen über alle Bretter, mit Auto-Scroll am Rand. Freie Position, keine Überschneidung (2D-Rechtecke).
   - Nachbarn weichen aus, notfalls als Kette bis zum Brettende. Reicht der Platz nicht: kein Rahmen, beim Loslassen Hinweis und Rückkehr an den Ausgangsplatz.
   - Kein Überstand über den Brettrand. Höhengrenze = Brettabstand − Luftspalt (10 %, mindestens 1,5 cm).
   - Hinweistexte nach B4-8.
   - „Fertig“ speichert. „✕“ fragt bei Änderungen „Änderungen verwerfen?“. Die Zurück-Taste verhält sich wie „✕“.
4. **Bücherauswahl** (B4-1)
   - Fenster von unten mit allen Pillen (Bücher, Sagas, Autoren, Sammlungen, Nicht ausgestellt), Suche, A–Z/Genre, „Alle drin“, Ausblenden-Schalter, Tags und Haken.
   - „Hinzufügen“ nimmt neue Bücher in die Liste auf und stellt sie aufs unterste nicht gesperrte Brett ganz rechts, Rücken vorn, weitere links daneben. Ist das Brett voll, kommt ein neues Brett dazu. Zu hohe Bücher werden „nicht ausgestellt“, mit Hinweis.
   - Neu platzierte Bücher haben einen goldenen, pulsierenden Leuchtrahmen bis zum Antippen bzw. bis „Fertig“.
   - Haken entfernen: aus Liste und Regal.
   - Gedrückthalten auf ein Buch im Fenster: Das Fenster weicht, das Buch lässt sich direkt ins Regal ziehen.
5. **Bearbeitungsleiste, Grundversion** (B2-3, B4-5)
   - „Sichern“ und „✕“.
   - Reiter „Lage“: Cover vorn, Rücken vorn, Schnitt vorn, Liegend.
   - Reiter „Mehr“: „Aus der Bibliothek entfernen“ (rot) entfernt aus Regal und Liste.
   - Reiter Maße, Farbe und Foto als sichtbare Platzhalter („kommt in Teil B“ bzw. „später“).
6. **Bretter, Grundversion** (B1-4, B3-6, B4-7 teilweise)
   - Im Editor unten ein ausgegrautes Brett mit „+“.
   - Werkzeug „Bretter“: Brett entfernen (Bücher werden „nicht ausgestellt“) und Brettabstand-Regler mit Mindestwert und Hinweis.
   - Einfügen, Verschieben, Benennen, Sperren und „Leere entfernen“ kommen in Teil B.
7. **Werkzeugleiste** mit Hand, Funkeln, Blatt, Palette, Bretter. Funkeln und Palette in Teil A als Platzhalter, Blatt als Platzhalter für später.
8. **Icons** nach B4-14:
   - CEO-Icons aus `src/assets/icons` wiederverwenden.
   - Alle übrigen als SVG im Stil der CEO-Icons, keine Icon-Bibliothek. Vorlage sind die Pfade im Prototyp (`SV` in `/home/claude/proto/index.html`).

## Nicht in Teil A
- **Teil B:** Stapel (liegend gibt es schon, Stapeln aber nicht), Lineal, Fixieren, Bretter komplett.
- **Teil C:** Einräumen, Aussehen.

## Risiken
- **Ziehen und Kollisionen:** Die Logik ist umfangreich. Sie wird als reine Logik mit Unit-Tests gekapselt.
- **Touch:** Die Taps im Artefakt waren laut CEO unzuverlässig (To-do „Zu prüfen in der nächsten APK“). Knöpfe sollen deshalb robust reagieren.
- **Altbestand:** REQ-002, REQ-097 und REQ-098 (Reiter Bibliothek = Listenübersicht) werden durch neue REQs ersetzt bzw. angepasst.

---

# Teil B – Arrangieren (Start 2026-12-01, CEO: „starte mit teil B“)

**Branch:** `sprint-16/bibliothek-teil-b`, basiert auf `sprint-16/bibliothek-teil-a` (PR für Teil A noch nicht gemergt).
**Konzept:** B2-5, B2-6, B3-3, B3-5, B3-7, B4-3, B4-4, B4-7, B4-13; die Hinweistexte stehen in B4-8.

## Neue CEO-Entscheidungen (2026-12-01)
- **Lineal:** Geänderte Maße werden **sofort** in den Buchdaten gespeichert, nicht erst bei „Fertig“.
  - **Auslegung:** „✕“ in der Bearbeitungsleiste setzt die Maße auf den Wert beim Auswählen zurück und speichert diesen Wert sofort.
  - **Auslegung:** „Änderungen verwerfen?“ beim Verlassen des Editors betrifft die Maße nicht.
- **Teil C (Vorgriff):** Regalbrett vorerst nur das Bücherziel-Brett (Walnuss, Varianten „Schlicht“/„Filigran“). Als Hintergrund bleibt die Standardwand „Helles Holz“. Ein eigenes Bild als Wand bleibt möglich (**Auslegung**). Weitere Texturen folgen, sobald der CEO sie liefert.

## Umfang Teil B
1. **Stapel**
   - Bücher liegen lückenlos aufeinander. Auch ein stehendes Buch darf obenauf stehen, wenn die Höhe reicht.
   - Ein größeres Buch darf auf einem kleineren liegen. Es muss aber zu mindestens 75 % seiner Breite aufliegen (Hinweis „Das Buch liegt hier nicht sicher auf“).
   - Ein Buch auf einen Stapel ziehen: oben drauf, oder an eine Stelle im Stapel mit gestrichelter Einfügelinie.
   - Nimmt man ein Buch aus einem Stapel, rutschen die Bücher darüber nach. Liegt eines danach zu weniger als 75 % auf, rutscht es seitlich, bis es wieder genug aufliegt.
   - Ein Buch darf über ein niedrigeres Nachbarobjekt ragen.
   - In der Bearbeitungsleiste schaltet die Pille „Buch | Stapel“ zwischen Einzelbuch und ganzem Stapel um. Mit ↑ ↓ ändert sich die Reihenfolge im Stapel (Hinweis „So lässt sich der Stapel nicht umsortieren“).
   - Ein Stapel weicht als Einheit aus. Beim Lagewechsel eines Buches, auf dem etwas liegt, gilt die Stapelregel.
2. **Lineal (B4-13)**
   - Reiter „Maße“ mit Umschalter ↕ ↔. Die cm-Skala lässt sich waagerecht verschieben, Schrittweite 0,1 cm.
   - ↔ zeigt die sichtbare Breite: bei Rücken oder Schnitt vorn die Dicke, bei Cover vorn die Breite. Bei liegenden Büchern zeigt ↕ die Dicke und ↔ die Höhe.
   - Gespeichert wird sofort über `BookRepository` (siehe CEO-Entscheidung oben).
   - Passt das Buch mit den neuen Maßen nicht mehr: Hinweis „Mit diesen Maßen passt das Buch hier nicht“, „Sichern“ gesperrt.
3. **Fixieren**
   - Im Menü „…“ der Eintrag „An seinem Platz fixieren“ bzw. „Fixierung lösen“, mit Pin-Symbol am Buch.
   - Fixierte Bücher lassen sich nicht greifen (Hinweis „Dieses Buch ist fixiert“) und weichen nicht aus.
4. **Bretter komplett (B4-7)**
   - Pro Brett: einfügen, sperren/entsperren, benennen (Name erscheint am Brett), mit ↑ ↓ samt Büchern verschieben.
   - In der unteren Leiste: „+ Brett hinzufügen“ und „− Leere entfernen“.
   - Gesperrtes Brett: nichts ablegen, verschieben oder entfernen; es weicht nicht aus (Hinweis „Dieses Brett ist gesperrt“).

---

# Teil C – Einräumen und Gestalten (Start 2026-12-02, CEO: „starte bitte mit Teil C“)

**Branch:** `sprint-16/bibliothek-teil-c`, basiert auf `main`. Teil A, Teil B und Sprint 15 sind gemergt (PR #17), kein Branch ist ahead.
**Konzept:** B4-10, B4-11, B4-12, Hinweistexte nach B4-8.

## Umfang Teil C
1. **Automatisch einräumen (Werkzeug „Funkeln“, B4-10)**
   - Sortierungen: Nach Farbe, Nach Höhe, Nach Genre, Nach Autor, Vorname, Nach Saga, Saga umgekehrt, Überrasch mich. Dazu ein zweites Kriterium „Dann nach …“ (Titel, Saga-Reihenfolge, Höhe).
   - Bereich: ganze Bibliothek oder ein einzelnes Brett.
   - Fixierte Bücher und gesperrte Bretter werden nie bewegt. Stapel mit fixierten Büchern gelten als unbeweglich (**Auslegung**).
   - Alle anderen Stapel werden aufgelöst. Danach stehen alle Bücher mit dem Rücken nach vorn, von links lückenlos, fixierte Bücher werden übersprungen.
   - Was nicht passt, gilt als „nicht ausgestellt“ und bleibt in der Liste. Hinweis: „X Bücher passen nicht mehr ins Regal und sind jetzt nicht ausgestellt“.
   - Hinweispille: „Ein Tippen, und die Bücher finden ihren Platz“.
   - „→|←“ an jedem Brett: Die Bücher dieses Bretts rücken lückenlos nach links. Fixierte Bücher bleiben stehen, ein gesperrtes Brett gibt den Hinweis „Dieses Brett ist gesperrt“.
   - Gespeichert wird erst bei „Fertig“.
2. **Aussehen (Werkzeug „Palette“, B4-11), CEO-Vorgabe 2026-12-01: „nehme erstmal das Brett wie beim Bücherziel und Hintergrund bleibt leer sprich die default einstellung“**
   - Ansicht mit Vorschau, „Sichern“ (übernehmen und schließen) und „✕“ (verwerfen und schließen).
   - **Wand:** „Helles Holz“ (Standard). Außerdem „Eigenes Bild“: aus der Galerie hochladen und auf das Bildschirmformat zuschneiden, wie S15-4 (**Auslegung**: bleibt, weil es keine Texturen braucht).
   - **Regalbrett:** das Bücherziel-Brett aus Walnuss mit den Varianten „Schlicht“ und „Filigran“ (wie S14-6/REQ-125).
   - **Themes:** entfallen vorerst, bis der CEO Texturen liefert (**Auslegung**). Der Katalog für Wände und Bretter wird so gebaut, dass später neue Texturen nur als Einträge dazukommen.
   - Die Einstellungen gelten pro Bibliothek.
3. **Standard-Aussehen im Profil (B4-12)**
   - Profil › App › Regalbretter › „Bibliothek“: Bisher ohne Funktion (REQ-125), jetzt Auswahl von Wand und Brett-Variante für **neue** Bibliotheken.
   - Bestehende Bibliotheken behalten ihr Aussehen.

## Danach
- Prototyp-Artefakt (Web-Build) und signierte Release-APK mit Sprint 15 und Sprint 16 komplett, nur auf ausdrückliche Bitte des CEO.
