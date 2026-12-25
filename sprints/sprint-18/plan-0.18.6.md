# Sprint 18, Teil F – Version 0.18.6: Jahresbingo

**Basis:** `main` nach PR #31 (0.18.5). **Branch:** `sprint-18/teil-f`.
**Quelle:** `claude/sprint-18.md`; Konzept und Vorschau vom CEO am 2026-12-25 bestätigt, Zusammenfassung mit Auslegungen vorgelegt, Umsetzung beauftragt („Starte bitte mit der Umsetzung!“). Kein Prototyp, keine APK.
**Referenzen** in `docs/requirements/referenzen/`: `KONZEPT-018-6-*.png`, `bingo-vorschau/` (interaktive Vorschau, **maßgeblich für Aussehen, Animation, Sticker**; bei Widerspruch gilt sie vor den Bildern). Aufgaben: `sprints/sprint-18/bingo-aufgaben.txt` (alle unverändert übernehmen, Gruppe je `#`, erstes Zeichen = Emoji).
**Pflichtprüfungen:** kein Branch mit fehlendem Inhalt (`sprint-17/optik` bekannt). Höchste REQ-Nummer: 180.

| REQ | Inhalt |
|---|---|
| REQ-181 | Bingokarte anlegen: Größe, Felder, Würfel, Anordnung, Start |
| REQ-182 | Felder gestalten: Emoji, Sticker, Bild |
| REQ-183 | Spielen: Feld vergrößern, mit Buch und Datum als geschafft markieren |
| REQ-184 | „BINGO!“: Animation, Stempel, Liste „Deine Bingos“ |
| REQ-185 | Bingo auf der Startseite, kompakt oder groß |
| REQ-186 | Jahre: laufende Karte, nächste vorbereiten, „Vergangene Jahre“ |

## Ausgestaltung (CEO bestätigt, Ergänzungen als Auslegung SM am 2026-12-25 vorgelegt)
### Anlegen (REQ-181)
- 3 × 3, 4 × 4, 5 × 5 (Voreinstellung 5 × 5), **kein Freifeld**. Leere Felder gestrichelt mit „+“. Titel „Neues Bingo“, danach „Bingo <Jahr>“.
- Antippen öffnet das Blatt „Feld ausfüllen“: Vorschau des Feldes, Textfeld (höchstens 40 Zeichen), Gestaltung (REQ-182), „Vorschlag würfeln“, „Übernehmen“. Ein ausgefülltes Feld lässt sich ändern und leeren.
- „Vorschlag würfeln“ setzt Text und passendes Emoji, wiederholt antippbar. „Rest würfeln“ füllt alle leeren Felder. Keine Aufgabe doppelt auf derselben Karte (Vergleich ohne Groß-/Kleinschreibung und Randleerzeichen, auch gegen eigene Texte).
- „Mischen“ ordnet alle Felder zufällig an, auch leere. Verschieben per langem Drücken und Ziehen: Feld tauscht den Platz mit dem Zielfeld. Kurzes Antippen öffnet weiter das Blatt.
- Kleinere Größe: überzählige ausgefüllte Felder gehen erst nach Rückfrage verloren; größere Größe behält alles. Felder rücken in Lesereihenfolge nach, ausgefüllte zuerst.
- Der Entwurf wird bei jeder Änderung gespeichert und übersteht einen Neustart.
- „Bingo starten“ erst aktiv, wenn alle Felder ausgefüllt sind; Rückfrage, dass die Karte danach fest ist. Danach keine Änderung an Aufgaben, Gestaltung, Größe, Anordnung.
- Bingo löschen: „Karte löschen“ mit Rückfrage ganz unten auf der Bingo-Seite, für Entwurf und laufende Karte (**Auslegung SM**, damit ein Fehlstart nicht das Jahr blockiert).

### Gestalten (REQ-182)
- Genau eines je Feld: „Ohne | Emoji | Sticker | Bild“. Voreinstellung „Ohne“; Würfel setzt „Emoji“.
- Emoji: eigenes Eingabefeld über die Tastatur, höchstens drei Emojis, anderer Text wird nicht angenommen. Steht über dem Text, Abstand wie in der Vorschau.
- Sticker: Auswahl der 24 gezeichneten (`bingo-vorschau/sticker.js`) und „Aus Galerie“. Gezeichnete stehen über dem Text und nehmen Farbe Primär/Fläche der Palette an. Galerie-Sticker kleben schräg auf der rechten oberen Ecke, Durchsichtigkeit bleibt erhalten (PNG/WebP).
- Bild aus der Galerie, quadratisch zugeschnitten, füllt das Feld, Text unten auf halbdeckendem Grund.
- Bilder über die vorhandene Bildverarbeitung verkleinern (lange Seite höchstens 800 px) und dauerhaft speichern; mit Feld oder Karte löschen, keine verwaisten Dateien.

