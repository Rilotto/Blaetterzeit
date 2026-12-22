# Sprint 18, Teil C – Version 0.18.3

**Basis:** `main` (64570e0, 0.18.2). **Branch:** `sprint-18/teil-c`.
**Quelle:** Projekt-Dokument `claude/sprint-18.md`; Konzept (neun Bilder) vom CEO am 2026-12-22 bestätigt, Umsetzung beauftragt („1. ja 2. ja“). Kein Prototyp, keine APK angefordert.
**Bilder:** `docs/requirements/referenzen/KONZEPT-018-3-*.png` (maßgeblich) und `REF-auswahl-0*.png` (Vorlagen des CEO). Im Konzeptbild 3 fehlt noch der Stift, er kommt neben den Papierkorb wie in Bild 8.
**Pflichtprüfungen:** Kein Branch mit fehlendem Inhalt (`sprint-17/optik` 1 Commit voraus, laut Plan 0.18.1 vollständig in `main`). Höchste REQ-Nummer: 169.

| REQ | Inhalt | Weg |
|---|---|---|
| REQ-170 | Auswahlfenster für Genres, Tropes, Inhaltswarnungen (ersetzt Entwurf REQ-054) | voll |
| REQ-171 | Eigene Einträge und eigene Abschnitte anlegen, Duplikatsprüfung | voll |
| REQ-172 | „Favoriten auswählen“ | voll |
| REQ-173 | „… bearbeiten“: umbenennen, verschieben, löschen | voll |
| REQ-174 | „Nichts, wovor zu warnen ist“ | voll |
| REQ-051, 052, 053 | Folgeänderungen: „Bearbeiten“ und Pillen öffnen das Fenster | Mini |
| Kleinigkeiten 1–4 | siehe unten, an den jeweils passenden vorhandenen REQs | Mini |

## CEO-Entscheidungen (2026-12-22)
Drei getrennte Listen (Genres, Tropes, Inhaltswarnungen) mit gleichem Aufbau, je eigene Favoriten und Einträge. Genres ohne Abschnitte, Tropes und Warnungen mit aufklappbaren Abschnitten.

### Auswahlfenster (REQ-170)
- Blatt von unten: Titel, „✕“, Suchfeld „Genre/Trope/Warnung suchen oder hinzufügen“, dann „Favoriten“ (rechts „Auswählen“), „Häufig genutzt“, „Alle“ (rechts Umschalter „A–Z“ und „Bearbeiten“), unten Zähler und „Sichern“. Kein Hinweistext, keine Nummern, kein „führendes“ Genre.
- Gewählte Pillen vollfarbig (Fläche Primär, Schrift Hintergrund), an allen Stellen gleichzeitig.
- Genres höchstens 10 („3 von 10“), Tropes höchstens 20 („3 von 20“), Warnungen ohne Grenze („2 ausgewählt“).
- Abschnitte: Überschrift mit Anzahl und Pfeil („FANTASY · 15 ⌄“), aufgeklappt ohne Anzahl.
- **Auslegung SM (vom CEO bestätigt):** „Häufig genutzt“ = bis zu sechs Einträge mit den meisten Büchern; ausgeblendet, wenn leer. „Alle“ enthält auch Favoriten und häufig Genutzte. A–Z: A oben, Z unten, innerhalb der Abschnitte; ohne A–Z Reihenfolge der Vorlage, eigene am Ende. Abschnitte sind beim Öffnen eingeklappt, außer darin ist etwas gewählt. Die Bibliothek sortiert unverändert nach dem ersten Genre.
- **Auslegung SM (neu):** „Favoriten“ bleibt auch leer sichtbar, damit „Auswählen“ erreichbar ist. Gleichstand bei „Häufig genutzt“ A–Z. Ist die Grenze erreicht, lassen sich weitere Pillen nicht wählen. „Sichern“ ist blass, solange nichts geändert ist. „✕“, Abdunklung und Android-Zurück verwerfen die Auswahl. Stellung von A–Z wird je Liste gemerkt. Leere Abschnitte erscheinen im Auswahlfenster nicht. Beim Suchen erscheinen die Treffer aus allen Abschnitten als eine Pillenliste, die übrigen Bereiche sind ausgeblendet. Einträge, die ein Buch hat, die aber in der Liste fehlen, erscheinen trotzdem (Genres am Ende, sonst „Allgemein“).

