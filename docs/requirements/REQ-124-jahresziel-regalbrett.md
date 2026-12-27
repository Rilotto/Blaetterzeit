---
id: REQ-124
titel: Startseite – Regalbrett auf der Jahresziel-Kachel mit den im Jahr beendeten Büchern
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **auf der Jahresziel-Kachel meine in diesem Jahr gelesenen Bücher auf einem Regalbrett stehen sehen**, damit **mein Lesejahr anschaulich wird**.

CEO (2026-11-30, im Chat festgelegt): Unter Titel und Fortschrittslinie der Kachel ein 2D-Regalbrett aus Walnussholz (Variante aus REQ-125), darauf die im laufenden Jahr beendeten Bücher mit Vorderseite, proportional zu ihren Maßen, unten bündig; E-Books und Hörbücher im Taschenbuchformat. Zuletzt beendetes Buch ganz links, gleiche Daten A–Z. Passt nicht alles, scrollt nur das Regal waagerecht. Antippen eines Buches öffnet direkt die 3D-Buchansicht. Ohne Ziel erscheint das Regal trotzdem, sobald im Jahr ein Buch beendet ist. Holzfarben in allen Farbdesigns gleich, als eigene Farbrollen.

## Anforderung (Satzschablone)

**Wann das Regal erscheint**
- Das System muss auf der Jahresziel-Kachel (REQ-104) unter dem Titel bzw. der Fortschrittslinie ein Regal anzeigen, wenn ein Jahresziel für das laufende Jahr gespeichert ist oder im laufenden Jahr mindestens ein Buch beendet ist.
- Ohne Ziel und ohne beendetes Buch zeigt die Kachel kein Regal (**Auslegung**).
- Mit Ziel und ohne beendetes Buch zeigt das System das leere Brett und darauf bzw. darüber den kurzen Hinweis „Dein erstes Buch <Jahr> wartet“, z. B. „Dein erstes Buch 2026 wartet“ (**Auslegung**).

**Bücher**
- Auf dem Brett stehen genau die Bücher, die die Kachel zählt (Status *gelesen*, „Beendet am“ im laufenden Jahr; REQ-104, REQ-081).
- Jedes Buch steht aufrecht mit der Vorderseite nach vorne: hinterlegtes Frontcover, sonst der Cover-Platzhalter (REQ-020).
- Breite und Höhe jedes Buches sind proportional zu seinen Maßen: hinterlegte Werte, sonst die Standardmaße seines Formats (REQ-077). E-Books und Hörbücher stehen im Taschenbuchformat (REQ-077). Alle Bücher nutzen denselben Maßstab und stehen unten bündig auf dem Brett.
- Reihenfolge von links nach rechts: zuletzt beendetes Buch ganz links; bei gleichem „Beendet am“ A–Z nach Titel.
- Zwischen den Büchern ist ein kleiner gleichmäßiger Abstand (**Auslegung**).

**Brett**
- Das System muss das Brett als 2D-Darstellung in der Variante zeigen, die unter „Regalbretter“ → „Bücherziel“ gewählt ist (REQ-125); ohne Wahl „Schlicht“.
- Das Brett ist so breit wie der Inhaltsbereich der Kachel (**Auslegung**).
- Das Regal ist höchstens so breit wie die Kachel und diese höchstens so breit wie der Bildschirm; viele Bücher verbreitern weder Kachel noch Startseite, sondern scrollen innerhalb des Regals (CEO 2026-11-30, S15-3).
- Das Brett selbst muss unabhängig von der Anzahl der Bücher höchstens so breit wie die Kachel sein. Bei Varianten mit Wandwinkeln (REQ-125) sind immer beide Winkel, links und rechts, vollständig sichtbar (Nacharbeit 0.16.1, Punkt 6).

**Scrollen**
- Passen nicht alle Bücher in die Breite, muss das System nur das Regal waagerecht scrollbar machen; die übrige Startseite scrollt dabei nicht waagerecht.
- Am rechten Rand des Regals blendet das System die Bücher leicht aus, solange rechts weitere Bücher folgen (**Auslegung**).
- Beim waagerechten Scrollen bewegen sich nur die Bücher. Brett und Wandwinkel bleiben stehen; jedes Buch steht weiterhin unten bündig auf dem Brett (Nacharbeit 0.16.1, Punkt 6; ersetzt die frühere Auslegung „Das Brett läuft beim Scrollen mit“).