### Spielen (REQ-183)
- Antippen vergrößert das Feld aus seinem Platz heraus, erneutes Antippen, Abdunklung oder Android-Zurück schließt es.
- Offenes Feld: „Welches Buch?“ mit Covern, waagerecht scrollbar, zuletzt beendete zuerst; „Geschafft am“ mit dem Beendet-Datum des Buches vorbelegt und änderbar (01.01. bis 31.12. des Kartenjahres, nicht in der Zukunft); „Geschafft“.
- Zur Auswahl: Bücher mit Status *gelesen* und „Beendet am“ im Kartenjahr, die auf dieser Karte noch kein Feld füllen. Keine vorhanden: Hinweis „Du hast noch kein passendes Buch beendet“, „Geschafft“ inaktiv.
- Geschafftes Feld: ausgegraut (GhostFrame), Stern, Buchtitel, Datum TT.MM.JJ. Vergrößert: Aufgabe, großer Stern, Titel, Datum, „Ändern“ (Buch und Datum) und „Nicht geschafft“.
- Buch gelöscht oder nicht mehr gelesen: Feld bleibt geschafft, Titel und Datum sind am Feld gespeichert (**Auslegung SM**).
- Stern: hell `stern-hell.png`, dunkle Paletten `stern-dunkel.png`.

### BINGO! (REQ-184)
- Reihen: alle Zeilen, Spalten, beide Diagonalen. Datum einer Reihe = spätestes Datum ihrer Felder.
- Neue Reihe: Animation wie in der Vorschau (Sterne nacheinander, Rahmen in Primär, diagonaler Stempel „BINGO!“ mit Datum, Konfetti). Stempel verschwindet beim nächsten Antippen der Karte, der Rahmen bleibt. Mehrere Reihen zugleich: eine gemeinsame Animation. Ganze Karte: größere Animation, Stempel bleibt dauerhaft (auch nach Neustart und in „Vergangene Jahre“) mit dem Datum des letzten Feldes.
- Nur beim Schaffen, nicht beim Öffnen der Seite und nicht beim Ändern ohne neue Reihe. Bei „Bewegungen reduzieren“ ohne Bewegung, Stempel erscheint trotzdem.
- Flüssig: nur `transform`/`opacity`, kein Neuzeichnen der Karte während der Animation, keine neue Abhängigkeit.
- Liste „Deine Bingos“ unter der Karte: „Zeile 5 horizontal“, „Spalte 2 vertikal“, „Diagonal von links oben“, „Diagonal von links unten“, „Ganze Karte“, jeweils „Bingo am TT.MM.JJJJ“, nach Datum aufsteigend, ohne Bingo ausgeblendet.

### Startseite (REQ-185)
- Neuer Bereich `bingo` „Bingo“ hinter „Jahresziel“; nach dem Update sichtbar. In „Deine Startseite“ unter der Zeile „Bingo“: „Ansicht: Kompakt | Groß“, Voreinstellung Kompakt, gilt mit „Speichern“.
- Kompakt: Mini-Karte, „Bingo <Jahr>“, „7 von 25“, „1 Reihe geschafft“ / „n Reihen geschafft“; Antippen öffnet die Bingo-Seite. Groß: ganze Karte, Felder direkt spielbar samt Animation; Überschrift öffnet die Bingo-Seite.
- Keine Karte: Kachel „Bingo <Jahr> anlegen“. Entwurf: „Bingo <Jahr> weiter ausfüllen“ mit „9 von 25 Feldern ausgefüllt“. Im Dezember ohne laufende Karte bietet die Kachel die fürs nächste Jahr an.
- Bingo-Seite: vollwertige Seite, Menüpunkt „Start“ aktiv, Zurück führt zur Startseite.

### Jahre (REQ-186)
- Eine Karte je Kalenderjahr. Fürs laufende Jahr jederzeit anlegbar, vom 01.12. bis 31.12. zusätzlich fürs nächste. Dann Umschalter „2027 läuft | 2028 vorbereiten“ (gestartet: „2028 bereit“). Eine vorbereitete, gestartete Karte ist ab 01.01. spielbar, vorher Hinweis „Spielbar ab 01.01.<Jahr>“.
- „Vergangene Jahre ›“ erscheint, sobald es eine Karte eines früheren Jahres gibt: Liste mit Mini-Karte, „18 von 25 Feldern“, Bingos; Antippen öffnet die Karte. Felder vergrößerbar. Nachtragen mit Datum im Kartenjahr bleibt möglich (**Auslegung SM**: Bücher vom 31.12. werden oft erst im Januar eingetragen). Nie gestartete Entwürfe vergangener Jahre erscheinen dort nicht und werden gelöscht.

