---
id: REQ-105
titel: Reiter „Notizbuch“ – Abschnitt „Zitate“ mit Anlegen, Ändern und Löschen über ein Blatt
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **zu einem Buch Zitate mit Sprecher und Seite festhalten**, damit **ich schöne Stellen wiederfinde**.

CEO (2026-11-24, über den Scrum Master): Im Reiter „Notizbuch“ ein Abschnitt „Zitate“. Ohne Zitate eine gestrichelte Pille „+ Zitat hinzufügen“. Blatt von unten mit Zitat (mehrzeilig, Pflicht), „Wer sagt es?“ (optional, freier Text), Seite (optional) und „Sichern“. Liste sortiert nach Seite, ohne Seite am Ende. Antippen öffnet das Blatt zum Ändern, dort auch „Zitat löschen“. Mit „+“ kommen weitere Zitate dazu. Vorerst nur Zitate, keine freien Notizen.

## Anforderung (Satzschablone)

**Reiter**
- Wenn der Reiter „Notizbuch“ (REQ-043) aktiv ist, muss das System an Stelle von „under construction :)“ den Abschnitt „Zitate“ anzeigen (Überschrift im Stil der Abschnittsüberschriften im Reiter „Details“, REQ-051, **Auslegung**).
- Ohne Zitate muss das System darunter eine gestrichelte Pille „+ Zitat hinzufügen“ im Muster von REQ-052 bzw. REQ-095 anzeigen (je Stil angepasst, REQ-071).
- Mit Zitaten muss das System die Zitate untereinander anzeigen, je mit Zitattext (vollständig), darunter „Wer sagt es?“ und „S. <Seite>“, soweit vorhanden: ohne Seite nur der Sprecher, ohne Sprecher nur die Seite, ohne beides nur der Text. Sortierung aufsteigend nach Seite, Zitate ohne Seite am Ende, bei gleicher bzw. ohne Seite in der Reihenfolge des Anlegens (**Auslegung**). Dazu ein „+“ zum Hinzufügen weiterer Zitate (Lage nach der Konzeptskizze, kein Akzeptanzkriterium).
- Das System muss den Zitattext in der Liste in deutschen Anführungszeichen „…“ anzeigen (CEO, 2026-11-25: „Bei den Zitaten hätte ich gerne die Zitate in Anführungszeichen :)“). **Auslegung:** Die Anführungszeichen gehören nur zur Anzeige. Sie werden nicht gespeichert und erscheinen nicht im Feld „Zitat“ des Blatts. Vom Nutzer selbst eingegebene Anführungszeichen bleiben unverändert.

**Blatt „Zitat“**
- Antippen von „+ Zitat hinzufügen“ bzw. „+“ öffnet ein Blatt von unten (Muster REQ-063) mit: Feld „Zitat“ (mehrzeilig, ohne Längenbegrenzung wie REQ-049, Pflicht), Feld „Wer sagt es?“ (einzeilig, freier Text, optional, beim Tippen mit Vorschlägen passender Figuren, REQ-197), Feld „Seite“ (optional, ganze Zahl ≥ 1, **Auslegung**) und „Sichern“.
- Leere Felder zeigen Platzhaltertexte, die kein eingetragener Wert sind (wie REQ-030): „Zitat“ → „Was soll bleiben?“, „Wer sagt es?“ → „Xaden“, „Seite“ → „214“ (CEO-bestätigter Konzeptentwurf, 2026-11-24).
- „Sichern“ speichert das Zitat dauerhaft zum Buch (ADR-0002) und schließt das Blatt. Ist das Feld „Zitat“ leer oder nur Leerzeichen, oder ist die Seite ungültig, darf das System nichts speichern und muss das betroffene Feld in Primär hervorheben wie bei der ISBN (REQ-063: kein Hinweistext, bis der Nutzer etwas im Feld ändert).
- Schließen ohne „Sichern“ verwirft die Eingabe.
- Antippen eines vorhandenen Zitats (außer auf einem verknüpften Namen, der die Karte der Figur öffnet, REQ-197) öffnet dasselbe Blatt, vorbefüllt, mit zusätzlich „Zitat löschen“ unter „Sichern“. „Wer sagt es?“ und „Seite“ lassen sich leeren (REQ-093).
- „Zitat löschen“ zeigt eine Rückfrage mit den Knöpfen „Abbrechen“ und „Löschen“. „Löschen“ löscht das Zitat und schließt das Blatt, „Abbrechen“ lässt alles unverändert.

## Akzeptanzkriterien

### AK-1 Ohne Zitate
- **Gegeben** ein Buch ohne Zitate
- **Wenn** der Nutzer den Reiter „Notizbuch“ antippt
- **Dann** stehen dort „Zitate“ und die gestrichelte Pille „+ Zitat hinzufügen“, kein „under construction :)“

### AK-2 Zitat anlegen
- **Gegeben** das Blatt „Zitat“ ist über „+ Zitat hinzufügen“ geöffnet
- **Wenn** der Nutzer „Ich bin nicht das Feuer.“, „Violet“ und 312 einträgt und „Sichern“ antippt
- **Dann** zeigt der Abschnitt dieses Zitat mit „Violet“ und „S. 312“, auch nach einem Neustart
- **Und** der Zitattext erscheint in deutschen Anführungszeichen, also genau `„Ich bin nicht das Feuer.“`
- **Und** öffnet der Nutzer das Zitat erneut, steht im Feld „Zitat“ der Text ohne zusätzliche Anführungszeichen

