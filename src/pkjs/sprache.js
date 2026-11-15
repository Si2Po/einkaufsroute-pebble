/* Sprache des Handy-Teils: Deutsch oder Englisch. Gewählt auf der Einstellungsseite (localStorage „lang“: auto/de/en);
   „auto“ = nach der Sprache der Uhr, unbekannt oder Deutsch: Deutsch. Danach richten sich Texte, Standard-Kategorien und das
   Zerlegen beim Diktieren (grund.js); die Uhr bekommt die Sprache mit jeder Liste (BEGIN, Lang).
   Im Code stehen die deutschen Texte in T('…'); der deutsche Text ist der Schlüssel
   für die englische Fassung in EN (wie js/sprache.js und js/en.js der App). Platzhalter: T('{n} Einträge dazu', { n: 3 }).
   Neuer Text: auf Deutsch in T('…') schreiben und hier in EN ergänzen. Altes JavaScript (siehe CLAUDE.md). */

var EN = {
  // index.js
  'Liste': 'List',
  'Offline': 'Offline',
  'Einkaufsroute': 'Einkaufsroute',
  'Keine Liste': 'No list',
  'Link am Handy eintragen': 'Add link on phone',
  'Link gilt nicht mehr': 'Link no longer valid',
  'Neuen Link eintragen': 'Add a new link',
  'Keine Verbindung': 'No connection',
  'Lade …': 'Loading …',
  'Lang drücken: nochmal': 'Long press: retry',
  'Erledigt ({n})': 'Done ({n})',
  'Alles erledigt': 'All done',
  'Die Liste ist leer': 'The list is empty',
  'Lang drücken: neu laden': 'Long press: reload',
  'Erst Link eintragen': 'Add a link first',
  'Steht schon drauf': 'Already on the list',
  '{name} dazu': '{name} added',
  '{n} Einträge dazu': '{n} items added',
  'Speichere …': 'Saving …',
  // einstellungen.js
  'Welche Liste soll auf die Uhr?': 'Which list should be on the watch?',
  'Weitere Liste merken': 'Remember another list',
  'Teilen-Link': 'Share link',
  'Teilen-Link einfügen: https://…/gast.html#…': 'Paste share link: https://…/gast.html#…',
  'Eine neu eingefügte Liste kommt gleich auf die Uhr.': 'A newly pasted list goes to the watch right away.',
  'So bekommst du den Link': 'How to get the link',
  'Einkaufsroute am Handy öffnen:': 'Open Einkaufsroute on your phone:',
  'Die Liste öffnen und bearbeiten.': 'Open the list and edit it.',
  'Unter „Teilen“ auf „Per Link teilen“ tippen, dann „Link kopieren“.': 'Under “Sharing”, tap “Share via link”, then “Copy link”.',
  'Hier einfügen und speichern.': 'Paste it here and save.',
  'Die Uhr kann die Liste ansehen, abhaken und Neues hinzufügen, aber nichts löschen.': 'The watch can view the list, check items off and add new ones, but cannot delete anything.',
  'Speichern': 'Save',
  'Noch keine Liste gespeichert.': 'No list saved yet.',
  'Entfernen': 'Remove',
  'Neue Liste': 'New list',
  ' (Link gilt nicht mehr)': ' (link no longer valid)',
  'Automatisch (wie die Uhr)': 'Automatic (like the watch)',
  'Gilt für die Texte und das Zerlegen beim Diktieren. Stell sie so ein wie die Diktiersprache der Uhr.': 'Applies to the texts and to splitting dictated text. Set it to match the dictation language of your watch.'
};

var LANG = 'de';
// Gewählte Sprache: 'auto', 'de' oder 'en'
function pref() {
  var p = '';
  try { p = JSON.parse(localStorage.getItem('lang') || '"auto"'); } catch (e) { /* egal */ }
  return p === 'de' || p === 'en' ? p : 'auto';
}
function setPref(p) { try { localStorage.setItem('lang', JSON.stringify(p === 'de' || p === 'en' ? p : 'auto')); } catch (e) { /* egal */ } }
// Sprache festlegen: gewählte, sonst die der Uhr (geht erst, wenn die Uhr verbunden ist: beim Ereignis „ready“ aufrufen)
function detect() {
  var p = pref();
  if (p !== 'auto') { LANG = p; return LANG; }
  var l = '';
  try { l = Pebble.getActiveWatchInfo().language || ''; } catch (e) { /* noch keine Uhr */ }
  if (!l) { try { l = navigator.language || ''; } catch (e) { /* egal */ } }
  LANG = !l || /^de/i.test(l) ? 'de' : 'en';
  return LANG;
}
function T(s, vars) {
  var out = LANG === 'en' && Object.prototype.hasOwnProperty.call(EN, s) ? EN[s] : s;
  if (vars) out = out.replace(/\{(\w+)\}/g, function (m, k) { return Object.prototype.hasOwnProperty.call(vars, k) ? vars[k] : m; });
  return out;
}

module.exports = { T: T, detect: detect, pref: pref, setPref: setPref, lang: function () { return LANG; }, EN: EN };
