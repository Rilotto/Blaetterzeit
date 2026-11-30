# Sprint 14 – Testbericht

## Paket A – REQ-122 Logo-Auswahl, Anpassung REQ-066 und REQ-113

**Tests:** `tests/acceptance/REQ-122-logo-auswahl.test.tsx` (42 Tests, Tags `[REQ-122/AK-1]` bis `[REQ-122/AK-8]`). Angepasst wurden die Alttests `REQ-066-profil-abschnitt-app.test.tsx` (AK-1, Zeilen der Karte) und `REQ-113-profil-versionsinfo.test.tsx` (AK-1, „Versionsinfo“ als letzte Zeile direkt unter „Logo“).
**Lokaler Lauf (nur der aktuelle Auftrag):** `npx vitest run` mit REQ-122, REQ-066, REQ-113, REQ-120, REQ-067 und `tests/unit/logoAuswahl.test.tsx` → 6 Dateien, 127/127 grün. Grobtests REQ-066/113/120: 2/2 grün. `tsc --noEmit` und `oxlint` ohne Befund. Die volle Suite läuft nur in der CI und ist noch nicht gelaufen.

| AK | Ergebnis | Geprüft |
|---|---|---|
| AK-1 | bestanden (teilweise, siehe Reihenfolge) | Zeilen nur aus {Design, Regalbretter, Logo, Versionsinfo} in REQ-Reihenfolge; „Logo“ direkt vor der letzten Zeile „Versionsinfo“; „Herbst ›“; Gestaltung wie „Design“; ungültiger gespeicherter Wert ergibt Herbst |
| AK-2 | bestanden | Blatt mit Ziehgriff, Titel, X und ohne Pille; genau Herbst und Winter mit Bild links; kein Frühling oder Sommer; Haken `var(--bz-farbe-primaer)` an Herbst |
| AK-3 | bestanden | Haken wandert; Zeile „Winter ›“ ohne Neustart; nach Neustart der App (gleiches Repository) weiter Winter; Rückwechsel; das aktive Logo erneut antippen speichert nicht |
| AK-4 | bestanden | Attrappe `logoWechsler`: Winter und danach Herbst ergibt genau `LogoWinter`, `LogoHerbst`; das aktive bzw. doppelte Antippen fordert nichts an; die Wahl ist vor `setzen` gespeichert; kein selbsttätiger Wechsel beim Laden |
| AK-5 | bestanden | Web: Umstellung ohne Fehler oder Warnung; Web-Hinweis unter der Liste |
| AK-6 | bestanden | Android-Hinweis unter der Liste, kein Web-Hinweis |
| AK-7 | bestanden | Schließen über X, Ziehen und Zurück-Taste (popstate): Profil sichtbar, Winter bleibt; Grenzfall: 5 px Ziehen schließt nicht |
| AK-8 | bestanden | Adaptive Icon Winter eckig und rund, Hintergrund hell und nicht weiß, Vordergrund 108–432 px nach den Prüfungen aus REQ-120 AK-3–5, Legacy 48–192 px nach AK-6, Icon verschieden vom Herbst-Icon; Vorlage 1254², README/Skript `--logo winter`; Manifest: MainActivity ohne LAUNCHER, genau `.LogoHerbst` aktiv (`ic_launcher`), `.LogoWinter` deaktiviert; Aliase in Manifest, Plugin und `logos.ts` gleich |
| AK-9 | manuell, offen | Geräteprüfung durch den CEO auf dem S23 Ultra steht aus |

**Reihenfolge „Regalbretter“:** Die Zeile kommt erst mit Paket C. Die Tests prüfen jetzt die REQ-Reihenfolge der vorhandenen Zeilen und erlauben „Regalbretter“ nur zwischen „Design“ und „Logo“. Dass die Zeile *vorhanden* ist und *direkt* zwischen „Design“ und „Logo“ steht, muss der Test zu REQ-125 AK-1 (Paket C) prüfen. Bis dahin gelten REQ-066 AK-1 und REQ-122 AK-1 nur als vorläufig bestanden.

