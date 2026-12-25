---
id: REQ-187
titel: Buchfilter – Trichter und Blatt „Filter“ zum Auswählen der Eigenschaften
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **Eigenschaften auswählen, nach denen meine Bücher gefiltert werden**, damit **ich passende Bücher schnell finde**.

Quelle: `sprints/sprint-18/plan-0.18.7.md`. Vorschläge des Scrum Masters auf Bitte des CEO, Konzeptbilder gezeigt, Umsetzung am 2026-12-25 beauftragt („habe eben gemergt. Starte mit der Umsetzung“). „**Auslegung**“ hat der CEO noch nicht einzeln gesehen („**Auslegung SM**“: Scrum Master).

Bild: [Ansichten 1–3](referenzen/KONZEPT-018-7-filter.png). Bücher und Zahlen darin sind Beispiele; bei Widerspruch gilt dieser REQ.

Begriff: Der **Buchfilter** (Trichter) ist nicht die Filterleiste mit den Pillen (REQ-006). Beide wirken zusammen (REQ-188).

## Anforderung (Satzschablone)

**Trichter**
- Das System muss in den Übersichten „Alle“, „Noch zu lesen“, „Gerade am Lesen“ und „Wunschliste“ neben dem Suchfeld eine runde Schaltfläche mit Trichter zeigen. Antippen öffnet das Blatt „Filter“.
- Bei „Für dich“, in geöffneten Listen (REQ-098) und in „Gelesen <Jahr>“ (REQ-123) darf es keinen Trichter geben (**Auslegung SM**). Ist gar kein Buch gespeichert, fehlt er ebenfalls (**Auslegung SM**).
- Das Reglersymbol im Kopf (REQ-005) bleibt unverändert.

**Aufbau des Blatts**
- Das System muss das Blatt von unten im Stil des Auswahlfensters „Tropes“ (REQ-170) zeigen: Titel „Filter“, „✕“, die Abschnitte, darunter „n Filter aktiv“, „Zurücksetzen“ und den Anzeigen-Knopf.
- Reihenfolge der Abschnitte: Lesestatus, Genre, Tropes, Format, Sterne, „Weitere Filter“. Darin: Inhaltswarnungen ausschließen, Seitenzahl, Beendet im Jahr, Autor, Erscheinungsjahr, Verlag, Sonderausgabe.
- Jeder Abschnitt und Unterabschnitt lässt sich auf- und zuklappen und zeigt die Anzahl der darin gewählten Werte, sofern größer als 0.
- Beim Öffnen sind Lesestatus, Genre, Format und Sterne aufgeklappt. Tropes, „Weitere Filter“ und dessen Unterabschnitte sind zugeklappt, außer es ist darin etwas gewählt.

**Angebotene Werte**
- Das System muss nur Werte anbieten, die bei mindestens einem gespeicherten Buch vorkommen, gleich in welcher Übersicht (**Auslegung SM**). Gewählte Werte bleiben immer sichtbar. Abschnitte ohne Werte fehlen.
- Reihenfolge der Werte:
  - Lesestatus wie im Statusmenü (REQ-022, **Auslegung**).
  - Genres, Tropes und Inhaltswarnungen in der Reihenfolge ihrer Listen (REQ-170), ohne Abschnittsüberschriften und unabhängig vom Umschalter „A–Z“ (**Auslegung**).
  - Autor und Verlag A–Z, Autoren nach Nachname (**Auslegung**), angezeigt im Format aus REQ-156.
  - Jahre absteigend, Sterne 5 bis 1, Sonderausgaben wie in REQ-058 (**Auslegung**).
- Format: „Hardcover“, „Paperback“, „Taschenbuch“, „Kleinformat“, „E-Book“, „Hörbuch“. Gibt es Print-Bücher ohne Unterformat, muss davor zusätzlich „Print“ stehen (**Auslegung SM**; Platz: **Auslegung**).
- Sterne: der Wert des Kriteriums „Sterne“ (REQ-045).
- Erscheinungsjahr: Ist bei einem Buch nur ein Erscheinungsdatum angegeben, zählt dessen Jahr (REQ-092, **Auslegung SM**).

