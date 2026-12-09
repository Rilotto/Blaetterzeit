---
id: REQ-160
titel: Farbdesigns nach Sprint 17 – „Pergament“, „Salbeigarten“, „Nachtwald“ statt „Nachtlektüre“, neu „Teerose“, „Elfenbein“, „Rauchquarz“, „Gothic Romance“, Migration der Auswahl
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **aus einer größeren, stimmigen Sammlung heller und dunkler Farbdesigns wählen**, damit **die App zu meinem Geschmack und zur Tageszeit passt**.

Quelle: Sprint 17 (0.17.0, Schwerpunkt Optik), Punkte S17-4 bis S17-7, vom CEO am 2026-12-09 im Chat entschieden (Planung `sprint-17.md`, Abschnitt „Templates nach Sprint 17“). Die Namen hat der CEO gewählt. Im Sprachgebrauch des CEO heißen Farbdesigns auch „Templates“ oder „Paletten“.

Erweitert und ändert die Liste aus REQ-068. Mechanik (zentrale Definition, Zeilen mit fünf Farbkreisen, Haken, sofort anwenden, dauerhaft speichern) und die Trennung „Hell | Dunkel“ (REQ-110) bleiben unverändert.

## Anforderung (Satzschablone)

**Liste und Einordnung**
- Das System muss an der zentralen Stelle genau diese Farbdesigns bereitstellen, eingeordnet und innerhalb der Gruppe in dieser Reihenfolge:
  - **hell:** Pergament, Salbeigarten, Raureif, Minztraube, Teerose, Elfenbein
  - **dunkel:** Nachtwald, Polarnacht, Traubennacht, Gothic Romance, Rauchquarz
- Solange der Nutzer kein Farbdesign gewählt hat, muss das System „Pergament“ anwenden.

**Änderungen gegenüber REQ-068**
- **S17-4:** Das bisherige Standard-Farbdesign „Klassisch“ heißt künftig „Pergament“. Seine Werte bleiben unverändert. Der **Stil** „Klassisch“ (REQ-071) behält seinen Namen.
- **S17-6:** „Salbei“ heißt künftig „Salbeigarten“ und bekommt neue Werte (Grünpalette des CEO, wärmer).
- **S17-6:** „Nachtlektüre“ entfällt und wird durch „Nachtwald“ mit neuen Werten ersetzt.
- **S17-5:** Neu „Teerose“ (hell) und „Rauchquarz“ (dunkel).
- **S17-7:** Neu „Elfenbein“ (hell, Hintergrund wie „Pergament“) und „Gothic Romance“ (dunkel).

**Erhalt der Auswahl beim Update**
- Wenn beim Update „Klassisch“, „Salbei“ oder „Nachtlektüre“ als Farbdesign gespeichert ist, muss das System danach „Pergament“, „Salbeigarten“ bzw. „Nachtwald“ als aktives Farbdesign anwenden und markieren. Ob dafür die gespeicherte Kennung migriert oder beibehalten wird, entscheidet der Entwickler.
- Alle anderen gespeicherten Farbdesigns bleiben unverändert aktiv.

**Anzeige**
- Die Zeile „Design“ im Profil (REQ-066, REQ-071) zeigt den neuen Namen, z. B. „Pergament · Fraunces · Klassisch ›“.

**Standardwerte (keine Akzeptanzkriterien, nicht eingefroren, auf Zuruf änderbar, analog CLAUDE.md „Farben auf Zuruf“)**

Werte laut CEO-Planung `sprint-17.md`. „Dunkel (starke Schrift)“ der Planung ist die Farbrubrik „Dunkelbraun“.