**Antippen**
- Wenn der Nutzer ein Buch im Regal antippt, muss das System direkt die 3D-Ansicht dieses Buches (REQ-074, REQ-076) öffnen. Hintergrund ist die verschwommene Startseite (**Auslegung**). X bzw. Android-Zurück führt zur Startseite; „Bearbeiten“ öffnet die Buchdetails (Reiter „Details“), deren Zurück-Pfeil zur Startseite führt (**Auslegung**).
- Für Hörbücher gibt es keine 3D-Ansicht (REQ-078): Antippen eines Hörbuchs im Regal öffnet dessen Buchdetails (**Auslegung**).
- Antippen des Regals außerhalb eines Buches (Brett, freie Fläche, Hinweis) öffnet nichts (**Auslegung**). Antippen der Kachel außerhalb des Regals regelt REQ-104/REQ-123.

**Holzfarben**
- Das System muss die Holz- und Eisenfarben aus eigenen zentralen Farbrollen beziehen, die kein Farbdesign überschreibt; sie sind in allen Farbdesigns gleich, auch in dunklen: „Holz Oberkante“, „Holz Brett“, „Holz Maserung“, „Eisen“. Dunkles Walnussholz, Ecken leicht abgerundet (Standard 4 px). Standardwerte #5E3F2A, #3F2818, #2B1A0F, #2B2622; die Werte sind auf Zuruf änderbar und kein Akzeptanzkriterium (wie „Farben auf Zuruf“).

## Akzeptanzkriterien

### AK-1 Regal mit beendeten Büchern
- **Gegeben** Ziel 20 für 2026; Bücher A und B *gelesen* mit „Beendet am“ 2026, Buch C *gelesen* mit „Beendet am“ 2025, Buch D *am lesen*
- **Wenn** die Startseite angezeigt wird
- **Dann** steht unter Titel und Fortschrittslinie ein Brett, auf dem genau A und B mit ihrer Vorderseite stehen (Cover bzw. Cover-Platzhalter)

### AK-2 Reihenfolge
- **Gegeben** „Zeta“ beendet 05.06.2026, „Beta“ beendet 05.06.2026, „Alpha“ beendet 01.03.2026
- **Wenn** das Regal angezeigt wird
- **Dann** stehen von links nach rechts „Beta“, „Zeta“, „Alpha“

### AK-3 Proportionen und unten bündig
- **Gegeben** auf dem Brett stehen ein Hardcover ohne Maße, ein Buch mit Breite 10 und Höhe 15, ein E-Book und ein Hörbuch (beide ohne Maße)
- **Wenn** die dargestellten Breiten und Höhen gemessen werden
- **Dann** verhalten sie sich wie 14,8 × 21,0 / 10 × 15 / Taschenbuch-Standardmaße / Taschenbuch-Standardmaße nach REQ-077 (mit den aktuellen Standardwerten), in einem gemeinsamen Maßstab
- **Und** die Unterkanten aller Bücher liegen auf derselben Höhe auf dem Brett

### AK-4 Ohne Ziel: Regal nur mit beendetem Buch
- **Gegeben** kein Ziel für 2026 und ein im Jahr 2026 beendetes Buch, im zweiten Durchlauf kein Ziel und kein im Jahr beendetes Buch
- **Wenn** die Startseite angezeigt wird
- **Dann** zeigt die Kachel „Jahresziel festlegen“ und darunter das Regal mit dem Buch
- **Und** im zweiten Durchlauf zeigt die Kachel „Jahresziel festlegen“ ohne Regal

### AK-5 Leeres Jahr mit Ziel
- **Gegeben** Ziel 20 für 2026, kein Buch im Jahr 2026 beendet
- **Wenn** die Startseite angezeigt wird
- **Dann** zeigt die Kachel ein leeres Brett mit dem Hinweis „Dein erstes Buch 2026 wartet“

### AK-6 Nur das Regal scrollt waagerecht
- **Gegeben** im Jahr sind 25 Bücher beendet, sie passen nicht in die Breite
- **Wenn** der Nutzer im Regal waagerecht wischt
- **Dann** verschieben sich die Bücher, weitere Bücher werden sichtbar; Brett und Wandwinkel bleiben an ihrer Stelle
- **Und** die übrige Startseite verschiebt sich nicht waagerecht
- **Und** solange rechts weitere Bücher folgen, sind die Bücher am rechten Rand leicht ausgeblendet

### AK-7 Antippen öffnet die 3D-Ansicht
- **Gegeben** das Regal zeigt ein Taschenbuch „Alpha“
- **Wenn** der Nutzer „Alpha“ antippt
- **Dann** öffnet sich direkt die 3D-Ansicht von „Alpha“ (kein Blatt, keine Übersicht)
- **Und** X führt zur Startseite zurück
- **Und** „Bearbeiten“ öffnet die Buchdetails von „Alpha“ mit aktivem Reiter „Details“

### AK-8 Hörbuch im Regal
- **Gegeben** das Regal zeigt ein Hörbuch
- **Wenn** der Nutzer es antippt
- **Dann** öffnen sich dessen Buchdetails, keine 3D-Ansicht

