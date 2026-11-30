# Sprint 14 – Review

**Stand:** 2026-11-30 · `npm run verify` lokal grün (288 Testdateien, 3592 Tests, Traceability OK), danach Version 0.14.0 (Mini-Änderung REQ-113, Tests angepasst).

## Umgesetzt
| Thema | REQs | Status | Test |
|---|---|---|---|
| S14-1 Logo-Auswahl | REQ-122, REQ-066, REQ-113 | REQ-122 **In Umsetzung** – AK-1–8 grün, AK-9 Geräteprüfung durch den CEO offen; REQ-066/113 Implementiert | Tester grün, Gegenprobe 3/3 |
| S14-2 Mehr Cover | REQ-118, REQ-119 | Implementiert | Tester grün, Gegenprobe 4/4 (mit S14-3); F1 (Reihenfolge an der Seitengrenze) behoben |
| S14-3 Paperback, Standardmaße | REQ-058, REQ-062, REQ-072, REQ-073, REQ-077, REQ-115 | Implementiert | s. o. |
| S14-4 Übersicht „Gelesen <Jahr>“ | REQ-123, REQ-104, REQ-121 | Implementiert | Tester grün, Gegenprobe 4/4 (mit S14-5/6) |
| S14-5 Regalbrett | REQ-124, REQ-104 | Implementiert | s. o. |
| S14-6 Regalbretter | REQ-125 | Implementiert | s. o. |

## Auf dem Gerät zu prüfen
- REQ-122 AK-9: Logo wechseln (Herbst ↔ Winter), Startbildschirm, App-Übersicht, Einstellungen → Apps; Verhalten von One UI beim Wechsel.
- Einmalig beim Update auf 0.14.0: Startbildschirm-Verknüpfung kann verschwinden (Launcher-Eintrag hängt jetzt an einem Alias).
- Winter-Icon: Übergang des Aquarellgrunds zur Hintergrundfläche.
- Cover-Suche mit echten Diensten: Trefferzahl, „Mehr laden“-Tempo im Mobilnetz, Formatangaben.
- Regal: Optik von „Schlicht“ und „Filigran“, Scrollen, Antippen → 3D-Ansicht.

## Entscheidungen des Scrum Masters
- REQ-118 AK-19: Open-Library-Ausgaben werden mit `offset` vollständig nachgeblättert (statt Grenze 100 je Werk).
- REQ-125: Zeile „Bibliothek“ ohne Wert, nur „›“.

## Wichtige Auslegungen
- Hörbuch im Regal öffnet die Buchdetails (keine 3D-Ansicht für Hörbücher).
- E-Book/Hörbuch stehen im Regal immer im Taschenbuchformat.
- Übersicht „Gelesen <Jahr>“: Datum als „Nov. 2026“ an Stelle des Status-Chips; Sortierung springt beim erneuten Öffnen auf „Zuletzt beendet“.
- Profilzeile „Jahresziel <Jahr>“: „20 Bücher ›“ bzw. „Nicht festgelegt ›“.
- Cover-Suche: erkanntes Format wird nur angezeigt, nicht ins Buch übernommen.

## Offene Punkte
- Demodaten enthalten kein im laufenden Jahr beendetes Buch (REQ-008: alle Testbücher ungelesen). Der Web-Prototyp wird nur für die Vorschau mit erweiterten Demodaten gebaut (nicht committet).
- To-dos ergänzt: frühere Jahre in „Gelesen <Jahr>“, Regalbrett für „Bibliothek“.
