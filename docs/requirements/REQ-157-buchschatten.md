---
id: REQ-157
titel: Profil – Zeile „Buchschatten“ mit Fenster „Buchschatten“ (Regler „Schatten“ und „Ecken“, Live-Vorschau, Standard)
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **Schatten und Eckenrundung der Bücher stufenlos einstellen**, damit **die Bücher in der App so plastisch aussehen, wie es mir gefällt**.

Quelle: Sprint 17 (0.17.0, Schwerpunkt Optik), Punkt S17-1, vom CEO am 2026-12-08/09 im Chat entschieden (Planung `sprint-17.md`). Der CEO hat aus vier Vorschlägen die Stile B „Papier“ und C „Schwebend“ und die Regelung „Variante 1: Zwei Regler“ gewählt.

## Anforderung (Satzschablone)

**Zeile „Buchschatten“**
- Das System muss in der Karte „App“ der Seite „Profil“ (REQ-066) die Zeile „Buchschatten“ zwischen „Charakterkarten“ (REQ-195) und „Deine Startseite“ (REQ-178) anzeigen, gestaltet wie die Zeile „Regalbretter“, mit Pfeil.
- **Auslegung:** Die Zeile zeigt rechts keinen Wert, nur den Pfeil (zwei Einstellungen passen nicht in eine Zeile, Muster REQ-125).
- Wenn der Nutzer die Zeile antippt, muss das System das Fenster „Buchschatten“ öffnen.

**Fenster „Buchschatten“**
- Das System muss das Fenster als von unten eingeblendetes Blatt mit Ziehgriff, Titel „Buchschatten“ und X-Schaltfläche darstellen, im selben Stil wie das Fenster „Design“ (REQ-067).
- Das System muss im Fenster eine Live-Vorschau mit drei Büchern darstellen: Hardcover, Paperback und Taschenbuch.
  - **Auslegung:** Die drei Bücher stehen nebeneinander in den Standardproportionen ihres Formats (REQ-073) und sind feste Beispielbücher, nicht aus dem Bestand des Nutzers.
- Das System muss darunter zwei stufenlose Regler darstellen:
  - **„Schatten“:** Ganz links steht „Aus“ (kein Schatten), in der Mitte Stil B „Papier“, ganz rechts Stil C „Schwebend“. Zwischen „Aus“ und der Mitte wächst Stil B gleichmäßig von null bis zur vollen Stärke. Zwischen der Mitte und rechts blendet das System stufenlos von B nach C über.
  - **„Ecken“:** von 0 px (eckig) ganz links bis 12 px (rund) ganz rechts, stufenlos (bezogen auf 112 px Coverbreite).
  - **Auslegung:** Unter dem Regler „Schatten“ stehen die Beschriftungen „Aus“, „Papier“ und „Schwebend“ an den drei Stellen, unter „Ecken“ links „eckig“ und rechts „rund“.
- Das System muss die Schaltfläche „Auf Standard zurücksetzen“ darstellen. Antippen stellt beide Regler auf den Standard (siehe unten).
- Wenn der Nutzer einen Regler bewegt, muss das System die Live-Vorschau und alle Bücher der App sofort anpassen und die Einstellung dauerhaft über die Repository-Schnittstelle (ADR-0002) speichern. Es gibt kein „Sichern“. Schließen über X oder Herunterziehen behält die Einstellung.
- Ohne gespeicherte Einstellung muss das System den **Standard** anwenden. Er entspricht dem **heutigen Aussehen** der Bücher (CEO 2026-12-09: „Der soll bitte übernommen werden“): heutiger Cover-Schatten und Ecken 6 px (bezogen auf ein Cover von 112 px Breite). Bestehende Installationen sehen nach dem Update dadurch aus wie vorher.
  - **Auslegung:** Der heutige Schatten ist ein fester Punkt auf der Skala des Reglers „Schatten“ zwischen „Aus“ und B „Papier“. Die genaue Position legt der Entwickler fest. Zwischen „Aus“ und diesem Punkt wächst der heutige Schatten gleichmäßig, zwischen diesem Punkt und B blendet das System stufenlos zu B über. „Auf Standard zurücksetzen“ führt genau auf diesen Punkt und auf 6 px Ecken.
  - **Auslegung:** Bei kleineren oder größeren Covern (z. B. Regal, Vorschau) skaliert das System den Eckenradius proportional zur Coverbreite, bezogen auf 112 px. So bleibt das heutige Bild erhalten (6 px bei großen Covern, ca. 2 px im Regal).

