# Testbericht 0.17.3 – REQ-164 Blatt „Bewertungskriterien“

**Stand:** Branch `fix/0.17.3`, Code-Commit 139db1d (Entwickler), Tests 9b41a1d (Tester). Datum 2026-12-16.
**Ausführung:** lokal nur `tests/acceptance/REQ-164-…` (32/32 grün, 3 Läufe stabil), Typecheck und oxlint ohne Befund.
Volle Suite: CI-Lauf 49865643533 auf 139db1d, Jobs „verify“, „update-test“ und „android-build“ alle **success**.

## Ergebnis je AK

| AK | Inhalt | Ergebnis |
|---|---|---|
| AK-1 | Filtersymbol öffnet Blatt, Titel, „✕“ links, „Speichern“, 14 Kriterien angehakt | bestanden |
| AK-2 | „Sterne“ zuerst, ohne Griff, nicht abwählbar; 13 Griffe; keine Mindestanzahl | bestanden |
| AK-3 | Ausblenden erst mit „Speichern“ | bestanden |
| AK-4 | Reihenfolge per Griff, erst mit „Speichern“ wirksam (nicht dauerhaft ohne Speichern) | bestanden |
| AK-5 | Nie vor „Sterne“ (ganz nach oben → zweite Stelle) | bestanden |
| AK-6 | Verwerfen über „✕“, Zurück-Taste, Herunterziehen, Tippen außerhalb | bestanden |
| AK-7 | Wert ausgeblendeter Kriterien bleibt im Repository, „Ziemlich heiß“ nach Wiedereinblenden | bestanden |
| AK-8 | Auswahl pro Buch, neues Buch ohne Auswahl | bestanden |
| AK-9 | Dauerhaft nach Neustart | bestanden |
| AK-10 | Ausgeblendetes Kriterium behält seinen Platz und ist verschiebbar | bestanden |
| AK-11 | Ziehgriff und Zeilengriff nur antippen schließen nicht | bestanden |

## Review des Diffs

- Speicherung pro Buch als optionales Feld `kriterienAuswahl` am Buch über das BookRepository (ADR-0002). SQLite-Migration 20 legt die Spalte an und ist wiederholbar, INSERT und UPDATE sind ergänzt. Bei IndexedDB 16 ist kein Umbau nötig. InMemory kopiert tief.
- `kriterienAuswahlSetzen` lässt `bewertungen` unberührt. „Sterne“ ist doppelt abgesichert, im Blatt und bei der Bereinigung der Daten.
- „✕“ und die übrigen Schließwege rufen nur `onSchliessen` auf. Der Entwurf lebt im lokalen Zustand des Blatts.
- Die Anpassung des Tests zu REQ-044 AK-4 erhält den Sinn des AK: Das Blatt öffnet sich, ein Haken wird geändert, dann „✕“. Bereich und Bewertungen bleiben unverändert, nichts wird gespeichert.
- Keine Fehler gefunden.

## Gegenprobe
4 Fehler eingebaut (Auswahl buchübergreifend, Werte beim Ausblenden gelöscht, „✕“ speichert, „Sterne“ abwählbar), alle 4 erkannt. Bei „Sterne abwählbar“ wurde der Fehler erst erkannt, als auch die Absicherung in der Domäne entfernt war; das ist Absicherung in zwei Schichten, keine Testlücke.

## Risiken
- Ziehen nur in jsdom mit weiten Zügen geprüft; Raster und Fingerbedienung prüft der CEO in der APK.
- Auslegung „neues Kriterium am Ende“ ist ohne AK und nicht getestet.

**Empfehlung:** freigabefähig.
