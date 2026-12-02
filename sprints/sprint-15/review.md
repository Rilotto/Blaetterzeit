# Sprint 15 – Review

**Umgesetzt** (Status „Implementiert“ nach grüner CI):

| Thema | REQs | Prio |
|---|---|---|
| Duplikatsprüfung beim Anlegen | REQ-126 | Must |
| Buch löschen | REQ-127 | Must |
| Regal auf Bildschirmbreite | REQ-124 (AK-11, Mini-Änderung) | Should |
| Google Books als dritte Quelle | REQ-130, REQ-118, REQ-062, REQ-116, REQ-117, REQ-119 | Should |
| Hintergrundbild | REQ-128, REQ-066, REQ-113, REQ-122, REQ-125 | Could |
| Cover in Galerie speichern | REQ-129, REQ-015 | Could |

Testbericht: `testbericht.md` (alle Pakete grün, Gegenproben je 5/5 erkannt).

**So kann der CEO prüfen (auf dem Gerät)**
1. Ein vorhandenes Buch noch einmal anlegen (per Barcode, Online-Suche oder manuell) → Rückfrage „Dieses Buch hast du schon“ mit „Trotzdem anlegen“ / „Vorhandenes öffnen“ / „Abbrechen“. Auch mit anderem Format.
2. Buchdetails → Reiter „Details“ ganz unten „Buch löschen“ → Rückfrage → Buch verschwindet überall (Listen, Regal, Jahresziel).
3. Start: Regal auf der Jahresziel-Kachel bleibt bildschirmbreit, Bücher scrollen waagerecht.
4. „Cover online suchen“ bei einem bekannten Titel → deutlich mehr Cover, auch „Google Books“, größere Cover zuerst; ggf. „Mehr laden“.
5. Profil → App → „Hintergrundbild“: Bild aus der Galerie hinzufügen, zuschneiden, „Abdeckung“ einstellen, Palette wechseln (Bild bleibt), Bild löschen.
6. Buchdetails → Cover-Menü → „Cover in Galerie speichern“ → Album „Blätterzeit“ in der Samsung-Galerie.

**Auslegungen (vom Team festgelegt, bei Bedarf ändern)**
- Duplikat: ISBN-10/13 gleichwertig; fehlt der Autor nur bei einem Buch, kein Duplikat; Werte ohne Ziffern gelten nicht als ISBN.
- Löschen: auch Rezension, Zitate, Lesefortschritt; leere Listen bleiben bestehen.
- Hintergrundbild: Regler „Abdeckung“ 0–100 %, Voreinstellung 60 %; Bild steht beim Scrollen fest; Zeile zeigt „Kein Bild“/„Eigenes Bild“.
- Galerie: Menüpunkt über „Foto entfernen“, Album „Blätterzeit“.
- Google Books: ohne API-Schlüssel; Format nur, wenn aus Untertitel/Titel erkennbar; höchstens 10 Detailabfragen je Ladevorgang (Kontingent). Sortierung nach Bildgröße innerhalb der jeweils geladenen Kandidaten (ein sehr großes Cover weit hinten kann erst auf einer späteren Seite erscheinen).

**Offene Punkte / Geräteprüfung**
- Galerie-Speichern (Android-MediaStore), Zwei-Finger-Zoom beim Zuschnitt, Leistung großer Hintergrundbilder, Google-Kontingent im Alltag – nur auf dem Gerät prüfbar.
- Schönheitsfehler: Löscht man ein Buch in einer Liste, die aus seinen eigenen Buchdetails geöffnet wurde, sind die alten Details beim Zurückgehen kurz sichtbar.
- `tests/unit/automatischerZuschnitt.test.tsx` war einmal im vollen Lauf rot (vermutlich wackelig: `waitFor` ohne Erwartung, feste Wartezeiten) – beobachten, bei Wiederholung Entwickler.

**Release:** Vorschlag 0.15.0 mit Sprint 14 und 15 nach Merge – nur nach Freigabe des CEO.
