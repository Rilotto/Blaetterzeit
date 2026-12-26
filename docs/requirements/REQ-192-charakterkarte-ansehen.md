---
id: REQ-192
titel: Charakterkarte ansehen – Inhalt, Lieblingsfigur, Bilder durchwischen und groß ansehen
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **eine Figur antippen und ihre Karte mit allen Angaben und Bildern sehen**, damit **ich beim Lesen schnell nachschlagen kann**.

Quelle: `sprints/sprint-18/plan-0.18.8.md`; Konzept vom CEO am 2026-12-26 bestätigt („Ja starte mit der Umsetzung“). „**Auslegung**“: Ergänzung des Anforderungsmanagers, vom CEO noch nicht gesehen.

CEO (wörtlich): „Ich möchte auch mehrere Bilder pro Charakter hinterlegen können. Wichtig ist mir hierbei, dass ich diese vergrößern und durchswipen kann.“ – „Nach unter scrollen bitte immer!“

Bilder: [Karte](referenzen/KONZEPT-018-8-2-uebersicht-und-karte.jpg), [Großansicht, rechts](referenzen/KONZEPT-018-8-4-aendern-und-bilder.jpg). Runde bzw. waagerecht gereihte Beziehungsbilder und das Umdrehen auf den Stil-Bildern gelten nicht.

## Anforderung (Satzschablone)

**Karte**
- Wenn der Nutzer eine Figur antippt, muss das System ihre Karte als Blatt von unten öffnen. In jedem Kartenstil (REQ-195) scrollt sie nach unten, es gibt kein Umdrehen.
- Der Kopf muss Herz, Stift und „✕“ zeigen. Der Stift öffnet „Figur ändern“ (REQ-191), nach „Sichern“ zeigt die Karte den neuen Stand.
- Die Karte darf nur Ausgefülltes zeigen, leere Abschnitte und Felder entfallen samt Überschrift: Bilder, Name, Beinamen, Rolle, Steckbrief mit Erstem Auftreten und Status, Eigenschaften, Beziehungen, Szenen, Orte, Zitate, Mein Eindruck, Wunschbesetzung.
- Beziehungen müssen als Liste untereinander stehen, je mit Bild 2:3 im abgerundeten Rechteck (Inhalt: REQ-193).
- Es gilt der Spoilerschutz (REQ-190) für das Buch, aus dem heraus die Karte geöffnet wurde.

**Lieblingsfigur**
- Antippen des Herzens muss die Figur sofort und dauerhaft als Lieblingsfigur markieren bzw. die Markierung aufheben, für alle Bände. Lieblingsfiguren tragen in der Übersicht ein Herz.

**Bilder**
- Mehrere Bilder müssen sich auf der Karte durchwischen lassen, mit Seitenanzeige und dem Hauptfoto zuerst. Bei einem Bild entfällt die Seitenanzeige (**Auslegung**).
- Antippen eines Bildes muss die Großansicht öffnen: dunkler Grund, ganzes Bild, Name der Figur, „✕“, Wischen zwischen den Bildern, „1 von 4“, Zoom mit zwei Fingern und Doppeltipp.
- „✕“ und Android-Zurück müssen nur die Großansicht schließen, die Karte bleibt offen.

**Verweise**
- Antippen einer verknüpften Figur, eines Ortes oder einer Szene muss deren Karte öffnen. Android-Zurück führt zur vorigen Karte, von der ersten in die Übersicht. „✕“ schließt alle Karten (**Auslegung**).

## Akzeptanzkriterien

### AK-1 Karte öffnen
- **Gegeben** die Übersicht mit „Mira“
- **Wenn** der Nutzer sie antippt
- **Dann** öffnet sich von unten ihre Karte mit Herz, Stift und „✕“ und lässt sich nach unten scrollen