### AK-9 Holzfarben unabhängig vom Farbdesign
- **Gegeben** das Regal wird angezeigt
- **Wenn** der Nutzer nacheinander ein helles und ein dunkles Farbdesign wählt (REQ-068, REQ-110)
- **Dann** haben Oberkante, Brett, Maserung und Eisen jeweils dieselben Farben
- **Und** sie stammen aus den Farbrollen „Holz Oberkante“, „Holz Brett“, „Holz Maserung“ und „Eisen“

### AK-10 Variante folgt der Wahl
- **Gegeben** unter „Regalbretter“ → „Bücherziel“ ist „Filigran“ gewählt (REQ-125)
- **Wenn** die Startseite angezeigt wird
- **Dann** zeigt die Kachel das Brett in der Variante „Filigran“, ohne Wahl in der Variante „Schlicht“

### AK-11 Regal nicht breiter als der Bildschirm
- **Gegeben** im Jahr sind 25 Bücher beendet, Bildschirmbreite 360 px
- **Wenn** die Startseite angezeigt wird
- **Dann** ist das Regal höchstens so breit wie die Kachel und die Kachel höchstens so breit wie der Bildschirm; die Startseite ist nicht breiter als der Bildschirm
- **Und** die Bücher lassen sich im Regal waagerecht scrollen, rechts leicht ausgeblendet

### AK-12 Brettbreite und beide Wandwinkel sichtbar
- **Gegeben** im Jahr sind 25 Bücher beendet, Bildschirmbreite 360 px, Variante „Schlicht“, im zweiten Durchlauf „Filigran“
- **Wenn** die Startseite angezeigt wird und der Nutzer das Regal bis ganz rechts scrollt
- **Dann** ist die gemessene Breite des Bretts (nicht nur der Kachel) vor und nach dem Scrollen höchstens so breit wie der Inhaltsbereich der Kachel und liegt vollständig innerhalb der Kachel
- **Und** der linke und der rechte Wandwinkel liegen vor und nach dem Scrollen vollständig innerhalb der Kachel und sind sichtbar

## Abgrenzung (nicht Teil dieses REQ)

- Regal im Reiter „Bibliothek“ (später, To-do-Liste).
- 3D-Darstellung des Regals, Buchrücken statt Vorderseite.
- Frühere Jahre.

## Qualitätsanforderungen

- Holzfarben in allen Farbdesigns und Stilen gleich (AK-9); übrige Kachel in allen Farbdesigns und Stilen (REQ-068, REQ-071).

## Abhängigkeiten

- **REQ-104** (Kachel, Titel und Fortschrittslinie; angepasst), **REQ-123** (Übersicht), **REQ-125** (Varianten), **REQ-077** (Standardmaße), **REQ-020** (Cover-Platzhalter), **REQ-074, REQ-076, REQ-078** (3D-Ansicht), **REQ-081**.

## Offene Fragen

- Keine.

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-11-30 | Erstellt (S14-5). Inhalte vom CEO am 2026-11-30 im Chat festgelegt. Auslegungen markiert (kein Regal ohne Ziel und ohne Buch, Hinweis im leeren Jahr, Abstand, Brettbreite, Ausblenden rechts, Brett scrollt mit, Rückwege der 3D-Ansicht, Hörbuch öffnet Buchdetails, Antippen außerhalb der Bücher). Beauftragt (wörtlich): „alright, starte bitte mit der Umsetzung des Prototypen“. Status „Abgestimmt“ | Anforderungsmanager |
| 2026-11-30 | Mini-Änderung S15-3 (Fehlerbehebung): Regal höchstens kachel-/bildschirmbreit, Bücher scrollen darin. Anforderung ergänzt, AK-11 neu. Inhalte vom CEO am 2026-11-30 im Chat festgelegt. Beauftragt (wörtlich): „setze den Sprint 15 so jetzt um“. Status „Abgestimmt“ | Anforderungsmanager |
| 2026-12-07 | Nacharbeit 0.16.1, Punkt 6 (Fehler: Brett läuft mit den Büchern über den Rand, zweiter Winkel fehlt). Die Brettbreite war nicht eindeutig gefordert; die Auslegung „Brett läuft beim Scrollen mit“ widersprach der CEO-Vorgabe. Anforderung präzisiert (Brett höchstens kachelbreit, beide Winkel sichtbar, nur Bücher scrollen), AK-6 angepasst, AK-12 neu. CEO (2026-12-07): „starte komplett mit der Umsetzung“. Status unverändert | Anforderungsmanager |
| 2026-12-27 | CEO (wörtlich): „Runde die Regalbretter bitte überall leicht ab an den Ecken und mach sie dunkler (dunkles Walnussholz).“ Neue Standardwerte, Ecken leicht abgerundet, gilt auch in Bibliothek und Vorschauen | Scrum Master |
