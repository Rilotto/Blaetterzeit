---
id: REQ-174
titel: Inhaltswarnungen – „Nichts, wovor zu warnen ist“
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **festhalten, dass ein Buch keine Inhaltswarnung braucht**, damit **ich das von „noch nicht geprüft“ unterscheiden kann**.

Quelle: `sprints/sprint-18/plan-0.18.3.md`; Konzept vom CEO am 2026-12-22 bestätigt, Umsetzung beauftragt („1. ja 2. ja“). „**Auslegung**“ hat der CEO noch nicht gesehen.

Bild: [Inhaltswarnungen](referenzen/KONZEPT-018-3-9_Inhaltswarnungen.png).

## Anforderung (Satzschablone)

- Das System muss nur im Auswahlfenster der Inhaltswarnungen (REQ-170) unter dem Suchfeld den Knopf „Nichts, wovor zu warnen ist“ zeigen. Während Text im Suchfeld steht, ist er ausgeblendet (**Auslegung**, wie die übrigen Bereiche).
- Wenn der Nutzer den Knopf antippt, muss das System alle gewählten Warnungen aufheben und den Knopf vollfarbig darstellen. Nochmaliges Antippen hebt den Knopf auf; die vorherigen Warnungen kommen nicht zurück (**Auslegung**).
- Wenn der Nutzer eine Warnung wählt, auch durch Anlegen (REQ-171), muss das System den Knopf aufheben.
- „Sichern“ muss die Angabe dauerhaft beim Buch speichern. Sie darf nie zusammen mit Inhaltswarnungen gespeichert sein. Für „Sichern“ und Verwerfen gelten die Regeln aus REQ-170.
- Ist die Angabe gespeichert, muss in den Buchdetails unter „Inhaltswarnungen“ genau die gefüllte Pille „Keine Warnungen“ stehen (**Auslegung**: gefüllt wie REQ-053), keine gestrichelte. Antippen öffnet das Auswahlfenster (REQ-053).
- „Keine Warnungen“ ist kein Eintrag der Liste: Sie erscheint nicht unter „Häufig genutzt“, Favoriten oder „Bearbeiten“, der Zähler zeigt „0 ausgewählt“ (**Auslegung**).
- Bestehende Bücher haben die Angabe nicht (**Auslegung**).

## Akzeptanzkriterien

### AK-1 Knopf nur bei Inhaltswarnungen
- **Gegeben** die drei Auswahlfenster
- **Wenn** sie nacheinander geöffnet werden
- **Dann** steht „Nichts, wovor zu warnen ist“ nur bei den Inhaltswarnungen, direkt unter dem Suchfeld

### AK-2 Knopf und Warnungen schließen sich aus
- **Gegeben** „War“ und „Murder“ sind gewählt
- **Wenn** der Nutzer den Knopf antippt
- **Dann** ist er vollfarbig, keine Warnung ist gewählt, der Zähler zeigt „0 ausgewählt“
- **Und** wählt er danach „Violence“, ist der Knopf nicht mehr gewählt und der Zähler zeigt „1 ausgewählt“

### AK-3 Nochmaliges Antippen
- **Gegeben** der Knopf ist vollfarbig
- **Wenn** der Nutzer ihn erneut antippt und sichert
- **Dann** ist er aufgehoben, und in den Buchdetails steht „+ Warnungen markieren“

### AK-4 Sichern und Pille „Keine Warnungen“
- **Gegeben** ein Buch mit der Inhaltswarnung „War“
- **Wenn** der Nutzer den Knopf antippt und sichert
- **Dann** steht in den Buchdetails unter „Inhaltswarnungen“ nur „Keine Warnungen“, auch nach Neustart
- **Und** „War“ ist nicht mehr beim Buch gespeichert, und beim erneuten Öffnen ist der Knopf vollfarbig

### AK-5 Wieder Warnungen
- **Gegeben** ein Buch mit „Keine Warnungen“
- **Wenn** der Nutzer „Animal death“ wählt und sichert
- **Dann** steht in den Buchdetails nur „Animal death“, auch nach Neustart

### AK-6 Verwerfen
- **Gegeben** ein Buch mit der Inhaltswarnung „War“, der Knopf wurde angetippt
- **Wenn** der Nutzer das Fenster mit „✕“ schließt
- **Dann** hat das Buch weiterhin „War“

## Abgrenzung (nicht Teil dieses REQ)

- Entsprechende Angabe bei Genres oder Tropes.

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).

## Abhängigkeiten

- **REQ-053** (angepasst), **REQ-170, REQ-171, REQ-173**, ADR-0002.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-22 | Erstellt aus den CEO-Entscheidungen vom 2026-12-22 (Plan 0.18.3), Konzept bestätigt und beauftragt („1. ja 2. ja“). Auslegungen markiert. Status „In Umsetzung“ (Festlegung Scrum Master) | Anforderungsmanager |
| 2026-12-22 | Umgesetzt und getestet (Testbericht 0.18.3), Status „Implementiert“ | Scrum Master |
