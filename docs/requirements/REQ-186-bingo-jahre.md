---
id: REQ-186
titel: Bingo – eine Karte je Jahr, nächstes Jahr vorbereiten, „Vergangene Jahre“
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **im Dezember schon das nächste Bingo vorbereiten und alte Karten ansehen**, damit **ich am 1. Januar loslegen kann und keine Karte verloren geht**.

Quelle: `sprints/sprint-18/plan-0.18.6.md`; Konzept und Zusammenfassung vom CEO am 2026-12-25 bestätigt, Umsetzung beauftragt („Starte bitte mit der Umsetzung!“). „**Auslegung**“ hat der CEO noch nicht oder nur teilweise gesehen („**Auslegung SM**“: Scrum Master).

CEO (2026-12-25, wörtlich): „Aber die laufende muss noch sichtbar bleiben.“ – „können wir so eine Option "vergangene jahre" einbauen?“

Bild: [interaktive Vorschau](referenzen/bingo-vorschau/index.html) (Umschalter der Jahre, „Vergangene Jahre“).

## Anforderung (Satzschablone)

**Jahre**
- Es gibt höchstens eine Karte je Kalenderjahr (lokale Gerätezeit). Das System muss für das laufende Jahr jederzeit eine Karte anlegen lassen, vom 01.12. bis 31.12. zusätzlich für das nächste Jahr, für andere Jahre nicht.
- In dieser Zeit muss die Bingo-Seite einen Umschalter zeigen, z. B. „2027 läuft | 2028 vorbereiten“, nach dem Start der neuen Karte „2028 bereit“. Ohne gestartete Karte für 2027 steht links nur „2027“ (**Auslegung**). Vorgewählt ist die Karte, die auch die Startseite zeigt (**Auslegung**).
- Eine gestartete Karte für das nächste Jahr ist ab dem 01.01. spielbar. Vorher zeigt sie „Spielbar ab 01.01.<Jahr>“, ihre Felder lassen sich nicht als geschafft markieren.
- Ein Entwurf für das nächste Jahr bleibt über den Jahreswechsel erhalten und lässt sich dann weiter ausfüllen.

**Vergangene Jahre**
- Sobald es eine gestartete Karte eines früheren Jahres gibt, muss die Bingo-Seite „Vergangene Jahre ›“ zeigen, neben dem Titel (**Auslegung SM**). Es öffnet eine Liste, das jüngste Jahr zuerst (Vorschau), je Karte mit Mini-Karte, „Bingo <Jahr>“, „18 von 25 Feldern“ und „1 Bingo“ bzw. „n Bingos“, bei voller Karte „Ganze Karte am TT.MM.JJJJ“.
- Antippen eines Eintrags muss die Karte mit ihrer Liste „Deine Bingos“ öffnen. Zurück führt zur Liste (**Auslegung**).
- Felder vergangener Karten lassen sich vergrößern, nachtragen und ändern, mit Datum im Kartenjahr (**Auslegung SM**: Bücher vom 31.12. werden oft erst im Januar eingetragen).
- Nie gestartete Entwürfe vergangener Jahre erscheinen dort nicht. Das System muss sie samt Bildern löschen (**Auslegung SM**).
- Bis dahin lassen sich solche Entwürfe nicht mehr ändern oder starten, auch wenn die App über Neujahr offen bleibt (**Auslegung SM**).

## Akzeptanzkriterien

### AK-1 Anlegbare Jahre
- **Gegeben** es gibt keine Karten
- **Wenn** heute der 30.11.2027, 01.12.2027, 31.12.2027 bzw. 01.01.2028 ist
- **Dann** lassen sich Karten anlegen für 2027, für 2027 und 2028, für 2027 und 2028 bzw. nur für 2028

### AK-2 Umschalter im Dezember
- **Gegeben** heute ist der 05.12.2027, die Karte 2027 läuft
- **Wenn** der Nutzer die Bingo-Seite öffnet
- **Dann** steht dort „2027 läuft | 2028 vorbereiten“, und die Karte 2027 ist sichtbar und spielbar
- **Und** „2028 vorbereiten“ zeigt „Neues Bingo“ für 2028; der Wechsel zurück zeigt 2027 unverändert
- **Und** am 30.11.2027 fehlt der Umschalter

