---
id: REQ-145
titel: Editor-Modus – Werkzeug „Funkeln“: Bücher automatisch einräumen (Sortierung, „Dann nach …“, Bereich, fixierte Bücher und gesperrte Bretter bleiben)
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **meine Bücher mit einem Tipp nach einem Kriterium ins Regal einräumen lassen**, damit **ich nicht jedes Buch einzeln verschieben muss und mein Regal schnell geordnet ist**.

Quelle: Konzept „Bibliothek“ (Projekt-Dokument `claude/konzept-bibliothek.md`), vom CEO am 2026-12-01 blockweise abgestimmt, Abschnitte B4-10, B4-8; Sprintplan Sprint 16 Teil C, Punkt 1. Beauftragt (wörtlich): „starte bitte mit Teil C“ (2026-12-02).

## Anforderung (Satzschablone)

**Werkzeug „Funkeln“ (REQ-134)**
- Wenn der Nutzer im Editor-Modus das Werkzeug „Funkeln“ antippt, muss das System die Einräumen-Leiste zeigen mit:
  - der Hinweispille „Ein Tippen, und die Bücher finden ihren Platz“,
  - dem Bereich „Ganze Bibliothek“ oder „Ein Brett“; beim Öffnen ist „Ganze Bibliothek“ gewählt (**Auslegung**),
  - dem zweiten Kriterium „Dann nach …“ mit „Titel“, „Saga-Reihenfolge“ und „Höhe“; beim Öffnen ist „Titel“ gewählt (**Auslegung**),
  - den Sortierungen in dieser Reihenfolge: „Nach Farbe“, „Nach Höhe“, „Nach Genre“, „Nach Autor“, „Vorname“, „Nach Saga“, „Saga umgekehrt“, „Überrasch mich“ (**Auslegung**: „Vorname“ und „Saga umgekehrt“ sind eigene Sortierungen, Beschriftung wörtlich aus dem Sprintplan).
- Ein Tipp auf eine Sortierung muss das Einräumen sofort ausführen (**Auslegung** aus der Hinweispille). Die Leiste bleibt offen, der Nutzer kann erneut einräumen (**Auslegung**).
- Bei „Ein Brett“ wählt der Nutzer das Brett durch Antippen im Regal. Solange kein Brett gewählt ist, sind die Sortierungen nicht bedienbar (**Auslegung**). Ist das gewählte Brett gesperrt (REQ-144), zeigt ein Tipp auf eine Sortierung „Dieses Brett ist gesperrt“ und ändert nichts.

**Sortierungen** (alle aufsteigend von links nach rechts, **Auslegung** der Sortierschlüssel)
- „Nach Farbe“: nach dem Farbton der vorherrschenden Farbe des Buchrückens im Farbkreis, beginnend bei Rot über Gelb, Grün, Blau bis Violett; unbunte Bücher (Weiß, Grau, Schwarz) zuletzt, von hell nach dunkel. Die Farbe stammt aus dem Foto des Buchrückens, sonst aus dem Frontcover, sonst aus der Darstellung wie im 3D-Modell (REQ-076). Die Grenze für „unbunt“ ist zentral definiert.
- „Nach Höhe“: höchstes Buch zuerst (Höhe nach REQ-131).
- „Nach Genre“: nach dem ersten Genre des Buches (REQ-052) A–Z; Bücher ohne Genre zuletzt.
- „Nach Autor“: nach dem Feld „Nachname“, dann „Vorname“ (REQ-156), A–Z; Bücher ohne Autor zuletzt.
- „Vorname“: nach dem Feld „Vorname“, dann „Nachname“ (REQ-156), A–Z; fehlt der Vorname, zählt der Nachname an seiner Stelle; Bücher ohne Autor zuletzt.
- „Nach Saga“: nach dem Namen der Saga (REQ-095) A–Z, innerhalb der Saga nach Bandnummer (REQ-112) aufsteigend, Bände ohne Nummer danach; Bücher ohne Saga zuletzt. Steht ein Buch in mehreren Sagas, zählt die erste nach A–Z.
- „Saga umgekehrt“: wie „Nach Saga“, aber innerhalb der Saga nach Bandnummer absteigend.
- „Überrasch mich“: zufällige Reihenfolge, bei jedem Tipp neu. „Dann nach …“ wirkt hier nicht.
- „Dann nach …“ ordnet Bücher, die nach der Sortierung gleichrangig sind: „Titel“ A–Z, „Saga-Reihenfolge“ wie „Nach Saga“, „Höhe“ wie „Nach Höhe“. Bleiben Bücher danach gleichrangig, gilt Titel A–Z (**Auslegung**).
- Vergleiche von Text ignorieren Groß-/Kleinschreibung (**Auslegung**).

