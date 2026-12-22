---
id: REQ-161
titel: „Bei Thalia ansehen“ – Thalia-Suche im externen Browser aus dem Auswahlmenü der Buchdetails und aus dem Reiter „Foto“ der Bearbeitungsleiste
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **ein Buch mit einem Tipp bei Thalia ansehen**, damit **ich dort Bilder von Cover, Buchrücken oder Schnitt finde, die ich selbst speichern und über „Aus Galerie auswählen“ übernehmen kann**.

Quelle: CEO-Feedback zu 0.17.2 (Projekt-Dokument `claude/feedback-0.17.2.md`, Punkt 3), alle Punkte vom CEO im Chat entschieden; Umsetzung am 2026-12-16 freigegeben. Vorgaben: Eintrag „Bei Thalia ansehen“ bei „Buchrücken +“, „Schnitt +“ und beim Cover (dort zusätzlich zu „Cover online suchen“) sowie im Bibliotheks-Editor › Bearbeitungsleiste › Reiter „Foto“. Öffnet die Thalia-Suche im externen Browser mit der ISBN, ohne ISBN mit Titel + Autor. Menü Rücken/Schnitt: Scannen · Aus Galerie auswählen · Bei Thalia ansehen (Lupen-Icon). Kein automatisches Auslesen von Händlerseiten. Nur Thalia.

## Anforderung (Satzschablone)

**Auswahlmenü der Buchdetails (REQ-015)**
- Das System muss im Auswahlmenü der Bereiche „Buchrücken“ und „Schnitt“ sowie der Rückseite (seit 0.18.2, REQ-168) die Optionen in dieser Reihenfolge anbieten: „Scannen“, „Aus Galerie auswählen“, „Bei Thalia ansehen“; bei hinterlegtem Bild danach „Foto entfernen“ (REQ-015).
- Das System muss im Auswahlmenü des Bereichs „Cover“ zusätzlich zu „Cover online suchen“ die Option „Bei Thalia ansehen“ anbieten, direkt unter „Cover online suchen“ (**Auslegung**: Reihenfolge). Reihenfolge damit: „Scannen“, „Aus Galerie auswählen“, „Cover online suchen“, „Bei Thalia ansehen“, ggf. „Cover in Galerie speichern“ (REQ-129), ggf. „Foto entfernen“.
- Neben „Bei Thalia ansehen“ steht das Lupen-Icon, im Cover-Menü ebenfalls (**Auslegung**: dasselbe Icon wie bei „Cover online suchen“, CEO-Vorgabe „Lupen-Icon“).

**Bearbeitungsleiste, Reiter „Foto“ (REQ-138)**
- Das System muss im Reiter „Foto“ der Bearbeitungsleiste statt des Platzhalters „später“ den Eintrag „Bei Thalia ansehen“ mit Lupen-Icon anzeigen. Er bezieht sich auf das ausgewählte Buch, auch wenn bei einem Stapel „Stapel“ aktiv ist (**Auslegung**, wie „Lage“ und „Maße“ in REQ-141).
- **Auslegung:** Weitere Inhalte des Reiters „Foto“ (z. B. Scannen) sind nicht Teil dieses REQ; der Reiter zeigt vorerst nur diesen Eintrag.

**Wirkung**
- Wenn der Nutzer „Bei Thalia ansehen“ antippt, muss das System die Thalia-Suche (thalia.de) im externen Browser des Geräts öffnen (in der Web-App in einem neuen Browser-Tab, **Auslegung**).
- Suchbegriff: Hat das Buch eine ISBN, muss das System nach der ISBN suchen. Hat es keine ISBN, nach Titel und Autor, getrennt durch ein Leerzeichen; ohne Autor nur nach dem Titel (**Auslegung**: Trennzeichen und Fall ohne Autor wie REQ-118).
- **Auslegung:** Die ISBN wird ohne Bindestriche und Leerzeichen übergeben. Die genaue Adresse der Thalia-Suche legt der Entwickler zentral fest (eine Stelle, auf Zuruf änderbar); sie ist kein Akzeptanzkriterium.
- Im Auswahlmenü der Buchdetails muss das System das Menü beim Antippen schließen. In der Bearbeitungsleiste bleiben Leiste, Reiter und Auswahl unverändert offen (**Auslegung**).
- Das System darf am Buch, am Bild des Bereichs und am Entwurf des Editors nichts verändern.
- Das System darf an Thalia ausschließlich den Suchbegriff (ISBN bzw. Titel und Autor) übermitteln.
- Das System darf Inhalte der Thalia-Seite nicht automatisch auslesen oder übernehmen. Bilder übernimmt der Nutzer selbst, z. B. über „Aus Galerie auswählen“.
- **Auslegung:** Ob eine Internetverbindung besteht, prüft die App nicht; das zeigt der Browser.
- Die Option wird unabhängig davon angeboten, ob Kamera- oder Galeriezugriff erlaubt ist (**Auslegung**, wie REQ-118).

## Akzeptanzkriterien

