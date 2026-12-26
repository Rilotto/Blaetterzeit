---
id: REQ-122
titel: Profil – Zeile „Logo“ und Fenster „Logo“ zur Wahl des App-Symbols (Herbst, Winter)
status: In Umsetzung
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **im Profil zwischen mehreren Logos wählen, die dann als App-Symbol auf meinem Startbildschirm erscheinen**, damit **die App zur Jahreszeit bzw. zu meinem Geschmack passt**.

CEO (2026-11-30, im Chat festgelegt): Im Profil, Abschnitt „App“, eine neue Zeile „Logo“ mit der aktuellen Wahl rechts („Herbst ›“). Antippen öffnet ein Fenster wie „Design“: Logos untereinander, je Logo-Bild und rechts daneben die Bezeichnung, Reihenfolge Frühling, Sommer, Herbst, Winter; nur vorhandene Logos erscheinen (jetzt Herbst = bisheriges App-Logo, Winter = `assets/logo/app-logo-winter.png`). Antippen übernimmt die Wahl: Das App-Symbol auf dem Startbildschirm des Android-Handys wechselt. Nur manueller Wechsel, Wahl dauerhaft gespeichert, Ausgangszustand Herbst, nach Neuinstallation wieder Herbst.

## Anforderung (Satzschablone)

**Zeile „Logo“**
- Das System muss in der Karte „App“ der Seite „Profil“ (REQ-066) die Zeile „Logo“ zwischen „Deine Startseite“ (REQ-178) und „Autorennamen“ (REQ-156) anzeigen (**Auslegung**: an REQ-156 angeglichen), gestaltet wie die Zeile „Design“, mit Pfeil.
- Das System muss rechts in der Zeile die Bezeichnung des aktiven Logos mit Pfeil anzeigen, z. B. „Herbst ›“.
- Wenn der Nutzer die Zeile antippt, muss das System das Fenster „Logo“ öffnen.

**Fenster „Logo“**
- Das System muss das Fenster als von unten eingeblendetes Blatt mit Ziehgriff, Titel „Logo“ und X-Schaltfläche darstellen, im selben Stil wie das Fenster „Design“ (REQ-067), ohne Umschaltpille und ohne Live-Vorschau (**Auslegung**).
- Das System muss die vorhandenen Logos untereinander anzeigen, je Zeile links das Logo-Bild (verkleinert) und rechts daneben die Bezeichnung.
- Reihenfolge: Frühling, Sommer, Herbst, Winter. Es erscheinen nur Logos, die im Projekt vorhanden sind. Derzeit: „Herbst“ (Vorlage `assets/logo/app-logo.png`, REQ-120) und „Winter“ (Vorlage `assets/logo/app-logo-winter.png`).
- Die Liste der Logos wird zentral geführt; ein später ergänztes Logo (z. B. Frühling, Sommer) erscheint an seinem Platz der Reihenfolge, ohne dass dieser REQ geändert werden muss (**Auslegung**).
- Das System muss das aktive Logo mit einem Haken in der Farbrubrik „Primär“ markieren, wie die aktive Wahl im Fenster „Design“ (REQ-068) (**Auslegung**).
- Das System muss unter der Liste in kleiner Schrift den Hinweis „Beim Wechsel kann sich die App kurz schließen und das neue Symbol einige Sekunden brauchen.“ anzeigen (**Auslegung**: knapper Hinweis wegen des Verhaltens auf Samsung-Geräten). Im Web-Build lautet der Hinweis stattdessen „Das App-Symbol wechselt nur in der Android-App.“ (**Auslegung**).
- Wenn der Nutzer X antippt, das Blatt am Ziehgriff herunterzieht oder die Android-Zurück-Taste betätigt, muss das System das Fenster schließen; die getroffene Wahl bleibt erhalten, es gibt kein „Sichern“ (wie REQ-067).

