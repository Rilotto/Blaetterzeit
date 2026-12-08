---
id: REQ-153
titel: Regalbrett-Variante „Ohne Halterung“ (Brett ohne Wandwinkel) für Bücherziel, Aussehen der Bibliothek und Standard-Aussehen
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **ein Regalbrett ohne sichtbare Halterung wählen**, damit **das Regal schlichter und schwebend wirken kann**.

Quelle: Nacharbeit 0.16.1, Punkt 11 (`sprints/sprint-16/nacharbeit-0.16.1.md`). CEO (2026-12-07): dritte Brett-Variante „Ohne Halterung“ neben „Schlicht“ und „Filigran“, das Brett ohne die Wandwinkel; wählbar beim Bücherziel (REQ-125), im Fenster „Aussehen“ jeder Bibliothek (REQ-147) und im Standard-Aussehen (REQ-148); die bestehende Auswahl bleibt erhalten. Beauftragt (wörtlich, 2026-12-07): „starte komplett mit der Umsetzung“.

## Anforderung (Satzschablone)

- Das System muss die Regalbrett-Variante „Ohne Halterung“ als Eintrag im zentralen Katalog (REQ-147) anbieten. Sie zeigt das Walnussbrett wie „Schlicht“, aber ohne Wandwinkel, Streben, Ranken und Zierkugel, in den Holz-Farbrollen aus REQ-124.
- Das System muss „Ohne Halterung“ an drei Stellen als dritte Variante nach „Schlicht“ und „Filigran“ anbieten (**Auslegung**: Reihenfolge), je mit kleiner Vorschau und Name wie die übrigen Varianten:
  - Profil › „Regalbretter“ › „Bücherziel“ (REQ-125),
  - Fenster „Aussehen“ jeder Bibliothek (REQ-147),
  - Profil › „Regalbretter“ › „Bibliothek“, Gruppe „Regalbrett“ (REQ-148).
- Wahl, Speichern und Anzeige folgen den Regeln der jeweiligen Stelle. Die Zeilenwerte lauten z. B. „Ohne Halterung ›“ bzw. „Helles Holz · Ohne Halterung ›“.
- Die bestehende Auswahl bleibt erhalten: Gespeicherte „Schlicht“/„Filigran“ und die Standardwerte („Schlicht“) ändern sich durch das Update nicht.
- Mit „Ohne Halterung“ zeigt die Jahresziel-Kachel das Brett ohne Winkel. Die Brettbreite bleibt wie in REQ-124 höchstens kachelbreit.

## Akzeptanzkriterien

### AK-1 Bücherziel
- **Gegeben** im Profil ist für „Bücherziel“ „Schlicht“ gewählt
- **Wenn** der Nutzer das Fenster „Bücherziel“ öffnet und „Ohne Halterung“ antippt
- **Dann** zeigt das Fenster „Schlicht“, „Filigran“, „Ohne Halterung“ in dieser Reihenfolge, „Ohne Halterung“ trägt den Haken
- **Und** die Jahresziel-Kachel zeigt das Brett ohne Wandwinkel, auch nach einem Neustart

### AK-2 Aussehen einer Bibliothek
- **Gegeben** die Bibliothek „Zuhause“ mit „Schlicht“, der Editor-Modus ist aktiv
- **Wenn** der Nutzer in „Aussehen“ „Ohne Halterung“ wählt, „Sichern“ und „Fertig“ antippt
- **Dann** zeigen alle Bretter von „Zuhause“ keine Wandwinkel, auch nach einem Neustart

### AK-3 Standard-Aussehen
- **Gegeben** das Fenster „Bibliothek“ im Profil ist offen
- **Wenn** der Nutzer in der Gruppe „Regalbrett“ „Ohne Halterung“ antippt und danach eine neue Bibliothek anlegt
- **Dann** zeigt die Zeile „Bibliothek“ „Helles Holz · Ohne Halterung ›“
- **Und** die neue Bibliothek zeigt Bretter ohne Wandwinkel

### AK-4 Bestehende Auswahl bleibt
- **Gegeben** vor dem Update: Bücherziel „Filigran“, Bibliothek „Zuhause“ „Filigran“, Standard-Aussehen ohne gespeicherte Wahl
- **Wenn** die App nach dem Update startet
- **Dann** zeigen Kachel und „Zuhause“ weiterhin „Filigran“, die Zeile „Bibliothek“ zeigt „Helles Holz · Schlicht ›“

## Abgrenzung (nicht Teil dieses REQ)

- Weitere Brett-Varianten, eigene Holzfarben.

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071); Holzfarben unabhängig vom Farbdesign (REQ-124).

## Abhängigkeiten

- **REQ-125, REQ-147, REQ-148** (Auswahlstellen; angepasst), **REQ-124** (Kachel, Farbrollen), **REQ-131** (Bretter).

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-07 | Erstellt aus Nacharbeit 0.16.1, Punkt 11. CEO (2026-12-07): dritte Variante „Ohne Halterung“ an drei Stellen, bestehende Auswahl bleibt. Auslegung markiert (Reihenfolge an dritter Stelle). Beauftragt (wörtlich): „starte komplett mit der Umsetzung“. Status „Abgestimmt“ | Anforderungsmanager |
