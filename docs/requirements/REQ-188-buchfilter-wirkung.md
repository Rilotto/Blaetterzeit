---
id: REQ-188
titel: Buchfilter – Zusammenwirken, aktive Filter, Ergebnis und Dauer
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **in meinen Übersichten nur die Bücher sehen, die zu meinen Filtern passen**, damit **ich schnell das richtige Buch finde und belastende Themen meiden kann**.

Quelle: `sprints/sprint-18/plan-0.18.7.md`. Vorschläge des Scrum Masters auf Bitte des CEO, Konzeptbilder gezeigt, Umsetzung am 2026-12-25 beauftragt („habe eben gemergt. Starte mit der Umsetzung“). „**Auslegung**“ hat der CEO noch nicht einzeln gesehen („**Auslegung SM**“: Scrum Master).

Bild: [Ansichten 4 und 5](referenzen/KONZEPT-018-7-ergebnis-warnung.png). Abweichung: Der Hinweis zu fehlenden Inhaltswarnungen steht direkt unter der Anzahlzeile, nicht unter den Büchern, damit er bei vielen Büchern nicht übersehen wird.

## Anforderung (Satzschablone)

**Zusammenwirken**
- Ein Buch muss zu allen Eigenschaften passen, in denen etwas gewählt ist. Innerhalb einer Eigenschaft reicht ein Treffer, bei Tropes müssen alle gewählten passen.
- Ein Buch ohne Angabe passt nicht auf einen Filter dieser Eigenschaft (Ausnahme: Inhaltswarnungen).
- „Print“ trifft alle Print-Bücher, auch die mit Unterformat (**Auslegung SM**). Eine Sterne-Pille trifft genau diesen Wert. Die Grenzen der Seitenzahl zählen mit.
- „Beendet im Jahr“ richtet sich nur nach dem Datum „Beendet am“ (REQ-085), unabhängig vom Lesestatus (**Auslegung**).
- Schreibweisen, die nach REQ-170 als derselbe Eintrag gelten, zählen auch beim Filtern als ein Wert (**Auslegung**).

**Inhaltswarnungen**
- Das System muss jedes Buch mit mindestens einer gewählten Warnung ausblenden. Bücher ohne Angabe bleiben sichtbar.
- Ist eine Warnung gewählt und sind solche Bücher unter den angezeigten, muss direkt unter der Anzahlzeile „n davon ohne Angabe zu Inhaltswarnungen“ stehen. „Nichts, wovor zu warnen ist“ (REQ-174) zählt als Angabe.

**Geltung und Dauer**
- Es muss genau einen Filterstand für alle Übersichten mit Trichter geben. Er wirkt zusätzlich zur gewählten Pille.
- Er bleibt beim Wechsel von Pille und Reiter und beim Öffnen eines Buches erhalten. Er wird nicht gespeichert und ist nach einem Neustart der App leer.
- Er darf nur in den Übersichten mit Trichter wirken, nicht auf „Für dich“, geöffnete Listen, „Gelesen <Jahr>“ oder andere Seiten.
- Anzahlzeile, Suche, Sortierung und Raster/Liste wirken auf das gefilterte Ergebnis.

**Anzeige der aktiven Filter**
- Bei aktiven Filtern muss der Trichter Rahmen und Symbol in Primär und die Anzahl der Filter als Plakette zeigen, die das Symbol nicht verdeckt. Gezählt wird wie in REQ-187. Ohne Filter fehlt die Plakette.
- Unter der Suche muss jeder aktive Filter als Pille mit „✕“ stehen, bei Platzmangel in mehreren Zeilen. Antippen entfernt den Filter sofort.
- Die Pillen stehen in der Reihenfolge der Abschnitte des Blatts (REQ-187), innerhalb eines Abschnitts in der Reihenfolge des Antippens (**Auslegung SM**).
- Pillentexte: der Wert selbst; „5 Sterne“ / „1 Stern“; „Ohne: Animal death“; „ab 200 Seiten“, „bis 400 Seiten“, „200–400 Seiten“; „Beendet 2026“; „Erschienen 2019“.

