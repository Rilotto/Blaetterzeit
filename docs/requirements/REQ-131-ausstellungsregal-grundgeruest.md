---
id: REQ-131
titel: Reiter „Bibliothek“ – Ausstellungsregal als Zielansicht, Maßstab, Bretter, Header-Brett, Wand und vier Lagen
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **im Reiter „Bibliothek“ ein maßstabsgetreues Bücherregal mit Brettern sehen, auf dem meine Bücher ausgestellt sind**, damit **meine Bibliothek aussieht wie ein echtes Regal zu Hause**.

Quelle: Konzept „Bibliothek“ (Projekt-Dokument `claude/konzept-bibliothek.md`), vom CEO am 2026-12-01 blockweise entschieden, Abschnitte „Vision des CEO“, B1-3, B1-4, B2-3, B2-4, B4-11 (nur Standardwand), Block 5 Teil A. CEO-Vision (2026-12-01): „Bücherregal mit Brettern, scrollbar. Hier werden Bücher **ausgestellt**.“ „Header-Brett: immer oben, trennt den Kopfbereich ab, auch beim Scrollen.“ Beauftragt (wörtlich): „setze teil a bitte um“.

## Anforderung (Satzschablone)

**Zielansicht**
- Das System muss als Zielansicht des Menüpunkts „Bibliothek“ (REQ-002) das Ausstellungsregal der aktuellen Bibliothek anzeigen. Die Listenübersicht „Bibliotheken“ (REQ-097) ist dort nicht mehr die Zielansicht.
- Das System muss beim Öffnen des Reiters die zuletzt gewählte Bibliothek anzeigen, auch nach einem Neustart (**Auslegung**: „Standardmäßig öffnen“ aus der Referenz ist nicht Teil A).
- Gibt es noch keine Bibliothek, muss das System beim ersten Öffnen des Reiters eine leere Bibliothek mit dem Namen „Meine Bibliothek“ anlegen und anzeigen (**Auslegung**: Ein Regal braucht eine Bibliothek; der Name ist umbenennbar, REQ-133). Seit 0.17.2 gibt es immer die Sammelbibliothek (REQ-162); „Meine Bibliothek“ wird daher nicht mehr angelegt, und bei einer Neuinstallation zeigt der Reiter zuerst die Sammelbibliothek.

**Maßstab und Maße (zentrale Werte)**
- Das System muss alle Größen im Regal maßstabsgetreu darstellen: 1 cm entspricht 5,9 dp (Maßstab). Der Maßstab ist zentral definiert.
- Die Brettbreite muss der Bildschirmbreite abzüglich eines Rands links und rechts entsprechen. Der Rand ist zentral definiert, Standardwert 16 dp je Seite (**Auslegung**, Wert aus dem Prototyp). Die Brettbreite in cm ergibt sich daraus über den Maßstab.
- Der Brettabstand ist die nutzbare Höhe zwischen der Oberseite eines Bretts und der Unterseite des darüberliegenden Bretts (**Auslegung**). Er gilt pro Bibliothek für alle Bretter. Standard für neue Bibliotheken: 30 cm (zentral definiert).
- Breite, Höhe und Dicke eines Buches sind seine hinterlegten Maße (REQ-072), sonst die Standardmaße seines Formats (REQ-077). E-Books und Hörbücher stehen im Taschenbuchformat (**Auslegung**, wie REQ-124).

**Bretter und Header-Brett**
- Eine neue Bibliothek muss zwei Bretter haben (zusätzlich zum Header-Brett).
- Das System muss oben, direkt unter dem Kopfbereich (REQ-133), ein Header-Brett darstellen. Es trennt den Kopfbereich vom Regal ab und bleibt beim Scrollen an seiner Stelle. Auf dem Header-Brett stehen keine Bücher (**Auslegung**).
- Die Bretter darunter stehen untereinander im Brettabstand. Ist das Regal höher als der sichtbare Bereich, lässt es sich senkrecht scrollen; die Bretter gleiten dabei unter dem Header-Brett hindurch.
- Die Bretter sind aus Walnussholz und beziehen ihre Farben aus den Holz-Farbrollen von REQ-124 („Holz Oberkante“, „Holz Brett“, „Holz Maserung“), unabhängig vom Farbdesign.

