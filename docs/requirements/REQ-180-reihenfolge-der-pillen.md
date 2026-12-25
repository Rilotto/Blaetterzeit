---
id: REQ-180
titel: Blatt „„Für dich“ anpassen“ – Reihenfolge der Filterpillen ändern
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **die Reihenfolge der Filterpillen selbst festlegen**, damit **meine wichtigsten Pillen vorn stehen**.

Quelle: `sprints/sprint-18/plan-0.18.5.md`; Konzept vom CEO am 2026-12-25 bestätigt („Sieht alles super aus! … Starte mit der Umsetzung“). „**Auslegung**“ hat der CEO noch nicht gesehen.

CEO (2026-12-25, wörtlich): „Können wir bitte in der Anpassung bei "Für dich" auch mit aufnehmen, dass ich auch die Reihenfolge der Pillen festlegen und jederzeit ändern kann?“

Bild: [Pillen, Bild 6](referenzen/KONZEPT-018-5-pillen.png).

## Anforderung (Satzschablone)

**Umschaltung im Blatt**
- Das System muss im Blatt „„Für dich“ anpassen“ (REQ-114) unter dem Titel die Umschaltung „Abschnitte | Pillen“ zeigen. Das Blatt öffnet immer mit „Abschnitte“; dessen Inhalt bleibt wie in REQ-114 und REQ-155.
- Unter „Pillen“ muss das System alle Filterpillen (REQ-007) in ihrer aktuellen Reihenfolge zeigen, je mit Griff „≡“ und ohne Haken.
- Umschalten darf noch nicht gespeicherte Haken nicht verwerfen (**Auslegung**).

**Reihenfolge ändern**
- Wenn der Nutzer eine Pille am Griff an eine andere Stelle zieht, muss das System die neue Reihenfolge sofort anwenden und dauerhaft speichern (ADR-0002), ohne „Speichern“ (wie REQ-155).
- „Speichern“ bleibt unter „Pillen“ sichtbar, übernimmt die Haken der Abschnitte und schließt das Blatt. Schließen ohne „Speichern“ verwirft nur die Haken, nicht die Reihenfolge der Pillen.

**Wirkung**
- Die Reihenfolge gilt in der Filterleiste der Seite „Bücher“ und aller Übersichten.
- „Für dich“ bleibt beim Öffnen der Seite „Bücher“ aktiv (REQ-006), egal an welcher Stelle. Das System muss die aktive Pille in den sichtbaren Bereich der Filterleiste scrollen.
- Ohne gespeicherte Reihenfolge gilt die der Filterkonfiguration (REQ-007). Bei gespeicherter Reihenfolge steht eine künftig neue Pille am Ende; unbekannte gespeicherte Kennungen ignoriert das System (**Auslegung**, wie REQ-178).

## Akzeptanzkriterien

### AK-1 Umschaltung „Abschnitte | Pillen“
- **Gegeben** das Blatt wurde zuletzt mit „Pillen“ geschlossen
- **Wenn** der Nutzer es erneut öffnet
- **Dann** ist „Abschnitte“ gewählt und zeigt die Abschnitte mit Griff und Haken wie bisher

### AK-2 Liste der Pillen
- **Gegeben** keine gespeicherte Pillenreihenfolge
- **Wenn** der Nutzer „Pillen“ antippt
- **Dann** stehen dort „Alle“, „Für dich“, „Gerade am Lesen“, „Noch zu lesen“, „Wunschliste“ in dieser Reihenfolge, je mit Griff und ohne Haken, darunter „Speichern“

### AK-3 Ziehen gilt sofort und überall
- **Gegeben** die Liste aus AK-2
- **Wenn** der Nutzer „Wunschliste“ an die erste Stelle zieht und das Blatt mit „✕“ schließt
- **Dann** zeigen die Filterleisten der Seite „Bücher“ und der Übersichten „Wunschliste“, „Alle“, „Für dich“, „Gerade am Lesen“, „Noch zu lesen“
- **Und** nach einem Neustart ebenso

### AK-4 Haken und Pillen unabhängig
- **Gegeben** der Nutzer hat unter „Abschnitte“ den Haken bei „Sagas“ entfernt und danach unter „Pillen“ „Wunschliste“ an die erste Stelle gezogen
- **Wenn** er unter „Pillen“ „Speichern“ bzw. in einem zweiten Durchlauf „✕“ antippt
- **Dann** ist das Blatt geschlossen und „Sagas“ ausgeblendet bzw. weiterhin sichtbar
- **Und** „Wunschliste“ steht in beiden Fällen an erster Stelle

### AK-5 „Für dich“ bleibt aktiv und sichtbar
- **Gegeben** „Für dich“ steht an letzter Stelle, die Pillen sind breiter als der Bildschirm
- **Wenn** der Nutzer die Seite „Bücher“ öffnet
- **Dann** ist „Für dich“ aktiv und vollständig im sichtbaren Bereich der Filterleiste

### AK-6 Neue und unbekannte Pillen
- **Gegeben** gespeichert ist „Noch zu lesen“, eine unbekannte Kennung, „Alle“, „Für dich“, „Gerade am Lesen“, noch ohne „Wunschliste“
- **Wenn** Filterleiste und Blatt angezeigt werden
- **Dann** gilt „Noch zu lesen“, „Alle“, „Für dich“, „Gerade am Lesen“, „Wunschliste“, ohne die unbekannte Kennung

## Abgrenzung (nicht Teil dieses REQ)

- Pillen ausblenden, umbenennen, anlegen oder löschen (REQ-007 AK-9), Zurücksetzen der Reihenfolge.
- Filter nach Attributen (0.18.7).

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).

## Abhängigkeiten

- **REQ-006, REQ-007, REQ-039** (angepasst), **REQ-114, REQ-155** (unverändert; sie beschreiben den Teil „Abschnitte“), **REQ-179** (Pille „Wunschliste“), ADR-0002.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-25 | Erstellt aus den CEO-Entscheidungen vom 2026-12-25 (Plan 0.18.5), Konzept bestätigt („Sieht alles super aus!“) und beauftragt. Auslegungen markiert. Status „In Umsetzung“ (Festlegung Scrum Master) | Anforderungsmanager |