### Eigene Einträge (REQ-171)
- Text im Suchfeld → Zeile „‚test‘ hinzufügen“ mit „+“ (REF-auswahl-02). Duplikatsprüfung über die ganze Liste ohne Unterschied bei Groß-/Kleinschreibung, Leerzeichen und Bindestrichen: Bei Treffer erscheint der vorhandene Eintrag statt der Zeile.
- Genres: „+“ legt an und wählt aus. Tropes und Warnungen: „+“ öffnet „Neuer Trope“/„Neue Warnung“ mit Name und genau einem Abschnitt als Pillen, Vorauswahl „Allgemein“, sowie „+ Neuer Abschnitt“ mit Eingabefeld (Bilder 6 und 7). „Hinzufügen“ legt beides an und wählt den Eintrag aus.
- Duplikatsprüfung auch für Abschnittsnamen. „Allgemein“ ist fest; bei Warnungen erscheint er erst mit Inhalt.
- **Auslegung SM (neu):** Neue Einträge bleiben in der Liste, auch wenn das Auswahlfenster danach ohne „Sichern“ geschlossen wird; nur die Zuordnung zum Buch hängt an „Sichern“. Namen höchstens 40 Zeichen, Leerraum an den Rändern entfällt. Ist die Grenze erreicht, wird der Eintrag angelegt, aber nicht ausgewählt.

### Favoriten auswählen (REQ-172, Bild 2)
- Hinweis „Tippe an, was ganz oben stehen soll.“, Suchfeld, alle Einträge als Pillen (Tropes/Warnungen nach Abschnitten, hier alle aufgeklappt), Favoriten vollfarbig mit Stern, Zähler „4 Favoriten“, „Sichern“. Danach zurück ins Auswahlfenster; die dort laufende Auswahl bleibt erhalten.

### Bearbeiten (REQ-173, Bilder 3, 4, 8)
- Genres: Liste A–Z mit Suchfeld, je Zeile Name, „in 4 Büchern“/„in 1 Buch“/„nicht verwendet“, Stift, Papierkorb. Tropes/Warnungen nach Abschnitten; auch Abschnitte mit Stift und Papierkorb (außer „Allgemein“), am Ende „+ Neuer Abschnitt“. Auch mitgelieferte Einträge sind änder- und löschbar.
- Stift: Name ändern, bei Tropes/Warnungen auch Abschnitt wechseln. Der neue Name gilt bei allen Büchern und Favoriten. Duplikate werden abgelehnt mit Hinweis „Gibt es schon“.
- Papierkorb: Rückfrage „‚Chick-Lit‘ wirklich löschen?“, bei Verwendung „Das Genre wird auch bei 4 Büchern entfernt.“; danach überall entfernt, auch aus Favoriten.
- Abschnitt löschen: Rückfrage, seine Einträge wandern nach „Allgemein“.
- Änderungen gelten sofort. Die laufende, noch nicht gesicherte Auswahl im Auswahlfenster zieht mit (umbenannt bzw. entfernt).

### „Nichts, wovor zu warnen ist“ (REQ-174, Bild 9)
- Knopf unter dem Suchfeld, nur bei Inhaltswarnungen. Antippen hebt gewählte Warnungen auf und ist dann vollfarbig; nochmal antippen hebt ihn auf. Eine Warnung wählen hebt den Knopf auf. Nach „Sichern“ steht in den Buchdetails die Pille „Keine Warnungen“.

