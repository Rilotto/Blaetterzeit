---
id: REQ-158
titel: Fenster „Design“ – Schrift getrennt für Überschriften und Text (neu: Great Vibes, Work Sans, EB Garamond), Standard Systemschrift, Migration
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **für Überschriften und für den übrigen Text getrennt eine Schrift wählen**, damit **ich der App eine eigene Note geben kann, ohne die Lesbarkeit der Texte zu verlieren**.

Quelle: Sprint 17 (0.17.0, Schwerpunkt Optik), Punkt S17-2, vom CEO am 2026-12-09 im Chat entschieden (Planung `sprint-17.md`). Work Sans und EB Garamond hat der CEO aus acht Vorschlägen gewählt. Die bisherige einfache Schriftliste (REQ-069) wird in zwei Bereiche geteilt.

## Anforderung (Satzschablone)

**Zwei Bereiche**
- Das System muss zwei getrennt wählbare Schriften führen: die **Überschriften-Schrift** und die **Text-Schrift**.
- Als **Überschrift** gelten Seitentitel, Kacheltitel, Abschnittstitel und Bibliotheksnamen. Alle übrigen Texte gelten als **Text**, insbesondere Buchtitel, Autoren, Filter, Knöpfe, Navigation und alle kleinen Texte.
- Das System muss jede Überschrift in der Überschriften-Schrift und jeden Text in der Text-Schrift darstellen. Beide Schriften kommen aus der zentralen Schriftdefinition (REQ-003).

**Auswahl**
- Das System muss an der zentralen Stelle die Schriften „Systemschrift“, „Fraunces“, „Great Vibes“, „Work Sans“ und „EB Garamond“ bereitstellen.
- Wählbar für **Überschriften**: Systemschrift, Fraunces, Great Vibes, Work Sans, EB Garamond (in dieser Reihenfolge).
- Wählbar für **Text**: Systemschrift, Fraunces, Work Sans, EB Garamond (in dieser Reihenfolge). Great Vibes wird für Text nicht angeboten (Lesbarkeit).
- Die Auswahl erfolgt im Fenster „Design“ unter „Schriftart“ mit der Leiste „Überschriften | Text“ (REQ-159). Je Schrift eine Zeile mit Name und Beispielsatz „Deine Bücher warten auf dich …“, beide in genau dieser Schrift, und Haken bei der aktiven Schrift des gewählten Bereichs, leerer Kreis bei allen anderen.
- Wenn der Nutzer eine Schrift antippt, muss das System sie sofort für den gewählten Bereich app-weit anwenden, ohne Neustart und ohne „Sichern“. Der andere Bereich bleibt unverändert.
- Das System muss beide Wahlen dauerhaft über die Repository-Schnittstelle (ADR-0002) speichern und nach einem Neustart und nach Updates wieder anwenden.
- Überschriften-Schrift, Text-Schrift, Farbdesign und Stil sind frei miteinander kombinierbar.

**Standard und Migration**
- Bei der ersten Installation muss das System für Überschriften und Text die „Systemschrift“ anwenden.
- Beim Update gilt (CEO 2026-12-09: „auch nach diesem Update bitte die Systemschrift, wenn nicht Fraunces ausgewählt ist.“): Hat der Nutzer bisher ausdrücklich „Fraunces“ gewählt (REQ-069), muss das System „Fraunces“ für Überschriften und Text übernehmen. In allen anderen Fällen (nie eine Schrift gewählt oder „Systemschrift“ gewählt) muss das System für beide Bereiche „Systemschrift“ anwenden.

**Besonderheiten**
- **Auslegung:** Great Vibes wirkt optisch kleiner. Das System muss Überschriften in Great Vibes automatisch größer setzen als in den anderen Schriften derselben Schriftgrößenstufe (Standardwert Faktor etwa 1,7, also etwa 70 % größer, auf Zuruf änderbar; CEO 0.17.2: „30 % größer als heute“, bis 0.17.1 Faktor etwa 1,3).
- **Auslegung:** Die große Prozentzahl in der Karte „Gerade am Lesen“ der Startseite (REQ-102, bisher fest in Fraunces) folgt der Überschriften-Schrift. Ist Great Vibes gewählt, bleibt sie in Fraunces (Lesbarkeit von Zahlen). Andere fest in Fraunces gesetzte Zahlen bleiben unverändert.
- Die Zeile „Design“ im Profil (REQ-066, REQ-071) zeigt (Auslegung, vom CEO am 2026-12-09 bestätigt) als Schrift den Namen der Überschriften-Schrift, wenn beide Bereiche gleich sind, z. B. „Pergament · Fraunces · Klassisch ›“. Sind sie verschieden, zeigt sie „<Überschriften> / <Text>“, z. B. „Pergament · Great Vibes / EB Garamond · Klassisch ›“. Passt die Zeile nicht, wird mit Auslassungspunkten gekürzt.

