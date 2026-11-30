# Sprint 14 – Plan

**Sprintziel:** Logo-Auswahl (Herbst/Winter) für das Launcher-Icon, mehr Cover bei „Cover online suchen“ mit „Mehr laden“ und Formatangabe, Unterformat „Paperback“, Übersicht „Gelesen <Jahr>“, Regalbrett auf der Jahresziel-Kachel und Zeile „Regalbretter“ im Profil.

Inhalte vom CEO am 2026-11-30 im Chat festgelegt, Umsetzung beauftragt („alright, starte bitte mit der Umsetzung des Prototypen“). Umfang laut CEO: „nein das bleibt alles enthalten“. Vorab geprüft: kein ungemergter Branch, höchste REQ-Nummer REQ-121. Winter-Logo: `assets/logo/app-logo-winter.png` (1254 × 1254, RGB, schwarze Ecken wie das Herbst-Logo).

| Thema | REQs | Weg | Paket |
|---|---|---|---|
| S14-1 Logo-Auswahl | REQ-122, REQ-066, REQ-113 | voll | A (Android/Profil) |
| S14-2 Mehr Cover | REQ-118, REQ-119 | voll | B (Suche/Formate) |
| S14-3 Paperback, Standardmaße | REQ-058, REQ-062, REQ-072, REQ-073, REQ-077, REQ-115 | voll (Migration) | B (Suche/Formate) |
| S14-4 Übersicht „Gelesen <Jahr>“ | REQ-123, REQ-104, REQ-121 | voll | C (Start/Regal) |
| S14-5 Regalbrett auf der Kachel | REQ-124, REQ-104 | voll | C (Start/Regal) |
| S14-6 Regalbretter im Profil | REQ-125 | voll | C (Start/Regal) |

Pakete A und B laufen parallel (getrennte Dateibereiche), C danach (nutzt die neuen Standardmaße aus B und die Profilkarte aus A). Je Paket ein frischer Entwickler, danach Tester nur für die REQs des Pakets (Gegenprobe minimal, Kernlogik).

**Schnittstellen-Absprachen**
- Karte „App“ (Profil): Reihenfolge Design, Regalbretter, Logo, Versionsinfo. Paket A legt die Zeile „Logo“ an, Paket C die Zeile „Regalbretter“; die Zeile „Jahresziel <Jahr>“ in „Deine Bibliothek“ legt Paket C an.
- Standardmaße (`src/buchdetails/masse.ts`) gehören Paket B; Paket C liest sie nur.
- Holz-Farbrollen („Holz Oberkante“, „Holz Brett“, „Holz Maserung“, „Eisen“) legt Paket C in der zentralen Farbdefinition an.

**Risiken**
- Icon-Wechsel per `activity-alias` auf Samsung (App schließt kurz, Icon-Cache); Endkontrolle nur auf dem Gerät (REQ-122 manuelles AK).
- Open Library liefert bei beliebten Werken sehr viele Editionen; Ladezeit im Mobilnetz.
- Migration „Weiß ich nicht“ → Print ohne Unterformat und kleinere Taschenbuch-Maße betreffen viele Alttests (REQ-072, REQ-073, REQ-077, REQ-115, REQ-118).
- Regal mit vielen Büchern: Leistung beim Laden der Cover.

**Prototyp:** vom CEO angefordert – nach grüner CI.
