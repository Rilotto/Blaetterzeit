---
id: REQ-152
titel: Bücherauswahl – Umschalter „Alle drin“ / „Alle raus“ für die angezeigten Bücher
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **in der Bücherauswahl alle angezeigten Bücher mit einem Tipp an- und auch wieder abhaken**, damit **ich große Mengen schnell auswählen oder abwählen kann**.

Quelle: Nacharbeit 0.16.1, Punkt 10 (`sprints/sprint-16/nacharbeit-0.16.1.md`). CEO (2026-12-07): „Alle drin“ (REQ-137) wird zum Umschalter „Alle drin“ / „Alle raus“. Er wirkt nur auf die angezeigten Bücher. Wirksam wird die Auswahl wie bisher erst mit „Hinzufügen“. Beauftragt (wörtlich, 2026-12-07): „starte komplett mit der Umsetzung“.

## Anforderung (Satzschablone)

- Das System muss an der Stelle von „Alle drin“ (REQ-137) einen Umschalter mit der Beschriftung „Alle drin“ oder „Alle raus“ zeigen.
- „Angezeigte Bücher“ sind die Bücher, die die Liste gerade zeigt. Das ergibt sich aus der aktiven Pille, bei „Sammlungen“ der geöffneten Sammlung, der Suche und dem Schalter „Bücher ausblenden, die schon in dieser Bibliothek sind“.
- Sind alle angezeigten Bücher angehakt, muss der Umschalter „Alle raus“ heißen, sonst „Alle drin“.
- „Alle drin“ muss bei allen angezeigten Büchern den Haken setzen. „Alle raus“ muss bei allen angezeigten Büchern den Haken entfernen. Nicht angezeigte Bücher behalten ihren Haken.
- Die Beschriftung passt sich nach jeder Änderung sofort an: nach Antippen des Umschalters, nach einzelnen Haken, beim Wechsel von Pille oder Sammlung, bei Suche und Schalter.
- Die Änderungen zählen wie einzelne Haken als Änderungen in der Fußzeile (REQ-137) und werden erst mit „Hinzufügen“ wirksam. „✕“, Antippen außerhalb und die Android-Zurück-Taste verwerfen sie (REQ-137).
- Zeigt die Liste kein Buch (z. B. „Keine Bücher gefunden“), heißt der Umschalter „Alle drin“ und ist nicht bedienbar (**Auslegung**).
- Bei der Pille „Sammlungen“ wirkt der Umschalter erst, wenn eine Sammlung geöffnet ist und Bücher zeigt. In der Übersicht der Sammlungen ist er nicht bedienbar (**Auslegung**).

## Akzeptanzkriterien

### AK-1 „Alle drin“ wird zu „Alle raus“
- **Gegeben** die Bücherauswahl von „Zuhause“ mit „Alpha“ (angehakt), „Beta“ (angehakt) und „Gamma“ (ohne Haken), Pille „Bücher“
- **Wenn** der Nutzer „Alle drin“ antippt
- **Dann** sind alle drei angehakt und der Umschalter heißt „Alle raus“

### AK-2 „Alle raus“ entfernt die Haken
- **Gegeben** der Stand nach AK-1
- **Wenn** der Nutzer „Alle raus“ antippt
- **Dann** hat keines der drei Bücher einen Haken, der Umschalter heißt „Alle drin“, die Fußzeile zeigt „2 Änderungen“

### AK-3 Nur die angezeigten Bücher
- **Gegeben** „Gamma“ ist von „Rebecca Yarros“, „Alpha“ und „Beta“ von anderen Autoren; „Alpha“ und „Beta“ sind angehakt
- **Wenn** der Nutzer „yarros“ sucht und „Alle drin“ antippt, danach „Alle raus“, danach die Suche leert
- **Dann** hieß der Umschalter nach „Alle drin“ „Alle raus“
- **Und** nach dem Leeren sind „Alpha“ und „Beta“ weiterhin angehakt, „Gamma“ nicht, der Umschalter heißt „Alle drin“

### AK-4 Pille und Schalter
- **Gegeben** „Beta“ ist nicht ausgestellt (angehakt), „Gamma“ ist nicht in der Liste
- **Wenn** der Nutzer die Pille „Nicht ausgestellt“ wählt
- **Dann** heißt der Umschalter „Alle raus“, weil das einzige angezeigte Buch „Beta“ angehakt ist
- **Und** schaltet er bei Pille „Bücher“ den Schalter „Bücher ausblenden, die schon in dieser Bibliothek sind“ ein und tippt „Alle drin“, ist nur „Gamma“ neu angehakt

### AK-5 Erst „Hinzufügen“ wirkt
- **Gegeben** „Alpha“ und „Beta“ sind in der Liste von „Zuhause“, der Nutzer hat „Alle raus“ angetippt
- **Wenn** er „✕“ antippt
- **Dann** sind „Alpha“ und „Beta“ weiterhin in Liste und Regal
- **Und** tippt er stattdessen „Hinzufügen“, verlassen beide Liste und Regal (Entwurf, REQ-134)

### AK-6 Leere Liste
- **Gegeben** die Suche findet nichts
- **Wenn** der Nutzer den Umschalter betrachtet
- **Dann** heißt er „Alle drin“ und ist nicht bedienbar

## Abgrenzung (nicht Teil dieses REQ)

- Übrige Bücherauswahl (REQ-137).

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).

## Abhängigkeiten

- **REQ-137** (Bücherauswahl; angepasst), **REQ-132, REQ-134.**

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-07 | Erstellt aus Nacharbeit 0.16.1, Punkt 10. CEO (2026-12-07): Umschalter „Alle drin“/„Alle raus“, nur angezeigte Bücher, wirksam erst mit „Hinzufügen“. Auslegungen markiert (leere Liste, Übersicht der Sammlungen). Beauftragt (wörtlich): „starte komplett mit der Umsetzung“. Status „Abgestimmt“ | Anforderungsmanager |
