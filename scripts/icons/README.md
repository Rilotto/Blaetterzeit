# Launcher-Icons (REQ-120, REQ-122)

Je Logo eine Vorlage (wird nicht verändert):

| Logo | Vorlage | Ressourcen | Hintergrundfarbe |
|---|---|---|---|
| Herbst (Standard, REQ-120) | `assets/logo/app-logo.png` | `ic_launcher*` | `ic_launcher_background` |
| Winter (REQ-122) | `assets/logo/app-logo-winter.png` | `ic_launcher_winter*` | `ic_launcher_winter_background` |

Winter-Icons erzeugen: `python3 scripts/icons/erzeuge-launcher-icons.py --logo winter`
(gleiches Verfahren wie Herbst; die Pergamentfarbe wird am Grund der Winter-Vorlage gemessen).
Ein neues Logo (z. B. Frühling) braucht: Eintrag in `LOGOS` im Skript, Eintrag in
`src/profil/logos.ts` und ein `activity-alias` im Manifest (siehe unten).

Erzeugen (im Projektwurzelverzeichnis, Python 3 mit Pillow, numpy, scipy):

```bash
python3 scripts/icons/erzeuge-launcher-icons.py                       # Hintergrund automatisch
python3 scripts/icons/erzeuge-launcher-icons.py --hintergrund '#FEE8C8'  # Farbe auf Zuruf
python3 scripts/icons/erzeuge-launcher-icons.py --vorschau /tmp/icon-vorschau.png
```

Das Skript schreibt nach `android/app/src/main/res/` (hier für Herbst; Winter mit Präfix `ic_launcher_winter`):

- `mipmap-{mdpi…xxxhdpi}/ic_launcher_foreground.png` – Vordergrund des Adaptive Icons
  (108–432 px, RGBA). Motiv ohne Rahmen/schwarze Ecken, auf 95 % der Safe Zone
  (Kreis 66/108) skaliert, außerhalb der Safe Zone transparent.
- `values/ic_launcher_background.xml` – Hintergrundfarbe: gemessener Pergamentton des Logos,
  aufgehellt bis jeder RGB-Kanal ≥ 200 ist (REQ-120 AK-2).
- `src/assets/logos/logo-<logo>.png` (144 px, wie das Legacy-Icon): Logo-Bild im Fenster „Logo“ (REQ-122).
- `mipmap-{mdpi…xxxhdpi}/ic_launcher.png` (abgerundetes Quadrat) und `ic_launcher_round.png`
  (Kreis), 48–192 px – Legacy-Icons vor Android 8.

`mipmap-anydpi-v26/ic_launcher*.xml` (ebenfalls vom Skript geschrieben) verbinden Hintergrundfarbe und
Vordergrund; das Manifest verweist über `@mipmap/ic_launcher` und `@mipmap/ic_launcher_round` darauf.

Icon-Wechsel (REQ-122): Im Manifest trägt nicht `MainActivity` den Launcher-Eintrag, sondern je Logo ein
`activity-alias` (`.LogoHerbst` aktiv, `.LogoWinter` deaktiviert) mit eigenem `android:icon`/`android:roundIcon`.
Das Plugin `AppLogoPlugin` schaltet per `PackageManager.setComponentEnabledSetting` genau einen Alias ein.
Die erzeugten Dateien sind eingecheckt; das Skript läuft nicht im Build oder in der CI.
