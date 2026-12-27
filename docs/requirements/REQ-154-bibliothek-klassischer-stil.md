---
id: REQ-154
titel: Reiter „Bibliothek“ – Look and Feel im klassischen Blätterzeit-Stil, schmal; Werkzeugleiste als Karte mit „+ Bücher hinzufügen“ und beschrifteten Werkzeugen
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich, dass **der Reiter „Bibliothek“ so aussieht und sich so bedient wie die übrigen Reiter**, damit **die App einheitlich wirkt und das Regal möglichst viel Platz behält**.

Quelle: Nacharbeit 0.16.1, Punkt 9 (`sprints/sprint-16/nacharbeit-0.16.1.md`). CEO (2026-12-07): Der ganze Reiter kommt in den klassischen Blätterzeit-Stil der übrigen Reiter, schmal und platzsparend; Feuilleton ist nicht der Maßstab. Vorgabe Werkzeugleiste vom CEO angenommen. Der CEO verzichtet auf eine vorherige Abgleich-Liste („komplett mit der Umsetzung“). Der Entwickler gleicht selbst ab und listet die Änderungen im Review, der CEO prüft sie im Prototyp. Beauftragt (wörtlich, 2026-12-07): „starte komplett mit der Umsetzung“.

## Anforderung (Satzschablone)

**Werkzeugleiste (Vorgabe des CEO)**
- Das System muss die Werkzeugleiste des Editor-Modus (REQ-134) als helle, abgerundete Karte mit warmem Schatten darstellen.
- **Auslegung:** Fläche, Rundung und Schatten sind dieselben Bausteine wie bei den Karten der übrigen Reiter, z. B. „Gerade am Lesen“ (REQ-102), aus zentralen Farbrollen.
- In der Karte steht oben die Pille „+ Bücher hinzufügen“ als Primär-Pille (Hintergrund „Primär“, Schrift „Hintergrund“). Sie öffnet die Bücherauswahl (REQ-137), unabhängig vom aktiven Werkzeug (**Auslegung**).
- Darunter stehen die fünf Werkzeuge, je mit Icon und Beschriftung, in dieser Reihenfolge: „Verschieben“ (bisher Hand), „Einräumen“ (bisher Funkeln), „Deko“ (bisher Blatt), „Aussehen“ (bisher Palette), „Bretter“. Funktion und Reihenfolge bleiben wie in REQ-134 (**Auslegung**: Zuordnung der Beschriftungen).
- Das aktive Werkzeug steht in einer Sekundär-Pille, genau wie der aktive Menüpunkt (z. B. „Start“) in der Hauptnavigation (REQ-002). Beim Betreten ist „Verschieben“ aktiv.
- **Auslegung:** Die Sekundär-Pille gilt nur für die Werkzeuge, deren Leiste unterhalb der Werkzeugleiste erscheint: „Verschieben“, „Einräumen“, „Deko“ und „Bretter“. „Aussehen“ ist ein eigenes Fenster mit „Sichern“ und „✕“ (REQ-147). Solange es offen ist, ist die Werkzeugleiste ausgeblendet. Nach dem Schließen ist sie wieder sichtbar und „Verschieben“ aktiv.
- Zwischen „Verschieben“ und „Einräumen“ muss ein sichtbarer Abstand bleiben, mindestens die kleinste Stufe des Abstandsrasters (REQ-065), auch wenn eines davon in der Sekundär-Pille steht (**Auslegung**: Maß).
- Der Hinweistext der Werkzeugleiste steht in einer Ghost-Karte (Fläche „Ghost“, Rahmen „GhostFrame“) mit gut lesbarer Schrift.
- **Auslegung:** Die Schriftgröße des Hinweises ist mindestens die des Fließtexts der übrigen Reiter, die Schriftfarbe hat mindestens ein Kontrastverhältnis von 4,5 : 1 zur Ghost-Fläche.

