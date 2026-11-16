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

Die Uhr-App zur Einkaufsroute. Sie zeigt eine Einkaufsliste, die in der Einkaufsroute per Link geteilt wurde, sortiert nach Kategorien, so wie du durch den Laden gehst.

Die Einkaufsroute selbst ist eine Web-App: Sie läuft im Browser unter https://si2po.github.io/einkaufsroute/ und lässt sich als App auf den Startbildschirm legen (PWA), auf iPhone, Android und am Computer. Dort legst du Listen, Geschäfte und Kategorien an und teilst eine Liste mit der Uhr.

- Abhaken mit der mittleren Taste, die Uhr vibriert kurz.
- Neue Einträge diktieren (Uhren mit Mikrofon): „Milch, zwei Kilo Äpfel und Brot“ wird zu drei Einträgen.
- „Erledigt“ ist eingeklappt, zuletzt Abgehaktes steht oben.
- Klappt auch ohne Netz im Laden: Haken werden gemerkt und später gespeichert.
- Mehrere Listen merken und in den Einstellungen wählen, welche auf der Uhr ist.
- Kein Konto nötig, nur der Teilen-Link.
- Auf Deutsch oder Englisch: wie die Uhr oder fest in den Einstellungen gewählt (passend zur Diktiersprache).

So geht's: In der Einkaufsroute die Liste öffnen → Liste bearbeiten → Teilen-Link erzeugen. Den Link in den Einstellungen dieser Uhr-App (Zahnrad in der Pebble-App) einfügen.

Tasten: Hoch/Runter blättern · Mitte abhaken · Mitte lang neu laden.

Ein Hobbyprojekt, zu 100 % „vibe-coded“: Jede Zeile Code hat Claude Code (KI von Anthropic) geschrieben, nach meinen Ideen und Wünschen.

Kostenlos, ohne Werbung, ohne Tracking. Quellcode: https://github.com/Si2Po/einkaufsroute-pebble

## English

**Name:** Einkaufsroute

**Short description:** Your shared shopping list on your wrist: view, check off, dictate.

**Description:**

Watch app for Einkaufsroute. It shows a shopping list shared via link, sorted by category in the order you walk through the store.

Einkaufsroute itself is a web app in English and German: it runs in the browser at https://si2po.github.io/einkaufsroute/ and can be added to your home screen as an app (PWA) on iPhone, Android and desktop. That's where you create lists, stores and categories and share a list with the watch.

- Check items off with the middle button, the watch vibrates briefly.
- Dictate new items (watches with a microphone): "milk, two kilos of apples and bread" becomes three items.
- "Done" is collapsed, most recently checked items on top.
- Works offline in the store: checks are saved later.
- Remember several lists and choose which one is on the watch.
- No account needed, just the share link.
- English or German: like the watch, or set in the settings to match your dictation language.

How to: In Einkaufsroute open the list → edit list → create share link. Paste the link in this app's settings (gear icon in the Pebble app).

Buttons: Up/Down scroll · Select check off · Long press Select reload.

A hobby project, 100% "vibe-coded": every line of code was written by Claude Code (AI by Anthropic), based on my ideas and wishes.

Free, no ads, no tracking. Source code: https://github.com/Si2Po/einkaufsroute-pebble
