# Sprint 18, Teil H – Version 0.18.8: Figuren & Orte

**Basis:** `main` nach PR #33 (0.18.7). **Branch:** `sprint-18/teil-h`.
**Quelle:** `claude/sprint-18.md`; Konzept, Schimmer und Szenen vom CEO am 2026-12-26 bestätigt („Ja starte mit der Umsetzung“). Kein Prototyp, keine APK.
**Referenzen** in `docs/requirements/referenzen/`: `KONZEPT-018-8-*.jpg` (Ablauf 1–6 und drei Kartenstile), `figuren-vorschau/schimmer.html` (**maßgeblich für Schimmer und Aussehen der drei Stile**). Gezeigte Figuren sind Beispiele, nicht einbauen. Auf den Stil-Bildern gilt: **kein Umdrehen**, alle Stile scrollen nach unten (CEO).
**Pflichtprüfungen:** kein Branch mit fehlendem Inhalt (`sprint-17/optik` bekannt). Höchste REQ-Nummer: 189.

| REQ | Inhalt |
|---|---|
| REQ-190 | Reiter „Figuren & Orte“: Übersicht, sagaweite Karten, Spoilerschutz |
| REQ-191 | Figur anlegen, ändern, löschen |
| REQ-192 | Charakterkarte ansehen, Bilder groß |
| REQ-193 | Beziehungen mit Verlauf |
| REQ-194 | Orte und Szenen |
| REQ-195 | Kartenstile und Zeile „Charakterkarten“ im Profil |
| REQ-196 | Goldschimmer für Lieblingsfiguren |
| REQ-197 | Zitate mit Figuren verknüpfen |

Anzupassen: REQ-043 (Platzhalter „under construction :)“ entfällt), REQ-105 („Wer sagt es?“), REQ-113 (Zeile/Version).

## Ausgestaltung (CEO bestätigt; „Auslegung SM“ gekennzeichnet)
### Übersicht, Saga, Spoilerschutz (REQ-190)
- Abschnitte **Figuren** (drei nebeneinander, Bild 2:3, Name darunter) und **Orte** (zwei nebeneinander, Bild 3:2, Name darunter), je mit „+“ und am Ende bzw. leer gestricheltem Feld „+ Figur“ / „+ Ort“. Ohne Bild: Fläche Ghost mit Anfangsbuchstabe (Auslegung SM).
- Reihenfolge Figuren: Lieblingsfiguren, dann Hauptfiguren, dann übrige; innerhalb nach Anlegen. Orte nach Anlegen.
- **Sagaweit:** Ist das Buch in einer Saga, teilen alle Bücher der Saga dieselben Karten. In mehreren Sagas: Karten aller seiner Sagas; neue Karten gehören zur alphabetisch ersten (Auslegung SM). Ohne Saga gehören die Karten dem Buch und wandern mit, sobald es in eine Saga kommt.
- Buch aus der Saga genommen oder gelöscht: Karten bleiben bei der Saga. Saga gelöscht oder leer: Karten gehören wieder dem Buch ihres „Ersten Auftretens“. Nur Karten eines gelöschten Buches ohne Saga werden mitgelöscht. **Nie still Karten einer Saga verlieren.**
- **Spoilerschutz:** Jeder Eintrag mit Buchbezug (Erstes Auftreten, Beziehungsstand, Status, Szene, Zitat) gilt ab seinem Buch. In Band X sichtbar ist nur, was aus Band ≤ X stammt. Reihenfolge = Bandnummer. Fehlt einem der beiden Bücher die Bandnummer, gibt es keine Reihenfolge: Eintrag ist sichtbar und trägt den Buchtitel statt „Band n“ (Auslegung SM). Gelöschtes Buch: am Eintrag gespeicherte Bandnummer und Titel gelten weiter.
- Eine Figur bzw. ein Ort erscheint erst ab dem „Ersten Auftreten“, auch in Beziehungen, „Figuren hier“, Szenen und Vorschlägen.