### Vier Kleinigkeiten (Mini)
1. Buchdetails starten immer oben, auch wenn sie aus einer gescrollten Liste geöffnet werden.
2. Bibliotheks-Editor: „Verschieben“ und „Einräumen“ bekommen einen Abstand zueinander.
3. Ungültiges Datum ist auch in dunklen Paletten als Fehler erkennbar.
4. Inaktiver Punkt der Seitenanzeige (Cover/Rückseite) ist in hellen Paletten deutlicher.

### Update-Fenster, Einträge 0.18.3 (Entwurf SM, Freigabe durch CEO offen)
- **Genres:** Tippe in den Buchdetails auf „Genres hinzufügen“ und wähle aus.
- **Tropes:** 88 Tropes in Abschnitten, eigene kannst du ergänzen.
- **Inhaltswarnungen:** Markiere, wovor ein Buch warnen sollte.
- **Favoriten:** Deine liebsten Einträge stehen auf Wunsch ganz oben.

## Begriffe
- **Genres (33):** Romanze, Romantasy, Dark Romance, Romantische Komödie, Sports Romance, Historischer Liebesroman, New Adult, Chick-Lit, Fantasy, Cozy Fantasy, Paranormal, Science-Fiction, Dystopie, Thriller, Psychothriller, Krimi, Cozy Crime, Horror, Gothic, Belletristik, Literarische Fiktion, Zeitgenössisch, Historisch, Young Adult, LGBTQ+, Klassiker, Drama, Lyrik, Comics & Manga, Sachbuch, Memoiren, Ratgeber, True Crime
- **Tropes (88):**
  - Romanze (20): Enemies to lovers, Friends to lovers, Slow burn, Forced proximity, Only one bed, Fake dating, Marriage of convenience, Second chance, Forbidden love, Grumpy × sunshine, Age gap, Love triangle, He falls first, Touch her and die, Morally grey, Secret identity, Why choose, Small town, Workplace romance, Single parent
  - Ton (7): Dark, Spicy, Cozy, Tearjerker, Funny, Slow paced, Fast paced
  - Fantasy (15): Found family, Chosen one, Dragons, Fae, Magic academy, Tournament, Heist, Quest, Hidden royalty, Portal, Dark academia, Vampires, Witches, Retelling, Villain romance
  - Science-Fiction (16): Space opera, First contact, Aliens, Alien romance, Alien invasion, Artificial intelligence, Robots & androids, Clones, Cyberpunk, Time loop, Multiverse, Generation ship, Space colonization, Post-apocalyptic, Rebellion, Hard sci-fi
  - Horror (10): Haunted house, Small town evil, Cursed object, Isolation, Descent into madness, Cosmic horror, Body horror, Possession, Final girl, Childhood friends
  - Thriller & Krimi (10): Unreliable narrator, Twist ending, Cat and mouse, Serial killer, Locked room, Missing person, Cold case, Domestic thriller, Revenge, Captivity
  - Allgemein (10): Coming of age, Family saga, Dual timeline, Multiple POV, Grief, Road trip, Time travel, Survival, War, Epistolary
- **Inhaltswarnungen (37):**
  - Sexuelle Inhalte (4): Sexual violence, Dubious consent, Non-consent, Trafficking
  - Missbrauch (6): Domestic abuse, Emotional abuse, Child abuse, Stalking, Kidnapping, Cheating
  - Gewalt (7): Violence, Blood and injury, Torture, Murder, Gun violence, War, Genocide
  - Tod und Krankheit (6): Death of a parent, Death of a child, Pregnancy loss, Abortion, Infertility, Terminal illness
  - Psychische Gesundheit (6): Suicide, Suicidal thoughts, Self-harm, Eating disorder, Addiction, Depression
  - Hass (6): Racism, Homophobia, Transphobia, Misogyny, Ableism, Slavery
  - Tiere (2): Animal death, Animal cruelty