**Randbedingung**
- Alle Schriften werden lokal mit der App ausgeliefert (Google Fonts, Lizenz SIL OFL, Lizenzdatei je Schrift wie bei Fraunces) und nicht aus dem Internet geladen (**Auslegung SM**, übernommen).

## Akzeptanzkriterien

### AK-1 Schriftlisten je Bereich
- **Gegeben** das Fenster „Design“ mit aktivem „Schriftart“
- **Wenn** der Nutzer „Überschriften“ und danach „Text“ wählt
- **Dann** stehen unter „Überschriften“ genau „Systemschrift“, „Fraunces“, „Great Vibes“, „Work Sans“ und „EB Garamond“ in dieser Reihenfolge
- **Und** unter „Text“ stehen genau „Systemschrift“, „Fraunces“, „Work Sans“ und „EB Garamond“ in dieser Reihenfolge, „Great Vibes“ fehlt
- **Und** im Stil „Elixier“ steht unter „Überschriften“ zusätzlich zuerst „IM Fell English“ (REQ-204)
- **Und** jede Zeile zeigt Name und Beispielsatz „Deine Bücher warten auf dich …“ in der jeweiligen Schrift

### AK-2 Standard bei Erstinstallation
- **Gegeben** eine neu installierte App ohne gespeicherte Daten
- **Wenn** der Nutzer die App öffnet und die Schriftlisten betrachtet
- **Dann** sind Überschriften und Texte in der Systemschrift dargestellt
- **Und** unter „Überschriften“ und unter „Text“ trägt jeweils „Systemschrift“ den Haken

### AK-3 Migration beim Update
- **Gegeben** eine bestehende Installation, in der bisher ausdrücklich „Fraunces“ gewählt war, bzw. eine, in der „Systemschrift“ oder nie eine Schrift gewählt wurde
- **Wenn** die App nach dem Update startet
- **Dann** sind Überschriften und Text im ersten Fall in Fraunces, im zweiten Fall in der Systemschrift dargestellt
- **Und** in beiden Bereichen trägt die jeweilige Schrift den Haken

### AK-4 Getrennt wirksam, sofort
- **Gegeben** Überschriften und Text sind in Fraunces
- **Wenn** der Nutzer unter „Überschriften“ „EB Garamond“ antippt
- **Dann** erscheinen ohne Neustart Seitentitel, Kacheltitel, Abschnittstitel und Bibliotheksnamen in EB Garamond
- **Und** Buchtitel, Autoren, Filter, Knöpfe und Navigation bleiben in Fraunces
- **Und** unter „Überschriften“ trägt „EB Garamond“ den Haken, unter „Text“ weiterhin „Fraunces“

### AK-5 Text-Schrift wählen
- **Gegeben** Überschriften in Great Vibes, Text in der Systemschrift
- **Wenn** der Nutzer unter „Text“ „Work Sans“ antippt
- **Dann** erscheinen alle Texte, die keine Überschrift sind, ohne Neustart in Work Sans
- **Und** die Überschriften bleiben in Great Vibes

### AK-6 Dauerhaft gespeichert
- **Gegeben** der Nutzer hat für Überschriften „Work Sans“ und für Text „EB Garamond“ gewählt
- **Wenn** die App neu gestartet oder aktualisiert wird
- **Dann** gelten beide Wahlen weiterhin

### AK-7 Great Vibes größer (Auslegung)
- **Gegeben** die Überschriften-Schrift ist „Great Vibes“
- **Wenn** der Nutzer einen Seitentitel betrachtet
- **Dann** ist er größer gesetzt als derselbe Seitentitel in Fraunces

### AK-8 Prozentzahl „Gerade am Lesen“ (Auslegung)
- **Gegeben** die Startseite zeigt die Karte „Gerade am Lesen“ mit großer Prozentzahl
- **Wenn** die Überschriften-Schrift „Work Sans“ bzw. „Great Vibes“ ist
- **Dann** steht die Prozentzahl in Work Sans bzw. in Fraunces

### AK-9 Zeile „Design“ im Profil
- **Gegeben** Farbdesign „Pergament“ und Stil „Klassisch“
- **Wenn** Überschriften und Text beide „Fraunces“ sind bzw. Überschriften „Great Vibes“ und Text „EB Garamond“
- **Dann** zeigt die Zeile „Design“ rechts „Pergament · Fraunces · Klassisch ›“ bzw. „Pergament · Great Vibes / EB Garamond · Klassisch ›“ (ggf. mit Auslassungspunkten gekürzt)

### AK-10 Schriften lokal ausgeliefert
- **Gegeben** das Gerät ist ohne Internetverbindung
- **Wenn** der Nutzer nacheinander jede der fünf Schriften wählt
- **Dann** erscheint jede Schrift korrekt und nicht als Ersatzschrift
- **Und** für jede mitgelieferte Schrift liegt eine Lizenzdatei bei

