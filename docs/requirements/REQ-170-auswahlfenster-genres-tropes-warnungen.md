---
id: REQ-170
titel: Auswahlfenster für Genres, Tropes und Inhaltswarnungen
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: [REQ-054]
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **Genres, Tropes und Inhaltswarnungen eines Buches aus Listen auswählen**, damit **ich mein Buch schnell einordnen kann**.

Quelle: `sprints/sprint-18/plan-0.18.3.md`; Konzept samt Auslegungen („bestätigt“) vom CEO am 2026-12-22 bestätigt, Umsetzung beauftragt („1. ja 2. ja“). „**Auslegung SM (neu)**“ und „**Auslegung**“ hat der CEO noch nicht gesehen.

Bilder (maßgeblich): [Genres](referenzen/KONZEPT-018-3-1_Genres.png), [Tropes](referenzen/KONZEPT-018-3-5_Tropes.png), [Inhaltswarnungen](referenzen/KONZEPT-018-3-9_Inhaltswarnungen.png). Ersetzt den Platzhalter REQ-054 vollständig.

## Anforderung (Satzschablone)

**Drei Listen**
- Das System muss drei getrennte Listen (Genres, Tropes, Inhaltswarnungen) mit gleichem Aufbau führen, jede mit eigenen Einträgen und Favoriten. Genres haben keine Abschnitte, Tropes und Inhaltswarnungen haben aufklappbare Abschnitte.
- Das System muss die Listen mit den Begriffen unter „Mitgelieferte Begriffe“ vorbelegen und dauerhaft speichern (ADR-0002). Gelöschte mitgelieferte Einträge kommen nicht von selbst zurück (**Auslegung**).

**Aufbau**
- Das System muss das Auswahlfenster als Blatt von unten zeigen, von oben nach unten: Titel („Genres“, „Tropes“, „Inhaltswarnungen“) mit „✕“, Suchfeld „Genre suchen oder hinzufügen“ / „Trope suchen oder hinzufügen“ / „Warnung suchen oder hinzufügen“, „Favoriten“ mit „Auswählen“ (REQ-172), „Häufig genutzt“, „Alle“ mit Umschalter „A–Z“ und „Bearbeiten“ (REQ-173), Zähler, „Sichern“.
- Das Fenster darf keinen Hinweistext, keine Nummern an den Pillen und kein „führendes“ Genre zeigen.
- „Favoriten“ bleibt auch ohne Favoriten sichtbar (**Auslegung SM (neu)**). Die Favoriten stehen in der Reihenfolge, in der sie gewählt wurden (**Auslegung**, wie Bild 5).
- „Häufig genutzt“ zeigt bis zu sechs Einträge mit den meisten Büchern, meiste zuerst, und ist ausgeblendet, wenn es keine gibt (**Auslegung SM, bestätigt**). Bei Gleichstand gilt A–Z (**Auslegung SM (neu)**).
- „Alle“ enthält auch Favoriten und häufig Genutzte (**Auslegung SM, bestätigt**).

**Auswahl**
- Das System muss gewählte Pillen vollfarbig darstellen (Fläche „Primär“, Schrift „Hintergrund“), an allen Stellen gleichzeitig. Im Stil „Feuilleton“ gilt stattdessen dessen Muster für aktive Einträge (REQ-071 F4) (**Auslegung**).
- Höchstens wählbar sind 10 Genres („3 von 10“) und 20 Tropes („3 von 20“); Inhaltswarnungen haben keine Grenze („2 ausgewählt“). Ist die Grenze erreicht, lassen sich weitere Pillen nicht wählen, gewählte aber abwählen (**Auslegung SM (neu)**).
- „Sichern“ speichert die Auswahl dauerhaft beim Buch und schließt das Fenster. Solange nichts geändert ist, ist „Sichern“ blass und wirkungslos. „✕“, Tippen auf die Abdunklung und Android-Zurück verwerfen die Auswahl (**Auslegung SM (neu)**).
- Gespeichert wird in der Reihenfolge der Auswahl: schon Gewähltes behält seine Reihenfolge, neu Gewähltes kommt ans Ende (**Auslegung**). Die Bibliothek sortiert unverändert nach dem ersten Genre (REQ-137, REQ-145; **Auslegung SM, bestätigt**).