**Wahl übernehmen**
- Wenn der Nutzer ein Logo antippt, muss das System es sofort als aktives Logo übernehmen, die Wahl dauerhaft über die Repository-Schnittstelle (ADR-0002) speichern, den Haken versetzen und die Zeile „Logo“ aktualisieren. Antippen des bereits aktiven Logos ändert nichts.
- In der Android-App muss das System beim Übernehmen das Launcher-Icon auf das gewählte Logo umstellen. Das Icon für „Winter“ muss genauso aufgebaut sein wie das für „Herbst“ nach REQ-120: Adaptive Icon (Hintergrund-Ebene Pergamentfläche, Vordergrund-Ebene Motiv in der Safe Zone, alle Dichten) und Legacy-Icons eckig und rund in allen Dichten, aus der Vorlage `assets/logo/app-logo-winter.png` reproduzierbar erzeugt. Die Pergamentfarbe der Hintergrund-Ebene richtet sich nach dem Grund der Winter-Vorlage (**Auslegung**).
- Das System wechselt das Logo nur auf Wahl des Nutzers, nie selbsttätig (z. B. nicht nach Datum oder Jahreszeit).
- Im Web-Build (Prototyp im Browser) gibt es kein Launcher-Icon: Das System speichert und zeigt die Wahl wie oben, ein Icon-Wechsel findet nicht statt (**Auslegung**).

**Ausgangszustand**
- Ohne gespeicherte Wahl ist „Herbst“ aktiv, und das Launcher-Icon ist das Herbst-Logo (REQ-120). Das gilt auch nach einer Neuinstallation der App.

## Akzeptanzkriterien

### AK-1 Zeile „Logo“ in der Karte „App“
- **Gegeben** es gibt keine gespeicherte Logo-Wahl
- **Wenn** der Nutzer die Seite „Profil“ öffnet
- **Dann** zeigt die Karte „App“ die Zeilen „Design“, „Hintergrundbild“, „Regalbretter“, „Charakterkarten“, „Buchschatten“, „Deine Startseite“, „Logo“, „Autorennamen“, „Versionsinfo“ in dieser Reihenfolge
- **Und** die Zeile „Logo“ zeigt rechts „Herbst ›“

### AK-2 Fenster „Logo“ mit vorhandenen Logos
- **Gegeben** die Seite „Profil“
- **Wenn** der Nutzer die Zeile „Logo“ antippt
- **Dann** erscheint von unten ein Blatt mit Ziehgriff, Titel „Logo“ und X
- **Und** es zeigt genau die Zeilen „Herbst“ und „Winter“ in dieser Reihenfolge, je mit Logo-Bild links und Bezeichnung rechts daneben
- **Und** „Frühling“ und „Sommer“ erscheinen nicht
- **Und** „Herbst“ trägt den Haken in der Farbrubrik „Primär“, „Winter“ keinen

### AK-3 Antippen übernimmt und speichert die Wahl
- **Gegeben** das Fenster „Logo“ ist offen, „Herbst“ ist aktiv
- **Wenn** der Nutzer „Winter“ antippt
- **Dann** trägt „Winter“ den Haken und „Herbst“ nicht mehr
- **Und** nach Schließen des Fensters zeigt die Zeile „Logo“ ohne Neustart „Winter ›“
- **Und** nach einem Neustart der App ist „Winter“ weiterhin aktiv

### AK-4 Android: Launcher-Icon wird umgestellt
- **Gegeben** die App läuft als Android-App, „Herbst“ ist aktiv
- **Wenn** der Nutzer im Fenster „Logo“ „Winter“ antippt und danach wieder „Herbst“
- **Dann** fordert das System jeweils genau einmal den Wechsel des Launcher-Icons auf „Winter“ bzw. „Herbst“ an
- **Und** antippen des bereits aktiven Logos fordert keinen Wechsel an

### AK-5 Web-Build: nur speichern
- **Gegeben** die App läuft im Browser (Web-Build)
- **Wenn** der Nutzer „Winter“ wählt
- **Dann** sind Haken und Zeile „Logo“ wie in AK-3 umgestellt, es tritt kein Fehler auf
- **Und** unter der Liste steht „Das App-Symbol wechselt nur in der Android-App.“

### AK-6 Hinweis in der Android-App
- **Gegeben** die App läuft als Android-App
- **Wenn** das Fenster „Logo“ geöffnet ist
- **Dann** steht unter der Liste „Beim Wechsel kann sich die App kurz schließen und das neue Symbol einige Sekunden brauchen.“

### AK-7 Schließen behält die Wahl
- **Gegeben** der Nutzer hat im Fenster „Logo“ „Winter“ gewählt
- **Wenn** er das Fenster über X, Herunterziehen am Ziehgriff bzw. die Android-Zurück-Taste schließt
- **Dann** ist die Seite „Profil“ sichtbar und „Winter“ bleibt aktiv

