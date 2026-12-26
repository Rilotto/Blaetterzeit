---
id: REQ-128
titel: Profil – Hintergrundbild aus der Galerie mit Abdeckung in der Palettenfarbe
status: Implementiert
prioritaet: Could
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **ein eigenes Bild als App-Hintergrund wählen**, damit **die App persönlicher wirkt**.

CEO (2026-11-30, im Chat festgelegt): Profil, Abschnitt „App“, Zeile „Hintergrundbild“ direkt nach „Design“ (Reihenfolge Design, Hintergrundbild, Regalbretter, Logo, Versionsinfo). Bilder aus der Galerie hochladen, auf Bildschirmformat zuschneiden; hochgeladene Bilder bleiben gespeichert, man kann wechseln und jedes einzeln löschen; „kein Bild“ wählbar. Bild app-weit hinter allen vollwertigen Seiten; Bottom-Sheets behalten ihren einfarbigen Hintergrund. Ohne Bild wie bisher; Palettenwechsel behält das Bild. Darüber eine Schicht in der Hintergrundfarbe der Palette, Stärke per Regler, dauerhaft gespeichert. Sonst bleibt alles wie bisher.

## Anforderung (Satzschablone)

**Zeile**
- Das System muss in der Karte „App“ (REQ-066) die Zeile „Hintergrundbild“ direkt unter „Design“ anzeigen (Reihenfolge Design, Hintergrundbild, Regalbretter, Charakterkarten, Buchschatten, Deine Startseite, Logo, Autorennamen, Versionsinfo; **Auslegung**: „Autorennamen“ an REQ-156 angeglichen), mit Pfeil und rechts dem Wert „Kein Bild“ bzw. „Eigenes Bild“ (**Auslegung**: Wert).
- Antippen öffnet das Fenster „Hintergrundbild“ als Blatt im Stil der Fenster „Design“/„Logo“ (REQ-067, REQ-122) (**Auslegung**).

**Fenster „Hintergrundbild“**
- Das System muss als Raster anzeigen: zuerst die Kachel „Kein Bild“, dann alle hochgeladenen Bilder als Miniaturen (zuletzt hochgeladenes zuerst), zuletzt die Kachel „Bild hinzufügen“ (**Auslegung**: Aufbau).
- Die aktive Wahl trägt einen Haken in „Primär“. Antippen von „Kein Bild“ oder einer Miniatur übernimmt sofort und speichert dauerhaft (ADR-0002); kein „Sichern“.
- „Bild hinzufügen“ öffnet die Galerie (REQ-016). Nach der Auswahl zeigt das System einen Zuschnitt mit festem Seitenverhältnis des Bildschirms (Hochformat), Ausschnitt verschieb- und zoombar; „Übernehmen“ speichert das Bild dauerhaft und macht es aktiv, Abbrechen speichert nichts (**Auslegung**: Zuschnitt-Bedienung, neues Bild wird aktiv).
- Jede Miniatur hat ein Lösch-Symbol (X). Antippen fragt „Bild löschen?“ mit „Löschen“/„Abbrechen“; „Löschen“ entfernt das Bild dauerhaft. War es aktiv, gilt danach „Kein Bild“ (**Auslegung**: Lösch-Symbol, Rückfrage).
- Unter dem Raster steht der Regler „Abdeckung“ (0–100 %). Änderungen wirken sofort sichtbar und werden dauerhaft gespeichert. Voreinstellung 60 % (**Auslegung**: Name, Bereich, Voreinstellung).
- Ohne Galeriezugriff verhält sich „Bild hinzufügen“ wie REQ-016 bei verweigertem Zugriff.

**Wirkung**
- Ist ein Bild aktiv, muss das System es als Hintergrund aller vollwertigen Seiten anzeigen (Seiten der Hauptnavigation und ganzseitige Ansichten wie Buchdetails, Übersichten, Listen), bildschirmfüllend und beim Scrollen feststehend (**Auslegung**: feststehend).
- Über dem Bild liegt eine Schicht in der Hintergrundfarbe der aktiven Palette mit der Deckkraft des Reglers „Abdeckung“.
- Bottom-Sheets, Auswahlmenüs und Rückfrage-Fenster behalten ihren einfarbigen Hintergrund. Karten, Kacheln, Pillen, Texte und alle übrigen Elemente bleiben unverändert (**Auslegung**: auch Menüs und Fenster einfarbig; die 3D-Ansicht behält ihren verschwommenen Hintergrund).
- Ohne aktives Bild zeigt das System den einfarbigen Hintergrund der Palette wie bisher.
- Beim Wechsel von Farbdesign oder Stil (REQ-068, REQ-071, REQ-110) bleibt das Bild aktiv; die Schicht nimmt die Hintergrundfarbe der neuen Palette an.

## Akzeptanzkriterien

