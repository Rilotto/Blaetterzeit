---
id: REQ-195
titel: Profil – Zeile „Charakterkarten“ mit den Kartenstilen Reisetagebuch, Filmplakat und Sammelkarte
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **zwischen drei Gestaltungen der Karten wählen**, damit **sie wie echte Charakterkarten aussehen und mir gefallen**.

Quelle: `sprints/sprint-18/plan-0.18.8.md`; Konzept vom CEO am 2026-12-26 bestätigt („Ja starte mit der Umsetzung“). „**Auslegung**“: Ergänzung des Anforderungsmanagers, vom CEO noch nicht gesehen.

CEO (wörtlich): „Können wir bitte Stil B C und D als Auswahl in die Einstellungen mit aufnehmen? unter Regalbretter bitte.“ – „Nach unter scrollen bitte immer!“

Maßgeblich für das Aussehen: [Vorschau der drei Stile](referenzen/figuren-vorschau/schimmer.html). Ergänzend: [Einstellung](referenzen/KONZEPT-018-8-1-einstellung.jpg), [Reisetagebuch](referenzen/KONZEPT-018-8-stil-reisetagebuch.jpg), [Filmplakat](referenzen/KONZEPT-018-8-stil-filmplakat.jpg), [Sammelkarte](referenzen/KONZEPT-018-8-stil-sammelkarte.jpg). Das Umdrehen auf den Stil-Bildern gilt nicht.

## Anforderung (Satzschablone)

**Einstellung**
- Das System muss in Profil › App (REQ-066) zwischen „Regalbretter“ und „Buchschatten“ die Zeile „Charakterkarten“ zeigen, rechts den gewählten Stil und einen Pfeil.
- Antippen muss von unten das Fenster „Charakterkarten“ mit Ziehgriff, „✕“ und drei Vorschauen nebeneinander öffnen: „Reisetagebuch“, „Filmplakat“, „Sammelkarte“. Darunter steht „Gilt für alle Figuren und Orte.“ (**Auslegung**, Konzeptbild).
- Ohne gespeicherte Wahl muss „Reisetagebuch“ gelten.
- Antippen einer Vorschau muss den Stil sofort und dauerhaft (ADR-0002) übernehmen und die Wahl kennzeichnen, ohne „Sichern“. Er gilt für die Karten aller Figuren, Orte und Szenen.
- Die Vorschauen müssen gezeichnete, neutrale Beispiele sein (SVG, keine Fotos, keine Daten des Nutzers).

**Stile**
- Reisetagebuch: Great Vibes und Fraunces kursiv, fest und unabhängig von der Schriftwahl (REQ-069, REQ-158). Es muss auch in dunklen Farbdesigns helles Papier behalten.
- Filmplakat und Sammelkarte: Titel in Fraunces fest, übriger Text in der Text-Schrift der App.
- Alle Stile zeigen dieselben Angaben und scrollen nach unten. Beziehungen stehen in jedem Stil als Liste mit Bildern 2:3 (REQ-192).
- Primär des Farbdesigns darf für Text nur verwendet werden, wenn der Kontrast auf dem jeweiligen Grund mindestens 4,5 : 1 beträgt, sonst muss eine feste Farbe gelten. Neue Farben müssen zentral als Farbrollen definiert sein.
- Lange Namen und viel Text dürfen nicht abgeschnitten werden. Ohne Bild muss jeder Stil eine vollständige Karte ohne leeren Bildrahmen oder Fehlerbild zeigen.

## Akzeptanzkriterien

### AK-1 Zeile im Profil
- **Gegeben** es ist kein Kartenstil gespeichert
- **Wenn** der Nutzer die Karte „App“ betrachtet
- **Dann** steht „Charakterkarten“ mit „Reisetagebuch ›“ direkt unter „Regalbretter“ und direkt über „Buchschatten“

### AK-2 Fenster
- **Gegeben** die Seite „Profil“
- **Wenn** der Nutzer „Charakterkarten“ antippt
- **Dann** zeigt das Fenster „Reisetagebuch“, „Filmplakat“, „Sammelkarte“ in dieser Reihenfolge nebeneinander, „Reisetagebuch“ ist als gewählt gekennzeichnet

### AK-3 Sofort und dauerhaft
- **Gegeben** das Fenster aus AK-2
- **Wenn** der Nutzer „Filmplakat“ antippt und schließt
- **Dann** zeigt die Zeile „Filmplakat ›“, und Figuren-, Orts- und Szenenkarten erscheinen im Filmplakat, auch nach einem Neustart

### AK-4 Gleicher Inhalt in jedem Stil
- **Gegeben** eine vollständig ausgefüllte Figur, ein Ort und eine Szene
- **Wenn** ihre Karten in allen drei Stilen betrachtet werden
- **Dann** enthalten sie jeweils dieselben Angaben und lassen sich nach unten scrollen, nichts wird umgedreht

### AK-5 Schriften
- **Gegeben** als Überschriften- und Text-Schrift ist „Work Sans“ gewählt
- **Wenn** die Karten betrachtet werden
- **Dann** verwendet das Reisetagebuch nur Great Vibes und Fraunces kursiv für die im Konzept so gezeigten Texte
- **Und** Filmplakat und Sammelkarte zeigen Titel in Fraunces und übrigen Text in Work Sans

### AK-6 Farben und Kontrast
- **Gegeben** jedes Farbdesign (REQ-068)
- **Wenn** die drei Stile geprüft werden
- **Dann** hat jeder Text in Primär oder seiner Ersatzfarbe mindestens 4,5 : 1 Kontrast zu seinem Grund
- **Und** das Papier des Reisetagebuchs ist auch in „Nachtwald“ hell

### AK-7 Lange Texte
- **Gegeben** ein Name mit 60 Zeichen und eine Beschreibung mit 2000 Zeichen, Bildschirmbreite 320 px
- **Wenn** die Karte in jedem Stil betrachtet wird
- **Dann** sind Name und Text vollständig lesbar, nichts ragt über die Karte hinaus

### AK-8 Ohne Bild
- **Gegeben** eine Figur, ein Ort und eine Szene ohne Bild
- **Wenn** ihre Karten in jedem Stil betrachtet werden
- **Dann** erscheinen alle Angaben, kein leerer Bildrahmen und kein Fehlerbild

## Abgrenzung (nicht Teil dieses REQ)

- Eigener Stil je Figur, Ort oder Saga; weitere Stile; Umdrehen.
- Aussehen der Blätter zum Anlegen und Ändern sowie der Übersicht.
- Optische Feinheiten (z. B. Klebestreifen, Siegel): Der CEO prüft sie in der App, sie sind kein Akzeptanzkriterium.

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns und App-Stilen (REQ-068, REQ-071). Schriften lokal, ohne Internet.

## Abhängigkeiten

- **REQ-066, REQ-113, REQ-122, REQ-125, REQ-128, REQ-157** (Zeilenreihenfolge angepasst), **REQ-069, REQ-158** (Schriften), **REQ-192, REQ-194, REQ-196**, ADR-0002.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-26 | Erstellt aus dem vom CEO bestätigten Plan 0.18.8 („Ja starte mit der Umsetzung“). Auslegungen markiert. Status „In Umsetzung“ (Festlegung Scrum Master) | Anforderungsmanager |