### AK-8 Winter-Icon im Android-Projekt wie REQ-120
- **Gegeben** das Android-Projekt
- **Wenn** die Icon-Dateien des Logos „Winter“ geprüft werden
- **Dann** gibt es ein Adaptive Icon (eckig und rund) mit einfarbiger heller Hintergrund-Ebene und Vordergrund-Bitmaps in mdpi bis xxxhdpi (108 bis 432 px), die die Prüfungen aus REQ-120 AK-2 bis AK-5 erfüllen
- **Und** Legacy-Icons eckig und rund in mdpi bis xxxhdpi (48 bis 192 px), die die Prüfung aus REQ-120 AK-6 erfüllen
- **Und** `assets/logo/app-logo-winter.png` existiert mit 1254 × 1254 px, und im Projekt ist beschrieben, wie die Winter-Icons daraus erzeugt werden
- **Und** ohne gespeicherte Wahl ist das Herbst-Icon nach REQ-120 das aktive Launcher-Icon (Ausgangszustand nach Installation)

### AK-9 Geräteprüfung auf dem S23 Ultra (manuell)
- **Gegeben** die Debug-APK ist auf dem Samsung Galaxy S23 Ultra frisch installiert
- **Wenn** der CEO den Startbildschirm betrachtet, danach im Profil „Winter“ wählt, einige Sekunden wartet und wieder den Startbildschirm betrachtet, danach „Herbst“ wählt
- **Dann** zeigt das App-Symbol zuerst das Herbst-Logo, dann das Winter-Logo, dann wieder das Herbst-Logo, jeweils vollständig und ohne schwarze Ecken wie in REQ-120 AK-8
- **Und** nach Deinstallation und Neuinstallation zeigt es wieder das Herbst-Logo
- Hinweis: manuelle Prüfung, wird im Testbericht als „manuell“ geführt.

## Abgrenzung (nicht Teil dieses REQ)

- Automatischer Wechsel nach Jahreszeit oder Datum.
- Logos „Frühling“ und „Sommer“ (erscheinen erst, wenn die Vorlagen vorliegen).
- Favicon und Web-App-Icons, Splash Screen, Logo innerhalb der App außerhalb dieses Fensters.

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).
- Wahl dauerhaft über Neustarts (AK-3).

## Abhängigkeiten

- **REQ-066** (Karte „App“; AK-1 angepasst), **REQ-067, REQ-068** (Muster Fenster und Haken), **REQ-113**, **REQ-120** (Aufbau Launcher-Icon), **REQ-125** (Zeile „Regalbretter“), ADR-0002.

## Offene Fragen

- Keine.

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-11-30 | Erstellt (S14-1). Inhalte vom CEO am 2026-11-30 im Chat festgelegt. Auslegungen markiert (Fenster ohne Pille/Vorschau, Haken in Primär, zentrale Logo-Liste, Hinweistexte Android/Web, Web nur speichern, Pergamentfarbe Winter). Beauftragt (wörtlich): „alright, starte bitte mit der Umsetzung des Prototypen“. Status „Abgestimmt“ | Anforderungsmanager |
| 2026-11-30 | S15-4: Reihenfolge um „Hintergrundbild“ (REQ-128) ergänzt. AK geändert. Inhalte vom CEO am 2026-11-30 im Chat festgelegt. Beauftragt (wörtlich): „setze den Sprint 15 so jetzt um“. Status „Abgestimmt“ | Anforderungsmanager |
| 2026-12-08 | Mini-Änderung (0.16.1): Reihenfolge an REQ-156 angeglichen, „Autorennamen“ direkt unter „Logo“ (**Auslegung**, abgeleitet aus REQ-156). Anforderung und AK-1 angepasst. Status unverändert | Anforderungsmanager |
| 2026-12-09 | Mini-Änderung Sprint 17 (REQ-157): Zeile „Buchschatten“ zwischen „Regalbretter“ und „Logo“ ergänzt. Anforderung und AK-1 angepasst. Status unverändert | Anforderungsmanager |
| 2026-12-25 | Mini-Änderung 0.18.5 (REQ-178): Zeile „Deine Startseite“ zwischen „Buchschatten“ und „Logo“. Anforderung und AK-1 angepasst. Status unverändert | Anforderungsmanager |
| 2026-12-26 | Mini-Änderung 0.18.8 (REQ-195): Zeile „Charakterkarten“ zwischen „Regalbretter“ und „Buchschatten“. AK-1 angepasst. Status unverändert | Anforderungsmanager |