### AK-1 Zeile und Reihenfolge
- **Gegeben** die Seite „Profil“
- **Wenn** der Nutzer die Karte „App“ betrachtet
- **Dann** stehen dort „Design“, „Hintergrundbild“, „Regalbretter“, „Charakterkarten“, „Buchschatten“, „Deine Startseite“, „Logo“, „Autorennamen“, „Versionsinfo“ in dieser Reihenfolge; „Hintergrundbild“ zeigt „Kein Bild ›“

### AK-2 Hochladen und Zuschnitt
- **Gegeben** das Fenster „Hintergrundbild“, ein Galeriebild im Querformat
- **Wenn** der Nutzer „Bild hinzufügen“ wählt, das Bild auswählt und „Übernehmen“ antippt
- **Dann** ist das Bild im Seitenverhältnis des Bildschirms gespeichert, als Miniatur im Raster und mit Haken aktiv
- **Und** nach einem Neustart ist es weiterhin aktiv

### AK-3 Wechseln, „Kein Bild“, Löschen
- **Gegeben** zwei hochgeladene Bilder A (aktiv) und B
- **Wenn** der Nutzer B antippt, dann „Kein Bild“, dann B wieder, dann A löscht (Rückfrage „Löschen“)
- **Dann** ist nacheinander B aktiv, kein Bild aktiv, B aktiv; A ist nicht mehr im Raster, B bleibt aktiv
- **Und** wird anschließend das aktive B gelöscht, gilt „Kein Bild“

### AK-4 Hintergrund mit Abdeckung
- **Gegeben** Bild aktiv, Abdeckung 60 %
- **Wenn** der Nutzer Startseite, „Bücher“, Statistik, Profil und Buchdetails öffnet
- **Dann** liegt hinter jeder Seite das Bild mit einer Schicht in der Hintergrundfarbe der Palette mit 60 % Deckkraft
- **Und** ein geöffnetes Bottom-Sheet (z. B. „Design“) hat seinen einfarbigen Hintergrund

### AK-5 Regler
- **Gegeben** Bild aktiv
- **Wenn** der Nutzer „Abdeckung“ auf 20 % stellt und die App neu startet
- **Dann** hat die Schicht 20 % Deckkraft; ohne frühere Einstellung 60 %

### AK-6 Palettenwechsel und ohne Bild
- **Gegeben** Bild aktiv
- **Wenn** der Nutzer ein anderes (auch dunkles) Farbdesign wählt
- **Dann** bleibt das Bild, die Schicht hat die Hintergrundfarbe der neuen Palette
- **Und** mit „Kein Bild“ zeigen die Seiten den einfarbigen Palettenhintergrund wie bisher

## Abgrenzung (nicht Teil dieses REQ)

- Bilder aus der Kamera oder online; eigene Bilder je Seite; Unschärfe-Effekte.

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071, REQ-110).

## Abhängigkeiten

- REQ-016, REQ-066 (Zeilen angepasst), REQ-067, REQ-068, REQ-071, REQ-110, REQ-113, REQ-122, REQ-125 (Reihenfolge angepasst), ADR-0002.

## Offene Fragen

- Keine.

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-11-30 | Erstellt (S15-4). Inhalte vom CEO am 2026-11-30 im Chat festgelegt. Auslegungen markiert (Zeilenwert, Fensteraufbau, Zuschnitt-Bedienung, neues Bild aktiv, Löschen mit Rückfrage, Regler „Abdeckung“ 0–100 % Voreinstellung 60 %, Bild feststehend, Menüs/Fenster einfarbig, 3D-Ansicht unverändert). Beauftragt (wörtlich): „setze den Sprint 15 so jetzt um“. Status „Abgestimmt“ | Anforderungsmanager |
| 2026-12-08 | Mini-Änderung (0.16.1): Reihenfolge an REQ-156 angeglichen, „Autorennamen“ zwischen „Logo“ und „Versionsinfo“ (**Auslegung**, abgeleitet aus REQ-156). Anforderung und AK-1 angepasst. Status unverändert | Anforderungsmanager |
| 2026-12-09 | Mini-Änderung Sprint 17 (REQ-157): Zeile „Buchschatten“ zwischen „Regalbretter“ und „Logo“ ergänzt. Anforderung und AK-1 angepasst. Status unverändert | Anforderungsmanager |
| 2026-12-25 | Mini-Änderung 0.18.5 (REQ-178): Zeile „Deine Startseite“ zwischen „Buchschatten“ und „Logo“. Anforderung und AK-1 angepasst. Status unverändert | Anforderungsmanager |
| 2026-12-26 | Mini-Änderung 0.18.8 (REQ-195): Zeile „Charakterkarten“ zwischen „Regalbretter“ und „Buchschatten“. Anforderung und AK-1 angepasst. Status unverändert | Anforderungsmanager |
