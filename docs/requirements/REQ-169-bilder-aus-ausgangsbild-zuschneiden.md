---
id: REQ-169
titel: Bilder nach Maßänderung aus dem Ausgangsbild neu zuschneiden
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **dass meine Buchbilder nach einer Maßänderung aus dem ursprünglichen Bild neu entstehen**, damit **nichts verzogen oder abgeschnitten bleibt**.

Quelle: `sprints/sprint-18/plan-0.18.2.md`; Inhalt und Konzept samt Auslegungen vom CEO am 2026-12-22 bestätigt („1. ja 2. ja“), Umsetzung beauftragt. Ändert REQ-115: Für Bilder mit Ausgangsbild geht beim Neuzuschnitt nichts mehr verloren.

## Anforderung (Satzschablone)

**Ausgangsbild speichern**
- Wenn für Cover, Buchrücken, Schnitt oder Rückseite ein Bild neu hinterlegt wird, muss das System zusätzlich das Ausgangsbild (Bild vor dem Zuschnitt) und die im Zuschnitt (REQ-017) gesetzten vier Eckpunkte dauerhaft speichern. Bei Online-Covern speichert es das Ausgangsbild ohne Eckpunkte.
- Das gilt auch für das Cover aus dem Blatt „Manueller Eintrag“ (**Auslegung**).
- Ausgangsbilder sind wie bisher auf 2000 px Kantenlänge begrenzt (**Auslegung**). Der höhere Speicherbedarf ist vom CEO akzeptiert.
- Wird ein Bild ersetzt oder entfernt oder das Buch gelöscht, muss das System auch das bisherige Ausgangsbild samt Eckpunkten entfernen (**Auslegung**).

**Neu zuschneiden**
- Wenn sich das maßgebliche Seitenverhältnis eines Bereichs durch Format, Maße oder Seitenzahl ändert (REQ-115; Rückseite wie Cover), muss das System das Bild neu aus dem Ausgangsbild erzeugen: mit Eckpunkten neu geradegezogen, ohne Eckpunkte mittig zugeschnitten. Ausgangsbild und Eckpunkte bleiben dabei unverändert.
- Das gilt auch, wenn die Maße in der Bibliothek geändert werden (Lineal, REQ-142) (**Auslegung**).
- Bilder ohne Ausgangsbild (vor 0.18.2 gespeichert) muss das System wie bisher mittig beschneiden (REQ-115).

## Akzeptanzkriterien

### AK-1 Mit Eckpunkten neu geradegezogen
- **Gegeben** ein Taschenbuch ohne Maße, dessen Cover aufgenommen und mit vier Eckpunkten zugeschnitten wurde
- **Wenn** der Nutzer das Format auf „Print · Kleinformat“ ändert und sichert
- **Dann** hat das Cover das Seitenverhältnis 10,5 : 14,8 und zeigt den gesamten Inhalt zwischen den vier Eckpunkten des Ausgangsbilds, geradegezogen und ohne abgeschnittene Ränder

### AK-2 Zurückändern stellt das Bild wieder her
- **Gegeben** das Buch aus AK-1 nach der Änderung, die App wurde neu gestartet
- **Wenn** der Nutzer wieder „Print · Taschenbuch“ wählt und sichert
- **Dann** hat das Cover wieder das Seitenverhältnis 12,0 : 19,0 und denselben Bildinhalt wie vor der ersten Änderung

### AK-3 Online-Cover mittig aus dem Ausgangsbild
- **Gegeben** ein Taschenbuch ohne Maße mit einem Online-Cover, Ausgangsbild 600 × 600 Pixel
- **Wenn** der Nutzer das Format auf „Print · Kleinformat“ ändert und sichert
- **Dann** ist das Cover der mittige Ausschnitt 10,5 : 14,8 des Ausgangsbilds in voller Höhe, also an den Seiten breiter als zuvor bei 12,0 : 19,0

### AK-4 Nur betroffene Bereiche
- **Gegeben** ein Buch mit Maßen 12 × 18 × 2 und neu hinterlegten Bildern in allen vier Bereichen
- **Wenn** der Nutzer die Dicke auf 4 ändert und sichert
- **Dann** sind Buchrücken und Schnitt im Seitenverhältnis 4 : 18 neu geradegezogen, Cover und Rückseite unverändert
- **Und** ändert er danach die Breite auf 14 und sichert, sind Cover und Rückseite im Seitenverhältnis 14 : 18 neu geradegezogen, Buchrücken und Schnitt unverändert

### AK-5 Bestehende Bilder ohne Ausgangsbild
- **Gegeben** ein vor 0.18.2 gespeichertes Cover
- **Wenn** die App auf 0.18.2 aktualisiert wird
- **Dann** ist das Cover unverändert vorhanden
- **Und** nach einer Maßänderung ist es wie bisher mittig beschnitten (REQ-115)
- **Und** nimmt der Nutzer es neu auf, gilt danach AK-1

### AK-6 Ausgangsbild wird mit entfernt
- **Gegeben** ein Buch mit neu hinterlegtem Coverbild
- **Wenn** der Nutzer das Foto entfernt, im zweiten Durchlauf das Buch löscht
- **Dann** sind auch Ausgangsbild und Eckpunkte nicht mehr gespeichert
- **Und** ersetzt er das Foto stattdessen, entsteht das Cover nach einer Maßänderung aus dem neuen Ausgangsbild

### AK-7 Maßänderung mit dem Lineal
- **Gegeben** ein Buch mit neu hinterlegtem Foto des Buchrückens im Editor der Bibliothek
- **Wenn** der Nutzer mit dem Lineal die Dicke ändert und „Sichern“ antippt
- **Dann** ist das Rückenfoto aus dem Ausgangsbild mit seinen Eckpunkten im neuen Seitenverhältnis geradegezogen

### AK-8 Cover aus „Manueller Eintrag“
- **Gegeben** im Blatt „Manueller Eintrag“ ist ein aufgenommenes Cover, im zweiten Durchlauf ein Online-Cover eingetragen
- **Wenn** der Nutzer das Format vor „Hinzufügen“ ändert, das Buch anlegt und das Format danach in den Buchdetails erneut ändert
- **Dann** entsteht das Cover beide Male neu aus dem Ausgangsbild (AK-1 bzw. AK-3)

### AK-9 Größe des Ausgangsbilds
- **Gegeben** ein Foto mit 4000 × 3000 Pixel
- **Wenn** es als Bild eines Bereichs hinterlegt wird
- **Dann** ist das gespeicherte Ausgangsbild 2000 × 1500 Pixel groß

## Abgrenzung (nicht Teil dieses REQ)

- Nachträgliches Verschieben der Eckpunkte eines gespeicherten Bildes.
- Wiederherstellen bereits verzogener oder beschnittener Bilder; der Nutzer nimmt sie einmal neu auf.
- Listenbilder (REQ-100).

## Qualitätsanforderungen

- Beim Update auf 0.18.2 gehen keine gespeicherten Bilder verloren (AK-5).

## Abhängigkeiten

- **REQ-115, REQ-017, REQ-019, REQ-073, REQ-127, REQ-142** (angepasst), **REQ-032, REQ-062, REQ-117, REQ-118** (Cover-Übernahme, unverändert), **REQ-168** (Rückseite), ADR-0002.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-22 | Erstellt aus den CEO-Entscheidungen vom 2026-12-22 (Plan 0.18.2), vom CEO bestätigt und beauftragt („1. ja 2. ja“). Auslegungen markiert. Priorität „Should“ (Festlegung Anforderungsmanager wie REQ-167). Status „Abgestimmt“ | Anforderungsmanager |
