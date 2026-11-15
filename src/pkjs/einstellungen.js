/* Einstellungsseite (öffnet sich in der Pebble-App am Handy über das Zahnrad der Uhr-App).
   Merkt sich mehrere Teilen-Links; ausgewählt wird, welche Liste auf die Uhr kommt.
   Eine einzige kleine Seite als data:-Adresse, damit nichts im Internet liegen muss und kein Zusatzpaket nötig ist.
   Zurück zur Pebble-App über return_to (neuere Apps hängen es an die Adresse) bzw. pebblejs://close#.
   Das abschließende "<!--" schluckt das, was die Pebble-App eventuell an die Adresse anhängt.
   Antwort der Seite: { lists: [{ link }], active: Nummer in lists, add: neuer Link oder '', lang: 'auto'|'de'|'en' } */

var L = require('./sprache'), T = L.T;  // Texte in der Sprache der Uhr
var APP_URL = 'https://si2po.github.io/einkaufsroute/';  // die Einkaufsroute (PWA), dort entsteht der Teilen-Link

// Skript der Seite, als fester Text (L = [{ link, name, gone }], A = Nummer der Liste für die Uhr, W = Texte in der Sprache der Uhr).
// Innen nur doppelte Anführungszeichen benutzen.
var PAGE_JS = [
  'function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e}',
  'function draw(){',
  '  var box=document.getElementById("ls");box.innerHTML="";',
  '  if(!L.length){box.appendChild(el("p","sub",W.none));return}',
  '  L.forEach(function(x,i){',
  '    var row=el("label","row"),pick=el("input");',
  '    pick.type="radio";pick.name="a";pick.checked=i===A;',
  '    pick.onchange=function(){A=i};',
  '    var rm=el("button","rm",W.rm);rm.type="button";',
  '    rm.onclick=function(e){e.preventDefault();L.splice(i,1);if(A===i)A=0;else if(A>i)A--;draw()};',
  '    row.appendChild(pick);',
  '    row.appendChild(el("span","nm",(x.name||W.fresh)+(x.gone?W.gone:"")));',
  '    row.appendChild(rm);box.appendChild(row);',
  '  });',
  '}',
  'document.getElementById("s").onclick=function(){',
  '  var m=location.href.match(/[?&]return_to=([^&#]*)/);',
  '  var to=m?decodeURIComponent(m[1]):"pebblejs://close#";',
  '  var out={lists:L.map(function(x){return{link:x.link}}),active:A,add:document.getElementById("l").value,lang:document.getElementById("lg").value};',
  '  location.href=to+encodeURIComponent(JSON.stringify(out));',
  '};',
  'draw();'
].join('\n');

