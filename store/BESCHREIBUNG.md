# Texte für den Store

Bildschirmfotos: `store/screenshots/<uhr>-1.png` (Liste), `-2.png` (Hinzufügen), `-3.png` („Erledigt“ aufgeklappt).
Aufgenommen mit einer Beispiel-Liste im Emulator (nicht mit echten Daten).

Store: Pebble-Appstore von Core, https://developer.repebble.com/dashboard (keine Prüfung, ist sofort sichtbar).
- App-Datei: `build/einkaufsroute-pebble.pbw` (vorher `pebble build`)
- Art: Watchapp · Kategorie: Tools & Utilities
- Symbole: klein `store/icon-80.png` (80×80), groß `store/icon-144.png` (144×144)
- Titelbild: `store/titelbild-720x320.png` (720×320)
- Webseite: https://si2po.github.io/einkaufsroute/ · Quellcode: https://github.com/Si2Po/einkaufsroute-pebble

## Deutsch

**Name:** Einkaufsroute

**Kurzbeschreibung:** Deine geteilte Einkaufsliste am Handgelenk: ansehen, abhaken, diktieren.

**Beschreibung:**

Deine Einkaufsliste direkt am Handgelenk.

Das ist die Uhr-App zur Einkaufsroute, einer kostenlosen Einkaufslisten-App, die deine Liste nach Kategorien sortiert, in der Reihenfolge, in der du durch den Laden gehst. Teile eine Liste aus der App, füge den Link in dieser Uhr-App ein, und das Handy kann beim Einkaufen in der Tasche bleiben.

Die Einkaufsroute selbst läuft in jedem Browser unter https://si2po.github.io/einkaufsroute/. Auf den Startbildschirm gelegt, funktioniert sie wie eine normale App (PWA), auf iPhone, Android und am Computer. Dort legst du Listen, Geschäfte und Kategorien an und teilst eine Liste mit deiner Uhr.

Das kann die Uhr-App:
- Abhaken mit der mittleren Taste. Die Uhr vibriert kurz, damit du weißt, dass es geklappt hat.
- Neues per Sprache hinzufügen (Uhren mit Mikrofon). Sag „Milch, zwei Kilo Äpfel und Brot“, und es werden drei Einträge daraus.
- Die Liste bleibt übersichtlich: Abgehaktes wandert in den eingeklappten Bereich „Erledigt“, das zuletzt Abgehakte steht oben.
- Klappt auch ohne Netz im Laden. Haken ohne Verbindung werden gespeichert, sobald du wieder online bist.
- Mehrere Listen merken und in den Einstellungen wählen, welche auf der Uhr ist.
- Kein Konto nötig, nur der Teilen-Link.
- Deutsch oder Englisch. Die App richtet sich nach der Sprache der Uhr, oder du wählst die Sprache in den Einstellungen passend zu deiner Diktiersprache.

So geht's los: In der Einkaufsroute die Liste öffnen, auf „Liste bearbeiten“ tippen und einen Teilen-Link erzeugen. Den Link dann in den Einstellungen dieser Uhr-App einfügen (Zahnrad in der Pebble-App).

Tasten: Hoch/Runter blättern, Mitte abhaken, Mitte lang drücken lädt neu.

Die Einkaufsroute ist ein Hobbyprojekt und zu 100 % „vibe-coded“: Jede Zeile Code hat Claude Code geschrieben, eine KI von Anthropic, nach meinen Ideen und Wünschen.

Kostenlos, ohne Werbung, ohne Tracking. Quellcode: https://github.com/Si2Po/einkaufsroute-pebble

## English

**Name:** Einkaufsroute

**Short description:** Your shared shopping list on your wrist: view, check off, dictate.

**Description:**

Your shopping list, right on your wrist.

This is the watch companion to Einkaufsroute ("shopping route"), a free shopping list app that sorts your list by category, in the order you walk through the store. Share a list from the app, add the link to this watch app, and you can leave your phone in your pocket while you shop.

Einkaufsroute itself runs in any browser at https://si2po.github.io/einkaufsroute/. Add it to your home screen and it works just like a regular app (PWA) on iPhone, Android and desktop. That's where you create your lists, stores and categories, and where you share a list with your watch.

What the watch app can do:
- Check items off with the middle button. The watch gives a short buzz so you know it worked.
- Add items by voice on watches with a microphone. Say "milk, two kilos of apples and bread" and you get three separate items.
- Keep the list tidy: checked items move into a collapsed "Done" section, with the most recent ones on top.
- Keep working without a signal. Checks made offline are saved as soon as you're connected again.
- Remember several lists and pick the one you want on your watch in the settings.
- No account needed, just the share link.
- English or German. The app follows your watch language, or you can pick a language in the settings to match the language you dictate in.

Getting started: In Einkaufsroute, open the list, tap "Edit list" and create a share link. Then paste that link into this app's settings (the gear icon in the Pebble app).

Buttons: Up/Down to scroll, Select to check an item off, long-press Select to reload.

Einkaufsroute is a hobby project and 100% "vibe-coded": every line of code was written by Claude Code, an AI from Anthropic, following my ideas and wishes.

Free, no ads, no tracking. Source code: https://github.com/Si2Po/einkaufsroute-pebble
