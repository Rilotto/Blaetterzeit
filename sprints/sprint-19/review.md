# Review 0.19.0 (Sprint 19: Stil „Fensterplatz“)

- REQ-198 bis REQ-203 umgesetzt, Folgeänderungen REQ-071 und REQ-113.
- **Abweichung vom Ablauf:** Auf Wunsch des CEO zügig umgesetzt. Anforderungen, Code und Tests stammen aus einer Hand (Scrum Master), ohne eigenen Entwickler- und Tester-Durchlauf und ohne Gegenprobe. Sicherheitsnetz ist die CI.
- Lokal: Typecheck, Lint, alle Unit- und Grobtests sowie die feinen Tests von REQ-071, REQ-113 und REQ-198 bis REQ-202 grün. Volle Suite: CI.
- Im Browser angesehen (412 und 340 px): alle fünf Hauptseiten, mehrere Tageszeiten, Farbdesigns Gothic Romance und Pergament, heute noch nicht gelesen, Monatsstatistik, Fenster „Design“; „Klassisch“ unverändert.
- REQ-203 (CEO: „Mir ist Appweit wichtig“) nachträglich in 0.19.0 aufgenommen. Angesehen: Buchdetails mit allen Reitern, Übersichten, Listen, Bingo, Blätter und Menüs bei Morgen, Tag, Abend und Nacht, Farbdesigns Salbei und Gothic Romance, 412 und 340 px.
- Prototyp am 2026-12-27 auf Bitte des CEO. Feedback daraus eingearbeitet: Statistik mit Covern und schlichten Balken, kein Balken in der Bibliothek, dunkle abgerundete Bretter, Flamme in den Buchdetails, Stil „Feuilleton“ entfernt. Keine APK (nicht angefordert).

## Auslegungen
Stehen in den REQs mit **Auslegung**. Die wichtigsten:
- „Fensterhimmel“ wird je Bibliothek unter „Aussehen“ gewählt, bestehende Wände bleiben.
- Der Gruß folgt immer der Uhr, auch bei fester Tageszeit.
- Mehrere gerade gelesene Bücher: Das erste steht im Fenster, die übrigen darunter.

## Bitte prüfen (Prototyp bzw. APK)
- Wechsel der Tageszeit, während die App offen ist; feste Tageszeit nach Neustart.
- Flüssigkeit beim Scrollen von „Bücher“ und „Bibliothek“ auf dem Handy.

## Offen
- Neue Darstellung des Statistik-Diagramms: Auswahl des CEO.
- Freigabe der Texte im Update-Fenster (0.19.0) durch den CEO.
