---
id: REQ-178
titel: Profil – „Deine Startseite“: Bereiche der Startseite sortieren und ein- oder ausblenden
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **festlegen, welche Bereiche meine Startseite zeigt und in welcher Reihenfolge**, damit **das für mich Wichtigste oben steht**.

Quelle: `sprints/sprint-18/plan-0.18.5.md`; Konzept vom CEO am 2026-12-25 bestätigt („Sieht alles super aus! … Starte mit der Umsetzung“). „**Auslegung**“ hat der CEO noch nicht gesehen.

CEO (2026-12-25, wörtlich): „Ich möchte alles unterhalb von der Grußformel, name und Tageszeitsymbol anpassen können in der angezeigten Reihenfolge und ob es angezeigt werden soll (ähnlich zur Anpassungsmöglichkeit bei "Für dich").“ – „im Reiter Profil zwischen Buchschatten und Logo soll "Deine Startseite" rein“ – gilt „wenn ich auf speichern klicke“.

Bild: [Startseite, Bilder 1–2](referenzen/KONZEPT-018-5-startseite.png).

## Anforderung (Satzschablone)

**Zeile und Blatt**
- Das System muss in Profil › App (REQ-066) zwischen „Buchschatten“ und „Logo“ die Zeile „Deine Startseite“ mit Pfeil und ohne Wert zeigen.
- Wenn der Nutzer sie antippt, muss das System von unten das Blatt „Deine Startseite“ öffnen: Ziehgriff, Titel, „✕“, je Bereich eine Zeile mit Griff „≡“ und Haken, „Speichern“ (Muster REQ-114, REQ-155).

**Bereiche**
- Das System muss die Bereiche in dieser Standardreihenfolge führen: „Gerade am Lesen“ (REQ-102), „Wunschliste“ (REQ-179), „Diese Woche“ (REQ-103), „Jahresziel“ (REQ-104), „Bingo“ (REQ-185), „Zitat des Tages“ (REQ-106). Ohne gespeicherte Einstellung, auch nach dem Update, sind alle sichtbar.
- Der Kopf mit Datum, Gruß, Name und Icon (REQ-101) bleibt immer oben und unverändert. Er steht nicht im Blatt.
- Das System muss die Bereiche aus einer zentralen Liste erzeugen. Ein künftig neuer Bereich ist sichtbar und steht hinter seinem Vorgänger der Standardreihenfolge. Unbekannte gespeicherte Kennungen muss das System ignorieren.

**Ändern und Speichern**
- Der Nutzer muss Zeilen am Griff ziehen und Haken durch Antippen der Zeile umschalten können (wie REQ-155, REQ-114).
- Reihenfolge und Haken sind Entwurf, bis der Nutzer „Speichern“ antippt. Dann muss das System sie dauerhaft über die Repository-Schnittstelle (ADR-0002) speichern, das Blatt schließen und die Startseite danach darstellen. Anders als bei „Für dich“ (REQ-155) gilt das auch für die Reihenfolge.
- „✕“, Antippen der Abdunklung, Herunterziehen und Android-Zurück müssen alle Änderungen verwerfen.
- Der letzte gesetzte Haken lässt sich nicht entfernen. Stattdessen erscheint kurz „Mindestens ein Abschnitt muss sichtbar sein“.
- Ausgeblendete Bereiche behalten ihren Platz in der Reihenfolge.

## Akzeptanzkriterien

### AK-1 Zeile im Profil
- **Gegeben** die Seite „Profil“
- **Wenn** der Nutzer die Karte „App“ betrachtet
- **Dann** steht „Deine Startseite“ mit Pfeil und ohne Wert direkt unter „Buchschatten“ und direkt über „Logo“

### AK-2 Blatt mit Standard
- **Gegeben** es ist keine Einstellung gespeichert
- **Wenn** der Nutzer „Deine Startseite“ antippt
- **Dann** öffnet sich das Blatt „Deine Startseite“ mit Ziehgriff, „✕“ und „Speichern“
- **Und** es zeigt „Gerade am Lesen“, „Wunschliste“, „Diese Woche“, „Jahresziel“, „Bingo“, „Zitat des Tages“ in dieser Reihenfolge, je mit Griff und gesetztem Haken
- **Und** die Startseite zeigt unter dem Kopf alle sechs Bereiche in dieser Reihenfolge

