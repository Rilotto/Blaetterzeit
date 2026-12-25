---
id: REQ-168
titel: Buchdetails – Rückseite des Buches mit Foto, Wischen und Seitenanzeige
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **mein Buch in den Buchdetails umdrehen und ein Foto der Rückseite hinterlegen**, damit **ich mein Buch von allen Seiten sehe, auch im 3D-Modell**.

Quelle: `sprints/sprint-18/plan-0.18.2.md`; Inhalt und Konzept samt Auslegungen vom CEO am 2026-12-22 bestätigt („1. ja 2. ja“), Umsetzung beauftragt.

## Anforderung (Satzschablone)

**Seitenanzeige und Wechsel**
- Das System muss in den Buchdetails unter dem Cover mittig zwei Markierungen als Seitenanzeige darstellen: links für das Cover, rechts für die Rückseite. Die aktive Markierung ist eine längliche Pille, die andere ein kleiner Punkt. Der Punkt muss in hellen Farbdesigns deutlich erkennbar sein, mindestens 3 : 1 Kontrast zum Hintergrund (**Auslegung**: Maß).
- Beim Öffnen der Buchdetails muss das System das Cover zeigen (**Auslegung**).
- Wenn der Nutzer im Cover nach links wischt, muss das System die Rückseite zeigen; beim Wischen nach rechts wieder das Cover. Buchrücken und Schnitt bleiben dabei stehen.
- Das System muss auch beim Antippen einer Markierung zur zugehörigen Seite wechseln (**Auslegung**).
- Das System muss den Wechsel als kurzes Umdrehen des Buches animieren; ist im Gerät reduzierte Bewegung eingestellt, wechselt es ohne Animation (**Auslegung**).
- Ein Wischen darf weder das Auswahlmenü noch die 3D-Ansicht öffnen. Senkrechtes Scrollen, das auf dem Buch beginnt, muss möglich bleiben (**Auslegung**).

**Rückseite ohne Foto**
- Seit 0.18.4: Ohne Foto, aber mit Text „Worum geht es?“ zeigt die Rückseite diesen Text (REQ-177).
- Ohne Foto und ohne diesen Text muss das System die Rückseite in der Größe des Covers als gestricheltes Feld in der Art von „Buchrücken +“ und „Schnitt +“ (REQ-014) mit der waagerechten Beschriftung „Rückseite +“ darstellen.

**Foto der Rückseite**
- Wenn der Nutzer die Rückseite antippt, muss das System das Auswahlmenü (REQ-015) mit „Scannen“, „Aus Galerie auswählen“, „Bei Thalia ansehen“ und, nur bei hinterlegtem Foto, „Foto entfernen“ öffnen. „Cover online suchen“ und „Cover in Galerie speichern“ gibt es dort nicht (**Auslegung**).
- Danach folgt der Zuschnitt wie beim Cover (REQ-017), mit dem Seitenverhältnis des Covers. Nach dem Bestätigen ist die Rückseite mit dem neuen Foto zu sehen (**Auslegung**, wie REQ-017).
- Das System muss das Foto wie die übrigen Bilder dauerhaft speichern (REQ-019) und beim Löschen des Buches mitlöschen (REQ-127, **Auslegung**).
- Ein Doppeltipp auf die Rückseite muss wie beim Cover die 3D-Ansicht öffnen (REQ-074), beim Hörbuch den Hinweis zeigen (REQ-078) (**Auslegung**).

**3D-Modell**
- Das System muss das Foto auf der Rückseite des 3D-Modells (REQ-076) zeigen. Ohne Foto zeigt es den Text „Worum geht es?“ (REQ-177), ohne beides bleibt das 3D-Modell wie bisher.

## Akzeptanzkriterien

### AK-1 Seitenanzeige und Start mit dem Cover
- **Gegeben** ein Buch mit Fotos von Cover und Rückseite, dessen Buchdetails zuletzt mit der Rückseite verlassen wurden
- **Wenn** die Buchdetails erneut geöffnet werden
- **Dann** ist das Cover zu sehen, darunter stehen mittig zwei Markierungen
- **Und** die linke ist eine längliche Pille (aktiv), die rechte ein kleiner Punkt
- **Und** der Punkt hat in jedem hellen Farbdesign mindestens 3 : 1 Kontrast zum Hintergrund

### AK-2 Wechsel durch Wischen oder Antippen der Markierung
- **Gegeben** die Buchdetails zeigen das Cover
- **Wenn** der Nutzer im Cover nach links wischt, im zweiten Durchlauf die rechte Markierung antippt
- **Dann** ist statt des Covers die Rückseite zu sehen, die rechte Markierung ist die Pille, Buchrücken und Schnitt sind unverändert
- **Und** nach einem Wischen nach rechts bzw. Antippen der linken Markierung ist wieder das Cover zu sehen und die linke Markierung die Pille
- **Und** gewendet wird ab 40 px waagerechtem Weg, wenn der waagerechte Weg größer ist als der senkrechte; eine kürzere Bewegung wendet nicht (**Auslegung**)

