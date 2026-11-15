/* Test für den Handy-Teil (src/pkjs) ohne Uhr und ohne echte Datenbank.
   Baut Pebble, Datenbank (guest_get/guest_check/guest_add), localStorage und den Browser der Einstellungsseite nach
   und spielt typische Abläufe durch. Aufruf im Projektordner:   node test/handy-test.js
   Am Ende steht „Alles in Ordnung“ oder die Liste der Abweichungen. */
var path = require('path');
var SRC = path.join(__dirname, '..', 'src', 'pkjs');
var fails = 0;
function ok(cond, what) { console.log((cond ? '  ✓ ' : '  ✗ ') + what); if (!cond) fails++; }
var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
function mk(name, items) { return { name: name, type: null, secs: [], keepDone: false, cats: [], items: items }; }
function it(id, name, cat, done, ts) { return { id: id, name: name, qty: '', cat: cat, done: !!done, ts: ts }; }

// Frische Umgebung: dbs = { SCHLÜSSEL: Liste }, storage = Anfangsinhalt von localStorage, language = Sprache der Uhr (fehlt = keine Angabe)
function start(dbs, storage, language) {
  var T = { listeners: {}, sent: [], online: true, dbs: dbs, url: '', oldDb: false };  // oldDb: Datenbank ohne abgehakt_zeit.sql
  global.localStorage = { d: storage || {}, getItem: function (k) { return this.d[k] || null; }, setItem: function (k, v) { this.d[k] = v; }, removeItem: function (k) { delete this.d[k]; } };
  global.Pebble = {
    addEventListener: function (n, f) { T.listeners[n] = f; },
    sendAppMessage: function (m, done) { T.sent.push(m); setTimeout(done, 0); },
    getActiveWatchInfo: function () { return { platform: 'basalt', language: language || '' }; },
    openURL: function (u) { T.url = u; }
  };
  global.XMLHttpRequest = function () {};
  XMLHttpRequest.prototype.open = function (m, u) { this.fn = u.split('/').pop(); };
  XMLHttpRequest.prototype.setRequestHeader = function () {};
  XMLHttpRequest.prototype.send = function (body) {
    var x = this, a = JSON.parse(body);
    setTimeout(function () {
      if (!T.online) { x.onerror(); return; }
      var db = T.dbs[a.t], r = null;
      if (x.fn === 'guest_get') r = db || null;
      if (x.fn === 'guest_check' && db) {  // wie supabase/schritte/abgehakt_zeit.sql: Abhaken setzt dt, Haken weg löscht dt
        r = false;
        db.items.forEach(function (i) {
          if (i.id !== a.iid) return;
          r = true;
          if (!a.done) { i.done = false; delete i.dt; } else if (!(i.done && i.dt)) { i.done = true; if (!T.oldDb) i.dt = Date.now(); }
        });
      } else if (x.fn === 'guest_check') r = false;
      if (x.fn === 'guest_add') { if (db) a.items.forEach(function (i) { db.items.push(it(i.id, i.name, i.cat, false, 99)); }); r = a.items.length; }
      x.status = 200; x.responseText = JSON.stringify(r); x.onload();
    }, 5);
  };
  Object.keys(require.cache).forEach(function (k) { if (k.indexOf(SRC) === 0) delete require.cache[k]; });
  require(path.join(SRC, 'index.js'));

  // Was die Uhr zuletzt bekommen hat: { title, info, secs: [{ name, fold, items: ['☐ Milch', …] }] }
  T.watch = function () {
    var last = -1;
    T.sent.forEach(function (m, n) { if (m.Cmd === 1) last = n; });
    if (last < 0) return null;
    var msgs = T.sent.slice(last), v = { title: msgs[0].Title, info: msgs[0].Info, secs: [] };
    msgs.forEach(function (m) { if (m.Cmd === 2) v.secs[m.Idx] = { name: m.Name, fold: !!m.Done, items: [] }; });
    msgs.forEach(function (m) { if (m.Cmd === 3) v.secs[m.Sec].items.push((m.Done ? '☑ ' : '☐ ') + m.Name); });
    return v;
  };
  T.text = function () { var v = T.watch(); return v.title + (v.info ? ' [' + v.info + ']' : '') + v.secs.map(function (s) { return ' | ' + (s.fold ? '▸ ' : '') + s.name + ': ' + s.items.join(', '); }).join(''); };
  T.check = function (id, done) { T.listeners.appmessage({ payload: { Cmd: 11, Id: id, Done: done ? 1 : 0 } }); };
  T.say = function (text) { T.listeners.appmessage({ payload: { Cmd: 12, Text: text } }); };
  T.reload = function () { T.listeners.appmessage({ payload: { Cmd: 10 } }); };
  // Einstellungsseite öffnen, in einem nachgebauten Browser bedienen (act) und speichern
  T.settings = function (act) {
    T.listeners.showConfiguration();
    var html = decodeURIComponent(T.url.replace('data:text/html;charset=utf-8,', ''));
    var js = html.match(/<script>([\s\S]*)<\/script>/)[1], els = {}, result = null;
    function node(tag) { return { tag: tag, kids: [], appendChild: function (k) { this.kids.push(k); }, set innerHTML(v) { this.kids = []; } }; }
    els.l = node('l'); els.l.value = '';
    var doc = { createElement: node, getElementById: function (id) { return els[id] || (els[id] = node(id)); } };
    var loc = { get href() { return 'data:x'; }, set href(v) { result = v.replace('pebblejs://close#', ''); } };
    new Function('document', 'location', js)(doc, loc);
    var page = {
      rows: function () { return els.ls.kids.map(function (r) { return r.kids.length ? (r.kids[0].checked ? '(•) ' : '( ) ') + r.kids[1].textContent : r.textContent; }); },
      add: function (link) { els.l.value = link; },
      pick: function (n) { els.ls.kids[n].kids[0].onchange(); },
      remove: function (n) { els.ls.kids[n].kids[2].onclick({ preventDefault: function () {} }); },
      lang: function (v) { doc.getElementById('lg').value = v; }
    };
    var before = page.rows();
    if (act) act(page);
    els.s.onclick();
    T.listeners.webviewclosed({ response: result });
    return before;
  };
  T.listeners.ready();
  return T;
}