**Klassischer Stil im ganzen Reiter**
- Das System muss Pillen, Fenster von unten, Knöpfe, Eingabefelder, Haken, Schrift, Abstände, Karten und Schatten im Reiter „Bibliothek“ mit denselben Bausteinen und Farbrollen darstellen wie die übrigen Reiter im Stil „Klassisch“ (REQ-071). Das gilt für Kopf, Bibliotheksmenü (REQ-133), Bücherauswahl (REQ-137), Bearbeitungsleiste (REQ-138), Bretter (REQ-139, REQ-144), Einräumen (REQ-145), Aussehen (REQ-147) und die Rückfrage „Änderungen verwerfen?“ (REQ-134).
- Pillen in Bücherauswahl, Bibliotheksmenü, Bearbeitungsleiste, Aussehen, Einräumen und Bretter sehen aus wie die Pillen der übrigen Reiter, z. B. die Filterpillen der Seite „Bücher“ (REQ-006).
- Im Reiter „Bibliothek“ gibt es keine Sonderformen anderer Stile, z. B. unterstrichenen Text statt Pillen.
- **Auslegung:** Das gilt in jedem gewählten Stil. Farben folgen weiterhin dem gewählten Farbdesign (REQ-068). Ausgenommen sind die eigenen Farbrollen für Holz, Eisen, Wand, Leuchtrahmen und Kopfschrift (REQ-124, REQ-137, REQ-151).
- Alle Farben im Reiter kommen aus zentralen Farbrollen; es gibt keine fest eingetragenen Farbwerte (**Auslegung**).

**Schmal und platzsparend**
- Leisten und Fenster am unteren Rand sollen so niedrig wie möglich sein, damit das Regal sichtbar bleibt.
- **Auslegung:** Bei einem Bildschirm von 412 × 915 dp ist die Werkzeugleiste samt Hinweis höchstens 25 % der Bildschirmhöhe hoch. Den Gesamteindruck prüft der CEO im Prototyp.
- Der sichere Bereich am unteren Rand gilt weiter (REQ-131, AK-10).

**Abgleich**
- Der Entwickler listet im Review alle Abweichungen, die er beim Abgleich mit dem klassischen Stil angepasst hat (Vorgabe der Nacharbeit, kein AK).

## Akzeptanzkriterien

### AK-1 Werkzeugleiste als Karte
- **Gegeben** der Editor-Modus ist aktiv
- **Wenn** die Werkzeugleiste betrachtet wird
- **Dann** ist sie eine abgerundete Karte mit Schatten, gebaut aus denselben Bausteinen und Farbrollen wie die Karten der Startseite
- **Und** oben steht die Pille „+ Bücher hinzufügen“ mit Hintergrund „Primär“ und Schrift „Hintergrund“
- **Und** darunter stehen „Verschieben“, „Einräumen“, „Deko“, „Aussehen“, „Bretter“ in dieser Reihenfolge, je mit Icon und sichtbarer Beschriftung
- **Und** zwischen „Verschieben“ und „Einräumen“ ist ein Abstand von mindestens der kleinsten Stufe des Abstandsrasters

### AK-2 Aktives Werkzeug als Sekundär-Pille
- **Gegeben** der Editor-Modus wurde gerade betreten
- **Wenn** der Nutzer die Werkzeugleiste betrachtet und danach „Einräumen“ antippt
- **Dann** steht zuerst „Verschieben“ in einer Sekundär-Pille mit derselben Darstellung wie „Start“ in der aktiven Hauptnavigation
- **Und** danach steht „Einräumen“ in der Sekundär-Pille, „Verschieben“ nicht mehr
- **Und** tippt er danach „Aussehen“ an, öffnet sich das Fenster „Aussehen“ mit „Sichern“ und „✕“, und die Werkzeugleiste ist ausgeblendet, solange es offen ist (**Auslegung**)
- **Und** schließt er „Aussehen“ mit „Sichern“ oder „✕“, ist die Werkzeugleiste wieder sichtbar und „Verschieben“ steht in der Sekundär-Pille (**Auslegung**)

### AK-3 „+ Bücher hinzufügen“
- **Gegeben** der Editor-Modus ist aktiv, aktiv ist „Verschieben“, im zweiten Durchlauf „Bretter“
- **Wenn** der Nutzer „+ Bücher hinzufügen“ antippt
- **Dann** öffnet sich jeweils die Bücherauswahl (REQ-137)

### AK-4 Hinweis in einer Ghost-Karte
- **Gegeben** die Werkzeugleiste zeigt einen Hinweistext
- **Wenn** der Hinweis betrachtet wird
- **Dann** steht er in einer Karte mit Fläche „Ghost“ und Rahmen „GhostFrame“
- **Und** seine Schriftgröße ist mindestens die des Fließtexts der übrigen Reiter, der Kontrast zur Fläche mindestens 4,5 : 1