### AK-3 Wischen und Scrollen lösen nichts anderes aus
- **Gegeben** die Buchdetails zeigen das Cover, im zweiten Durchlauf die Rückseite
- **Wenn** der Nutzer dort waagerecht wischt
- **Dann** öffnet sich weder das Auswahlmenü noch die 3D-Ansicht, auch nicht nach Ablauf der Doppeltipp-Wartezeit
- **Und** eine senkrechte Bewegung auf dem Buch wechselt die Seite nicht und scrollt die Buchdetails

### AK-4 Umdrehen und reduzierte Bewegung
- **Gegeben** im Gerät ist reduzierte Bewegung aus, im zweiten Durchlauf an
- **Wenn** der Nutzer zur anderen Seite wechselt
- **Dann** wird der Wechsel als Umdrehen animiert bzw. erfolgt ohne Animation

### AK-5 Rückseite ohne Foto
- **Gegeben** ein Buch ohne Foto der Rückseite und ohne Text „Worum geht es?“
- **Wenn** die Rückseite gezeigt wird
- **Dann** steht in einem gestrichelten Feld in Covergröße waagerecht „Rückseite +“, Fläche, Rahmen und Schrift wie bei „Buchrücken +“ (REQ-014)

### AK-6 Auswahlmenü der Rückseite
- **Gegeben** die Rückseite ohne Foto, im zweiten Durchlauf mit Foto
- **Wenn** der Nutzer sie einmal antippt
- **Dann** zeigt das Auswahlmenü genau „Scannen“, „Aus Galerie auswählen“, „Bei Thalia ansehen“, mit Foto zusätzlich zuletzt „Foto entfernen“

### AK-7 Foto hinterlegen
- **Gegeben** ein Buch mit Breite 12, Höhe 18, Dicke 2 und Coverbild
- **Wenn** der Nutzer über das Auswahlmenü der Rückseite ein Bild auswählt und den Zuschnitt bestätigt
- **Dann** hatte der Startrahmen das Seitenverhältnis 12 : 18, und die Buchdetails zeigen die Rückseite mit dem Foto ohne „Rückseite +“
- **Und** das Foto ist auch nach einem Neustart auf der Rückseite, Cover, Buchrücken und Schnitt sind unverändert

### AK-8 Foto entfernen und Buch löschen
- **Gegeben** ein Buch mit Fotos von Cover und Rückseite, ohne Text „Worum geht es?“
- **Wenn** der Nutzer im Auswahlmenü der Rückseite „Foto entfernen“ wählt
- **Dann** zeigt die Rückseite „Rückseite +“, auch nach Neustart, und das Cover ist unverändert
- **Und** wird stattdessen das Buch gelöscht (REQ-127), ist das Rückseitenfoto nicht mehr gespeichert

### AK-9 Rückseite im 3D-Modell
- **Gegeben** ein Buch mit Foto der Rückseite, im zweiten Durchlauf ohne Foto und ohne Text „Worum geht es?“
- **Wenn** das 3D-Modell auf die Rückseite gedreht wird
- **Dann** zeigt sie das Foto bzw. die Fläche ohne Bild wie bisher (REQ-076, REQ-163)

### AK-10 Doppeltipp auf die Rückseite
- **Gegeben** die Buchdetails eines Taschenbuchs, im zweiten Durchlauf eines Hörbuchs, zeigen die Rückseite
- **Wenn** der Nutzer doppelt darauf tippt
- **Dann** öffnet sich die 3D-Ansicht bzw. erscheint der Hinweis nach REQ-078
- **Und** das Auswahlmenü erscheint nicht

## Abgrenzung (nicht Teil dieses REQ)

- Rückseitentext als Ersatz für ein fehlendes Foto samt dynamischer Schriftgröße (REQ-177).
- Rückseite in Buchlisten, Regalen und Bibliotheken.
- Neu Zuschneiden nach Maßänderung (REQ-169).

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).
- Die Markierungen sind für Screenreader benannt, die aktive ist als solche erkennbar.

## Abhängigkeiten

- **REQ-014, REQ-015, REQ-017, REQ-019, REQ-073, REQ-074, REQ-076, REQ-127, REQ-161** (angepasst), **REQ-016, REQ-078, REQ-163** (unverändert), **REQ-169**.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-22 | Erstellt aus den CEO-Entscheidungen vom 2026-12-22 (Plan 0.18.2), vom CEO bestätigt und beauftragt („1. ja 2. ja“). Auslegungen markiert. Priorität „Should“ (Festlegung Anforderungsmanager wie REQ-167). Status „Abgestimmt“ | Anforderungsmanager |
| 2026-12-22 | AK-2 präzisiert: Wischschwelle 40 px, waagerechter Weg größer als senkrechter (**Auslegung**, Vorgabe Scrum Master, vom CEO noch nicht gesehen). Status unverändert | Anforderungsmanager |
| 2026-12-22 | Mini-Änderung 0.18.3, Kleinigkeit 4: inaktiver Punkt in hellen Farbdesigns deutlicher (Anforderung, AK-1). Status unverändert | Anforderungsmanager |
| 2026-12-23 | Folgeänderung 0.18.4 (Plan 0.18.4, CEO-bestätigt): „Rückseite +“ nur noch ohne Foto und ohne Text „Worum geht es?“ (REQ-177). Anforderung, AK-5, AK-8, AK-9, Abgrenzung angepasst. Status unverändert | Anforderungsmanager |
