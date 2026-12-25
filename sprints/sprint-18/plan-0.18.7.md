# Sprint 18, Teil G – Version 0.18.7: Bücher filtern, Speicherwarnung

**Basis:** `main` nach PR #32 (0.18.6, 754a8c7). **Branch:** `sprint-18/teil-g`.
**Quelle:** Vorschläge des SM auf Bitte des CEO, Konzeptbilder gezeigt, Umsetzung am 2026-12-25 beauftragt („habe eben gemergt. Starte mit der Umsetzung“). Kein Prototyp, keine APK.
**Referenzen** in `docs/requirements/referenzen/`: `KONZEPT-018-7-filter.png` (Ansichten 1–3), `KONZEPT-018-7-ergebnis-warnung.png` (4–6). Bücher und Zahlen darin sind Beispiele. Bei Widerspruch gilt dieser Plan.
**Pflichtprüfungen:** kein Branch mit fehlendem Inhalt (`sprint-17/optik` bekannt). Höchste REQ-Nummer: 186.

| REQ | Inhalt |
|---|---|
| REQ-187 | Trichter und Blatt „Filter“: Eigenschaften auswählen |
| REQ-188 | Filterwirkung: Zusammenwirken, aktive Filter, Ergebnis, Dauer |
| REQ-189 | Warnung, wenn der Speicher nicht geöffnet werden kann |

(A) = Auslegung SM, dem CEO noch nicht einzeln gezeigt.

## Blatt „Filter“ (REQ-187)
- Trichter rund, neben dem Suchfeld, in allen Übersichten **mit Filterleiste** („Alle“, „Noch zu lesen“, „Gerade am Lesen“, „Wunschliste“). Nicht bei „Für dich“, geöffneten Listen und „Gelesen <Jahr>“ (A). Ganz ohne Bücher kein Trichter (A). Das Reglersymbol im Kopf bleibt unverändert.
- Blatt von unten im Stil des Tropes-Blatts: Titel „Filter“, „✕“, Abschnitte auf- und zuklappbar mit Anzahl der gewählten Werte, darunter „n Filter aktiv“, „Zurücksetzen“ und der Knopf „12 Bücher anzeigen“ / „1 Buch anzeigen“ / „0 Bücher anzeigen“, der bei jeder Änderung mitzählt (in der aktuellen Übersicht, einschließlich Suchtext (A)).
- Reihenfolge: Lesestatus, Genre, Tropes, Format, Sterne; darunter „Weitere Filter“ mit Inhaltswarnungen ausschließen, Seitenzahl, Beendet im Jahr, Autor, Erscheinungsjahr, Verlag, Sonderausgabe.
- Beim Öffnen aufgeklappt: Lesestatus, Genre, Format, Sterne. **Tropes und „Weitere Filter“ zugeklappt**, ebenso jeder Unterabschnitt darin, außer es ist darin etwas gewählt.
- Angeboten werden nur Werte, die bei irgendeinem Buch vorkommen (alle Bücher, nicht nur die der Übersicht (A)); gewählte Werte bleiben immer sichtbar. Abschnitte ohne Werte fehlen. Genres und Tropes in der Reihenfolge ihrer Auswahlfenster, Autor und Verlag A–Z, Jahre absteigend, Sterne 5 bis 1.
- Format: Hardcover, Paperback, Taschenbuch, Kleinformat, E-Book, Hörbuch. „Print“ zusätzlich, wenn es Print-Bücher ohne Unterformat gibt; es trifft alle Print-Bücher (A).
- Sterne: der Wert des Kriteriums „Sterne“, je Pille genau dieser Wert.
- Inhaltswarnungen: Hinweis „Bücher mit diesen Warnungen werden ausgeblendet.“; gewählte Pillen durchgestrichen, Rahmen und Schrift Primär.
- Seitenzahl: zwei Zahlenfelder „von“ und „bis“, jedes für sich nutzbar; vertauschte Werte gelten umgekehrt (A).
- Erst der Knopf übernimmt. „✕“, Ziehen, Abdunklung und Android-Zurück verwerfen (A). „Zurücksetzen“ leert die Auswahl im Blatt.

## Wirkung (REQ-188)
- Verschiedene Eigenschaften müssen alle passen. Innerhalb einer Eigenschaft reicht ein Treffer. **Tropes: alle gewählten müssen passen.** Ein Buch ohne Angabe passt nicht auf einen Filter dieser Eigenschaft.
- **Inhaltswarnungen schließen aus:** Jedes Buch mit mindestens einer gewählten Warnung verschwindet. Bücher ohne Angabe bleiben sichtbar; dann steht der Hinweis „n davon ohne Angabe zu Inhaltswarnungen“ **direkt unter der Anzahlzeile** (Abweichung vom Bild, damit er bei vielen Büchern nicht übersehen wird). „Nichts, wovor zu warnen ist“ zählt als Angabe.
- Ein Filterstand für alle Übersichten. Er bleibt beim Wechsel von Pille und Reiter und beim Öffnen eines Buches; nach Neustart der App leer, nicht gespeichert.
- Trichter mit aktiven Filtern: Rahmen und Symbol Primär, Anzahl als Plakette (nicht über dem Symbol). Seitenzahl zählt als ein Filter.
- Aktive Filter als Pillen unter der Suche (umbrechend), Antippen entfernt sofort. Texte: Wert selbst; „5 Sterne“/„1 Stern“; „Ohne: Animal death“; „ab 200 Seiten“, „bis 400 Seiten“, „200–400 Seiten“; „Beendet 2026“; „Erschienen 2019“.
- Anzahlzeile, Suche, Sortierung, Raster/Liste wirken auf das gefilterte Ergebnis.
- Kein Treffer trotz Büchern: „Kein Buch passt zu deinen Filtern“ mit „Filter zurücksetzen“ (nur bei aktiven Filtern; ohne Filter bleiben die bisherigen Leertexte). Der Suchtext bleibt dabei stehen (A). Findet der Buchfilter Bücher, aber der Suchtext darin nichts, gilt der bisherige Leertext der Suche.

