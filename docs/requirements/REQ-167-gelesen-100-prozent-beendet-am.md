---
id: REQ-167
titel: Status *gelesen* – Anzeige 100 % und Abfrage „Beendet am“
status: Implementiert
prioritaet: Should
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **dass gelesene Bücher auf 100 % stehen und ich beim Beenden nach dem Datum gefragt werde**, damit **auch früher gelesene Bücher richtig in der Statistik zählen**.

Quelle: `sprints/sprint-18/plan-0.18.1.md`; Inhalt und Konzept vom CEO am 2026-12-22 bestätigt („alles perfekt“), Umsetzung beauftragt („ja bitte!“).

## Anforderung (Satzschablone)

**100 %**
- Solange ein Buch den Status *gelesen* hat, muss das System überall, wo ein Lesefortschritt steht, 100 % anzeigen, auch bei schon bestehenden Büchern:
  - Lesefortschritt (REQ-023): voller Balken, im Modus „Seite“ „<Seitenanzahl> / <Seitenanzahl>“, im Modus „%“ „100 %“ (**Auslegung**).
  - Statistik-Pille (REQ-026): „100 %“, auch ohne Seitenanzahl (**Auslegung**). Unter der Statuspille bleibt ohne Seitenanzahl das Herz-Icon (**Auslegung**, dort steht kein Fortschritt).
- Das System darf dabei den gespeicherten Lesestand nicht ändern, keine Sitzung anlegen und die Statistikberechnung nicht ändern. Nach einem Wechsel auf einen anderen Status muss wieder der gespeicherte Lesestand erscheinen.
- Das Menü „Aktuelle Seite“ (REQ-024) arbeitet auch bei *gelesen* mit dem gespeicherten Lesestand; die Anzeige bleibt nach dem Sichern bei 100 % (**Auslegung**).

**Abfrage „Beendet am“**
- Wenn der Nutzer den Status auf *gelesen* wechselt (REQ-022), müssen Status und 100 % sofort gelten.
- Hat das Buch dabei kein „Beendet am“, muss das System das Fenster „Hast du das Buch heute beendet?“ mit „Ja“ und „Nein“ anzeigen. Hat es eines, bleibt es stehen und es erscheint keine Abfrage.
- „Ja“ speichert das heutige Datum (lokale Gerätezeit) und schließt das Fenster.
- „Nein“ öffnet „Wann hast du es ungefähr beendet?“ mit leerem Textfeld (**Auslegung**: leer), dem Hinweis „Zum Beispiel 14.03.2024, 03.2024 oder 2024. Ohne Datum zählt das Buch nicht in der Statistik.“ und „Sichern“.
- „Sichern“ muss annehmen: TT.MM.JJJJ, MM.JJJJ (= 01. des Monats), JJJJ (= 01.01. des Jahres) und leer (kein Datum). Leerzeichen am Rand werden ignoriert (**Auslegung**).
- Bei ungültiger Eingabe oder einem Datum in der Zukunft (geprüft nach der Ergänzung auf den 01., **Auslegung**) muss das System das Feld hervorheben, das Fenster offen lassen und darf nichts speichern.
- Wird die Abfrage ohne Antwort geschlossen, bleibt das Buch *gelesen* ohne „Beendet am“. Antippen von *gelesen* bei einem bereits *gelesenen* Buch löst keine Abfrage aus (**Auslegung**, kein Wechsel).

## Akzeptanzkriterien

### AK-1 100 % in den Buchdetails
- **Gegeben** ein schon bestehendes Buch *gelesen* mit 400 Seiten und gespeicherter Seite 120, im zweiten Durchlauf Modus „%“ mit 30
- **Wenn** die Buchdetails angezeigt werden
- **Dann** ist der Balken voll, darunter steht „400 / 400“ bzw. „100 %“, und die Statistik-Pille zeigt „100 %“

### AK-2 Ohne Seitenanzahl
- **Gegeben** ein Buch *gelesen* ohne Seitenanzahl
- **Wenn** die Buchdetails angezeigt werden
- **Dann** zeigt die Statistik-Pille „100 %“, unter der Statuspille steht das Herz-Icon

