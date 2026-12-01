---
id: REQ-135
titel: Editor-Modus – Buch auswählen, greifen und frei ziehen (Zielrahmen, Ausweichen der Nachbarn, Brettwechsel, Auto-Scroll)
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **ein Buch im Regal greifen und an eine beliebige Stelle ziehen, wobei die Nachbarn Platz machen**, damit **ich mein Regal so anordnen kann, wie ich es möchte**.

Quelle: Konzept „Bibliothek“ (Projekt-Dokument `claude/konzept-bibliothek.md`), vom CEO am 2026-12-01 blockweise entschieden, Abschnitte „Vision des CEO“ (gestrichelter Rahmen versetzt zum Finger), B2-1, B2-2, B3-1, B4-2, Block 5 Teil A; Sprintplan Teil A, Punkt 3. Beauftragt (wörtlich): „setze teil a bitte um“.

## Anforderung (Satzschablone)

**Auswählen**
- Wenn der Nutzer im Editor-Modus mit aktiver Hand ein ausgestelltes Buch antippt, muss das System es auswählen: Es wird sichtbar hervorgehoben und die Bearbeitungsleiste öffnet sich (REQ-138).
- Antippen eines anderen Buches wählt dieses aus. Antippen einer freien Stelle des Regals hebt die Auswahl auf (**Auslegung**).
- Es ist höchstens ein Buch ausgewählt.

**Greifen**
- Wenn der Nutzer ein bereits ausgewähltes Buch erneut antippt und gedrückt hält, muss das System es greifen. Die Haltedauer ist zentral definiert (**Auslegung**: Standardwert 0,4 s wie im Prototyp, kein AK).
- Gedrückthalten eines nicht ausgewählten Buches greift es nicht; das Regal lässt sich dann wie gewohnt scrollen (**Auslegung**).
- Das gegriffene Buch liegt mittig unter dem Finger und folgt ihm. Es behält dabei seine Lage.

**Zielpunkt, Zielplatz und Zielrahmen**
- Den Zielplatz bestimmt der **Zielpunkt**: ein Punkt senkrecht oberhalb des Fingers im Abstand des zentral definierten Zielpunkt-Versatzes (**Auslegung** aus Konzept „versetzt zu meinem Finger“ und Prototyp: Standardwert 64 dp).
- Zielbrett ist das Brett, in dessen Fach (Bereich zwischen diesem Brett und dem darüberliegenden) der Zielpunkt liegt (**Auslegung**). Ziehen über alle Bretter ist möglich.
- Der Zielplatz liegt unten bündig auf dem Zielbrett, waagerecht mittig unter dem Zielpunkt, also auf Höhe der Mitte des gegriffenen Buches (**Auslegung**). Die waagerechte Position ist frei wählbar; Lücken sind erlaubt, es gibt keinen Pflichtabstand (B2-1, B2-2).
- Ist der Zielplatz nach den Platzregeln (REQ-136) möglich, muss das System dort einen gestrichelten Rahmen in der Größe des Buches zeigen. Weil der Zielpunkt oberhalb des Fingers liegt, erscheint der Rahmen nach oben versetzt zum Finger. Liegt der Zielpunkt im Fach über dem Finger, ragt der Rahmen oben über das gegriffene Buch hinaus und bleibt sichtbar. Liegen Zielpunkt und Finger im selben Fach oder ist das Buch hoch, kann der Rahmen teilweise verdeckt sein.
- Ist der Zielplatz nicht möglich, zeigt das System keinen Rahmen.
- Liegt der Zielpunkt über dem Kopf, dem Header-Brett oder dem ausgegrauten „+“-Brett (REQ-139), gibt es keinen Zielplatz (**Auslegung**).

**Ausweichen**
- Überschneidet der Zielplatz Nachbarbücher auf dem Zielbrett, müssen diese schon während des Ziehens ausweichen, sodass der Zielplatz frei wird:
  - Ein Nachbar, dessen Mitte links von der Mitte des Zielplatzes liegt, rückt nach links, sonst nach rechts (**Auslegung**).
  - Er rückt gerade so weit, dass er bündig neben dem Zielplatz steht. Stößt er dabei an das nächste Buch, rückt dieses mit (Kette), notfalls bis zum Brettende.
- Reicht der Platz bis zum Brettende auf dieser Seite nicht, ist der Zielplatz nicht möglich: kein Rahmen, kein Ausweichen.
- Verlässt das gegriffene Buch einen Zielplatz, kehren die ausgewichenen Nachbarn an ihre vorherige Position zurück (**Auslegung**).

