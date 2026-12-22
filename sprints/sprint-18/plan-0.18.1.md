# Sprint 18, Teil A – Version 0.18.1

**Basis:** `main` (a4feebb, 0.17.3). **Branch:** `sprint-18/teil-a`.
**Quelle:** Projekt-Dokument `claude/sprint-18.md`; Konzept (fünf Bildschirme) vom CEO am 2026-12-22 bestätigt („alles perfekt“), Umsetzung beauftragt („ja bitte!“). Kein Prototyp angefordert.
**Pflichtprüfungen:** Kein Branch mit fehlendem Inhalt (`sprint-17/optik` ist 1 Commit voraus, dessen Inhalt steht vollständig in `main`). Höchste REQ-Nummer: 164.

| REQ | Inhalt | Weg |
|---|---|---|
| REQ-165 | Update-Fenster nach einem Update | voll |
| REQ-166 | „Versionsinfo“ öffnet die Änderungen | voll |
| REQ-167 | Status *gelesen*: Anzeige 100 % und Abfrage „Beendet am“ | voll |
| REQ-085, REQ-113 u. a. | Folgeänderungen, Version 0.18.1 | Mini |

## CEO-Entscheidungen (2026-12-22)

### Update-Fenster (REQ-165)
- Öffnet sich automatisch beim ersten Start nach einem Update, zeigt die Änderungen aller Versionen, die neuer sind als die zuletzt genutzte. Neueste oben.
- Fenster in der Bildschirmmitte im Pergament-Stil. Überschrift „Hey <Name>, das ist neu:“ (Name aus dem Profil; ohne Name „Hey, das ist neu:“), darunter „Version x.y.z“ als kleine Versionsüberschrift je Version, dann Aufzählungspunkte untereinander. Inhalt scrollbar, Überschrift und Knopf bleiben sichtbar. Knopf „Alles klar“ schließt.
- Jeder Punkt beginnt mit einem in Primär hervorgehobenen, fetten Schlüsselwort mit Doppelpunkt.
- Immer in den Pergament-Farben, egal welches Farbdesign gewählt ist.
- Neuinstallation: kein Fenster. Historie beginnt mit 0.18.1.
- Beim ersten Update auf 0.18.1 ist keine zuletzt genutzte Version gespeichert. Enthält die App schon Nutzerdaten (Bücher oder Einstellungen), gilt das als Update und 0.18.1 wird angezeigt.
- Auslegung SM: Die Version gilt erst nach dem Schließen (Knopf, Android-Zurück, Tippen außerhalb) als gesehen. Gibt es für die übersprungenen Versionen keinen Eintrag, erscheint kein Fenster.
- Texte 0.18.1 (vom CEO bestätigt):
  - **Update-Fenster:** Nach jedem Update siehst du hier kurz, was sich geändert hat.
  - **Versionsinfo:** Alle Änderungen kannst du jederzeit im Profil nachlesen.
  - **Gelesen:** Fertige Bücher stehen jetzt automatisch auf 100 %.
  - **Beendet am:** Du wirst gefragt, wann du das Buch beendet hast. Ungefähr reicht auch.

### Versionsinfo (REQ-166)
- Zeile Profil › App › „Versionsinfo“ zeigt hinter der Versionsnummer einen Pfeil wie die anderen Zeilen und öffnet ein Fenster von unten (wie die anderen Menüs, im gewählten Farbdesign), Titel „Versionsinfo“, ✕. Inhalt: alle Versionen mit Eintrag, neueste oben, gleiche Darstellung der Punkte, scrollbar.

### „Gelesen“ (REQ-167)
- Bücher mit Status *gelesen* zeigen überall, wo ein Lesefortschritt steht, 100 % (auch schon bestehende). Der gespeicherte Lesestand bleibt unverändert und erscheint wieder, wenn der Status zurückgeändert wird. Keine zusätzliche Lesesitzung, keine Änderung der Statistikberechnung.
- Beim Wechsel auf *gelesen* ohne „Beendet am“: Fenster „Hast du das Buch heute beendet?“ mit „Ja“ (heutiges Datum) und „Nein“.
- „Nein“ → „Wann hast du es ungefähr beendet?“ mit einem Textfeld, Hinweis „Zum Beispiel 14.03.2024, 03.2024 oder 2024. Ohne Datum zählt das Buch nicht in der Statistik.“ und „Sichern“.
- Erlaubt: TT.MM.JJJJ, MM.JJJJ (= 01. des Monats), JJJJ (= 01.01.), leer (kein Datum). Ungültig oder in der Zukunft: Feld hervorgehoben, Fenster bleibt offen, nichts gespeichert.
- „Beendet am“ schon vorhanden: bleibt stehen, keine Abfrage.
- Status und 100 % gelten sofort mit der Statuswahl. Wird die Abfrage ohne Antwort geschlossen, bleibt das Buch *gelesen* ohne Datum.

## Schnittstellen-Absprache Entwickler / Tester
- `src/domain/aenderungen.ts`: `interface Aenderung { stichwort: string; text: string }`, `interface VersionsAenderungen { version: string; punkte: Aenderung[] }`, `AENDERUNGEN: VersionsAenderungen[]` (neueste zuerst), `versionVergleichen(a, b): number`, `aenderungenSeit(gesehen: string | undefined, aktuell: string, liste = AENDERUNGEN): VersionsAenderungen[]` (undefined = alle bis `aktuell`).
- Zuletzt gesehene Version: Einstellungsspeicher (vorhandene Repository-Schnittstelle), Schlüssel `zuletztGeseheneVersion`, Wert z. B. „0.18.1“.
- Update-Fenster: `[data-update-fenster]` (role=dialog), Überschrift `[data-update-titel]`, je Version `[data-update-version="0.18.1"]`, Punkt `[data-update-punkt]` mit `[data-update-stichwort]`, scrollbarer Bereich `[data-update-inhalt]`, Knopf „Alles klar“.
- Komponente `src/aenderungen/UpdateFenster.tsx`, Props `{ name?: string; versionen: VersionsAenderungen[]; onSchliessen(): void }`. In der App erscheint sie nach dem Laden über der ersten Seite.
- Versionsinfo: `BlattUnten` „Versionsinfo“, Inhalt mit denselben `data-update-version`/`-punkt`/`-stichwort`-Kennungen (gemeinsame Listen-Komponente).
- `src/domain/buch.ts`: `statusSetzen(buch, status)` setzt kein Datum mehr; `ungefaehresDatum(text: string, jetzt: Date): { ok: true; datum?: string } | { ok: false }` (Datum „JJJJ-MM-TT“).
- Abfrage: `[data-rueckfrage-fenster="beendet-heute"]` (Knöpfe „Ja“, „Nein“) und `[data-rueckfrage-fenster="beendet-ungefaehr"]` (Textfeld mit Beschriftung = Frage, `aria-invalid="true"` bei Fehler, Knopf „Sichern“).
