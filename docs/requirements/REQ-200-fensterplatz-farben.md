---
id: REQ-200
titel: Fensterplatz – eigene Farben als Standard, alle Farbdesigns wählbar
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **Fensterplatz auch mit meinen Farbdesigns nutzen**, damit **mir keine Palette verloren geht**.

CEO (wörtlich): „jaaaa, ich bin begeistert“ (Fensterplatz-Farben als Standard, Paletten wählbar) und „alle sollen wählbar bleiben“.

Quelle: Konzeptbilder „Fensterplatz“ und Entscheidungen des CEO im Chat am 2026-12-27; Umsetzung am selben Tag beauftragt („setze mir das bitte fix als Version 0.19.0 um“). **Auslegung** = vom Scrum Master festgelegt, dem CEO noch nicht einzeln gezeigt.

## Anforderung (Satzschablone)

- Das System muss im Stil „Fensterplatz“ ohne Wahl die eigenen Farben des Stils verwenden (REQ-199).
- Das System muss in der Pille „Farben“ über den Farbdesigns den Eintrag „Fensterplatz“ anbieten und darunter unverändert alle Farbdesigns.
- Mit einem Farbdesign folgen Hintergrund, Schrift, Knöpfe, Rahmen und Holz dieser Palette. Der Himmel wechselt weiter mit der Tageszeit, in Tönen der Palette. Kerzenflamme und Cover behalten ihre Farben.
- Das gewählte Farbdesign gilt gemeinsam für alle Stile (**Auslegung**). Die Wahl „Fensterplatz“ ändert es nicht.
- Mit den eigenen Farben nennt die Zeile „Design“ im Profil kein Farbdesign (**Auslegung**).

## Akzeptanzkriterien

### AK-1 Standard
- **Gegeben** der Nutzer wählt den Stil „Fensterplatz“ zum ersten Mal
- **Wenn** er „Farben“ öffnet
- **Dann** trägt „Fensterplatz“ das Häkchen, kein Farbdesign
- **Und** der Hintergrund hat die Farbe der Tageszeit

### AK-2 Farbdesign wählen
- **Gegeben** „Fensterplatz“ ist aktiv
- **Wenn** der Nutzer „Salbeigarten“ antippt
- **Dann** hat der Hintergrund die Farbe dieses Farbdesigns, auch nach einem Neustart
- **Und** der Himmel unterscheidet sich je Tageszeit

### AK-3 Alle Farbdesigns
- **Gegeben** „Fensterplatz“ ist aktiv
- **Wenn** der Nutzer „Hell“ und „Dunkel“ betrachtet
- **Dann** stehen dort alle elf Farbdesigns

### AK-4 Lesbarkeit
- **Gegeben** eine beliebige Tageszeit und ein beliebiges Farbdesign
- **Wenn** Text auf Hintergrund und Himmel angezeigt wird
- **Dann** beträgt der Kontrast von Haupttext und Gruß mindestens 4,5 : 1

## Abgrenzung (nicht Teil dieses REQ)

- Neue Farbdesigns.

## Abhängigkeiten

- REQ-068, REQ-110, REQ-160, REQ-198, REQ-199.

## Offene Fragen

- Keine.

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-27 | Erstellt aus den Konzeptbildern und CEO-Entscheidungen, umgesetzt in 0.19.0. Status „Implementiert“ | Scrum Master |