| Rubrik | Salbeigarten | Teerose | Elfenbein | Nachtwald | Rauchquarz | Gothic Romance |
|---|---|---|---|---|---|---|
| Gruppe | hell | hell | hell | dunkel | dunkel | dunkel |
| Hintergrund | #F3F2ED | #FFF5EF | #FAF6EB (wie Pergament) | #18221D | #1F1C23 | #0A0908 |
| Primär | #3A5A40 | #6D6875 | #49111C | #A3B18A | #FFB4A2 | #A9927D |
| Sekundär | #C9D3B8 | #FFCDB2 | #DCCFC2 | #3A5A40 | #4A4550 | #49111C |
| Tertiär | #4A6E4B | #7E5C66 | #6B5A47 | #B7C2A6 | #D4AAB0 | #8C7E6E |
| Ghost | #E6E4DC | #FBE6DC | #E7E4E0 | #202C26 | #29252E | #161413 |
| GhostFrame | #DAD7CD | #F0D0C4 | #D3CBC2 | #344E41 | #45404D | #5E503F |
| Schrift tertiär (nur vermerkt) | #55644F | #6E5A62 | #5E503F | #A9B59C | #C9A9AE | #A39A90 |
| Dunkelbraun (starke Schrift) | #2A3F33 | #3A3540 | #0A0908 | #ECEAE2 | #FFE3D3 | #F2F4F3 |

- Pergament: Werte des bisherigen „Klassisch“ unverändert. Raureif, Polarnacht, Minztraube, Traubennacht: unverändert (REQ-068).
- Minztraube und Teerose behalten ihren eigenen Hintergrund. Nur Elfenbein hat den Pergament-Hintergrund.
- **Auslegung (wie REQ-068):** Die Farbrubrik „Schrift tertiär“ gibt es nicht mehr (mit „Tertiär“ zusammengelegt). In „Tertiär“ steht der vom CEO als „Tertiär“ genannte Wert; „Schrift tertiär“ ist nur vermerkt.
- Die übrigen Farbrubriken (z. B. Kartenfläche, Flamme Rot und Orange, Kriterienfarben, Gold) leitet der Entwickler je Design ab wie bei den bestehenden Designs.
- Quellen: Teerose/Rauchquarz aus der Palette des CEO #FFCDB2, #FFB4A2, #E5989B, #B5838D, #6D6875 (eine zweite Palette #F9DBBD … #450920 wurde nicht übernommen). Salbeigarten/Nachtwald aus #DAD7CD, #A3B18A, #588157, #3A5A40, #344E41. Elfenbein/Gothic Romance aus #0A0908, #49111C, #F2F4F3, #A9927D, #5E503F; Gothic Romance mit den Werten vom 2026-11-26 unverändert.

## Akzeptanzkriterien

### AK-1 Liste „Hell“
- **Gegeben** das Fenster „Design“ mit aktivem „Farben“
- **Wenn** der Nutzer „Hell“ wählt
- **Dann** stehen dort genau „Pergament“, „Salbeigarten“, „Raureif“, „Minztraube“, „Teerose“ und „Elfenbein“ in dieser Reihenfolge, je mit fünf Farbkreisen (Hintergrund, Primär, Sekundär, Tertiär, Dunkelbraun) des Designs

### AK-2 Liste „Dunkel“
- **Gegeben** das Fenster „Design“ mit aktivem „Farben“
- **Wenn** der Nutzer „Dunkel“ wählt
- **Dann** stehen dort genau „Nachtwald“, „Polarnacht“, „Traubennacht“, „Gothic Romance“ und „Rauchquarz“ in dieser Reihenfolge, je mit fünf Farbkreisen
- **Und** „Nachtlektüre“ gibt es nicht mehr

### AK-3 Standard „Pergament“
- **Gegeben** der Nutzer hat noch nie ein Farbdesign gewählt
- **Wenn** er die App öffnet und die Liste betrachtet
- **Dann** verwendet die App die Farben von „Pergament“ (die bisherigen Farben von „Klassisch“)
- **Und** „Pergament“ trägt den Haken
- **Und** der Stil heißt unter „Stil“ weiterhin „Klassisch“

### AK-4 Auswahl bleibt beim Update erhalten
- **Gegeben** vor dem Update war „Klassisch“, „Salbei“ bzw. „Nachtlektüre“ gewählt
- **Wenn** die App nach dem Update startet
- **Dann** ist „Pergament“, „Salbeigarten“ bzw. „Nachtwald“ aktiv und trägt den Haken
- **Und** beim Öffnen des Fensters „Design“ ist die Gruppe dieses Designs ausgewählt („Hell“ bzw. „Dunkel“)

