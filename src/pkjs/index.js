/* Einkaufsroute für die Pebble – Teil auf dem Handy (PebbleKit JS).
   Läuft in der Pebble-App am Handy, solange die Uhr-App offen ist. Spricht mit der Datenbank der Einkaufsroute
   über dieselben Funktionen wie die Gast-Ansicht (guest_get, guest_check, guest_add) und einen Teilen-Link.
   Kein Konto nötig, die Uhr kann ansehen, abhaken und hinzufügen, aber nichts löschen.

   Mehrere Teilen-Links lassen sich merken (Einstellungsseite), einer davon ist „auf der Uhr“.
   Gespeichert am Handy (localStorage):
     lists      [{ key, link (wie eingefügt), name, gone }]  gemerkte Listen
     active     Schlüssel der Liste auf der Uhr
     cache:KEY  zuletzt geladener Stand je Liste
     checks     { KEY: { eintragId: true/false } }  Haken, noch nicht gespeichert
     adds       [{ k: KEY, items }]  neue Einträge, noch nicht gespeichert
     done:KEY   { eintragId: Zeitpunkt }  wann etwas abgehakt wurde (für „zuletzt abgehakt oben“, siehe trackDone)
   So geht Abhaken auch ohne Netz, es wird später nachgeholt (auch für eine Liste, die gerade nicht auf der Uhr ist).

   Nachrichten (Schlüssel siehe package.json, messageKeys), Feld Cmd:
     Handy -> Uhr: 1 BEGIN {Count, Title, Info, Hint}, 2 SEC {Idx, Name, Done: 1 = zum Aufklappen („Erledigt“)}, 3 ITEM {Idx, Id, Name, Sec, Done}, 4 END,
                   5 STATUS {Status}  (Kopfzeile, z. B. „Offline“, leer = Listenname)
     Uhr -> Handy: 10 LOAD, 11 CHECK {Id, Done}, 12 ADD {Text}  */

var G = require('./grund');
var E = require('./einstellungen');

// Datenbank der Einkaufsroute (wie config.js der App). Der öffentliche Publishable-Key darf im Code stehen.
var EK = { url: 'https://hshlepbjrqqfpvjcghmy.supabase.co', key: 'sb_publishable_yxlkJ_Na6A0s-3guPHAUYQ_j2y4JMpO' };

var CMD = { BEGIN: 1, SEC: 2, ITEM: 3, END: 4, STATUS: 5, LOAD: 10, CHECK: 11, ADD: 12 };
var CHECK_DELAY = 2500;  // wie in der App: Abgehaktes rutscht erst nach dieser Pause nach unten
var POLL = 30000;        // Änderungen anderer holen, solange die Uhr-App offen ist
var MAX_DONE = 20;       // so viele erledigte Einträge zeigt die Uhr höchstens

function lsGet(k, def) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* egal */ } }

function lsDel(k) { try { localStorage.removeItem(k); } catch (e) { /* egal */ } }

// Stand der ersten Fassung (ein einziger Link) einmalig übernehmen
(function migrate() {
  var k = lsGet('link', '');
  if (!k || lsGet('lists', null)) return;
  var cache = lsGet('cache', null), pend = lsGet('pending', {}), addq = lsGet('addq', []), checks = {};
  checks[k] = pend;
  lsSet('lists', [{ key: k, link: lsGet('linkText', '') || k, name: (cache && cache.name) || '' }]);
  lsSet('active', k);
  lsSet('cache:' + k, cache);
  lsSet('checks', checks);
  lsSet('adds', addq.map(function (items) { return { k: k, items: items }; }));
  ['link', 'linkText', 'cache', 'pending', 'addq'].forEach(lsDel);
})();

