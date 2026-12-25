# Sprint 18, Teil E – Version 0.18.5

**Basis:** `main` nach PR #30 (0.18.4). **Branch:** `sprint-18/teil-e`.
**Quelle:** Projekt-Dokument `claude/sprint-18.md`; Konzept (sechs Bilder) vom CEO am 2026-12-25 bestätigt („Sieht alles super aus! … Starte mit der Umsetzung“). Kein Prototyp, keine APK.
**Bilder:** `docs/requirements/referenzen/KONZEPT-018-5-startseite.png` (1–4), `KONZEPT-018-5-pillen.png` (5–6).
**Pflichtprüfungen:** Kein Branch mit fehlendem Inhalt (`sprint-17/optik` 1 Commit voraus, bekannt und in `main` enthalten). Höchste REQ-Nummer: 177.

| REQ | Inhalt | Weg |
|---|---|---|
| REQ-178 | „Deine Startseite“: Bereiche sortieren und ein-/ausblenden | voll |
| REQ-179 | Wunschliste: Abschnitt auf der Startseite, Pille und Übersicht, Sortierung | voll |
| REQ-180 | Reihenfolge der Pillen im Blatt „„Für dich“ anpassen“ | voll |
| REQ-006, 007, 036, 101, 113, 114, 155 | Folgeänderungen, nur wo ein AK widerspricht | Mini |

## CEO-Entscheidungen (2026-12-25)
- Profil › App, Zeile „Deine Startseite“ zwischen „Buchschatten“ und „Logo“. Der Kopf (Datum, Gruß, Name, Icon) bleibt immer gleich; alles darunter ist sortier- und ausblendbar, ähnlich „Für dich“. Gilt erst mit „Speichern“ (auch die Reihenfolge, anders als bei „Für dich“).
- Wunschliste auf der Startseite: Abschnitt wie im Reiter „Bücher“ mit „Alle ansehen ›“. Sortierung selbst wählbar: „A–Z“ oder „Neueste zuerst“. Leer: „Du hast aktuell keine Bücher auf deiner Wunschliste“.
- Pille „Wunschliste“ hinter „Noch zu lesen“; Reihenfolge der Pillen im Blatt „„Für dich“ anpassen“ jederzeit änderbar.
- Bingo (0.18.6) und Filter nach Attributen (0.18.7) sind **nicht** Teil dieses Auftrags. Die Bereichsliste muss leicht um einen Bereich erweiterbar sein.

## Ausgestaltung (vom CEO mit dem Konzept bestätigt)
### Deine Startseite (REQ-178, Bilder 1–2)
- Zeile im Profil mit Pfeil, ohne Wert. Blatt von unten wie „„Für dich“ anpassen“: Ziehgriff, Titel „Deine Startseite“, „✕“, Zeilen mit Griff „≡“ und Haken, „Speichern“.
- Bereiche und Standardreihenfolge: „Gerade am Lesen“, „Wunschliste“, „Diese Woche“, „Jahresziel“, „Zitat des Tages“; alle eingeblendet, auch nach dem Update.
- Haken, Reihenfolge und Sortierung sind Entwurf bis „Speichern“. „✕“, Abdunklung, Herunterziehen und Android-Zurück verwerfen alles. Mindestens ein Bereich bleibt sichtbar, Hinweis „Mindestens ein Abschnitt muss sichtbar sein“ wie REQ-114.
- Ausgeblendete behalten ihren Platz. Ein künftig neuer Bereich ist sichtbar und erscheint an seinem Standardplatz (hinter seinem Vorgänger der Standardreihenfolge). Unbekannte gespeicherte Kennungen werden ignoriert.
- Dauerhaft gespeichert über die Repository-Schnittstelle (ADR-0002).

### Wunschliste (REQ-179, Bilder 3–5)
- Enthält alle Bücher mit Lesestatus *Wunschliste*. Überschrift im Stil der Startseite („Gerade am Lesen“), Cover waagerecht scrollbar mit Titel wie „Noch zu lesen“ (REQ-009). Antippen öffnet die Buchdetails, Zurück führt zur Startseite. Leer: nur Überschrift und Hinweistext ohne Funktion, kein „Alle ansehen“.
- „Alle ansehen ›“ öffnet die Übersicht „Wunschliste“; Zurück bzw. der Reiter „Start“ führt zur Startseite zurück. Die Pille „Wunschliste“ auf der Seite „Bücher“ öffnet dieselbe Übersicht mit Suche, Anzahl, Raster/Liste. Leere Übersicht: derselbe Hinweistext.
- Sortierung „A–Z | Neueste zuerst“ steht im Blatt „Deine Startseite“ unter der Zeile „Wunschliste“, Voreinstellung „Neueste zuerst“, auch bei ausgeblendeter Wunschliste bedienbar. Gilt für Startseite und Übersicht. Der Sortierknopf der Übersicht zeigt die aktive Sortierung und schaltet sie um; das wird sofort gespeichert (**Auslegung SM**).
- „Neueste zuerst“: Zeitpunkt, zu dem das Buch auf die Wunschliste kam (neu angelegt mit diesem Status oder Statuswechsel). Verlässt es die Wunschliste, entfällt der Zeitpunkt; kommt es zurück, gilt der neue. Bücher ohne Zeitpunkt (Bestand) stehen hinter denen mit Zeitpunkt, untereinander nach Anlagereihenfolge, neueste zuerst. Gleicher Zeitpunkt: A–Z.
- Statistik, Bibliothekswert, „Noch zu lesen“ und alle anderen Listen ändern sich nicht.

