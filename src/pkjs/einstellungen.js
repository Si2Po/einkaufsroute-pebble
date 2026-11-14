/* Einstellungsseite (öffnet sich in der Pebble-App am Handy über das Zahnrad der Uhr-App).
   Eine einzige kleine Seite als data:-Adresse, damit nichts im Internet liegen muss und kein Zusatzpaket nötig ist.
   Zurück zur Pebble-App über return_to (neuere Apps hängen es an die Adresse) bzw. pebblejs://close#.
   Das abschließende "<!--" schluckt das, was die Pebble-App eventuell an die Adresse anhängt. */

var esc = function (s) {
  return String(s || '').replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
};

function configUrl(link, title) {
  var html = '<!doctype html><html lang="de"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1"><title>Einkaufsroute</title><style>' +
    'body{font:17px/1.45 -apple-system,system-ui,sans-serif;margin:0;padding:20px 16px 40px;background:#f4f6f5;color:#1b1f1d}' +
    'h1{font-size:24px;margin:0 0 4px;color:#0E6B4D}p{margin:0 0 14px}.sub{color:#5b6660;margin-bottom:22px}' +
    'label{display:block;font-weight:600;margin:0 0 6px}' +
    'textarea{box-sizing:border-box;width:100%;font:16px/1.4 ui-monospace,monospace;padding:12px;border:1px solid #c5cec9;border-radius:12px;background:#fff;color:inherit}' +
    'button{display:block;width:100%;font:600 17px system-ui,sans-serif;padding:14px;border:0;border-radius:12px;margin-top:12px}' +
    '.go{background:#0E6B4D;color:#fff}.off{background:transparent;color:#b3261e}' +
    'ol{padding-left:22px;margin:0 0 20px}li{margin-bottom:4px}.box{background:#fff;border-radius:14px;padding:14px 16px;margin-bottom:20px}' +
    '@media(prefers-color-scheme:dark){body{background:#111413;color:#e6ebe8}h1{color:#5fc29a}.sub{color:#9aa7a0}textarea,.box{background:#1c211f;border-color:#3a4440}.off{color:#ff8a80}}' +
    '</style></head><body>' +
    '<h1>Einkaufsroute</h1>' +
    '<p class="sub">' + (title ? 'Auf der Uhr: <b>' + esc(title) + '</b>' : 'Noch keine Liste verbunden.') + '</p>' +
    '<div class="box"><p><b>So bekommst du den Link:</b></p><ol>' +
    '<li>Einkaufsroute am Handy öffnen.</li>' +
    '<li>Die Liste öffnen und bearbeiten.</li>' +
    '<li>Unter „Teilen“ auf „Per Link teilen“ tippen, dann „Link kopieren“.</li>' +
    '<li>Hier einfügen und speichern.</li></ol>' +
    '<p style="margin:0">Die Uhr kann die Liste ansehen, abhaken und Neues hinzufügen, aber nichts löschen.</p></div>' +
    '<label for="l">Teilen-Link</label>' +
    '<textarea id="l" rows="3" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="https://…/gast.html#…">' + esc(link) + '</textarea>' +
    '<button type="button" class="go" id="s">Speichern</button>' +
    (link ? '<button type="button" class="off" id="x">Liste von der Uhr entfernen</button>' : '') +
    '<script>' +
    'function done(v){var m=location.href.match(/[?&]return_to=([^&#]*)/);' +
    'var to=m?decodeURIComponent(m[1]):"pebblejs://close#";location.href=to+encodeURIComponent(JSON.stringify({link:v}));}' +
    'document.getElementById("s").onclick=function(){done(document.getElementById("l").value)};' +
    'var x=document.getElementById("x");if(x)x.onclick=function(){done("")};' +
    '</script></body></html><!--';
  return 'data:text/html;charset=utf-8,' + encodeURIComponent(html);
}

// Antwort der Seite lesen: { link } oder null (abgebrochen)
function readResponse(resp) {
  if (!resp) return null;
  var tries = [resp];
  try { tries.push(decodeURIComponent(resp)); } catch (e) { /* schon entschlüsselt */ }
  for (var i = 0; i < tries.length; i++) {
    try { var r = JSON.parse(tries[i]); if (r && typeof r.link === 'string') return r; } catch (e) { /* nächster Versuch */ }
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