var S = {
  lists: lsGet('lists', []), key: lsGet('active', ''), list: null, pending: lsGet('checks', {}), addq: lsGet('adds', []),
  gone: false, offline: false, busy: false, again: false, status: null, note: '', sent: ''
};
S.list = S.key ? lsGet('cache:' + S.key, null) : null;
S.doneAt = S.key ? lsGet('done:' + S.key, {}) : {};
function saveQueues() { lsSet('checks', S.pending); lsSet('adds', S.addq); }
function saveLists() { lsSet('lists', S.lists); lsSet('active', S.key); }
function entry(key) { for (var i = 0; i < S.lists.length; i++) if (S.lists[i].key === key) return S.lists[i]; return null; }
// Name und Gültigkeit einer gemerkten Liste nachführen (für die Einstellungsseite)
function noteList(key, d) {
  var e = entry(key);
  if (!e) return;
  var name = d ? d.name || 'Liste' : e.name, gone = !d;
  if (e.name === name && !!e.gone === gone) return;
  e.name = name; e.gone = gone;
  saveLists();
}

// ---------- Datenbank ----------
function rpc(fn, key, args, ok, fail) {
  var x = new XMLHttpRequest();
  x.open('POST', EK.url + '/rest/v1/rpc/' + fn, true);
  x.setRequestHeader('apikey', EK.key);
  x.setRequestHeader('Content-Type', 'application/json');
  x.timeout = 15000;
  x.onload = function () {
    if (x.status < 200 || x.status >= 300) { fail(x.status); return; }
    var d = null;
    try { d = JSON.parse(x.responseText); } catch (e) { /* leer */ }
    ok(d);
  };
  x.onerror = x.ontimeout = function () { fail(0); };
  args.t = key;
  x.send(JSON.stringify(args));
}

// Liegengebliebenes speichern (Haken, neue Einträge). Bei Netzfehler aufhören und später nochmal versuchen;
// lehnt der Server etwas ab (4xx), wird es verworfen, damit nichts ewig hängen bleibt.
function flush(done) {
  var checks = [];
  Object.keys(S.pending).forEach(function (k) { Object.keys(S.pending[k]).forEach(function (id) { checks.push([k, id]); }); });
  function dropCheck(k, id) {
    delete S.pending[k][id];
    if (!Object.keys(S.pending[k]).length) delete S.pending[k];
    saveQueues();
  }
  function next() {
    if (checks.length) {
      var c = checks.shift(), k = c[0], id = c[1], val = S.pending[k] && S.pending[k][id];
      if (val === undefined) { next(); return; }
      rpc('guest_check', k, { iid: id, done: val }, function () {
        if (S.pending[k] && S.pending[k][id] === val) dropCheck(k, id);
        next();
      }, function (code) {
        if (code >= 400 && code < 500) { if (S.pending[k]) dropCheck(k, id); next(); } else done(false);
      });
      return;
    }
    if (S.addq.length) {
      rpc('guest_add', S.addq[0].k, { items: S.addq[0].items }, function () { S.addq.shift(); saveQueues(); next(); }, function (code) {
        if (code >= 400 && code < 500) { S.addq.shift(); saveQueues(); next(); } else done(false);
      });
      return;
    }
    done(true);
  }
  next();
}

// Wann wurde was abgehakt? Die Datenbank merkt sich das nicht, deshalb hier am Handy:
// von der Uhr abgehakt = sofort (onCheck); woanders abgehakt = sobald es hier auffällt (war vorher offen, ist jetzt erledigt).
// Was schon beim ersten Laden erledigt war, hat keinen Zeitpunkt und steht unter den bekannten.
function trackDone(old, d) {
  var was = {}, seen = {}, now = Date.now(), changed = false, mine = S.pending[S.key] || {};
  if (old) old.items.forEach(function (i) { was[i.id] = !!i.done; });
  d.items.forEach(function (i) {
    seen[i.id] = true;
    if (i.done) { if (!S.doneAt[i.id] && was[i.id] === false) { S.doneAt[i.id] = now; changed = true; } }
    else if (S.doneAt[i.id] && !mine[i.id]) { delete S.doneAt[i.id]; changed = true; }
  });
  Object.keys(S.doneAt).forEach(function (id) { if (!seen[id]) { delete S.doneAt[id]; changed = true; } });
  if (changed) lsSet('done:' + S.key, S.doneAt);
}