### AK-1 Menü Buchrücken und Schnitt
- **Gegeben** die Buchdetails eines Buches ohne Bilder
- **Wenn** der Nutzer „Buchrücken +“ antippt, im zweiten Durchlauf „Schnitt +“
- **Dann** zeigt das Auswahlmenü genau „Scannen“, „Aus Galerie auswählen“, „Bei Thalia ansehen“ in dieser Reihenfolge, „Bei Thalia ansehen“ mit Lupen-Icon
- **Und** „Cover online suchen“ erscheint nicht

### AK-2 Menü Cover
- **Gegeben** die Buchdetails eines Buches mit Frontcover
- **Wenn** der Nutzer das Cover antippt (nach der Doppeltipp-Wartezeit, REQ-015)
- **Dann** zeigt das Auswahlmenü „Scannen“, „Aus Galerie auswählen“, „Cover online suchen“, „Bei Thalia ansehen“, „Cover in Galerie speichern“, „Foto entfernen“ in dieser Reihenfolge

### AK-3 Suche mit ISBN
- **Gegeben** ein Buch mit ISBN „978-3-551-55167-2“, Titel „Harry Potter und der Stein der Weisen“ und Autor „J. K. Rowling“
- **Wenn** der Nutzer im Menü des Bereichs „Buchrücken“ „Bei Thalia ansehen“ antippt
- **Dann** wird im externen Browser die Thalia-Suche mit dem Suchbegriff „9783551551672“ geöffnet
- **Und** das Auswahlmenü ist geschlossen, das Buch ist unverändert

### AK-4 Suche ohne ISBN
- **Gegeben** ein Buch ohne ISBN mit Titel „Fourth Wing“ und Autor „Rebecca Yarros“, im zweiten Durchlauf ohne ISBN und ohne Autor
- **Wenn** der Nutzer im Menü des Bereichs „Cover“ „Bei Thalia ansehen“ antippt
- **Dann** wird die Thalia-Suche mit „Fourth Wing Rebecca Yarros“ bzw. „Fourth Wing“ geöffnet

### AK-5 Reiter „Foto“ der Bearbeitungsleiste
- **Gegeben** im Editor-Modus ist „Alpha“ (ISBN „9783551551672“) ausgewählt
- **Wenn** der Nutzer den Reiter „Foto“ und dann „Bei Thalia ansehen“ antippt
- **Dann** zeigte der Reiter „Bei Thalia ansehen“ mit Lupen-Icon und nicht „später“
- **Und** die Thalia-Suche mit „9783551551672“ wird im externen Browser geöffnet
- **Und** die Bearbeitungsleiste ist weiter offen, „Alpha“ ist ausgewählt, Lage und Platz sind unverändert

### AK-6 Nur der Suchbegriff geht an Thalia
- **Gegeben** ein Buch mit ISBN, Titel, Autor, Bewertung und Notizen
- **Wenn** der Nutzer „Bei Thalia ansehen“ antippt
- **Dann** enthält die geöffnete Adresse außer der Thalia-Adresse nur den Suchbegriff „<ISBN>“ und keine weiteren Angaben des Nutzers oder seiner Bücher
- **Und** die App ruft selbst keine Thalia-Seite ab

## Abgrenzung (nicht Teil dieses REQ)

- Andere Händler oder Dienste (CEO: „Nur Thalia“).
- Automatisches Auslesen oder Übernehmen von Bildern oder Angaben aus Händlerseiten.
- „Bei Thalia ansehen“ im Blatt „Manueller Eintrag“ (REQ-032) – nicht gefordert.
- Weitere Inhalte des Reiters „Foto“ der Bearbeitungsleiste.

## Qualitätsanforderungen

- Datenschutz: An Thalia geht ausschließlich der Suchbegriff (AK-6).
- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).

## Abhängigkeiten

- **REQ-015** (Auswahlmenü; Optionen um „Bei Thalia ansehen“ ergänzt, Verweis nachgezogen), **REQ-118** (Regel für den Suchbegriff), **REQ-129** (Reihenfolge im Cover-Menü).
- **REQ-138** (Reiter „Foto“ war Platzhalter „später“; AK-7 nachgezogen), **REQ-141** (Stapel), **REQ-060, REQ-063** (ISBN), **REQ-156** (Autor).
- Icons: vorhandenes Lupen-Icon (`icon-lupe.png`), keine Icon-Bibliothek.

## Offene Fragen

- Keine.

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-16 | Erstellt aus CEO-Feedback 0.17.2 (`feedback-0.17.2.md`, Punkt 3), vom CEO im Chat entschieden, Umsetzung am 2026-12-16 freigegeben. Auslegungen markiert (Platz im Cover-Menü, Lupen-Icon auch im Cover-Menü, Reiter „Foto“ nur mit diesem Eintrag, wirkt bei „Stapel“ auf das Einzelbuch, Web-App neuer Tab, Suchbegriff-Regel wie REQ-118, ISBN ohne Bindestriche, Adresse zentral, Leiste bleibt offen, kein Internet-Check). Status „Abgestimmt“ | Anforderungsmanager |
| 2026-12-22 | Folgeänderung 0.18.2 (CEO-Entscheidungen 2026-12-22, Plan 0.18.2): „Bei Thalia ansehen“ auch im Auswahlmenü der Rückseite (REQ-168). AKs unverändert. Status unverändert | Anforderungsmanager |