### AK-5 Pillen wie in den übrigen Reitern
- **Gegeben** nacheinander sind Bücherauswahl, Bibliotheksmenü, Bearbeitungsleiste, Aussehen, Einräumen und Bretter geöffnet
- **Wenn** die Pillen darin betrachtet werden
- **Dann** nutzen alle denselben Pillen-Baustein und dieselben Farbrollen wie die Filterpillen der Seite „Bücher“ im Stil „Klassisch“

### AK-6 Keine Sonderformen anderer Stile
- **Gegeben** der Stil „Fensterplatz“ ist gewählt (REQ-071)
- **Wenn** der Nutzer im Reiter „Bibliothek“ Bücherauswahl, Einräumen und Aussehen öffnet
- **Dann** erscheinen die Auswahlmöglichkeiten als Pillen wie im Stil „Klassisch“, nicht als unterstrichener Text
- **Und** die Farben entsprechen dem gewählten Farbdesign

### AK-7 Fenster, Eingabefelder und Haken wie in den übrigen Reitern
- **Gegeben** nacheinander sind Bücherauswahl, Aussehen und die Rückfrage „Änderungen verwerfen?“ geöffnet, im Bibliotheksmenü ist „Umbenennen“ aktiv
- **Wenn** Fenster, Suchfeld, Eingabefeld und Haken betrachtet werden
- **Dann** nutzen sie dieselben Bausteine und Farbrollen wie das Fenster „Design“ (REQ-067), das Suchfeld bei „Online suchen“ (REQ-116) und die Haken im Blatt „‚Für dich‘ anpassen“ (REQ-114)

### AK-8 Schmal
- **Gegeben** Bildschirm 412 × 915 dp, der Editor-Modus ist aktiv, ein Hinweis wird angezeigt
- **Wenn** die Höhe der Werkzeugleiste samt Hinweis gemessen wird
- **Dann** beträgt sie höchstens 229 dp (25 %)

## Abgrenzung (nicht Teil dieses REQ)

- Funktion der Werkzeuge (REQ-134 bis REQ-147). Deko bleibt Platzhalter (REQ-134).
- Neue Farbrollen-Werte; diese ändern sich auf Zuruf.
- Gestaltung der übrigen Reiter.

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns (REQ-068).

## Abhängigkeiten

- **REQ-134** (Werkzeugleiste; angepasst), **REQ-002** (Sekundär-Pille der Navigation), **REQ-006, REQ-067, REQ-071, REQ-114, REQ-116** (Vorbilder), **REQ-131, REQ-133, REQ-137, REQ-138, REQ-139, REQ-144, REQ-145, REQ-147, REQ-151.**

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-07 | Erstellt aus Nacharbeit 0.16.1, Punkt 9. CEO (2026-12-07): klassischer Stil der übrigen Reiter, schmal, Feuilleton nicht Maßstab, Vorgabe Werkzeugleiste angenommen, keine vorherige Abgleich-Liste. Beauftragt (wörtlich): „starte komplett mit der Umsetzung“. Auslegungen markiert (Bausteine der Karten, Pille unabhängig vom Werkzeug, Zuordnung der Beschriftungen, Schriftgröße und Kontrast des Hinweises, klassische Formen in jedem Stil, keine festen Farbwerte, höchstens 25 % Höhe). Status „Abgestimmt“ | Anforderungsmanager |
| 2026-12-08 | Mini-Änderung AK-2 (Entscheidung Scrum Master, als Auslegung markiert): Sekundär-Pille nur für Werkzeuge mit Leiste unter der Werkzeugleiste (Verschieben, Einräumen, Deko, Bretter); „Aussehen“ ist eigenes Fenster, Werkzeugleiste währenddessen ausgeblendet, danach wieder sichtbar mit „Verschieben“ aktiv. AK-2 prüft den Wechsel nun mit „Einräumen“. | Anforderungsmanager |
| 2026-12-22 | Mini-Änderung 0.18.3, Kleinigkeit 2: Abstand zwischen „Verschieben“ und „Einräumen“ (Anforderung, AK-1). Status unverändert | Anforderungsmanager |
| 2026-12-27 | Stil „Feuilleton“ entfernt (REQ-071 AK-13), Verweise angepasst | Scrum Master |
