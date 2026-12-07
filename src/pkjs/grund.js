/* Hilfsfunktionen, übernommen aus der Einkaufsroute-App (js/grund.js), damit Diktiertes genauso eingetragen wird
   wie in der App und der Gast-Ansicht: Text zerlegen (splitSpoken), Menge trennen (parseEntry), Doppelte erkennen
   (dupKey), Kategorie aus Stichwörtern erraten (keywordGuess), Reihenfolge (byOrder).
   Bewusst in altem JavaScript (var, function, keine Pfeile), weil die Pebble-App am Handy nicht überall neueres kann.
   Bei Änderungen an js/grund.js der App hier nachziehen.
   Sprache: setLang('de'|'en') wie LANG in der App (Standard-Kategorien, gesprochene Eingabe, englische Mehrzahl). */

var LANG = 'de';
var DEFAULT_CATS_DE = [
  { id: 'obst', name: 'Obst & Gemüse', kw: ['äpfel', 'apfel', 'bananen', 'birnen', 'tomaten', 'gurke', 'paprika', 'zwiebeln', 'knoblauch', 'salat', 'eisberg', 'karotten', 'möhren', 'kartoffeln', 'zitronen', 'orangen', 'mandarinen', 'beere', 'erdbeer', 'himbeer', 'erdbeeren', 'himbeeren', 'heidelbeeren', 'trauben', 'brokkoli', 'blumenkohl', 'zucchini', 'spinat', 'pilze', 'champignons', 'avocados', 'lauch', 'kohl', 'ingwer', 'petersilie', 'schnittlauch', 'gemüse', 'obst', 'mango', 'ananas', 'melone', 'pfirsiche', 'radieschen', 'sellerie', 'aubergine', 'rucola', 'kürbis', 'süßkartoffeln', 'frühlingszwiebeln', 'limetten'] },
  { id: 'brot', name: 'Brot & Backwaren', kw: ['brot', 'brötchen', 'semmel', 'toast', 'baguette', 'croissant', 'kuchen', 'laugen', 'brezel', 'tortilla', 'wrap', 'knäckebrot', 'fladenbrot'] },
  { id: 'milch', name: 'Milch & Käse', kw: ['milch', 'hafermilch', 'sojamilch', 'mandelmilch', 'käse', 'joghurt', 'quark', 'butter', 'sahne', 'eier', 'mozzarella', 'parmesan', 'skyr', 'frischkäse', 'margarine', 'schmand', 'crème', 'creme fraiche', 'gouda', 'feta', 'halloumi', 'tofu', 'pudding', 'kefir'] },
  { id: 'fleisch', name: 'Fleisch & Fisch', kw: ['fleisch', 'hähnchen', 'huhn', 'hack', 'wurst', 'schinken', 'salami', 'speck', 'lachs', 'fisch', 'garnelen', 'steak', 'schnitzel', 'bratwurst', 'würstchen', 'gyros', 'pute', 'rind', 'schwein', 'aufschnitt'] },
  { id: 'konserven', name: 'Nudeln, Reis & Dosen', kw: ['nudeln', 'pasta', 'tortellini', 'gnocchi', 'lasagne', 'ravioli', 'spaghetti', 'penne', 'fusilli', 'reis', 'dose', 'tomatenmark', 'passierte', 'linsen', 'bohnen', 'kichererbsen', 'haferflocken', 'müsli', 'couscous', 'öl', 'olivenöl', 'essig', 'soße', 'sauce', 'ketchup', 'senf', 'mayo', 'thunfisch', 'mais', 'brühe', 'cornflakes', 'marmelade', 'honig', 'nutella', 'erdnussbutter', 'pesto', 'kokosmilch', 'suppe'] },
  { id: 'gewuerze', name: 'Backen & Gewürze', kw: ['salz', 'pfeffer', 'gewürz', 'zimt', 'curry', 'paprikapulver', 'oregano', 'backpulver', 'vanille', 'hefe', 'natron', 'muskat', 'kümmel', 'kurkuma', 'mehl', 'zucker', 'puderzucker', 'speisestärke', 'chili'] },
  { id: 'snacks', name: 'Süßes & Snacks', kw: ['schokolade', 'chips', 'kekse', 'keks', 'gummibär', 'süßigkeit', 'nüsse', 'riegel', 'bonbon', 'popcorn', 'salzstangen', 'eiscreme', 'lakritz', 'erdnüsse', 'cracker'] },
  { id: 'getraenke', name: 'Getränke', kw: ['wasser', 'saft', 'cola', 'bier', 'wein', 'limo', 'sprudel', 'tee', 'kaffee', 'schorle', 'fanta', 'sprite', 'mate', 'spezi', 'energy', 'sekt', 'gin', 'wodka', 'prosecco', 'kakao'] },
  { id: 'tk', name: 'Tiefkühl', kw: ['tiefkühl', 'tk-', 'pizza', 'eis', 'pommes', 'fischstäbchen', 'gefrorene', 'rahmspinat'] },
  { id: 'drogerie', name: 'Drogerie & Haushalt', kw: ['zahnpasta', 'zahnbürste', 'shampoo', 'duschgel', 'seife', 'deo', 'toilettenpapier', 'klopapier', 'taschentücher', 'spülmittel', 'waschmittel', 'müllbeutel', 'müllsack', 'küchenrolle', 'tampons', 'spülmaschinentabs', 'wattepads', 'rasierer', 'batterien', 'glühbirne', 'schwamm', 'backpapier', 'alufolie', 'frischhaltefolie', 'kerze'] },
  { id: 'tier', name: 'Tierbedarf', kw: ['katzenfutter', 'hundefutter', 'tierfutter', 'nassfutter', 'trockenfutter', 'katzenstreu', 'leckerli', 'kauknochen', '*futter'] },
  { id: 'sonst', name: 'Sonstiges', kw: [] }
];
// Englisch: Mehrzahl, wo man es so kauft („apples“); die Einzahl wird trotzdem erkannt (siehe kwStem).
var DEFAULT_CATS_EN = [
  { id: 'obst', name: 'Fruit & Vegetables', kw: ['apples', 'bananas', 'pears', 'tomatoes', 'cucumber', 'peppers', 'bell pepper', 'onions', 'garlic', 'lettuce', 'salad', 'carrots', 'potatoes', 'lemons', 'oranges', 'tangerines', 'berries', 'strawberries', 'raspberries', 'blueberries', 'grapes', 'broccoli', 'cauliflower', 'zucchini', 'spinach', 'mushrooms', 'avocados', 'leek', 'cabbage', 'ginger', 'parsley', 'chives', 'basil', 'herbs', 'vegetables', 'veggies', 'fruit', 'mango', 'pineapple', 'melon', 'watermelon', 'peaches', 'cherries', 'plums', 'kiwi', 'radishes', 'celery', 'eggplant', 'arugula', 'kale', 'pumpkin', 'butternut', 'sweet potatoes', 'spring onions', 'limes'] },
  { id: 'brot', name: 'Bread & Bakery', kw: ['bread', 'rolls', 'buns', 'toast', 'baguette', 'croissants', 'cake', 'pretzels', 'tortillas', 'wraps', 'crispbread', 'flatbread', 'bagels', 'muffins', 'pita', 'donuts'] },
  { id: 'milch', name: 'Dairy & Eggs', kw: ['milk', 'oat milk', 'soy milk', 'almond milk', 'cheese', 'yogurt', 'yoghurt', 'quark', 'butter', 'cream', 'eggs', 'mozzarella', 'parmesan', 'cheddar', 'skyr', 'cream cheese', 'cottage cheese', 'margarine', 'sour cream', 'crème fraîche', 'creme fraiche', 'gouda', 'feta', 'halloumi', 'tofu', 'pudding', 'kefir'] },
  { id: 'fleisch', name: 'Meat & Fish', kw: ['meat', 'chicken', 'ground beef', 'minced meat', 'mince', 'sausages', 'ham', 'salami', 'bacon', 'salmon', 'fish', 'shrimp', 'prawns', 'steak', 'schnitzel', 'bratwurst', 'hot dogs', 'turkey', 'beef', 'pork', 'lamb', 'cold cuts'] },
  { id: 'konserven', name: 'Pasta, Rice & Cans', kw: ['pasta', 'noodles', 'tortellini', 'gnocchi', 'lasagna', 'ravioli', 'spaghetti', 'penne', 'fusilli', 'rice', 'canned', 'tinned', 'tomato paste', 'tomato puree', 'passata', 'crushed tomatoes', 'lentils', 'beans', 'chickpeas', 'oats', 'oatmeal', 'muesli', 'granola', 'cereal', 'couscous', 'oil', 'olive oil', 'vinegar', 'sauce', 'ketchup', 'mustard', 'mayo', 'mayonnaise', 'tuna', 'corn', 'stock', 'broth', 'cornflakes', 'jam', 'honey', 'nutella', 'peanut butter', 'pesto', 'coconut milk', 'soup'] },
  { id: 'gewuerze', name: 'Baking & Spices', kw: ['salt', 'pepper', 'black pepper', 'spice', 'cinnamon', 'curry', 'paprika', 'oregano', 'baking powder', 'baking soda', 'vanilla', 'yeast', 'nutmeg', 'caraway', 'cumin', 'turmeric', 'flour', 'sugar', 'powdered sugar', 'icing sugar', 'cornstarch', 'chili', 'chilli'] },
  { id: 'snacks', name: 'Sweets & Snacks', kw: ['chocolate', 'chips', 'crisps', 'cookies', 'biscuits', 'gummy', 'candy', 'sweets', 'nuts', 'peanuts', 'granola bars', 'protein bars', 'popcorn', 'pretzel sticks', 'licorice', 'crackers'] },
  { id: 'getraenke', name: 'Drinks', kw: ['water', 'sparkling water', 'juice', 'cola', 'coke', 'beer', 'wine', 'lemonade', 'soda', 'tea', 'coffee', 'fanta', 'sprite', 'mate', 'energy drink', 'ginger ale', 'ginger beer', 'champagne', 'prosecco', 'gin', 'vodka', 'whisky', 'cocoa', 'hot chocolate', 'smoothie'] },
  { id: 'tk', name: 'Frozen', kw: ['frozen', 'pizza', 'ice cream', 'ice cubes', 'fries', 'fish fingers', 'fish sticks', 'popsicles'] },
  { id: 'drogerie', name: 'Household & Personal Care', kw: ['toothpaste', 'toothbrush', 'shampoo', 'conditioner', 'shower gel', 'body wash', 'soap', 'deodorant', 'toilet paper', 'tissues', 'dish soap', 'washing-up liquid', 'detergent', 'laundry', 'trash bags', 'garbage bags', 'bin bags', 'paper towels', 'kitchen roll', 'tampons', 'pads', 'diapers', 'dishwasher tabs', 'cotton pads', 'razor', 'shaving cream', 'sunscreen', 'hand cream', 'batteries', 'light bulb', 'sponge', 'baking paper', 'parchment paper', 'aluminum foil', 'tin foil', 'cling film', 'plastic wrap', 'candles'] },
  { id: 'tier', name: 'Pet Supplies', kw: ['cat food', 'dog food', 'pet food', 'wet food', 'dry food', 'cat litter', 'kitty litter', 'dog treats', 'cat treats', 'chew bones'] },
  { id: 'sonst', name: 'Other', kw: [] }
];
var defaultCats = function () { return LANG === 'en' ? DEFAULT_CATS_EN : DEFAULT_CATS_DE; };

