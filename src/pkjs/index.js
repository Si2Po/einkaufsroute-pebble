/* Einkaufsroute für die Pebble – Teil auf dem Handy (PebbleKit JS).
   Läuft in der Pebble-App am Handy, solange die Uhr-App offen ist. Spricht mit der Datenbank der Einkaufsroute
   über dieselben Funktionen wie die Gast-Ansicht (guest_get, guest_check, guest_add) und einen Teilen-Link.
   Kein Konto nötig, die Uhr kann ansehen, abhaken und hinzufügen, aber nichts löschen.

   Gespeichert am Handy (localStorage): link (Schlüssel), linkText (Link wie eingefügt), cache (letzte Liste), pending (Haken, noch nicht gespeichert),
   addq (neue Einträge, noch nicht gespeichert). So geht Abhaken auch ohne Netz, es wird später nachgeholt.

   Nachrichten (Schlüssel siehe package.json, messageKeys), Feld Cmd:
     Handy -> Uhr: 1 BEGIN {Count, Title, Info, Hint}, 2 SEC {Idx, Name}, 3 ITEM {Idx, Id, Name, Sec, Done}, 4 END,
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

var S = {
  key: lsGet('link', ''), linkText: lsGet('linkText', ''), list: lsGet('cache', null), pending: lsGet('pending', {}), addq: lsGet('addq', []),
  gone: false, offline: false, busy: false, again: false, status: null, note: '', sent: ''
};
function saveQueues() { lsSet('pending', S.pending); lsSet('addq', S.addq); }

// ---------- Datenbank ----------
function rpc(fn, args, ok, fail) {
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
  args.t = S.key;
  x.send(JSON.stringify(args));
}

// Liegengebliebenes speichern (Haken, neue Einträge). Bei Netzfehler aufhören und später nochmal versuchen;
// lehnt der Server etwas ab (4xx), wird es verworfen, damit nichts ewig hängen bleibt.
function flush(done) {
  var ids = Object.keys(S.pending);
  function next() {
    if (ids.length) {
      var id = ids.shift(), val = S.pending[id];
      rpc('guest_check', { iid: id, done: val }, function () {
        if (S.pending[id] === val) delete S.pending[id];
        saveQueues(); next();
      }, function (code) {
        if (code >= 400 && code < 500) { delete S.pending[id]; saveQueues(); next(); } else done(false);
      });
      return;
    }
    if (S.addq.length) {
      rpc('guest_add', { items: S.addq[0] }, function () { S.addq.shift(); saveQueues(); next(); }, function (code) {
        if (code >= 400 && code < 500) { S.addq.shift(); saveQueues(); next(); } else done(false);
      });
      return;
    }
    done(true);
  }
  next();
}

function refresh() {
  if (!S.key) { pushView(); return; }
  if (S.busy) { S.again = true; return; }
  S.busy = true;
  flush(function () {
    rpc('guest_get', {}, function (d) {
      S.busy = false; S.offline = false;
      S.gone = !d;
      S.list = d || null;
      lsSet('cache', S.list);
      setStatus(S.note); S.note = '';
      pushView(); again();
    }, function () {
      S.busy = false; S.offline = true;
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
  var items = S.list.items.map(function (i) {
    var c = {}; for (var k in i) c[k] = i[k];
    if (Object.prototype.hasOwnProperty.call(S.pending, i.id)) c.done = S.pending[i.id];
    return c;
  });
  var known = {}; items.forEach(function (i) { known[i.id] = true; });
  S.addq.forEach(function (batch) {
    batch.forEach(function (i) { if (!known[i.id]) items.push({ id: i.id, name: i.name, qty: i.qty, cat: i.cat, done: false, ts: i.ts }); });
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
  var done = keep ? [] : all.filter(function (i) { return i.done; }).slice(0, MAX_DONE);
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
  if (done.length) groups.push({ name: 'Erledigt', items: done });

  var max = watchPlatform() === 'aplite' ? 60 : 150, out = { title: l.name || 'Liste', info: '', hint: '', secs: [], items: [] };
  groups.forEach(function (g) {
    if (!g.items.length || out.items.length >= max) return;
    var sec = out.secs.length;
    out.secs.push(fit(g.name, 27));
    g.items.slice(0, max - out.items.length).forEach(function (i) {
      out.items.push({ id: i.id, name: fit((i.qty ? i.qty + ' ' : '') + i.name, 63), sec: sec, done: !!i.done });
    });
  });
  if (!out.items.length) { out.info = all.length ? 'Alles erledigt' : 'Die Liste ist leer'; out.hint = 'Lang drücken: neu laden'; }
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
  v.secs.forEach(function (name, n) { send({ Cmd: CMD.SEC, Idx: n, Name: name }); });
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
  if (!id) return;
  S.pending[id] = done;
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
  S.addq.push(items);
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
Pebble.addEventListener('showConfiguration', function () {
  Pebble.openURL(E.configUrl(S.key ? S.linkText || S.key : '', S.list && S.list.name));
});
Pebble.addEventListener('webviewclosed', function (e) {
  var r = E.readResponse(e && e.response);
  if (!r) return;
  var k = E.linkKey(r.link);
  S.linkText = k ? r.link.trim() : '';
  lsSet('linkText', S.linkText);
  if (k === S.key) return;
  S.key = k; S.list = null; S.gone = false; S.offline = false; S.pending = {}; S.addq = [];
  lsSet('link', k); lsSet('cache', null); saveQueues();
  setStatus(''); pushView(); refresh();
});

// ---------- Start ----------
Pebble.addEventListener('ready', function () {
  pushView();  // sofort die zuletzt bekannte Liste zeigen, dann frisch holen
  refresh();
  setInterval(refresh, POLL);
});