function refresh() {
  if (!S.key) { pushView(); return; }
  if (S.busy) { S.again = true; return; }
  S.busy = true;
  var key = S.key;
  flush(function () {
    rpc('guest_get', key, {}, function (d) {
      S.busy = false;
      lsSet('cache:' + key, d || null);
      noteList(key, d);
      if (key !== S.key) { refresh(); return; }  // inzwischen wurde eine andere Liste gewählt
      S.offline = false;
      S.gone = !d;
      if (d) trackDone(S.list, d);
      S.list = d || null;
      setStatus(S.note); S.note = '';
      pushView(); again();
    }, function () {
      S.busy = false;
      if (key !== S.key) { refresh(); return; }
      S.offline = true;
      setStatus('Offline');
      pushView(); again();
    });
  });
}
function again() { if (S.again) { S.again = false; refresh(); } }

// ---------- Was die Uhr zeigt ----------
var watchPlatform = function () { try { return Pebble.getActiveWatchInfo().platform; } catch (e) { return ''; } };
// Text auf eine Byte-Länge kürzen (UTF-8), damit die Uhr kein Zeichen mittendrin abschneidet
function fit(s, max) {
  s = String(s || '');
  while (s && unescape(encodeURIComponent(s)).length > max) s = s.slice(0, -1);
  return s;
}

// Liste mit allem, was noch nicht beim Server ist (eigene Haken, neue Einträge)
function currentItems() {
  var mine = S.pending[S.key] || {};
  var items = S.list.items.map(function (i) {
    var c = {}; for (var k in i) c[k] = i[k];
    if (Object.prototype.hasOwnProperty.call(mine, i.id)) c.done = mine[i.id];
    return c;
  });
  var known = {}; items.forEach(function (i) { known[i.id] = true; });
  S.addq.forEach(function (batch) {
    if (batch.k !== S.key) return;
    batch.items.forEach(function (i) { if (!known[i.id]) items.push({ id: i.id, name: i.name, qty: i.qty, cat: i.cat, done: false, ts: i.ts }); });
  });
  return items;
}

// Aufbau wie in der Gast-Ansicht (gast.js, body()): Einkaufsliste nach Kategorien der Gruppe, einfache Liste nach
// Abschnitten und eigener Reihenfolge, Erledigtes ans Ende.
function view() {
  if (!S.key) return { title: 'Einkaufsroute', info: 'Keine Liste', hint: 'Link am Handy eintragen', secs: [], items: [] };
  if (S.gone) return { title: 'Einkaufsroute', info: 'Link gilt nicht mehr', hint: 'Neuen Link eintragen', secs: [], items: [] };
  if (!S.list) return { title: 'Einkaufsroute', info: S.offline ? 'Keine Verbindung' : 'Lade …', hint: S.offline ? 'Lang drücken: nochmal' : '', secs: [], items: [] };

  var l = S.list, simple = l.type === 'simple', keep = simple && l.keepDone;
  G.setCats(l.cats);
  var all = currentItems().sort(G.byOrder);
  var shown = all.filter(function (i) { return keep || !i.done; });
  // Erledigtes: zuletzt abgehakt oben; ohne bekannten Zeitpunkt darunter, das Neuere zuerst
  var at = function (i) { return S.doneAt[i.id] || 0; };
  var done = keep ? [] : all.filter(function (i) { return i.done; }).sort(function (a, b) { return at(b) - at(a) || G.byOrder(b, a); });
  var groups = []; // [{ name, items }]

  if (simple) {
    var secs = Array.isArray(l.secs) ? l.secs : [], ids = {};
    secs.forEach(function (s) { ids[s.id] = true; });
    var of = function (sid) { return shown.filter(function (i) { return (ids[i.sec] ? i.sec : '') === sid; }); };
    groups.push({ name: '', items: of('') });
    secs.forEach(function (s) { groups.push({ name: s.name, items: of(s.id) }); });
  } else {
    var byCat = {}, order = [];
    shown.forEach(function (i) {
      var c = G.hasCat(i.cat) ? i.cat : 'sonst';
      if (!byCat[c]) { byCat[c] = []; order.push(c); }
      byCat[c].push(i);
    });
    order.sort(function (a, b) { return G.catIndex(a) - G.catIndex(b); });
    order.forEach(function (c) { groups.push({ name: G.catName(c), items: byCat[c] }); });
  }
  if (done.length) groups.push({ name: 'Erledigt (' + done.length + ')', items: done.slice(0, MAX_DONE), fold: true });

  var max = watchPlatform() === 'aplite' ? 60 : 150, out = { title: l.name || 'Liste', info: '', hint: '', secs: [], items: [], fold: -1 };
  groups.forEach(function (g) {
    if (!g.items.length || out.items.length >= max) return;
    var sec = out.secs.length;
    if (g.fold) out.fold = sec;
    out.secs.push(fit(g.name, 27));
    g.items.slice(0, max - out.items.length).forEach(function (i) {
      out.items.push({ id: i.id, name: fit((i.qty ? i.qty + ' ' : '') + i.name, 63), sec: sec, done: !!i.done });
    });
  });
  // nichts Offenes mehr: Hinweis-Zeile oben (Erledigtes steht eingeklappt darunter)
  if (!out.items.some(function (i) { return i.sec !== out.fold; })) { out.info = all.length ? 'Alles erledigt' : 'Die Liste ist leer'; out.hint = 'Lang drücken: neu laden'; }
  return out;
}

