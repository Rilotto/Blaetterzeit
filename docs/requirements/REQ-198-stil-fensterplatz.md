---
id: REQ-198
titel: Stil „Fensterplatz“ – dritter Stil mit Fensterszenen auf allen Hauptseiten
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **die App im Stil „Fensterplatz“ sehen**, damit **sich Lesen in der App gemütlich anfühlt**.

CEO (wörtlich): „Das Design Fensterplatz reißt mich voll vom Hocker!!“ und „Ja ein zusätzlicher“.

Quelle: Konzeptbilder „Fensterplatz“ und Entscheidungen des CEO im Chat am 2026-12-27; Umsetzung am selben Tag beauftragt („setze mir das bitte fix als Version 0.19.0 um“). **Auslegung** = vom Scrum Master festgelegt, dem CEO noch nicht einzeln gezeigt.

## Anforderung (Satzschablone)

- Das System muss im Fenster „Design“, Pille „Stil“, als zweiten Stil „Fensterplatz“ anbieten (Satz: „Fenster, Kerzen und ein Himmel, der mit dem Tag geht“). „Klassisch“ bleibt Standard; „Klassisch“ sieht aus wie bisher.
- Solange „Fensterplatz“ aktiv ist, muss das System zeigen: auf „Start“ ein Bogenfenster mit Datum, Gruß und dem ersten gerade gelesenen Buch auf der Fensterbank; auf „Bücher“ und in der Wunschliste der Startseite je Buchreihe ein Fenster mit Bank, die Titel darunter; auf „Profil“ das Haus von außen mit dem Namen (ohne Namen „Profil“).
- Das Buch im Fenster öffnet die Buchdetails. Darunter stehen Titel, Autor, Fortschritt und „Weiterlesen“, das wie der Fortschritt das Menü „Aktuelle Seite“ bzw. „Buchlänge“ öffnet. Weitere gerade gelesene Bücher stehen darunter wie bisher (**Auslegung**). Ist „Gerade am Lesen“ ausgeblendet (REQ-178), steht kein Buch im Fenster (**Auslegung**).
- Das System muss für Bibliotheken (REQ-147) und als Standard-Aussehen (REQ-148) zusätzlich die Wand „Fensterhimmel“ direkt hinter „Helles Holz“ anbieten, nur solange „Fensterplatz“ aktiv ist. Bestehende Wandwahlen bleiben. In anderen Stilen erscheint eine Bibliothek mit „Fensterhimmel“ mit „Helles Holz“, die Wahl bleibt gespeichert (**Auslegung**). Vor dem Fensterhimmel richtet sich die Kopfschrift nach der Tageszeit (**Auslegung**).
- Karten liegen ohne eigene Fläche auf dem Hintergrund. Alle Funktionen, Reihenfolgen und die Icons des CEO bleiben unverändert.

Der „Fensterhimmel“ ist ein durchgehender Himmel ohne Sprossen.

## Akzeptanzkriterien

### AK-1 Auswahl
- **Gegeben** das Fenster „Design“ ist offen, „Stil“ ist aktiv
- **Wenn** der Nutzer die Liste betrachtet und „Fensterplatz“ antippt
- **Dann** stehen dort „Klassisch“, „Fensterplatz“ in dieser Reihenfolge
- **Und** der Stil gilt sofort und auch nach einem Neustart

### AK-2 Startseite
- **Gegeben** „Fensterplatz“ ist aktiv, ein Buch wird gerade gelesen
- **Wenn** die Startseite angezeigt wird
- **Dann** zeigt der Kopf das Fenster mit Datum, Uhrzeit, Gruß und dem Buch
- **Und** „Weiterlesen“ öffnet das Menü „Aktuelle Seite“

### AK-3 Bücher und Profil
- **Gegeben** „Fensterplatz“ ist aktiv
- **Wenn** der Nutzer „Bücher“ bzw. „Profil“ öffnet
- **Dann** stehen die Buchreihen auf Fensterbänken
- **Und** das Profil zeigt das Haus mit dem Namen

### AK-4 Fensterhimmel
- **Gegeben** eine Bibliothek ist im Bearbeiten-Modus, „Aussehen“ ist offen
- **Wenn** der Stil „Fensterplatz“ bzw. „Klassisch“ aktiv ist
- **Dann** stehen „Helles Holz“, „Fensterhimmel“, „Eigenes Bild“ bzw. nur „Helles Holz“, „Eigenes Bild“ zur Wahl
- **Und** ein gespeicherter Fensterhimmel erscheint in „Klassisch“ als „Helles Holz“

### AK-5 Andere Stile unverändert
- **Gegeben** „Klassisch“ ist aktiv
- **Wenn** der Nutzer die Hauptseiten öffnet
- **Dann** erscheint keine Fensterszene

## Abgrenzung (nicht Teil dieses REQ)

- Unterseiten, Blätter und Menüs: REQ-203.
- Dekoobjekte im Regal (Wunsch vom 2026-12-01).

## Abhängigkeiten

- REQ-071 (Liste der Stile erweitert), REQ-101, REQ-102, REQ-147, REQ-148, REQ-179, REQ-199 bis REQ-203.

## Offene Fragen

- Keine.

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-27 | Erstellt aus den Konzeptbildern und CEO-Entscheidungen, umgesetzt in 0.19.0. Status „Implementiert“ | Scrum Master |
| 2026-12-27 | Abgrenzung angepasst: Unterseiten, Blätter und Menüs gehören jetzt über REQ-203 dazu | Scrum Master |
| 2026-12-27 | „Feuilleton“ entfernt (zwei Stile). CEO: weißer Balken in der Bibliothek entfernt, der „Fensterhimmel“ hat keine Sprosse mehr | Scrum Master |
