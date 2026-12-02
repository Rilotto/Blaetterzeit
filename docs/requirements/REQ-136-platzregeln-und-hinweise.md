---
id: REQ-136
titel: Regal – Platzregeln (keine Überschneidung, kein Überstand, Höhengrenze mit Luftspalt) und Hinweistexte
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich, dass **Bücher nur dort stehen können, wo sie auch in einem echten Regal Platz hätten, und dass mir die App sagt, warum etwas nicht geht**, damit **mein Regal glaubwürdig bleibt und ich nicht rätseln muss**.

Quelle: Konzept „Bibliothek“ (Projekt-Dokument `claude/konzept-bibliothek.md`), vom CEO am 2026-12-01 blockweise entschieden, Abschnitte B2-1, B2-7, B2-8, B3-1, B3-2, B3-4, B4-8, Architektur-Leitplanken („Grenzwerte zentral“), Block 5 Teil A. Beauftragt (wörtlich): „setze teil a bitte um“.

## Anforderung (Satzschablone)

**Zentrale Werte**
- Das System muss folgende Werte zentral definieren: Maßstab 5,9 dp/cm (REQ-131), Standard-Brettabstand 30 cm, Luftspalt 10 % des Brettabstands, mindestens 1,5 cm.
- Höhengrenze = Brettabstand − Luftspalt. Beispiele: Brettabstand 30 cm → Luftspalt 3,0 cm, Höhengrenze 27,0 cm; Brettabstand 12 cm → Luftspalt 1,5 cm, Höhengrenze 10,5 cm.

**Platzregeln**
Jedes ausgestellte Buch nimmt auf seinem Brett ein Rechteck ein: sichtbare Breite × sichtbare Höhe nach seiner Lage (REQ-131), unten auf dem Brett bzw. auf dem Buch, auf dem es aufliegt (Stapel, REQ-140). Bei Regel 2 zählt dann seine Oberkante über dem Brett. Ein Platz ist nur möglich, wenn alle Regeln erfüllt sind:
1. **Kein Überstand:** Das Rechteck ragt weder links noch rechts über das Brett hinaus (B3-2).
2. **Höhengrenze:** Die sichtbare Höhe ist höchstens die Höhengrenze (B2-7).
3. **Keine Überschneidung:** Das Rechteck überschneidet kein anderes Objekt auf demselben Brett, auch nicht nachdem die Nachbarn ausgewichen sind (REQ-135). Die Prüfung arbeitet mit 2D-Rechtecken (B3-4); Berühren ist erlaubt.
- Die Regeln gelten für jedes Ablegen und jede Änderung im Editor-Modus: Ziehen (REQ-135), automatisches Platzieren und Ziehen aus der Bücherauswahl (REQ-137), Lagewechsel (REQ-138).

**Hinweistexte (wörtlich nach B4-8, soweit in Teil A vorkommend)**
- Das System muss bei einem nicht möglichen Platz genau einen Hinweis kurz einblenden (**Auslegung**: etwa 2 s, wie REQ-119). Verletzt ein Platz mehrere Regeln, gilt die Reihenfolge der Tabelle (**Auslegung**, wie im Prototyp).

| Reihenfolge | Fall | Text |
|---|---|---|
| 1 | Über den Rand | Das Buch passt hier nicht aufs Brett |
| 2 | Fach zu niedrig | Regalabstand für dieses Buch zu gering |
| 3 | Kein Platz | Auf diesem Brett ist nicht genug Platz |

- Weitere Hinweise aus B4-8, die in Teil A vorkommen, stehen in ihrem REQ: „Dieses Buch steht schon in dieser Bibliothek“ (REQ-137), „Kleiner geht nicht – das höchste Buch braucht den Platz“ (REQ-139), „Änderungen verwerfen?“ (REQ-134).
- Hinweise für Stapel und Auflage stehen in REQ-140 und REQ-141, für neue Maße in REQ-142, für fixierte Bücher in REQ-143, für gesperrte Bretter in REQ-144, zum Einräumen in REQ-145.

## Akzeptanzkriterien

<!-- Brettbreite in AK-1 bis AK-4: Bildschirmbreite 412 dp → 64,4 cm. Bücher mit Rücken vorn, Breite im Regal = Dicke. -->