**Wand**
- Das System muss hinter dem Regal die Wand der Bibliothek darstellen. Standard ist „Helles Holz“ (CEO-Datei vom 2026-12-01, helle Holzmaserung mit Astloch); Wand und Regalbrett-Variante wählt der Nutzer pro Bibliothek (REQ-147, Standard für neue Bibliotheken REQ-148).
- Die Wand muss beim Scrollen stillstehen; nur die Bretter und Bücher bewegen sich.
- Im Reiter „Bibliothek“ ersetzt die Wand das app-weite Hintergrundbild (REQ-128) (**Auslegung**: Konzept „Hintergrund, unabhängig vom app-weiten Hintergrundbild“).

**Bücher im Regal und vier Lagen**
- Jedes ausgestellte Buch steht unten bündig auf seinem Brett oder liegt auf einem anderen Buch auf (Stapel, REQ-140), an seiner gespeicherten waagerechten Position (Abstand vom linken Brettende in cm).
- Hat ein Brett einen Namen (REQ-144), ist er am Brett zu sehen.
- Das System muss vier Lagen darstellen können. Sichtbare Breite × Höhe im Regal:

| Lage | sichtbare Breite | sichtbare Höhe | sichtbare Fläche |
|---|---|---|---|
| Rücken vorn (Standard) | Dicke | Höhe | Buchrücken |
| Cover vorn | Breite | Höhe | Frontcover |
| Schnitt vorn | Dicke | Höhe | Schnitt |
| Liegend | Höhe | Dicke | Buchrücken, um 90° gedreht (**Auslegung**) |

- Ist für die sichtbare Fläche ein Foto hinterlegt (Buchrücken, Frontcover bzw. Schnitt, REQ-019/REQ-020), muss das System das Foto zeigen. Sonst muss es die Fläche so darstellen wie im 3D-Modell (REQ-076), also seit 0.17.2 in der Buchfarbe (REQ-163).

**Sicherer Bereich am unteren Rand** (Nacharbeit 0.16.1, Punkt 8)
- Das System muss alle Fenster und Leisten am unteren Rand des Reiters „Bibliothek“ vollständig oberhalb der System-Navigationsleiste des Geräts (sicherer Bereich, z. B. Android-/Samsung-Systemtasten) darstellen, so wie die übrigen Fenster der App. Das gilt für: Bücherauswahl (REQ-137), Bearbeitungsleiste (REQ-138), Werkzeugleiste mit Hinweis (REQ-134), Aussehen (REQ-147), Einräumen (REQ-145), Bretter (REQ-139, REQ-144), Bibliotheksmenü (REQ-133) und die Rückfrage „Änderungen verwerfen?“ (REQ-134).
- Kein bedienbares Element (z. B. „Hinzufügen“, „Sichern“, „✕“) darf von der System-Navigationsleiste verdeckt sein.

## Akzeptanzkriterien

### AK-1 Menüpunkt „Bibliothek“ zeigt das Regal
- **Gegeben** die Bibliothek „Zuhause“ existiert und ist die zuletzt gewählte
- **Wenn** der Nutzer den Menüpunkt „Bibliothek“ antippt
- **Dann** zeigt der Inhaltsbereich das Ausstellungsregal von „Zuhause“ mit Header-Brett
- **Und** weder die Listenübersicht „Bibliotheken“ noch „under construction :)“ erscheint

### AK-2 Erste Bibliothek ist die Sammelbibliothek
- **Gegeben** eine neu installierte App ohne Bücher
- **Wenn** der Nutzer den Menüpunkt „Bibliothek“ antippt
- **Dann** gibt es genau eine Bibliothek, die Sammelbibliothek „Alle Bücher“ (REQ-162); sie wird mit Header-Brett und zwei leeren Brettern angezeigt
- **Und** sie erscheint auch in der Listenübersicht „Bibliotheken“ der Buchdetails (REQ-097)

