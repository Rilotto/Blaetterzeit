---
id: REQ-104
titel: Startseite – Jahresziel „X von Y Büchern in <Jahr>“ mit Fortschrittslinie und Blatt zum Festlegen
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **ein Jahresziel für gelesene Bücher festlegen und meinen Stand sehen**, damit **ich mein Leseziel im Blick behalte**.

CEO (2026-11-24, über den Scrum Master): Kachel „X von Y Büchern 2026“, gelesene Bücher im laufenden Jahr gegen das Jahresziel. Antippen öffnet ein Blatt mit Zahlenfeld und „Sichern“ wie bei Verlag. Ohne Ziel zeigt die Kachel „Jahresziel festlegen“.

## Anforderung (Satzschablone)

- Das System muss je Kalenderjahr optional ein Jahresziel (ganze Zahl ≥ 1, **Auslegung**) dauerhaft über die Repository-Schnittstelle speichern (ADR-0002). Ein Ziel gilt nur für sein Jahr. Im neuen Jahr gibt es zunächst kein Ziel (**Auslegung**: „Jahresziel 2026“ bezieht sich auf das Jahr).
- Das System muss auf der Startseite eine Kachel Jahresziel anzeigen:
  - mit Ziel: „X von Y Büchern in <laufendes Jahr>“, z. B. „7 von 20 Büchern in 2026“ (CEO 2026-11-30), darunter eine dünne Fortschrittslinie, deren gefüllter Anteil X/Y entspricht, höchstens voll; gefüllter Teil in der Farbrubrik „Primär“, Rest abgeschwächt (**Auslegung**),
  - ohne Ziel: „Jahresziel festlegen“, ohne Fortschrittslinie (**Auslegung**).
- Unter Titel bzw. Fortschrittslinie zeigt die Kachel das Regal nach REQ-124.
- X ist die Zahl der im laufenden Jahr beendeten Bücher, gezählt wie „Bücher“ in der Statistik für das Jahr (REQ-081: „Beendet am“ im Jahr, Status *gelesen*). Nachgetragene Bücher zählen mit (REQ-085).
- Wenn der Nutzer die Kachel außerhalb des Regals antippt und **kein** Ziel gespeichert ist, muss das System das Blatt „Jahresziel festlegen“ öffnen. Mit Ziel öffnet das Antippen außerhalb des Regals die Übersicht „Gelesen <Jahr>“ (REQ-123) (CEO 2026-11-30). Das Ziel ändern lässt sich dann über die Zeile „Jahresziel <Jahr>“ im Profil (REQ-121), die dasselbe Blatt öffnet.
- Das Blatt „Jahresziel festlegen“ ist ein Blatt nach dem Muster „Verlag“ (REQ-063) mit einem Zahlenfeld (vorbefüllt mit dem Ziel, ohne Ziel leer) und „Sichern“.
- „Sichern“ mit gültiger Zahl speichert das Ziel und schließt das Blatt. Eine ungültige Eingabe (0, keine ganze Zahl) wird hervorgehoben wie in REQ-063 und nicht gespeichert. Ein leeres Feld entfernt das Ziel (REQ-093). Schließen ohne „Sichern“ verwirft.
- Übertrifft X das Ziel, zeigt die Kachel weiter „X von Y Büchern in <Jahr>“ mit voller Fortschrittslinie (**Auslegung**).

## Akzeptanzkriterien

### AK-1 Ohne Ziel
- **Gegeben** für 2026 ist kein Jahresziel gespeichert
- **Wenn** die Startseite angezeigt wird
- **Dann** zeigt die Kachel „Jahresziel festlegen“

### AK-2 Ziel festlegen
- **Gegeben** kein Jahresziel, heute ist der 24.11.2026
- **Wenn** der Nutzer die Kachel antippt, 20 einträgt und „Sichern“ antippt
- **Dann** zeigt die Kachel „X von 20 Büchern in 2026“, auch nach einem Neustart

### AK-3 Zählung wie in der Statistik
- **Gegeben** 2026 sind drei Bücher *gelesen* mit „Beendet am“ in 2026, eines davon nachgetragen, und ein Buch mit „Beendet am“ in 2025
- **Wenn** die Kachel mit Ziel 20 angezeigt wird
- **Dann** zeigt sie „3 von 20 Büchern in 2026“, dieselbe Zahl wie „Bücher“ in der Statistik für 2026

### AK-4 Ungültig, leeren, verwerfen
- **Gegeben** das Blatt mit Ziel 20 ist geöffnet (über die Zeile „Jahresziel 2026“ im Profil, REQ-121)
- **Wenn** der Nutzer 0 einträgt und „Sichern“ antippt
- **Dann** ist das Feld hervorgehoben und das Ziel bleibt 20
- **Und** leert er das Feld und tippt „Sichern“, zeigt die Kachel „Jahresziel festlegen“
- **Und** schließt er das Blatt nach einer Änderung ohne „Sichern“, bleibt das Ziel unverändert

### AK-5 Neues Jahr
- **Gegeben** für 2026 ist das Ziel 20 gespeichert, heute ist der 01.01.2027
- **Wenn** die Startseite angezeigt wird
- **Dann** zeigt die Kachel „Jahresziel festlegen“

### AK-6 Fortschrittslinie
- **Gegeben** Ziel 20 für 2026 und 5 im Jahr beendete Bücher, im zweiten Durchlauf 25, im dritten kein Ziel
- **Wenn** die Startseite angezeigt wird
- **Dann** ist unter dem Titel die Fortschrittslinie zu einem Viertel gefüllt, im zweiten Durchlauf ganz gefüllt (nicht darüber hinaus), im dritten Durchlauf gibt es keine Fortschrittslinie

### AK-7 Antippen mit Ziel öffnet die Übersicht
- **Gegeben** Ziel 20 für 2026
- **Wenn** der Nutzer die Kachel außerhalb des Regals antippt
- **Dann** öffnet sich die Übersicht „Gelesen 2026“ (REQ-123), nicht das Blatt

## Abgrenzung (nicht Teil dieses REQ)

- Jahresziel für Seiten.
- Anzeige des Jahresziels in der Statistik.

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).

## Abhängigkeiten

- **REQ-063, REQ-081, REQ-085, REQ-093, REQ-101, ADR-0002.** **REQ-121** (Zeile „Jahresziel“ im Profil), **REQ-123** (Übersicht), **REQ-124** (Regal).

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-11-24 | Erstellt aus CEO-Vision und abgenommener Konzeptskizze, Entwurf | Anforderungsmanager |
| 2026-11-24 | Vom CEO bestätigt (wörtlich): „sieht alles super aus! Danke!“. Status „Abgestimmt“ | Anforderungsmanager |
| 2026-11-30 | S14-4/S14-5: Titel „X von Y Büchern in <Jahr>“, dünne Fortschrittslinie (Auslegung: Primär, ohne Ziel keine), Regal nach REQ-124; Antippen mit Ziel öffnet Übersicht REQ-123, ohne Ziel weiterhin das Blatt; Ziel ändern über Profil (REQ-121). Anforderung, AK-2, AK-3, AK-4 geändert, AK-6 und AK-7 neu. Inhalte vom CEO am 2026-11-30 im Chat festgelegt. Beauftragt (wörtlich): „alright, starte bitte mit der Umsetzung des Prototypen“. Status „Abgestimmt“ | Anforderungsmanager |