(async function () {
  console.log('Liste laden, abhaken, diktieren, ohne Netz');
  var T = start({ KEY: mk('Wocheneinkauf', [it('a1', 'Milch', 'milch', false, 3), it('a2', 'Äpfel', 'obst', false, 1), it('a3', 'Chips', 'snacks', true, 2)]) });
  await wait(40);
  ok(T.watch().info === 'Keine Liste', 'ohne Link: Hinweis „Keine Liste“');
  T.settings(function (p) { p.add(' https://si2po.github.io/einkaufsroute/gast.html#KEY '); });
  await wait(80);
  ok(T.text() === 'Wocheneinkauf | Obst & Gemüse: ☐ Äpfel | Milch & Käse: ☐ Milch | ▸ Erledigt (1): ☑ Chips', 'Liste nach Kategorien, Erledigt als Abschnitt zum Aufklappen');
  T.check('a2', true); await wait(2700);
  ok(T.dbs.KEY.items[1].done === true, 'Haken kommt in der Datenbank an');
  ok(T.text().indexOf('▸ Erledigt (2): ☑ Äpfel, ☑ Chips') > 0, 'eben Abgehaktes steht in Erledigt oben');
  T.say('Ich brauche noch Brot und zwei Milch und Klopapier'); await wait(120);
  ok(T.dbs.KEY.items.length === 5, 'Diktat: Brot und Klopapier neu, Milch nicht doppelt');
  ok(T.text().indexOf('Brot & Backwaren: ☐ Brot') > 0 && T.text().indexOf('Drogerie & Haushalt: ☐ Klopapier') > 0, 'neue Einträge in der richtigen Kategorie');
  T.online = false; T.check('a1', true); await wait(2700);
  ok(T.text().indexOf('☑ Milch') > 0 && T.dbs.KEY.items[0].done === false, 'ohne Netz: Haken auf der Uhr, Datenbank noch nicht');
  T.online = true; T.reload(); await wait(120);
  ok(T.dbs.KEY.items[0].done === true, 'wieder online: Haken wird nachgeholt');

  console.log('Erledigt: zuletzt abgehakt oben');
  var names = ['Äpfel', 'Brot', 'Chips', 'Deo', 'Eier', 'Fisch'];
  T = start({ KEY: mk('Liste', names.map(function (n, i) { return it('i' + i, n, 'sonst', i >= 4, i + 1); })) });
  T.settings(function (p) { p.add('KEY'); }); await wait(80);
  var done = function () { var s = T.watch().secs; return s[s.length - 1].name + ': ' + s[s.length - 1].items.join(', ').replace(/☑ /g, ''); };
  ok(done() === 'Erledigt (2): Eier, Fisch', 'schon Erledigtes ohne Zeitpunkt: in der bisherigen Reihenfolge');
  T.check('i0', true); await wait(30); T.check('i2', true); await wait(2700);
  ok(done() === 'Erledigt (4): Chips, Äpfel, Eier, Fisch', 'erst Äpfel, dann Chips abgehakt: Chips oben');
  T.dbs.KEY.items[1].done = true; T.dbs.KEY.items[1].dt = Date.now(); T.reload(); await wait(80);
  ok(done() === 'Erledigt (5): Brot, Chips, Äpfel, Eier, Fisch', 'woanders abgehakt (Brot, mit Zeitpunkt vom Server): steht nach dem Laden oben');
  T.check('i0', false); await wait(2700);
  ok(done() === 'Erledigt (4): Brot, Chips, Eier, Fisch' && T.text().indexOf('☐ Äpfel') > 0 && T.dbs.KEY.items[0].dt === undefined, 'Haken zurückgenommen: wieder offen, Zeitpunkt weg');
  T.check('i0', true); await wait(30); T.check('i3', true); await wait(2700);
  ok(T.watch().info === 'Alles erledigt' && T.watch().secs.length === 1, 'alles abgehakt: Hinweis „Alles erledigt“, nur noch Erledigt');
  ok(done() === 'Erledigt (6): Deo, Äpfel, Brot, Chips, Eier, Fisch', 'Reihenfolge nach dem Zeitpunkt vom Server');
  T = start({ KEY: mk('Liste', names.map(function (n, i) { return it('i' + i, n, 'sonst', i >= 4, i + 1); })) });
  T.oldDb = true; T.settings(function (p) { p.add('KEY'); }); await wait(80);
  T.check('i0', true); await wait(30); T.check('i2', true); await wait(2700);
  ok(done() === 'Erledigt (4): Chips, Äpfel, Eier, Fisch', 'Datenbank noch ohne den neuen Schritt: Reihenfolge stimmt trotzdem, solange die Uhr-App offen ist');

  console.log('Mehrere Listen merken und umschalten');
  var old = mk('Wocheneinkauf', [it('a1', 'Milch', 'milch', false, 1), it('a2', 'Äpfel', 'obst', false, 2)]);
  T = start({ KEY: old, K2: mk('Drogerie', [it('b1', 'Seife', 'drogerie', false, 1)]), K3: mk('Baumarkt', [it('c1', 'Schrauben', 'sonst', false, 1)]) },
    { link: '"KEY"', linkText: '"https://x/gast.html#KEY"', cache: JSON.stringify(old), pending: '{"a2":true}', addq: '[]' });  // Stand der ersten Fassung
  await wait(80);
  ok(!localStorage.d.link && JSON.parse(localStorage.d.lists)[0].name === 'Wocheneinkauf', 'Stand der ersten Fassung wird übernommen');
  ok(T.dbs.KEY.items[1].done === true, 'alter, noch nicht gespeicherter Haken wird nachgeholt');
  var rows = T.settings(function (p) { p.add('https://x/gast.html#K2'); }); await wait(80);
  ok(rows.join('|') === '(•) Wocheneinkauf', 'Einstellungen zeigen die gemerkte Liste');
  ok(T.watch().title === 'Drogerie', 'neu eingefügte Liste kommt auf die Uhr');
  T.settings(function (p) { p.add('https://x/gast.html#K3'); }); await wait(80);
  T.settings(function (p) { p.add('https://x/gast.html#FALSCH'); }); await wait(80);
  ok(T.watch().info === 'Link gilt nicht mehr', 'ungültiger Link: Hinweis auf der Uhr');
  rows = T.settings(function (p) { p.pick(0); }); await wait(80);
  ok(rows.join('|') === '( ) Wocheneinkauf|( ) Drogerie|( ) Baumarkt|(•) Neue Liste (Link gilt nicht mehr)', 'Einstellungen zeigen alle vier mit Namen');
  ok(T.watch().title === 'Wocheneinkauf', 'Auswahl schaltet die Uhr um');
  T.online = false; T.settings(function (p) { p.pick(2); }); await wait(80);
  ok(T.watch().title === 'Baumarkt' && T.watch().secs.length === 1, 'ohne Netz umschalten: gemerkter Stand');
  T.check('c1', true); T.settings(function (p) { p.pick(0); }); await wait(2700);
  T.online = true; T.reload(); await wait(150);
  ok(T.dbs.K3.items[0].done === true && T.watch().title === 'Wocheneinkauf', 'Haken einer nicht mehr gewählten Liste wird bei der richtigen Liste nachgeholt');
  T.settings(function (p) { p.remove(3); p.remove(1); }); await wait(50);
  ok(Object.keys(localStorage.d).sort().join(' ') === 'active adds cache:K3 cache:KEY checks lists', 'entfernte Listen werden vergessen');
  rows = T.settings(function (p) { p.remove(0); p.remove(0); }); await wait(50);
  ok(T.watch().info === 'Keine Liste' && T.settings().join('') === 'Noch keine Liste gespeichert.', 'alle entfernt: Uhr und Einstellungen leer');

  console.log('Englisch (Uhr auf Englisch)');
  T = start({ KEY: mk('Groceries', [it('e1', 'Milk', 'milch', false, 1), it('e2', 'Apples', 'obst', true, 2)]) }, {}, 'en_US');
  await wait(40);
  ok(T.watch().info === 'No list', 'ohne Link: „No list“');
  rows = T.settings(); await wait(20);
  ok(rows.join('') === 'No list saved yet.' && /lang="en"/.test(decodeURIComponent(T.url)) && decodeURIComponent(T.url).indexOf('Which list should be on the watch?') > 0, 'Einstellungsseite auf Englisch');
  T.settings(function (p) { p.add('KEY'); }); await wait(80);
  ok(T.text() === 'Groceries | Dairy & Eggs: ☐ Milk | ▸ Done (1): ☑ Apples', 'Liste mit englischen Standard-Kategorien, „Done (1)“');
  T.say('I need bread, two bananas and some milk'); await wait(120);
  ok(T.dbs.KEY.items.length === 4 && T.text().indexOf('Bread & Bakery: ☐ Bread') > 0 && T.text().indexOf('Fruit & Vegetables: ☐ Bananas') > 0, 'englisch diktiert: zerlegt und eingeordnet, Milch nicht doppelt');
  T.check('e1', true); T.check('x', true); await wait(2700);
  ok(T.text().indexOf('▸ Done (2)') > 0, 'abgehakt: Done (2)');
  T.settings(function (p) { p.lang('de'); }); await wait(60);
  ok(T.text().indexOf('Brot & Backwaren: ☐ Bread') > 0 && T.text().indexOf('▸ Erledigt (2)') > 0 && T.sent.filter(function (m) { return m.Cmd === 1; }).pop().Lang === 0, 'Schalter auf Deutsch (Uhr englisch): deutsche Texte und Kategorien, Uhr bekommt Lang 0');
  T.settings(); await wait(20);
  ok(/<option value="de" selected>/.test(decodeURIComponent(T.url)) && decodeURIComponent(T.url).indexOf('Welche Liste soll auf die Uhr?') > 0, 'Einstellungsseite jetzt deutsch, „Deutsch“ ausgewählt');
  T.say('ich brauche Butter und zwei Gurken'); await wait(120);
  ok(T.text().indexOf('Milch & Käse: ☐ Butter') > 0 && T.text().indexOf('☐ Bananas, ☐ Gurken') > 0, 'deutsch diktiert bei englischer Uhr: richtig zerlegt');
  T.settings(function (p) { p.lang('auto'); }); await wait(60);
  ok(T.text().indexOf('▸ Done (2)') > 0 && T.sent.filter(function (m) { return m.Cmd === 1; }).pop().Lang === 1, 'Schalter auf Automatisch: wieder wie die Uhr (Englisch)');
  T = start({ KEY: mk('Liste', []) }, {}, 'de_DE');
  T.settings(function (p) { p.add('KEY'); }); await wait(80);
  ok(T.watch().info === 'Die Liste ist leer', 'Uhr auf Deutsch: deutsche Texte');

  console.log(fails ? '\n' + fails + ' Abweichung(en)' : '\nAlles in Ordnung');
  process.exit(fails ? 1 : 0);
})();
