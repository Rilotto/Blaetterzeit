---
id: REQ-140
titel: Regal – Stapel: Bücher aufeinander ablegen, 75-%-Auflage, Einfügen mit Einfügelinie, Nachrutschen, Überragen
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **Bücher im Regal aufeinanderlegen und stapeln wie in einem echten Regal**, damit **ich mein Regal abwechslungsreich gestalten kann und es trotzdem glaubwürdig bleibt**.

Quelle: Konzept „Bibliothek“ (Projekt-Dokument `claude/konzept-bibliothek.md`), vom CEO am 2026-12-01 blockweise entschieden, Abschnitte B2-5, B2-6, B3-3, B3-5, B4-3, B4-8, Block 5 Teil B; Sprintplan Sprint 16 Teil B, Punkt 1. Beauftragt (wörtlich): „starte mit teil B“.

## Begriffe

- **Aufliegen:** Ein Buch liegt auf genau einem anderen Buch auf, wenn seine Unterkante auf dessen Oberkante liegt (gespeichert als „liegt auf“, REQ-132). Ein Buch liegt nie auf zwei Büchern zugleich (**Auslegung**).
- **Stapel:** ein Objekt, das direkt auf dem Brett steht oder liegt, zusammen mit allen Büchern, die (auch mittelbar) darauf aufliegen, sofern es mindestens zwei Bücher sind.
- **Stapelziel:** ein Stapel oder ein einzelnes liegendes Buch auf dem Brett.
- **Oberkante:** Höhe der Oberseite eines Buches über seinem Brett.
- **Fuge:** Unterkante eines Buches in einem Stapelziel, also auch die unterste am Brett.
- **Auflage:** Anteil der sichtbaren Breite eines aufliegenden Buches, der waagerecht über dem Buch darunter liegt.

## Anforderung (Satzschablone)

**Grundregeln (ergänzen die Platzregeln aus REQ-136)**
- Das System muss Bücher in jeder Lage (REQ-131) aufeinander ablegen können. Aufliegende Bücher liegen lückenlos auf dem Buch darunter. Auch ein stehendes Buch darf auf einem Stapel stehen, wenn die Höhe reicht.
- **Auflage:** Ein aufliegendes Buch muss zu mindestens 75 % seiner sichtbaren Breite auf dem Buch darunter aufliegen. Ein größeres Buch darf auf einem kleineren liegen, wenn diese Regel erfüllt ist. Der Wert 75 % ist zentral definiert.
- **Höhengrenze:** Die Oberkante jedes Buches eines Stapels darf höchstens die Höhengrenze (REQ-136) erreichen (**Auslegung**: gilt für den ganzen Stapel wie für ein einzelnes Buch).
- **Überragen:** Ein aufliegendes Buch darf waagerecht über ein niedrigeres Nachbarobjekt ragen, wenn sich ihre Rechtecke nicht überschneiden (2D-Prüfung, REQ-136). Es darf nicht über den Brettrand ragen.

**Ziel beim Ziehen bestimmen**
Den Zielpunkt bestimmt REQ-135 (64 dp oberhalb des Fingers). Für ein Zielbrett gilt der Reihe nach (**Auslegung**, damit das Ziehen über stehenden Büchern wie in Teil A Ausweichen bedeutet):
1. **Oben drauf:** Liegt der Zielpunkt waagerecht über dem obersten Buch eines Stapelziels, ist dieses oberste Buch liegend und liegt der Zielpunkt auf Höhe dessen Oberkante oder darüber, dann ist der Zielplatz lückenlos auf diesem Buch, waagerecht mittig unter dem Zielpunkt. Das System zeigt dort den Zielrahmen (REQ-135).
2. **Einfügen:** Liegt der Zielpunkt waagerecht über einem Stapelziel und unterhalb dessen höchster Oberkante, dann wird das Buch an der Fuge eingefügt, die dem Zielpunkt senkrecht am nächsten liegt. Waagerecht liegt es mittig unter dem Zielpunkt. Statt des Zielrahmens zeigt das System an dieser Fuge eine gestrichelte Einfügelinie (**Auslegung**).
3. **Sonst** gilt REQ-135: Zielplatz unten auf dem Brett, Nachbarn weichen aus. Stapel weichen dabei als Einheit aus (REQ-141).
- In den Fällen 1 und 2 weichen keine Nachbarn aus (**Auslegung**).
- Beim Einfügen rücken alle Bücher über der Fuge um die sichtbare Höhe des eingefügten Buches nach oben und behalten ihre waagerechte Position.
- Ein Platz nach Fall 1 oder 2 ist nur möglich, wenn danach für **alle** betroffenen Bücher die Platzregeln (REQ-136) und die Grundregeln oben erfüllt sind. Sonst zeigt das System weder Rahmen noch Einfügelinie. Beim Loslassen erscheint der passende Hinweis und das Buch kehrt zurück wie in REQ-135.
- Ein ganzer Stapel wird nur auf dem Brett abgelegt, nicht auf einem anderen Stapel (REQ-141, **Auslegung**).

