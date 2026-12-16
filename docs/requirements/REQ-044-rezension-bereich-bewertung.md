---
id: REQ-044
titel: Reiter „Rezension“ – Bereich „Bewertung“ mit 14 Bewertungskriterien
status: Implementiert
prioritaet: Must
art: funktional
quelle: CEO
ersetzt: []
ersetzt_durch:
freigegeben_in:
---

## Ziel / Nutzen

Als **Nutzer** möchte ich **ein Buch nach mehreren Kriterien bewerten**, damit **ich festhalte, wie mir einzelne Aspekte gefallen haben**.

Vorgabe des CEO (wörtlich, 2026-11-13): „So beinhaltet Rezension die Bereiche Bewertung (inkl. Filtersymbol (später hinterlegte Funktionalität -> auf To-Do Liste setzen)) und die eigene Rezension als Textfeld. […] Die Bewertungskriterien kann ich selbst in der App auswählen aus einer verfügbaren Liste. Das ist aber die Filterfunktion, welche wir erst später umsetzen möchten.“

Mit dem CEO festgelegt (2026-11-13, über den Scrum Master): Kriterien und Reihenfolge; bis zur Filterfunktion sind alle 14 sichtbar; Bewertung je Kriterium 1–5 (fünf Symbole). CEO 2026-11-15 zu Farben/Gestaltung: „wie im Screenshot“.

Referenzbild: [referenzen/REF-rezension-01-bewertung.png](referenzen/REF-rezension-01-bewertung.png). Es zeigt nur sechs Kriterien („Figuren“ statt Haupt-/Nebenfiguren); maßgeblich ist die Liste unten. Die optische Übereinstimmung prüft der CEO im Prototyp; sie ist kein Akzeptanzkriterium.

## Anforderung (Satzschablone)

- Wenn der Reiter „Rezension“ (REQ-043) aktiv ist, muss das System den Bereich „Bewertung“ mit der Überschrift „Bewertung“ anzeigen.
- Das System muss rechts neben der Überschrift ein Filtersymbol darstellen.
- Wenn der Nutzer das Filtersymbol antippt, muss das System das Blatt „Bewertungskriterien“ öffnen (seit 0.17.3, REQ-164).
- Wenn für ein Buch keine eigene Kriterienauswahl gespeichert ist (REQ-164), muss das System im Bereich „Bewertung“ genau diese 14 Bewertungskriterien in genau dieser Reihenfolge (Standardreihenfolge) darstellen: Sterne, Tempo, Weltenbau, Spice, Spannung, Action, Hauptfiguren, Nebenfiguren, Plot Twist, Tränen, Romantik, Humor, Grusel, Dialoge.
- Das System muss „Sterne“ immer an erster Stelle darstellen.
- Das System muss je Bewertungskriterium dessen Namen und fünf Symbole des Kriteriums (REQ-046) darstellen.
- Das System muss Überschrift, Filtersymbol, Karte, Trennlinien und Kriteriennamen wie im Referenzbild darstellen, mit Farben aus zentralen Farbrubriken.
- Abstände (Nacharbeit 0.16.1, Punkt 4): Die Abstände zwischen den fünf Symbolen eines Kriteriums müssen 2/3 der Werte von Version 0.16.0 betragen; der Wert ist zentral definiert. Den gewonnenen Platz erhält der Kriterienname, sodass jeder Kriterienname ohne Textumbruch in einer Zeile steht.
  - **Auslegung:** Passt ein Name trotzdem nicht in eine Zeile, wird er wie bisher getrennt (REQ-111). Der Stufentext (REQ-048) ist nicht betroffen.

## Akzeptanzkriterien

### AK-1 Bereich „Bewertung“ im Reiter „Rezension“
- **Gegeben** die Buchdetails werden angezeigt
- **Wenn** der Reiter „Rezension“ aktiv ist
- **Dann** wird der Bereich mit der Überschrift „Bewertung“ und dem Filtersymbol angezeigt

