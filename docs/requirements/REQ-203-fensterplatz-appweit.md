---
id: REQ-203
titel: „Fensterplatz“ durchgängig – auch auf Unterseiten, in Blättern und Menüs
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **den Stil „Fensterplatz“ in der ganzen App sehen**, damit **sie wie aus einem Guss wirkt**.

CEO (wörtlich, 2026-12-27): „Mir ist Appweit wichtig. Es soll ja ein durchgängiges Design sein“.

Die einzelnen Gestaltungen sind **Auslegung** (vom Scrum Master festgelegt, dem CEO noch nicht einzeln gezeigt).

## Anforderung (Satzschablone)

Solange „Fensterplatz“ aktiv ist, muss das System:

- in den Buchdetails das Buch vor dem Himmel der Tageszeit auf einer Fensterbank zeigen; „Längste Serie“ zeigt wie in den anderen Stilen die Flamme;
- auf geöffneten Listen, Listenübersichten, „Gelesen“, „Bingo“ und „Vergangene Jahre“ hinter Zurück-Pfeil und Titel den Himmel der Tageszeit mit Fensterbank zeigen;
- in Übersichten jede Coverreihe, in der Listenansicht jedes Buch und in Listenübersichten jede Liste auf ein Brett stellen. Bretter sind aus dunklem Walnussholz mit leicht abgerundeten Ecken, auch die Bänke der Buchreihen; durchgehende Balken bleiben eckig und in den Farben des Stils (**Auslegung**: neben den Buchdetails auch Köpfe der Unterseiten, Startfenster und Haus);
- für Listen ohne Bücher und Listenübersichten ohne Listen ein leeres Fenster zeigen;
- Bingofelder oben gerundet wie Fenster zeigen;
- Blätter und Menüs mit einer Holzkante oben zeigen, ihre Titel in der Überschriftenschrift, gewählte Pillen in „Primär“. Menüs sind deckend.

Das Update-Fenster bleibt in „Pergament“ (REQ-165). Kamera und Zuschnitt bleiben unverändert. Funktionen und Icons des CEO bleiben unverändert.

## Akzeptanzkriterien

### AK-1 Buchdetails
- **Gegeben** „Fensterplatz“ ist aktiv
- **Wenn** der Nutzer ein Buch öffnet
- **Dann** steht das Buch vor dem Himmel auf der Fensterbank, die Seitenanzeige darunter
- **Und** „Längste Serie“ zeigt die Flamme mit der Zahl

### AK-2 Übersichten und Listen
- **Gegeben** „Fensterplatz“ ist aktiv
- **Wenn** der Nutzer alle Bücher bzw. eine Listenübersicht ohne Listen öffnet
- **Dann** steht jedes Cover auf einem Brett
- **Und** die Listenübersicht hat den Himmel im Kopf und ein leeres Fenster

### AK-3 Bingo
- **Gegeben** „Fensterplatz“ ist aktiv
- **Wenn** der Nutzer das Bingo öffnet
- **Dann** stehen Zurück-Pfeil und Titel vor dem Himmel, das Spielfeld darunter

### AK-4 Blätter und Menüs
- **Gegeben** ein Blatt oder Menü ist offen
- **Wenn** „Fensterplatz“ bzw. ein anderer Stil aktiv ist
- **Dann** hat es die Holzkante bzw. sieht aus wie bisher

### AK-5 Andere Stile unverändert
- **Gegeben** „Klassisch“ ist aktiv
- **Wenn** der Nutzer Buchdetails, Übersichten oder Bingo öffnet
- **Dann** erscheinen weder Himmel noch Bretter noch leere Fenster

## Abhängigkeiten

- REQ-198 bis REQ-202, REQ-165.

## Offene Fragen

- Keine.

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-27 | Erstellt nach CEO-Wunsch, umgesetzt in 0.19.0. Status „Implementiert“ | Scrum Master |
| 2026-12-27 | CEO: in den Buchdetails wieder die Flamme statt der Kerze; Regalbretter abgerundet und in dunklem Walnussholz, durchgehende Balken (Buchdetails, Köpfe, Startfenster) unverändert | Scrum Master |