// ---------- Senden an die Uhr (eine Nachricht nach der anderen) ----------
var queue = [], inFlight = false, tries = 0;
function send(msg) { queue.push(msg); pump(); }
function pump() {
  if (inFlight || !queue.length) return;
  inFlight = true;
  Pebble.sendAppMessage(queue[0], function () {
    queue.shift(); inFlight = false; tries = 0; pump();
  }, function () {
    inFlight = false;
    if (++tries > 3) { queue.shift(); tries = 0; }
    setTimeout(pump, 400);
  });
}

function pushView() {
  var v = view(), sig = JSON.stringify(v);
  if (sig === S.sent) return;
  S.sent = sig;
  // Noch nicht verschickte Teile einer älteren Liste verwerfen (die gerade unterwegs ist, bleibt)
  queue = queue.filter(function (m, n) { return (inFlight && n === 0) || m.Cmd === CMD.STATUS; });
  send({ Cmd: CMD.BEGIN, Count: v.items.length, Title: fit(v.title, 31), Info: fit(v.info, 39), Hint: fit(v.hint, 39) });
  v.secs.forEach(function (name, n) { send({ Cmd: CMD.SEC, Idx: n, Name: name, Done: n === v.fold ? 1 : 0 }); });
  v.items.forEach(function (i, n) { send({ Cmd: CMD.ITEM, Idx: n, Id: i.id, Name: i.name, Sec: i.sec, Done: i.done ? 1 : 0 }); });
  send({ Cmd: CMD.END });
}

var noteTimer;
function setStatus(s) {
  s = s || '';
  if (s === S.status) return;
  S.status = s;
  send({ Cmd: CMD.STATUS, Status: fit(s, 31) });
  clearTimeout(noteTimer);
  if (s && s !== 'Offline') noteTimer = setTimeout(function () { setStatus(S.offline ? 'Offline' : ''); }, 4000);
}

// ---------- Was die Uhr schickt ----------
var checkTimer;
function onCheck(id, done) {
  if (!id || !S.key) return;
  if (!S.pending[S.key]) S.pending[S.key] = {};
  S.pending[S.key][id] = done;
  if (done) S.doneAt[id] = Date.now(); else delete S.doneAt[id];
  lsSet('done:' + S.key, S.doneAt);
  saveQueues();
  clearTimeout(checkTimer);
  checkTimer = setTimeout(refresh, CHECK_DELAY);
}

