---
id: REQ-129
titel: Buchdetails – Frontcover in der Galerie des Handys speichern
status: Implementiert
prioritaet: Could
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **das Cover eines Buches in meine Galerie speichern**, damit **ich es dort bearbeiten (z. B. Samsung-Objektradierer) und über „Aus Galerie auswählen“ wieder importieren kann**.

CEO (2026-11-30, im Chat festgelegt): Knopf „Cover in Galerie speichern“, speichert das aktuelle Cover eines Buches in die Galerie des Handys.

## Anforderung (Satzschablone)

- Ist für ein Buch ein Frontcover hinterlegt, muss das System im Auswahlmenü des Bereichs „Cover“ der Buchdetails (REQ-015) die Option „Cover in Galerie speichern“ anbieten, direkt über „Foto entfernen“ (**Auslegung**: Platzierung bei den Cover-Aktionen). Ohne Frontcover und in den Bereichen „Buchrücken“/„Schnitt“ entfällt sie.
- Wenn der Nutzer sie antippt, muss das System das Auswahlmenü schließen, das hinterlegte Frontcover in voller gespeicherter Auflösung als neues Bild in der Galerie (Album „Blätterzeit“) speichern und kurz „Cover in der Galerie gespeichert“ anzeigen (**Auslegung**: Album, Hinweistext).
- Das Buch und sein Cover bleiben unverändert.
- Ist der Galeriezugriff verweigert oder schlägt das Speichern fehl, muss das System kurz „Cover konnte nicht gespeichert werden“ anzeigen und nichts weiter tun (**Auslegung**).
- Im Web-Build lädt das System das Cover als Bilddatei herunter (**Auslegung**).

## Akzeptanzkriterien

### AK-1 Option nur mit Frontcover
- **Gegeben** Buch A mit Frontcover, Buch B ohne
- **Wenn** der Nutzer jeweils das Auswahlmenü des Bereichs „Cover“ öffnet
- **Dann** zeigt es bei A „Cover in Galerie speichern“ direkt über „Foto entfernen“, bei B nicht; im Bereich „Buchrücken“ nie

### AK-2 Speichern
- **Gegeben** Buch A mit Frontcover von 600 × 950 Pixel, Galeriezugriff erlaubt
- **Wenn** der Nutzer „Cover in Galerie speichern“ antippt
- **Dann** liegt in der Galerie ein neues Bild mit genau diesem Cover (600 × 950)
- **Und** es erscheint „Cover in der Galerie gespeichert“, das Frontcover von A ist unverändert

### AK-3 Fehler
- **Gegeben** Galeriezugriff verweigert
- **Wenn** der Nutzer „Cover in Galerie speichern“ antippt
- **Dann** erscheint „Cover konnte nicht gespeichert werden“, das Buch ist unverändert

## Abgrenzung (nicht Teil dieses REQ)

- Speichern von Rücken- oder Schnittbild; Bearbeiten in der App.

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).

## Abhängigkeiten

- REQ-015 (Menü ergänzt), REQ-016, REQ-019.

## Offene Fragen

- Keine.

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-11-30 | Erstellt (S15-6). Inhalte vom CEO am 2026-11-30 im Chat festgelegt. Auslegungen markiert (Platzierung im Cover-Auswahlmenü, Album, Hinweistexte, Fehlerfall, Web-Download). Beauftragt (wörtlich): „setze den Sprint 15 so jetzt um“. Status „Abgestimmt“ | Anforderungsmanager |