**Kein Treffer**
- Hat die Übersicht Bücher, aber passt schon ohne Suchtext keines davon zum Buchfilter, muss das System „Kein Buch passt zu deinen Filtern“ und „Filter zurücksetzen“ zeigen. „Filter zurücksetzen“ entfernt alle Filter, der Suchtext bleibt stehen (**Auslegung SM**).
- Passen Bücher zum Buchfilter, aber keines davon zum Suchtext, gilt der bisherige Leertext der Suche (REQ-038: leere Liste ohne Hinweis).
- Hat die Übersicht schon ohne Filter und Suche kein Buch oder ist kein Filter aktiv, gelten die bisherigen Leertexte (REQ-036, REQ-038, REQ-179; erster Fall **Auslegung**).

## Akzeptanzkriterien

### AK-1 Eigenschaften und Werte verknüpfen
- **Gegeben** „A“ (Fantasy, Taschenbuch), „B“ (Krimi, Taschenbuch), „C“ (Fantasy, Hardcover), „D“ (ohne Genre, Taschenbuch)
- **Wenn** die Filter „Fantasy“, „Krimi“ und „Taschenbuch“ aktiv sind
- **Dann** zeigt „Alle“ genau „A“ und „B“

### AK-2 Tropes müssen alle passen
- **Gegeben** „A“ mit „Dragons“ und „Slow burn“, „B“ nur mit „Dragons“
- **Wenn** beide Tropes als Filter aktiv sind
- **Dann** wird nur „A“ angezeigt

### AK-3 Einzelne Eigenschaften
- **Gegeben** je Eigenschaft ein passendes, ein nicht passendes und ein Buch ohne Angabe
- **Wenn** jeweils ein Filter für Lesestatus, Format, Sterne, Seitenzahl, Beendet im Jahr, Autor, Erscheinungsjahr, Verlag bzw. Sonderausgabe aktiv ist (je ein Durchlauf; Lesestatus ohne den Fall „ohne Angabe“)
- **Dann** wird nur das passende Buch angezeigt
- **Und** „Print“ zeigt ein Print-Buch ohne Unterformat und ein Taschenbuch, aber kein E-Book; „4 Sterne“ zeigt kein Buch mit 5 Sternen

### AK-4 Inhaltswarnungen ausschließen
- **Gegeben** „A“ mit „Animal death“ und „War“, „B“ mit „War“, „C“ ohne Angabe, „D“ mit „Nichts, wovor zu warnen ist“
- **Wenn** „Animal death“ ausgeschlossen ist
- **Dann** zeigt „Alle“ genau „B“, „C“, „D“, und direkt unter der Anzahlzeile steht „1 davon ohne Angabe zu Inhaltswarnungen“
- **Und** der Hinweis fehlt, wenn „C“ nicht unter den angezeigten Büchern ist oder keine Warnung ausgeschlossen ist

### AK-5 Ein Filterstand für alle Übersichten
- **Gegeben** in „Alle“ ist „Fantasy“ aktiv
- **Wenn** der Nutzer die Pille „Noch zu lesen“ antippt, ein Buch öffnet und zurückgeht, zum Reiter „Start“ wechselt und wieder eine Übersicht mit Trichter öffnet
- **Dann** ist „Fantasy“ jeweils aktiv, und „Noch zu lesen“ zeigt nur ungelesene Fantasy-Bücher

### AK-6 Nach Neustart leer
- **Gegeben** Filter sind aktiv
- **Wenn** die App neu gestartet wird
- **Dann** ist kein Filter aktiv, und „Alle“ zeigt alle Bücher

### AK-7 Andere Ansichten unberührt
- **Gegeben** „Fantasy“ ist aktiv
- **Wenn** „Für dich“, eine geöffnete Liste und „Gelesen <Jahr>“ angezeigt werden
- **Dann** zeigen sie dieselben Bücher wie ohne Filter