### AK-5 Neue Designs wählbar
- **Gegeben** „Pergament“ ist aktiv
- **Wenn** der Nutzer nacheinander „Teerose“, „Elfenbein“, „Rauchquarz“ und „Gothic Romance“ antippt
- **Dann** färbt sich die App jeweils sofort ohne Neustart in diesem Design und der Haken wechselt
- **Und** nach einem Neustart ist das zuletzt gewählte Design weiterhin aktiv

### AK-6 Jedes Design ist vollständig
- **Gegeben** die zentrale Definition der Farbdesigns
- **Wenn** geprüft wird, welche Farbrubriken jedes der elf Designs festlegt
- **Dann** legt jedes Design einen Wert für jede Farbrubrik fest und ist als genau eines von „hell“ oder „dunkel“ eingeordnet

### AK-7 Zeile „Design“ mit neuem Namen
- **Gegeben** „Pergament“, Schrift „Fraunces“ für Überschriften und Text und Stil „Klassisch“ sind aktiv
- **Wenn** der Nutzer die Seite „Profil“ betrachtet
- **Dann** zeigt die Zeile „Design“ rechts „Pergament · Fraunces · Klassisch ›“

## Abgrenzung (nicht Teil dieses REQ)

- Konkrete Farbwerte (Standardwerte auf Zuruf, siehe Tabelle).
- Mechanik der Liste und der Leiste „Hell | Dunkel“ (REQ-068, REQ-110), Fenster „Design“ (REQ-159).
- Ein Editor für eigene Farbdesigns. Weitere Designs nur auf Zuruf des CEO (Mini-Änderung: acht Rollen eintragen, Kontrast prüfen).

## Qualitätsanforderungen

- **Auslegung:** Texte in „Primär“, „Tertiär“ und „Dunkelbraun“ erreichen auf „Hintergrund“ des jeweiligen Designs ein Kontrastverhältnis von mindestens 4,5 : 1 (WCAG AA). Grundlage: Die Planung verwirft Farben mit 3 : 1 bzw. 4,0 : 1 als Schriftfarbe. Für die Werte der Tabelle ist das laut Planung geprüft.

## Abhängigkeiten

Folgende Inhalte bestehender REQs werden mit Umsetzung dieses REQ abgelöst. Sie stehen auf „In Umsetzung“ bzw. „Implementiert“ und sind nicht eingefroren, deshalb ist kein `ersetzt` nötig. Sie wurden am 2026-12-09 nach der Bestätigung durch den CEO nachgezogen (Namen und Listen in Anforderung und AKs).
- **REQ-068:** Titel, Liste, Einordnung, Standard „Klassisch“, Tabelle sowie AK-1 bis AK-4 (Namen „Klassisch“, „Salbei“, „Nachtlektüre“). Mechanik bleibt.
- **REQ-110:** Listen und Beispiele in Anforderung, AK-2, AK-3, AK-4, AK-5 („Klassisch“ → „Pergament“, Listen nach diesem REQ).
- **REQ-066, REQ-069 (AK-5), REQ-071 (AK-Beispiele „Salbei“), REQ-148** (Beispiel „Klassisch · Fraunces ›“): Beispielnamen.
- Weitere: REQ-046 (blasse Kriterienfarbe aus „Hintergrund“), REQ-157 (Schattenfarbe hell/dunkel), REQ-159, ADR-0002.

## Offene Fragen

- Keine.

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-09 | Erstellt aus Sprint-17-Planung S17-4 bis S17-7 (CEO-Entscheidungen 2026-12-09). Auslegungen: „Schrift tertiär“ nur vermerkt (wie REQ-068), Kontrast mindestens 4,5 : 1. Status „Entwurf“ | Anforderungsmanager |
| 2026-12-09 | Vom CEO bestätigt (inkl. Auslegungen). Status „Abgestimmt“ | Anforderungsmanager |