**Nachrutschen**
- Verlässt ein Buch einen Stapel, müssen alle Bücher darüber lückenlos nachrutschen. Das gilt beim Greifen (schon während des Ziehens, **Auslegung**), bei „Aus der Bibliothek entfernen“ (REQ-138) und beim Entfernen aus der Liste. Das unterste der nachrutschenden Bücher liegt danach auf dem Buch, auf dem das entfernte Buch lag, bzw. auf dem Brett.
- Liegt ein Buch danach zu weniger als 75 % auf, muss es waagerecht in Richtung der Mitte des Buches darunter rutschen, bis es genau 75 % aufliegt. Bücher, die auf ihm liegen, rutschen mit (**Auslegung**).
- Ist das nicht möglich, weil das Buch darunter schmaler als 75 % der Breite ist oder weil Brettrand bzw. ein Nachbarobjekt im Weg ist, wird die Aktion nicht ausgeführt. Das System zeigt dann „Das Buch liegt hier nicht sicher auf“ (**Auslegung**). Beim Greifen wird das Buch nicht gegriffen.
- Kehrt ein gegriffenes Buch an seinen Ausgangsplatz zurück, stehen alle Bücher des Stapels wieder wie vorher (wie REQ-135).

**Lagewechsel im Stapel**
- Wechselt ein Buch, auf dem etwas liegt, die Lage (REQ-138), gilt die Stapelregel: Seine Unterkante und seine linke Kante bleiben. Die Bücher darüber liegen danach lückenlos auf seiner neuen Oberkante und rutschen bei weniger als 75 % Auflage wie oben seitlich nach. Ist das nicht möglich, zeigt das System „Das Buch liegt hier nicht sicher auf“ und das Buch behält seine Lage.

**Hinweise (Reihenfolge, erweitert die Tabelle aus REQ-136)**

| Reihenfolge | Fall | Text |
|---|---|---|
| 1 | Über den Rand | Das Buch passt hier nicht aufs Brett |
| 2 | Fach zu niedrig (auch Oberkante im Stapel) | Regalabstand für dieses Buch zu gering |
| 3 | Auflage unter 75 % | Das Buch liegt hier nicht sicher auf |
| 4 | Kein Platz | Auf diesem Brett ist nicht genug Platz |

- Die Einordnung von „Das Buch liegt hier nicht sicher auf“ an Stelle 3 ist eine **Auslegung**.

**Speichern**
- Stapel sind Teil des Entwurfs und werden mit „Fertig“ gespeichert (REQ-134), je Buch mit Brett, waagerechter Position, Lage und „liegt auf“ (REQ-132).
- Der Mindestwert des Brettabstands (REQ-139) richtet sich nach der höchsten Oberkante aller ausgestellten Bücher, bei Stapeln also nach dem obersten Buch.

## Akzeptanzkriterien

<!-- Brettbreite 64,4 cm, Brettabstand 30 cm (Höhengrenze 27,0 cm). Maße B × H × D in cm. Liegend: sichtbare Breite = Höhe, sichtbare Höhe = Dicke. „Zielpunkt bei x cm, h cm über Brett n“: Zielpunkt im Fach von Brett n, waagerecht bei x, h cm über der Brettoberseite. Positionen waagerecht in cm vom linken Brettende, senkrecht als Unterkante–Oberkante über dem Brett. -->

