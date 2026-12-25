---
id: REQ-179
titel: Wunschliste – Bereich auf der Startseite, Filterpille, Übersicht und Sortierung
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **meine Wunschliste auf der Startseite und im Reiter „Bücher“ sehen**, damit **ich meine Wunschbücher schnell finde**.

Quelle: `sprints/sprint-18/plan-0.18.5.md`; Konzept vom CEO am 2026-12-25 bestätigt („Sieht alles super aus! … Starte mit der Umsetzung“). „**Auslegung**“ hat der CEO noch nicht gesehen.

CEO (2026-12-25, wörtlich): „ich fänds auch super, wenn meine Wunschliste angezeigt wird. Das könnten wir auch noch als Pille im Reiter Bücher mit Aufnehmen!“ – „Ist einfach ach ein Abschnitt wie in "Bücher" mit der Option, alle ansehen zu können“ – Sortierung: „möchte ich selbst festlegen -> A-Z, neueste Hinzugefügt bis älteste hinzugefügt.“ – leer: „Du hast aktuell keine Bücher auf deiner Wunschliste“.

Bilder: [Startseite, Bilder 2–4](referenzen/KONZEPT-018-5-startseite.png), [Pille, Bild 5](referenzen/KONZEPT-018-5-pillen.png).

## Anforderung (Satzschablone)

**Inhalt**
- Die Wunschliste muss genau die Bücher mit Lesestatus *Wunschliste* (REQ-008) enthalten, ohne Begrenzung der Anzahl.

**Bereich auf der Startseite**
- Das System muss auf der Startseite den Bereich „Wunschliste“ zeigen (Platz und Sichtbarkeit: REQ-178): Überschrift im Stil von „Gerade am Lesen“, rechts „Alle ansehen ›“, darunter die Bücher waagerecht scrollbar mit Cover und Titel wie in „Noch zu lesen“ (REQ-009).
- Antippen eines Buches muss dessen Buchdetails öffnen, Zurück führt zur Startseite.
- Ist die Wunschliste leer, muss das System nur die Überschrift und den Text „Du hast aktuell keine Bücher auf deiner Wunschliste“ zeigen, ohne „Alle ansehen ›“. Der Text hat keine Funktion.

**Pille und Übersicht**
- Das System muss die Filterpille „Wunschliste“ führen, im Standard hinter „Noch zu lesen“ (REQ-006, REQ-007).
- Die Pille und „Alle ansehen ›“ müssen dieselbe Übersicht „Wunschliste“ öffnen, aufgebaut wie die übrigen Übersichten (REQ-036 bis REQ-038) mit Suche, Anzahl und Raster/Liste. Die Pille „Wunschliste“ ist dort aktiv.
- **Auslegung:** Auch von der Startseite aus öffnet sich die Übersicht im Reiter „Bücher“, der Menüpunkt „Bücher“ ist dann aktiv. Android-Zurück und der Menüpunkt „Start“ führen zur Startseite.
- **Auslegung:** Das leere Suchfeld zeigt „In Wunschliste suchen“ (Muster REQ-040).
- Ist die Wunschliste leer, muss die Übersicht denselben Hinweistext zeigen. Eine Suche ohne Treffer zeigt ihn nicht (**Auslegung**). Passt nur wegen des Buchfilters kein Buch, gilt REQ-188.

**Sortierung**
- Das System muss die Sortierungen „A–Z“ (nach Titel) und „Neueste zuerst“ anbieten. Voreinstellung ist „Neueste zuerst“. Die Wahl gilt gemeinsam für Startseite und Übersicht und wird dauerhaft gespeichert (ADR-0002).
- Im Blatt „Deine Startseite“ (REQ-178) muss unter der Zeile „Wunschliste“ die Wahl „Sortierung: A–Z | Neueste zuerst“ stehen, auch bei ausgeblendeter Wunschliste bedienbar. Sie gilt dort erst mit „Speichern“.
- Der Sortierknopf der Übersicht muss die aktive Sortierung zeigen. Antippen schaltet um und speichert sofort (**Auslegung**).

**Zeitpunkt für „Neueste zuerst“**
- Das System muss speichern, wann ein Buch auf die Wunschliste kam, beim Anlegen mit diesem Status und bei jedem Statuswechsel dorthin, gleich auf welchem Weg. Verlässt das Buch die Wunschliste, entfällt der Zeitpunkt. Andere Änderungen am Buch lassen ihn unverändert.
- „Neueste zuerst“ ordnet nach diesem Zeitpunkt, der späteste zuerst, bei gleichem Zeitpunkt A–Z. Bücher ohne Zeitpunkt (Bestand vor 0.18.5) stehen dahinter, das zuletzt angelegte zuerst.

## Akzeptanzkriterien

### AK-1 Bereich auf der Startseite
- **Gegeben** „Salz im Haar“ und „Winterkinder“ haben den Status *Wunschliste*, „Berg“ ist *ungelesen*
- **Wenn** die Startseite angezeigt wird
- **Dann** zeigt der Bereich „Wunschliste“ mit „Alle ansehen ›“ genau „Salz im Haar“ und „Winterkinder“, je mit Cover und Titel