### Anlegen und Ändern (REQ-191)
- Blatt „Neue Figur“ / „Figur ändern“ (scrollbar): Bilder, Name (Pflicht), Spitz-/Decknamen, Rolle (Hauptfigur, Love Interest, Nebenfigur, Antagonist, „+ Eigene“; höchstens eine, abwählbar), Erstes Auftreten (Bücher der Saga als Pillen „Band n“ bzw. Titel, Vorauswahl aktuelles Buch; ohne Saga ausgeblendet), Lieblingsfigur per Herz (auf der Karte, wirkt sofort). Aufklappbar mit Anzahl: Steckbrief, Eigenschaften, Beziehungen (REQ-193, erst nach dem ersten Sichern bzw. sichert die Figur vorher), Mein Eindruck (dazu Wunschbesetzung).
- Steckbrief (alles freier Text, leer erlaubt): Alter, Geburtstag, Pronomen, Spezies/Volk, Beruf/Rang/Titel, Zugehörigkeit, Fähigkeiten/Magie, Begleiter, Aussehen; Status (lebt, verstorben, verschollen, unbekannt); eigene Felder (Bezeichnung + Wert, beliebig viele, löschbar).
- Status hat Verlauf wie Beziehungen: Änderung gilt ab dem Buch, aus dem heraus geändert wird; frühere Bände zeigen den alten Stand.
- Eigenschaften: Pillen, frei eintippen, Vorschläge aus bereits verwendeten Eigenschaften (Auslegung SM).
- Bilder: Kamera/Galerie über das vorhandene Auswahlmenü, danach **Ausschnitt selbst wählen** (2:3, bei Orten und Szenen 3:2); beliebig viele, eines ist Hauptfoto (umrandet, wählbar), Ausschnitt änderbar, einzeln löschbar. Gespeichert werden das ganze Bild (lange Seite höchstens 1600 px) und der Ausschnitt (höchstens 800 px).
- „✕“ mit Änderungen: Rückfrage „Änderungen verwerfen?“. „Figur löschen“ mit Rückfrage ganz unten beim Ändern: löscht Bilder, Beziehungen dieser Figur, entfernt sie aus Szenen und Orten; Zitate behalten den Namen als Text.

### Karte ansehen (REQ-192)
- Antippen einer Figur öffnet die Karte als Blatt von unten, scrollt nach unten. Kopf: Herz, Stift, „✕“. Nur Ausgefülltes erscheint: Bilder, Name, Beinamen, Rolle, Steckbrief mit Erstem Auftreten und Status, Eigenschaften, Beziehungen (Liste mit Bild 2:3 im abgerundeten Rechteck), Szenen, Orte, Zitate, Mein Eindruck, Wunschbesetzung.
- Bilder auf der Karte durchwischbar mit Seitenanzeige; Antippen öffnet die **Großansicht** (dunkel, ganzes Bild, wischen, „1 von 4“, Zoom mit zwei Fingern und Doppeltipp, „✕“ und Android-Zurück schließen).
- Antippen von verknüpfter Figur, Ort oder Szene öffnet deren Karte; Zurück führt zur vorigen.

### Beziehungen (REQ-193)
- Blatt „Beziehung“: andere Figur wählen (Bilder 2:3), Art (Familie, Freunde, Liebe, Feinde, Verbündete, Mentor, eigene; genau eine, Pflicht), **„Gilt das auch umgekehrt?“ Ja, für beide | Nein, nur <Name>** (keine Vorauswahl, Pflicht), „Seit“ (Buch, Vorauswahl aktuelles; ohne Saga ausgeblendet), Notiz.
- Gegenseitige stehen auf beiden Karten, einseitige nur auf der Karte der Figur, von der sie ausgeht, mit „einseitig“. Mehrere Beziehungen zwischen denselben Figuren sind erlaubt.
- Ändern: neue Art/Notiz und Wahl **„Neuer Stand ab Band n“** (Voreinstellung) oder **„Alten Stand überschreiben“**. Stammt der aktuelle Stand schon aus diesem Buch, wird er ohne Wahl ersetzt (Auslegung SM). Anzeige: alle bis dahin gültigen Stände untereinander, der aktuelle in Primär. „Beziehung löschen“ mit Rückfrage.
- Datenmodell so, dass eine spätere Beziehungskarte je Band möglich ist.