**Was eingeräumt wird**
- Eingeräumt werden die ausgestellten Bücher im Bereich: bei „Ganze Bibliothek“ alle Bücher auf nicht gesperrten Brettern, bei „Ein Brett“ die Bücher dieses Bretts. „Nicht ausgestellte“ Bücher (REQ-132) bleiben nicht ausgestellt (**Auslegung**).
- Fixierte Bücher (REQ-143) und Bücher auf gesperrten Brettern (REQ-144) werden nie bewegt.
- Ein Stapel (REQ-140), in dem mindestens ein Buch fixiert ist, gilt als unbeweglich und bleibt mit allen seinen Büchern unverändert (**Auslegung**, Sprintplan).
- Alle anderen Stapel werden aufgelöst.

**Wie eingeräumt wird**
- Das System muss die einzuräumenden Bücher nach Sortierung und „Dann nach …“ ordnen und in dieser Reihenfolge mit Rücken vorn (REQ-131) aufstellen, jedes direkt auf dem Brett, von links lückenlos (Berühren nach REQ-136).
- Bei „Ganze Bibliothek“ beginnt das Einräumen auf dem obersten nicht gesperrten Brett und setzt sich auf den folgenden nicht gesperrten Brettern nach unten fort (**Auslegung**, Leserichtung).
- Fixierte Bücher und unbewegliche Stapel bleiben an ihrem Platz und werden übersprungen. Passt das nächste Buch nicht mehr in die Lücke vor einem solchen Objekt, bleibt die Lücke frei und das Buch steht direkt rechts dahinter. Spätere, schmalere Bücher füllen die Lücke nicht auf, damit die Reihenfolge erhalten bleibt (**Auslegung**).
- Passt das nächste Buch nicht mehr auf das Brett, geht es auf dem nächsten nicht gesperrten Brett weiter. Das System legt dafür kein neues Brett an (**Auslegung**: „Was nicht passt, gilt als nicht ausgestellt“).
- Ein Buch, das mit Rücken vorn höher ist als die Höhengrenze (REQ-136), wird übersprungen; die folgenden Bücher rücken nach.
- Alle Bücher, die keinen Platz finden, bleiben in der Liste und sind danach „nicht ausgestellt“ (REQ-132). Das System muss dann den Hinweis zeigen: „X Bücher passen nicht mehr ins Regal und sind jetzt nicht ausgestellt“, bei genau einem Buch „1 Buch passt nicht mehr ins Regal und ist jetzt nicht ausgestellt“ (**Auslegung**: Einzahl). Passen alle, erscheint kein Hinweis.
- Eingeräumte Bücher bekommen keinen Leuchtrahmen (REQ-137) (**Auslegung**).

**Speichern**
- Das Einräumen ist Teil des Entwurfs und wird erst mit „Fertig“ gespeichert. „✕“ des Editors fragt bei Änderungen „Änderungen verwerfen?“ (REQ-134).

## Akzeptanzkriterien

<!-- Bildschirmbreite 412 dp → Brettbreite 64,4 cm, Brettabstand 30 cm (Höhengrenze 27,0 cm). Positionen in cm vom linken Brettende. Maße Breite × Höhe × Dicke. -->

