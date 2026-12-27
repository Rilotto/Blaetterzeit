---
id: REQ-199
titel: Fensterplatz – Himmel und Farben wechseln mit der Tageszeit oder bleiben fest
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich, dass **sich die App mit dem Tag verändert**, damit **sie zu meinem Moment passt**.

CEO (wörtlich, auf „Soll der Himmel mit der Tageszeit wechseln?“): „ja, auch der Hintergrund.“ Auf „Soll man die Tageszeit auch festhalten können?“: „ja“.

Quelle: Konzeptbilder „Fensterplatz“ und Entscheidungen des CEO im Chat am 2026-12-27; Umsetzung am selben Tag beauftragt („setze mir das bitte fix als Version 0.19.0 um“). **Auslegung** = vom Scrum Master festgelegt, dem CEO noch nicht einzeln gezeigt.

## Anforderung (Satzschablone)

- Das System muss im Stil „Fensterplatz“ Himmel und eigene Farben nach der Tageszeit wählen, mit denselben Grenzen wie der Gruß (REQ-101): Morgen 05:00–09:59, Tag 10:00–16:59, Abend 17:00–20:59, Nacht 21:00–04:59. Ein Wechsel muss ohne Neustart sichtbar werden.
- Das System muss im Fenster „Design“, Pille „Farben“, unter „Tageszeit“ die Wahl „Auto | Morgen | Tag | Abend | Nacht“ anbieten, nur solange „Fensterplatz“ aktiv ist. Standard ist „Auto“. Die Wahl gilt sofort und dauerhaft.
- Der Gruß folgt immer der Uhr, auch bei fester Tageszeit (**Auslegung**).

## Akzeptanzkriterien

### AK-1 Automatisch
- **Gegeben** „Auto“ ist gewählt
- **Wenn** es 07:30, 14:05, 18:24 bzw. 22:40 Uhr ist
- **Dann** zeigt die App Morgen, Tag, Abend bzw. Nacht

### AK-2 Wechsel ohne Neustart
- **Gegeben** es ist 16:59 Uhr, die App ist geöffnet
- **Wenn** es 17:00 Uhr wird
- **Dann** wechselt die App von Tag auf Abend

### AK-3 Feste Tageszeit
- **Gegeben** es ist 14:05 Uhr
- **Wenn** der Nutzer „Abend“ wählt
- **Dann** zeigt die App sofort und nach einem Neustart den Abend
- **Und** der Gruß bleibt „Hallo“

### AK-4 Nur im Stil Fensterplatz
- **Gegeben** „Klassisch“ ist aktiv
- **Wenn** der Nutzer die Pille „Farben“ betrachtet
- **Dann** fehlt die Wahl „Tageszeit“

## Abgrenzung (nicht Teil dieses REQ)

- Wetter und Jahreszeiten.

## Abhängigkeiten

- REQ-101, REQ-159, REQ-198.

## Offene Fragen

- Keine.

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-27 | Erstellt aus den Konzeptbildern und CEO-Entscheidungen, umgesetzt in 0.19.0. Status „Implementiert“ | Scrum Master |