**Auswahl**
- Antippen wählt einen Wert, nochmaliges Antippen hebt ihn auf. In jedem Abschnitt sind mehrere Werte wählbar.
- Bei den Inhaltswarnungen muss „Bücher mit diesen Warnungen werden ausgeblendet.“ stehen. Gewählte Warnungen sind durchgestrichen, Rahmen und Schrift in Primär.
- Seitenzahl hat zwei Zahlenfelder „von“ und „bis“, jedes für sich nutzbar. Ist „von“ größer als „bis“, gelten die Werte vertauscht (**Auslegung SM**).
- „n Filter aktiv“ zählt jeden gewählten Wert einzeln, die Seitenzahl als einen Filter.
- Der Knopf muss „<n> Bücher anzeigen“ bzw. „1 Buch anzeigen“ zeigen und bei jeder Änderung mitzählen. Gezählt werden die Treffer der aktuellen Übersicht einschließlich Suchtext (**Auslegung SM**).
- Erst der Knopf übernimmt die Auswahl und schließt das Blatt. „✕“, Herunterziehen, Tippen auf die Abdunklung und Android-Zurück verwerfen sie (**Auslegung SM**). „Zurücksetzen“ leert die Auswahl im Blatt, das Blatt bleibt offen.

## Akzeptanzkriterien

### AK-1 Trichter nur in den Übersichten mit Filterleiste
- **Gegeben** mindestens ein gespeichertes Buch
- **Wenn** nacheinander „Alle“, „Noch zu lesen“, „Gerade am Lesen“, „Wunschliste“, „Für dich“, eine geöffnete Liste und „Gelesen <Jahr>“ angezeigt werden
- **Dann** steht der Trichter in den ersten vier neben dem Suchfeld und in den übrigen nicht
- **Und** ist kein Buch gespeichert, fehlt er auch in den ersten vier

### AK-2 Aufbau und Reihenfolge
- **Gegeben** Bücher mit Werten zu allen Eigenschaften
- **Wenn** der Nutzer den Trichter antippt und „Weitere Filter“ aufklappt
- **Dann** zeigt das Blatt Titel „Filter“, „✕“, die Abschnitte und Unterabschnitte in der festgelegten Reihenfolge, „0 Filter aktiv“, „Zurücksetzen“ und den Anzeigen-Knopf

### AK-3 Auf- und zugeklappt
- **Gegeben** wie AK-2, kein Filter ist aktiv
- **Wenn** das Blatt geöffnet wird
- **Dann** sind genau Lesestatus, Genre, Format und Sterne aufgeklappt; Antippen einer Überschrift klappt um
- **Und** sind ein Trope und ein Verlag aktiv, sind beim Öffnen zusätzlich Tropes, „Weitere Filter“ und Verlag aufgeklappt, je mit Anzahl 1, die anderen Unterabschnitte bleiben zugeklappt

### AK-4 Nur vorkommende Werte
- **Gegeben** ein *gelesenes* Buch mit Genre „Fantasy“ und ein *ungelesenes* mit „Krimi“, beide ohne Tropes und Verlag
- **Wenn** das Blatt in der Übersicht „Noch zu lesen“ geöffnet wird
- **Dann** bietet Genre genau „Fantasy“ und „Krimi“ an, Lesestatus genau „ungelesen“ und „gelesen“, und die Abschnitte Tropes und Verlag fehlen
- **Und** ist „Krimi“ aktiv und hat kein Buch mehr dieses Genre, wird „Krimi“ weiterhin gewählt angezeigt

### AK-5 Reihenfolge der Werte
- **Gegeben** Bücher mit den Genres „Krimi“ und „Fantasy“, den Autoren „Anna Zett“ und „Zora Adler“, beendet 2024 und 2026, bewertet mit 2 und 5 Sternen; bei den Genres ist „A–Z“ ein- bzw. ausgeschaltet (je ein Durchlauf)
- **Wenn** die Abschnitte betrachtet werden
- **Dann** stehen dort „Fantasy“, „Krimi“ (Reihenfolge der Liste); „Zora Adler“, „Anna Zett“; 2026, 2024; 5, 2

### AK-6 Format und „Print“
- **Gegeben** ein Taschenbuch und ein E-Book
- **Wenn** der Abschnitt Format betrachtet wird
- **Dann** stehen dort genau „Taschenbuch“, „E-Book“
- **Und** kommt ein Print-Buch ohne Unterformat dazu, stehen dort „Print“, „Taschenbuch“, „E-Book“