### AK-8 Anzahl, Suche, Sortierung, Ansicht
- **Gegeben** die Übersicht „Wunschliste“ mit den Fantasy-Büchern „Rabenherz“ und „Glasherz“ und dem Krimi „Rabenzeit“, „Fantasy“ ist aktiv
- **Wenn** der Nutzer „raben“ eingibt bzw. bei leerer Suche auf „A–Z“ sortiert und die Ansicht wechselt
- **Dann** erscheint nur „Rabenherz“ mit „1 Buch“ bzw. in beiden Ansichten „Glasherz“, „Rabenherz“ mit „2 Bücher“

### AK-9 Trichter mit aktiven Filtern
- **Gegeben** „Fantasy“, „Krimi“ und 200–400 Seiten sind aktiv
- **Wenn** eine Übersicht mit Trichter betrachtet wird
- **Dann** hat der Trichter Rahmen und Symbol in Primär und die Plakette „3“, die das Symbol nicht verdeckt
- **Und** ohne aktive Filter fehlt die Plakette, und Rahmen und Symbol sind nicht in Primär

### AK-10 Pillen der aktiven Filter
- **Gegeben** aktiv sind „Fantasy“, 5 Sterne, 1 Stern, ohne „Animal death“, 200 bis 400 Seiten, beendet 2026, erschienen 2019
- **Wenn** der Bereich unter der Suche betrachtet wird
- **Dann** stehen dort „Fantasy“, „5 Sterne“, „1 Stern“, „Ohne: Animal death“, „200–400 Seiten“, „Beendet 2026“, „Erschienen 2019“, je mit „✕“ und vollständig sichtbar
- **Und** nur mit „von“ 200 bzw. „bis“ 400 steht dort „ab 200 Seiten“ bzw. „bis 400 Seiten“

### AK-11 Aktiven Filter entfernen
- **Gegeben** „Fantasy“ und „Taschenbuch“ sind aktiv
- **Wenn** der Nutzer die Pille „Taschenbuch“ antippt
- **Dann** ist sofort nur noch „Fantasy“ aktiv, und Bücher, Anzahlzeile und Plakette sind aktualisiert

### AK-12 Kein Treffer
- **Gegeben** die Übersicht „Alle“ mit Büchern, Suchtext „raben“ und ein aktiver Filter, zu dem kein Buch passt
- **Wenn** sie angezeigt wird
- **Dann** steht dort „0 Bücher“, „Kein Buch passt zu deinen Filtern“ und „Filter zurücksetzen“
- **Und** nach „Filter zurücksetzen“ ist kein Filter aktiv, „raben“ steht noch im Suchfeld, und die Treffer dazu erscheinen
- **Und** passen Bücher zum Filter, aber keines davon zum Suchtext, steht dort „0 Bücher“ ohne diesen Hinweis und ohne „Filter zurücksetzen“
- **Und** ist die Wunschliste leer, zeigt ihre Übersicht auch bei aktivem Filter „Du hast aktuell keine Bücher auf deiner Wunschliste“

## Abgrenzung (nicht Teil dieses REQ)

- Auswahl im Blatt „Filter“ (REQ-187).
- Speichern oder Benennen von Filtern.

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).
- Funktioniert ohne Internetverbindung.

## Abhängigkeiten

- **REQ-187**, **REQ-036, REQ-038, REQ-179** (angepasst), **REQ-037, REQ-040, REQ-042** (unverändert), **REQ-045, REQ-058, REQ-085, REQ-170, REQ-174**.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-25 | Erstellt aus Plan 0.18.7; CEO hat Vorschläge und Bilder gesehen und die Umsetzung beauftragt. Auslegungen markiert. Status „In Umsetzung“ (Festlegung Scrum Master) | Anforderungsmanager |
| 2026-12-25 | Nachtrag nach dem Test: Reihenfolge der Pillen aktiver Filter (Auslegung SM). AKs und Status unverändert | Anforderungsmanager |
