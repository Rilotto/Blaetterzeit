---
id: REQ-163
titel: Bearbeitungsleiste – Reiter „Farbe“: eigene Buchfarbe für alle Flächen ohne Foto, überall wirksam, Standard aus dem App-Design, Lieblingsplätze
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **einem Buch ohne Fotos eine eigene Farbe geben**, damit **es im Regal und überall sonst seinem echten Exemplar ähnelt, auch wenn ich es nicht fotografiert habe**.

Quelle: CEO-Feedback zu 0.17.2 (Projekt-Dokument `claude/feedback-0.17.2.md`, Punkt 5), alle Punkte vom CEO im Chat entschieden; Umsetzung am 2026-12-16 freigegeben. Vorgaben: Reiter „Farbe“ der Bearbeitungsleiste (bisher Platzhalter „später“). Farbe gilt für alle Flächen des Buches ohne Foto (Cover, Rücken, Rückseite); Seitenblock bleibt Papier; Flächen mit Foto zeigen das Foto. Gilt für das Buch überall (alle Bibliotheken, Jahresziel-Regal, 3D-Ansicht, Platzhalter). Standard: Farbe aus dem App-Design, ändert sich mit dem Design, bis manuell eine Farbe gesetzt ist; Knopf „Standard“ setzt zurück. Aufbau: aktuelle Farbe + Hex-Wert (eintippbar), Knopf „Standard“, 4 Lieblingsplätze (anfangs leer; leer antippen = speichern, belegt antippen = übernehmen, gedrückt halten = überschreiben; app-weit), Farbfeld Sättigung/Helligkeit (tippen/ziehen), Farbton-Regler mit Regenbogen-Spur. Live-Vorschau am Buch, übernehmen mit „Sichern“, verwerfen mit „✕“.

## Anforderung (Satzschablone)

**Buchfarbe**
- Das System muss je Buch eine **Buchfarbe** führen. Sie ist entweder „Standard“ oder eine vom Nutzer gesetzte Farbe.
- Ist sie „Standard“, muss das System die Farbe verwenden, die das aktive Farbdesign an der jeweiligen Stelle bisher vorsieht (Regal, Jahresziel-Regal, 3D-Ansicht und Bereich „Cover“ der Buchdetails: „Primär“, REQ-014, REQ-076; Cover-Platzhalter: wie bisher, REQ-010), und einem Wechsel des Farbdesigns sofort folgen.
- Ist eine Farbe gesetzt, muss das System sie unabhängig vom Farbdesign verwenden.
- Das System muss die Buchfarbe dauerhaft über die Repository-Schnittstelle (ADR-0002) speichern; sie gehört zum Buch und gilt in allen Bibliotheken gleich. Wird das Buch gelöscht, wird sie mitgelöscht (REQ-127).

**Wo die Buchfarbe gilt** (überall, wo das Buch ohne Foto dargestellt wird)
- Flächen ohne Foto in der Buchfarbe: Frontcover, Buchrücken und Rückseite; beim Hardcover die Deckel (REQ-076). Ausnahme seit 0.18.4 (**Auslegung**): Zeigt die Rückseite im 3D-Modell den Text „Worum geht es?“, hat sie die Farbe der leeren Felder (REQ-177).
- Flächen mit Foto zeigen das Foto (REQ-131, REQ-076).
- Seitenblock (Schnitt ohne Foto, Ober- und Unterkante) bleibt immer im Seitenmuster der Farbrolle „Buchseiten“ (REQ-076).
- Orte: Regal jeder Bibliothek in allen Lagen (REQ-131), Jahresziel-Regal (REQ-124), 3D-Ansicht (REQ-076), Bereich „Cover“ der Buchdetails ohne Bild (REQ-014) und der Cover-Platzhalter (REQ-010, REQ-020) in Buchlisten und im Jahresziel-Regal (**Auslegung** von „Platzhalter“).
- **Auslegung:** Beim Cover-Platzhalter ist mit gesetzter Buchfarbe die Fläche in der Buchfarbe; das Herz-Icon erscheint in einer gut lesbaren Kontrastfarbe (hell auf dunkler, dunkel auf heller Buchfarbe). Ohne gesetzte Farbe bleibt der Cover-Platzhalter unverändert (Fläche „Ghost“, Herz „Primär“).
- **Auslegung:** Schrift auf einer Fläche in gesetzter Buchfarbe (z. B. der Titel auf dem Cover ohne Foto) erscheint ebenso in der Kontrastfarbe. Die Grenze hell/dunkel ist zentral definiert.
- **Auslegung:** Die Bereiche „Buchrücken +“ und „Schnitt +“ der Buchdetails (REQ-014, Ablageflächen für Fotos) bleiben unverändert.
- Das Einräumen „Nach Farbe“ (REQ-145) nutzt ohne Foto die Buchfarbe, weil es die Darstellung wie im 3D-Modell verwendet (keine Änderung an REQ-145 nötig).

