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
