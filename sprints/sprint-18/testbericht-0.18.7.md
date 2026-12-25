# Testbericht 0.18.7 – Bücher filtern und Speicherwarnung, REQ-187 bis REQ-189

**Stand:** Branch `sprint-18/teil-g`, Code 21fac96, verglichen mit `origin/main` (754a8c7). Datum 2026-12-25. Die ergänzten Tests sind noch nicht eingecheckt.
**Ausführung:** lokal REQ-187 bis 189, 034, 036, 038, 111, 113, 179, Vertragstests, betroffene Unit-Tests und grobe Tests: 39 Dateien, 659 von 659 grün. Typecheck grün, Lint ohne Fehler (nur Warnungen). `npm run verify`, volle Suite, Regression und CI hat der Tester nicht ausgeführt; sie stehen für die Freigabe aus.

## Ergebnis je AK

| REQ | AKs | Tests | Ergebnis |
|---|---|---|---|
| REQ-187 Filter auswählen | AK-1 bis AK-12 | 29 | bestanden |
| REQ-188 Wirkung | AK-1 bis AK-12 | 48 | bestanden; Lage der Plakette nur am Gerät |
| REQ-189 Speicherwarnung | AK-1 bis AK-10 | 24 | bestanden, mit nachgebildetem SQLite-Plugin; siehe Befunde 1 bis 3 |
| REQ-034, 036, 038, 111, 113, 179 (angepasst) | alle | 140 | bestanden |

**Ergänzt:** Pillen in der Reihenfolge des Antippens, Erscheinungsjahr aus dem Datum im Blatt, Schreibvarianten als ein Wert, Buch bei aktivem Filter geändert oder gelöscht (REQ-188); ein Tipp ist genau ein Versuch, nur ein Start im StrictMode, Android mit gesperrtem `localStorage` (REQ-189). Grobe Tests zu REQ-187 bis 189 sind vorhanden.

## Befunde

**1. Bücher nach dem Start nicht lesbar: App wirkt leer (mittel, bestand schon vorher, Entscheidung nötig).** `src/views/BuecherAnsicht.tsx`, Zeile 167; `src/start/StartAnsicht.tsx`, Zeile 293
- **Schritte:** Die Datenbank öffnet sich, danach scheitert das Lesen der Bücher (Sonde).
- **Tatsächlich:** „Alle“ ist leer, die Bibliothek zeigt „0 Bücher“, ohne Meldung. Kein Absturz, nichts wird überschrieben.
- **Einordnung:** Genau diesen Eindruck soll REQ-189 verhindern, der REQ regelt aber nur das Öffnen. Kein Verstoß gegen ein AK.

**2. Ein Lesefehler verwirft das ganze Design (gering, neu, nur Android).** `src/storage/index.ts`, Zeile 147, mit `src/design/designwahl.tsx`, Zeile 132
- Scheitert nur das Lesen von „stil“, startet die App im Standard-Farbdesign statt in „Nachtwald“. Mit dem früheren Rückfall blieb „Nachtwald“ (beides ausgeführt). Gespeicherte Werte bleiben unberührt.

**3. Nicht speicherbare Wahl springt zurück (gering, neu, nur Android).** `src/storage/index.ts`, Zeilen 132 und 147
- Scheitert das Schreiben, steht die Übersicht nach einem Reiterwechsel wieder auf Raster statt Liste. Früher hielt die Wahl bis zum Neustart (beides ausgeführt). Andere Einstellungen, die beim Öffnen einer Seite neu gelesen werden, trifft das ebenso (aus dem Code gelesen).

**4. Ein defektes Bild blendet alle Cover aus (gering, bestand schon vorher).** `src/views/BuecherAnsicht.tsx`, Zeile 187; `src/views/BuchDetails.tsx`, Zeilen 358 und 368; `src/listen/listenbild.ts`, Zeile 46
- Die Fehler werden nicht abgefangen. Bei einem Lesefehler des Bildspeichers blieben die Seiten bedienbar (Sonde); dass ein einzelnes Bild alle Cover der Seite „Bücher“ mitnimmt, ist aus dem Code gelesen.

**5. Leerer Bildschirm während eines langen Öffnens (Hinweis).** `src/App.tsx`, Zeile 108
- Bis zum Ergebnis steht nur der Hintergrund. Das entspricht REQ-189, kann bei einer langen Migration aber wie ein Absturz wirken.

## Review des Diffs

