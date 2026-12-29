---
id: REQ-113
titel: Seite „Profil“ – Zeile „Versionsinfo“ im Abschnitt „App“, Version nicht änderbar, aus einer einzigen Versionsquelle
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **in der App sehen, welche Version installiert ist**, damit **ich bei Rückmeldungen und Updates weiß, auf welchem Stand ich bin**.

CEO (wörtlich, 2026-11-25): „in dieser ist immer die jeweilige Appversion fest hinterlegt und kann auch nicht geändert werden manuell. Die App hat aktuell 0.11“. Die Zeile heißt „Versionsinfo“ und steht in Profil › App.

Beauftragt vom CEO (wörtlich, 2026-11-25): „okay, setze bitte Sprint 11 um als Prototypen“. Die Auslegungen unten hat er ohne Gegenrede stehen lassen.

## Anforderung (Satzschablone)

- Das System muss in der Karte des Abschnitts „App“ der Seite „Profil“ (REQ-066) als letzte Zeile, unter „Autorennamen“ (REQ-156), eine Zeile „Versionsinfo“ darstellen (Reihenfolge Design, Hintergrundbild, Regalbretter, Charakterkarten, Buchschatten, Deine Startseite, Logo, Autorennamen, Versionsinfo; CEO 2026-11-30, **Auslegung**: „Autorennamen“ an REQ-156 angeglichen). Sie ist gestaltet wie die übrigen Zeilen der Karte, mit Pfeil „›“ hinter der Version (REQ-166).
- Das System muss in der Zeile rechts die Version der laufenden App anzeigen.
- Wenn der Nutzer die Zeile antippt, muss das System das Fenster „Versionsinfo“ mit den Änderungen öffnen (REQ-166). Der Nutzer kann die Version in der App nicht ändern.
- Anzeigeformat (**Auslegung**): „<Hauptversion>.<Nebenversion>“, z. B. „0.11“. Die dritte Stelle (Patch) wird nur angezeigt, wenn sie größer als 0 ist, z. B. „0.11.2“.

**Randbedingung: eine einzige Versionsquelle (Auslegung)**
- Die Version wird an genau einer Stelle im Projekt gepflegt: im Feld `version` der `package.json`. Die angezeigte Version, der `versionName` der Android-APK und das Release-Tag werden daraus abgeleitet, damit sie nie auseinanderlaufen.
- Aktueller Stand: 0.19.1, angezeigt „0.19.1“.

## Akzeptanzkriterien

### AK-1 Zeile „Versionsinfo“ als letzte Zeile
- **Gegeben** die App ist geöffnet
- **Wenn** der Nutzer den Menüpunkt „Profil“ antippt
- **Dann** enthält die Karte im Abschnitt „App“ die Zeilen „Design“, „Hintergrundbild“, „Regalbretter“, „Charakterkarten“, „Buchschatten“, „Deine Startseite“, „Logo“, „Autorennamen“ und als letzte „Versionsinfo“
- **Und** die Zeile „Versionsinfo“ hat einen Pfeil „›“

### AK-2 Aktuelle Version 0.19.1
- **Gegeben** die zentrale Versionsquelle enthält 0.19.1
- **Wenn** die Seite „Profil“ angezeigt wird
- **Dann** zeigt die Zeile „Versionsinfo“ rechts als Version genau „0.19.1“ (Format nach AK-3)

### AK-3 Anzeigeformat
- **Gegeben** die zentrale Versionsquelle enthält 0.12.0 bzw. 0.11.2 bzw. 1.0.0
- **Wenn** die Seite „Profil“ angezeigt wird
- **Dann** zeigt die Zeile „0.12“ bzw. „0.11.2“ bzw. „1.0“

### AK-4 Version nicht änderbar
- **Gegeben** die Seite „Profil“ ist geöffnet
- **Wenn** der Nutzer die Zeile „Versionsinfo“ antippt
- **Dann** öffnet sich das Fenster „Versionsinfo“ (REQ-166) ohne Eingabefeld, und die Version ändert sich nicht

### AK-5 Eine einzige Quelle
- **Gegeben** das Projekt
- **Wenn** geprüft wird, woher die Versionsangaben stammen
- **Dann** sind die angezeigte Version und der `versionName` der Android-Konfiguration aus dem Feld `version` der `package.json` abgeleitet, und keine der beiden ist an anderer Stelle fest eingetragen
- **Und** ändert man nur `package.json` auf 0.12.0, zeigt die Zeile nach dem nächsten Build „0.12“

## Abgrenzung (nicht Teil dieses REQ)

- Build-Nummer oder Datum in der App. Die Änderungen je Version regeln REQ-165 und REQ-166.
- Prüfung auf neuere Versionen.

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).

## Abhängigkeiten