**Abschnitte und A–Z**
- Ein eingeklappter Abschnitt zeigt Name, Anzahl und Pfeil („FANTASY · 15 ⌄“), ein aufgeklappter Name und Pfeil ohne Anzahl. Beim Öffnen sind alle eingeklappt, außer darin ist etwas gewählt (**Auslegung SM, bestätigt**). Leere Abschnitte erscheinen nicht (**Auslegung SM (neu)**).
- „A–Z“ sortiert „Alle“ mit A oben und Z unten, bei Abschnitten innerhalb des Abschnitts. Ohne „A–Z“ gilt die Reihenfolge der Vorlage, eigene Einträge am Ende (**Auslegung SM, bestätigt**). Die Stellung wird je Liste gemerkt (**Auslegung SM (neu)**).

**Suche**
- Steht Text im Suchfeld, erscheinen die Treffer aus allen Abschnitten als eine Pillenliste; die übrigen Bereiche sind ausgeblendet (**Auslegung SM (neu)**). Ein Eintrag ist Treffer, wenn er den Text enthält, ohne Unterschied bei Groß-/Kleinschreibung, Leerzeichen und Bindestrichen (**Auslegung**, wie REQ-171).
- „✕“ im Suchfeld leert es; das Fenster bleibt offen, die Auswahl erhalten (**Auslegung**, Entwickler).

**Einträge außerhalb der Liste**
- Hat ein Buch einen Eintrag, der in der Liste fehlt, erscheint er trotzdem: bei Genres am Ende, sonst in „Allgemein“ (**Auslegung SM (neu)**). Das gilt auch, wenn nur ein anderes Buch ihn hat (**Auslegung**, Entwickler).
- Steht ein Eintrag beim Buch in anderer Schreibweise als in der Liste (Vergleich wie REQ-171), gilt er als derselbe Eintrag; die Schreibweise wird beim nächsten „Sichern“ an die Liste angeglichen (**Auslegung**, Entwickler).

### Mitgelieferte Begriffe (in dieser Reihenfolge)

**Genres (33):** Romanze, Romantasy, Dark Romance, Romantische Komödie, Sports Romance, Historischer Liebesroman, New Adult, Chick-Lit, Fantasy, Cozy Fantasy, Paranormal, Science-Fiction, Dystopie, Thriller, Psychothriller, Krimi, Cozy Crime, Horror, Gothic, Belletristik, Literarische Fiktion, Zeitgenössisch, Historisch, Young Adult, LGBTQ+, Klassiker, Drama, Lyrik, Comics & Manga, Sachbuch, Memoiren, Ratgeber, True Crime

**Tropes (88):**
- Romanze (20): Enemies to lovers, Friends to lovers, Slow burn, Forced proximity, Only one bed, Fake dating, Marriage of convenience, Second chance, Forbidden love, Grumpy × sunshine, Age gap, Love triangle, He falls first, Touch her and die, Morally grey, Secret identity, Why choose, Small town, Workplace romance, Single parent
- Ton (7): Dark, Spicy, Cozy, Tearjerker, Funny, Slow paced, Fast paced
- Fantasy (15): Found family, Chosen one, Dragons, Fae, Magic academy, Tournament, Heist, Quest, Hidden royalty, Portal, Dark academia, Vampires, Witches, Retelling, Villain romance
- Science-Fiction (16): Space opera, First contact, Aliens, Alien romance, Alien invasion, Artificial intelligence, Robots & androids, Clones, Cyberpunk, Time loop, Multiverse, Generation ship, Space colonization, Post-apocalyptic, Rebellion, Hard sci-fi
- Horror (10): Haunted house, Small town evil, Cursed object, Isolation, Descent into madness, Cosmic horror, Body horror, Possession, Final girl, Childhood friends
- Thriller & Krimi (10): Unreliable narrator, Twist ending, Cat and mouse, Serial killer, Locked room, Missing person, Cold case, Domestic thriller, Revenge, Captivity
- Allgemein (10): Coming of age, Family saga, Dual timeline, Multiple POV, Grief, Road trip, Time travel, Survival, War, Epistolary