### AK-2 14 Kriterien in fester Reihenfolge
- **Gegeben** der Bereich „Bewertung“ eines Buches ohne eigene Kriterienauswahl (REQ-164) wird angezeigt
- **Wenn** die Kriterien von oben nach unten gelesen werden
- **Dann** lauten sie genau: Sterne, Tempo, Weltenbau, Spice, Spannung, Action, Hauptfiguren, Nebenfiguren, Plot Twist, Tränen, Romantik, Humor, Grusel, Dialoge

### AK-3 Fünf Symbole je Kriterium
- **Gegeben** der Bereich „Bewertung“ wird angezeigt
- **Wenn** eine beliebige Kriterienzeile betrachtet wird
- **Dann** enthält sie den Kriteriennamen und genau fünf Symbole dieses Kriteriums

### AK-4 Filtersymbol öffnet die Kriterienauswahl
- **Gegeben** der Bereich „Bewertung“ wird angezeigt
- **Wenn** der Nutzer das Filtersymbol antippt
- **Dann** öffnet sich das Blatt „Bewertungskriterien“ (REQ-164)
- **Und** solange nichts gespeichert wird, bleiben Kriterien, Reihenfolge und Bewertungen im Bereich „Bewertung“ unverändert

### AK-5 Engere Symbole, Namen in einer Zeile
- **Gegeben** der Bereich „Bewertung“ wird bei einer Bildschirmbreite von 360 px angezeigt
- **Wenn** die Kriterienzeilen betrachtet werden
- **Dann** beträgt der Abstand zwischen zwei benachbarten Symbolen 2/3 des Werts von Version 0.16.0 (zentral definierter Wert)
- **Und** jeder der 14 Kriteriennamen, auch „Hauptfiguren“, „Nebenfiguren“ und „Plot Twist“, steht in genau einer Zeile ohne Trennung

## Abgrenzung (nicht Teil dieses REQ)

- Inhalt und Verhalten der Kriterienauswahl über das Filtersymbol (REQ-164).
- Setzen einer Bewertung (REQ-045), Icons und Farben der Kriterien (REQ-046), Stufentexte (REQ-048).

## Qualitätsanforderungen

- Keine. Der CEO hat keine messbaren Qualitätsvorgaben genannt.

## Abhängigkeiten

- **REQ-043, REQ-045, REQ-046, REQ-048.**

## Offene Fragen

- Keine.

## Änderungshistorie

| Datum | Änderung | durch |
|---|---|---|
| 2026-11-13 | Erstellt (Entwurf aus CEO-Vorgabe „Pille Rezension“) | Anforderungsmanager |
| 2026-11-15 | CEO-Antworten 3, 7, 8: Gestaltung wie Screenshot, Filtersymbol aus Material Symbols (REQ-046), Must | Anforderungsmanager |
| 2026-11-15 | Status „Abgestimmt“ (CEO 2026-11-15, über den Scrum Master: „Der Rest ist in Ordnung.“) | Anforderungsmanager |
| 2026-12-07 | Mini-Änderung Nacharbeit 0.16.1, Punkt 4: Symbolabstände auf 2/3, Kriteriennamen ohne Umbruch; Auslegung: passt ein Name trotzdem nicht, wird er wie bisher getrennt. Anforderung ergänzt, AK-5 neu. CEO (2026-12-07): „starte komplett mit der Umsetzung“. Status unverändert | Anforderungsmanager |
| 2026-12-16 | Folge-Mini-Änderung zu REQ-164 (0.17.3): Filtersymbol öffnet das Blatt „Bewertungskriterien“; 14 Kriterien in Standardreihenfolge gelten für Bücher ohne eigene Auswahl. Anforderung, AK-2, AK-4 und Abgrenzung angepasst. CEO (2026-12-16): „starte mit der Umsetzung“. Status unverändert | Anforderungsmanager |