### AK-1 Einräumen-Leiste
- **Gegeben** der Editor-Modus ist aktiv
- **Wenn** der Nutzer „Funkeln“ antippt
- **Dann** zeigt die Leiste die Hinweispille „Ein Tippen, und die Bücher finden ihren Platz“, den Bereich mit „Ganze Bibliothek“ gewählt, „Dann nach …“ mit „Titel“ gewählt
- **Und** die Sortierungen „Nach Farbe“, „Nach Höhe“, „Nach Genre“, „Nach Autor“, „Vorname“, „Nach Saga“, „Saga umgekehrt“, „Überrasch mich“ in dieser Reihenfolge

### AK-2 Ganze Bibliothek nach Höhe, Rücken vorn, lückenlos
- **Gegeben** zwei Bretter; auf Brett 1 steht „A“ (15,0 × 20,0 × 3,0) mit Cover vorn bei 10,0–25,0; auf Brett 2 stehen „B“ (15,0 × 25,0 × 4,0) bei 30,0–34,0 und „C“ (12,0 × 18,0 × 2,0) liegend bei 40,0–58,0
- **Wenn** der Nutzer „Nach Höhe“ antippt
- **Dann** stehen auf Brett 1 mit Rücken vorn „B“ bei 0,0–4,0, „A“ bei 4,0–7,0 und „C“ bei 7,0–9,0
- **Und** Brett 2 ist leer, es erscheint kein Hinweis

### AK-3 Sortierschlüssel Autor, Vorname, Genre
- **Gegeben** auf Brett 1 stehen „Eins“ von „Anna“ | „Zeller“ (Vorname | Nachname, Genre „Fantasy“), „Zwei“ von „Bernd“ | „Adler“ (Genre „Krimi“) und „Drei“ ohne Autor und ohne Genre
- **Wenn** der Nutzer nacheinander „Nach Autor“, „Vorname“ und „Nach Genre“ antippt
- **Dann** ist die Reihenfolge von links „Zwei“, „Eins“, „Drei“, danach „Eins“, „Zwei“, „Drei“, danach „Eins“, „Zwei“, „Drei“

### AK-4 Saga und Saga umgekehrt
- **Gegeben** „S1“, „S2“ und „S3“ sind Band 1, 2 und 3 der Saga „The Empyrean“, „Solo“ ist in keiner Saga; alle stehen gemischt auf Brett 1
- **Wenn** der Nutzer „Nach Saga“ antippt, im zweiten Durchlauf „Saga umgekehrt“
- **Dann** ist die Reihenfolge von links „S1“, „S2“, „S3“, „Solo“, im zweiten Durchlauf „S3“, „S2“, „S1“, „Solo“

### AK-5 Nach Farbe
- **Gegeben** auf Brett 1 stehen Bücher mit vorherrschender Rückenfarbe Blau („Blau“), Grau („Grau“), Rot („Rot“) und Gelb („Gelb“)
- **Wenn** der Nutzer „Nach Farbe“ antippt
- **Dann** ist die Reihenfolge von links „Rot“, „Gelb“, „Blau“, „Grau“

### AK-6 „Dann nach …“
- **Gegeben** „Zeta“ (Höhe 24,0) und „Alpha“ (Höhe 20,0) haben beide nur das Genre „Fantasy“
- **Wenn** der Nutzer bei „Dann nach … Titel“ „Nach Genre“ antippt, im zweiten Durchlauf bei „Dann nach … Höhe“
- **Dann** steht zuerst „Alpha“ links von „Zeta“, im zweiten Durchlauf „Zeta“ links von „Alpha“

### AK-7 Überrasch mich
- **Gegeben** auf zwei Brettern stehen zehn Bücher, teils mit Cover vorn und in einem Stapel
- **Wenn** der Nutzer „Überrasch mich“ antippt
- **Dann** stehen alle zehn Bücher weiterhin ausgestellt, jedes mit Rücken vorn direkt auf dem Brett, von links lückenlos ab Brett 1
- **Und** bei vorgegebenem Zufallswert ergibt sich die dazu passende Reihenfolge (Zufall für Tests austauschbar)