**Inhaltswarnungen (37):**
- Sexuelle Inhalte (4): Sexual violence, Dubious consent, Non-consent, Trafficking
- Missbrauch (6): Domestic abuse, Emotional abuse, Child abuse, Stalking, Kidnapping, Cheating
- Gewalt (7): Violence, Blood and injury, Torture, Murder, Gun violence, War, Genocide
- Tod und Krankheit (6): Death of a parent, Death of a child, Pregnancy loss, Abortion, Infertility, Terminal illness
- Psychische Gesundheit (6): Suicide, Suicidal thoughts, Self-harm, Eating disorder, Addiction, Depression
- Hass (6): Racism, Homophobia, Transphobia, Misogyny, Ableism, Slavery
- Tiere (2): Animal death, Animal cruelty

## Akzeptanzkriterien

### AK-1 Aufbau und mitgelieferte Begriffe
- **Gegeben** eine neue App, ein Buch ohne Genres, Tropes und Inhaltswarnungen
- **Wenn** nacheinander die drei Auswahlfenster geöffnet werden
- **Dann** zeigt jedes Titel, „✕“, sein Suchfeld, „Favoriten“ mit „Auswählen“, „Alle“ mit „A–Z“ und „Bearbeiten“, Zähler und „Sichern“ in dieser Reihenfolge, aber kein „Häufig genutzt“
- **Und** „Alle“ enthält genau die mitgelieferten Begriffe in der genannten Reihenfolge, Genres ohne Abschnitte, Tropes in 7, Inhaltswarnungen in 7 Abschnitten

### AK-2 Auswahl an allen Stellen vollfarbig
- **Gegeben** „Fantasy“ ist Favorit und häufig genutzt, das Genre-Fenster ist offen
- **Wenn** der Nutzer eine der drei Pillen „Fantasy“ antippt
- **Dann** sind alle drei vollfarbig (Fläche „Primär“, Schrift „Hintergrund“), der Zähler steigt um 1, keine Pille trägt eine Nummer
- **Und** nochmaliges Antippen einer der drei hebt alle drei auf

### AK-3 Zähler und Grenzen
- **Gegeben** gewählt sind 10 Genres, 20 Tropes bzw. 21 Inhaltswarnungen (je ein Durchlauf)
- **Wenn** der Nutzer einen weiteren Eintrag antippt
- **Dann** bleibt es bei „10 von 10“ bzw. „20 von 20“ und der Eintrag ungewählt; bei Inhaltswarnungen steht danach „22 ausgewählt“
- **Und** nach dem Abwählen eines Genres bzw. Tropes lässt sich wieder ein anderer wählen

### AK-4 Sichern
- **Gegeben** ein Buch mit den Genres „Krimi“, „Drama“
- **Wenn** der Nutzer im Fenster „Fantasy“ und danach „Belletristik“ wählt, „Krimi“ abwählt und „Sichern“ antippt
- **Dann** ist das Fenster zu, und das Buch hat „Drama“, „Fantasy“, „Belletristik“ in dieser Reihenfolge, auch nach Neustart
- **Und** vor der ersten Änderung war „Sichern“ blass und ein Tipp darauf ohne Wirkung

### AK-5 Verwerfen
- **Gegeben** im Fenster wurde die Auswahl geändert
- **Wenn** der Nutzer „✕“, die Abdunklung bzw. Android-Zurück benutzt (je ein Durchlauf)
- **Dann** ist das Fenster zu und die gespeicherte Auswahl des Buches unverändert