- **Vor dem Öffnen:** läuft nur das Design, es liest nur. Bingo-Aufräumen, Sammelbibliothek, Update-Fenster und gesehene Version starten erst danach; auf Modulebene wird kein Speicher angelegt. Kein Befund.
- **Doppelter Start:** ein Versuch auch im StrictMode, kein paralleler Versuch bei Doppeltipp. Ein Öffnen, das nie antwortet, wartet unbegrenzt (so gewollt).
- **`localStorage` gesperrt:** App startet in Android, alle Seiten und Bücher sind da. Folgen: Befunde 2 und 3.
- **Filter:** geändertes und gelöschtes Buch, weggefallenes Genre, Schreibvarianten, vertauschte Seitenwerte, letztes Buch gelöscht: kein Befund. Nach dem Umbenennen eines Genres bleibt der alte Name als Filter ohne Treffer stehen (folgt aus REQ-187 AK-4).
- **Abgebrochene Migrationen:** bearbeitet der Scrum Master, hier nicht bewertet.

## Gegenprobe

5 Fehler in einer Wegwerfkopie, alle von den feinen Tests erkannt: Tropes „einer reicht“, Bücher ohne Angabe ausgeblendet, „✕“ übernimmt, stiller Rückfall in Android, Start vor dem Öffnen.

## Nicht geprüft

- **Echtes Android-Gerät:** Öffnen und Wiederholen mit dem echten SQLite-Plugin, Zurück-Taste, Ziehen, Zifferntastatur.
- Darstellung von Blatt, Plakette und Warnung in den Farbdesigns und Stilen.

## Empfehlung

Aus Testersicht abnahmefähig, kein AK verletzt. Befunde 2 und 3 sind kleine Rückschritte und sollten möglichst mit behoben werden, Befund 1 braucht eine Entscheidung. Vor der Freigabe stehen aus: Ergebnis zu den Migrationen, grüne CI mit voller Suite und Regression, Sichtprüfung am Gerät.

## Nachtest

**Stand:** 2026-12-25, Code 770687a. Die geänderten Tests zu REQ-189 sind noch nicht eingecheckt.
**Ausführung:** lokal REQ-187 bis 189, 034, 037, 020, 111, 113, Vertragstests, `speicherstart`, `bildLesefehler` und grobe Tests 187 bis 189: 31 Dateien, 642 von 642 grün. Typecheck grün, Lint ohne Fehler (nur Warnungen). Volle Suite, Regression und CI hat der Tester nicht ausgeführt.

| REQ-189 | Geprüft | Ergebnis |
|---|---|---|
| AK-8 (geändert) | `localStorage` nicht lesbar, nicht beschreibbar, beides, gar nicht ansprechbar: Wahl hält bis zum Beenden, danach nicht mehr. Datenbank-Speicher weichen nicht aus | bestanden |
| AK-11 (neu) | Lesen scheitert einmal bzw. dauerhaft; eine Zeile mit ungültigem Status bzw. unlesbaren Zusatzangaben | bestanden |
| AK-12 (neu) | Neue Datenbank und Bestand ab Schemaversion 2, Abbruch vor jeder Anweisung: Bücher und Schema wie ungestört | bestanden |
| AK-13 (neu) | Hinweis ab 2 s über beide Versuche zusammen, verschwindet bei Erfolg und Warnung, im Web nie | bestanden |

**Frühere Befunde:** 1 bis 5 behoben. Befund 1 (Bücher nicht lesbar) führt jetzt zur Speicherwarnung.

**Review:** keine neuen Befunde.
- `migrationen.ts`: Übersprungen wird nur die einzelne Anweisung `ADD COLUMN`. Datenübernahmen (Migrationen 12, 13, 16, 18, 21) sind eigene Schritte und laufen bei der Wiederholung erneut, denn die Version wird erst am Ende eingetragen. Eine nötige Übernahme fällt dadurch nicht aus. Andere SQL-Fehler werden weiterhin gemeldet.
- `capacitorSqlite.ts`: Scheitert der Lesetest, wird die Verbindung geschlossen und neu geöffnet; die Datei bleibt unberührt. Der Lesetest umfasst nur die Bücher, nicht Listen, Regale oder Zitate (so im REQ). Alle Bücher werden beim Start einmal zusätzlich gelesen; die Dauer am Gerät ist nicht gemessen.

**Gegenprobe:** 2 Fehler in einer Wegwerfkopie, beide erkannt (Lesetest entfernt, Spaltenprüfung entfernt).

**Verdacht widerlegt:** SQLCipher könnte eine beschädigte Datenbank löschen. Der Scrum Master hat das im Quelltext von v4.17.0 geprüft: `DefaultDatabaseErrorHandler` kehrt bei `hasCodec()` vor dem Löschen zurück. Vom Tester nicht selbst geprüft, am Gerät nicht getestet.

**Bekannt und akzeptiert:** Fehlt ein Buch wegen einer ungültigen Zeile, verliert es beim Öffnen der Bibliothek seinen Regalplatz. Buch und Listen bleiben.

**Empfehlung:** aus Testersicht abnahmefähig. Vor der Freigabe stehen aus: grüne CI mit voller Suite und Regression, Sichtprüfung am Gerät.