**Gegenprobe (3 Fehler, Kern):** Speichern in `logoUebernehmen` entfernt (8 rot), Laden ignoriert die gespeicherte Wahl (2 rot), Alias-Wahl fest auf das erste Logo (2 rot). Alle 3 wurden erkannt.

**Diff-Review** (`src/profil/*`, `ProfilAnsicht.tsx`, Manifest, `AppLogoPlugin.java`, `MainActivity.java`, Icon-Skript): Ich habe keine Fehler gefunden. Manifest: genau ein LAUNCHER-Alias aktiv, Standard Herbst. Erst wird gespeichert, dann gewechselt. Das Plugin schaltet zuerst den neuen Alias ein und dann die übrigen aus. `aktiv()` liefert ohne ausdrückliche Einstellung den Standard Herbst. Risiken:
1. Wirft `setzen` auf dem Gerät einen Fehler, zeigt die Zeile im laufenden Betrieb „Winter“, obwohl das Icon Herbst bleibt. Es wird nur `console.warn` ausgegeben. Beim nächsten Start gleicht `logoLaden` das an das tatsächliche Icon an.
2. Auf Android gilt beim Start der native Alias vor dem gespeicherten Wert. Das ist sinnvoll, zum Beispiel bei einer Backup-Wiederherstellung nach einer Neuinstallation, wird aber nur über eine Attrappe geprüft. Das echte Verhalten zeigt erst AK-9.
3. Wird während des Wechsels kurz die App geschlossen (Samsung), lässt sich das nur auf dem Gerät prüfen (AK-9).

**Empfehlung:** REQ-122 ist freigabefähig, sobald die CI grün ist und der CEO AK-9 abgenommen hat. REQ-066 und REQ-113 erst, nachdem Paket C die Zeile „Regalbretter“ geliefert hat und der Test zu REQ-125 AK-1 grün ist.

## Paket B – S14-2 Mehr Cover (REQ-118, REQ-119), S14-3 Paperback/Standardmaße (REQ-058, REQ-062, REQ-072, REQ-073, REQ-077, REQ-115)

**Tests:** neu in `REQ-118-cover-online-suchen.test.tsx` (Block „Sprint 14“, AK-18 bis AK-23, dazu AK-7/AK-16 neu gefasst), `REQ-119` (AK-2 bis AK-4 Cover-Suche, AK-8 beide Fenster, Daten und UI), `REQ-058` (AK-10, AK-11 mit IndexedDB im Stand Version 10), `REQ-062` (AK-10 Paperback, „kart.“ nach Höhe inkl. 20,0/19,9 cm), `REQ-077` (Paperback 13,8 × 21,8, Taschenbuch 12,0 × 19,0, AK-9), `REQ-115` (12,0 : 19,0, Taschenbuch → Paperback). Alttests angepasst: acceptance REQ-072, REQ-073, REQ-076, REQ-117, grob REQ-072, REQ-073, REQ-077. Der grep nach „Weiß ich nicht“/`weissNicht`/138/218/13,8/21,8 in `tests/` findet nur noch beabsichtigte Stellen (Migration, Paperback) und Unit-Tests des Entwicklers.
**Lokaler Lauf:** 23 Dateien (acceptance und grob der genannten REQs, REQ-116, REQ-117, Contract-Migration, Unit Cover-Suche) → 431/433 grün, 2 rot (F1). `tsc --noEmit` und `oxlint` ohne Befund. Die volle Suite läuft nur in der CI.

