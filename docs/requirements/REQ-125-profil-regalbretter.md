---
id: REQ-125
titel: Profil – Zeile „Regalbretter“ mit Fenster „Regalbretter“ (Bibliothek, Bücherziel) und Varianten „Schlicht“/„Filigran“
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **im Profil wählen, wie das Regalbrett aussieht**, damit **das Regal auf der Jahresziel-Kachel meinem Geschmack entspricht**.

CEO (2026-11-30, im Chat festgelegt): Zeile „Regalbretter“ zwischen „Design“ und „Logo“. Antippen öffnet das Fenster „Regalbretter“ (wie Design/Logo) mit den Zeilen „Bibliothek“ und „Bücherziel“, rechts die aktuelle Wahl. „Bibliothek“ hat noch keine Funktion und zeigt beim Antippen „Diese Funktion ist noch nicht umgesetzt“. „Bücherziel“ öffnet ein Fenster mit den Varianten untereinander, je kleine Vorschau und Name, Haken in Primär an der aktiven Wahl; Antippen übernimmt sofort, dauerhaft gespeichert. Varianten „Schlicht“ und „Filigran“, Voreinstellung „Schlicht“.

## Anforderung (Satzschablone)

**Zeile „Regalbretter“**
- Das System muss in der Karte „App“ der Seite „Profil“ (REQ-066) die Zeile „Regalbretter“ zwischen „Hintergrundbild“ (REQ-128) und „Charakterkarten“ (REQ-195) anzeigen, gestaltet wie die Zeile „Design“, mit Pfeil und ohne Wert rechts (**Auslegung**: zwei Wahlen passen nicht in eine Zeile).
- Wenn der Nutzer die Zeile antippt, muss das System das Fenster „Regalbretter“ öffnen.

**Fenster „Regalbretter“**
- Das System muss das Fenster als von unten eingeblendetes Blatt mit Ziehgriff, Titel „Regalbretter“ und X-Schaltfläche darstellen, im selben Stil wie die Fenster „Design“ (REQ-067) und „Logo“ (REQ-122).
- Darin steht eine Karte mit den Zeilen „Bibliothek“ und darunter „Bücherziel“. „Bücherziel“ zeigt rechts die aktuelle Wahl mit Pfeil, z. B. „Schlicht ›“. „Bibliothek“ zeigt rechts das Standard-Aussehen für neue Bibliotheken mit Pfeil, z. B. „Helles Holz · Schlicht ›“ (REQ-148).
- Wenn der Nutzer „Bibliothek“ antippt, muss das System das Fenster „Bibliothek“ öffnen (REQ-148).
- Wenn der Nutzer „Bücherziel“ antippt, muss das System das Fenster „Bücherziel“ öffnen.

**Fenster „Bücherziel“**
- Das System muss das Fenster als Blatt im selben Stil mit Titel „Bücherziel“, X-Schaltfläche und Zurück-Pfeil zum Fenster „Regalbretter“ darstellen (**Auslegung**: zweite Stufe mit Zurück-Pfeil; X schließt beide Fenster).
- Das System muss die Varianten untereinander anzeigen, in der Reihenfolge „Schlicht“, „Filigran“, „Ohne Halterung“ (REQ-153), je links eine kleine Vorschau (Brett mit einigen Büchern) und rechts daneben der Name.
- Das System muss die aktive Variante mit einem Haken in der Farbrubrik „Primär“ markieren.
- Wenn der Nutzer eine Variante antippt, muss das System sie sofort übernehmen und dauerhaft über die Repository-Schnittstelle (ADR-0002) speichern; die Zeile „Bücherziel“ und das Regal auf der Jahresziel-Kachel (REQ-124) zeigen danach diese Variante. Es gibt kein „Sichern“; Schließen behält die Wahl.
- Ohne gespeicherte Wahl ist „Schlicht“ aktiv.

**Varianten**
- „Schlicht“: Walnussbrett auf zwei geraden, dunklen Schmiedeeisen-Winkeln mit Strebe.
- „Filigran“: Walnussbrett auf verschnörkelten Schmiedeeisen-Winkeln mit mehreren kleinen Ranken und einer Zierkugel am Fuß.
- „Ohne Halterung“: Walnussbrett ohne Winkel (REQ-153).
- Alle nutzen die Holz- und Eisenfarbrollen aus REQ-124. Die optische Ausführung prüft der CEO im Prototyp; sie ist über die genannten Bestandteile hinaus kein Akzeptanzkriterium.

## Akzeptanzkriterien

### AK-1 Zeile „Regalbretter“ zwischen „Hintergrundbild“ und „Charakterkarten“
- **Gegeben** die Seite „Profil“
- **Wenn** der Nutzer die Karte „App“ betrachtet
- **Dann** steht „Regalbretter“ mit Pfeil direkt unter „Hintergrundbild“ und direkt über „Charakterkarten“

### AK-2 Fenster „Regalbretter“
- **Gegeben** keine gespeicherte Wahl
- **Wenn** der Nutzer „Regalbretter“ antippt
- **Dann** erscheint ein Blatt mit Ziehgriff, Titel „Regalbretter“ und X
- **Und** es zeigt die Zeilen „Bibliothek“ und „Bücherziel“ in dieser Reihenfolge
- **Und** „Bücherziel“ zeigt rechts „Schlicht ›“, „Bibliothek“ „Helles Holz · Schlicht ›“