### AK-8 Stapel aufgelöst, fixierte Bücher bleiben stehen
- **Gegeben** auf Brett 1 liegt „A“ (15,0 × 22,0 × 3,0) bei 30,0–52,0, darauf „B“ (14,0 × 20,0 × 2,0); das fixierte „F“ (Dicke 3,0) steht bei 10,0–13,0; „C“ (Dicke 4,0) steht bei 55,0–59,0
- **Wenn** der Nutzer bei „Dann nach … Titel“ „Nach Autor“ antippt (alle ohne Autor)
- **Dann** stehen mit Rücken vorn „A“ bei 0,0–3,0, „B“ bei 3,0–5,0, „C“ bei 5,0–9,0, „F“ unverändert bei 10,0–13,0
- **Und** kein Buch liegt mehr auf einem anderen

### AK-9 Lücke vor einem fixierten Buch bleibt frei
- **Gegeben** auf Brett 1 steht das fixierte „F“ bei 5,0–8,0, außerdem „A“ (Dicke 3,0), „B“ (Dicke 4,0) und „C“ (Dicke 1,0), alle ohne Autor
- **Wenn** der Nutzer „Nach Autor“ antippt
- **Dann** steht „A“ bei 0,0–3,0, „B“ bei 8,0–12,0 und „C“ bei 12,0–13,0; 3,0–5,0 bleibt frei

### AK-10 Unbeweglicher Stapel und gesperrtes Brett
- **Gegeben** drei Bretter; Brett 1 ist gesperrt, darauf steht „X“; auf Brett 2 liegt „A“ (15,0 × 22,0 × 3,0) bei 1,0–23,0, darauf liegt das fixierte „B“; „C“ (Dicke 2,0) steht auf Brett 3
- **Wenn** der Nutzer „Nach Höhe“ antippt
- **Dann** stehen „X“, „A“ und „B“ unverändert
- **Und** „C“ steht mit Rücken vorn bei 23,0–25,0 auf Brett 2, Brett 3 ist leer

### AK-11 Was nicht passt, ist nicht ausgestellt
- **Gegeben** ein Brett; darauf liegen 25 Bücher (je 14,0 × 20,0 × 3,0) in drei Stapeln mit 9, 9 und 7 Büchern bei 0,0–20,0, 20,0–40,0 und 40,0–60,0
- **Wenn** der Nutzer „Nach Höhe“ antippt
- **Dann** stehen 21 Bücher mit Rücken vorn bei 0,0–63,0, 4 Bücher sind in der Liste, aber „nicht ausgestellt“, es gibt weiterhin ein Brett
- **Und** es erscheint „4 Bücher passen nicht mehr ins Regal und sind jetzt nicht ausgestellt“
- **Und** mit 22 Büchern (Stapel mit 9, 9 und 4) erscheint „1 Buch passt nicht mehr ins Regal und ist jetzt nicht ausgestellt“

### AK-12 Zu hohes Buch wird übersprungen
- **Gegeben** Brettabstand 30 cm (Höhengrenze 27,0); auf Brett 1 liegt „Riese“ (22,0 × 26,0 × 4,0) bei 0,0–26,0, daneben steht „Klein“ (Höhe 20,0, Dicke 2,0) bei 30,0–32,0; im zweiten Durchlauf ist „Riese“ 22,0 × 28,0 × 4,0 und liegt bei 0,0–28,0
- **Wenn** der Nutzer „Nach Höhe“ antippt
- **Dann** steht „Riese“ bei 0,0–4,0 und „Klein“ bei 4,0–6,0
- **Und** im zweiten Durchlauf steht „Klein“ bei 0,0–2,0, „Riese“ ist „nicht ausgestellt“, und es erscheint „1 Buch passt nicht mehr ins Regal und ist jetzt nicht ausgestellt“

