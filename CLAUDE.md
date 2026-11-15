# Einkaufsroute für die Pebble – Hinweise für Claude

Pebble-App zur Einkaufsroute (PWA im Nachbarordner `../einkaufsroute`). Zeigt eine per Link geteilte Liste, hakt ab, nimmt Diktiertes an. **Alle Texte in der App und alle Erklärungen auf Deutsch**, einfach und ohne Fachchinesisch.

## Technik
- Pebble-SDK-Projekt: `src/c/main.c` (Uhr, C), `src/pkjs/` (Handy, PebbleKit JS), `package.json` (Kennung, Uhren, `messageKeys`), `wscript` (Standard, nicht anfassen).
- Rechte: `usesPermissions` in `package.json` erlaubt dem Handy-Teil nur die Adresse der Datenbank (`Internet` mit `domains`). Neue Adressen in `src/pkjs/` dort ergänzen, sonst blockt die Pebble-App die Anfrage. Diktieren (`dictation_session_…`) braucht kein eigenes Recht.
- Sprache: Deutsch oder Englisch, gewählt auf der Einstellungsseite („Sprache · Language“: Automatisch = wie die Uhr, Deutsch, English; localStorage `lang`). Danach richten sich Texte, Standard-Kategorien und das Zerlegen beim Diktieren (die Wahl soll zur Diktiersprache passen). Handy-Teil: `src/pkjs/sprache.js` (`T('deutscher Text')`, englische Fassung in `EN`; neue Texte dort ergänzen), `detect()` beim Ereignis „ready“ und nach dem Speichern der Einstellungen. Uhr: `TXT_DE`/`TXT_EN` in `main.c`; die Sprache kommt mit jeder Liste (BEGIN `Lang`) und wird gemerkt (`PERSIST_LANG`), vorher gilt `i18n_get_system_locale()`. Kategorien der Liste kommen aus den Daten der Gruppe und bleiben, wie sie sind.
- **Keine Zusatzpakete** (kein Clay, kein npm): Die Einstellungsseite ist eine data:-Adresse aus `src/pkjs/einstellungen.js`.
- `src/pkjs/` in **altem JavaScript** schreiben (`var`, `function`, keine Pfeile, kein `let/const`, keine Template-Texte, kein `Map/Set`), die Pebble-App am Handy kann nicht überall mehr.
- Datenbank: nur die Gast-Funktionen der Einkaufsroute (`guest_get`, `guest_check`, `guest_add`, siehe dort `supabase/schritte/gast.sql` und `gast.js`). Kein Konto, kein Abgleich wie in der PWA. Ändern sich diese Funktionen dort, hier nachziehen.
- `src/pkjs/grund.js` ist eine Abschrift der Hilfsfunktionen aus `../einkaufsroute/js/grund.js` (`splitSpoken` mit `SPEECH.de`/`.en`, `parseEntry`, `dupKey`, `keywordGuess`, `DEFAULT_CATS_DE`/`_EN`). Gleich halten; Sprache über `setLang()`.
- Mehrere Listen: Das Handy merkt sich mehrere Teilen-Links (`lists`), einer ist auf der Uhr (`active`). Gewählt wird nur auf der Einstellungsseite, die Uhr kennt immer nur eine Liste. Zwischenspeicher und noch nicht gespeicherte Haken/Einträge laufen je Liste (Aufbau im Kopfkommentar von `index.js`). Das Skript der Einstellungsseite steht als fester Text in `PAGE_JS`.
- „Erledigt“: Das Handy schickt den Abschnitt mit `Done: 1` (höchstens 20 Einträge, Name „Erledigt (n)“), die Uhr zeigt ihn als Schalter-Zeile und klappt ihn erst auf Knopfdruck auf (`s_cur.fold`, `s_fold_open`, `item_at()`). Reihenfolge „zuletzt abgehakt oben“ wie in der App: nach `dt` am Eintrag (setzt `guest_check` auf dem Server, in der Einkaufsroute `supabase/schritte/abgehakt_zeit.sql`). Für eben auf der Uhr Abgehaktes gilt bis dahin der Zeitpunkt des Drückens (`S.doneAt`, nur im Speicher).
- Nachrichten Uhr ↔ Handy: Aufbau im Kopfkommentar von `src/pkjs/index.js`. Neue Schlüssel in `package.json` (`messageKeys`) eintragen. Das Handy schickt die Liste fertig sortiert in Abschnitten; die Uhr sortiert nichts.
- Speicher der Uhr ist knapp (Classic: 24 KB für alles). Grenzen stehen oben in `main.c` (`MAX_ITEMS`, Längen) und passend in `index.js` (`fit(…)`, `max`).
- Uhren: aplite (Classic/Steel, schwarz-weiß, kein Mikrofon), basalt (Time), chalk (Round), diorite (Pebble 2), emery (Time 2), flint (Pebble 2 Duo), gabbro (Round 2). Unterschiede über `PBL_IF_…`-Makros und `PBL_MICROPHONE`.

## Testen
- `pebble build`, dann `pebble install --emulator basalt` (auch die anderen Uhren durchprobieren), Einstellungen: `pebble emu-app-config`.
- Handy-Teil ohne Uhr und Datenbank: `node test/handy-test.js` (nachgebaute `Pebble`/`XMLHttpRequest`/`localStorage` und Einstellungsseite, feste Prüfungen). Nach jeder Änderung in `src/pkjs/` laufen lassen und bei neuen Funktionen ergänzen.

## Beim Ändern beachten
- Version in `package.json` erhöhen, bevor eine neue `.pbw` in den Store geht.
- Git: lokal committen, **erst hochladen, wenn es ausdrücklich gewünscht ist**.
- Niemals geheime Schlüssel einchecken. Der Schlüssel in `index.js` ist der öffentliche Publishable-Key.