**Loslassen**
- Mit Rahmen: Das Buch wird am Zielplatz abgelegt, die ausgewichenen Nachbarn bleiben an ihrer neuen Position. Das Buch bleibt ausgewählt (**Auslegung**).
- Ohne Rahmen: Das System zeigt den passenden Hinweis aus REQ-136, und das Buch kehrt an seinen Ausgangsplatz zurück. Alle Nachbarn stehen wie vor dem Greifen. Ohne Zielplatz (über Kopf, Header-Brett, „+“-Brett) kehrt es ohne Hinweis zurück (**Auslegung**).

**Auto-Scroll**
- Befindet sich der Finger beim Ziehen nahe am oberen oder unteren Rand des Regalbereichs, muss das Regal in diese Richtung scrollen, solange der Finger dort bleibt und weitere Bretter folgen. Die Randzone ist zentral definiert (**Auslegung**: Standardwert 48 dp, kein AK).

## Akzeptanzkriterien

<!-- Positionen in cm vom linken Brettende, Bücher mit Rücken vorn, Breite im Regal = Dicke. „Mitte über x cm von Brett n ziehen“ heißt: Der Zielpunkt (64 dp oberhalb des Fingers) liegt im Fach von Brett n waagerecht bei x cm. -->

<!-- Hinweis Auslegung: Der Zielpunkt-Versatz ist zentral definiert; die AKs verwenden den Standardwert 64 dp. -->


### AK-1 Auswählen und Auswahl aufheben
- **Gegeben** der Editor-Modus mit aktiver Hand, „Alpha“ und „Beta“ sind ausgestellt
- **Wenn** der Nutzer „Alpha“ antippt
- **Dann** ist „Alpha“ hervorgehoben und die Bearbeitungsleiste ist offen
- **Und wenn** er „Beta“ antippt, ist nur noch „Beta“ hervorgehoben
- **Und wenn** er eine freie Stelle des Regals antippt, ist kein Buch mehr hervorgehoben

### AK-2 Nur ein ausgewähltes Buch lässt sich greifen
- **Gegeben** „Alpha“ ist nicht ausgewählt
- **Wenn** der Nutzer „Alpha“ gedrückt hält und den Finger bewegt
- **Dann** wird „Alpha“ nicht gegriffen und bleibt an seinem Platz
- **Und wenn** „Alpha“ ausgewählt ist und der Nutzer es erneut antippt und hält, liegt „Alpha“ unter dem Finger und folgt ihm

### AK-3 Zielrahmen am Zielpunkt oberhalb des Fingers, freie Position
- **Gegeben** Brett 1 und Brett 2 sind leer, „Alpha“ (Dicke 3,0 cm) ist gegriffen
- **Wenn** der Nutzer den Finger waagerecht bei 20,0 cm so im Fach von Brett 2 hält, dass der Punkt 64 dp oberhalb des Fingers im Fach von Brett 1 liegt
- **Dann** liegt „Alpha“ mittig unter dem Finger
- **Und** der gestrichelte Rahmen steht von 18,5 bis 21,5 cm unten bündig auf Brett 1, nicht auf Brett 2
- **Und wenn** der Nutzer den Finger so weit senkt, dass auch der Punkt 64 dp oberhalb des Fingers im Fach von Brett 2 liegt, steht der Rahmen bei 18,5 bis 21,5 cm auf Brett 2
- **Und** nach dem Loslassen steht „Alpha“ von 18,5 bis 21,5 cm unten bündig auf Brett 2, links davon ist eine Lücke

### AK-4 Nachbarn weichen als Kette aus
- **Gegeben** auf Brett 1 stehen A (10,0–13,0), B (13,0–16,0) und C (16,0–19,0), D (Dicke 4,0 cm) ist gegriffen
- **Wenn** der Nutzer D mit seiner Mitte über 16,0 cm von Brett 1 zieht
- **Dann** stehen während des Ziehens A bei 8,0–11,0, B bei 11,0–14,0, der Rahmen bei 14,0–18,0 und C bei 18,0–21,0
- **Und** nach dem Loslassen stehen A, B, D und C genau dort

### AK-5 Nachbarn kehren zurück, wenn der Zielplatz wechselt
- **Gegeben** die Lage aus AK-4 während des Ziehens
- **Wenn** der Nutzer D weiter auf eine freie Stelle bei 40,0 cm zieht
- **Dann** stehen A, B und C wieder bei 10,0–13,0, 13,0–16,0 und 16,0–19,0