### AK-13 Ein Brett
- **Gegeben** zwei Bretter, auf jedem stehen Bücher in unsortierter Reihenfolge
- **Wenn** der Nutzer „Ein Brett“ wählt, Brett 2 antippt und „Nach Höhe“ antippt
- **Dann** sind nur die Bücher von Brett 2 nach Höhe geordnet, Brett 1 ist unverändert
- **Und** bevor ein Brett gewählt ist, sind die Sortierungen nicht bedienbar
- **Und** ist das gewählte Brett gesperrt, erscheint „Dieses Brett ist gesperrt“ und nichts ändert sich

### AK-14 Nicht ausgestellte Bücher bleiben nicht ausgestellt
- **Gegeben** „Alpha“ ist ausgestellt, „Beta“ steht nur in der Liste
- **Wenn** der Nutzer „Nach Höhe“ antippt
- **Dann** ist „Beta“ weiterhin „nicht ausgestellt“

### AK-15 Entwurf: „Fertig“ und Verwerfen
- **Gegeben** der Nutzer hat mit „Nach Höhe“ eingeräumt
- **Wenn** er „✕“ und „Verwerfen“ wählt
- **Dann** stehen alle Bücher wie vor dem Einräumen
- **Und** wählt er stattdessen „Fertig“, bleibt die neue Anordnung auch nach einem Neustart

## Abgrenzung (nicht Teil dieses REQ)

- Bücher eines Bretts zusammenschieben „→|←“ (REQ-146).
- Aussehen (REQ-147).
- Einräumen nicht ausgestellter Bücher, weitere Sortierungen (später).

## Qualitätsanforderungen

- Sortieren und Einräumen müssen als reine Logik ohne Oberfläche testbar sein; die Zufallsquelle für „Überrasch mich“ ist austauschbar (Konzept, Architektur-Leitplanken).
- Sortierungen sind austauschbare Bausteine; eine neue Sortierung kommt als Eintrag dazu (wie REQ-137, kein AK).
- Einräumen von 200 Büchern muss ohne spürbare Verzögerung erfolgen (Prüfung durch den CEO in der APK, kein AK).

## Abhängigkeiten

- **REQ-134** (Werkzeug „Funkeln“, Entwurf), **REQ-131** (Lagen, Höhe), **REQ-132** („nicht ausgestellt“), **REQ-136** (Höhengrenze, Berühren), **REQ-140** (Stapel), **REQ-143** (fixiert), **REQ-144** (gesperrt, Hinweis).
- **REQ-008, REQ-052, REQ-095, REQ-112** (Autor, Genre, Saga, Bandnummer), **REQ-019, REQ-020, REQ-076** (Fotos und Darstellung für die Farbe).
- Icons nach B4-14: im Stil der CEO-Icons, keine Icon-Bibliothek.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-02 | Erstellt aus dem Konzept „Bibliothek“ (B4-10, B4-8) und dem Sprintplan Sprint 16 Teil C, Punkt 1. Beauftragt (wörtlich): „starte bitte mit Teil C“. Auslegungen markiert (Startwerte von Bereich und „Dann nach …“, „Vorname“/„Saga umgekehrt“ als eigene Sortierungen, Sortierschlüssel, Tipp führt sofort aus, Brettwahl durch Antippen, nicht ausgestellte Bücher bleiben draußen, Stapel mit fixiertem Buch unbeweglich, Leserichtung, Lücke vor fixiertem Buch bleibt frei, kein neues Brett, Einzahl des Hinweises, kein Leuchtrahmen). Status „Abgestimmt“ | Anforderungsmanager |
| 2026-12-07 | Nacharbeit 0.16.1, Punkte 5 und 12: „Nach Autor“ und „Vorname“ nutzen die Felder „Nachname“/„Vorname“ (REQ-156); Bandnummern mit Nachkommastelle sortieren numerisch (REQ-150). Anforderung und AK-3 (Gegeben in zwei Feldern) angepasst, Ergebnis unverändert. CEO (2026-12-07): „starte komplett mit der Umsetzung“. Status unverändert | Anforderungsmanager |