### AK-1 Oben drauf ablegen, lückenlos
- **Gegeben** auf Brett 1 liegt nur „A“ (15,0 × 22,0 × 3,0) bei 10,0–32,0, „D“ (14,0 × 20,0 × 2,0) liegt auf Brett 2 und ist gegriffen
- **Wenn** der Nutzer den Zielpunkt bei 21,0 cm, 5,0 cm über Brett 1 hält
- **Dann** zeigt der Zielrahmen 11,0–31,0 cm, senkrecht 3,0–5,0 cm
- **Und** nach dem Loslassen liegt „D“ dort auf „A“, nach „Fertig“ auch nach einem Neustart

### AK-2 Stehendes Buch obenauf, Höhengrenze für den Stapel
- **Gegeben** „A“ wie in AK-1, „E“ (12,0 × 20,0 × 3,0) mit Rücken vorn ist gegriffen
- **Wenn** der Nutzer den Zielpunkt bei 21,0 cm, 10,0 cm über Brett 1 hält und loslässt
- **Dann** steht „E“ mit Rücken vorn bei 19,5–22,5 cm auf „A“, senkrecht 3,0–23,0 cm
- **Und** ein Buch „F“ (12,0 × 25,0 × 3,0) mit Rücken vorn bekommt dort keinen Rahmen, beim Loslassen erscheint „Regalabstand für dieses Buch zu gering“ und „F“ kehrt zurück

### AK-3 Auflage mindestens 75 %
- **Gegeben** auf Brett 1 liegt nur „K“ (10,0 × 15,0 × 3,0) bei 10,0–25,0
- **Wenn** der Nutzer „G“ (14,0 × 22,0 × 2,0, liegend) mit dem Zielpunkt bei 17,5 cm, 5,0 cm über Brett 1 loslässt
- **Dann** war kein Rahmen zu sehen, es erscheint „Das Buch liegt hier nicht sicher auf“ und „G“ kehrt zurück
- **Und** „H“ (13,0 × 20,0 × 2,0, liegend) wird an derselben Stelle bei 7,5–27,5 cm auf „K“ abgelegt (genau 75 %)

### AK-4 Einfügen mit Einfügelinie
- **Gegeben** auf Brett 1 liegt „A“ (15,0 × 22,0 × 3,0) bei 10,0–32,0, darauf „B“ (15,0 × 20,0 × 2,0) bei 11,0–31,0; „D“ (13,0 × 18,0 × 2,0, liegend) ist gegriffen
- **Wenn** der Nutzer den Zielpunkt bei 21,0 cm, 3,2 cm über Brett 1 hält
- **Dann** zeigt eine gestrichelte Einfügelinie die Fuge zwischen „A“ und „B“, es gibt keinen Zielrahmen und kein Buch weicht aus
- **Und** nach dem Loslassen liegt „D“ bei 12,0–30,0 cm, senkrecht 3,0–5,0, und „B“ bei 11,0–31,0 cm, senkrecht 5,0–7,0, auf „D“
- **Und** mit dem Zielpunkt 1,0 cm über Brett 1 liegt „D“ nach dem Loslassen direkt auf dem Brett (0,0–2,0), „A“ bei 2,0–5,0 und „B“ bei 5,0–7,0

### AK-5 Einfügen nicht möglich
- **Gegeben** der Stapel aus „A“ und „B“ aus AK-4, „D2“ (10,0 × 14,0 × 2,0, liegend) ist gegriffen
- **Wenn** der Nutzer den Zielpunkt bei 21,0 cm, 3,2 cm über Brett 1 hält und loslässt
- **Dann** war keine Einfügelinie zu sehen, es erscheint „Das Buch liegt hier nicht sicher auf“ (B läge nur zu 70 % auf)
- **Und** „D2“ kehrt zurück, „A“ und „B“ liegen unverändert

### AK-6 Nachrutschen beim Herausnehmen
- **Gegeben** auf Brett 1 liegt „K“ (10,0 × 15,0 × 3,0) bei 10,0–25,0, darauf „B“ (15,0 × 20,0 × 2,0) bei 10,0–30,0, darauf „C“ (12,0 × 16,0 × 2,0) bei 14,0–30,0
- **Wenn** der Nutzer „B“ auswählt, greift und auf eine freie Stelle von Brett 2 zieht
- **Dann** liegt „C“ schon während des Ziehens auf „K“ bei 13,0–29,0 cm, senkrecht 3,0–5,0
- **Und** nach dem Loslassen bleibt es dort
- **Und** lässt der Nutzer „B“ stattdessen ohne Rahmen los, liegen „B“ und „C“ wieder wie vorher

