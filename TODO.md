# Offene Punkte

Stand 15.11.2026: Deutsch und Englisch (1.5.0: Schalter auf der Einstellungsseite, Automatisch = wie die Uhr; im Emulator geprüft). Läuft im Emulator auf allen sieben Uhren (aplite, basalt, chalk, diorite, emery, flint, gabbro): Liste ansehen, abhaken, Erledigt aufklappen. Diktieren nur im Emulator (basalt) probiert. Mehrere Listen merken ist eingebaut, aber erst nachgestellt getestet.

## Als Nächstes
- [ ] Auf einer echten Uhr testen (`pebble install --phone <IP>`, Entwicklerverbindung in der Pebble-App einschalten): Mikrofon, Vibration beim Abhaken, Verhalten ohne Netz im Laden.
- [ ] Einstellungsseite am echten Handy prüfen (iPhone und Android): öffnet sie sich, kommt der Link nach „Speichern“ an, klappt das Umschalten zwischen mehreren Listen? Öffnet der Link zur Einkaufsroute den Browser (und nicht die Einstellungsseite selbst)?
- [x] Die anderen Uhren im Emulator durchsehen (1.3.2: Überschriften auf runden Uhren mittig, obere Zeilen auf emery höher). Hinweis: Die Uhr-Schrift kennt keine kyrillischen Buchstaben u. Ä., solche Einträge erscheinen als Kästchen.

## Für den Store (Rebble / Pebble)
- [x] Bildschirmfotos je Uhren-Art in `store/screenshots/` (mit Beispiel-Liste).
- [x] Symbole 144, 80 (Store) und 48 Pixel liegen in `store/`.
- [x] Titelbild 720×320: `store/titelbild-720x320.png`.
- [ ] Im Pebble-Appstore von Core einreichen (https://developer.repebble.com/dashboard), Angaben in `store/BESCHREIBUNG.md`.
- [ ] Optional zusätzlich im Rebble-Store (https://rebble.io/submit, geht per E-Mail an Rebble). Beide Stores sind inzwischen getrennt.
- [x] Beschreibungstext Deutsch und Englisch: `store/BESCHREIBUNG.md`.
- [x] Projekt auf GitHub: https://github.com/Si2Po/einkaufsroute-pebble
- [x] Hinweis auf die Uhr-App in der Einkaufsroute ergänzen (Hilfe oder „Über diese App“ in `ueber.html`, auch wegen Datenschutz: Pebble-App und Sprachdienst).

## Ideen
- Liste direkt auf der Uhr wechseln (bisher: mehrere Listen merken, Auswahl in den Einstellungen am Handy).
- Reihenfolge nach dem Laufweg eines Geschäfts statt nur nach Kategorien (bräuchte eine Erweiterung von `guest_get` in der Datenbank der Einkaufsroute).