### AK-3 Zitat ist Pflicht
- **Gegeben** das Blatt „Zitat“ ist geöffnet, „Zitat“ ist leer bzw. (zweiter Durchlauf) nur Leerzeichen
- **Wenn** der Nutzer „Sichern“ antippt
- **Dann** ist das Feld „Zitat“ in Primär hervorgehoben, ohne Hinweistext, das Blatt bleibt offen, und es wurde nichts gespeichert

### AK-9 Platzhalter in leeren Feldern
- **Gegeben** das Blatt „Zitat“ ist über „+ Zitat hinzufügen“ geöffnet
- **Wenn** die leeren Felder betrachtet werden
- **Dann** zeigen sie „Was soll bleiben?“, „Xaden“ und „214“
- **Und** wird „Sichern“ nur mit einem Zitattext angetippt, ist weder „Xaden“ noch 214 gespeichert

### AK-10 Anzeige je nach Angaben
- **Gegeben** ein Zitat mit Sprecher „Violet“ ohne Seite und ein Zitat ohne Sprecher und ohne Seite
- **Wenn** der Abschnitt betrachtet wird
- **Dann** zeigt das erste nur zusätzlich „Violet“, das zweite nur den Text

### AK-4 Nur Zitat genügt
- **Gegeben** im Blatt ist nur das Feld „Zitat“ ausgefüllt
- **Wenn** der Nutzer „Sichern“ antippt
- **Dann** ist das Zitat ohne Sprecher und ohne Seite gespeichert

### AK-5 Sortierung nach Seite
- **Gegeben** Zitate auf S. 200, ohne Seite und auf S. 15 (in dieser Reihenfolge angelegt)
- **Wenn** der Abschnitt betrachtet wird
- **Dann** stehen sie in der Reihenfolge S. 15, S. 200, ohne Seite

### AK-6 Ändern und Leeren
- **Gegeben** ein Zitat mit „Violet“ und S. 312
- **Wenn** der Nutzer es antippt, „Wer sagt es?“ leert, die Seite auf 313 ändert und „Sichern“ antippt
- **Dann** zeigt das Zitat keinen Sprecher und „S. 313“

### AK-7 Löschen mit Rückfrage
- **Gegeben** das Blatt eines vorhandenen Zitats ist geöffnet
- **Wenn** der Nutzer „Zitat löschen“ antippt und in der Rückfrage „Löschen“ wählt
- **Dann** ist das Zitat entfernt, auch nach einem Neustart
- **Und** wählt er „Abbrechen“, bleibt es erhalten
- **Und** war es das einzige Zitat, steht wieder „+ Zitat hinzufügen“ da

### AK-8 Schließen ohne Sichern verwirft
- **Gegeben** im Blatt eines neuen bzw. (zweiter Durchlauf) vorhandenen Zitats wurde etwas eingetragen
- **Wenn** der Nutzer es ohne „Sichern“ schließt
- **Dann** ist nichts gespeichert bzw. das Zitat unverändert

## Abgrenzung (nicht Teil dieses REQ)

- Freie Notizen (CEO: vorerst nur Zitate).
- Verknüpfung von „Wer sagt es?“ mit Figuren: Vorschläge, antippbarer Name, Zitate auf der Karte (REQ-197). Die AKs hier gelten für freien Text.

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).

## Abhängigkeiten

- **REQ-043:** „Notizbuch“ zeigt bisher „under construction :)“ (Anforderung und AK-8). Das wird für „Notizbuch“ abgelöst, für „Figuren & Orte“ seit 0.18.8 durch REQ-190.
- **REQ-049** (Muster Mehrzeilenfeld), **REQ-052, REQ-063, REQ-093, REQ-098, REQ-106, ADR-0002.**

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-11-24 | Erstellt aus CEO-Vision und abgenommener Konzeptskizze, Entwurf | Anforderungsmanager |
| 2026-11-24 | Vom CEO bestätigt (wörtlich): „sieht alles super aus! Danke!“. Status „Abgestimmt“ | Anforderungsmanager |
| 2026-11-24 | Details aus dem Konzeptentwurf übernommen, vom CEO bestätigt (wörtlich): „perfekt! Bitte auch so umsetzen“. Platzhalter „Was soll bleiben?“, „Xaden“, „214“ (AK-9 neu). Leeres Zitat wird in Primär hervorgehoben wie bei der ISBN (AK-3). Anzeige je nach Sprecher und Seite (AK-10 neu). Rückfrage mit „Abbrechen“ und „Löschen“ (AK-7). Status unverändert | Anforderungsmanager |
| 2026-11-25 | Mini-Änderung (leichter Weg): Zitattext in der Liste in deutschen Anführungszeichen „…“. CEO (wörtlich): „Bei den Zitaten hätte ich gerne die Zitate in Anführungszeichen :)“, per Konzeptskizze geklärt. Anforderung und AK-2 ergänzt, Auslegung: nur Anzeige, nicht gespeichert. Status unverändert | Anforderungsmanager |
| 2026-12-26 | Anpassung 0.18.8 (REQ-197): „Wer sagt es?“ schlägt Figuren vor, verknüpfter Name öffnet die Karte. Anforderung, Abgrenzung und Abhängigkeiten angepasst, AKs unverändert. Status unverändert | Anforderungsmanager |
