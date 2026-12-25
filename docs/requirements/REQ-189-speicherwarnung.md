---
id: REQ-189
titel: Speicherwarnung, wenn die gespeicherten Daten nicht geöffnet werden können
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **gewarnt werden, wenn die App meine Daten nicht laden kann**, damit **ich nicht glaube, meine Bücher seien weg, und nichts tue, was sie wirklich löscht**.

Quelle: `sprints/sprint-18/plan-0.18.7.md`. Vorschläge des Scrum Masters auf Bitte des CEO, Konzeptbilder gezeigt, Umsetzung am 2026-12-25 beauftragt („habe eben gemergt. Starte mit der Umsetzung“). „**Auslegung**“ hat der CEO noch nicht einzeln gesehen („**Auslegung SM**“: Scrum Master).

Bild: [Ansicht 6](referenzen/KONZEPT-018-7-ergebnis-warnung.png).

## Anforderung (Satzschablone)

- Wenn sich die Datenbank in der Android-App beim Start nicht öffnen lässt, muss das System das Öffnen genau einmal selbst wiederholen. Scheitert auch das, muss es die Speicherwarnung zeigen.
- Die Speicherwarnung muss den ganzen Bildschirm füllen, ohne Hauptnavigation, und enthalten:
  - „Deine Bücher konnten nicht geladen werden“
  - „An deinen gespeicherten Daten wurde nichts geändert.“
  - Knopf „Erneut versuchen“
  - Karte „Hilft das nicht? Starte dein Handy neu und öffne die App noch einmal. **Bitte die App nicht deinstallieren**, sonst gehen deine Daten verloren.“
- In dieser Ansicht darf es keine Worttrennung geben (Ausnahme von REQ-111).
- Als nicht geöffnet gilt die Datenbank auch, wenn sie sich öffnet, die Bücher sich aber nicht lesen lassen. Eine einzelne fehlerhafte Zeile zählt nicht dazu (**Auslegung SM**).
- „Erneut versuchen“ muss das Öffnen je Tipp genau einmal versuchen (**Auslegung SM**). Währenddessen ist der Knopf inaktiv. Bei Erfolg startet die App normal, sonst bleibt die Warnung mit wieder aktivem Knopf.
- Bis der Speicher offen ist, darf kein anderer Teil der App starten: keine Seite, kein Update-Fenster (REQ-165), keine Ersteinrichtung (Anlegen von Vorbelegungen beim ersten Start, z. B. der Listen nach REQ-170).
- Das System darf die Datenbank dabei nie löschen, neu anlegen oder überschreiben.
- In der Android-App darf kein Datenbank-Speicher mehr still auf den Arbeitsspeicher ausweichen. Einstellungen und gemerkte Ansichten (`localStorage`) behalten diesen Rückfall, weil dort nur Darstellung verloren gehen kann. Im Web-Prototyp bleibt er ganz (REQ-034 AK-7) (**Auslegung SM**).
- Das Öffnen hat kein Zeitlimit: Dauert es lange, z. B. bei einer Migration, darf keine Warnung erscheinen (**Auslegung SM**).
- Dauert das Öffnen in der Android-App länger als 2 Sekunden, muss mittig „Einen Moment, deine Bücher werden vorbereitet …“ stehen, bis es gelingt oder die Speicherwarnung erscheint (**Auslegung SM**).
- Werden Einrichtung oder Migration der Datenbank an beliebiger Stelle abgebrochen, muss das System sie beim nächsten Start ohne Datenverlust vollständig durchführen (**Auslegung SM**).

## Akzeptanzkriterien

### AK-1 Erster Fehler wird still behoben
- **Gegeben** in der Android-App scheitert das Öffnen beim ersten Mal und gelingt beim zweiten
- **Wenn** die App startet
- **Dann** startet sie normal, ohne dass die Warnung erscheint oder der Nutzer etwas tut

### AK-2 Warnung nach zwei Fehlern
- **Gegeben** in der Android-App scheitert das Öffnen zweimal
- **Wenn** die App startet
- **Dann** gab es genau zwei Versuche, und bildschirmfüllend erscheinen die vier festgelegten Bestandteile im genauen Wortlaut
- **Und** die Hauptnavigation fehlt, und „Bitte die App nicht deinstallieren“ ist hervorgehoben

### AK-3 Keine Worttrennung
- **Gegeben** die Speicherwarnung ist zu sehen
- **Wenn** ihre Texte umbrechen
- **Dann** ist die automatische Silbentrennung in der ganzen Ansicht abgeschaltet

### AK-4 Nichts anderes startet
- **Gegeben** ein Update-Fenster steht an, und das Öffnen läuft noch bzw. ist gescheitert (je ein Durchlauf)
- **Wenn** die App startet
- **Dann** erscheinen weder eine Seite noch das Update-Fenster, und aus der Datenbank wird nichts gelesen und nichts gespeichert, auch keine Vorbelegungen (Lesen von Farbdesign und Schrift ist erlaubt, AK-10)

