---
id: REQ-176
titel: Notizbuch – Abschnitte „Worum geht es?“ und „Klappentext“
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **den Text der Buchrückseite und den Text aus dem Buchinneren im Notizbuch lesen und selbst eintragen**, damit **ich jederzeit nachlesen kann, worum es im Buch geht**.

Quelle: `sprints/sprint-18/plan-0.18.4.md`; Konzept vom CEO am 2026-12-23 bestätigt („Ja sieht gut aus“), Umsetzung beauftragt. „**Auslegung**“ hat der CEO noch nicht gesehen.

CEO (2026-12-23, wörtlich): „Ich möchte das in den Buchdetails im Reiter Notizbuch unter die Zitate packen. Einmal "Worum geht es?" und einmal "Klappentext" (beides auf und einklappbar wie bei den Tropes und so.“ und „es soll beim Klappentext der Text innerhalb des Buchs rein, beim "Worum geht es?" den Text von der Rückseite des Buches.“

Bild: [Notizbuch, Bilder 1–3](referenzen/KONZEPT-018-4-notizbuch.png).

## Anforderung (Satzschablone)

**Abschnitte**
- Das System muss im Reiter „Notizbuch“ unter „Zitate“ (REQ-105) die Abschnitte „Worum geht es?“ und „Klappentext“ in dieser Reihenfolge zeigen, mit Überschriften wie „Zitate“ und einem Pfeil.
- Wenn der Nutzer eine Überschrift antippt, muss das System den Abschnitt auf- bzw. einklappen, unabhängig vom anderen. Beim Öffnen des Buches sind beide eingeklappt, auch wenn Text vorhanden ist.
- Aufgeklappt mit Text muss das System den vollständigen Text in einer Karte wie bei den Zitaten zeigen: linksbündig, nicht kursiv, ohne Anführungszeichen, mit sichtbaren Absätzen.
- Aufgeklappt ohne Text muss das System eine gestrichelte Pille zeigen: „+ Text hinzufügen“ bei „Worum geht es?“, „+ Klappentext hinzufügen“ bei „Klappentext“.

**Blatt**
- Wenn der Nutzer Karte oder Pille antippt, muss das System ein Blatt von unten öffnen: Titel wie der Abschnitt, großes mehrzeiliges Feld mit dem vorhandenen Text, „Sichern“ und „✕“.
- „Sichern“ muss den Text dauerhaft beim Buch speichern (ADR-0002) und das Blatt schließen. Leerraum am Anfang und Ende entfällt, Absätze bleiben erhalten. Es gibt keine Längengrenze.
- Wird ein leeres Feld oder nur Leerraum gesichert, muss das System den Text ohne Rückfrage entfernen.
- „✕“, Tippen auf die Abdunklung, Herunterziehen (**Auslegung**, wie bei anderen Blättern) und Android-Zurück müssen die Eingabe verwerfen.
- Beim Löschen des Buches (REQ-127) muss das System beide Texte mitlöschen.

## Akzeptanzkriterien

### AK-1 Reihenfolge und eingeklappt beim Öffnen
- **Gegeben** ein Buch mit beiden Texten, dessen Abschnitte zuletzt aufgeklappt waren
- **Wenn** das Buch erneut geöffnet und „Notizbuch“ angetippt wird
- **Dann** stehen dort „Zitate“, „Worum geht es?“, „Klappentext“ in dieser Reihenfolge, die letzten beiden eingeklappt mit Pfeil und ohne sichtbaren Text

### AK-2 Unabhängig auf- und einklappen
- **Gegeben** beide Abschnitte sind eingeklappt
- **Wenn** der Nutzer „Worum geht es?“ antippt
- **Dann** ist nur dieser Abschnitt aufgeklappt; nochmaliges Antippen klappt ihn wieder ein
- **Und** beide können gleichzeitig aufgeklappt sein

### AK-3 Anzeige mit Text
- **Gegeben** „Worum geht es?“ enthält zwei durch eine Leerzeile getrennte Absätze
- **Wenn** der Abschnitt aufgeklappt ist
- **Dann** steht der vollständige Text in einer Karte, linksbündig, nicht kursiv, ohne zusätzliche Anführungszeichen, mit sichtbarem Abstand zwischen den Absätzen

### AK-4 Anzeige ohne Text
- **Gegeben** ein Buch ohne beide Texte
- **Wenn** beide Abschnitte aufgeklappt sind
- **Dann** stehen dort die gestrichelten Pillen „+ Text hinzufügen“ bzw. „+ Klappentext hinzufügen“

### AK-5 Text eintragen
- **Gegeben** das Blatt „Klappentext“ ist über die Pille geöffnet, der Titel lautet „Klappentext“ und das Feld ist leer
- **Wenn** der Nutzer Leerzeichen, „Absatz eins“, eine Leerzeile, „Absatz zwei“ und einen Zeilenumbruch einträgt und „Sichern“ antippt
- **Dann** ist das Blatt geschlossen, und „Klappentext“ zeigt beide Absätze ohne Leerraum am Rand, auch nach Neustart
- **Und** „Worum geht es?“ ist unverändert

### AK-6 Text ändern
- **Gegeben** „Worum geht es?“ enthält „Alt“
- **Wenn** der Nutzer die Karte antippt, im vorbefüllten Feld „Neu“ einträgt und sichert
- **Dann** zeigt der Abschnitt „Neu“, auch nach Neustart

### AK-7 Text entfernen
- **Gegeben** ein vorhandener Text
- **Wenn** der Nutzer das Feld leert, im zweiten Durchlauf nur Leerzeichen einträgt, und sichert
- **Dann** ist der Text ohne Rückfrage entfernt und die Pille des Abschnitts erscheint

### AK-8 Verwerfen
- **Gegeben** im Blatt wurde ein vorhandener Text geändert
- **Wenn** der Nutzer es über „✕“, die Abdunklung oder Android-Zurück schließt
- **Dann** ist der gespeicherte Text unverändert

### AK-9 Lange Texte
- **Gegeben** ein Text mit 10.000 Zeichen
- **Wenn** er gesichert wird
- **Dann** ist er vollständig gespeichert und im Abschnitt vollständig zu sehen

### AK-10 Buch löschen
- **Gegeben** ein Buch mit beiden Texten
- **Wenn** es gelöscht wird (REQ-127)
- **Dann** sind beide Texte nicht mehr gespeichert

## Abgrenzung (nicht Teil dieses REQ)

- Vorbefüllen aus dem Internet (REQ-175), Anzeige auf der Rückseite (REQ-177).
- Formatierung im Text (fett, kursiv), freie Notizen.

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).
- Für Screenreader ist erkennbar, ob ein Abschnitt auf- oder eingeklappt ist.

## Abhängigkeiten

- **REQ-105, REQ-127** (unverändert), **REQ-043, REQ-175, REQ-177**, ADR-0002.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-23 | Erstellt aus den CEO-Entscheidungen vom 2026-12-23 (Plan 0.18.4), Konzept bestätigt („Ja sieht gut aus“) und beauftragt. Auslegungen markiert. Status „In Umsetzung“ (Festlegung Scrum Master) | Anforderungsmanager |
