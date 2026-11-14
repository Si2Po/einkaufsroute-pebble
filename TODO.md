# Offene Punkte

Stand 14.11.2026: Erste Fassung läuft im Emulator (basalt): Liste ansehen, abhaken, diktieren, neu laden.

## Als Nächstes
- [ ] Auf einer echten Uhr testen (`pebble install --phone <IP>`, Entwicklerverbindung in der Pebble-App einschalten): Mikrofon, Vibration beim Abhaken, Verhalten ohne Netz im Laden.
- [ ] Einstellungsseite am echten Handy prüfen (iPhone und Android): öffnet sie sich, kommt der Link nach „Speichern“ an?
- [ ] Die anderen Uhren im Emulator durchsehen: aplite (kein Mikrofon, wenig Speicher), chalk und gabbro (rund: Ränder), emery, flint, diorite.

## Für den Store (Rebble / Pebble)
- [ ] Bildschirmfotos je Uhren-Art (`pebble screenshot --emulator <uhr>`).
- [ ] Größere Symbole und Titelbild.
- [ ] Beschreibungstext (Deutsch, eventuell Englisch).
- [ ] Projekt auf GitHub hochladen, falls der Code öffentlich sein soll (bisher nur lokal).
- [ ] Hinweis auf die Uhr-App in der Einkaufsroute ergänzen (Hilfe oder „Über diese App“ in `ueber.html`, auch wegen Datenschutz: Pebble-App und Sprachdienst).

## Ideen
- Mehrere Listen: mehrere Teilen-Links eintragen und auf der Uhr wählen.
- Reihenfolge nach dem Laufweg eines Geschäfts statt nur nach Kategorien (bräuchte eine Erweiterung von `guest_get` in der Datenbank der Einkaufsroute).
- Texte auf Englisch für den Store.
