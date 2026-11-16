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

Die Uhr-App zur Einkaufsroute (https://si2po.github.io/einkaufsroute/). Sie zeigt eine Einkaufsliste, die in der Einkaufsroute per Link geteilt wurde, sortiert nach Kategorien, so wie du durch den Laden gehst.

- Abhaken mit der mittleren Taste, die Uhr vibriert kurz.
- Neue Einträge diktieren (Uhren mit Mikrofon): „Milch, zwei Kilo Äpfel und Brot“ wird zu drei Einträgen.
- „Erledigt“ ist eingeklappt, zuletzt Abgehaktes steht oben.
- Klappt auch ohne Netz im Laden: Haken werden gemerkt und später gespeichert.
- Mehrere Listen merken und in den Einstellungen wählen, welche auf der Uhr ist.
- Kein Konto nötig, nur der Teilen-Link.
- Auf Deutsch oder Englisch: wie die Uhr oder fest in den Einstellungen gewählt (passend zur Diktiersprache).

So geht's: In der Einkaufsroute die Liste öffnen → Liste bearbeiten → Teilen-Link erzeugen. Den Link in den Einstellungen dieser Uhr-App (Zahnrad in der Pebble-App) einfügen.

Tasten: Hoch/Runter blättern · Mitte abhaken · Mitte lang neu laden.

Kostenlos, ohne Werbung, ohne Tracking. Quellcode: https://github.com/Si2Po/einkaufsroute-pebble

## English

**Name:** Einkaufsroute

**Short description:** Your shared shopping list on your wrist: view, check off, dictate.

**Description:**

Watch app for Einkaufsroute (https://si2po.github.io/einkaufsroute/), a shopping list web app in English and German. It shows a list shared via link, sorted by category in the order you walk through the store. The watch app follows your watch language (English or German), or you choose the language in the settings to match your dictation language.

- Check items off with the middle button.
- Dictate new items (watches with a microphone).
- "Done" is collapsed, most recently checked items on top.
- Works offline in the store: checks are saved later.
- Remember several lists and choose which one is on the watch.
- No account needed, just the share link.

Free, no ads, no tracking. Source code: https://github.com/Si2Po/einkaufsroute-pebble
