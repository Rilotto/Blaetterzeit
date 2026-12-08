---
id: REQ-150
titel: Bandnummer mit einer Nachkommastelle (Zwischenbände wie 3,5), Eingabe mit Komma oder Punkt, numerische Sortierung, Migration
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **Zwischenbände wie „3,5“ als Bandnummer eintragen**, damit **Novellen und Zwischenbände einer Saga an der richtigen Stelle stehen**.

Quelle: Nacharbeit 0.16.1, Punkt 5 (`sprints/sprint-16/nacharbeit-0.16.1.md`). CEO (2026-12-07): Zwischenbände sind möglich, z. B. 3,5. Beauftragt (wörtlich, 2026-12-07): „starte komplett mit der Umsetzung“.

## Anforderung (Satzschablone)

**Gültige Werte**
- Das System muss als Bandnummer eines Buches (REQ-112) eine Zahl ≥ 1 mit höchstens einer Nachkommastelle annehmen, z. B. „1“, „3,5“, „12,1“ (**Auslegung**: höchstens eine Nachkommastelle; Untergrenze 1 wie bisher).
- Das System muss bei der Eingabe Komma und Punkt als Dezimaltrennzeichen annehmen („3,5“ und „3.5“ sind gleich) (**Auslegung**).
- Werte mit mehr als einer Nachkommastelle, kleiner als 1 oder nicht numerisch sind ungültig. Das Blatt „Band“ hebt sie hervor wie bisher (REQ-112) und speichert nichts.

**Anzeige**
- Das System muss die Bandnummer überall mit Komma anzeigen, ganze Zahlen ohne „,0“: „3,5“, „4“ (nicht „4,0“) (**Auslegung**). Das gilt für die Zeile „Band“ (REQ-112), „Band <n> · <Saga>“ (REQ-099), das Feld „Band“ in Blatt und Listenübersicht (REQ-096, REQ-097) und den Manuellen Eintrag (REQ-060).
- Eine Eingabe „3,0“ wird als „3“ gespeichert und angezeigt (**Auslegung**).

**Sortierung**
- Überall, wo nach Bandnummer sortiert wird, muss das System numerisch sortieren: 3 < 3,5 < 4 < 10 (**Auslegung**). Das gilt für die Sortierung „nach Bänden“ (REQ-098), die Gruppierung „Sagas“ der Bücherauswahl (REQ-137) und „Nach Saga“/„Saga umgekehrt“ beim Einräumen (REQ-145).

**Übernahme aus Barcode-Scan und Online-Suche**
- Liefert ein Treffer (REQ-062, REQ-117) eine Bandangabe mit höchstens einer Nachkommastelle, z. B. „3.5“, übernimmt das System sie wie eine Eingabe. Andere Angaben, z. B. „II“ oder „3.25“, übernimmt es nicht (**Auslegung**, wie REQ-112).

**Speicherung und Migration**
- Das System muss die Bandnummer so speichern, dass eine Nachkommastelle exakt erhalten bleibt (das Feld `buch.bandnummer` ist heute ganzzahlig).
- Beim ersten Start nach dem Update muss das System die Speicherung in SQLite (APK) und IndexedDB (Web) umstellen, ohne Datenverlust: Alle vorhandenen ganzzahligen Bandnummern bleiben unverändert erhalten.

## Akzeptanzkriterien

### AK-1 Zwischenband mit Komma oder Punkt
- **Gegeben** ein Buch ohne Bandnummer, Reiter „Details“
- **Wenn** der Nutzer in der Zeile „Band“ „3,5“, im zweiten Durchlauf „3.5“ einträgt und „Sichern“ antippt
- **Dann** zeigt die Zeile „Band“ jeweils „3,5“, auch nach einem Neustart

### AK-2 Ganze Zahlen ohne „,0“
- **Gegeben** das Blatt „Band“ ist offen
- **Wenn** der Nutzer „4,0“ einträgt und sichert
- **Dann** zeigt die Zeile „Band“ „4“

### AK-3 Ungültige Werte
- **Gegeben** das Blatt „Band“ ist offen, das Buch hat Band 2
- **Wenn** der Nutzer „3,55“, „0,5“, „0“, „-1“ bzw. „abc“ einträgt und „Sichern“ antippt
- **Dann** ist das Feld hervorgehoben, das Blatt bleibt offen, der Band bleibt 2

### AK-4 Anzeige an allen Stellen
- **Gegeben** „Novelle“ ist in der Saga „The Empyrean“ und hat Band 1,5
- **Wenn** Buchdetails und Listenübersicht „Sagas“ angezeigt werden
- **Dann** steht unter dem Autor „Band 1,5 · The Empyrean“ und das Feld „Band“ zeigt „1,5“

### AK-5 Numerische Sortierung
- **Gegeben** in der Saga „The Empyrean“ stehen „B10“ (Band 10), „B4“ (Band 4), „B3h“ (Band 3,5) und „B3“ (Band 3)
- **Wenn** die Saga „nach Bänden“ sortiert (REQ-098), die Bücherauswahl mit „Sagas“ (REQ-137) und das Einräumen „Nach Saga“ (REQ-145) betrachtet werden
- **Dann** ist die Reihenfolge jeweils „B3“, „B3h“, „B4“, „B10“
- **Und** bei „Saga umgekehrt“ „B10“, „B4“, „B3h“, „B3“

### AK-6 Übernahme aus dem Barcode-Scan
- **Gegeben** ein Treffer liefert den Band „3.5“, ein zweiter den Band „3.25“
- **Wenn** der Nutzer den ersten bzw. zweiten Treffer übernimmt
- **Dann** zeigt die Zeile „Band“ im Manuellen Eintrag „3,5“ bzw. bleibt leer

### AK-7 Migration ohne Datenverlust
- **Gegeben** vor dem Update haben Buch A Band 3 und Buch B keinen Band, gespeichert in SQLite bzw. (zweiter Durchlauf) IndexedDB
- **Wenn** die App nach dem Update startet
- **Dann** hat A Band 3 und B keinen Band
- **Und** danach lässt sich für B „2,5“ speichern und ist nach einem Neustart vorhanden

## Abgrenzung (nicht Teil dieses REQ)

- Mehr als eine Nachkommastelle, Bandangaben mit Buchstaben oder römischen Ziffern.
- Bandnummern kleiner als 1, z. B. Band 0 oder 0,5 (**Auslegung**: Untergrenze bleibt 1).

## Qualitätsanforderungen

- Kein Datenverlust beim Update (AK-7, Update-Test der CI).

## Abhängigkeiten

- **REQ-112** (Bandnummer je Buch; angepasst), **REQ-056, REQ-060, REQ-062, REQ-096 bis REQ-099, REQ-117, REQ-137, REQ-145**, ADR-0002.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-07 | Erstellt aus Nacharbeit 0.16.1, Punkt 5. CEO (2026-12-07): Zwischenbände wie 3,5 möglich. Beauftragt (wörtlich): „starte komplett mit der Umsetzung“. Auslegungen markiert (eine Nachkommastelle, Komma oder Punkt, Anzeige mit Komma ohne „,0“, numerische Sortierung, Untergrenze 1, Übernahme aus Treffern). Status „Abgestimmt“ | Anforderungsmanager |
