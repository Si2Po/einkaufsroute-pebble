/* Hilfsfunktionen, übernommen aus der Einkaufsroute-App (js/grund.js), damit Diktiertes genauso eingetragen wird
   wie in der App und der Gast-Ansicht: Text zerlegen (splitSpoken), Menge trennen (parseEntry), Doppelte erkennen
   (dupKey), Kategorie aus Stichwörtern erraten (keywordGuess), Reihenfolge (byOrder).
   Bewusst in altem JavaScript (var, function, keine Pfeile), weil die Pebble-App am Handy nicht überall neueres kann.
   Bei Änderungen an js/grund.js der App hier nachziehen. */

var DEFAULT_CATS = [
  { id: 'obst', name: 'Obst & Gemüse', kw: ['äpfel', 'apfel', 'bananen', 'birnen', 'tomaten', 'gurke', 'paprika', 'zwiebeln', 'knoblauch', 'salat', 'eisberg', 'karotten', 'möhren', 'kartoffeln', 'zitronen', 'orangen', 'mandarinen', 'beere', 'erdbeer', 'himbeer', 'erdbeeren', 'himbeeren', 'heidelbeeren', 'trauben', 'brokkoli', 'blumenkohl', 'zucchini', 'spinat', 'pilze', 'champignons', 'avocados', 'lauch', 'kohl', 'ingwer', 'petersilie', 'schnittlauch', 'gemüse', 'obst', 'mango', 'ananas', 'melone', 'pfirsiche', 'radieschen', 'sellerie', 'aubergine', 'rucola', 'kürbis', 'süßkartoffeln', 'frühlingszwiebeln', 'limetten'] },
  { id: 'brot', name: 'Brot & Backwaren', kw: ['brot', 'brötchen', 'semmel', 'toast', 'baguette', 'croissant', 'kuchen', 'laugen', 'brezel', 'tortilla', 'wrap', 'knäckebrot', 'fladenbrot'] },
  { id: 'milch', name: 'Milch & Käse', kw: ['milch', 'hafermilch', 'sojamilch', 'mandelmilch', 'käse', 'joghurt', 'quark', 'butter', 'sahne', 'eier', 'mozzarella', 'parmesan', 'skyr', 'frischkäse', 'margarine', 'schmand', 'crème', 'creme fraiche', 'gouda', 'feta', 'halloumi', 'tofu', 'pudding', 'kefir'] },
  { id: 'fleisch', name: 'Fleisch & Fisch', kw: ['fleisch', 'hähnchen', 'huhn', 'hack', 'wurst', 'schinken', 'salami', 'speck', 'lachs', 'fisch', 'garnelen', 'steak', 'schnitzel', 'bratwurst', 'würstchen', 'gyros', 'pute', 'rind', 'schwein', 'aufschnitt'] },
  { id: 'konserven', name: 'Nudeln, Reis & Dosen', kw: ['nudeln', 'spaghetti', 'penne', 'fusilli', 'reis', 'dose', 'tomatenmark', 'passierte', 'linsen', 'bohnen', 'kichererbsen', 'haferflocken', 'müsli', 'couscous', 'öl', 'olivenöl', 'essig', 'soße', 'sauce', 'ketchup', 'senf', 'mayo', 'thunfisch', 'mais', 'brühe', 'cornflakes', 'marmelade', 'honig', 'nutella', 'erdnussbutter', 'pesto', 'kokosmilch', 'suppe'] },
  { id: 'gewuerze', name: 'Backen & Gewürze', kw: ['salz', 'pfeffer', 'gewürz', 'zimt', 'curry', 'paprikapulver', 'oregano', 'backpulver', 'vanille', 'hefe', 'natron', 'muskat', 'kümmel', 'kurkuma', 'mehl', 'zucker', 'puderzucker', 'speisestärke', 'chili'] },
  { id: 'snacks', name: 'Süßes & Snacks', kw: ['schokolade', 'chips', 'kekse', 'keks', 'gummibär', 'süßigkeit', 'nüsse', 'riegel', 'bonbon', 'popcorn', 'salzstangen', 'eiscreme', 'lakritz', 'erdnüsse', 'cracker'] },
  { id: 'getraenke', name: 'Getränke', kw: ['wasser', 'saft', 'cola', 'bier', 'wein', 'limo', 'sprudel', 'tee', 'kaffee', 'schorle', 'fanta', 'sprite', 'mate', 'spezi', 'energy', 'sekt', 'gin', 'wodka', 'prosecco', 'kakao'] },
  { id: 'tk', name: 'Tiefkühl', kw: ['tiefkühl', 'tk-', 'pizza', 'eis', 'pommes', 'fischstäbchen', 'gefrorene', 'rahmspinat'] },
  { id: 'drogerie', name: 'Drogerie & Haushalt', kw: ['zahnpasta', 'zahnbürste', 'shampoo', 'duschgel', 'seife', 'deo', 'toilettenpapier', 'klopapier', 'taschentücher', 'spülmittel', 'waschmittel', 'müllbeutel', 'müllsack', 'küchenrolle', 'tampons', 'spülmaschinentabs', 'wattepads', 'rasierer', 'batterien', 'glühbirne', 'schwamm', 'backpapier', 'alufolie', 'frischhaltefolie', 'kerze'] },
  { id: 'sonst', name: 'Sonstiges', kw: [] }
];