## Schnittstellen-Absprache Entwickler / Tester
- `src/domain/katalog.ts` (reine Logik): `type KatalogArt = 'genres' | 'tropes' | 'inhaltswarnungen'`;
  `interface KatalogAbschnitt { id: string; name: string; eintraege: string[] }`;
  `interface Katalog { abschnitte: KatalogAbschnitt[]; favoriten: string[]; az: boolean }` (Genres: genau ein Abschnitt, id `allgemein`; „Allgemein“ hat immer id `allgemein`).
  `standardKatalog(art)`, `katalogAusText(art, text | undefined): Katalog` (ungültig/fehlend → Standard), `katalogAlsText(k)`, `vergleichsform(name)`, `findeEintrag(k, name): string | undefined`, `eintragHinzufuegen(k, name, abschnittId?)`, `abschnittHinzufuegen(k, name): { katalog, id }`, `eintragUmbenennen(k, alt, neu)`, `eintragVerschieben(k, name, abschnittId)`, `eintragLoeschen(k, name)`, `abschnittUmbenennen(k, id, name)`, `abschnittLoeschen(k, id)`, `haeufigGenutzt(art, buecher, max = 6): string[]`, `OBERGRENZE: Record<KatalogArt, number | undefined>`. Alle Funktionen liefern neue Objekte.
- Speicherung der Listen über `EinstellungRepository`, neue Schlüssel `katalogGenres`, `katalogTropes`, `katalogInhaltswarnungen` (JSON). Bücher speichern weiter Namen in `genres`/`tropes`/`inhaltswarnungen`; Umbenennen und Löschen ändern alle betroffenen Bücher über `BookRepository`. Die geöffneten Buchdetails haben eine Warteschlange für ausstehende Änderungen: Sie darf Umbenanntes/Gelöschtes nicht mit dem alten Stand überschreiben.
- Neues Buchfeld `keineWarnungen?: true` (SQLite: Migration 22, Spalte `keine_warnungen`); nie zusammen mit `inhaltswarnungen`.
- Kennungen: Fenster `[data-auswahl-fenster="genres|tropes|inhaltswarnungen"]`; Bereiche `[data-auswahl-bereich="favoriten|haeufig|alle|treffer"]`; Abschnitt `[data-auswahl-abschnitt="<id>"]`, dessen Schaltfläche mit `aria-expanded`; Pillen sind `button[data-auswahl-pille="<Name>"]` mit `aria-pressed`; `[data-auswahl-az]` mit `aria-pressed`; `[data-auswahl-zaehler]`; Zeile `[data-auswahl-hinzufuegen]`; Knopf `[data-keine-warnungen]` mit `aria-pressed`; Schaltflächen „Auswählen“, „Bearbeiten“, „Sichern“, „Schließen“ per Name.
- Fenster „Favoriten auswählen“ `[data-favoriten-fenster]`, Pillen wie oben. Fenster „Genres/Tropes/Inhaltswarnungen bearbeiten“ `[data-bearbeiten-fenster]`, Zeilen `[data-bearbeiten-zeile="<Name>"]`, Abschnitte `[data-bearbeiten-abschnitt="<id>"]`, Knöpfe mit aria-label „<Name> umbenennen“ und „<Name> löschen“. Formular (neu/ändern) `[data-eintrag-fenster]` mit Feldern „Name“ und „Name des neuen Abschnitts“, Abschnitte `button[data-abschnitt-wahl="<id>"]`, `[data-abschnitt-neu]`. Rückfrage: `[data-rueckfrage-fenster="eintrag-loeschen|abschnitt-loeschen"]`.
- Buchdetails: gestrichelte und gefüllte Pillen sowie `[data-details-bearbeiten]` öffnen das Fenster.
- `src/domain/aenderungen.ts` Eintrag 0.18.3; `package.json`, `package-lock.json` auf 0.18.3.

## Risiken
- Gleichzeitiges Speichern (offene Buchdetails) beim Umbenennen/Löschen.
- Update von 0.18.2: Migration 22 darf keine Daten verlieren; die Bücher bleiben unverändert.
