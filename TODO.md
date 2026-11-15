# Offene Punkte

Stand 15.11.2026: Läuft im Emulator (basalt): Liste ansehen, abhaken, diktieren, neu laden. Mehrere Listen merken ist eingebaut, aber erst nachgestellt getestet.

## Als Nächstes
- [ ] Auf einer echten Uhr testen (`pebble install --phone <IP>`, Entwicklerverbindung in der Pebble-App einschalten): Mikrofon, Vibration beim Abhaken, Verhalten ohne Netz im Laden.
- [ ] Einstellungsseite am echten Handy prüfen (iPhone und Android): öffnet sie sich, kommt der Link nach „Speichern“ an, klappt das Umschalten zwischen mehreren Listen?
- [ ] Die anderen Uhren im Emulator durchsehen: aplite (kein Mikrofon, wenig Speicher), chalk und gabbro (rund: Ränder), emery, flint, diorite.

## Für den Store (Rebble / Pebble)
- [ ] Bildschirmfotos je Uhren-Art (`pebble screenshot --emulator <uhr>`).
- [x] Symbole 144 und 48 Pixel liegen in `store/`.
- [ ] Titelbild für den Store.
- [ ] Beschreibungstext (Deutsch, eventuell Englisch).
- [x] Projekt auf GitHub: https://github.com/Si2Po/einkaufsroute-pebble
- [ ] Hinweis auf die Uhr-App in der Einkaufsroute ergänzen (Hilfe oder „Über diese App“ in `ueber.html`, auch wegen Datenschutz: Pebble-App und Sprachdienst).

## Ideen
- Liste direkt auf der Uhr wechseln (bisher: mehrere Listen merken, Auswahl in den Einstellungen am Handy).
- Zeitpunkt „abgehakt“ in der Datenbank speichern (Einkaufsroute und `guest_check`/`guest_get`), damit „zuletzt abgehakt oben“ auf allen Geräten gleich ist und auch in der App gilt. Bisher merkt es sich nur das Handy der Uhr.
- Reihenfolge nach dem Laufweg eines Geschäfts statt nur nach Kategorien (bräuchte eine Erweiterung von `guest_get` in der Datenbank der Einkaufsroute).
- Texte auf Englisch für den Store.