- **REQ-066:** Die Karte „App“ enthält künftig zwei Zeilen (AK-1 dort angepasst).
- **Release-Prozess** (`docs/release-prozess.md`, `npm run release:freeze -- <version> …`): Die dort übergebene Version soll zur Versionsquelle passen. Wie das abgesichert wird, legt der Entwickler fest.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-11-25 | Erstellt aus den gesammelten Punkten für Sprint 11. CEO (wörtlich): „in dieser ist immer die jeweilige Appversion fest hinterlegt und kann auch nicht geändert werden manuell. Die App hat aktuell 0.11“. Auslegungen (nur Anzeige ohne Pfeil, eine Quelle `package.json`, Anzeige ohne Patch-Stelle 0) vom CEO ohne Gegenrede. Eigene Auslegung: Position unter „Design“. Beauftragt (wörtlich): „okay, setze bitte Sprint 11 um als Prototypen“. Status „Abgestimmt“ | Anforderungsmanager |
| 2026-11-26 | Mini-Änderung: aktueller Stand und AK-2 auf 0.13.1 (Anzeige „0.13.1“). CEO (wörtlich): „in der App die Versionsinfo auf 0.13.1 upzudaten“. AK-3 unverändert. | Anforderungsmanager |
| 2026-11-30 | S14-1/S14-6: Position „Versionsinfo“ als letzte Zeile unter „Logo“ (Reihenfolge vom CEO am 2026-11-30 festgelegt). Anforderung, AK-1 geändert. Beauftragt (wörtlich): „alright, starte bitte mit der Umsetzung des Prototypen“. Status „Abgestimmt“ | Anforderungsmanager |
| 2026-11-30 | Sprint 14: Version 0.14.0 (Scrum Master). Mini-Änderung: aktueller Stand und AK-2 auf 0.14.0; Anzeige nach AK-3 „0.14“. | Anforderungsmanager |
| 2026-11-30 | S15-4: Reihenfolge um „Hintergrundbild“ (REQ-128) ergänzt. Anforderung, AK-1 geändert. Inhalte vom CEO am 2026-11-30 im Chat festgelegt. Beauftragt (wörtlich): „setze den Sprint 15 so jetzt um“. Status „Abgestimmt“ | Anforderungsmanager |
| 2026-12-02 | Version 0.16.0 für die Update-APK mit Sprint 15 und 16 (CEO: „Baue mir bitte die apk als update … mit Sprint 15 und 16“). Mini-Änderung: aktueller Stand und AK-2 auf 0.16.0; Anzeige nach AK-3 „0.16“. | Anforderungsmanager |
| 2026-12-08 | Mini-Änderung (0.16.1): Reihenfolge an REQ-156 angeglichen, „Versionsinfo“ bleibt letzte Zeile, jetzt unter „Autorennamen“ (**Auslegung**, abgeleitet aus REQ-156). Anforderung und AK-1 angepasst. Status unverändert | Anforderungsmanager |
| 2026-12-08 | Mini-Änderung: aktueller Stand und AK-2 auf 0.16.1 (Anzeige nach AK-3 „0.16.1“). AK-3 unverändert. | Anforderungsmanager |
| 2026-12-09 | Version 0.17.1. Mini-Änderung: aktueller Stand und AK-2 auf 0.17.1 (Anzeige nach AK-3 „0.17.1“). AK-3 unverändert. Status unverändert | Anforderungsmanager |
| 2026-12-16 | Version 0.17.2. Mini-Änderung: aktueller Stand und AK-2 auf 0.17.2 (Anzeige nach AK-3 „0.17.2“). AK-3 unverändert. Status unverändert | Anforderungsmanager |
| 2026-12-16 | Version 0.17.3. Mini-Änderung: aktueller Stand und AK-2 auf 0.17.3 (Anzeige nach AK-3 „0.17.3“). AK-3 unverändert. Status unverändert | Anforderungsmanager |
| 2026-12-22 | Mini-Änderung (0.18.1): Zeile mit Pfeil, Antippen öffnet die Änderungen (REQ-166); aktueller Stand und AK-2 auf 0.18.1 (Anzeige „0.18.1“). Titel, Anforderung, AK-1, AK-2, AK-4 und Abgrenzung angepasst, AK-3 und AK-5 unverändert. CEO 2026-12-22: „alles perfekt“, „ja bitte!“. Status unverändert | Anforderungsmanager |
| 2026-12-22 | Version 0.18.2. Mini-Änderung: aktueller Stand und AK-2 auf 0.18.2 (Anzeige nach AK-3 „0.18.2“). AK-3 unverändert. Status unverändert | Anforderungsmanager |
| 2026-12-22 | Version 0.18.3. Mini-Änderung: aktueller Stand und AK-2 auf 0.18.3 (Anzeige nach AK-3 „0.18.3“). AK-3 unverändert. Status unverändert | Anforderungsmanager |
| 2026-12-23 | Version 0.18.4. Mini-Änderung (Auslegung SM): aktueller Stand und AK-2 auf 0.18.4 (Anzeige nach AK-3 „0.18.4“). AK-3 unverändert. Status unverändert | Anforderungsmanager |
| 2026-12-25 | Version 0.18.5. Mini-Änderung: aktueller Stand und AK-2 auf 0.18.5; Zeilenreihenfolge in Anforderung und AK-1 um „Buchschatten“ (REQ-157, bisher nicht nachgezogen) und „Deine Startseite“ (REQ-178) ergänzt. AK-3 unverändert. Status unverändert | Anforderungsmanager |
| 2026-12-25 | Version 0.18.6. Mini-Änderung: aktueller Stand und AK-2 auf 0.18.6. AK-3 unverändert. Status unverändert | Anforderungsmanager |
| 2026-12-25 | Version 0.18.7. Mini-Änderung: aktueller Stand und AK-2 auf 0.18.7. AK-3 unverändert. Status unverändert | Anforderungsmanager |
| 2026-12-26 | Version 0.18.8. Mini-Änderung: aktueller Stand und AK-2 auf 0.18.8, Zeile „Charakterkarten“ (REQ-195) in Anforderung und AK-1 ergänzt. AK-3 unverändert. Status unverändert | Anforderungsmanager |
| 2026-12-27 | Version 0.19.0. Mini-Änderung: aktueller Stand und AK-2 auf 0.19.0. Status unverändert | Scrum Master |
| 2026-12-28 | Version 0.19.1. Mini-Änderung: aktueller Stand und AK-2 auf 0.19.1. Status unverändert | Scrum Master |