**Reiter „Farbe“ (REQ-138)**
- Das System muss im Reiter „Farbe“ der Bearbeitungsleiste statt des Platzhalters „später“ von oben nach unten zeigen (**Auslegung**: Reihenfolge wie vom CEO aufgezählt):
  1. die aktuelle Farbe als Farbfläche mit ihrem Hex-Wert (Form „#RRGGBB“), daneben den Knopf „Standard“,
  2. vier Lieblingsplätze,
  3. ein Farbfeld für Sättigung (waagerecht) und Helligkeit (senkrecht) im aktuellen Farbton,
  4. einen Farbton-Regler mit Regenbogen-Spur.
- Beim Öffnen des Reiters zeigt er die aktuelle Buchfarbe; bei „Standard“ den Wert der Standardfarbe an dieser Stelle (Regal: „Primär“) (**Auslegung**).
- Der Reiter wirkt auf das ausgewählte Buch, auch wenn bei einem Stapel „Stapel“ aktiv ist (**Auslegung**, wie „Lage“ und „Maße“ in REQ-141).

**Farbe wählen**
- Tippen oder Ziehen im Farbfeld muss Sättigung und Helligkeit setzen; Tippen oder Ziehen am Farbton-Regler den Farbton. Farbfläche und Hex-Wert folgen sofort.
- Der Hex-Wert muss eintippbar sein. Gültig sind sechs Hex-Ziffern mit oder ohne „#“, Groß- und Kleinschreibung egal (**Auslegung**). Eine gültige Eingabe wird mit Enter bzw. beim Verlassen des Feldes übernommen und stellt Farbfeld und Regler passend ein. Eine ungültige Eingabe wird nicht übernommen; das Feld zeigt wieder den bisherigen Wert (**Auslegung**).
- „Standard“ muss die Buchfarbe auf „Standard“ zurücksetzen; die Vorschau zeigt sofort wieder die Farbe aus dem Farbdesign.

**Live-Vorschau, „Sichern“ und „✕“**
- Jede Farbänderung muss sofort am ausgewählten Buch im Regal sichtbar sein (Live-Vorschau).
- „Sichern“ der Bearbeitungsleiste übernimmt die Farbe wie alle Änderungen seit dem Auswählen in den Entwurf; endgültig gespeichert wird sie mit „Fertig“ des Editors (REQ-134, REQ-138) (**Auslegung**: wie die Lage, nicht sofort wie die Maße).
- „✕“ der Bearbeitungsleiste verwirft die Farbänderung zusammen mit allen anderen Änderungen seit dem Auswählen (REQ-138). Verwerfen des Editors (REQ-134) setzt sie ebenfalls zurück.

**Lieblingsplätze**
- Das System muss vier Lieblingsplätze anbieten, die anfangs leer sind. Sie gelten app-weit für alle Bücher und Bibliotheken und werden sofort dauerhaft gespeichert, unabhängig von „Sichern“, „✕“ und „Fertig“ (**Auslegung**).
- Antippen eines leeren Platzes muss die aktuelle Farbe dort speichern.
- Antippen eines belegten Platzes muss dessen Farbe als aktuelle Farbe übernehmen (mit Live-Vorschau).
- Gedrückthalten eines Platzes (Haltedauer wie REQ-135) muss ihn mit der aktuellen Farbe überschreiben; bei einem leeren Platz wirkt es wie Antippen (**Auslegung**).
- **Auslegung:** Ist die aktuelle Farbe „Standard“, speichert ein Lieblingsplatz deren aktuellen Farbwert als feste Farbe.

**Farben**
- Farben der Bedienelemente über Farbrollen aus zentralen Farbrubriken; Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071, REQ-154).