| REQ / AK | Ergebnis |
|---|---|
| REQ-118 AK-1 bis AK-17 (inkl. AK-7 Beschriftung, AK-8 12,0 : 19,0, AK-16) | bestanden |
| REQ-118 AK-18, AK-19, AK-20, AK-21, AK-23 | bestanden (AK-19 siehe Abweichung A1) |
| REQ-118 AK-22 Mehr laden | **nicht bestanden** (F1) |
| REQ-119 AK-2 bis AK-4, AK-8 | bestanden |
| REQ-058 AK-4, AK-10, AK-11 | bestanden |
| REQ-062 AK-10 | bestanden |
| REQ-072, REQ-073, REQ-077 (Beispielwerte, Paperback), REQ-115 | bestanden |

**F1 (REQ-118 AK-22, Mehr laden, Kernlogik):** Jede Seite wird in `coverSucheMit` neu gemischt und beginnt wieder mit der DNB. Die Abwechslung reißt deshalb an der Seitengrenze ab, und die Gesamtreihenfolge weicht von der Regel ab. Reproduktion: DNB liefert D1–D18, Open Library O1–O17 (alle mit Cover), dann „Mehr laden“ zweimal antippen. Erwartet: D1, O1, …, D8, **O8, D9**, …, D17, O17, D18. Tatsächlich: Seite 1 endet mit D8, Seite 2 beginnt mit **D9, O8**, das Ende lautet D17, O15, D18, O16, O17. Rote Tests: `[REQ-118/AK-22] Datenebene: 35 Cover …` und `[REQ-118/AK-22] UI: 35 Cover …`.

**A1 (AK-19, an den Scrum Master):** Open Library lädt die Ausgaben je Werk mit `limit=100` und fragt höchstens 50 Werke an. Dass schrittweise nachgeladen wird (4 Werke je Schritt), deckt die Auslegung „darf weitere Ausgaben erst beim Antippen nachladen“ ab. Die Grenze von 100 Ausgaben verletzt dagegen den Wortlaut „alle Ausgaben“: Beliebte Werke wie Harry Potter haben mehrere hundert. Zu entscheiden ist zwischen zwei Wegen: weiter blättern (`offset`) oder die Grenze als Auslegung in das REQ aufnehmen (Anforderungsmanager).

**Risiken:**
1. Die Sprache wird schon in der Anfrage gefiltert (DNB `spr=`, Open Library `language:`). Datensätze ohne Sprachangabe liefern die Dienste deshalb in der Regel gar nicht erst aus. AK-20 wirkt damit praktisch nur bei den Ausgaben aus `editions.json`. Ob das die Absicht des CEO („mehr Treffer“) erfüllt, sollte der Anforderungsmanager klären.
2. Bei der DNB-Suche per ISBN bekommen alle gelieferten Datensätze die Cover-Adresse der gesuchten ISBN. Mehrere Datensätze fallen dadurch zu einem einzigen Cover zusammen. Das ist fachlich vertretbar, weil das Bild dasselbe ist.
3. Ladezeit im Mobilnetz: Je Schritt werden bis zu 4 Anfragen an `editions.json` gestellt, jede mit bis zu 100 Einträgen.

**Diff-Review** (formatzuordnung, treffer, suche, CoverSuchfenster, Suchfenster, ausgabe, buch, masse, Migrationen): Die Migrationen SQLite 13 und IndexedDB 11 sind korrekt, dauerhaft und lassen sich wiederholt ausführen. `buchAusDaten` fängt Import und Demodaten ab. Die Formatzuordnung ist zentral und folgt der Grenze ≥ 200 mm. Duplikate werden über die URL und die Ausgabe je Quelle erkannt. Über Quellen hinweg wird bei gleicher URL die DNB bevorzugt. Weitere Fehler außer F1 habe ich nicht gefunden.

**Gegenprobe (4 Fehler, Kern):** Migration IndexedDB ohne `update` (1 rot), Paperback-Grenze `>` statt `≥` (2 rot), Duplikat-Schlüssel ohne Ausgabe (2 rot), Paging `weitere: false` (4 rot). Alle 4 wurden erkannt.