// lists = [{ key, link, name, gone }], activeKey = Liste, die gerade auf der Uhr ist
function configUrl(lists, activeKey) {
  var active = 0;
  var data = lists.map(function (l, i) {
    if (l.key === activeKey) active = i;
    return { link: l.link, name: l.name || '', gone: !!l.gone };
  });
  var words = { none: T('Noch keine Liste gespeichert.'), rm: T('Entfernen'), fresh: T('Neue Liste'), gone: T(' (Link gilt nicht mehr)') };
  var html = '<!doctype html><html lang="' + L.lang() + '"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1"><title>Einkaufsroute</title><style>' +
    'body{font:17px/1.45 -apple-system,system-ui,sans-serif;margin:0;padding:20px 16px 40px;background:#f4f6f5;color:#1b1f1d}' +
    'h1{font-size:24px;margin:0 0 18px;color:#0E6B4D}h2{font-size:17px;margin:26px 0 8px}p{margin:0 0 14px}.sub{color:#5b6660}' +
    '.row{display:flex;align-items:center;gap:12px;background:#fff;border-radius:14px;padding:14px 12px 14px 16px;margin-bottom:8px}' +
    '.row input{width:22px;height:22px;margin:0;accent-color:#0E6B4D;flex:none}.nm{flex:1;font-weight:600;overflow-wrap:anywhere}' +
    '.rm{font:15px system-ui,sans-serif;background:transparent;color:#b3261e;border:0;padding:6px}' +
    'select{box-sizing:border-box;width:100%;font:17px system-ui,sans-serif;padding:12px;border:1px solid #c5cec9;border-radius:12px;background:#fff;color:inherit}'+
    'textarea{box-sizing:border-box;width:100%;font:16px/1.4 ui-monospace,monospace;padding:12px;border:1px solid #c5cec9;border-radius:12px;background:#fff;color:inherit}' +
    '.go{display:block;width:100%;font:600 17px system-ui,sans-serif;padding:14px;border:0;border-radius:12px;margin-top:20px;background:#0E6B4D;color:#fff}' +
    'a{color:#0E6B4D;font-weight:600;overflow-wrap:anywhere}ol{padding-left:22px;margin:8px 0 0}li{margin-bottom:4px}details{background:#fff;border-radius:14px;padding:12px 16px;margin-top:10px}summary{font-weight:600}' +
    '@media(prefers-color-scheme:dark){body{background:#111413;color:#e6ebe8}h1,a{color:#5fc29a}.sub{color:#9aa7a0}' +
    '.row,details,textarea,select{background:#1c211f;border-color:#3a4440}.rm{color:#ff8a80}.row input{accent-color:#5fc29a}}' +
    '</style></head><body>' +
    '<h1>Einkaufsroute</h1>' +
    '<h2 style="margin-top:0">' + esc(T('Welche Liste soll auf die Uhr?')) + '</h2>' +
    '<div id="ls"></div>' +
    '<h2>' + esc(T('Weitere Liste merken')) + '</h2>' +
    '<textarea id="l" rows="3" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="' + esc(T('Teilen-Link')) + '" placeholder="' + esc(T('Teilen-Link einfügen: https://…/gast.html#…')) + '"></textarea>' +
    '<p class="sub" style="margin:6px 2px 0">' + esc(T('Eine neu eingefügte Liste kommt gleich auf die Uhr.')) + '</p>' +
    '<details' + (lists.length ? '' : ' open') + '><summary>' + esc(T('So bekommst du den Link')) + '</summary><ol>' +
    '<li>' + esc(T('Einkaufsroute am Handy öffnen:')) + ' <a href="' + APP_URL + '" target="_blank" rel="noopener">' + APP_URL.replace(/^https:\/\/|\/$/g, '') + '</a></li>' +
    '<li>' + esc(T('Die Liste öffnen und bearbeiten.')) + '</li>' +
    '<li>' + esc(T('Unter „Teilen“ auf „Per Link teilen“ tippen, dann „Link kopieren“.')) + '</li>' +
    '<li>' + esc(T('Hier einfügen und speichern.')) + '</li></ol>' +
    '<p style="margin:10px 0 0">' + esc(T('Die Uhr kann die Liste ansehen, abhaken und Neues hinzufügen, aber nichts löschen.')) + '</p></details>' +
    '<h2>Sprache · Language</h2>' +
    '<select id="lg" aria-label="Sprache · Language">' + langOptions() + '</select>' +
    '<p class="sub" style="margin:6px 2px 0">' + esc(T('Gilt für die Texte und das Zerlegen beim Diktieren. Stell sie so ein wie die Diktiersprache der Uhr.')) + '</p>' +
    '<button type="button" class="go" id="s">' + esc(T('Speichern')) + '</button>' +
    '<script>var L=' + json(data) + ',A=' + active + ',W=' + json(words) + ';\n' + PAGE_JS + '</script>' +
    '</body></html><!--';
  return 'data:text/html;charset=utf-8,' + encodeURIComponent(html);
}

// Auswahl der Sprache (die gemerkte ist vorausgewählt). Deutsch und English stehen immer in ihrer eigenen Sprache.
function langOptions() {
  var p = L.pref();
  return [['auto', T('Automatisch (wie die Uhr)')], ['de', 'Deutsch'], ['en', 'English']].map(function (o) {
    return '<option value="' + o[0] + '"' + (o[0] === p ? ' selected' : '') + '>' + esc(o[1]) + '</option>';
  }).join('');
}

// Text sicher in die Seite (HTML) bzw. ins Skript der Seite setzen
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
function json(v) { return JSON.stringify(v).replace(/</g, '\\u003c'); }

// Antwort der Seite lesen: { lists, active, add } oder null (abgebrochen)
function readResponse(resp) {
  if (!resp) return null;
  var tries = [resp];
  try { tries.push(decodeURIComponent(resp)); } catch (e) { /* schon entschlüsselt */ }
  for (var i = 0; i < tries.length; i++) {
    try { var r = JSON.parse(tries[i]); if (r && Array.isArray(r.lists)) return r; } catch (e) { /* nächster Versuch */ }
  }
  return null;
}

// Aus dem ganzen Link nur den Schlüssel hinter dem # (die Gast-Ansicht macht es genauso)
function linkKey(s) {
  s = String(s || '').trim();
  var i = s.indexOf('#');
  if (i >= 0) s = s.slice(i + 1);
  try { s = decodeURIComponent(s); } catch (e) { /* so lassen */ }
  return s.trim();
}

module.exports = { configUrl: configUrl, readResponse: readResponse, linkKey: linkKey };