## Akzeptanzkriterien

### AK-1 Aufbau des Reiters
- **Gegeben** im Editor-Modus ist „Alpha“ (ohne Fotos, Buchfarbe „Standard“) ausgewählt, Farbdesign mit Primär „#7B2D3A“
- **Wenn** der Nutzer den Reiter „Farbe“ antippt
- **Dann** zeigt er die aktuelle Farbe mit „#7B2D3A“, den Knopf „Standard“, vier leere Lieblingsplätze, das Farbfeld und den Farbton-Regler mit Regenbogen-Spur
- **Und** „später“ erscheint nicht

### AK-2 Farbe wählen mit Live-Vorschau
- **Gegeben** der Reiter „Farbe“ für „Alpha“ ist offen
- **Wenn** der Nutzer den Farbton-Regler auf Blau stellt und im Farbfeld in die obere rechte Ecke tippt
- **Dann** zeigen Farbfläche und Hex-Wert ein kräftiges Blau
- **Und** „Alpha“ erscheint im Regal sofort in diesem Blau

### AK-3 Hex-Wert eintippen
- **Gegeben** der Reiter „Farbe“ ist offen
- **Wenn** der Nutzer „1a6b3c“ eintippt und Enter drückt, im zweiten Durchlauf „12345“ bzw. „#GG0000“
- **Dann** ist die aktuelle Farbe „#1A6B3C“ und „Alpha“ zeigt sie
- **Und** im zweiten Durchlauf wird nichts übernommen, das Feld zeigt wieder den bisherigen Wert

### AK-4 Sichern und Fertig speichern, überall wirksam
- **Gegeben** „Alpha“ ohne Fotos und ohne Text „Worum geht es?“ steht in den Bibliotheken „Zuhause“ und „Büro“ und im Jahresziel-Regal
- **Wenn** der Nutzer in „Zuhause“ „#1A6B3C“ setzt, „Sichern“ und „Fertig“ antippt und die App neu startet
- **Dann** zeigen Frontcover, Buchrücken und Rückseite von „Alpha“ in „Zuhause“, in „Büro“, im Jahresziel-Regal und in der 3D-Ansicht „#1A6B3C“
- **Und** der Bereich „Cover“ der Buchdetails zeigt die Fläche in „#1A6B3C“ mit dem Titel in Kontrastfarbe
- **Und** der Cover-Platzhalter von „Alpha“ in den Buchlisten hat die Fläche „#1A6B3C“ und das Herz in Kontrastfarbe
- **Und** Schnitt, Ober- und Unterkante zeigen weiter das Seitenmuster „Buchseiten“

### AK-5 Fotos haben Vorrang
- **Gegeben** „Beta“ hat ein Foto des Buchrückens, aber kein Frontcover und keinen Text „Worum geht es?“; die Buchfarbe ist „#1A6B3C“
- **Wenn** „Beta“ mit Rücken vorn, mit Cover vorn und in der 3D-Ansicht angezeigt wird
- **Dann** zeigt der Rücken das Foto, Frontcover und Rückseite sind „#1A6B3C“

### AK-6 „✕“ verwirft
- **Gegeben** „Alpha“ hat die Buchfarbe „Standard“
- **Wenn** der Nutzer „#1A6B3C“ setzt und in der Bearbeitungsleiste „✕“ antippt
- **Dann** zeigt „Alpha“ wieder die Standardfarbe
- **Und** setzt er die Farbe erneut, sichert, und wählt im Editor „✕“ und „Verwerfen“, gilt ebenfalls wieder „Standard“

### AK-7 Standard folgt dem Farbdesign, „Standard“ setzt zurück
- **Gegeben** „Alpha“ hat „Standard“, „Beta“ hat „#1A6B3C“ (beide ohne Fotos)
- **Wenn** der Nutzer ein Farbdesign mit anderer Primärfarbe wählt
- **Dann** zeigt „Alpha“ die neue Primärfarbe, „Beta“ bleibt „#1A6B3C“
- **Und wenn** er bei „Beta“ im Reiter „Farbe“ „Standard“, „Sichern“ und „Fertig“ antippt, zeigt „Beta“ die neue Primärfarbe und folgt künftigen Designwechseln