var has = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
var cloneCat = function (c) { return { id: c.id, name: c.name, kw: (c.kw || []).slice() }; };
var CATS = [], CAT_BY_ID = {}, CAT_INDEX = {};

// Kategorien der Gruppe übernehmen (aus guest_get), sonst die Werkseinstellungen
function setCats(cats) {
  CATS = (cats && cats.length ? cats : defaultCats()).map(cloneCat);
  CAT_BY_ID = {}; CAT_INDEX = {};
  CATS.forEach(function (c, i) { CAT_BY_ID[c.id] = c; CAT_INDEX[c.id] = i; });
}
setCats(null);

var normKey = function (n) { return n.toLowerCase().replace(/\s+/g, ' ').trim(); };
var fold = function (s) { return s.toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss'); };
// Englisch (nur wenn die Sprache Englisch ist, damit sich für deutsche Listen nichts ändert): Apples = Apple, Berries = Berry
var STEM_SPECIAL = { eier: 'ei', eggs: 'egg' };
function stemWord(w) {
  if (has(STEM_SPECIAL, w)) return STEM_SPECIAL[w];
  if (LANG === 'en' && w.length >= 5 && /s$/.test(w) && !/ss$/.test(w)) w = w.slice(0, -1);
  if (w.length >= 5) {
    if (/en$/.test(w)) return w.slice(0, -2);
    if (/[ne]$/.test(w)) return w.slice(0, -1);
    if (LANG === 'en' && /y$/.test(w)) return w.slice(0, -1) + 'i';
  }
  return w;
}
// Schlüssel zum Erkennen von Doppelten: Einzahl und Mehrzahl zählen gleich
var dupKey = function (n) { return fold(normKey(n)).split(/[\s\-]+/).map(stemWord).join(' '); };

// Stichwort-Erkennung wie in der App (siehe dort kwPattern/keywordGuess)
var kwStem = function (k) { return k.length >= 5 ? k.replace(/(ies|oes|en|n|e|s)$/, '') : k; };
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
var WORD_UNITS = 'flaschen?|dosen?|becher|bund|kisten?|gläser|glas|tüten?|rollen?|pakete?|beutel|päckchen|tafeln?|stange|stangen|netz|schalen?|el|tl|prisen?'
  + '|bottles?|cans?|tins?|cups?|bunch|bunches|crates?|jars?|bags?|rolls?|boxes|box|bars?|cartons?|loaf|loaves|slices?|tbsp|tsp|pinch|pinches'; // englisch
function parseEntry(text) {
  var t = text.trim();
  var w = t.match(new RegExp('^(\\d+(?:[.,]\\d+)?)\\s*(' + WORD_UNITS + ')\\s+(.+)$', 'i'));
  if (w) return { qty: w[1] + ' ' + w[2], name: w[3].trim() };
  var m = t.match(/^(\d+(?:[.,]\d+)?\s?(?:x|×|g|kg|l|ml|stk|stück|pck|pack|packung|packungen|packs|pcs|pc|oz|lbs|lb)?)\s+(.+)$/i);
  return m ? { qty: m[1].replace(/\s+/g, ''), name: m[2].trim() } : { qty: '', name: t };
}

// Gesprochene Eingabe: „Ich brauche noch Milch, Brot und zwei Butter“ -> ["Milch", "Brot", "2 Butter"]
// Die Regeln je Sprache (SPEECH.de / SPEECH.en) sind eine Abschrift aus js/grund.js der App.
var UNIT_NUM = '^(\\d+(?:[.,]\\d+)?)\\s*';
var SPEECH = {
  de: {
    nums: { zwei: 2, drei: 3, vier: 4, 'fünf': 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, 'zwölf': 12, 'fünfzehn': 15, zwanzig: 20, 'dreißig': 30, vierzig: 40, 'fünfzig': 50, hundert: 100, zweihundert: 200, dreihundert: 300, 'fünfhundert': 500 },
    half: /^(?:ein(?:e|en)?\s+halbe[snr]?|halbe[snr]?)\s+/i, halfTo: '0,5 ',
    oneHalf: /^(?:anderthalb|eineinhalb)\s+/i, oneHalfTo: '1,5 ',
    few: /^ein\s+paar\s+/i, // „ein paar Äpfel“ -> „Äpfel“
    lead: /^(?:und|also|ähm|äh|dann|außerdem|ich\s+brauche|wir\s+brauchen|brauche|brauchen|bitte|noch|auch|mal|kauf(?:e|t|en)?|hol(?:e|t|en)?|wir\s+haben\s+(?:keine?n?|kein|nichts)|es\s+fehl(?:t|en))\b[,\s]*/i,
    tail: /[,\s]*\b(?:bitte|noch|mehr|auch|mitbringen|kaufen|holen)$/i,
    article: /^(?:ein|eine|einen|einem)$/,
    unitWord: /^(?:kilo|kilogramm|gramm|liter|milliliter|packung|stück|flasche|dose|becher|bund|kiste|glas|tüte|rolle|paket|beutel|päckchen|tafel|netz|schale|esslöffel|teelöffel|prise)\b/i,
    // Gesprochene Einheit nach einer Zahl -> Kurzform: „2 Kilo“ -> „2kg“, „3 Packungen“ -> „3 Pck“
    units: [['kilogramm|kilo', 'kg'], ['gramm', 'g'], ['milliliter', 'ml'], ['liter', 'l'], ['packungen|packung', ' Pck'], ['stück', ' Stk'], ['esslöffel', ' EL'], ['teelöffel', ' TL']],
    split: /[,;\n]|\s+(?:und|sowie|plus)\s+/i, drop: /^(?:und|noch|bitte)$/i
  },
  // Englisch: „I need milk, bread and two kilos of apples“ -> ["Milk", "Bread", "2kg apples"]
  en: {
    nums: { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, hundred: 100 },
    half: /^(?:half\s+an?|a\s+half|half)\s+/i, halfTo: '0.5 ',
    oneHalf: /^one\s+and\s+a\s+half\s+/i, oneHalfTo: '1.5 ', // steht meist schon als „1.5“ da (siehe splitSpoken)
    few: /^(?:a\s+couple\s+of|a\s+few)\s+/i, // „a few apples“ -> „apples“
    lead: /^(?:and|also|um+|uh+|then|plus|i\s+need|we\s+need|i\s+want|we\s+want|need|please|some|more|buy|get|grab|pick\s+up|add|we(?:['’]re|\s+are)\s+out\s+of|we\s+have\s+no|there(?:['’]s|\s+is)\s+no)\b[,\s]*/i,
    tail: /[,\s]*\b(?:please|too|as\s+well|also)$/i,
    article: /^(?:a|an|one)$/,
    unitWord: /^(?:kilo|kilogram|gram|liter|litre|milliliter|millilitre|pound|ounce|pack|packet|package|piece|bottle|can|tin|cup|bunch|crate|jar|bag|roll|box|bar|carton|loaf|dozen|tablespoons?|teaspoons?|pinch)\b/i,
    units: [['kilograms?|kilos?', 'kg'], ['grams?', 'g'], ['milliliters?|millilitres?', 'ml'], ['liters?|litres?', 'l'], ['pounds?', 'lb'], ['ounces?', 'oz'], ['packets?|packages?|packs?', ' pack'], ['pieces?', ' pcs'], ['tablespoons?', ' tbsp'], ['teaspoons?', ' tsp']],
    split: /[,;\n]|\s+(?:and|plus|as\s+well\s+as)\s+/i, drop: /^(?:and|also|please)$/i
  }
};
var speech = function () { return SPEECH[LANG] || SPEECH.de; };
function spokenPart(p) {
  var L = speech(), en = L === SPEECH.en;
  var s = p.trim().replace(/[.!?]+$/, '').trim(), i, t;
  for (i = 0; i < 4; i++) { t = s.replace(L.lead, ''); if (t === s) break; s = t; }
  for (i = 0; i < 3; i++) { t = s.replace(L.tail, ''); if (t === s) break; s = t; }
  var half = s.match(L.half);
  if (half) s = L.halfTo + s.slice(half[0].length);
  s = s.replace(L.oneHalf, L.oneHalfTo);
  s = s.replace(L.few, '');
  var first = s.split(/\s+/)[0].toLowerCase();
  if (has(L.nums, first)) s = L.nums[first] + s.slice(first.length);
  else if (L.article.test(first)) {
    var rest = s.slice(first.length).trim();
    s = L.unitWord.test(rest) ? '1 ' + rest : rest;
  }
  if (en) s = s.replace(/^(\d+)\s+dozen\s+(?:of\s+)?/i, function (m, n) { return n * 12 + ' '; });
  L.units.forEach(function (u) { s = s.replace(new RegExp(UNIT_NUM + '(?:' + u[0] + ')\\b', 'i'), '$1' + u[1]); });
  if (en) s = s.replace(/^(\d+(?:[.,]\d+)?\s?[a-z]*)\s+of\s+/i, '$1 ');
  s = s.replace(/^0[.,]5kg\b/i, '500g').replace(/^0[.,]25kg\b/i, '250g');
  s = s.replace(/^(\d+)\s+x\s+/i, '$1x ');
  if (en) {
    var name = parseEntry(s).name;
    if (name && s.slice(-name.length) === name) s = s.slice(0, s.length - name.length) + name.charAt(0).toUpperCase() + name.slice(1);
  }
  return s.charAt(0).toUpperCase() + s.slice(1);
}
// Diktiert ohne Komma („Bananen Äpfel Tomaten“): Ist jedes Wort für sich ein bekanntes Produkt, wird es aufgeteilt
// (wie splitWords in der App). Wortteile (STEMS) und Muster mit Stern zählen nicht als Produkt.
var STEMS = {};
['frozen', 'canned', 'tinned', 'vegetables', 'veggies', 'fruit', 'herbs', 'spice', 'candy', 'sweets', 'gummy', 'meat', 'erdbeer', 'himbeer', 'tk-', 'tiefkühl', 'gefrorene', 'passierte', 'gewürz', 'süßigkeit', 'gemüse', 'obst', 'beere', 'dose', 'crème', 'rind', 'schwein', 'laugen', 'gummibär'].forEach(function (k) { STEMS[k] = true; });
function productKeys() {
  var keys = {};
  CATS.forEach(function (c) {
    (c.kw || []).forEach(function (k) { if (!has(STEMS, k) && k.indexOf('*') < 0 && !/-$/.test(k)) keys[dupKey(k)] = true; });
  });
  return keys;
}
function splitWords(s) {
  var words = s.split(/\s+/);
  if (words.length < 2 || parseEntry(s).qty) return [s];
  var keys = productKeys();
  if (has(keys, dupKey(s))) return [s];
  for (var i = 0; i < words.length; i++) if (!has(keys, dupKey(words[i]))) return [s];
  return words.map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1); });
}
function splitSpoken(text) {
  var L = speech(), out = [];
  if (L === SPEECH.en) text = text.replace(/\bone\s+and\s+a\s+half\b/gi, '1.5');
  text.split(L.split).map(spokenPart).forEach(function (p) { out = out.concat(splitWords(p)); });
  return out.filter(function (x) { return x && !L.drop.test(x); });
}

var uid = function () { return Math.random().toString(36).slice(2, 9); };
var ordOf = function (x) { return x.ord != null ? x.ord : (x.ts || 0); };
var byOrder = function (a, b) { return ordOf(a) - ordOf(b); };

module.exports = {
  setCats: setCats,
  setLang: function (l) { LANG = l === 'en' ? 'en' : 'de'; setCats(null); },
  catName: function (id) { return CAT_BY_ID[id] ? CAT_BY_ID[id].name : (LANG === 'en' ? 'Other' : 'Sonstiges'); },
  catIndex: function (id) { return has(CAT_INDEX, id) ? CAT_INDEX[id] : 999; },
  hasCat: function (id) { return has(CAT_BY_ID, id); },
  dupKey: dupKey, keywordGuess: keywordGuess, parseEntry: parseEntry, splitSpoken: splitSpoken, uid: uid, byOrder: byOrder
};
