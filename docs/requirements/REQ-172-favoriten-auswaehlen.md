---
id: REQ-172
titel: Fenster „Favoriten auswählen“ für Genres, Tropes und Inhaltswarnungen
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **je Liste meine Favoriten festlegen**, damit **sie im Auswahlfenster ganz oben stehen**.

Quelle: `sprints/sprint-18/plan-0.18.3.md`; Konzept vom CEO am 2026-12-22 bestätigt, Umsetzung beauftragt („1. ja 2. ja“). „**Auslegung**“ hat der CEO noch nicht gesehen.

Bild: [Favoriten auswählen](referenzen/KONZEPT-018-3-2_Favoriten_auswaehlen.png).

## Anforderung (Satzschablone)

- Wenn der Nutzer im Auswahlfenster (REQ-170) neben „Favoriten“ auf „Auswählen“ tippt, muss das System das Fenster „Favoriten auswählen“ zu dieser Liste öffnen: Hinweis „Tippe an, was ganz oben stehen soll.“, Suchfeld („Genre suchen“ / „Trope suchen“ / „Warnung suchen“), alle Einträge als Pillen, Zähler, „Sichern“.
- Tropes und Inhaltswarnungen stehen nach Abschnitten, hier alle aufgeklappt. Die Reihenfolge folgt der Stellung von „A–Z“ (**Auslegung**); leere Abschnitte erscheinen nicht (**Auslegung**, wie REQ-170).
- Favoriten müssen vollfarbig wie gewählte Pillen (REQ-170) und mit Stern dargestellt sein. Antippen schaltet um. Eine Obergrenze gibt es nicht (**Auslegung**).
- Der Zähler lautet „4 Favoriten“, bei einem „1 Favorit“, ohne „0 Favoriten“ (**Auslegung**: Einzahl und null).
- „Sichern“ muss die Favoriten dauerhaft je Liste speichern und ins Auswahlfenster zurückkehren. „Sichern“ ist blass, solange nichts geändert ist; „✕“, Abdunklung und Android-Zurück kehren ohne Speichern zurück (**Auslegung**, wie REQ-170).
- Die im Auswahlfenster laufende, noch nicht gesicherte Auswahl muss dabei erhalten bleiben.
- Die Suche arbeitet wie in REQ-170, ohne Zeile „hinzufügen“ (**Auslegung**).

## Akzeptanzkriterien

### AK-1 Aufbau
- **Gegeben** vier Genres sind Favoriten
- **Wenn** der Nutzer im Genre-Fenster „Auswählen“ antippt
- **Dann** zeigt „Favoriten auswählen“ den Hinweis, das Suchfeld „Genre suchen“, alle Genres und „4 Favoriten“
- **Und** genau die vier Favoriten sind vollfarbig und tragen einen Stern

### AK-2 Abschnitte aufgeklappt
- **Gegeben** das Fenster für Tropes bzw. Inhaltswarnungen
- **Wenn** es geöffnet wird
- **Dann** sind die Pillen aller nicht leeren Abschnitte unter ihrer Überschrift sichtbar

### AK-3 Sichern
- **Gegeben** keine Favoriten, im Genre-Fenster ist „Krimi“ ungesichert gewählt
- **Wenn** der Nutzer unter „Auswählen“ „Thriller“ und danach „Fantasy“ antippt und sichert
- **Dann** ist das Auswahlfenster wieder zu sehen, unter „Favoriten“ stehen „Thriller“, „Fantasy“, „Krimi“ ist weiterhin gewählt
- **Und** die Favoriten sind auch nach Neustart und bei anderen Büchern da, die Favoriten der Tropes und Inhaltswarnungen sind unverändert

### AK-4 Favorit entfernen und Zähler
- **Gegeben** „Thriller“ und „Fantasy“ sind Favoriten
- **Wenn** der Nutzer beide nacheinander antippt
- **Dann** zeigt der Zähler „1 Favorit“, dann „0 Favoriten“
- **Und** nach „Sichern“ ist „Favoriten“ im Auswahlfenster leer, „Auswählen“ aber sichtbar

### AK-5 Verwerfen
- **Gegeben** im Fenster wurden Favoriten geändert
- **Wenn** der Nutzer „✕“, Abdunklung bzw. Android-Zurück benutzt (je ein Durchlauf)
- **Dann** ist das Auswahlfenster mit seiner laufenden Auswahl wieder zu sehen, die Favoriten sind unverändert

### AK-6 Suche
- **Gegeben** das Fenster „Favoriten auswählen“ für Genres
- **Wenn** der Nutzer „crime“ eingibt
- **Dann** stehen genau „Cozy Crime“ und „True Crime“ da, und bei „xyz“ erscheint keine Zeile „hinzufügen“

## Abgrenzung (nicht Teil dieses REQ)

- Favoriten umsortieren.
- Anlegen (REQ-171), Umbenennen und Löschen (REQ-173, wirkt auch auf Favoriten).

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).

## Abhängigkeiten

- **REQ-170, REQ-173**, ADR-0002.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-22 | Erstellt aus den CEO-Entscheidungen vom 2026-12-22 (Plan 0.18.3), Konzept bestätigt und beauftragt („1. ja 2. ja“). Auslegungen markiert. Status „In Umsetzung“ (Festlegung Scrum Master) | Anforderungsmanager |
| 2026-12-22 | Umgesetzt und getestet (Testbericht 0.18.3), Status „Implementiert“ | Scrum Master |