var has = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
var cloneCat = function (c) { return { id: c.id, name: c.name, kw: (c.kw || []).slice() }; };
var CATS = [], CAT_BY_ID = {}, CAT_INDEX = {};

// Kategorien der Gruppe übernehmen (aus guest_get), sonst die Werkseinstellungen
function setCats(cats) {
  CATS = (cats && cats.length ? cats : DEFAULT_CATS).map(cloneCat);
  CAT_BY_ID = {}; CAT_INDEX = {};
  CATS.forEach(function (c, i) { CAT_BY_ID[c.id] = c; CAT_INDEX[c.id] = i; });
}
setCats(null);

var normKey = function (n) { return n.toLowerCase().replace(/\s+/g, ' ').trim(); };
var fold = function (s) { return s.toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss'); };
var STEM_SPECIAL = { eier: 'ei' };
function stemWord(w) {
  if (has(STEM_SPECIAL, w)) return STEM_SPECIAL[w];
  if (w.length >= 5) { if (/en$/.test(w)) return w.slice(0, -2); if (/[ne]$/.test(w)) return w.slice(0, -1); }
  return w;
}
// Schlüssel zum Erkennen von Doppelten: Einzahl und Mehrzahl zählen gleich
var dupKey = function (n) { return fold(normKey(n)).split(/[\s\-]+/).map(stemWord).join(' '); };

// Stichwort-Erkennung wie in der App (siehe dort kwPattern/keywordGuess)
var kwStem = function (k) { return k.length >= 5 ? k.replace(/(en|n|e|s)$/, '') : k; };
var KW_SEP = '[\\s\\-/,]';
var reEsc = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
var KW_RE = {};
function kwPattern(k) {
  if (has(KW_RE, k)) return KW_RE[k];
  var starts = k.charAt(0) === '*', ends = k.length > 1 && k.charAt(k.length - 1) === '*', core = k.replace(/^\*|\*$/g, '');
  var p = null;
  if (core && starts && ends) p = { re: new RegExp(reEsc(core)), len: core.length };
  else if (core && starts) p = { re: new RegExp(reEsc(core) + '(?=' + KW_SEP + '|$)'), len: core.length };
  else if (core && ends) p = { re: new RegExp(KW_SEP + reEsc(core)), len: core.length };
  else if (core) { var s = kwStem(k); p = { re: new RegExp(KW_SEP + reEsc(s)), len: s.length }; }
  KW_RE[k] = p;
  return p;
}
function keywordGuess(name) {
  var n = ' ' + name.toLowerCase(), whole = normKey(name), best = null, bestScore = 0;
  CATS.forEach(function (c) {
    (c.kw || []).forEach(function (k) {
      var p = kwPattern(k);
      if (!p || !p.re.test(n)) return;
      var score = p.len;
      if (k === whole) score += 1000;
      else if (k.indexOf('*') >= 0) score += 100;
      if (score > bestScore) { best = c.id; bestScore = score; }
    });
  });
  return best || 'sonst';
}

// "2 Milch", "500g Mehl", "2 Flaschen Wasser" -> Menge und Name trennen
var WORD_UNITS = 'flaschen?|dosen?|becher|bund|kisten?|gläser|glas|tüten?|rollen?|pakete?|beutel|päckchen|tafeln?|stange|stangen|netz|schalen?';
function parseEntry(text) {
  var t = text.trim();
  var w = t.match(new RegExp('^(\\d+(?:[.,]\\d+)?)\\s*(' + WORD_UNITS + ')\\s+(.+)$', 'i'));
  if (w) return { qty: w[1] + ' ' + w[2], name: w[3].trim() };
  var m = t.match(/^(\d+(?:[.,]\d+)?\s?(?:x|×|g|kg|l|ml|stk|stück|pck|pack|packung|packungen)?)\s+(.+)$/i);
  return m ? { qty: m[1].replace(/\s+/g, ''), name: m[2].trim() } : { qty: '', name: t };
}

// Gesprochene Eingabe: „Ich brauche noch Milch, Brot und zwei Butter“ -> ["Milch", "Brot", "2 Butter"]
var NUM_WORDS = { zwei: 2, drei: 3, vier: 4, 'fünf': 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, 'zwölf': 12, 'fünfzehn': 15, zwanzig: 20, 'dreißig': 30, vierzig: 40, 'fünfzig': 50, hundert: 100, zweihundert: 200, dreihundert: 300, 'fünfhundert': 500 };
var HALF = /^(?:ein(?:e|en)?\s+halbe[snr]?|halbe[snr]?)\s+/i;
var LEAD_FILLER = /^(?:und|also|ähm|äh|dann|außerdem|ich\s+brauche|wir\s+brauchen|brauche|brauchen|bitte|noch|auch|mal|kauf(?:e|t|en)?|hol(?:e|t|en)?|wir\s+haben\s+(?:keine?n?|kein|nichts)|es\s+fehl(?:t|en))\b[,\s]*/i;
var TAIL_FILLER = /[,\s]*\b(?:bitte|noch|mehr|auch|mitbringen|kaufen|holen)$/i;
var SPOKEN_UNITS = [['kilogramm|kilo', 'kg'], ['gramm', 'g'], ['milliliter', 'ml'], ['liter', 'l'], ['packungen|packung', ' Pck'], ['stück', ' Stk']];
function spokenPart(p) {
  var s = p.trim().replace(/[.!?]+$/, '').trim(), i, t;
  for (i = 0; i < 4; i++) { t = s.replace(LEAD_FILLER, ''); if (t === s) break; s = t; }
  for (i = 0; i < 3; i++) { t = s.replace(TAIL_FILLER, ''); if (t === s) break; s = t; }
  var half = s.match(HALF);
  if (half) s = '0,5 ' + s.slice(half[0].length);
  s = s.replace(/^(?:anderthalb|eineinhalb)\s+/i, '1,5 ');
  s = s.replace(/^ein\s+paar\s+/i, '');
  var first = s.split(/\s+/)[0].toLowerCase();
  if (has(NUM_WORDS, first)) s = NUM_WORDS[first] + s.slice(first.length);
  else if (/^(?:ein|eine|einen|einem)$/.test(first)) {
    var rest = s.slice(first.length).trim();
    s = /^(?:kilo|kilogramm|gramm|liter|milliliter|packung|stück|flasche|dose|becher|bund|kiste|glas|tüte|rolle|paket|beutel|päckchen|tafel|netz|schale)\b/i.test(rest) ? '1 ' + rest : rest;
  }
  SPOKEN_UNITS.forEach(function (u) { s = s.replace(new RegExp('^(\\d+(?:[.,]\\d+)?)\\s*(?:' + u[0] + ')\\b', 'i'), '$1' + u[1]); });
  s = s.replace(/^0[.,]5kg\b/i, '500g').replace(/^0[.,]25kg\b/i, '250g');
  s = s.replace(/^(\d+)\s+x\s+/i, '$1x ');
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function splitSpoken(text) {
  return text.split(/[,;\n]|\s+(?:und|sowie|plus)\s+/i).map(spokenPart)
    .filter(function (x) { return x && !/^(?:und|noch|bitte)$/i.test(x); });
}

var uid = function () { return Math.random().toString(36).slice(2, 9); };
var ordOf = function (x) { return x.ord != null ? x.ord : (x.ts || 0); };
var byOrder = function (a, b) { return ordOf(a) - ordOf(b); };

module.exports = {
  setCats: setCats,
  catName: function (id) { return CAT_BY_ID[id] ? CAT_BY_ID[id].name : 'Sonstiges'; },
  catIndex: function (id) { return has(CAT_INDEX, id) ? CAT_INDEX[id] : 999; },
  hasCat: function (id) { return has(CAT_BY_ID, id); },
  dupKey: dupKey, keywordGuess: keywordGuess, parseEntry: parseEntry, splitSpoken: splitSpoken, uid: uid, byOrder: byOrder
};