### AK-6 „Häufig genutzt“
- **Gegeben** acht Genres sind Büchern zugeordnet, „Krimi“ in 5, „Drama“ und „Lyrik“ in je 3, die übrigen fünf in je 1 Buch
- **Wenn** das Genre-Fenster geöffnet wird
- **Dann** stehen dort genau sechs Einträge: „Krimi“, „Drama“, „Lyrik“, danach die ersten drei der übrigen A–Z
- **Und** alle sechs stehen auch unter „Alle“

### AK-7 Abschnitte
- **Gegeben** ein Buch mit dem Trope „Dragons“, der Abschnitt „Ton“ hat keine Einträge
- **Wenn** das Trope-Fenster geöffnet wird
- **Dann** ist nur „Fantasy“ aufgeklappt (ohne Anzahl), die übrigen sind eingeklappt mit Anzahl, z. B. „Romanze · 20“, und „Ton“ fehlt
- **Und** Antippen einer Überschrift klappt den Abschnitt auf bzw. zu

### AK-8 A–Z
- **Gegeben** das Trope-Fenster mit den mitgelieferten Begriffen, „A–Z“ ist aus, „Ton“ ist aufgeklappt
- **Wenn** der Nutzer „A–Z“ antippt
- **Dann** steht in „Ton“ „Cozy, Dark, Fast paced, Funny, Slow paced, Spicy, Tearjerker“, die Reihenfolge der Abschnitte ist unverändert
- **Und** „A–Z“ ist nach Neustart bei Tropes weiterhin an, bei Genres aus; nochmaliges Antippen stellt die Reihenfolge der Vorlage her

### AK-9 Suche
- **Gegeben** das Trope-Fenster
- **Wenn** der Nutzer „SMALLTOWN“ eingibt
- **Dann** stehen als eine Pillenliste genau „Small town“ und „Small town evil“, ohne Abschnitte, Favoriten und „Häufig genutzt“
- **Und** nach dem Leeren des Suchfelds sind alle Bereiche wieder da, die Auswahl ist erhalten

### AK-10 Eintrag außerhalb der Liste, getrennte Listen
- **Gegeben** ein Buch mit Genre „Romance“ und Trope „Cowboy“, beide nicht in den Listen
- **Wenn** die Fenster geöffnet werden
- **Dann** steht „Romance“ gewählt am Ende der Genres und „Cowboy“ gewählt in „Allgemein“ der Tropes
- **Und** wird der Trope „War“ gewählt und gesichert, ist die Inhaltswarnung „War“ nicht gewählt

## Abgrenzung (nicht Teil dieses REQ)

- Eigene Einträge und Abschnitte (REQ-171), Favoriten festlegen (REQ-172), Bearbeiten der Listen (REQ-173), „Nichts, wovor zu warnen ist“ (REQ-174).
- Darstellung und Aufruf in den Buchdetails (REQ-051 bis REQ-053).
- Filtern oder Suchen von Büchern nach Tropes und Inhaltswarnungen.

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).
- Funktioniert ohne Internetverbindung.

## Abhängigkeiten

- **REQ-051, REQ-052, REQ-053** (angepasst), **REQ-054** (ersetzt), **REQ-137, REQ-145** (erstes Genre, unverändert), **REQ-171 bis REQ-174**, ADR-0002.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-22 | Erstellt aus den CEO-Entscheidungen vom 2026-12-22 (Plan 0.18.3), Konzept bestätigt und beauftragt („1. ja 2. ja“). Ersetzt REQ-054. Auslegungen markiert. Status „In Umsetzung“ (Festlegung Scrum Master) | Anforderungsmanager |
| 2026-12-22 | Auslegungen des Entwicklers ergänzt: Einträge anderer Bücher, Angleichen der Schreibweise, „✕“ im Suchfeld. AKs unverändert | Anforderungsmanager |
| 2026-12-22 | Umgesetzt und getestet (Testbericht 0.18.3), Status „Implementiert“ | Scrum Master |
