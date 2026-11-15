# Einkaufsroute für die Pebble

Die Einkaufsliste der [Einkaufsroute](https://si2po.github.io/einkaufsroute/) am Handgelenk: ansehen, abhaken und Neues diktieren, ohne das Handy aus der Tasche zu holen.

Hobbyprojekt, ohne Gewähr.

## Was die App kann

- Zeigt eine Liste, sortiert nach Kategorien (Einkaufsliste) oder Abschnitten (einfache Liste).
- Erledigtes steht eingeklappt am Ende („Erledigt (n)“, mit der Mitte auf- und zuklappen), zuletzt Abgehaktes oben, wie in der App.
- Was auf der Uhr abgehakt wird, zählt in der Einkaufsroute für die Vorschläge („Vielleicht fällig“) mit.
- **Mitte** hakt einen Eintrag ab, nochmal drücken nimmt den Haken zurück.
- **„+ Hinzufügen“** ganz oben: Eintrag diktieren, auch mehrere auf einmal („Milch, Brot und zwei Butter“). Nur auf Uhren mit Mikrofon.
- **Mitte lang drücken** lädt neu. Sonst holt die App alle 30 Sekunden Änderungen anderer.
- Mehrere Listen merken und am Handy auswählen, welche auf die Uhr kommt.
- Ohne Netz im Laden: Die zuletzt geladene Liste bleibt sichtbar, Haken werden gemerkt und später gespeichert.

Läuft auf Pebble Classic/Steel, Time/Time Steel, Time Round, Pebble 2, Pebble 2 Duo, Pebble Time 2 und Pebble Round 2.

## Einrichten

1. In der Einkaufsroute anmelden, die Liste bearbeiten und unter „Teilen“ auf **Per Link teilen** tippen. Link kopieren.
2. In der Pebble-App am Handy die Einstellungen von „Einkaufsroute“ öffnen (Zahnrad), den Link einfügen, speichern.

Die Einstellungen merken sich mehrere Listen. Dort wählst du aus, welche gerade auf die Uhr soll, zum Beispiel vor dem Einkauf im Drogeriemarkt. Eine neu eingefügte Liste kommt gleich auf die Uhr.

Die Uhr braucht kein Konto. Mit dem Link kann sie die Liste ansehen, abhaken und ergänzen, aber nichts löschen. „Teilen beenden“ in der Einkaufsroute sperrt auch die Uhr wieder aus.

Diktieren versteht die Sprache, die in der Pebble-App eingestellt ist.

## Selbst bauen

Gebraucht wird das Pebble-SDK (Anleitung: <https://developer.repebble.com/sdk/>).

```sh
pebble build                                   # baut build/einkaufsroute-pebble.pbw
pebble install --emulator basalt               # im Emulator starten (aplite, basalt, chalk, diorite, emery, flint, gabbro)
pebble emu-app-config --emulator basalt        # Einstellungsseite des Emulators öffnen
pebble install --phone 192.168.x.x             # auf die echte Uhr (Entwicklerverbindung in der Pebble-App einschalten)
pebble logs --emulator basalt                  # Meldungen mitlesen
```

## Aufbau

| Datei | Aufgabe |
|---|---|
| `src/c/main.c` | Uhr: Liste zeichnen, Knöpfe, Diktieren |
| `src/pkjs/index.js` | Handy: Liste holen, an die Uhr schicken, Haken und Neues speichern, Puffer ohne Netz |
| `src/pkjs/grund.js` | Diktiertes zerlegen, Mengen erkennen, Kategorie erraten (aus der Einkaufsroute übernommen) |
| `src/pkjs/einstellungen.js` | Einstellungsseite: Teilen-Links merken, Liste für die Uhr wählen |
| `test/handy-test.js` | Test für den Handy-Teil ohne Uhr und Datenbank: `node test/handy-test.js` |
| `package.json` | Name, Kennung, unterstützte Uhren, Nachrichten-Schlüssel |
| `resources/images/` | Symbol im Menü der Uhr: `menu_icon~bw.png` (schwarz-weiße Uhren), `menu_icon~color.png` (farbige) |
| `store/` | Symbole für den Store (144 und 48 Pixel), aus dem Symbol der Einkaufsroute |

Wer die Einkaufsroute mit eigener Datenbank betreibt, trägt Adresse und öffentlichen Schlüssel oben in `src/pkjs/index.js` ein (`EK`) und die Adresse zusätzlich in `package.json` unter `usesPermissions` (nur dorthin darf die App ins Internet).

## Datenschutz

Die App speichert die Teilen-Links und den zuletzt geladenen Stand der Listen in der Pebble-App am Handy. Sie spricht nur mit der Datenbank der Einkaufsroute. Diktiertes wandelt der Sprachdienst der Pebble-App in Text um.