### AK-2 Nur Ausgefülltes
- **Gegeben** „Mira“ nur mit Name, Alter „21“ und Erstem Auftreten Band 1
- **Wenn** die Karte betrachtet wird
- **Dann** zeigt sie Name, „Alter 21“ und „Erstes Auftreten Band 1“
- **Und** es gibt weder „Status“ noch „Eigenschaften“, „Beziehungen“, „Szenen“, „Orte“, „Zitate“, „Mein Eindruck“ oder „Wunschbesetzung“

### AK-3 Vollständige Karte
- **Gegeben** eine Figur, bei der alles ausgefüllt ist
- **Wenn** die Karte betrachtet wird
- **Dann** erscheinen alle Angaben aus der Anforderung, ungekürzt

### AK-4 Lieblingsfigur
- **Gegeben** „Mira“ ist keine Lieblingsfigur
- **Wenn** der Nutzer auf ihrer Karte das Herz antippt
- **Dann** ist es ohne „Sichern“ gefüllt, „Mira“ steht in der Übersicht aller Bände vorn und trägt ein Herz, auch nach einem Neustart
- **Und** erneutes Antippen hebt das auf

### AK-5 Bilder durchwischen
- **Gegeben** „Mira“ mit vier Bildern
- **Wenn** der Nutzer auf der Karte nach links wischt
- **Dann** wechselt das Hauptfoto zum zweiten Bild, und die Seitenanzeige zeigt die zweite von vier Stellen

### AK-6 Großansicht
- **Gegeben** auf der Karte ist das zweite von vier Bildern sichtbar
- **Wenn** der Nutzer es antippt und dann nach links wischt
- **Dann** zeigt die Großansicht zuerst das ganze zweite Bild (nicht den Ausschnitt) mit „2 von 4“, danach das dritte mit „3 von 4“

### AK-7 Zoom
- **Gegeben** die Großansicht
- **Wenn** der Nutzer doppelt tippt bzw. zwei Finger spreizt
- **Dann** ist das Bild vergrößert und verschiebbar, erneuter Doppeltipp zeigt es wieder ganz

### AK-8 Großansicht schließen
- **Gegeben** die Großansicht über der Karte
- **Wenn** der Nutzer „✕“ antippt bzw. Android-Zurück betätigt
- **Dann** ist wieder die Karte zu sehen

### AK-9 Verweise und Zurück
- **Gegeben** die Karte von „Mira“ mit einer Beziehung zu „Ruben“, der an einem Ort „Rabenturm“ vorkommt
- **Wenn** der Nutzer „Ruben“ und dort „Rabenturm“ antippt und danach zweimal Android-Zurück betätigt
- **Dann** erscheinen nacheinander „Ruben“, „Rabenturm“, „Ruben“, „Mira“

### AK-10 Spoilerschutz auf der Karte
- **Gegeben** „Mira“ mit Status „lebt“ (Band 1) und „verschollen“ (Band 2), einer Szene und einem Zitat aus Band 2
- **Wenn** die Karte aus Band 1 bzw. Band 2 geöffnet wird
- **Dann** zeigt sie „lebt“ ohne Szene und Zitat bzw. „verschollen“ mit Szene und Zitat

## Abgrenzung (nicht Teil dieses REQ)

- Aussehen der drei Stile (REQ-195), Goldschimmer (REQ-196), Umdrehen der Karte, Bildunterschriften, Teilen der Karte.

## Qualitätsanforderungen

- Wischen und Zoom ruckelfrei; bei „Bewegungen reduzieren“ ohne Animation.
- Tippflächen mindestens 44 px (REQ-065).

## Abhängigkeiten

- **REQ-190, REQ-191, REQ-193, REQ-194, REQ-195, REQ-196, REQ-197**.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-26 | Erstellt aus dem vom CEO bestätigten Plan 0.18.8 („Ja starte mit der Umsetzung“). Auslegungen markiert. Status „In Umsetzung“ (Festlegung Scrum Master) | Anforderungsmanager |