### AK-3 Zuletzt gewählte Bibliothek
- **Gegeben** die Bibliotheken „Zuhause“ und „Büro“, zuletzt wurde „Büro“ gewählt (REQ-133)
- **Wenn** die App neu gestartet und der Menüpunkt „Bibliothek“ angetippt wird
- **Dann** wird das Regal von „Büro“ angezeigt

### AK-4 Maßstab
- **Gegeben** ein Buch mit hinterlegten Maßen 14,2 × 22,7 × 2,6 cm (Breite × Höhe × Dicke) steht mit Cover vorn im Regal
- **Wenn** das Regal angezeigt wird
- **Dann** ist das Buch 83,8 dp breit und 133,9 dp hoch (je ± 1 dp)
- **Und** mit Rücken vorn ist es 15,3 dp breit und 133,9 dp hoch (je ± 1 dp)

### AK-5 Brettbreite und Brettabstand
- **Gegeben** eine neue Bibliothek, Bildschirmbreite 412 dp, im zweiten Durchlauf 360 dp
- **Wenn** das Regal angezeigt wird
- **Dann** ist jedes Brett 380 dp (64,4 cm) bzw. 328 dp (55,6 cm) breit (je ± 1 dp)
- **Und** zwischen Oberseite des ersten und Unterseite des darüberliegenden Bretts liegen 177 dp (30 cm, ± 1 dp)
- **Und** es gibt genau zwei Bretter unter dem Header-Brett

### AK-6 Header-Brett und Wand stehen beim Scrollen still
- **Gegeben** eine Bibliothek mit sechs Brettern, das Regal ist höher als der sichtbare Bereich
- **Wenn** der Nutzer das Regal nach oben scrollt
- **Dann** bewegen sich Bretter und Bücher, Header-Brett und Wand „Helles Holz“ bleiben an ihrer Stelle
- **Und** das app-weite Hintergrundbild (REQ-128) ist im Reiter „Bibliothek“ nicht zu sehen

### AK-7 Vier Lagen mit sichtbaren Maßen
- **Gegeben** ein Buch mit hinterlegten Maßen 15,0 × 22,0 × 3,0 cm
- **Wenn** es nacheinander mit Rücken vorn, Cover vorn, Schnitt vorn und liegend im Regal steht
- **Dann** nimmt es 3,0 × 22,0 cm, 15,0 × 22,0 cm, 3,0 × 22,0 cm bzw. 22,0 × 3,0 cm (Breite × Höhe) im Maßstab ein
- **Und** es steht jeweils unten bündig auf dem Brett

### AK-8 Darstellung mit und ohne Foto
- **Gegeben** Buch A mit Fotos von Buchrücken, Frontcover und Schnitt, Buch B ohne Fotos
- **Wenn** beide nacheinander mit Rücken vorn, Cover vorn und Schnitt vorn angezeigt werden
- **Dann** zeigt A jeweils das passende Foto
- **Und** B zeigt die jeweilige Fläche wie im 3D-Modell (REQ-076)

### AK-9 Maße fehlen
- **Gegeben** ein Hardcover ohne hinterlegte Maße und ein Hörbuch ohne Maße stehen mit Cover vorn im Regal
- **Wenn** das Regal angezeigt wird
- **Dann** hat das Hardcover die Standardmaße für Hardcover und das Hörbuch die Standardmaße für Taschenbücher nach REQ-077 (mit den aktuellen Standardwerten), im Maßstab 5,9 dp/cm

### AK-10 Sicherer Bereich am unteren Rand
- **Gegeben** das Gerät meldet am unteren Rand eine System-Navigationsleiste von 48 dp Höhe (sicherer Bereich unten = 48 dp)
- **Wenn** nacheinander Bücherauswahl, Bearbeitungsleiste, Werkzeugleiste mit Hinweis, Aussehen, Einräumen, Bretter, Bibliotheksmenü und die Rückfrage „Änderungen verwerfen?“ geöffnet sind
- **Dann** liegt die Unterkante jedes dieser Elemente und jedes ihrer bedienbaren Elemente (z. B. „Hinzufügen“) mindestens 48 dp über dem unteren Bildschirmrand
- **Und** ohne gemeldete Navigationsleiste (0 dp) stehen sie wie bisher am unteren Rand