### AK-2 Buch antippen und zurück
- **Gegeben** der Bereich „Wunschliste“ mit „Winterkinder“
- **Wenn** der Nutzer das Buch und danach Zurück antippt
- **Dann** sind zuerst die Buchdetails von „Winterkinder“ und danach wieder die Startseite zu sehen

### AK-3 Leere Wunschliste
- **Gegeben** kein Buch hat den Status *Wunschliste*
- **Wenn** der Nutzer die Startseite bzw. über die Pille die Übersicht „Wunschliste“ öffnet
- **Dann** steht dort „Du hast aktuell keine Bücher auf deiner Wunschliste“
- **Und** auf der Startseite fehlt „Alle ansehen ›“, und Antippen des Textes bewirkt nichts

### AK-4 „Alle ansehen ›“ und zurück
- **Gegeben** die Startseite mit mindestens einem Buch auf der Wunschliste
- **Wenn** der Nutzer „Alle ansehen ›“ antippt
- **Dann** öffnet sich die Übersicht „Wunschliste“ mit aktiver Pille „Wunschliste“
- **Und** Android-Zurück bzw. der Menüpunkt „Start“ führt zur Startseite

### AK-5 Pille öffnet dieselbe Übersicht
- **Gegeben** zwei Bücher *Wunschliste* und ein Buch *ungelesen*, die Seite „Bücher“ ohne gespeicherte Pillenreihenfolge
- **Wenn** der Nutzer die Pille „Wunschliste“ hinter „Noch zu lesen“ antippt
- **Dann** zeigt die Übersicht genau die zwei Wunschbücher, „2 Bücher“, Suchfeld, Sortierknopf und Raster/Liste

### AK-6 „Neueste zuerst“ als Voreinstellung
- **Gegeben** keine gespeicherte Sortierung; „Berta“ kam am 20.12., „Anton“ und „Zora“ zum selben Zeitpunkt am 22.12. auf die Wunschliste; „Alt 1“ und danach „Alt 2“ wurden vor dem Update angelegt und haben keinen Zeitpunkt
- **Wenn** Startseite und Übersicht angezeigt werden
- **Dann** gilt in beiden „Anton“, „Zora“, „Berta“, „Alt 2“, „Alt 1“

### AK-7 Zeitpunkt folgt dem Status
- **Gegeben** „Berta“ kam am 20.12., „Anton“ am 22.12. auf die Wunschliste
- **Wenn** der Nutzer „Berta“ am 23.12. auf *ungelesen* und am 24.12. wieder auf *Wunschliste* setzt
- **Dann** steht „Berta“ bei „Neueste zuerst“ vor „Anton“
- **Und** ändert er danach nur den Titel oder das Cover von „Anton“, bleibt die Reihenfolge gleich

### AK-8 Sortierung im Blatt „Deine Startseite“
- **Gegeben** „Neueste zuerst“ ist aktiv, im Blatt ist der Haken bei „Wunschliste“ nicht gesetzt
- **Wenn** der Nutzer unter der Zeile „Wunschliste“ „A–Z“ wählt und „Speichern“ antippt
- **Dann** ist die Übersicht „Wunschliste“ A–Z sortiert, auch nach einem Neustart
- **Und** schließt er das Blatt stattdessen mit „✕“, bleibt „Neueste zuerst“

### AK-9 Sortierknopf der Übersicht
- **Gegeben** die Übersicht „Wunschliste“, der Sortierknopf zeigt „Neueste zuerst“
- **Wenn** der Nutzer ihn antippt
- **Dann** zeigt er „A–Z“, und die Übersicht ist A–Z sortiert
- **Und** Startseite und Blatt „Deine Startseite“ zeigen ohne weiteres Speichern ebenfalls „A–Z“, auch nach einem Neustart

### AK-10 Übriges unverändert
- **Gegeben** ein Bestand mit Büchern aller Lesestatus
- **Wenn** Statistik, Bibliothekswert und „Noch zu lesen“ vor und nach diesem REQ verglichen werden
- **Dann** zeigen sie dieselben Werte und Bücher

## Abgrenzung (nicht Teil dieses REQ)

- Buchfilter (REQ-187, REQ-188; wirkt nur in der Übersicht, nicht im Bereich der Startseite), Bücher direkt aus dem Bereich zur Wunschliste hinzufügen.
- Funktion des Sortierknopfs in den anderen Übersichten (REQ-036).
- Anzeige des Zeitpunkts.

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).

## Abhängigkeiten

- **REQ-006, REQ-007, REQ-036** (angepasst), **REQ-008** (unverändert, der Zeitpunkt ist eine zusätzliche optionale Buchangabe), **REQ-009, REQ-037, REQ-038, REQ-102** (Muster), **REQ-178, REQ-180**, ADR-0002.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-25 | Erstellt aus den CEO-Entscheidungen vom 2026-12-25 (Plan 0.18.5), Konzept bestätigt („Sieht alles super aus!“) und beauftragt. Auslegungen markiert. Status „In Umsetzung“ (Festlegung Scrum Master) | Anforderungsmanager |
| 2026-12-25 | Anpassung 0.18.7 (REQ-187, REQ-188): Leertext und Abgrenzung um den Buchfilter ergänzt. AKs unverändert. Status unverändert | Anforderungsmanager |