### Update-Fenster, Einträge 0.18.6 (Entwurf SM, Freigabe durch CEO offen)
- **Bingo:** Leg dir ein Jahresbingo mit eigenen Aufgaben an oder lass den Würfel entscheiden.
- **Sticker:** Verschönere deine Felder mit Emojis, 24 gezeichneten Stickern oder eigenen Bildern.
- **BINGO!:** Hast du eine Reihe voll, wird gefeiert. Alle Bingos stehen mit Datum unter der Karte.
- **Startseite:** Dein Bingo steht kompakt oder groß auf der Startseite, einstellbar im Profil.

## Schnittstellen-Absprache Entwickler / Tester
- `src/domain/bingo.ts`: `BingoKarte { jahr: number; groesse: 3|4|5; gestartet: boolean; felder: BingoFeld[] }`, `BingoFeld { text: string; deko?: Deko; geschafft?: { buchId: string; titel: string; datum: string /* JJJJ-MM-TT */ } }`, `Deko = { art: 'emoji'; wert: string } | { art: 'sticker'; wert: string } | { art: 'galerieSticker' | 'bild'; bildId: string }`; `neueKarte(jahr, groesse?)`, `groesseAendern`, `mischen(karte, zufall)`, `tauschen(karte, a, b)`, `restWuerfeln(karte, zufall)`, `vorschlag(karte, zufall, ausser?)`, `startbar(karte)`, `starten`, `reihen(karte): { name: string; felder: number[]; datum: string }[]`, `kartenDatum(karte)`, `waehlbareBuecher(karte, buecher)`, `anlegbareJahre(heute: Date): number[]`, `spielbar(karte, heute)`. `zufall: () => number`.
- `src/domain/bingoAufgaben.ts`: `BINGO_AUFGABEN: readonly { gruppe: string; emoji: string; text: string }[]`. `src/bingo/sticker.ts(x)`: `STICKER` mit Kennungen aus `sticker.js`.
- `BingoRepository` (`alle()`, `laden(jahr)`, `speichern(karte)`, `loeschen(jahr)`, Bilder `bildSpeichern`, `bildLaden`, `bildLoeschen`) mit Vertragstest `tests/contract/bingoRepository.contract.ts`; Varianten wie bei den anderen Repositories. SQLite Migration 25. Einstellung `startBingoAnsicht` (`kompakt|gross`).
- Kennungen: Seite `[data-bingo-seite]`; Größe `[data-bingo-groesse="3|4|5"]` (aria-pressed); Karte `[data-bingo-karte="<jahr>"]`; Feld `[data-bingo-feld="<0-basiert>"]` mit `data-zustand="leer|offen|geschafft"` und `data-in-reihe="true"`; `[data-bingo-rest-wuerfeln]`, `[data-bingo-mischen]`, `[data-bingo-starten]`, `[data-bingo-loeschen]`; Rückfragen `[data-bingo-rueckfrage]` mit `[data-rueckfrage-ja]`/`[data-rueckfrage-nein]`. Blatt `[data-blatt-bingofeld]`: `textarea[data-bingo-text]`, `[data-bingo-deko="ohne|emoji|sticker|bild"]` (role tab), `[data-bingo-emoji]`, `[data-bingo-sticker="<id>"]`, `[data-bingo-galerie]`, `[data-bingo-wuerfeln]`, `[data-bingo-leeren]`, `[data-bingo-uebernehmen]`. Vergrößert `[data-bingo-gross]`: `[data-bingo-buch="<buchId>"]`, `[data-bingo-datum]`, `[data-bingo-geschafft]`, `[data-bingo-aendern]`, `[data-bingo-nicht-geschafft]`. Stempel `[data-bingo-stempel="reihe|karte"]`, Liste `[data-bingo-liste]` mit `[data-bingo-eintrag]`. Jahre `[data-bingo-jahr="<jahr>"]`, `[data-bingo-vergangene]`, `[data-bingo-vergangen="<jahr>"]`. Startseite `[data-start-abschnitt="bingo"]` mit `data-ansicht="kompakt|gross"`; `[data-start-bingo-ansicht="kompakt|gross"]` im Blatt.
- Tauschen zusätzlich per Tastatur: Umschalt + Pfeiltasten auf dem Feld.

## Umsetzung in zwei Schritten
1. Entwickler 1: Fachlogik, Aufgaben, Sticker, Speicher mit Migration, Seite mit Anlegen und Gestalten (REQ-181, 182).
2. Entwickler 2: Spielen, Animation, Startseite, Jahre (REQ-183 bis 186), Version 0.18.6, Update-Texte.

## Risiken
- Emoji-Darstellung hängt von der Android-Version ab. Lange Wörter in 5 × 5: Schrift je Feld einpassen, nichts abschneiden.
- `aenderungen.ts` bleibt ohne Imports. Lint und Quelltext-Tests (REQ-003, 008, 111) prüfen `src/`: Aufgabe „Von deiner Wunschliste“ ist Anzeigetext.