### Orte und Szenen (REQ-194)
- Ort: Bilder (3:2), Name (Pflicht), Art (freier Text, z. B. Stadt), Erstes Auftreten, Beschreibung, Figuren hier; Karte, Ändern, Löschen (samt Szenen, mit Rückfrage) wie bei Figuren.
- **Szenen je Ort:** Titel (Pflicht), Bilder, „Was passiert?“, Buch (Vorauswahl aktuelles), Seite (ganze Zahl ≥ 1), Figuren (Mehrfachauswahl). Auf der Ortskarte nach Band und Seite sortiert (ohne Seite am Ende des Bandes) mit Bild, „Band 1, S. 112“, Titel, Text; Antippen öffnet die Szene mit allen Angaben. Dort Stift zum Ändern, darin Löschen mit Rückfrage. Szenen stehen auch auf den Karten beteiligter Figuren.

### Kartenstile (REQ-195)
- Profil › App: Zeile **„Charakterkarten“ zwischen „Regalbretter“ und „Buchschatten“**, rechts der gewählte Stil. Fenster mit drei Vorschauen nebeneinander: **Reisetagebuch (Voreinstellung)**, Filmplakat, Sammelkarte; Antippen gilt sofort und dauerhaft, für Figuren, Orte und Szenen.
- Vorschaubilder sind gezeichnete, neutrale Beispiele (SVG, keine Fotos). Reisetagebuch: Great Vibes und Fraunces kursiv **fest**, unabhängig von der Schriftwahl; Filmplakat und Sammelkarte: Titel Fraunces fest, Rest Textschrift der App.
- Alle Stile funktionieren in jeder Palette: Reisetagebuch behält helles Papier auch in dunklen Paletten; Primär der Palette nur, wenn der Kontrast auf dem jeweiligen Grund ≥ 4,5 : 1 bleibt, sonst feste Farbe. Neue Farben zentral.
- Lange Namen und viel Text dürfen nichts abschneiden. Ohne Bild sieht jeder Stil trotzdem ordentlich aus.

### Goldschimmer (REQ-196)
- Lieblingsfiguren in der Übersicht und auf der Karte (Reisetagebuch: Polaroid, Filmplakat: Blattrand, Sammelkarte: Goldrahmen; der Rahmen der Sammelkarte ist bei Nicht-Lieblingen ruhig, ohne Lauf und Schein). Werte aus `schimmer.html`: Umlauf 9 s, Schein 4,5 s, nur `transform`/`opacity`. Steht bei „Bewegungen reduzieren“ und außerhalb des sichtbaren Bereichs still.

### Zitate (REQ-197)
- „Wer sagt es?“ schlägt beim Tippen passende Figuren vor (Name oder Beiname, Bild 2:3), dazu „Nur „…“ als Text eintragen“. Auswahl verknüpft; freier Text bleibt möglich; Text ändern löst die Verknüpfung.
- Verknüpfter Name ist im Notizbuch antippbar und öffnet die Karte; Karte zeigt die Zitate aller sichtbaren Bände mit Band und Seite.
- Vorhandene Zitate mit genau passendem Namen (ohne Groß-/Kleinschreibung und Randleerzeichen; nur Name, nur wenn eindeutig) werden beim Sichern einer Figur verknüpft. Ausnahme: Wer „Nur … als Text eintragen“ gewählt hat, bekommt keine automatische Verknüpfung (`Zitat.nurText?: true`, entfällt bei Textänderung oder Verknüpfung). Umbenennen ändert den Namen im Zitat mit.

### Update-Fenster, Einträge 0.18.8 (Entwurf SM, Freigabe durch CEO offen)
- **Charakterkarten:** Lege Figuren mit Bildern, Steckbrief und Beziehungen an, für die ganze Saga.
- **Orte und Szenen:** Halte fest, was wo passiert ist, mit Bildern, Figuren und Buchseite.
- **Spoilerschutz:** Figuren, Beziehungen und Szenen erscheinen erst ab dem Band, in dem sie vorkommen.
- **Kartenstile:** Wähle im Profil zwischen Reisetagebuch, Filmplakat und Sammelkarte.
- **Zitate:** Verknüpfe deine Zitate mit der Figur, die sie sagt.

