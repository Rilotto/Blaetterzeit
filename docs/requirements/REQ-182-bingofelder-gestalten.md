---
id: REQ-182
titel: Bingo – Felder mit Emoji, Sticker oder Bild gestalten
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **meine Bingofelder mit Emojis, Stickern oder Bildern verschönern**, damit **die Karte nach mir aussieht**.

Quelle: `sprints/sprint-18/plan-0.18.6.md`; Konzept und Zusammenfassung vom CEO am 2026-12-25 bestätigt, Umsetzung beauftragt („Starte bitte mit der Umsetzung!“). „**Auslegung**“ hat der CEO noch nicht gesehen.

CEO (2026-12-25, wörtlich), zu den Stickern: „Es soll im Stil sein, wie die Icons im Hauptreiter Untern mit Start, Bücher, Bibliothek, ...“

Bilder: [Gestalten, Bilder 7–9](referenzen/KONZEPT-018-6-gestalten.png), [interaktive Vorschau](referenzen/bingo-vorschau/index.html), [Sticker](referenzen/bingo-vorschau/sticker.js). Bei Widerspruch gilt die Vorschau.

## Anforderung (Satzschablone)

**Auswahl**
- Das System muss im Blatt „Feld ausfüllen“ (REQ-181) die Wahl „Ohne | Emoji | Sticker | Bild“ anbieten. Je Feld gilt genau eine Art. Voreinstellung ist „Ohne“, der Würfel setzt „Emoji“.
- Die Vorschau im Blatt muss jede Änderung sofort zeigen.
- Ist bei „Emoji“, „Sticker“ oder „Bild“ nichts gewählt, gilt „Ohne“ (**Auslegung**).
- „Leeren“ entfernt auch die Gestaltung, sofort und ohne „Übernehmen“. Für „Leeren“, erstes Speichern und Worttrennung gilt REQ-181 (**Auslegung**).

**Emoji**
- Das System muss ein eigenes Eingabefeld für höchstens drei Emojis bieten, eingegeben über die Tastatur. Andere Zeichen nimmt es nicht an. Ein zusammengesetztes Emoji zählt als eines.
- Emojis stehen über dem Text, Abstand wie in der Vorschau.

**Sticker**
- Das System muss die 24 gezeichneten Sticker aus `sticker.js` und „Aus Galerie“ anbieten.
- Gezeichnete Sticker stehen über dem Text und nehmen die Farben der aktiven Palette an: Linie Primär, Fläche nach der Vorschau.
- Sticker aus der Galerie kleben schräg auf der rechten oberen Ecke des Feldes. Durchsichtige Bereiche (PNG, WebP) bleiben durchsichtig.

**Bild**
- Ein Bild aus der Galerie muss quadratisch zugeschnitten das ganze Feld füllen, der Text steht unten auf halbdeckendem Grund.

**Speichern**
- Das System muss Galerie-Bilder auf höchstens 800 px an der langen Seite verkleinern und dauerhaft über die Repository-Schnittstelle speichern (ADR-0002).
- Wird ein Bild ersetzt oder werden Feld oder Karte gelöscht, muss das System die zugehörige Bilddatei löschen. Verworfene Eingaben hinterlassen keine Datei.

## Akzeptanzkriterien

### AK-1 Voreinstellung und Würfel
- **Gegeben** das Blatt „Feld ausfüllen“ eines leeren Feldes
- **Wenn** es sich öffnet bzw. der Nutzer „Vorschlag würfeln“ antippt
- **Dann** ist „Ohne“ bzw. „Emoji“ mit dem Emoji des Vorschlags gewählt

### AK-2 Genau eine Gestaltung
- **Gegeben** ein Feld mit dem Emoji 🐉
- **Wenn** der Nutzer „Sticker“ wählt, den Sticker „Drache“ antippt und übernimmt
- **Dann** zeigt das Feld nur den Sticker über dem Text, kein Emoji
- **Und** mit „Ohne“ zeigt es nach dem Übernehmen nur den Text

### AK-3 Emoji-Eingabe
- **Gegeben** das Emoji-Eingabefeld
- **Wenn** der Nutzer „a⚔️1❤️🏴‍☠️🐉“ eingibt
- **Dann** stehen dort genau ⚔️❤️🏴‍☠️
- **Und** nach dem Übernehmen stehen sie über dem Text des Feldes

### AK-4 24 gezeichnete Sticker
- **Gegeben** die Auswahl „Sticker“
- **Wenn** der Nutzer sie betrachtet
- **Dann** sieht er alle 24 Sticker aus `sticker.js`, vom „Bücherstapel“ bis zur „Blume“, und „Aus Galerie“

### AK-5 Sticker folgen der Palette
- **Gegeben** ein Feld mit dem Sticker „Mond“ in „Pergament“
- **Wenn** der Nutzer das Farbdesign auf „Nachtwald“ wechselt
- **Dann** hat der Sticker die Farben von „Nachtwald“

### AK-6 Sticker aus der Galerie
- **Gegeben** ein PNG mit durchsichtigem Hintergrund
- **Wenn** der Nutzer es über „Aus Galerie“ wählt und übernimmt
- **Dann** klebt es schräg auf der rechten oberen Ecke des Feldes, der Hintergrund bleibt durchsichtig

### AK-7 Bild füllt das Feld
- **Gegeben** ein Foto im Querformat
- **Wenn** der Nutzer es unter „Bild“ wählt und übernimmt
- **Dann** füllt es unverzerrt und quadratisch zugeschnitten das Feld, der Text steht unten auf halbdeckendem Grund

### AK-8 Verkleinert und dauerhaft gespeichert
- **Gegeben** ein Foto mit 4000 × 3000 px
- **Wenn** der Nutzer es als Bild übernimmt und die App neu startet
- **Dann** ist das Feld unverändert, und das gespeicherte Bild ist an der langen Seite höchstens 800 px groß

### AK-9 Keine verwaisten Dateien
- **Gegeben** ein Feld mit gespeichertem Bild
- **Wenn** der Nutzer das Bild ersetzt, die Gestaltung wechselt, das Feld leert, es durch eine kleinere Größe verliert oder die Karte löscht
- **Dann** ist die alte Bilddatei nicht mehr gespeichert
- **Und** wählt er ein Bild und schließt das Blatt mit „✕“, bleibt das Feld samt altem Bild unverändert und keine neue Datei zurück

### AK-10 Galerie abgebrochen
- **Gegeben** ein Feld mit Emoji im Blatt „Feld ausfüllen“
- **Wenn** der Nutzer die Galerie ohne Auswahl schließt und danach „✕“ antippt
- **Dann** ist das Feld unverändert, ohne Fehlermeldung

## Abgrenzung (nicht Teil dieses REQ)

- Aufnehmen mit der Kamera, Zuschnitt von Hand, Position der Sticker ändern.
- Eigene Emoji-Auswahl der App. Das Aussehen der Emojis hängt von der Android-Version ab.

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071), Text auf Bildern bleibt lesbar.

## Abhängigkeiten

- **REQ-181** (Blatt, Würfel), **REQ-019** (Muster Bildspeicherung), **REQ-068**, ADR-0002.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-25 | Erstellt aus dem vom CEO bestätigten Plan 0.18.6 und beauftragt. Auslegungen markiert. Status „In Umsetzung“ (Festlegung Scrum Master) | Anforderungsmanager |
| 2026-12-25 | Festlegung Scrum Master als Auslegung: „Leeren“ wirkt sofort, Verweis auf REQ-181 | Anforderungsmanager |
