# Review 0.19.1 (Sprint 19: Stil „Elixier“)

- REQ-204 bis REQ-208 umgesetzt, Folgeänderungen REQ-071, REQ-113 und REQ-158.
- **Abweichung vom Ablauf:** wie bei 0.19.0 Anforderungen, Code und Tests aus einer Hand, ohne eigenen Tester-Durchlauf. Sicherheitsnetz ist die CI.
- Im Browser angesehen (412 und 340 px): alle fünf Hauptseiten, Buchdetails mit allen Reitern, Übersicht, Listen, Bingo, „Gelesen“, Editor der Bibliothek, Fenster „Design“ und „Regalbretter“, Blätter und Menü „Buch hinzufügen“, Woche, Monat und Jahr, ein bis drei gerade gelesene Bücher; „Klassisch“ unverändert.
- Bilder zusammen rund 0,7 MB.
- Nebenbei behoben: Der Test REQ-201/AK-3 hing an der echten Systemzeit und wäre seit Montag, 28.12.2026, rot gewesen.

## Auslegungen
Stehen in den REQs mit **Auslegung**. Die wichtigsten:
- Der Stil hat feste Farben, Farbdesigns sind in ihm nicht wählbar.
- Die Mauer steht beim Scrollen still, die Szenen scrollen mit. Kerzen und Fläschchen neben Büchern gehören zum Bild und können von Covern verdeckt werden.
- „Alchemistennische“ ersetzt im Stil die Standardwand „Helles Holz“, ohne die gespeicherte Wahl zu ändern.
- Die Schrift auf Messingschildern ist dunkel statt hell wie im Konzept, weil sie auf dem hellen Messing besser lesbar ist.

## Bitte prüfen (Prototyp bzw. APK)
- Flüssigkeit beim Scrollen auf dem Handy (viele Bilder und Schatten).
- Efeu unter der Statusleiste: Uhr und Akkuanzeige gut lesbar?

## Offen
- Freigabe der Texte im Update-Fenster (0.19.0 und 0.19.1) durch den CEO.