function onAdd(text) {
  if (!S.key) { setStatus('Erst Link eintragen'); return; }
  var l = S.list, simple = !!(l && l.type === 'simple');
  if (l) G.setCats(l.cats);
  var have = {};
  if (l) currentItems().forEach(function (i) { if (!i.done) have[G.dupKey(i.name)] = true; });
  var now = Date.now();
  var items = G.splitSpoken(String(text || '')).map(G.parseEntry)
    .filter(function (p) { var k = p.name && G.dupKey(p.name); if (!k || have[k]) return false; have[k] = true; return true; })
    .slice(0, 30)
    .map(function (p, n) { return { id: G.uid() + G.uid(), name: p.name, qty: p.qty, cat: simple ? '' : G.keywordGuess(p.name), ts: now + n }; });
  if (!items.length) { setStatus('Steht schon drauf'); return; }
  // ts nur für die Anzeige hier; der Server setzt seinen eigenen Zeitstempel
  S.addq.push({ k: S.key, items: items });
  saveQueues();
  S.note = items.length === 1 ? items[0].name + ' dazu' : items.length + ' Einträge dazu';
  setStatus('Speichere …');
  pushView();
  refresh();
}

Pebble.addEventListener('appmessage', function (e) {
  var p = e.payload || {};
  if (p.Cmd === CMD.LOAD) { S.sent = ''; setStatus('Lade …'); S.note = ''; refresh(); }
  else if (p.Cmd === CMD.CHECK) onCheck(p.Id, !!p.Done);
  else if (p.Cmd === CMD.ADD) onAdd(p.Text);
});

// ---------- Einstellungen (Zahnrad in der Pebble-App) ----------
// Andere Liste auf die Uhr: sofort den gemerkten Stand zeigen, dann frisch holen
function setActive(key) {
  S.key = key;
  S.list = key ? lsGet('cache:' + key, null) : null;
  S.doneAt = key ? lsGet('done:' + key, {}) : {};
  var e = entry(key);
  S.gone = !!(e && e.gone); S.offline = false; S.note = '';
  saveLists();
  setStatus('');
  pushView();
  refresh();
}

// Namen neu gemerkter Listen holen, damit die Einstellungsseite sie beim nächsten Mal anzeigen kann
function fetchNames() {
  S.lists.forEach(function (l) {
    if (l.name || l.gone || l.key === S.key) return;
    rpc('guest_get', l.key, {}, function (d) { lsSet('cache:' + l.key, d || null); noteList(l.key, d); }, function () { /* später */ });
  });
}

Pebble.addEventListener('showConfiguration', function () {
  Pebble.openURL(E.configUrl(S.lists, S.key));
});
Pebble.addEventListener('webviewclosed', function (e) {
  var r = E.readResponse(e && e.response);
  if (!r) return;
  var lists = [], seen = {}, want = '';
  var take = function (link, makeActive) {
    var k = E.linkKey(link);
    if (!k) return;
    if (!seen[k]) { seen[k] = true; lists.push(entry(k) || { key: k, link: String(link).trim(), name: '' }); }
    if (makeActive) want = k;
  };
  r.lists.forEach(function (x, i) { take(x && x.link, i === r.active); });
  take(r.add, true);  // neu eingefügt = gleich auf die Uhr
  if (!seen[want]) want = lists.length ? lists[0].key : '';
  S.lists.forEach(function (l) { if (!seen[l.key]) { lsDel('cache:' + l.key); lsDel('done:' + l.key); } });  // entfernte Listen vergessen
  S.lists = lists;
  if (want !== S.key) setActive(want); else saveLists();
  fetchNames();
});

// ---------- Start ----------
Pebble.addEventListener('ready', function () {
  pushView();  // sofort die zuletzt bekannte Liste zeigen, dann frisch holen
  refresh();
  setInterval(refresh, POLL);
});