**Geltung**
- Das System muss Schatten und Eckenrundung nach dieser Einstellung überall anwenden, wo Bücher zu sehen sind, **außer in der 3D-Ansicht** (REQ-074 bis REQ-076).
- Im Reiter „Bibliothek“ (Ausstellungsregal) gilt die Einstellung vorerst für alle Lagen: Rücken, Cover, Schnitt und liegend. Eine Feinanpassung je Lage ist nicht Teil dieses REQ.
- **Auslegung (Umfang „überall“):** Dazu zählen die Buchlisten und Übersichten, die Startseite (z. B. „Gerade am Lesen“), die Buchdarstellung in den Buchdetails, das Regal auf der Jahresziel-Kachel (REQ-124), das Ausstellungsregal, Auswahl- und Suchfenster mit Cover, die Live-Vorschau im Fenster „Design“ (REQ-159) und Cover-Platzhalter (REQ-010) im Stil „Klassisch“.
- **Auslegung (Stil „Feuilleton“, REQ-071):** Die Einstellung gilt auch im Feuilleton für Bücher mit Bild. Cover-Platzhalter bleiben dort nach Regel F5 eckig, ohne Fläche und ohne Schatten.

**Schattenfarbe**
- In hellen Farbdesigns hat der Schatten die Farbe der Farbrubrik „Dunkelbraun“ (in der CEO-Planung „Dunkel“) des aktiven Farbdesigns.
- **Auslegung:** In dunklen Farbdesigns (REQ-160) ist der Schatten schwarz und etwas kräftiger, damit er sichtbar bleibt. Die Stärke ist ein Standardwert auf Zuruf.

**Standardwerte (keine Akzeptanzkriterien, auf Zuruf änderbar, analog CLAUDE.md „Farben auf Zuruf“)**

| Stil | Ecken | Schatten (Schichten) |
|---|---|---|
| B „Papier“ | 4 px | `0 2px 4px` mit 20 % und `0 6px 14px` mit 14 % Deckkraft, warm und weich nach unten |
| C „Schwebend“ | 8 px | `0 3px 6px` mit 15 % und `0 12px 26px` mit 28 % Deckkraft, groß und tief |
| Standard (heute) | 6 px bei 112 px Coverbreite | `0 2px 6px` mit 25 % Deckkraft der Schattenfarbe (heutiger Cover-Schatten) |

Die Ecken von B und C beschreiben die vom CEO gezeigten Vorschläge. Maßgeblich für die Eckenrundung ist der Regler „Ecken“, der Regler „Schatten“ ändert die Ecken nicht (**Auslegung**, folgt aus „Zwei Regler“).

## Akzeptanzkriterien

### AK-1 Zeile „Buchschatten“ zwischen „Charakterkarten“ und „Deine Startseite“
- **Gegeben** die Seite „Profil“
- **Wenn** der Nutzer die Karte „App“ betrachtet
- **Dann** stehen die Zeilen „Design“, „Hintergrundbild“, „Regalbretter“, „Charakterkarten“ (REQ-195), „Buchschatten“, „Deine Startseite“ (REQ-178), „Logo“, „Autorennamen“, „Versionsinfo“ in dieser Reihenfolge
- **Und** „Buchschatten“ trägt einen Pfeil