### AK-7 Überragen eines niedrigeren Nachbarn
- **Gegeben** auf Brett 1 liegen „A“ (15,0 × 22,0 × 3,0) bei 10,0–32,0 und „N“ (10,0 × 12,0 × 2,0) bei 32,0–44,0
- **Wenn** der Nutzer „B“ (15,0 × 20,0 × 2,0, liegend) mit dem Zielpunkt bei 27,0 cm, 5,0 cm über Brett 1 loslässt
- **Dann** liegt „B“ bei 17,0–37,0 cm auf „A“ und ragt über „N“; „N“ ist nicht ausgewichen
- **Und** ist „N“ stattdessen 4,0 cm dick, gibt es keinen Rahmen und beim Loslassen erscheint „Auf diesem Brett ist nicht genug Platz“

### AK-8 Lagewechsel eines Buches, auf dem etwas liegt
- **Gegeben** auf Brett 1 liegt „A“ (15,0 × 22,0 × 3,0) bei 10,0–32,0, darauf „B“ (15,0 × 20,0 × 2,0) bei 11,0–31,0
- **Wenn** der Nutzer „A“ auswählt und „Cover vorn“ wählt
- **Dann** steht „A“ bei 10,0–25,0 cm, senkrecht 0,0–22,0, und „B“ liegt bei 10,0–30,0 cm, senkrecht 22,0–24,0, auf „A“
- **Und** wählt er für „A“ stattdessen „Rücken vorn“, erscheint „Das Buch liegt hier nicht sicher auf“ und „A“ bleibt liegend

### AK-9 Mindestwert des Brettabstands mit Stapel
- **Gegeben** der Stapel aus AK-8 nach „Cover vorn“ (Oberkante 24,0 cm) ist das höchste ausgestellte Objekt
- **Wenn** der Nutzer im Werkzeug „Bretter“ den Regler so weit wie möglich nach unten zieht
- **Dann** stoppt er bei 27,0 cm und es erscheint „Kleiner geht nicht – das höchste Buch braucht den Platz“

## Abgrenzung (nicht Teil dieses REQ)

- „Buch | Stapel“, ↑ ↓ im Stapel, Ausweichen als Einheit (REQ-141).
- Fixierte Bücher im Stapel (REQ-143), gesperrte Bretter (REQ-144).
- Maße ändern im Stapel (REQ-142).

## Qualitätsanforderungen

- Zielbestimmung, Auflage-Prüfung und Nachrutschen müssen als reine Logik ohne Oberfläche testbar sein (Konzept, Architektur-Leitplanken).

## Abhängigkeiten

- **REQ-135** (Zielpunkt, Zielrahmen, Rückkehr), **REQ-136** (Platzregeln, Hinweise), **REQ-138** (Lagewechsel, Entfernen), **REQ-139** (Mindestwert), **REQ-132** (Feld „liegt auf“), **REQ-134** (Entwurf).
- **REQ-141, REQ-142, REQ-143, REQ-144.**

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-01 | Erstellt aus dem Konzept „Bibliothek“ (B2-5, B2-6, B3-3, B3-5, B4-3, B4-8, Block 5 Teil B), das der CEO am 2026-12-01 blockweise abgestimmt hat. Beauftragt (wörtlich): „starte mit teil B“. Auslegungen markiert (ein Buch liegt auf genau einem, Höhengrenze für den Stapel, Zielbestimmung oben drauf/Einfügen/sonst Ausweichen, „oben drauf“ nur auf liegende Bücher, keine Ausweichbewegung beim Stapeln, Einfügelinie statt Rahmen, Nachrutschen schon beim Greifen, Mitrutschen darüberliegender Bücher, Abbruch mit Hinweis, Hinweisreihenfolge, Stapel nicht auf Stapel). Status „Abgestimmt“ | Anforderungsmanager |