### AK-6 Kein Platz: kein Rahmen, Hinweis, Rückkehr
- **Gegeben** auf Brett 1 ist insgesamt nur noch 2,0 cm frei, D (Dicke 4,0 cm) steht auf Brett 2 und ist gegriffen
- **Wenn** der Nutzer D über die Mitte von Brett 1 zieht und loslässt
- **Dann** ist dort kein Rahmen zu sehen und kein Buch auf Brett 1 hat sich bewegt
- **Und** nach dem Loslassen erscheint „Auf diesem Brett ist nicht genug Platz“, D steht wieder an seinem Ausgangsplatz auf Brett 2

### AK-7 Brettwechsel und Auto-Scroll
- **Gegeben** eine Bibliothek mit sechs Brettern, sichtbar sind Brett 1 bis 3, „Alpha“ auf Brett 1 ist gegriffen
- **Wenn** der Nutzer den Finger am unteren Rand des Regalbereichs hält
- **Dann** scrollt das Regal nach unten, bis Brett 6 sichtbar ist
- **Und** „Alpha“ lässt sich auf Brett 6 ablegen und steht dort nach „Fertig“ (REQ-134) dauerhaft

### AK-8 Loslassen ohne Zielplatz
- **Gegeben** „Alpha“ ist gegriffen
- **Wenn** der Nutzer es loslässt, während der Zielpunkt über dem Header-Brett liegt
- **Dann** steht „Alpha“ wieder an seinem Ausgangsplatz und es erscheint kein Hinweis

### AK-9 Lage bleibt beim Verschieben
- **Gegeben** „Alpha“ steht mit Cover vorn auf Brett 1
- **Wenn** der Nutzer es auf Brett 2 zieht und dort ablegt
- **Dann** steht „Alpha“ auf Brett 2 weiterhin mit Cover vorn

## Abgrenzung (nicht Teil dieses REQ)

- Stapel und Einfügelinie (REQ-140), „Buch | Stapel“ und Ausweichen als Einheit (REQ-141), fixierte Bücher (REQ-143) und gesperrte Bretter (REQ-144). Diese REQs ergänzen die Regeln hier.
- Ziehen aus der Bücherauswahl (REQ-137).
- Mehrfachauswahl (später).

## Qualitätsanforderungen

- Rahmen und Ausweichen müssen dem Finger ohne sichtbare Verzögerung folgen (Prüfung durch den CEO in der APK, kein AK).
- Die Logik für Zielplatz und Ausweichen muss als reine Logik ohne Oberfläche testbar sein (Konzept, Architektur-Leitplanken).

## Abhängigkeiten

- **REQ-136** (Platzregeln und Hinweise), **REQ-134** (Entwurf, „Fertig“), **REQ-138** (Bearbeitungsleiste), **REQ-139** („+“-Brett), **REQ-131** (Maßstab, Lagen).

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-01 | Erstellt aus dem Konzept „Bibliothek“ (Vision, B2-1, B2-2, B3-1, B4-2, Block 5 Teil A), das der CEO am 2026-12-01 blockweise entschieden hat. Beauftragt (wörtlich): „setze teil a bitte um“. Auslegungen markiert (Auswahl aufheben, Haltedauer, kein Greifen ohne Auswahl, Zielbrett und Zielplatz mittig, Ausweichrichtung nach Mitte, Rückkehr der Nachbarn, Buch bleibt ausgewählt, Rückkehr ohne Hinweis ohne Zielplatz, Randzone Auto-Scroll). Status „Abgestimmt“ | Anforderungsmanager |
| 2026-12-01 | Mini-Änderung (Testbefund F1: Rahmen bei Zielfach unter dem Finger nicht unverdeckt erfüllbar). **Auslegung** des Scrum Masters aus Konzept („gestrichelter Rahmen, versetzt zu meinem Finger“) und Prototyp: Buch mittig unter dem Finger; Zielbrett und waagerechte Position bestimmt der Zielpunkt 64 dp oberhalb des Fingers (zentral definiert); Rahmen dort. Abschnitt „Zielpunkt, Zielplatz und Zielrahmen“, Lesehinweis der AKs, AK-3 und AK-8 angepasst. Status unverändert | Anforderungsmanager |
| 2026-12-01 | Mini-Änderung: Satz „vom gegriffenen Buch nicht verdeckt“ erfüllbar gefasst (Rahmen ragt oben über das Buch hinaus, wenn der Zielpunkt im Fach über dem Finger liegt; sonst teilweise Verdeckung möglich). Status unverändert | Anforderungsmanager |
| 2026-12-01 | Anpassung für Teil B (Auftrag „starte mit teil B“): Abgrenzung „Teil B“ verweist jetzt auf REQ-140 bis REQ-144. AKs unverändert. Status unverändert | Anforderungsmanager |