## Schnittstellen-Absprache Entwickler / Tester
- `src/domain/figuren.ts` (Stand Schritt 1, endgültig; Typen siehe dort):
  - `Figur`, `Ort`, `Karte = Figur | Ort`, `Szene`, `Beziehung`, `BeziehungsStand`, `Stand<T> { ab, wert }`, `BuchRef { buchId; band?; titel }`, `KartenBild { id; ausschnittId }` (Hauptfoto = `bilder[0]`), `BuchAngabe` (`id`, `titel`, `bandnummer` eines Buches). Listen (`bilder`, `eigene`, `status`, `eigenschaften`, `figurIds`, `szenen`) und `steckbrief` sind Pflicht, ggf. leer. `Figur.status: Stand<StatusId | null>[]`, `null` = abgewählt.
  - Konstanten `ROLLEN`, `HAUPTFIGUR`, `BEZIEHUNGSARTEN`, `STATUS` (gespeichert wird der angezeigte Text), `STECKBRIEF` (`{ id, text }[]`), `KARTENSTILE`, `kartenstilAus(wert)`.
  - Buchbezug: `refVon(buch)`, `refAktuell(ref, buecher)`, `giltIn(ref, buch, buecher)`, `refText(ref, buch, buecher)` („Band 2“ bzw. Titel).
  - Karten: `sichtbareKarten(karten, buch, zugehoerigkeiten, buecher)`, `gehoertZu(karte, buchId, zugehoerigkeiten)`, `figurenSortieren(figuren)`, `orteSortieren(orte)`, `neueZugehoerigkeit(buchId, { listen, zugehoerigkeiten })` → `{ buchId, sagaId? }` für neue Karten.
  - Szenen, Zitate: `szenenSortieren(szenen, buecher)` (vorher mit `giltIn(szene.buch, …)` filtern), `zitateDerFigur(figurId, zitate, buch, buecher)` (gefiltert und sortiert), `zitateVerknuepfen(figur, zitate, figuren, zugehoerigkeiten)` → zu speichernde Zitate, `figurVorschlaege(eingabe, sichtbareFiguren)`.
  - Stände: `staendeBis(staende, buch, buecher)`, `standIn(…)`, `standAendern(staende, buch, neu, 'neu'|'ueberschreiben', buecher)` (Status immer mit `'neu'`), `beziehungAendern(beziehung, buch, { art, notiz? }, modus, buecher)`, `beziehungenVon(figurId, beziehungen, sichtbareFiguren, buch, buecher)` → `{ beziehung, andere, staende }[]`.
  - Abgleich (nur über `figurenSpeicher.ts` aufrufen): `sagaAbgleichen(karten, { listen, zugehoerigkeiten, buecher })`, `vorBuchLoeschen(karten, buchId, stand)`, `figurEntfernen(figurId, { karten, beziehungen, zitate })`.
