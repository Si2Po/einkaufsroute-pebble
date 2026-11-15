# Einkaufsroute für die Pebble – Hinweise für Claude

Pebble-App zur Einkaufsroute (PWA im Nachbarordner `../einkaufsroute`). Zeigt eine per Link geteilte Liste, hakt ab, nimmt Diktiertes an. **Alle Texte in der App und alle Erklärungen auf Deutsch**, einfach und ohne Fachchinesisch.

## Technik
- Pebble-SDK-Projekt: `src/c/main.c` (Uhr, C), `src/pkjs/` (Handy, PebbleKit JS), `package.json` (Kennung, Uhren, `messageKeys`), `wscript` (Standard, nicht anfassen).
- **Keine Zusatzpakete** (kein Clay, kein npm): Die Einstellungsseite ist eine data:-Adresse aus `src/pkjs/einstellungen.js`.
- `src/pkjs/` in **altem JavaScript** schreiben (`var`, `function`, keine Pfeile, kein `let/const`, keine Template-Texte, kein `Map/Set`), die Pebble-App am Handy kann nicht überall mehr.
- Datenbank: nur die Gast-Funktionen der Einkaufsroute (`guest_get`, `guest_check`, `guest_add`, siehe dort `supabase/schritte/gast.sql` und `gast.js`). Kein Konto, kein Abgleich wie in der PWA. Ändern sich diese Funktionen dort, hier nachziehen.
- `src/pkjs/grund.js` ist eine Abschrift der Hilfsfunktionen aus `../einkaufsroute/js/grund.js` (`splitSpoken`, `parseEntry`, `dupKey`, `keywordGuess`). Gleich halten.
- Mehrere Listen: Das Handy merkt sich mehrere Teilen-Links (`lists`), einer ist auf der Uhr (`active`). Gewählt wird nur auf der Einstellungsseite, die Uhr kennt immer nur eine Liste. Zwischenspeicher und noch nicht gespeicherte Haken/Einträge laufen je Liste (Aufbau im Kopfkommentar von `index.js`). Das Skript der Einstellungsseite steht als fester Text in `PAGE_JS`.
- Nachrichten Uhr ↔ Handy: Aufbau im Kopfkommentar von `src/pkjs/index.js`. Neue Schlüssel in `package.json` (`messageKeys`) eintragen. Das Handy schickt die Liste fertig sortiert in Abschnitten; die Uhr sortiert nichts.
- Speicher der Uhr ist knapp (Classic: 24 KB für alles). Grenzen stehen oben in `main.c` (`MAX_ITEMS`, Längen) und passend in `index.js` (`fit(…)`, `max`).
- Uhren: aplite (Classic/Steel, schwarz-weiß, kein Mikrofon), basalt (Time), chalk (Round), diorite (Pebble 2), emery (Time 2), flint (Pebble 2 Duo), gabbro (Round 2). Unterschiede über `PBL_IF_…`-Makros und `PBL_MICROPHONE`.

## Testen
- `pebble build`, dann `pebble install --emulator basalt` (auch die anderen Uhren durchprobieren), Einstellungen: `pebble emu-app-config`.
- Der Handy-Teil lässt sich ohne Uhr mit nachgebauter `Pebble`/`XMLHttpRequest`/`localStorage` in Node prüfen.

## Beim Ändern beachten
- Version in `package.json` erhöhen, bevor eine neue `.pbw` in den Store geht.
- Git: lokal committen, **erst hochladen, wenn es ausdrücklich gewünscht ist**.
- Niemals geheime Schlüssel einchecken. Der Schlüssel in `index.js` ist der öffentliche Publishable-Key.