### Pillen (REQ-180, Bild 6)
- Blatt „„Für dich“ anpassen“ bekommt unter dem Titel die Umschaltung „Abschnitte | Pillen“, geöffnet immer mit „Abschnitte“. „Abschnitte“ wie bisher.
- „Pillen“: alle fünf Pillen mit Griff, ohne Haken. Ziehen gilt sofort und wird sofort gespeichert, wie REQ-155. „Speichern“ bleibt sichtbar, übernimmt die Haken der Abschnitte wie bisher und schließt.
- Reihenfolge gilt auf der Seite „Bücher“ und in den Übersichten. „Für dich“ bleibt beim Öffnen der Seite aktiv, egal an welcher Stelle; die aktive Pille wird sichtbar gescrollt. Neue Pillen künftig am Ende.

### Update-Fenster, Einträge 0.18.5 (Entwurf SM, Freigabe durch CEO offen)
- **Deine Startseite:** Im Profil legst du fest, was auf der Startseite steht und in welcher Reihenfolge.
- **Wunschliste:** Deine Wunschbücher siehst du jetzt auf der Startseite und über eine eigene Pille bei „Bücher“.
- **Pillen sortieren:** Die Reihenfolge änderst du bei „Bücher“ über das Reglersymbol unter „Pillen“.

## Schnittstellen-Absprache Entwickler / Tester
- `src/domain/startbereiche.ts`: `STARTBEREICHE` (`{ id, name }[]`, ids `lesen`, `wunschliste`, `woche`, `jahresziel`, `zitat`), `startbereicheOrdnen(gespeichert: readonly string[] | undefined): string[]`.
- `src/domain/wunschliste.ts`: `type WunschSortierung = 'az' | 'neueste'`, `wunschlisteSortiert(buecher: readonly Buch[], sortierung: WunschSortierung): Buch[]` (Eingabe in Anlagereihenfolge), `wunschZeitpunktSetzen(vorher: Buch | undefined, neu: Buch, jetzt: Date): Buch`.
- Buchfeld `wunschlisteSeit?: string` (ISO-Zeitpunkt); SQLite Migration 24, Spalte `wunschliste_seit` (TEXT, NULL). Das Setzen geschieht zentral, sodass alle Wege (Anlegen, Statusmenü, Buchdetails) es erfassen.
- Speicherung von Auswahl, Reihenfolge, Sortierung und Pillenreihenfolge über den vorhandenen Einstellungs-/Ansichtsspeicher (wie REQ-114/155), Schlüssel `startAusgeblendet`, `startReihenfolge`, `wunschlisteSortierung`, `filterReihenfolge` (Listen als JSON-Text).
- Kennungen: `[data-profil-zeile="deine-startseite"]`, `[data-blatt-startseite]`, `[data-startseite-zeile="<id>"]`, `[data-startseite-griff="<id>"]`, `[data-startseite-bereich="<id>"]` (role checkbox), `[data-wunsch-sortierung="az|neueste"]` (aria-pressed), `[data-startseite-speichern]`, `[data-startseite-schliessen]`; Startseite `[data-start-abschnitt="wunschliste"]`, `[data-wunschliste-leer]`, `[data-wunschliste-alle]`; Pille `[data-filter="wunschliste"]`; Umschaltung `[data-fuer-dich-reiter="abschnitte|pillen"]` (role tab, aria-selected), Pillenzeilen `[data-pillen-zeile="<filter-id>"]`, Griff `[data-pillen-griff="<filter-id>"]`. Griffe auch per Pfeiltasten wie REQ-155.
- `package.json`, `package-lock.json` 0.18.5; Eintrag in `src/domain/aenderungen.ts`.

## Risiken
- Speicherwege, die das ganze Buch aus geladenem Stand schreiben, dürfen `wunschlisteSeit` nicht verlieren.
- Sortieren per Griff nicht doppelt bauen: Logik aus `BlattFuerDich` gemeinsam nutzen.