### AK-1 Über den Rand
- **Gegeben** Brett 1 ist leer, „Alpha“ (Dicke 4,0 cm) ist gegriffen
- **Wenn** der Nutzer „Alpha“ mit seiner Mitte über 1,0 cm von Brett 1 zieht und loslässt
- **Dann** ist kein Rahmen zu sehen, es erscheint „Das Buch passt hier nicht aufs Brett“ und „Alpha“ kehrt an seinen Ausgangsplatz zurück
- **Und** mit der Mitte über 2,0 cm wird es bei 0,0–4,0 cm abgelegt

### AK-2 Höhengrenze bei 30 cm Brettabstand
- **Gegeben** Brettabstand 30 cm, „Hoch“ ist 27,5 cm hoch, „Genau“ ist 27,0 cm hoch
- **Wenn** der Nutzer beide nacheinander auf eine freie Stelle von Brett 1 zieht und loslässt
- **Dann** erscheint bei „Hoch“ „Regalabstand für dieses Buch zu gering“ und es kehrt zurück
- **Und** „Genau“ wird abgelegt

### AK-3 Luftspalt mindestens 1,5 cm
- **Gegeben** Brettabstand 12 cm, „Klein“ ist 10,5 cm hoch, „Kleinplus“ ist 10,6 cm hoch
- **Wenn** der Nutzer beide nacheinander auf eine freie Stelle von Brett 1 zieht
- **Dann** wird „Klein“ abgelegt und bei „Kleinplus“ erscheint „Regalabstand für dieses Buch zu gering“

### AK-4 Keine Überschneidung, Berühren erlaubt
- **Gegeben** auf Brett 1 stehen nur A (0,0–30,0) und B (34,4–64,4), C (Dicke 4,0 cm) ist gegriffen
- **Wenn** der Nutzer C mit seiner Mitte über 32,2 cm zieht und loslässt
- **Dann** steht C bei 30,2–34,2 cm, ohne A oder B zu überschneiden
- **Und** ein Buch mit Dicke 4,4 cm passt genau in die Lücke 30,0–34,4 (Berühren erlaubt), eines mit 4,5 cm bekommt keinen Rahmen und beim Loslassen „Auf diesem Brett ist nicht genug Platz“

### AK-5 Reihenfolge der Hinweise
- **Gegeben** Brettabstand 30 cm, „Riese“ ist 28,0 cm hoch
- **Wenn** der Nutzer „Riese“ so zieht, dass er links über das Brett ragt, und loslässt
- **Dann** erscheint nur „Das Buch passt hier nicht aufs Brett“

### AK-6 Zentrale Werte
- **Gegeben** die zentralen Werte
- **Wenn** sie ausgelesen werden
- **Dann** gilt Maßstab 5,9 dp/cm, Standard-Brettabstand 30 cm, Luftspalt-Anteil 10 % und Mindest-Luftspalt 1,5 cm
- **Und** die Höhengrenze ergibt für 30 / 20 / 15 / 12 cm Brettabstand 27,0 / 18,0 / 13,5 / 10,5 cm

## Abgrenzung (nicht Teil dieses REQ)

- 75 %-Auflage, Stapel, Überragen eines niedrigeren Nachbarn durch ein aufliegendes Buch (REQ-140, REQ-141), fixierte Bücher (REQ-143), gesperrte Bretter (REQ-144).
- Wie die Nachbarn ausweichen (REQ-135).

## Qualitätsanforderungen

- Die Platzregeln müssen als reine Logik ohne Oberfläche testbar sein (Konzept, Architektur-Leitplanken).

## Abhängigkeiten

- **REQ-131** (Maßstab, Lagen), **REQ-134, REQ-135, REQ-137, REQ-138, REQ-139.**

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-01 | Erstellt aus dem Konzept „Bibliothek“ (B2-1, B2-7, B2-8, B3-1, B3-2, B3-4, B4-8, Architektur-Leitplanken, Block 5 Teil A), das der CEO am 2026-12-01 blockweise entschieden hat. Beauftragt (wörtlich): „setze teil a bitte um“. Auslegungen markiert (Einblenddauer, Reihenfolge bei mehreren Verstößen). Status „Abgestimmt“ | Anforderungsmanager |
| 2026-12-01 | Anpassung für Teil B (Auftrag „starte mit teil B“): Rechteck auch auf einem aufliegenden Buch, Höhengrenze über die Oberkante (REQ-140); Verweise „kommt mit Teil B“ durch REQ-140 bis REQ-144 ersetzt. AKs unverändert. Status unverändert | Anforderungsmanager |
| 2026-12-02 | Anpassung für Teil C (CEO: „starte bitte mit Teil C“): Verweis auf den Hinweis zum Einräumen (REQ-145). AKs unverändert. Status unverändert | Anforderungsmanager |