## Abgrenzung (nicht Teil dieses REQ)

- Bibliothek wechseln, neu anlegen, umbenennen und Antippen eines Buches (REQ-133).
- Bearbeiten im Editor-Modus (REQ-134 bis REQ-139).
- Eigenes Bild als Wand, Regalbrett-Varianten (REQ-147) und Standard-Aussehen im Profil (REQ-148); weitere Wände und Themes später.
- Stapel (REQ-140, REQ-141), Brettnamen und gesperrte Bretter (REQ-144).
- Dekoobjekte (später, B1-5).

## Qualitätsanforderungen

- Das Scrollen des Regals mit 50 ausgestellten Büchern muss flüssig sein (**Auslegung**, Prüfung durch den CEO in der APK, kein AK).

## Abhängigkeiten

- **REQ-002:** Die Zielansicht des Menüpunkts „Bibliothek“ war dort nicht definiert („under construction :)“ bis zur Definition). Sie wird hier festgelegt; REQ-002 bleibt unverändert.
- **REQ-097:** Bisher war die Listenübersicht „Bibliotheken“ die Zielansicht des Menüpunkts. Das wird hier abgelöst; REQ-097 ist angepasst.
- **REQ-072, REQ-077** (Maße, Standardmaße), **REQ-019, REQ-020, REQ-076** (Fotos, 3D-Modell), **REQ-124** (Holz-Farbrollen), **REQ-128** (Hintergrundbild), **REQ-132** (welche Bücher ausgestellt sind).
- **Datei „Helles Holz“:** CEO-Datei vom 2026-12-01, abzulegen als `assets/bibliothek/wand-helles-holz.*`. Liegt sie nicht vor, liefert der CEO sie erneut (B4-11).
- **Randbedingung (ADR-0002):** Speicherung über eine Repository-Schnittstelle `RegalRepository` mit Vertragstests (siehe REQ-132).

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-01 | Erstellt aus dem Konzept „Bibliothek“ (B1-3, B1-4, B2-3, B2-4, B4-11, Block 5 Teil A), das der CEO am 2026-12-01 blockweise entschieden hat. Beauftragt (wörtlich): „setze teil a bitte um“. Auslegungen markiert (zuletzt gewählte Bibliothek, erste Bibliothek „Meine Bibliothek“, Rand 16 dp, Definition Brettabstand, keine Bücher auf dem Header-Brett, Wand ersetzt Hintergrundbild, liegend = Rücken gedreht, E-Book/Hörbuch im Taschenbuchformat). Status „Abgestimmt“ | Anforderungsmanager |
| 2026-12-01 | Anpassung für Teil B (Auftrag „starte mit teil B“): Bücher können auf anderen Büchern aufliegen (REQ-140), Brettname sichtbar (REQ-144); Abgrenzung „Teil B“ ersetzt. AKs unverändert. Status unverändert | Anforderungsmanager |
| 2026-12-02 | Anpassung für Teil C (CEO: „starte bitte mit Teil C“): Wand pro Bibliothek wählbar, „Helles Holz“ ist Standard (REQ-147, REQ-148); Abgrenzung angepasst. AKs unverändert. Status unverändert | Anforderungsmanager |
| 2026-12-07 | Nacharbeit 0.16.1, Punkt 8 (Fehler: „Hinzufügen“ unter den Systemtasten). Der sichere Bereich war in keinem Bibliothek-REQ ausdrücklich gefordert. Anforderung „Sicherer Bereich am unteren Rand“ und AK-10 ergänzt. CEO (2026-12-07): „starte komplett mit der Umsetzung“. Status unverändert | Anforderungsmanager |
| 2026-12-16 | Folge-Mini-Änderung (0.17.2): Es gibt immer die Sammelbibliothek (REQ-162), „Meine Bibliothek“ wird nicht mehr angelegt (Anforderung, AK-2 angepasst). Flächen ohne Foto in der Buchfarbe (REQ-163). Status unverändert | Anforderungsmanager |