**Empfehlung:** S14-3 (REQ-058, REQ-062, REQ-072, REQ-073, REQ-077, REQ-115) ist freigabefähig, sobald die CI grün ist. S14-2 (REQ-118, REQ-119) ist **nicht freigabefähig**, bis F1 behoben und A1 entschieden ist.

## Paket C – REQ-123 Übersicht „Gelesen <Jahr>“, REQ-124 Regalbrett, REQ-125 Regalbretter, Anpassung REQ-104 und REQ-121

**Neue Tests:** `tests/acceptance/REQ-123-uebersicht-gelesene-buecher.test.tsx` (16), `REQ-124-jahresziel-regalbrett.test.tsx` (21), `REQ-125-profil-regalbretter.test.tsx` (11). REQ-104 um AK-6 und AK-7 ergänzt, REQ-121 um AK-7.
**Angepasste Alttests:** REQ-104 fein (Text „… Büchern in <Jahr>“; mit Ziel Blatt über die Profilzeile), `tests/grob/REQ-104` (Regex), REQ-121 AK-1 (Karte jetzt 2 Zeilen), `tests/unit/startseite`, `startseiteAnsicht`, `logoAuswahl`. REQ-066, REQ-113 und REQ-122 AK-1 prüfen jetzt die vollständige Reihenfolge Design, Regalbretter, Logo, Versionsinfo. Damit ist der Vorbehalt aus Paket A erledigt.

| REQ | AKs | Ergebnis |
|---|---|---|
| REQ-123 | AK-1 bis AK-7 | bestanden |
| REQ-124 | AK-1 bis AK-10 | bestanden (AK-6 Ausblendung mit vorgetäuschtem Layout, jsdom hat keins; AK-9 über feste Farbwerte statt Designwechsel) |
| REQ-125 | AK-1 bis AK-7 | bestanden |
| REQ-104 | AK-1 bis AK-7 | bestanden |
| REQ-121 | AK-1 bis AK-7 | bestanden |
| REQ-066 / REQ-113 / REQ-122 | AK-1 Reihenfolge | bestanden |

**Lokal:** 16 betroffene Dateien, 229/229 grün; `tsc -b` und `oxlint` ohne Fehler. Die volle Suite läuft nur in der CI.
**Gegenprobe (4 Fehler, alle erkannt):** Sortierung umgekehrt (7 rot), Höhe nicht proportional (3 rot), Variante nicht gespeichert (4 rot), Kachel öffnet mit Ziel das Blatt (16 rot).
**Fehler:** keine.
**Auslegungen des Entwicklers:** Alle passen zum REQ. E-Book und Hörbuch stehen immer im Taschenbuchformat (REQ: ohne Einschränkung). Das Datum „Nov. 2026“ hat dasselbe Format wie die Zeile „Beendet am“ (beendetText). Es ersetzt in der Liste den Status-Chip, das deckt die Auslegung „an der Stelle der übrigen Angaben“. Der Maßstab 0,4 px/mm (höchstens 104 px) ist im REQ nicht festgelegt.
**Risiken:** Die Kachelzahl X (Statistik-Zählung) und die Liste, die Linie und das Regal (`beendeteBuecherImJahr`) werden getrennt berechnet. Heute stimmen sie überein, sie können aber auseinanderlaufen. Die Kachel ist `role=button` und enthält Buch-Buttons (verschachtelte Bedienelemente, A11y). Android-Zurück in der Übersicht und in der 3D-Ansicht aus dem Regal ist nicht automatisch getestet. Das Datum zeigt nur Monat und Jahr, das ist für den CEO-Blick wichtig.
**Empfehlung:** REQ-123, REQ-124, REQ-125 sowie REQ-104, REQ-121, REQ-066 und REQ-113 sind freigabefähig, sobald die CI (`npm run verify`) grün ist. Die optische Ausführung von REQ-125 prüft der CEO im Prototyp.