### AK-3 Vorbereitet und gestartet
- **Gegeben** heute ist der 05.12.2027, die Karte 2028 ist vollständig ausgefüllt
- **Wenn** der Nutzer sie startet
- **Dann** zeigt der Umschalter „2028 bereit“ und die Karte „Spielbar ab 01.01.2028“
- **Und** ihre Felder lassen sich nicht als geschafft markieren

### AK-4 Jahreswechsel
- **Gegeben** die gestartete Karte 2028 bzw. ein Entwurf für 2028 aus dem Dezember 2027
- **Wenn** der Nutzer die App am 01.01.2028 öffnet
- **Dann** ist die Karte spielbar bzw. lässt sich der Entwurf weiter ausfüllen
- **Und** der Umschalter fehlt, die Karte 2027 steht unter „Vergangene Jahre“

### AK-5 „Vergangene Jahre ›“ erscheint erst bei Bedarf
- **Gegeben** es gibt nur die Karte des laufenden Jahres
- **Wenn** der Nutzer die Bingo-Seite öffnet
- **Dann** fehlt „Vergangene Jahre ›“
- **Und** mit einer gestarteten Karte eines früheren Jahres ist es da, auch ohne Karte im laufenden Jahr

### AK-6 Liste der vergangenen Jahre
- **Gegeben** heute ist der 10.02.2029; Karte 2028 mit 18 von 25 Feldern und 2 Reihen, Karte 2027 vollständig, letztes Feld am 28.12.2027
- **Wenn** der Nutzer „Vergangene Jahre ›“ antippt
- **Dann** steht dort zuerst „Bingo 2028“ mit Mini-Karte, „18 von 25 Feldern“, „2 Bingos“, danach „Bingo 2027“ mit „25 von 25 Feldern“, „Ganze Karte am 28.12.2027“

### AK-7 Vergangene Karte öffnen
- **Gegeben** die Liste aus AK-6
- **Wenn** der Nutzer „Bingo 2027“ antippt
- **Dann** sieht er die ganze Karte mit dem Stempel „BINGO!“ „28.12.2027“ und „Deine Bingos“, die Felder lassen sich vergrößern
- **Und** Aufgaben, Gestaltung und Anordnung sind nicht änderbar

### AK-8 Im Januar nachtragen
- **Gegeben** heute ist der 03.01.2028; ein Buch *gelesen* mit „Beendet am“ 31.12.2027, die Karte 2027 hat ein offenes Feld
- **Wenn** der Nutzer das Feld in der Karte 2027 vergrößert
- **Dann** steht das Buch zur Wahl, und das Feld lässt sich mit dem 31.12.2027 als geschafft markieren
- **Und** ein Datum ab 01.01.2028 ist nicht wählbar

### AK-9 Alte Entwürfe werden gelöscht
- **Gegeben** ein nie gestarteter Entwurf für 2027 mit einem eigenen Bild
- **Wenn** der Nutzer die App am 01.01.2028 öffnet
- **Dann** sind Entwurf und Bild gelöscht, und unter „Vergangene Jahre“ erscheint er nicht
- **Und** gestartete Karten bleiben unverändert

## Abgrenzung (nicht Teil dieses REQ)

- Karten für frühere Jahre neu anlegen, mehrere Karten je Jahr, vergangene Karten löschen, Karte ins nächste Jahr kopieren.

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).

## Abhängigkeiten

- **REQ-181** (Anlegen, Starten), **REQ-182** (Bilder), **REQ-183, REQ-184** (Spielen, Stempel), **REQ-185** (Startseite), ADR-0002.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-25 | Erstellt aus dem vom CEO bestätigten Plan 0.18.6 und beauftragt. Auslegungen markiert. Status „In Umsetzung“ (Festlegung Scrum Master) | Anforderungsmanager |
| 2026-12-25 | Festlegungen Scrum Master als Auslegung: Platz von „Vergangene Jahre“, Entwürfe vergangener Jahre gesperrt | Anforderungsmanager |