### AK-2 Fenster „Buchschatten“
- **Gegeben** die Seite „Profil“
- **Wenn** der Nutzer „Buchschatten“ antippt
- **Dann** erscheint von unten ein Blatt mit Ziehgriff, Titel „Buchschatten“ und X
- **Und** es zeigt eine Live-Vorschau mit drei Büchern (Hardcover, Paperback, Taschenbuch), die Regler „Schatten“ und „Ecken“ und die Schaltfläche „Auf Standard zurücksetzen“

### AK-3 Standard
- **Gegeben** es ist keine Buchschatten-Einstellung gespeichert
- **Wenn** der Nutzer das Fenster „Buchschatten“ öffnet
- **Dann** steht „Schatten“ am Punkt des heutigen Schattens zwischen „Aus“ und „Papier“ und „Ecken“ auf 6 px
- **Und** die Bücher der App und der Vorschau sehen aus wie vor diesem REQ (heutiger Schatten, Ecken 6 px bei 112 px Coverbreite, proportional kleiner bei kleineren Covern)

### AK-4 Regler „Schatten“
- **Gegeben** das Fenster „Buchschatten“ ist offen
- **Wenn** der Nutzer „Schatten“ ganz nach links, in die Mitte bzw. ganz nach rechts stellt
- **Dann** zeigen die Bücher keinen Schatten, Schatten B bzw. Schatten C
- **Und** am Punkt des Standards zeigen sie den heutigen Schatten, Zwischenstellungen ergeben stufenlose Übergänge (Aus → heute → B → C)

### AK-5 Regler „Ecken“
- **Gegeben** das Fenster „Buchschatten“ ist offen
- **Wenn** der Nutzer „Ecken“ ganz nach links bzw. ganz nach rechts stellt
- **Dann** haben die Bücher eckige Ecken (0 px) bzw. Ecken mit 12 px Rundung (bezogen auf 112 px Coverbreite, bei anderen Breiten proportional)
- **Und** Zwischenstellungen ergeben Rundungen zwischen 0 und 12 px
- **Und** die Stellung von „Schatten“ bleibt dabei unverändert

### AK-6 Sofort wirksam und dauerhaft gespeichert
- **Gegeben** das Fenster „Buchschatten“ ist offen
- **Wenn** der Nutzer einen Regler verstellt, das Fenster über X schließt und die App neu startet
- **Dann** zeigen Vorschau und Bücher der App die neue Einstellung schon während des Verstellens, ohne „Sichern“
- **Und** nach dem Neustart gilt die neue Einstellung weiterhin und die Regler stehen an derselben Stelle

### AK-7 Auf Standard zurücksetzen
- **Gegeben** „Schatten“ steht ganz links und „Ecken“ auf 12 px
- **Wenn** der Nutzer „Auf Standard zurücksetzen“ antippt
- **Dann** steht „Schatten“ wieder am Punkt des heutigen Schattens und „Ecken“ auf 6 px
- **Und** die Bücher zeigen sofort das heutige Aussehen, auch nach einem Neustart

### AK-8 Geltung überall außer 3D-Ansicht
- **Gegeben** der Nutzer hat „Schatten“ ganz nach rechts und „Ecken“ auf 0 px gestellt
- **Wenn** er die Seite „Bücher“, die Startseite, die Buchdetails, das Ausstellungsregal im Reiter „Bibliothek“ (Rücken, Cover, Schnitt und liegende Bücher) und die 3D-Ansicht betrachtet
- **Dann** zeigen die Bücher überall Schatten C und eckige Ecken
- **Und** die 3D-Ansicht ist davon unverändert

### AK-9 Schattenfarbe nach Farbdesign
- **Gegeben** ein helles bzw. ein dunkles Farbdesign ist aktiv
- **Wenn** der Nutzer Bücher mit Schatten betrachtet
- **Dann** hat der Schatten beim hellen Design die Farbe der Rubrik „Dunkelbraun“ dieses Designs
- **Und** beim dunklen Design ist er schwarz (**Auslegung**)

