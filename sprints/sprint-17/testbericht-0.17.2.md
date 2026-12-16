# Testbericht 0.17.2 (Tester, 2026-12-16)

**Stand:** Branch `fix/0.17.2`, Entwickler-Commit becb977 und Korrekturen des Testers. Lokal liefen nur die betroffenen Tests (CEO-Vorgabe „Token sparen“): REQ-161 bis REQ-163 und alle 19 vom Entwickler angepassten Fein- und Grob-Tests. Ergebnis: 434 von 434 grün, Typecheck und Lint grün. Das Sicherheitsnetz für die volle Suite ist die CI (`npm run verify`).

## Ergebnis je REQ/AK
| REQ | AKs | Tests | Ergebnis |
|---|---|---|---|
| REQ-161 Bei Thalia ansehen | AK-1 bis AK-6 | 17 | bestanden |
| REQ-162 Sammelbibliothek | AK-1 bis AK-12 | 23 | bestanden |
| REQ-163 Reiter „Farbe“ | AK-1 bis AK-9 | 27 | bestanden |

## Gefundene Fehler
1. **REQ-151 AK-5 (Alttest, angepasst vom Entwickler):** Der Test lief rot. Die Anpassung „Regale ohne Sammelbibliothek“ filtert genau die automatisch angelegte erste Bibliothek heraus, denn das ist seit 0.17.2 die Sammelbibliothek. Tatsächlich: `TypeError … einstellungen`. Behoben durch den Tester: Der Test prüft jetzt genau das eine automatisch angelegte Regal. Der Sinn des AK bleibt erhalten.
2. **REQ-162 AK-7/AK-8 (eigene Tests):** Der Hilfsablauf „Neustart“ wartete nach dem Umbenennen auf den Namen „Alle Bücher“. Korrigiert: Er wartet jetzt auf den aktuellen Namen. Außerdem lief AK-10 nicht stabil, weil die Tests nicht auf den Reiter „Details“ warteten. Korrigiert durch Warten.

## Review
- **Angepasste Alttests** (REQ-015, 099, 112, 113, 131, 133, 138, 140–144, 148, 156, 159, Grob REQ-015): Der Sinn der AKs bleibt erhalten. Der Entwickler blendet die Sammelbibliothek nur dort aus, wo sie nicht geprüft wird. Die Versionsnummer der Migration ist jetzt dynamisch. Es wurde nichts abgeschwächt, Ausnahme ist Punkt 1.
- **src:** Die Übernahme einer vorhandenen Bibliothek „Alle Bücher“ lässt Regal, Bretter und Objekte unverändert und ergänzt nur fehlende Bücher. Die Kennzeichnung wird zuletzt gesetzt, sodass ein abgebrochener Ablauf beim nächsten Start wieder aufsetzt. Alle Umbenennungswege übernehmen die Kennzeichnung `sammel`. Der einzige Löschweg (ListeAnsicht) ist gesperrt. Der Thalia-Link übergibt nur den Suchbegriff: die ISBN ohne Trennzeichen, sonst Titel und Autor. Die Buchfarbe wird erst mit „Fertig“ gespeichert, „Standard“ entfernt das Feld.

## Gegenprobe
5 eingebaute Fehler, 5 erkannt: Übernahme ignoriert das vorhandene Regal, neues Buch wird nicht aufgenommen, „Standard“ setzt nicht zurück, Lieblingsplätze werden nicht gespeichert, die Sammelbibliothek ist löschbar.

## Risiken
- „Zuerst angelegt“ bei mehreren Bibliotheken „Alle Bücher“: In SQLite (APK) entscheidet die rowid. Im Web entscheidet die Reihenfolge des IndexedDB-Schlüssels, also nicht das echte Anlegedatum.
- Die Brettbreite für neue Bücher kommt aus der Fensterbreite beim Anlegen. Bei Drehung des Geräts oder anderem Gerät kann sie abweichen.
- Die Migration auf dem Handy des CEO (33 Bücher) ist nur mit Testdaten geprüft. Der CEO sollte die APK selbst prüfen.

**Empfehlung:** Freigabefähig, sobald die CI (`npm run verify`, volle Suite) grün ist.
