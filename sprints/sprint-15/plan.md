# Sprint 15 – Plan

**Sprintziel:** Duplikatsprüfung beim Anlegen, Buch löschen, Regal auf Bildschirmbreite, Google Books als dritte Quelle, Hintergrundbild, „Cover in Galerie speichern“.

Inhalte vom CEO am 2026-11-30 im Chat festgelegt, Umsetzung beauftragt („setze den Sprint 15 so jetzt um, ein Prototyp wird erstmal nicht benötigt“). Vorab geprüft: kein ungemergter Branch, höchste REQ-Nummer REQ-125.

| Thema | REQs | Prio | Weg | Paket |
|---|---|---|---|---|
| S15-1 Duplikatsprüfung | REQ-126 | Must | voll | A (Buch anlegen/löschen) |
| S15-2 Buch löschen | REQ-127 | Must | voll | A |
| S15-3 Regal auf Bildschirmbreite | REQ-124 (AK-11) | Should | Mini-Änderung | A |
| S15-5 Google Books | REQ-130, REQ-118, REQ-062, REQ-116, REQ-117, REQ-119 | Should | voll | B (Suche/Cover) |
| S15-6 Cover in Galerie speichern | REQ-129, REQ-015 | Could | voll | B |
| S15-4 Hintergrundbild | REQ-128, REQ-066, REQ-113, REQ-122, REQ-125 | Could | voll | C (Profil/Layout) |

Pakete A und B laufen parallel (getrennte Dateibereiche), C danach (Profilkarte und App-Rahmen). Je Paket ein frischer Entwickler; danach je Paket ein Tester nur für die REQs des Pakets (Gegenprobe minimal, Kernlogik). Alttests zu geänderten AKs (Zeilenreihenfolge Profil, Reihenfolge Cover-Treffer) per grep finden und anpassen.

**Schnittstellen-Absprachen**
- Karte „App“ (Profil): Reihenfolge Design, Hintergrundbild, Regalbretter, Logo, Versionsinfo – legt Paket C an.
- Löschen eines Buches (Paket A) läuft über `BookRepository` und `ImageStore` (ADR-0002); Paket B fasst diese Schnittstellen nicht an, außer lesend.
- Google Books: eigenes Modul neben den bestehenden Quellen in `src/barcode/`; Netzzugriff über `src/barcode/http.ts`.

**Risiken**
- Google-Books-API ohne Schlüssel: Kontingent pro IP; bei Fehlern still ohne diese Quelle weitermachen.
- Galerie speichern auf Android (Berechtigungen, MediaStore) – Endkontrolle auf dem Gerät.
- Hintergrundbild: Lesbarkeit und Leistung (großes Bild hinter allen Seiten).

**Prototyp:** vom CEO ausdrücklich nicht angefordert.