### AK-3 Lesestand bleibt erhalten
- **Gegeben** ein Buch *am lesen* mit 400 Seiten, Seite 120 und n Sitzungen
- **Wenn** der Nutzer *gelesen* und danach wieder *am lesen* wählt
- **Dann** zeigen die Buchdetails wieder „120 / 400“ und „30 %“, und es sind weiterhin n Sitzungen

### AK-4 Abfrage mit „Ja“
- **Gegeben** ein Buch *ungelesen* ohne „Beendet am“, heute ist der 22.12.2026
- **Wenn** der Nutzer *gelesen* wählt
- **Dann** gelten Status *gelesen* und 100 % sofort, und „Hast du das Buch heute beendet?“ erscheint
- **Und** nach „Ja“ ist das Fenster zu und „Beendet am“ 22.12.2026, auch nach Neustart

### AK-5 „Nein“ und ungefähres Datum
- **Gegeben** die Abfrage ist offen
- **Wenn** der Nutzer „Nein“ antippt, „14.03.2024“, „03.2024“ bzw. „2024“ einträgt (je ein Durchlauf) und „Sichern“ antippt
- **Dann** ist „Beendet am“ 14.03.2024, 01.03.2024 bzw. 01.01.2024, und das Buch zählt in der Statistik 2024
- **Und** das Fenster zeigte Frage und Hinweistext im genannten Wortlaut

### AK-6 Leeres Feld
- **Gegeben** das Fenster „Wann hast du es ungefähr beendet?“ ist offen
- **Wenn** der Nutzer das Feld leer lässt und „Sichern“ antippt
- **Dann** ist das Fenster zu, das Buch *gelesen* ohne „Beendet am“, und es zählt nicht als beendetes Buch in der Statistik

### AK-7 Ungültig oder Zukunft
- **Gegeben** heute ist der 22.12.2026, das Fenster mit dem Textfeld ist offen
- **Wenn** der Nutzer „31.02.2024“, „13.2024“, „letztes Jahr“, „23.12.2026“, „01.2027“ bzw. „2027“ sichert (je ein Durchlauf)
- **Dann** ist das Feld hervorgehoben, das Fenster bleibt offen, und es ist kein „Beendet am“ gespeichert
- **Und** „22.12.2026“, „12.2026“ und „2026“ werden angenommen

### AK-8 Datum schon vorhanden
- **Gegeben** ein Buch *am lesen* mit „Beendet am“ 14.03.2019
- **Wenn** der Nutzer *gelesen* wählt
- **Dann** erscheint keine Abfrage, und „Beendet am“ bleibt 14.03.2019

### AK-9 Schließen ohne Antwort
- **Gegeben** eines der beiden Fenster der Abfrage ist offen (je ein Durchlauf)
- **Wenn** der Nutzer es ohne Antwort schließt
- **Dann** bleibt das Buch *gelesen* mit 100 % ohne „Beendet am“, auch nach Neustart
- **Und** erneutes Antippen von *gelesen* löst keine Abfrage aus

## Abgrenzung (nicht Teil dieses REQ)

- Ändern und Leeren von „Beendet am“ im Reiter „Details“ (REQ-085, REQ-093); dort gilt weiter nur TT.MM.JJJJ.
- Automatischer Statuswechsel bei 100 % Fortschritt.
- Übersichten: Dort zeigen nur Bücher *am lesen* einen Fortschritt (REQ-037, REQ-102), unverändert.

## Qualitätsanforderungen

- Darstellung in allen Farbdesigns und Stilen (REQ-068, REQ-071).

## Abhängigkeiten

- **REQ-085** (Automatik durch Abfrage abgelöst; angepasst), **REQ-022, REQ-023, REQ-024, REQ-026** (angepasst), **REQ-081, REQ-084** (Statistik, unverändert), ADR-0002.

## Offene Fragen

<!-- Muss vor Status "Abgestimmt" leer sein. -->

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-12-22 | Erstellt aus den CEO-Entscheidungen vom 2026-12-22 (Plan 0.18.1). Auslegungen markiert (Anzeige „400 / 400“, ohne Seitenanzahl, Menü „Aktuelle Seite“, Prüfung der Zukunft, kein erneutes Fragen). Vom CEO bestätigt und beauftragt („alles perfekt“, „ja bitte!“). Status „In Umsetzung“ (Festlegung Scrum Master) | Anforderungsmanager |