- `src/figuren/figurenSpeicher.ts` (Abläufe, je Speicher nacheinander): `karteSichern(figuren, id, async (ablegen, gespeichert) => karte)` legt neue Bilder ab und speichert, bei Fehlern ohne verwaiste Bilder; `karteLoeschen(id, figuren, zitate)`; `figurenAbgleichen({ figuren, listen, buecher })`; `figurenBilderAufraeumen(figuren)`; `figurenVorBuchLoeschen(…)`; `figurenEinreihen(figuren, arbeit)` für eigene Lese-/Schreibfolgen, nicht verschachteln.
- `Zitat.figurId?: string`, `Zitat.nurText?: true` (beide nur mit `sprecher`, nie zusammen). `zitatMitWerten(basis, { text, sprecher?, seite?, figurId?, nurText? })` behält beides, solange „Wer sagt es?“ gleich bleibt.
- `FigurenRepository`: `alleKarten()`, `unlesbareKarten()`, `speichernKarte(karte)`, `loeschenKarte(id)`, `alleBeziehungen()`, `speichernBeziehung(b)`, `loeschenBeziehung(id)`, `bildSpeichern(dataUrl)` → Kennung, `bildLaden(id)`, `bildLoeschen(id)`, `bildListe()`. Figuren und Orte liegen gemeinsam in einer Tabelle. SQLite **Migration 26**, IndexedDB **Version 18**. In `buchQuelle.ts`: `standardFigurenRepository()`, `figurenRepositoryFuer(listenRepository)`, `figurenKoppeln(listenRepository, figurenRepository)` (für Tests wie `regalKoppeln`).
- Einstellung `kartenstil`: `reisetagebuch|filmplakat|sammelkarte`.
- Kennungen: `[data-figuren-abschnitt="figuren|orte"]`, `[data-karte-neu="figur|ort"]`, `[data-karte="<id>"]` mit `data-liebling="true"`; Karte `[data-kartenansicht="figur|ort|szene"]` mit `data-stil`, `[data-karte-herz]` (aria-pressed), `[data-karte-stift]`, `[data-karte-schliessen]`, `[data-karte-bild="<index>"]`, `[data-karte-abschnitt="steckbrief|eigenschaften|beziehungen|szenen|orte|zitate|eindruck|figuren|beschreibung"]`; Großansicht `[data-bild-gross]`, `[data-bild-gross-zaehler]`. Blätter `[data-blatt-figur]`, `[data-blatt-ort]`, `[data-blatt-szene]`, `[data-blatt-beziehung]`: Felder `[data-feld="name|beinamen|ortsart|beschreibung|titel|text|seite|notiz|eindruck|wunschbesetzung|<steckbriefId>"]`, Pillen `[data-rolle]`, `[data-erstes="<buchId>"]`, `[data-status]`, `[data-beziehung-art]`, `[data-beziehung-zu="<figurId>"]`, `[data-umgekehrt="ja|nein"]`, `[data-seit="<buchId>"]`, `[data-stand="neu|ueberschreiben"]`, `[data-figur-wahl="<figurId>"]`, `[data-aufklappen="<abschnitt>"]`, `[data-bild-neu]`, `[data-bild="<index>"]`, `[data-sichern]`, `[data-loeschen]`; Rückfragen wie bisher. Beziehung in Liste `[data-beziehung="<id>"]`, Szene `[data-szene="<id>"]`, `[data-szene-neu]`. Schimmer `[data-schimmer]`. Profil `[data-profil-zeile="charakterkarten"]` nach vorhandenem Muster, `[data-kartenstil="<stil>"]` (aria-pressed). Zitat: `[data-figur-vorschlag="<figurId>"]`, `[data-nur-text]`, `[data-zitat-sprecher]` als Knopf, wenn verknüpft.

## Umsetzung in drei Schritten
1. Entwickler 1: Fachlogik, Speicher mit Migration, Abgleich mit Sagas und Buch löschen, Zitatfeld `figurId`, Unit- und Vertragstests.
2. Entwickler 2: Übersicht, alle Blätter, Bilder mit Ausschnitt und Großansicht, Karten in schlichter Grundform, Zitate.
3. Entwickler 3: drei Kartenstile, Profilzeile, Schimmer, Version 0.18.8, Update-Texte, betroffene Alttests.

## Risiken
- Datenverlust beim Umhängen zwischen Buch und Saga: nur `sagaAbgleichen` ändert die Zugehörigkeit, gut getestet.
- `aenderungen.ts` bleibt ohne Imports. Quelltext-Tests (REQ-003, 008, 111) prüfen `src/`.
- Speicherbedarf vieler Bilder: Übersicht lädt nur Ausschnitte.