### AK-7 Zähler und Anzeigen-Knopf
- **Gegeben** die Übersicht „Alle“ mit drei Fantasy-Büchern, eines davon als Taschenbuch, und einem Hörbuch ohne Genre
- **Wenn** der Nutzer nacheinander „Fantasy“, „Taschenbuch“ wählt, dann „Taschenbuch“ ab- und „Hörbuch“ anwählt
- **Dann** zeigt der Knopf nacheinander „3 Bücher anzeigen“, „1 Buch anzeigen“, zuletzt „0 Bücher anzeigen“, und darüber steht am Ende „2 Filter aktiv“

### AK-8 Knopf berücksichtigt Übersicht und Suchtext
- **Gegeben** die Übersicht „Noch zu lesen“ mit Suchtext „rab“; „Rabenherz“ und „Glasherz“ sind *ungelesen*, „Rabenzeit“ ist *gelesen*, alle drei Fantasy
- **Wenn** der Nutzer im Blatt „Fantasy“ wählt
- **Dann** zeigt der Knopf „1 Buch anzeigen“

### AK-9 Inhaltswarnungen ausschließen
- **Gegeben** ein Buch mit der Warnung „Animal death“, der Unterabschnitt ist aufgeklappt
- **Wenn** der Nutzer „Animal death“ antippt
- **Dann** ist die Pille durchgestrichen mit Rahmen und Schrift in Primär, und darüber steht „Bücher mit diesen Warnungen werden ausgeblendet.“

### AK-10 Seitenzahl
- **Gegeben** Bücher mit 150, 200, 400 und 500 Seiten
- **Wenn** der Nutzer nur „von“ 200, nur „bis“ 400, beides bzw. „von“ 400 und „bis“ 200 einträgt (je ein Durchlauf)
- **Dann** zeigt der Knopf „3 Bücher anzeigen“, „3 Bücher anzeigen“, „2 Bücher anzeigen“ bzw. „2 Bücher anzeigen“, und es steht jeweils „1 Filter aktiv“

### AK-11 Übernehmen und Verwerfen
- **Gegeben** „Krimi“ ist aktiv, im Blatt hat der Nutzer zusätzlich „Fantasy“ gewählt
- **Wenn** er den Anzeigen-Knopf antippt
- **Dann** ist das Blatt zu und beide Filter sind aktiv
- **Und** benutzt er stattdessen „✕“, Herunterziehen, die Abdunklung bzw. Android-Zurück (je ein Durchlauf), ist das Blatt zu und nur „Krimi“ aktiv

### AK-12 Zurücksetzen im Blatt
- **Gegeben** „Krimi“ und „von“ 200 sind aktiv, das Blatt ist offen
- **Wenn** der Nutzer „Zurücksetzen“ antippt
- **Dann** ist im Blatt nichts gewählt, die Zahlenfelder sind leer, es steht „0 Filter aktiv“, und das Blatt bleibt offen
- **Und** erst mit dem Anzeigen-Knopf sind die Filter aufgehoben, mit „✕“ bleiben sie aktiv

## Abgrenzung (nicht Teil dieses REQ)

- Wirkung auf die Übersichten, aktive Filter und leeres Ergebnis (REQ-188).
- Filterleiste und Pillen (REQ-006, REQ-007, REQ-180).
- Filter in geöffneten Listen, „Gelesen <Jahr>“, Bibliothek und Bücherauswahl (REQ-137).

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).
- Funktioniert ohne Internetverbindung.

## Abhängigkeiten

- **REQ-005, REQ-006** (unverändert), **REQ-036, REQ-038** (angepasst), **REQ-008, REQ-045, REQ-058, REQ-085, REQ-092, REQ-156, REQ-170, REQ-174** (Herkunft der Werte), **REQ-179, REQ-188**.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-25 | Erstellt aus Plan 0.18.7; CEO hat Vorschläge und Bilder gesehen und die Umsetzung beauftragt. Auslegungen markiert. Status „In Umsetzung“ (Festlegung Scrum Master) | Anforderungsmanager |
| 2026-12-25 | Nachtrag nach dem Test: Erscheinungsjahr auch aus dem Erscheinungsdatum (Auslegung SM). AKs und Status unverändert | Anforderungsmanager |
