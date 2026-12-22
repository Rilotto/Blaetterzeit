---
id: REQ-053
titel: Reiter „Details“ – Inhaltswarnungen als Pillen
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **die Inhaltswarnungen eines Buches als Pillen sehen**, damit **ich erkenne, ob und welche Warnungen markiert sind**.

Vorgabe des CEO (wörtlich, 2026-11-15): „Das selbe gilt auch für die Inhaltswarnungen. Setze hier bitte nur die "Warnungen markieren" um, nicht die große weiße Pille. Ist in meinen Augen doppelt umgesetzt und brauche ich nicht.“

Referenzbild: [referenzen/REF-details-01-uebersicht.png](referenzen/REF-details-01-uebersicht.png). Die optische Übereinstimmung prüft der CEO im Prototyp; sie ist kein Akzeptanzkriterium.

## Anforderung (Satzschablone)

- Das System muss je Buch eine Liste markierter Inhaltswarnungen führen (anfangs leer) und dauerhaft speichern (ADR-0002).
- Das System muss unter „Inhaltswarnungen“ jede markierte Warnung als gefüllte Pille darstellen, wie Genres (REQ-052).
- Ist „Nichts, wovor zu warnen ist“ gespeichert (REQ-174), muss das System dort nur die gefüllte Pille „Keine Warnungen“ darstellen (geprüft in REQ-174 AK-4).
- Wenn für ein Buch weder eine Inhaltswarnung noch „Nichts, wovor zu warnen ist“ gespeichert ist, muss das System unter „Inhaltswarnungen“ eine gestrichelte Pille „+ Warnungen markieren“ darstellen.
- Das System darf die große weiße Karte des Referenzbilds und den Text „Deine“ nicht darstellen.
- Wenn der Nutzer eine gestrichelte oder gefüllte Pille antippt, auch „Keine Warnungen“, muss das System das Auswahlfenster „Inhaltswarnungen“ öffnen (REQ-170).

## Akzeptanzkriterien

### AK-1 Ohne Markierung gestrichelte Pille
- **Gegeben** ein Buch ohne markierte Inhaltswarnungen und ohne „Nichts, wovor zu warnen ist“ (REQ-174)
- **Wenn** der Reiter „Details“ angezeigt wird
- **Dann** steht unter „Inhaltswarnungen“ die gestrichelte Pille „+ Warnungen markieren“
- **Und** es gibt keine weiße Karte und kein „Deine“

### AK-2 Markierte Warnungen als gefüllte Pillen
- **Gegeben** ein Buch mit zwei markierten Inhaltswarnungen (Testdaten)
- **Wenn** der Reiter „Details“ angezeigt wird
- **Dann** stehen unter „Inhaltswarnungen“ zwei gefüllte Pillen und keine gestrichelte

### AK-3 Pillen öffnen das Auswahlfenster
- **Gegeben** „+ Warnungen markieren“, eine markierte Warnung bzw. „Keine Warnungen“ wird angezeigt (je ein Durchlauf)
- **Wenn** der Nutzer die Pille antippt
- **Dann** öffnet sich das Auswahlfenster „Inhaltswarnungen“ (REQ-170), am Buch ändert sich dadurch nichts

## Abgrenzung (nicht Teil dieses REQ)

- Markieren von Warnungen (REQ-170 bis REQ-174).

## Qualitätsanforderungen

- Keine.

## Abhängigkeiten

- **REQ-051, REQ-052, REQ-170, REQ-174.**

## Offene Fragen

- Keine. („Bearbeiten“: REQ-051.)

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-11-15 | Erstellt aus CEO-Vorgabe „Reiter Details“ | Anforderungsmanager |
| 2026-11-15 | Status „Abgestimmt“ (CEO 2026-11-15, über den Scrum Master: „Der Rest ist in Ordnung.“) | Anforderungsmanager |
| 2026-12-22 | Mini-Änderung 0.18.3 (CEO: „1. ja 2. ja“): Pillen öffnen das Auswahlfenster (REQ-170), Pille „Keine Warnungen“ (REQ-174); Anforderung, AK-1, AK-3 und Abgrenzung. Status unverändert | Anforderungsmanager |