## Nachtrag Kennungen (Tester, 2026-12-26, vom SM bestätigt)
**Allgemein:** gewählte Pillen `aria-pressed="true"`, Aufklapper `aria-expanded`; Fehler `aria-invalid="true"` am Feld bzw. `data-fehler="true"` an der Pillengruppe; `[data-karte-neu]` je Abschnitt genau zweimal; Raster inline `gridTemplateColumns: repeat(3,…)` / `repeat(2,…)`; Blätter `role="dialog"` mit „Schließen“, Abdunklung `[data-blatt-hintergrund]`; Rückfragen `role="alertdialog"` oder `[data-rueckfrage]`, bestätigend „Verwerfen“, „Löschen“ oder „… löschen“.
**Blätter:** `data-rolle="<Text>"`, eigene `data-rolle="eigene"` + `[data-feld="rolle"]` (Enter/Verlassen); `data-status="<id>"`; `[data-eigenes-feld-neu]`, `[data-eigenes-feld="<i>"]` mit `[data-feld="eigen-name"]`, `[data-feld="eigen-wert"]`, `[data-eigenes-feld-loeschen]`; `[data-feld="eigenschaft"]`, `[data-eigenschaft-vorschlag="<Text>"]`, `[data-eigenschaft="<Text>"]` (Antippen entfernt); `[data-aufklappen]`: `steckbrief`, `eigenschaften`, `beziehungen`; `[data-beziehung-neu]`, `[data-beziehung="<id>"]` öffnet Ändern; `data-beziehung-art="<Text>"`, eigene `"eigene"` + `[data-feld="beziehung-art"]`; `[data-szene-buch="<buchId>"]`; `[data-bild="i"]` mit `data-haupt="true"`, Antippen bietet `[data-bild-aktion="haupt|ausschnitt|loeschen"]`; `[data-bild-neu]` → `[data-menue-aktion="galerie"]` → vorhandener Zuschnitt (`[data-zuschnitt-rahmen]`, `[data-verhaeltnis]` 0,6667 bzw. 1,5, `[data-zuschnitt-uebernehmen]`), `bildquelle` von `BuchDetails`.
**Karte, Großansicht:** `[data-karte-bild][data-aktiv="true"]`, wischen per Pointer-Ereignissen; `[data-karte-seitenanzeige]` je Bild ein Kind, aktiv `aria-current="true"`, fehlt bei einem Bild; `data-zoom` an/in `[data-bild-gross]` (1 = ganz); `[data-beziehung-stand]` „Feinde, Band 1“, aktuell `data-aktuell="true"`.
**Stile (Entwickler 3):** `[data-karte-name]`; `[data-karte-akzent]` mit inline aufgelöster Farbe, Vorfahr `[data-karte-grund]` mit deckender inline `backgroundColor`; `[data-karte-bildrahmen]` nur mit Bild; Vorschauen inline `<svg>`, Fenster „Charakterkarten“; `data-schimmer="polaroid|blatt|rahmen"` auf der Karte, `data-laeuft="true|false"`, Animation inline, Keyframes in `src/index.css`, Sichtbarkeit per `IntersectionObserver`; `[data-goldrahmen]` nur Sammelkarte.
**Festlegungen (SM):** Beim Sichern aus einem früheren Band bleiben verborgene Figuren und Szenen erhalten. Hat das geöffnete Buch keine Bandnummer, tragen alle Stände den Buchtitel. Status in Band 2 abgewählt: dort keiner, Band 1 bleibt. Übrige Texte im Reisetagebuch: Bezeichnungen in der Textschrift der App. Karte ohne Saga ist in ihrem Buch immer sichtbar.
**Ergänzungen Entwickler 2:** `[data-aufklappen="eindruck"]` (ohne Anzahl); `[data-karte-verweis="<id>"]` an jeder verknüpften Figur bzw. jedem Ort auf der Karte (Beziehung trägt dazu `data-beziehung`); eigener Abschnitt `[data-karte-abschnitt="wunschbesetzung"]`, Text einer Szene in `beschreibung`; `[data-bild-gross]` schließt mit „Schließen“; Rückfragen `[data-loeschen-bestaetigen]`, `[data-loeschen-abbrechen]`, `[data-verwerfen]`, `[data-verwerfen-abbrechen]`; Hinweise `[data-figuren-fehler]`, `[data-bild-fehler]`, `[data-figuren-unlesbar]`; `[data-eigenschaft-hinzufuegen]`.