### AK-5 „Erneut versuchen“ mit Erfolg
- **Gegeben** die Speicherwarnung ist zu sehen, das Öffnen ist wieder möglich
- **Wenn** der Nutzer „Erneut versuchen“ antippt
- **Dann** ist der Knopf während des Versuchs inaktiv, und danach startet die App normal mit allen vorher gespeicherten Büchern

### AK-6 „Erneut versuchen“ ohne Erfolg
- **Gegeben** die Speicherwarnung ist zu sehen, das Öffnen scheitert weiterhin
- **Wenn** der Nutzer „Erneut versuchen“ antippt
- **Dann** gab es für diesen Tipp genau einen weiteren Versuch, die Warnung bleibt stehen, und der Knopf ist wieder aktiv

### AK-7 Daten bleiben unangetastet
- **Gegeben** ein Bestand mit Büchern, das Öffnen scheitert mehrfach
- **Wenn** es beim nächsten Start der App wieder gelingt
- **Dann** sind alle Bücher unverändert vorhanden, und die Datenbank wurde zu keinem Zeitpunkt gelöscht oder neu angelegt

### AK-8 Rückfall nur noch im Web
- **Gegeben** die Datenbank ist nicht verfügbar
- **Wenn** die App in Android bzw. im Web-Prototyp startet
- **Dann** erscheint in Android die Speicherwarnung und kein Datenbank-Speicher weicht auf den Arbeitsspeicher aus; im Web startet die App ohne Warnung nach REQ-034 AK-7
- **Und** ist in Android nur `localStorage` nicht verfügbar, startet die App ohne Warnung; Einstellungen und gemerkte Ansichten gelten dann nur bis zum Beenden der App

### AK-9 Langes Öffnen
- **Gegeben** das Öffnen dauert in der Android-App 60 Sekunden und gelingt
- **Wenn** die App startet
- **Dann** erscheint in dieser Zeit keine Warnung, und danach startet die App normal

### AK-10 Gewähltes Farbdesign und gewählte Schrift
- **Gegeben** der Nutzer hat „Nachtwald“ und für Überschriften und Text „Work Sans“ gewählt, das Öffnen scheitert
- **Wenn** die Speicherwarnung erscheint
- **Dann** hat sie die Farben von „Nachtwald“ und die Schrift „Work Sans“

### AK-11 Bücher nicht lesbar (Auslegung SM)
- **Gegeben** in der Android-App öffnet sich die Datenbank, aber das Lesen der Bücher scheitert zweimal
- **Wenn** die App startet
- **Dann** erscheint nach genau zwei Versuchen die Speicherwarnung wie in AK-2; gelingt das Lesen beim zweiten Versuch, startet die App normal wie in AK-1
- **Und** ist nur eine einzelne Zeile fehlerhaft, startet die App ohne Warnung mit den übrigen Büchern

### AK-12 Abgebrochene Einrichtung oder Migration (Auslegung SM)
- **Gegeben** die Einrichtung einer neuen Datenbank bzw. die Migration eines Bestands mit Büchern wurde abgebrochen (je ein Durchlauf für jede Stelle)
- **Wenn** die App das nächste Mal startet
- **Dann** laufen Einrichtung bzw. Migration vollständig durch, die App startet ohne Warnung, und alle vorher gespeicherten Daten sind vorhanden

### AK-13 Hinweis bei langem Öffnen (Auslegung SM)
- **Gegeben** das Öffnen dauert in der Android-App länger als 2 Sekunden
- **Wenn** die App startet
- **Dann** ist bis 2 Sekunden nur der Hintergrund zu sehen, danach mittig „Einen Moment, deine Bücher werden vorbereitet …“
- **Und** der Text verschwindet, sobald das Öffnen gelingt oder die Speicherwarnung erscheint

## Abgrenzung (nicht Teil dieses REQ)

- Wiederherstellen beschädigter Daten, Sicherung und Export.
- Fehler beim Speichern, nachdem die Datenbank geöffnet ist.

## Qualitätsanforderungen

- Die Warnung erscheint im gewählten Farbdesign und in der gewählten Schrift (REQ-068, REQ-069, REQ-158; **Auslegung SM**). Diese Einstellungen sind ohne die Datenbank lesbar.

## Abhängigkeiten

- **REQ-034** (AK-7 angepasst), **REQ-111** (Ausnahme), **REQ-165** (Update-Fenster erst nach dem Öffnen), ADR-0002.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-25 | Erstellt aus Plan 0.18.7; CEO hat Vorschläge und Bilder gesehen und die Umsetzung beauftragt. Auslegungen markiert. Status „In Umsetzung“ (Festlegung Scrum Master) | Anforderungsmanager |
| 2026-12-25 | Nachtrag nach dem Test (Plan 0.18.7), Auslegung SM: AK-6 und AK-8 präzisiert, AK-11 bis AK-13 neu. Status unverändert | Anforderungsmanager |