### AK-3 Speichern übernimmt Reihenfolge und Auswahl
- **Gegeben** das Blatt im Standard
- **Wenn** der Nutzer „Jahresziel“ an die erste Stelle zieht, den Haken bei „Diese Woche“ entfernt und „Speichern“ antippt
- **Dann** ist das Blatt geschlossen
- **Und** die Startseite zeigt unter dem unveränderten Kopf „Jahresziel“, „Gerade am Lesen“, „Wunschliste“, „Bingo“, „Zitat des Tages“

### AK-4 Ohne „Speichern“ ändert sich nichts
- **Gegeben** das Blatt im Standard; der Nutzer hat „Jahresziel“ an die erste Stelle gezogen und den Haken bei „Diese Woche“ entfernt
- **Wenn** er das Blatt über „✕“, die Abdunklung, Herunterziehen bzw. Android-Zurück schließt
- **Dann** zeigen die Startseite und das erneut geöffnete Blatt weiterhin den Standard

### AK-5 Mindestens ein Bereich
- **Gegeben** im Blatt ist nur noch der Haken bei „Gerade am Lesen“ gesetzt
- **Wenn** der Nutzer diese Zeile antippt
- **Dann** bleibt der Haken gesetzt, und kurz erscheint „Mindestens ein Abschnitt muss sichtbar sein“

### AK-6 Dauerhaft gespeichert
- **Gegeben** der Stand nach AK-3
- **Wenn** die App neu gestartet wird
- **Dann** zeigen Startseite und Blatt weiterhin diese Reihenfolge und Auswahl

### AK-7 Ausgeblendete behalten ihren Platz
- **Gegeben** „Diese Woche“ ist im Standard ausgeblendet und gespeichert
- **Wenn** der Nutzer das Blatt öffnet, den Haken bei „Diese Woche“ wieder setzt und speichert
- **Dann** steht „Diese Woche“ auf der Startseite wieder zwischen „Wunschliste“ und „Jahresziel“

### AK-8 Neue und unbekannte Bereiche
- **Gegeben** gespeichert ist die Reihenfolge „Zitat des Tages“, „Jahresziel“, eine unbekannte Kennung, „Gerade am Lesen“, „Diese Woche“, noch ohne „Wunschliste“ und „Bingo“
- **Wenn** Startseite und Blatt angezeigt werden
- **Dann** gilt „Zitat des Tages“, „Jahresziel“, „Bingo“, „Gerade am Lesen“, „Wunschliste“, „Diese Woche“, und „Wunschliste“ und „Bingo“ sind sichtbar
- **Und** die unbekannte Kennung erscheint nirgends und löst keinen Fehler aus

## Abgrenzung (nicht Teil dieses REQ)

- Anpassen des Kopfes, Zurücksetzen auf den Standard.
- Inhalt und Sortierung der Wunschliste (REQ-179), Inhalt und Ansicht des Bingos (REQ-185).

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).

## Abhängigkeiten

- **REQ-101, REQ-102:** Die dort beschriebene feste Reihenfolge unter dem Kopf ist jetzt nur noch der Standard, ergänzt um „Wunschliste“. Maßgeblich ist dieser REQ, die AKs dort bleiben gültig.
- **REQ-066, REQ-113, REQ-122, REQ-128, REQ-157** (Zeilenreihenfolge angepasst), **REQ-103, REQ-104, REQ-106, REQ-114, REQ-155** (unverändert), **REQ-179**, ADR-0002.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-25 | Erstellt aus den CEO-Entscheidungen vom 2026-12-25 (Plan 0.18.5), Konzept bestätigt („Sieht alles super aus!“) und beauftragt. Status „In Umsetzung“ (Festlegung Scrum Master) | Anforderungsmanager |
| 2026-12-25 | Anpassung 0.18.6 (REQ-185): neuer Bereich „Bingo“ hinter „Jahresziel“. Anforderung, AK-2, AK-3, AK-8 und Abgrenzung angepasst. Status unverändert | Anforderungsmanager |