## Speicherwarnung (REQ-189)
- Lässt sich die Datenbank in der **Android-App** nicht öffnen, versucht die App es einmal selbst erneut. Scheitert auch das, erscheint bildschirmfüllend, ohne Navigation: „Deine Bücher konnten nicht geladen werden“, „An deinen gespeicherten Daten wurde nichts geändert.“, „Erneut versuchen“, Karte „Hilft das nicht? Starte dein Handy neu und öffne die App noch einmal. **Bitte die App nicht deinstallieren**, sonst gehen deine Daten verloren.“ Keine Worttrennung in dieser Ansicht (einzige Ausnahme zu REQ-111). Farbdesign und Schrift wie vom Nutzer gewählt: Einstellungen liegen in `localStorage` und sind auch ohne Datenbank lesbar.
- Bis der Speicher offen ist, startet kein anderer Teil der App (keine Seite, kein Update-Fenster, keine Ersteinrichtung), damit nichts angelegt oder überschrieben wird. Die Datenbank wird dabei nie gelöscht oder neu angelegt.
- „Erneut versuchen“ öffnet erneut; bei Erfolg startet die App normal, während des Versuchs ist der Knopf inaktiv.
- In der Android-App entfällt damit der stille Rückfall auf den Arbeitsspeicher bei allen **Datenbank-Speichern**. Einstellungen und gemerkte Ansichten (`localStorage`) behalten den Rückfall, weil dort nur Darstellung verloren gehen kann. Im Web-Prototyp bleibt er (REQ-034 AK-7) (A).
- Kein Zeitlimit: Lange Migrationen dürfen keine Warnung auslösen (A).

### Nachtrag nach dem Test (2026-12-25)
- Zum Öffnen gehört in Android auch, dass sich die Bücher lesen lassen. Scheitert das Lesen, gilt der Speicher als nicht geöffnet (gleiche Warnung, gleiche Versuche).
- Jede Migration lässt sich nach einem Abbruch an beliebiger Stelle wiederholen, ohne Daten zu verlieren.
- Dauert das Öffnen länger als 2 Sekunden, steht mittig „Einen Moment, deine Bücher werden vorbereitet …“ (`[data-speicher-laedt]`), bei Erfolg oder Warnung verschwindet der Text.
- Ein nicht lesbares Bild lässt nur sein eigenes Cover fehlen (Platzhalter), nicht die der ganzen Seite.

## Schnittstellen-Absprache (Entwickler und Tester verbindlich)
- Domain `src/domain/buchfilter.ts`: `interface Buchfilter { status: LesestatusId[]; genres: string[]; tropes: string[]; formate: string[]; sterne: number[]; ohneWarnungen: string[]; seitenVon?: number; seitenBis?: number; beendetJahre: number[]; autoren: string[]; erscheinungsjahre: number[]; verlage: string[]; sonderausgaben: string[] }`, `LEERER_FILTER`, `filterAnwenden(buecher, filter): Buch[]`, `filterAnzahl(filter): number`, `ohneWarnungsangabe(buecher): number`. Format-Werte: `print|hardcover|paperback|taschenbuch|kleinformat|ebook|hoerbuch`. Autoren-Wert: „Nachname, Vorname“ intern, Anzeige wie überall.
- Kennungen: Trichter `[data-filter-trichter]` mit `data-anzahl`; Blatt `[data-blatt-filter]`; Abschnitt `[data-filter-abschnitt="status|genres|tropes|format|sterne|weitere|warnungen|seiten|beendet|autor|erschienen|verlag|sonderausgabe"]`, erster Knopf darin klappt (`aria-expanded`); Wert `[data-filter-wert="<Wert>"]` (`aria-pressed`); `input[data-filter-seiten="von|bis"]`; `[data-filter-aktiv]` („n Filter aktiv“); `[data-filter-zuruecksetzen]`; `[data-filter-anwenden]`. Aktive Filter `[data-aktive-filter]` mit Knöpfen `[data-filter-pille]` (`aria-label` „Filter … entfernen“); `[data-filter-hinweis]`; `[data-filter-leer]` mit `[data-filter-leer-zuruecksetzen]`.
- App: neue Eigenschaft `speicherOeffnen?: () => Promise<void>` (Standard: Android öffnet die Datenbank, Web sofort bereit). Warnung `[data-speicherwarnung]` mit `[data-speicher-erneut]`.

## Update-Fenster 0.18.7 (Entwurf, Freigabe durch den CEO offen)
- **Filter:** Finde Bücher nach Genre, Tropes, Format, Sternen und mehr. Tippe dafür auf den Trichter neben der Suche.
- **Inhaltswarnungen:** Blende Bücher mit Themen aus, die du nicht lesen möchtest.
- **Sicherheit:** Kann die App deine Bücher einmal nicht laden, sagt sie dir jetzt Bescheid.