### AK-3 „Bibliothek“ öffnet das Fenster „Bibliothek“
- **Gegeben** das Fenster „Regalbretter“ ist offen
- **Wenn** der Nutzer „Bibliothek“ antippt
- **Dann** öffnet sich das Fenster „Bibliothek“ (REQ-148), kein Hinweis „Diese Funktion ist noch nicht umgesetzt“
- **Und** die Wahl unter „Bücherziel“ ändert sich nicht

### AK-4 Fenster „Bücherziel“ mit Varianten
- **Gegeben** das Fenster „Regalbretter“ ist offen, keine gespeicherte Wahl
- **Wenn** der Nutzer „Bücherziel“ antippt
- **Dann** zeigt das Fenster „Bücherziel“ die Zeilen „Schlicht“, „Filigran“ und „Ohne Halterung“ in dieser Reihenfolge, je mit kleiner Vorschau links und Name rechts
- **Und** „Schlicht“ trägt den Haken in der Farbrubrik „Primär“, „Filigran“ und „Ohne Halterung“ keinen

### AK-5 Antippen übernimmt sofort und dauerhaft
- **Gegeben** das Fenster „Bücherziel“ ist offen, „Schlicht“ ist aktiv
- **Wenn** der Nutzer „Filigran“ antippt
- **Dann** trägt „Filigran“ den Haken, „Schlicht“ nicht mehr
- **Und** nach Zurück zeigt die Zeile „Bücherziel“ „Filigran ›“
- **Und** die Jahresziel-Kachel zeigt das Regal in der Variante „Filigran“, auch nach einem Neustart der App

### AK-6 Schließen und Zurück
- **Gegeben** das Fenster „Bücherziel“ ist offen und der Nutzer hat „Filigran“ gewählt
- **Wenn** er den Zurück-Pfeil antippt, im zweiten Durchlauf X
- **Dann** ist zuerst das Fenster „Regalbretter“ zu sehen, im zweiten Durchlauf die Seite „Profil“
- **Und** „Filigran“ bleibt jeweils aktiv

### AK-7 Bestandteile der Varianten
- **Gegeben** die Vorschauen bzw. das Regal in beiden Varianten
- **Wenn** die Darstellung geprüft wird
- **Dann** zeigt „Schlicht“ ein Brett mit zwei Winkeln mit Strebe und „Filigran“ ein Brett mit verschnörkelten Winkeln mit Zierkugel, beide in den Farbrollen aus REQ-124
- **Und** „Ohne Halterung“ zeigt ein Brett ohne Winkel
- **Und** die drei Varianten sind unterschiedlich dargestellt

## Abgrenzung (nicht Teil dieses REQ)

- Regalbrett im Reiter „Bibliothek“ und Inhalt des Fensters „Bibliothek“ (REQ-147, REQ-148).
- Weitere Varianten, eigene Holzfarben.

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071); Holzfarben unabhängig vom Farbdesign (REQ-124).

## Abhängigkeiten

- **REQ-066** (Karte „App“; angepasst), **REQ-067, REQ-122** (Fenster-Muster), **REQ-124** (Regal auf der Kachel, Farbrollen), **REQ-119** (Muster kurzer Hinweis), ADR-0002.

## Offene Fragen

- Keine.

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-11-30 | Erstellt (S14-6). Inhalte vom CEO am 2026-11-30 im Chat festgelegt. Auslegungen markiert (Zeile ohne Wert, kurzer Hinweis, zweite Stufe mit Zurück-Pfeil). Beauftragt (wörtlich): „alright, starte bitte mit der Umsetzung des Prototypen“. Status „Abgestimmt“ | Anforderungsmanager |
| 2026-11-30 | Korrektur (Auftrag des Scrum Masters): Zeile „Bibliothek“ zeigt keinen Wert, nur „›“; nur „Bücherziel“ zeigt die Wahl. Anforderung und AK-2 geändert. Status unverändert | Anforderungsmanager |
| 2026-11-30 | S15-4: Zeile „Hintergrundbild“ (REQ-128) zwischen „Design“ und „Regalbretter“. Anforderung, AK-1 geändert. Inhalte vom CEO am 2026-11-30 im Chat festgelegt. Beauftragt (wörtlich): „setze den Sprint 15 so jetzt um“. Status „Abgestimmt“ | Anforderungsmanager |
| 2026-12-02 | Sprint 16 Teil C (CEO: „starte bitte mit Teil C“): Zeile „Bibliothek“ hat jetzt eine Funktion (REQ-148), zeigt das Standard-Aussehen und öffnet das Fenster „Bibliothek“. Anforderung, AK-2, AK-3 und Abgrenzung geändert. Status unverändert | Anforderungsmanager |
| 2026-12-07 | Nacharbeit 0.16.1, Punkt 11: dritte Variante „Ohne Halterung“ (REQ-153). Anforderung, AK-4 und AK-7 angepasst. CEO (2026-12-07): „starte komplett mit der Umsetzung“. Status unverändert | Anforderungsmanager |
| 2026-12-09 | Mini-Änderung Sprint 17 (REQ-157): Zeile „Buchschatten“ zwischen „Regalbretter“ und „Logo“ ergänzt. Anforderung und AK-1 angepasst. Status unverändert | Anforderungsmanager |
| 2026-12-26 | Mini-Änderung 0.18.8 (REQ-195): Zeile „Charakterkarten“ direkt unter „Regalbretter“. Anforderung und AK-1 angepasst. Status unverändert | Anforderungsmanager |