### AK-11 Great Vibes ohne Versalien (CEO 2026-12-09, 0.17.1)
- **Gegeben** die Überschriften-Schrift ist „Great Vibes“
- **Wenn** eine Überschrift angezeigt wird, die in anderen Schriften in Großbuchstaben (Versalien) erscheint, z. B. die Abschnittstitel „Gerade am Lesen“, „Diese Woche“ oder „Zitat des Tages“ auf Startseite, Profil oder Buchdetails
- **Dann** steht sie nicht in Versalien, sondern in ihrer normalen Schreibweise; höchstens der erste Buchstabe eines Wortes ist groß
- **Und** sie hat keinen zusätzlichen Buchstabenabstand (Sperrung) wie bei Versalien
- **Und** in allen anderen Überschriften-Schriften erscheinen diese Überschriften unverändert in Versalien wie bisher
- **Auslegung:** Maßgeblich ist die in der App hinterlegte Schreibweise des Titels (z. B. „Gerade am Lesen“).

## Abgrenzung (nicht Teil dieses REQ)

- Aufbau des Fensters „Design“, Leiste „Überschriften | Text“, Vorschau (REQ-159).
- Schriftgrößen und Schriftgrößenstufen (REQ-065) außer dem Ausgleich für Great Vibes.
- Weitere Schriften (nur auf Zuruf des CEO an der zentralen Stelle). Nicht gewählt wurden Nunito, Lato, Josefin Sans, Playfair Display, Lora und Libre Baskerville.
- Ein Editor oder das Hochladen eigener Schriften.

## Qualitätsanforderungen

- Offline-Fähigkeit: Alle Schriften funktionieren ohne Internetverbindung (AK-10).

## Abhängigkeiten

Folgende Inhalte bestehender REQs werden mit Umsetzung dieses REQ abgelöst. Sie stehen auf „Implementiert“ und sind nicht eingefroren, deshalb ist kein `ersetzt` nötig. Sie wurden am 2026-12-09 nach der Bestätigung durch den CEO nachgezogen.
- **REQ-069:** Liste „Systemschrift, Fraunces“ (AK-1), Standard „Fraunces“ (AK-2) und „eine App-Schrift für alle Texte“ (AK-3) werden durch diesen REQ abgelöst. Erhalten bleiben: zentrale Definition, Zeile mit Name und Beispielsatz in eigener Schrift, Haken, sofort ohne Neustart, dauerhaft gespeichert, frei kombinierbar.
- **REQ-003, REQ-065:** „Alle Texte in einer App-Schrift“ wird zu „Überschriften in der Überschriften-Schrift, Text in der Text-Schrift“; beide weiterhin an einer zentralen Stelle definiert, mit generischer Ersatzschrift am Ende. REQ-065: Standard „Fraunces“ gilt nur noch nach ausdrücklicher Wahl.
- **REQ-102:** Große Prozentzahl folgt der Überschriften-Schrift (AK-8).
- **REQ-066, REQ-071:** Format der Zeile „Design“ (AK-9).
- Weitere: REQ-159 (Fenster „Design“), REQ-160 (Name „Pergament“), ADR-0002.

## Offene Fragen

- Keine.

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-09 | Erstellt aus Sprint-17-Planung S17-2 (CEO-Entscheidungen 2026-12-09). Auslegungen: Migration (auch ohne bisherige Wahl → Fraunces), Great Vibes größer, Prozentzahl „Gerade am Lesen“, Format der Zeile „Design“, lokale Auslieferung. Status „Entwurf“ | Anforderungsmanager |
| 2026-12-09 | CEO-Antworten eingearbeitet: Migration nur bei ausdrücklich gewählter Fraunces → Fraunces, sonst Systemschrift (Anforderung, AK-3); Format der Zeile „Design“ bestätigt. Vom CEO mit diesen Änderungen bestätigt. Status „Abgestimmt“ | Anforderungsmanager |
| 2026-12-09 | Mini-Änderung (0.17.1): AK-11 ergänzt – bei Überschriften-Schrift Great Vibes keine Versalien und keine Sperrung, höchstens erster Buchstabe eines Wortes groß (CEO-Vorgabe 2026-12-09). Auslegung: hinterlegte Schreibweise des Titels gilt. Status bleibt „Implementiert“ | Anforderungsmanager |
| 2026-12-16 | Mini-Änderung (0.17.2, CEO-Feedback `feedback-0.17.2.md`, Punkt 1): Great Vibes wird 30 % größer als bisher gesetzt, Standardfaktor gegenüber den anderen Schriften etwa 1,7 statt 1,3 (Anforderung „Besonderheiten“). AK-7 unverändert (Faktor ist Standardwert auf Zuruf, kein AK). Status bleibt „Implementiert“ | Anforderungsmanager |
| 2026-12-28 | 0.19.1: „IM Fell English“ nur im Stil „Elixier“ in der Liste „Überschriften“ (REQ-204). Status unverändert | Scrum Master |