## Abgrenzung (nicht Teil dieses REQ)

- 3D-Ansicht (REQ-074 bis REQ-076).
- Eigene Einstellungen je Lage im Ausstellungsregal (späterer Sprint möglich).
- Schatten von Karten, Pillen, Menüs und Fenstern (REQ-065, REQ-071).
- Eine eigene Einstellung „Buchschatten“ im Fenster „Design“; sie bleibt im Profil.
- Konkrete Schattenwerte, Deckkraft und Stärke in dunklen Designs (Standardwerte auf Zuruf).

## Qualitätsanforderungen

- Das Verstellen eines Reglers ruckelt nicht sichtbar. Vorschau und Bücher folgen dem Finger ohne Verzögerung (**Auslegung**; Prüfung im Prototyp durch den CEO, kein eigener Messwert).
- Tippflächen der Regler und der Schaltfläche mindestens 44 px (REQ-065).

## Abhängigkeiten

Folgende Inhalte bestehender REQs werden mit Umsetzung dieses REQ abgelöst. Sie stehen auf „Implementiert“ und sind nicht eingefroren, deshalb ist kein `ersetzt` nötig. Sie wurden am 2026-12-09 nach der Bestätigung durch den CEO nachgezogen (Mini-Änderung).
- **REQ-066, REQ-122, REQ-125, REQ-128:** Reihenfolge der Karte „App“ um „Buchschatten“ zwischen „Regalbretter“ und „Logo“ ergänzen (Anforderung und AK-1; bei REQ-125 „direkt über ‚Logo‘“ → „direkt über ‚Buchschatten‘“; bei REQ-122 „zwischen ‚Regalbretter‘ und …“ → „zwischen ‚Buchschatten‘ und …“).
- **REQ-009:** „leicht abgerundete Ecken und dezenter Schatten“ des Buchcovers richten sich nach diesem REQ.
- Weitere: REQ-010 (Cover-Platzhalter), REQ-014 (Buchdarstellung), REQ-067 (Muster Fenster), REQ-071 (Stil, F5), REQ-073 (Proportionen), REQ-124, REQ-131 bis REQ-147 (Ausstellungsregal), REQ-159 (Vorschau im Fenster „Design“ zeigt den Buchschatten), REQ-160 (hell/dunkel), ADR-0002.

## Offene Fragen

- Keine.

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-09 | Erstellt aus Sprint-17-Planung S17-1 (CEO-Entscheidungen 2026-12-08/09). Auslegungen: kein Wert in der Zeile, Beispielbücher der Vorschau, Beschriftungen der Regler, Umfang „überall“, Feuilleton, schwarzer Schatten in dunklen Designs, Regler „Schatten“ ändert die Ecken nicht. Status „Entwurf“ | Anforderungsmanager |
| 2026-12-09 | CEO-Antworten eingearbeitet: Standard = heutiges Aussehen (heutiger Schatten als fester Punkt zwischen „Aus“ und „Papier“, Ecken 6 px bezogen auf 112 px Coverbreite, proportionale Skalierung als Auslegung); Anforderung, Tabelle, AK-3, AK-4, AK-5, AK-7 angepasst. Vom CEO mit diesen Änderungen bestätigt. Status „Abgestimmt“ | Anforderungsmanager |
| 2026-12-25 | Mini-Änderung 0.18.5 (REQ-178): Zeile „Deine Startseite“ zwischen „Buchschatten“ und „Logo“. AK-1 angepasst. Status unverändert | Anforderungsmanager |
| 2026-12-26 | Mini-Änderung 0.18.8 (REQ-195): Zeile „Charakterkarten“ direkt über „Buchschatten“; Anforderung zugleich an REQ-178 angeglichen („Deine Startseite“ direkt darunter). Anforderung und AK-1 angepasst. Status unverändert | Anforderungsmanager |