### AK-8 Lieblingsplätze speichern, übernehmen, überschreiben
- **Gegeben** alle vier Lieblingsplätze sind leer, die aktuelle Farbe von „Alpha“ ist „#1A6B3C“
- **Wenn** der Nutzer Platz 1 antippt
- **Dann** ist Platz 1 mit „#1A6B3C“ belegt
- **Und wenn** er „Beta“ auswählt, im Reiter „Farbe“ Platz 1 antippt, ist die aktuelle Farbe von „Beta“ „#1A6B3C“ mit Live-Vorschau
- **Und wenn** er „#FF0000“ eintippt und Platz 1 gedrückt hält, ist Platz 1 mit „#FF0000“ belegt

### AK-9 Lieblingsplätze app-weit und dauerhaft
- **Gegeben** Platz 2 wurde in „Zuhause“ mit „#FF0000“ belegt, danach wurde in der Bearbeitungsleiste „✕“ und im Editor „Verwerfen“ gewählt
- **Wenn** die App neu gestartet wird und der Nutzer in „Büro“ ein Buch auswählt und den Reiter „Farbe“ öffnet
- **Dann** ist Platz 2 mit „#FF0000“ belegt

## Abgrenzung (nicht Teil dieses REQ)

- Farbe für einzelne Flächen getrennt (Cover, Rücken, Rückseite haben immer dieselbe Buchfarbe; Ausnahme Rückseite mit Text, REQ-177).
- Farbe des Seitenblocks.
- Setzen der Buchfarbe außerhalb der Bearbeitungsleiste, z. B. in den Buchdetails.
- Automatisches Ermitteln einer Buchfarbe aus Fotos.
- Mehr als vier Lieblingsplätze, Löschen eines Lieblingsplatzes.

## Qualitätsanforderungen

- Die Live-Vorschau muss beim Ziehen im Farbfeld und am Regler ohne spürbare Verzögerung folgen (Prüfung durch den CEO in der APK, kein AK).
- Tippflächen der Lieblingsplätze und des Knopfs „Standard“ mindestens 44 px (REQ-065).
- Umrechnung Farbton/Sättigung/Helligkeit ↔ Hex muss als reine Logik ohne Oberfläche testbar sein.

## Abhängigkeiten

- **REQ-138** (Reiter „Farbe“ war Platzhalter „später“; Anforderung und AK-7 nachgezogen), **REQ-134** (Entwurf, „Fertig“, „Verwerfen“), **REQ-135** (Haltedauer), **REQ-141** (Stapel).
- **REQ-076** (Flächen „Primär“ im 3D-Modell, Seitenmuster), **REQ-131** (Darstellung im Regal), **REQ-124** (Jahresziel-Regal), **REQ-014** (Bereich „Cover“ ohne Bild), **REQ-010, REQ-020** (Cover-Platzhalter), **REQ-145** („Nach Farbe“), **REQ-068, REQ-110, REQ-160** (Farbdesigns), **REQ-127** (Löschen), ADR-0002.

## Offene Fragen

- Keine.

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-16 | Erstellt aus CEO-Feedback 0.17.2 (`feedback-0.17.2.md`, Punkt 5), vom CEO im Chat entschieden, Umsetzung am 2026-12-16 freigegeben. Auslegungen markiert („Platzhalter“ = Cover-Platzhalter und Bereich „Cover“ der Buchdetails, Kontrastfarbe für Herz und Titel, Standard je Ort wie bisher, Ablageflächen „Buchrücken +“/„Schnitt +“ unverändert, Reihenfolge des Aufbaus, Hex-Eingabe, Speichern über Entwurf/„Fertig“, Lieblingsplätze sofort gespeichert, Halten auf leerem Platz, Standardfarbe als feste Farbe gespeichert, Wirkung bei „Stapel“). Status „Abgestimmt“ | Anforderungsmanager |
| 2026-12-23 | Mini-Änderung 0.18.4 (Auftrag Scrum Master): Ausnahme für die 3D-Rückseite mit Text „Worum geht es?“ (REQ-177). Anforderung und Abgrenzung ergänzt, AK-4 und AK-5 auf „ohne Text“ präzisiert. Status unverändert | Anforderungsmanager |
