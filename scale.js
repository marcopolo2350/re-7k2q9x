/* Recipe amounts when the servings change: the one place that decides what every number in a recipe is.
   Pure functions, no page access, so the app and tools/test_scale.mjs run the same code. Load before app.js.
   The stored recipe is never changed: a scaled text is worked out each time from the original one.

   WHAT SCALES (ingredient lines, swaps and directions)
   - every amount of the food: weights, volumes, counts, both ends of a range, both sides of "or", "plus" and "divided",
     and a second way of writing the same amount ("8 tablespoons (113 g)", "250 g onion, 1/2 lb").
   WHAT STAYS
   - temperatures, times, lengths and pan sizes, percentages, flour types, shrimp sizes, "4 times";
   - the size of one package ("2 (14 oz) cans", "1 can milk, 390 g"), of one piece ("6 oz each", "4 x 175 g") and
     hyphenated sizes ("8-ounce ramekins"), rates ("1 tbsp per cup"), portions in directions ("2 tbsp of dough for each
     cookie") and sizes of dishes.
   - in directions also the amount for one piece, plate or pan ("1 tbsp cheese to center of each tortilla").
   A COUNT IN A DIRECTION ("whisk the 3 yolks") scales when it is certain that it is the amount of a listed ingredient, or a
   share of it that the same direction or another one completes; otherwise it is marked.
   THE GROCERY LIST takes its amounts from the same classified ingredient line (qty), the name without its amount (food) and
   sums them in the unit a shopper uses (total).
   WHAT IS MARKED
   - when the text does not say whether a number belongs to the whole recipe or to one piece ("2 cans, 28 ounces",
     "2 chickens, 3 lb", "divide into 8 balls"), it is left as written and followed by "(original recipe)".
   - one item with its weight ("1 chicken, about 4 lb") scales both and says "in total" when there is more than one.

   HOW A SCALED AMOUNT IS WRITTEN (only when the servings differ from the original)
   - cups, spoons, oz, lb: the nearest of 1/8 1/6 1/4 1/3 3/8 1/2 5/8 2/3 3/4 5/6 7/8, never more than 5% away; teaspoons
     also 1/16 and 3/16. When none is that close, or the amount is below 1/8 of the unit, the next smaller unit is used
     (cup > tbsp > tsp, lb > oz, quart > cup): 1/8 cup = 2 tbsp, 1/16 cup = 1 tbsp, 5/16 cup = 5 tbsp.
     Under one tablespoon only 1/2 stays in tablespoons. From 20 up: whole numbers.
   - counts (eggs, cloves, cans): wholes, halves, thirds and quarters first.
   - g and ml: whole numbers from 10 up, one decimal below, two below 1. kg and l: two decimals, or g and ml when that
     would lose more than 1%. Amounts written with decimals ("8.8 oz") stay decimal.
   - "1 lb 1 3/4 oz" is scaled as one weight and split again. */
"use strict";
const SCALE = (() => {
  const GL = { "½": 1 / 2, "⅓": 1 / 3, "⅔": 2 / 3, "¼": 1 / 4, "¾": 3 / 4, "⅛": 1 / 8, "⅜": 3 / 8, "⅝": 5 / 8, "⅞": 7 / 8, "⅙": 1 / 6, "⅚": 5 / 6, "⅕": .2, "⅖": .4, "⅗": .6, "⅘": .8 };
  const G = Object.keys(GL).join("");
  const N = `(?:\\d{1,3}(?:,\\d{3})+(?![\\d,])|\\d+-?\\s*[${G}]|\\d+\\s+\\d+[/⁄]\\d+|\\d+-[1-7][/⁄][2-8](?!\\d)|\\d+[/⁄]\\d+|\\d+\\.\\d+|\\d+|\\.\\d+|[${G}])`;
  function num(s) {
    s = String(s).trim().replace(/⁄/g, "/"); let m;
    if (GL[s] != null) return GL[s];
    if ((m = s.match(new RegExp(`^(\\d+)-?\\s*([${G}])$`)))) return +m[1] + GL[m[2]];
    if ((m = s.match(/^(\d+)[\s-]+(\d+)\/(\d+)$/))) return +m[1] + m[2] / m[3];
    if ((m = s.match(/^(\d+)\/(\d+)$/))) return m[1] / m[2];
    return parseFloat(s.replace(/,/g, ""));
  }
  /* ---------- units: canonical name, kind (v volume, w weight, c count, k package, n length, t temperature, h time, % ) ---------- */
  const U = [["fl oz", "v", "fluid\\s+ounces?|fl\\.?\\s*oz"], ["tbsp", "v", "tablespoonfuls?|tablespoons?|tbsps?|tbls?p?|tbs"], ["tsp", "v", "teaspoonfuls?|teaspoons?|tsps?"], ["cup", "v", "cupfuls?|cups?"], ["pint", "v", "pints?|pt"], ["quart", "v", "quarts?|qts?"], ["gallon", "v", "gallons?|gal"],
    ["ml", "v", "millilit(?:er|re)s?|mls?|cc"], ["cl", "v", "centilit(?:er|re)s?|cl"], ["dl", "v", "decilit(?:er|re)s?|dl"], ["l", "v", "lit(?:er|re)s?|l"],
    ["kg", "w", "kilograms?|kilos?|kgs?"], ["g", "w", "grams?|gr|gms?|g"], ["mg", "w", "mg"], ["oz", "w", "ounces?|ozs?"], ["lb", "w", "pounds?|lbs?"],
    ["in", "n", "inch(?:es)?|in(?=\\.|\\)|\\s*\\(|\\s+(?:thick|long|wide|cubes?|pieces?|slices?|in width|dice))|[\"”″]"], ["cm", "n", "centimet(?:er|re)s?|cms?"], ["mm", "n", "millimet(?:er|re)s?|mm"], ["m", "n", "met(?:er|re)s?|feet|foot|ft"],
    ["°", "t", "[°º]\\s*[CF]?|degrees?|[CF](?![a-z])"], ["min", "h", "min(?:ute)?s?|h(?:ou)?rs?|h|seconds?|secs?|days?|weeks?|months?|years?|nights?|times"], ["%", "%", "%|percent|per\\s?cent"],
    ["can", "k", "cans?|tins?"], ["package", "k", "packages?|packs?|pkgs?|pkts?"], ["packet", "k", "packets?|sachets?|envelopes?|pouch(?:es)?"], ["jar", "k", "jars?"], ["bag", "k", "bags?"], ["box", "k", "box(?:es)?|cartons?|containers?|tubs?"], ["bottle", "k", "bottles?"],
    ["clove", "c", "cloves?"], ["stick", "c", "sticks?"], ["egg", "c", "eggs?"], ["slice", "c", "slices?"], ["head", "c", "heads?"], ["bunch", "c", "bunch(?:es)?"], ["sprig", "c", "sprigs?"], ["stalk", "c", "stalks?|ribs?"], ["leaf", "c", "leaf|leaves"], ["drop", "c", "drops?"], ["pinch", "c", "pinch(?:es)?|dash(?:es)?"], ["handful", "c", "handfuls?"], ["sheet", "c", "sheets?"], ["fillet", "c", "fil(?:l)?ets?"], ["piece", "c", "pieces?|pcs?"], ["cube", "c", "cubes?(?=[^a-z]|$)"], ["knob", "c", "knobs?"]];
  const UA = U.map(([c, k, s]) => [c, k, new RegExp(`^(?:${s})$`, "i")]);
  const uCache = new Map();
  const unitOf = w => { const t = String(w).replace(/\s+/g, " ").trim(); if (t === "in" || t === "In") return U.find(x => x[0] === "in"); let r = uCache.get(t); if (r === undefined) { r = UA.find(x => x[2].test(t)) || null; if (r) r = [r[0], r[1]]; uCache.set(t, r); } return r; };
  const UW = U.map(x => x[2]).join("|");
  const ADJ = "(?:extra[- ]large|large|medium|small|jumbo|beaten|whole|more|additional|extra|heaping|heaped|level|rounded|scant|generous|big|packed|full|US|German|metric)";
  const TOK = new RegExp(`(${N})(?:(\\s*(?:-\\s+to\\b|-|–|—|\\bto\\b)\\s*)(?:about\\s+)?(${N}))?(?:(\\s*-\\s*|\\s*)((?:${ADJ}\\s+)?)(${UW})(?![a-zA-ZÀ-ɏ\\d]))?`, "gi");
  const WORDN = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 }, NWORD = Object.keys(WORDN);
  const BASE = { tsp: 1, tbsp: 3, "fl oz": 6, cup: 48, pint: 96, quart: 192, gallon: 768, ml: 1, cl: 10, dl: 100, l: 1000, g: 1, kg: 1000, oz: 1, lb: 16 };
  const DOWN = { cup: "tbsp", tbsp: "tsp", lb: "oz", quart: "cup", pint: "cup", gallon: "quart", kg: "g", l: "ml", dl: "ml", cl: "ml" };
  const isMetric = u => /^(ml|cl|dl|l|g|kg|mg)$/.test(u || "");
  const MM = { in: 25.4, cm: 10, mm: 1, m: 1000 };
  const grams = (x, u) => ({ g: 1, kg: 1000, oz: 28.35, lb: 453.6, ml: 1, cl: 10, dl: 100, l: 1000, "fl oz": 29.6 }[u] || 0) * x;

  /* ---------- writing a number ---------- */
  const F1 = [[0, ""], [1 / 4, "¼"], [1 / 3, "⅓"], [1 / 2, "½"], [2 / 3, "⅔"], [3 / 4, "¾"], [1, ""]];
  const F2 = [[0, ""], [1 / 8, "⅛"], [1 / 6, "⅙"], [1 / 4, "¼"], [1 / 3, "⅓"], [3 / 8, "⅜"], [1 / 2, "½"], [5 / 8, "⅝"], [2 / 3, "⅔"], [3 / 4, "¾"], [5 / 6, "⅚"], [7 / 8, "⅞"], [1, ""]];
  const F3 = [[0, ""], [1 / 16, "1/16"], [1 / 8, "⅛"], [1 / 6, "⅙"], [3 / 16, "3/16"], ...F2.slice(3)];
  const MAXERR = .05;
  function near(x, F) { const w = Math.floor(x + 1e-9), fr = x - w; let b = F[0], d = 9; for (const f of F) { const e = Math.abs(fr - f[0]); if (e < d - 1e-12) { d = e; b = f; } } const v = w + b[0]; return { v, err: x ? Math.abs(v - x) / x : 0, s: b[0] === 1 ? String(w + 1) : (w ? String(w) + (b[1] ? " " + b[1] : "") : b[1] || "0") }; }
  const trim = (x, d) => String(+x.toFixed(d));
  const deci = x => x >= 100 ? String(Math.round(x)) : x >= 10 ? trim(x, 1) : x >= .1 ? trim(x, 2) : String(+x.toPrecision(2));
  /* the text of x in unit u, or null when this unit cannot show it within 5% */
  function one(x, u, o) {
    if (o.dec) return deci(x);
    if (isMetric(u)) { if (u === "kg" || u === "l" || u === "dl") { const s = trim(x, 2); return x < 1 && Math.abs(+s - x) / x > .01 ? null : s; } return x >= 10 ? String(Math.round(x)) : trim(x, x < 1 ? 2 : 1); }
    if (x >= 20) return String(Math.round(x));
    const measure = BASE[u] != null;
    if (!measure) { const a = near(x, F1); if (a.v > 0 && a.err <= MAXERR) return a.s; }
    if (u === "cup" && x < .155 || u === "tbsp" && x < .98 && Math.abs(x - .5) > .02 || u === "lb" && x < .24 || u === "quart" && x < .24 || u === "pint" && x < .24 || u === "gallon" && x < .24) return null;
    const b = near(x, u === "tsp" ? F3 : F2);
    if (u === "lb" && x < 1 && !/^[¼⅓½⅔¾]$/.test(b.s)) return null;
    return b.v > 0 && b.err <= MAXERR ? b.s : null;
  }
  /* amount [and top of a range] in the original unit -> {a, b, u}: the texts and the unit they are in */
  function amount(x, y, u, o = {}) {
    let c = u || "";
    for (;;) {
      const k = c === (u || "") ? 1 : BASE[u] / BASE[c], a = one(x * k, c, o), b = y == null ? "" : one(y * k, c, o);
      if (a != null && b != null) return { a, b, u: c, x: x * k, y: y == null ? null : y * k };
      if (!o.keepUnit && DOWN[c]) { c = DOWN[c]; continue; }
      const z = v => { if (v < 1e-9) return "0"; const s = one(v, c, o); if (s != null) return s; const t = near(v, F2); return t.v > 0 && t.err <= MAXERR ? t.s : v < .1 ? "1/" + Math.round(1 / v) : deci(v); };
      const kk = c === (u || "") ? 1 : BASE[u] / BASE[c];
      return { a: z(x * kk), b: y == null ? "" : z(y * kk), u: c, x: x * kk, y: y == null ? null : y * kk };
    }
  }
  /* unit words */
  const SHORT = /^(cms?|mms?|in|tbsp|tsp|oz|lb|g|kg|ml|cl|dl|l|pt|qt|gal|cc|gr|mg|pc|pcs|pkg|fl\.?\s*oz|tbs|tbl)$/i;
  const LONG = { tbsp: "tablespoon", tsp: "teaspoon", oz: "ounce", g: "gram", ml: "milliliter", cup: "cup", quart: "quart" };
  function plural(w, many) {
    if (SHORT.test(w)) return w;
    if (/^(tbsps|tsps|lbs|ozs|kgs|mls|cms|qts|pkgs|pkts|gms)$/i.test(w)) return many ? w : w.slice(0, -1);
    if (/(?:tomato|potato)e?s?$/i.test(w)) return w.replace(/e?s?$/i, many ? "es" : "");
    if (/leaves$/i.test(w) && !many) return w.slice(0, -6) + "leaf";
    if (/berries$/i.test(w) && !many) return w.slice(0, -3) + "y";
    if (/^(leaf|leaves)$/i.test(w)) return w[0] + (many ? "eaves" : "eaf");
    const cap = /^[A-Z]+$/.test(w) && w.length > 1, b = /(ch|x|sh|ss)es$/i.test(w) ? w.slice(0, -2) : /s$/i.test(w) && !/ss$/i.test(w) ? w.slice(0, -1) : w;
    return many ? b + (/(ch|x|sh|ss)$/i.test(b) ? cap ? "ES" : "es" : cap ? "S" : "s") : b;
  }
  function unitText(word, from, to, x) {
    const many = x > 1.01;
    if (from === to) return plural(word, many);
    return SHORT.test(word) || from === "cup" || from === "lb" && /^lbs?$/i.test(word) || !LONG[to] || isMetric(to) && SHORT.test(word) ? (to === "cup" || to === "quart" ? plural(to, many) : to) : plural(LONG[to], many);
  }

  /* ---------- finding the numbers ---------- */
  const isLen = t => t.k === "n" || t.k === "t" || t.k === "h" || t.k === "%";
  const FRAC = /^(\d+)[\/⁄](\d+)$/;
  function mk(s, raw, as, sep, bs, sp, adj, uw, rest) {
    const nu = uw ? unitOf(uw) : null, t = { s, e: s + raw.length, raw, as, bs: bs || "", sep: bs ? sep : "", a: num(as), b: bs ? num(bs) : null, sp: sp || "", adj: adj || "", uw: uw || "", u: nu ? nu[0] : "", k: nu ? nu[1] : "" };
    if (t.u === "egg" && /^\s+(?:yolk|white|wash|noodle|roll)/i.test(rest || "")) { t.fix = true; const y = /^(\s+)(yolk|white)\b/i.exec(rest); if (y) t.pl = [t.e + y[1].length, t.e + y[0].length]; }
    t.hy = !!uw && /-/.test(t.sp); t.ne = t.e - (uw || "").length - t.adj.length - t.sp.length;
    for (const x of [as, t.bs]) { const m = FRAC.exec(x); if (m && !(+m[1] < +m[2] && (+m[2] <= 16 || +m[1] === 1))) t.odd = true; }
    return t;
  }
  function tokens(T, headLen) {
    const out = [];
    const push = (src, base) => {
      const rx = new RegExp(TOK.source, "gi"); let m;
      while ((m = rx.exec(src))) {
        const [raw, as, sep, bs, sp, adj, uw] = m, s = base + m.index, B = T.slice(0, s), pc = B.slice(-1);
        if (/[A-Za-zÀ-ɏ]/.test(pc) && !/(?:^|[\s\d(])x$/i.test(B)) continue; /* B12, H2O */
        if (/\d\s*[\/⁄.]\s*$/.test(B)) { const p = out[out.length - 1]; if (p && !p.k) p.odd = true; continue; } /* "1 /4 tsp": garbled in the source, never read as 4 tsp */
        if (/\d,$/.test(B) && /^\d{3}(?!\d)/.test(raw)) continue;
        /* "2 - 14 oz cans" is a count and a size, not a range */
        if (bs && uw && num(bs) >= 4 * num(as) && num(bs) >= 5 && new RegExp("^\\.?\\s*" + CONT + "\\b", "i").test(T.slice(s + raw.length))) { out.push(mk(s, as, as)); const o = raw.lastIndexOf(bs); out.push(mk(s + o, raw.slice(o), bs, "", "", sp, adj, uw)); continue; }
        out.push(mk(s, raw, as, sep, bs, sp, adj, uw, T.slice(s + raw.length)));
      }
    };
    if (headLen) { push(T.slice(0, headLen), 0); push(T.slice(headLen), headLen); } else push(T, 0);
    /* "1 lb 1¾ oz": one weight */
    for (let i = 0; i + 1 < out.length; i++) { const p = out[i], q = out[i + 1]; if ((p.u === "lb" && q.u === "oz" && q.a < 16 || p.u === "kg" && q.u === "g" && q.a < 1000) && !p.hy && p.b == null && q.b == null && /^\.?\s*(?:and\s+)?$/.test(T.slice(p.e, q.s))) { p.sub = { a: q.a, u: q.u, as: q.as, uw: q.uw, sp: q.sp, s: q.s }; p.e = q.e; p.raw = T.slice(p.s, p.e); out.splice(i + 1, 1); } }
    return out;
  }
  /* amounts written as words: "Two 8-ounce packages", "juice of half a lemon", "add two tablespoons" */
  const W1 = "(half\\s+an?|half|" + NWORD.join("|") + ")", wval = w => /^half/i.test(w) ? .5 : /^an?$/i.test(w) ? 1 : WORDN[w.toLowerCase()];
  function words(T, tk, rx) {
    let m; rx.lastIndex = 0;
    while ((m = rx.exec(T))) { const s = m.index + m[1].length, e = s + m[2].length; if (tk.some(t => t.s < e && t.e > s)) continue; const t = { s, e, ne: e, raw: m[2], as: m[2], bs: "", sep: "", a: wval(m[2]), b: null, sp: "", adj: "", uw: "", u: "", k: "", word: true }; const n = m[3] && unitOf(m[3]); if (n) { t.u = n[0]; t.k = n[1]; t.uw = m[3]; const o = T.indexOf(m[3], e); t.us = o; } tk.push(t); rx.lastIndex = e; }
    tk.sort((p, q) => p.s - q.s);
  }
  const CONT = "(?:cans?|tins?|jars?|packages?|pkgs?|packs?|pkts?|packets?|bags?|box(?:es)?|cartons?|bottles?|containers?|tubs?|envelopes?|sachets?|pouch(?:es)?)";
  const CONT_RX = new RegExp(`\\b${CONT}\\b`, "i");
  const EACH_AFTER = /^\)?\s*(?:\([^)]*\)\s*)?(?:in\s+weight\s+)?(?:each|apiece|a\s?piece|ea)\b\.?(?!\s+(?:of\s+)?(?!about|and|or|with|when|total|if|on|plus)[a-z])/i;
  const WHOLE_ANIMAL = /\b(chickens?|hens?|ducks?|turkeys?|goose|geese|rabbits?|fish(?:es)?|trouts?|bass|bream|snappers?|mackerels?|lobsters?|crabs?|pigeons?|quails?|pheasants?|squabs?|dorades?|branzinos?|racks?|roasts?|legs? of lamb)\b/i;
  const PIECES = "(?:pieces?|chunks?|wedges?|slices?|strips?|cubes?|parts?|portions?|cutlets?|halves|quarters|sections?|rounds?|segments?|steaks?|patties|balls?|servings?|squares?|lengths?|sticks?|fil(?:l)?ets?|medallions?|escalopes?|logs?|batches|equal|even|large|thick|thin|small|bite)";

  /* ---------- what each number in an ingredient line is ---------- */
  /* L: {T, item0, note0, q, hasQ, headEnd}: the whole line as shown at the original servings */
  function classify(L) {
    const T = L.T, tk = L.tk, head = tk[0] && L.headAt != null && tk[0].s <= L.headAt ? tk[0] : null;
    const itemTxt = T.slice(L.item0), amtTxt = T.slice(0, L.item0);
    L.head = head;
    let cont = false, q = null;
    if (head) {
      q = head.a; head.c = "scale";
      const lead = T.slice(head.ne, L.note0);
      if (head.k === "k") cont = true;
      else if (!head.k || head.k === "c" && !/^(stick|clove|egg)$/.test(head.u)) cont = new RegExp(`^\\s*(?:(?:about|small|large|medium|regular|standard)\\s+)*(?:\\([^)]*\\)\\s*)?(?:[\\d.,/½¼¾⅓⅔ -]+(?:oz|ounces?|g|grams?|ml|lb|pounds?)\\.?\\s*)?(?:[a-z'-]+\\s+){0,4}?${CONT}\\b`, "i").test(lead) && !/\btea ?bags?\b/i.test(lead);
      if (/^\s*%/.test(T.slice(head.ne)) || head.k === "%") head.c = "keep";
      if (head.k === "t" || head.k === "h") head.c = head.k === "h" && /^times/i.test(head.uw) ? "keep" : head.k === "t" && /^[CF]$/.test(head.uw) ? "scale" : "keep";
      if (head.k === "n") { head.c = /\b(piece|knob|ginger|cinnamon|stick|turmeric|galangal|lemongrass|peel|strip|vanilla|chorizo|cucumber|daikon|leek|horseradish|zest|kombu|kelp|root|baguette|bread|loaf)\b/i.test(itemTxt) ? "scale" : "mark"; }
      if (head.hy && head.k !== "n" && new RegExp("^\\s*" + CONT, "i").test(T.slice(head.e))) head.c = "mark";
      /* "2 day-old rolls", "4 cube steaks", "2 filet mignon", "1 rib-eye steak", "1 pinch(es)": a count, and the word is part of the name */
      if (head.k === "h" && /^day/i.test(head.uw) && /^\s*-?old\b/i.test(T.slice(head.e))) { head.c = "scale"; head.fix = true; }
      if (head.u === "cube" && /^\s*steaks?\b/i.test(T.slice(head.e)) || head.u === "fillet" && /^\s*mignons?\b/i.test(T.slice(head.e)) || head.u === "stalk" && /^-?\s?eyes?\b/i.test(T.slice(head.e)) || /^\((?:es|s)\)/i.test(T.slice(head.e))) head.fix = true;
      /* "2 chops per person": right for any number of people */
      if (/\bper (?:person|serving|portion|head|guest)\b/i.test(T.slice(head.e)) && !/\d[^,;)]*\bper (?:person|serving|portion|head|guest)\b/i.test(T.slice(head.e))) { head.c = "keep"; L.per = true; }
      /* "2 tbsp per liter of water": a rate */
      else if (/^[^,;()\d]{0,20}\bper (?:\d+\s*)?(?:lit(?:er|re)|l|cup|quart|gallon|pound|lb|kilo|kg|g|pint|glass|slice|egg|bun|burger|tortilla|loaf|plate|artichoke|chill?i)\b/i.test(T.slice(head.e))) { head.c = "keep"; L.rate = true; }
    }
    for (const t of tk) if (!t.uw && t.b == null) { const m = new RegExp(`^\\s*(?:\\([^)]*\\)\\s*)?(?:(?:small|large|medium|regular|milk|about|(?:[\\d.\\/${G}]+\\s*-?\\s*(?:oz|ounces?|g|grams?|ml|lb|fl oz)))\\s+){0,2}(${CONT}|block|brick|lemon|lime|orange|onion|shallot)\\b(?!\\s*-)`, "i").exec(T.slice(t.e)); if (m) t.pl = [t.e + m[0].length - m[1].length, t.e + m[0].length]; }
    const link = (a, b) => /^\.?\s*(?:\/|=|or|~|≈|,|\(|-|–|to|\+)?\s*(?:about|approx\.?|ca\.?|or|~)?\s*$/i.test(T.slice(a.e, b.s));
    const count = head && (!head.k || head.k === "c" || head.k === "k");
    for (const t of tk) {
      if (t === head) continue;
      const A = T.slice(t.e), B = T.slice(0, t.s), C = clause(T, t.s, t.e), inHead = t.s < L.item0;
      t.c = "scale";
      if (L.per || L.rate) { t.c = "keep"; continue; }
      if (t.word) { if (/^[^,;.]*\bat a time\b/i.test(A)) t.c = "keep"; else if (/\bto an?\s*$/i.test(B)) t.c = "mark"; continue; }
      { const g = garbled(T, t); if (g) { t.c = "mark"; t.me = g; continue; } }
      if (t.odd) { t.c = !t.k || t.a > 1 ? "keep" : "mark"; if (!t.k && t.as.length < 3) t.c = "mark"; continue; }
      /* "2 inches (5 cm) ginger": the length is the amount, both ways of writing it */
      if (head && head.k === "n" && head.c === "scale" && t.k === "n" && /^\)?\s*(?:-?\s*[a-z]+\s*)?[(\/,=]\s*(?:about\s+)?$/i.test(T.slice(head.e, t.s)) && Math.abs(t.a * MM[t.u] / (head.a * MM[head.u]) - 1) < .3) continue;
      if (isLen(t) || /^\s*%/.test(A)) { t.c = "keep"; continue; }
      if (/^\s*[x×]\s*[\d½¼¾]/i.test(A) && !t.k) { const nx = tk[tk.indexOf(t) + 1]; if (nx && !(nx.k === "v" || nx.k === "w")) { t.c = "keep"; continue; } }
      if (/(?:^|[\s\d])[x×]\s*$/i.test(B)) { t.c = "keep"; t.why = "x"; continue; }
      if (/(?:\btypes?|\bno\.?|#|\bsizes?|\bgrade|\bcure|\bnumber|\bstage|\bfrom age)\s*$/i.test(B) || /\btypes?\s+\d[\d\s,\/]*(?:or|\/|,|and)\s*$/i.test(B) || /^\s*(?:serving size|-?count\b|ct\b|years?|°|-?proof|kcal|calories|-?bone|-?ply|-?grain|-?layer|-?day|-?hole|-?rib)/i.test(A)) { t.c = "keep"; continue; }
      if (/^\s*(?:-|\s)?(?:to\s+\d+\s+)?times\b/i.test(A)) { t.c = "keep"; continue; }
      const measure = t.k === "v" || t.k === "w", headM = head && (head.k === "v" || head.k === "w");
      if (/^(?:th|ths|st|nd|rd)\b/.test(A) || /^\s*:\s?\d/.test(A) || /(?<![A-Za-z\d])\d+\s?:\s?$/.test(B) || /(?:\boption|\bstep|\bsteps|\bmethod|\bchapter|\bpart|source (?:says|reads|gives|text)[^,;]*|["'“‘]\s*)\s*$/i.test(B) || cont && /\bcontains (?:about )?$/i.test(B) || !t.k && nextLen(T, tk, t)) { t.c = "keep"; continue; }
      /* "1 metric tablespoon (15 ml)": the same amount twice */
      { const m = measure && head && head.c === "scale" && !head.k && /^(\s*metric\s+)((?:table|tea)spoons?|cups?)\s*\(\s*$/i.exec(T.slice(head.e, t.s)); if (m) { const p = [head.e + m[1].length, head.e + m[1].length + m[2].length]; if (/s$/i.test(m[2])) head.sg = p; else head.pl = p; continue; } }
      /* what another source uses: "WebTeb 1/4 cup", "the method text says 1 cup" */
      { const m = measure && t !== head && /(?:^|[,;(])\s*((?:the )?(?:[a-z\d]+ ){0,2}(?:text|version|WebTeb|Mawdoo3|Al Ain|Vetogate)\b\s*(?:uses|says|has|:)?)(.*)$/i.exec(B.slice(Math.max(B.lastIndexOf(","), B.lastIndexOf("("), 0))); if (m && (!m[2].trim() || /(?:uses|says)$/i.test(m[1]) && /\+\s*$/.test(m[2]))) { t.c = "mark"; t.why = "source"; continue; } }
      if (/\b(?:version (?:uses|has|calls for)|(?:cube|packet|package|can|cup|stick|sachet) (?:is|weighs|holds)(?: about)?|(?:German|metric|US|Australian|European|Japanese) (?:cup|packet|tablespoon|stick)s?,?\s*\(?\s*(?:for|about|of|=)?\s*)\s*$/i.test(B) && !(head && isMeas(head) && /^\s*\(\s*$/.test(T.slice(head.e, t.s))) && !/\d\s+(?:German|metric|US) cups?,?[^,]*$/.test(B)) { t.c = "keep"; t.why = "size"; continue; }
      if (measure && (/^\s*(?:[a-z]+\s+){0,2}for\s+(?:every\s+)?[\d½¼¾]+\s*(?:lbs?|pounds?|kg|g|cups?|l|ml)\b/i.test(A) || /\d[^,;]*\bfor\s+$/i.test(B))) { t.c = "keep"; t.why = "rate"; continue; }
      /* a rate: "1 tbsp per cup", "for each", "one per person" */
      if (/^[^,;()]*\b(?:per|for (?:each|every)|to (?:each|every))\b/i.test(A) && !/^[^,;()]*\bper\s+(?:package|packet|can|the|your|instructions|taste|recipe|directions)\b/i.test(A) || /\b(?:per|every|each)\s+(?:about\s+)?$/i.test(B)) { t.c = "keep"; t.why = "rate"; continue; }
      if (/^\s*(?:flour|g\b)?[^,;()]*\bfor\s+\d/i.test(A) && /\bservings?\b/i.test(C)) { t.c = "mark"; continue; }
      if (measure) {
        const pv = tk[tk.indexOf(t) - 1], gap = pv ? T.slice(pv.e, t.s) : "";
        /* "2 sticks plus 2 tablespoons", "1 jar (11 oz) plus 2 tbsp": more of it, so it scales as well */
        if (pv && (pv === head || /^[^(]*\)/.test(gap)) && /(?:\bplus|\+)\s+(?:about\s+|another\s+)?$/i.test(gap)) { t.why = "plus"; continue; }
        /* "1 can chickpeas, or 400 g dried": instead of all of it, never the size of one can */
        if (pv && /(?:^|[\s,(])or\s+(?:about\s+|around\s+|roughly\s+|~\s*)?$/i.test(gap) && !(isMeas(pv) && link(pv, t)) && !t.hy && !EACH_AFTER.test(A) && !new RegExp(`^\\)?\\s*${CONT}\\b`, "i").test(A)) { t.why = "alt"; continue; }
        /* packets of yeast, gelatin, baking powder...: the weight of one is known, so the text can only mean all of them */
        { let pk = head && packet(itemTxt, head, t); if (pk === "scale" && t.k === "v" && Math.abs(q - 1) < .01 && tk.some(z => z !== t && z.k === "w")) pk = "keep"; if (pk) { t.c = pk; t.why = "pack"; if (pk === "scale") { t.tot = true; if (Math.abs(q - 1) < .01) t.one = true; } continue; } }
        if (EACH_AFTER.test(A)) { t.c = "keep"; t.why = "each"; continue; }
        if (/\bso (?:about\s+)?$/i.test(B)) { t.tot = true; continue; }
        if (t.hy && !/^\s*total\b/i.test(A)) { if (headM && /^\s*(?:[,;)]|$)/.test(A)) continue; t.c = head ? "keep" : "mark"; t.why = "size"; continue; }
        /* "a 14 oz can", "(400 g) tin" */
        if (new RegExp(`^\\)?\\s*(?:each\\s+)?(?:size\\s+)?${CONT}\\b`, "i").test(A) && !new RegExp(`^\\)\\s*${CONT}`, "i").test(A) || new RegExp(`^[^)(]{0,25}\\)\\s*(?:[a-z]+\\s+)?${CONT}\\b`, "i").test(A) && /\([^)]*$/.test(B)) { t.c = "keep"; t.why = "size"; continue; }
        /* "in a 680 g jar (425 g drained)", "or 1 can (15 oz)" */
        if (new RegExp(`\\ba\\s+[\\d.]+\\s?-?(?:oz|ounce|g|ml)\\s+${CONT}\\s*\\($`, "i").test(B)) { t.c = "keep"; t.why = "size"; continue; }
        const own = new RegExp(`(?:^|[\\s(])(${N}|a|one|two|half an?)\\s+(?:small |large |medium )?${CONT}\\s*(\\(|,)?\\s*(?:about\\s+|of\\s+|~)?$`, "i").exec(B);
        if (own && !(head && own.index + own[0].indexOf(own[1]) === head.s) && !(headM && own[2] === ",")) { t.c = /^(?:a|one|1|half an?|½)$/i.test(own[1]) ? "keep" : packSize(t); t.why = "size"; continue; }
        const total = /^\s*(?:\)|\([^)]*\))?\s*(?:in\s+)?(?:total|altogether|combined|drained weight total)\b/i.test(A) || /\btotal(?:ing| of|:)?\s*(?:about\s+)?$/i.test(B) || new RegExp("^[^,;]{0,20}\\btotal\\b", "i").test(A);
        if (total) { t.tot = true; continue; }
        if (count && cont || new RegExp(`[\\d${G}]\\s?-?\\s?(?:oz|ounces?|g|grams?|ml|lbs?)\\s+${CONT}\\s*\\($`, "i").test(B)) {
          if (new RegExp(`[\\d${G}]\\s*-?\\s?(?:oz|ounces?|g|grams?|ml|lbs?|pounds?)\\.?\\s+${CONT}\\b[^,;]*$`, "i").test(B)) { continue; } /* "2 8-ounce packages (454 g)": the size is known, the bracket is the total */
          if (q <= 1.001 && q > .99) { t.c = "keep"; t.why = "pack"; continue; }
          if (/(?<!\d\s*)\beach\b/i.test(C)) { t.c = "keep"; continue; }
          t.c = packSize(t, q); t.why = "pack"; continue;
        }
        if (count && t.s >= L.item0 || count && !cont && t.s > head.e) {
          if (/\beach\b/i.test(C) && !/\beach\s+[a-z]/i.test(C)) { t.c = "keep"; continue; }
          if (head.u === "stick") { const bw = z => z.u === "tbsp" ? z.a * 14.2 : z.u === "cup" ? z.a * 227 : grams(z.a, z.u), w = bw(t), all = 113.5 * q + tk.filter(z => z.why === "plus" && z.s < t.s).reduce((n, z) => n + bw(z), 0); t.c = Math.abs(w / all - 1) < .16 ? "scale" : Math.abs(w / 113.5 - 1) < .12 ? "keep" : "mark"; continue; }
          if (q < .99 && (t.k === "w")) { t.c = "mark"; continue; }
          if (q <= 1.001) { t.one = !/\b(?:replacing|instead of|in place of)\s*$/i.test(B); continue; }
          if (t.k === "w" && WHOLE_ANIMAL.test(itemTxt.slice(0, L.note0 - L.item0)) && !/\b(broth|stock|breasts?|thighs?|wings?|fillets?|legs?|livers?|drumsticks?|cubes?|pieces?)\b/i.test(itemTxt)) { t.c = "mark"; continue; }
        }
        continue;
      }
      /* how many pieces it is cut into */
      if (!t.k && /^\s*and\s+$/i.test(T.slice(L.pcs || t.s, t.s)) && new RegExp(`^\\s*(?:[a-z-]+\\s+){0,2}?${PIECES}\\b`, "i").test(A)) { t.c = "keep"; continue; } /* "cut into 2 equal pieces and 1 smaller piece" */
      if (new RegExp(`\\b(?:in|into|to make|makes?|yields?|giving)\\s+(?:about\\s+|approx(?:imately|\\.)?\\s+|roughly\\s+)?$`, "i").test(B) && (new RegExp(`^\\s*(?:-|–|or|to)?\\s*(?:[a-z-]+\\s+){0,3}${PIECES}\\b`, "i").test(A) || /^(slice|piece|cube|stick|fillet|leaf|sheet)$/.test(t.u) || /\b(?:cut|sliced|halved|broken|split|chopped|torn|jointed)\b[^,;]*$/i.test(B))) {
        const n = new RegExp(`^\\s*(?:(?:[a-z-]+|\\d+-inch)\\s+){0,3}?${PIECES}\\b(?:\\s+${PIECES}\\b)*`, "i").exec(A); if (n) L.pcs = t.me = t.e + n[0].length;
        t.c = head && !head.k && Math.abs(q - 1) < .01 || /\beach\b/i.test(C) ? "keep" : "mark"; continue;
      }
    }
    /* numbers in one bracket or joined by "/" are the same thing written twice */
    const meas = t => t.k === "v" || t.k === "w";
    const g = [];
    tk.forEach((t, i) => { if (t === head || !meas(t) || t.tot) return; const p = tk[i - 1]; if (p && p !== head && meas(p) && !p.tot && (link(p, t) || sameBracket(T, p.e, t.s))) g[g.length - 1].push(t); else g.push([t]); });
    for (const L2 of g) { if (L2.length < 2) continue; if (L2[0].why === "alt") { L2.forEach(t => { t.c = "scale"; t.one = false; }); continue; } const w = L2.find(t => t.why === "each" || t.why === "size" || t.why === "pack" || t.why === "x"); if (w) L2.forEach(t => { t.c = w.c; }); else if (L2.some(t => t.c === "mark")) L2.forEach(t => { t.c = "mark"; }); L2.forEach((t, i) => { if (i < L2.length - 1) { t.one = false; if (t.c === "mark") t.nomark = true; } }); }
    /* the same weight as a size already kept: "4 (170 g) fillets, 6-ounce" */
    for (const t of tk) if (t !== head && t.c === "scale" && t.k === "w" && !t.tot && !t.word && !(head && meas(head)) && tk.some(k => k !== t && k.c === "keep" && k.k === "w" && (k.why === "size" || k.why === "each") && Math.abs(grams(k.a, k.u) / grams(t.a, t.u) - 1) < .06)) t.c = "keep";
    return L;
  }
  /* "2 cans, 15 oz": the usual sizes of one can or packet are recognised; anything else may be the total, so it is marked */
  const packSize = (t, q) => { const w = grams(t.a, t.u); return w && (w >= 368 && w <= 470 || w <= 156 && !(q < .99)) ? "keep" : "mark"; };
  /* what one packet weighs or measures: [kind, from, to] in g or tsp */
  const PACKET = [[/\byeast\b/i, 5.5, 8.5, 1.9, 2.6], [/\bgelatin/i, 6, 8.5, 1.9, 2.6], [/\bbaking powder\b/i, 9, 21, 0, 0], [/\bvanilla sugar\b/i, 7, 10.5, 0, 0], [/\bcustard powder\b/i, 35, 48, 0, 0], [/\bstabili[sz]er\b/i, 7, 12.5, 0, 0]];
  function packet(item, head, t) {
    const p = PACKET.find(x => x[0].test(item)); if (!p) return null; const q = head.a, per = /^(?:packet|package)$/.test(head.u) || !head.k && /^\s*(?:packets?|sachets?|envelopes?|packages?)\b/i.test(item), cube = head.u === "cube" && /yeast/i.test(item);
    if (!per && !cube || cube && Math.abs(q - 1) < .01) return null;
    const tsp = t.u === "tsp" ? t.a : t.u === "tbsp" ? t.a * 3 : 0, w = grams(t.a, t.u), lo = cube ? 38 : tsp ? p[3] : p[1], hi = cube ? 44 : tsp ? p[4] : p[2], x = tsp || w; if (!x) return null;
    if (x / q >= lo && x / q <= hi) return tsp || Math.abs(q - 1) > .01 ? "scale" : "keep";
    return x >= lo && x <= hi ? "keep" : null;
  }
  /* "between 10 and 14 inches" */
  const nextLen = (T, tk, t) => { const n = tk[tk.indexOf(t) + 1]; return !!n && isLen(n) && n.k !== "h" && /^\s*(?:and|or|x|×|by)\s*$/i.test(T.slice(t.e, n.s)); };
  const sameBracket = (T, a, b) => !/[()]/.test(T.slice(a, b)) && /\([^)]*$/.test(T.slice(0, a)) && /^[^(]*\)/.test(T.slice(b));
  function clause(T, s, e) { const a = Math.max(T.lastIndexOf(",", s - 1), T.lastIndexOf(";", s - 1), T.lastIndexOf("(", s - 1)); let b = T.slice(e).search(/[,;)]/); return T.slice(a + 1, b < 0 ? T.length : e + b); }

  /* ---------- what each number in the directions is ---------- */
  function sentence(T, s, e) {
    let a = 0, b = T.length, m; const rx = /([.!?])["”')]*\s+(?=[A-Z\d"“(])/g;
    while ((m = rx.exec(T))) { if (/\b(?:oz|tbsp|tsp|lbs?|approx|ca|no|min|mins|sec|g|ml|in)\.$/i.test(T.slice(0, m.index + 1)) && !/^\s*[A-Z][a-z]+\s+(?:the|a|an|in|to|and|with|over|until|it)\b/.test(T.slice(m.index + m[0].length - 1))) continue; const p = m.index + m[0].length; if (p <= s) a = p; else if (m.index >= e) { b = m.index; break; } }
    return [a, b];
  }
  const VESSEL = "(?:ramekins?|(?:loaf|cake|pie|tart|muffin|baking|roasting|springform|bundt|soup|serving|mixing|glass|oven\\W?proof|heatproof|heavy|large|small|deep|round|square|non\\W?stick|custard|pudding|gratin|casserole|souffl[eé]|slow|pressure|multi|instant|dutch|stock|sauce|measuring|microwaveable|microwave\\W?safe|saute|sauté|covered|buttered|greased|oiled|enamel(?:ed)?|cast\\W?iron|shallow|canning|mason|preserv(?:ing|es?)|bottomed|paper|metal|ceramic|pyrex|zip\\W?top|ziploc|resealable|freezer|plastic|storage|sized?|capacity)[\\s-]+){0,4}(?:ramekins?|pans?|tins?|dish(?:es)?|bowls?|jars?|mou?lds?|skillets?|pots?|saucepans?|stockpots?|casseroles?|cookers?|ovens?|glasses|cups|basins?|containers?|bottles?|crocks?|kettles?|bags?|jugs?|capacity|molds?|terrines?|cocottes?|cans?|packages?|packets?|cartons?)\\b(?!-)";
  const PORTION = "(?:portions?|balls?|scoops?|mounds?|pieces?|chunks?|dollops?|measure|measuring|blobs?|patties|parts|rounds|lumps|squares|lengths|steaks)";
  const GROUPN = "(?:balls?|pieces?|portions?|patties|cookies|mounds?|parts|cakes|logs|rounds|buns|rolls|chunks|dumplings|meatballs|loaves|squares|steaks|burgers|lumps|discs?|disks?|segments|bits)";
  const DEST = "(?:cent(?:er|re)|middle|edge|end|lower|bottom one|bottom|top|one half|one side|half|corner|palm|wet hands?)";
  const undot = s => s.replace(/\b(oz|tbsp|tsp|lbs?|approx|mins?|qt|g|ml)\./gi, "$1 ").replace(/(\d)\.(?=\d)/g, "$1·");
  /* "1 /4 tsp": a fraction broken in the source is shown as it is, and marked; the end of it, or 0 */
  const garbled = (T, t) => { if (!t.odd || t.uw) return 0; const m = new RegExp(`^\\s*[\\/⁄]\\s*\\d+\\s*(?:${UW})(?![a-zA-Z])`, "i").exec(T.slice(t.e)); return m ? t.e + m[0].length : 0; };
  const WHOLE = /^(\s+(?:(?:large|medium|small|whole|ripe|peeled|chopped|sliced|quartered|red|white|yellow|green|sweet|organic|remaining|dried|fresh)\s+){0,2})(onions?|garlic cloves?|shallots?|lemons?|limes?|oranges?|carrots?|leeks?|potatoes|tomatoes|bay leaves|cucumbers?|zucchinis?|(?:seasoning|bouillon|stock) cubes?|cardamom pods|(?:black )?peppercorns|allspice berries|juniper berries)\b(?!\s+(?:halves|half|wedges?|slices?|rings?|pieces?|strips?|quarters?|juice|zest|peels?|twists?|leaf|leaves|patties|rounds?|cakes?))/i;
  const PIECE = "(?:sheets?|tortillas?|wrappers?|leaf|leaves|pancakes?|cr[eê]pes?|husks?|skins?|rectangles?|squares?|circles?|discs?|disks?|dough (?:quarter|half|piece|round|ball)|quarters?|(?:soup )plates?|pitas?|buns?|slices?)", HEADP = "(?:lay|spread|place|take|soak|put|dip|set|roll)\\s+(?:out\\s+)?(?:a|an|one|two)\\s+(?:[a-z]+\\s+){0,4}?";
  const ONE_AT = new RegExp(`\\b(?:one|1)\\s+(?:[a-z]+\\s+){0,2}?${PIECE}\\s+(?:of\\s+[a-z]+\\s+)?at a time\\b`, "i"), ONE_OUT = new RegExp(`(?:^|[.;]\\s+)${HEADP}${PIECE}\\b`, "i"), REPEAT = /\brepeat\b/i;
  function onePiece(T, t, B, A, S) {
    const before = T.slice(0, t.s), after = T.slice(t.e);
    if (/\([^)]*$/.test(before) && /\.\s*\(|\bif\b/i.test(before.slice(before.lastIndexOf("(") - 3)) || /\bif you\b/i.test(S)) return false;
    if (ONE_AT.test(before)) return true;
    if (ONE_OUT.test(before) && (REPEAT.test(after) && !REPEAT.test(before) || /\b(?:put|spread|place|scatter|add)\s*(?:about\s*)?$/i.test(B) && !/\b(?:pan|pot|bowl|dish|tray|skillet)\b/i.test(before) || new RegExp(`\\bdough quarter\\b`, "i").test(before))) return true;
    if (new RegExp(`^[^.;]{0,60}\\b(?:cent(?:er|re)|middle) of (?:the|a|your|one) (?:[a-z]+ ){0,2}${PIECE}`, "i").test(A) || /^[^.;,]{0,20}\bbatter into the cent(?:er|re) of the pan\b/i.test(A)) return true;
    if (/^[^.;]{0,30}\bto make another layer\b/i.test(A) || /\bcover (?:it )?(?:up )?with another\s*$/i.test(B) || t.more && /\bcover (?:it )?(?:up )?with\s*$/i.test(B) && ONE_OUT.test(before)) return true;
    if (/\bin the middle\.\s/i.test(T.slice(t.e, t.e + 40)) && /\bdough\b/i.test(T) || /\bas in a collage\b/i.test(T.slice(0, t.s))) return true;
    if (/\bweigh out\s*$/i.test(B) && REPEAT.test(after)) return true;
    if (/\badd\s+(?:around|about)?\s*$/i.test(B) && /\brepeat (?:the )?(?:procedure|process|until all\b[^.]*\bused)/i.test(after)) return true;
    if (/^[^.;]{0,60}\b(?:to|into|in) a (?:tall |drinking )?glass\b(?! (?:bowl|jar|dish|measuring))/i.test(A) || /^[^.;,]{0,30}\bover the (?:[a-z]+ )?(?:leaf|wrapper|tortilla|husk)\b/i.test(A)) return true;
    return /\bto cook another (?:plate|portion|serving)\b/i.test(after);
  }
  function classifyStep(T, tk) {
    tk.forEach((t, i) => {
      const [sa, sb] = sentence(T, t.s, t.e), A = undot(T.slice(t.word && t.us != null ? t.us + t.uw.length : t.e, sb)), B0 = undot(T.slice(sa, t.s)), S = T.slice(sa, sb);
      /* "2 tablespoons (28 g)": the amount in brackets is read as if it stood in place of the first one */
      const B = isMeas(t) ? B0.replace(new RegExp(`(?:${N})(?:\\s*(?:-|–|to)\\s*(?:${N}))?\\s*(?:(?:level|heaping|heaped|rounded)\\s+)?(?:${UW})\\s*\\(\\s*((?:about|or|roughly|~)\\s*)?$`, "i"), "$1") : B0;
      const measure = t.k === "v" || t.k === "w", food = measure || /^(clove|can|stick|egg)$/.test(t.u) || t.u === "package" && 0;
      t.c = "none";
      { const g = garbled(T, t); if (g) { t.c = "mark"; t.me = g; return; } }
      if (t.word && !t.u) return;
      if (!food) {
        /* "chop the 2 onions", "the juice of 1 lemon": whole vegetables and fruit counted in a direction, unless it is a portion */
        if (!t.k && !t.odd && Number.isInteger(t.a) && WHOLE.test(A) && !/\b(?:each|every|per|apiece|at a time|servings?|half|halves|quarters?|first|another|other|if|or|option\w*)\b/i.test(S) && !/[\/.\d]\s*$|\b(?:in|into|about|cut into|for)\s*$/i.test(B)) { const w = WHOLE.exec(A); t.c = "scale"; if (w[2] && !/s$/i.test(w[2])) t.pl = [t.e + w[1].length, t.e + w[1].length + w[2].length]; else if (w[2]) t.sg = [t.e + w[1].length, t.e + w[1].length + w[2].length]; return; }
        /* "divide into 8 balls": for the original recipe */
        if (!t.k && !t.word && t.a >= 3 && Number.isInteger(t.a) && new RegExp(`\\b(?:divid|form|shap|roll|portion|separat|split|mak)\\w*\\b[^.;,]{0,60}\\b(?:into|in)\\s+(?:about\\s+|approximately\\s+|roughly\\s+)?$`, "i").test(B) && !/\b(?:each|every|half|one)\b[^.;,]*$/i.test(B)) { const n = new RegExp(`^\\s*(?:[a-z-]+[\\s,]+){0,3}?${GROUPN.slice(0, -1)}|patty|wedges|strips|sections|bundles|sticks|triangles|wrappers|servings|oval|cutlets|cylinders|ropes|strands|circles|bowls)\\b`, "i").exec(A); if (n && !/\b(?:inch|cm|mm)\b/i.test(n[0])) { t.c = "mark"; t.me = t.e + n[0].length; t.why = "pieces"; } }
        return;
      }
      if (t.odd) return;
      /* "stir 1/3 egg whites in, then the rest": a share of them */
      if (t.u === "egg" && t.a < 1 && t.pl === undefined && /^\s*whites/i.test(A)) return;
      t.c = "scale";
      if (t.hy && measure) { t.c = "keep"; return; }
      /* "a jumbo scoop (or two level tablespoons)": the size of the scoop */
      if (measure && /\b(?:scoop|scooper|ladle)\s*(?:\(|,)\s*(?:or|about|approximately|holding|~)?\s*$/i.test(B) || measure && t.a <= 3 && /\bspoon\s+(?:about\s+)?$/i.test(B) && /^[^.;]{0,40}?\b(?:(?:in\s?to|onto|down|on|across|in) (?:the )?(?:cent(?:er|re)|middle|end\b|pastry cases|one\b))/i.test(A)) { t.c = "keep"; return; }
      if (t.u === "stick" && /^\s*(?:blender|insert|cinnamon)/i.test(A)) { t.c = "none"; return; }
      if (t.u === "l" && !/^\s*(?:of\b|[a-z,.(])/i.test(A) && t.uw === "L" && 0) return;
      if (/(?:^|[\s\d(])[x×]\s*$/i.test(B)) { t.c = "keep"; return; }
      if (measure && /\b(?:calories|kcal|cholesterol)\b/i.test(S)) { t.c = "keep"; return; }
      if (measure && new RegExp(`^\\)?\\s*(?:/\\s*)?${VESSEL}`, "i").test(A) && !/^\s*(?:cans?|cartons?|packages?|packets?|bags?|jars?|bottles?)\b/i.test(A)) { t.c = "keep"; return; }
      if (measure && new RegExp(`^\\)?\\s*${CONT}\\b`, "i").test(A)) { t.c = "keep"; return; }
      if (measure && /\b(?:capacity|holds?|holding|hold about|hold at least)\b[^.;,]*$/i.test(B)) { t.c = "keep"; return; }
      if (/^\)?[^.;,(]{0,25}\bfor\s+(?:\d+|two|four|six|eight)(?:\s+(?:servings?|people|persons?|portions?))?\s*(?:[).;,]|$)/i.test(A)) { t.c = "keep"; t.why = "srv"; return; }
      /* two spoons used as tools: "using 2 teaspoons, drop small mounds" */
      if (/^(?:tsp|tbsp)$/.test(t.u) && t.a === 2 && /\b(?:using|with)\s*$/i.test(B) && /^\s*,/.test(A)) { t.c = "none"; return; }
      if (measure && /\bmound\s*$/i.test(B) || /\b(?:in|on|onto|into|over|cent(?:er|re) of)\s+(?:each|every)\b(?!\s+(?:other|time|side|addition|of the (?:two|2)\b))[^.;]*,\s*(?:and\s+|then\s+)?(?:scatter|sprinkle|spoon|add|top)\s+(?:with\s+)?(?:about\s+)?$/i.test(B) || /\bcent(?:er|re) of (?:each|every)\b[^.;]*\bfill with (?:about\s+)?$/i.test(B) || /\bfillings?\s+as\s+in\b[^.;]*$/i.test(B)) { t.c = "keep"; return; }
      if (measure && (/^[^.;]{0,40}\b(?:in|on)to the (?:bottom|other) (?:one|cookie|half)\b/i.test(A) || /^[^.;]{0,50}\bdrip (?:tray|pan)\b/i.test(A))) { t.c = "keep"; return; }
      /* a rate, not an amount: "exactly 1 level tsp for 5 lb of meat" (curing salt) */
      if (measure && /^\s*(?:[a-z]+\s+){0,2}for\s+(?:every\s+|each\s+)?[\d½¼¾]+\s*(?:lbs?|pounds?|kg|g)\b/i.test(A) || t.k === "w" && /\d\s*(?:[a-z]+\s+){0,2}for\s+(?:every\s+|each\s+)?$/i.test(B)) { t.c = "keep"; return; }
      /* a bit at a time */
      const at = /^([^.;]{0,45}?)\bat (?:a|one) time\b/i.exec(A); if (at && !/\b(?:one|1|little|few|spoonful|some|bit|ladle\w*|batch|handful|half|third|piece|tablespoons?|teaspoons?|cups?)\s*$/i.test(at[1]) && !/\d/.test(at[1].replace(/\([^)]*\)/g, "").replace(/\/\s*[\d.½¼¾⅓⅔]+\s*\w+/g, ""))) { t.c = "keep"; return; }
      const fixed = /\b(?:the|remaining|reserved|rest of the|other|all|total of|whole)\s+(?:remaining\s+|reserved\s+|extra\s+|softened\s+|melted\s+)?(?:about\s+)?$/i.test(B);
      if (/^\)?\s*(?:in\s+)?total\b/i.test(A)) return;
      if (measure && (/\b(?:pots?|pans?|skillets?|bowls?|dish|saucepan)\s*\((?:at least\s*)?$/i.test(B) || /\bscoop\s*\((?:about\s*)?$/i.test(B) || /\b(?:less|smaller|larger|bigger) than\s*$/i.test(B) || /\btakes?\b[^.;,]*\bto (?:roast|cook|bake)\s*$/i.test(B) || /^\s*for (?:the )?(?:larger?|smaller?|bigger|medium)\b/i.test(A) || /^[^.;,]{0,40}\bbetween the two\b/i.test(A) || /\beach\s*$/i.test(B))) { t.c = "keep"; return; }
      if (measure && /^(?:tsp|tbsp)$/.test(t.u) && !fixed && /\b(?:place|put|spoon|lay|set|drop)\s+(?:about|around|roughly|\s)*$/i.test(B) && /^\)?\s*(?:\([^)]*\)\s*)?(?:of\s+)?(?:the\s+|your\s+)?(?:[a-z]+\s+){0,1}?(?:filling|stuffing)\b/i.test(A)) { t.c = "keep"; return; }
      if (measure && !fixed && /^\)?\s*(?:\([^)]*\)\s*)?(?:of\s+)?(?:the\s+|your\s+)?(?:[a-z]+\s+)?batter\s+(?:in|on|onto|into)\s+(?:the\s+|a\s+)?(?:iron|griddle|skillet|hot|melted|pan|tava)\b/i.test(A)) { t.c = "keep"; return; }
      if (/\bseparately\b/i.test(S) && EACH_AFTER.test(A.replace(/^\s*[a-z]+ [a-z]+(?= each)/i, ""))) return;
      /* rates */
      const per = /^([^.;]{0,60}?)\bper\b(?!\s+(?:package|packet|the|your|instructions))/i.exec(A);
      if (per && !/,\s*(?:then|and)\b/i.test(per[1]) || /\bper\s+(?:about\s+)?$/i.test(B) || /\bper\s+[\d.]*\s?[a-z]+\s*(?:\(\s*~?\s*|[^.;]*\b(?:add|use)\s+)$/i.test(B)) { t.c = "keep"; return; }
      /* a half or a third of the bigger batch is bigger too */
      if (/\b(?:thirds|halves|in half|quarters)\b[^.;]*$/i.test(B) && /^\)?[^.;]{0,25}\beach\b/i.test(A)) return;
      if (/\b(?:two bowls|two pans|between the|among the|both pans|the pans)\b/i.test(B) && /^\)?[^.;]{0,25}\beach\b/i.test(A)) { t.c = "mark"; return; }
      if (/^[^.;]{0,60}?\b(?:in|on|of|into|onto|over)\s+each\s+(?:of|side of)\s+(?:the\s+)?(?:two|2|three|3)\b/i.test(A)) { t.c = "mark"; return; }
      if (EACH_AFTER.test(A) || /^\)?[^.;,]{0,40}?\beach\s*(?:[).;,]|$|(?:onto|on|into|in|and|with|until|when)\b)/i.test(A) && !fixed) { t.c = "keep"; return; }
      if (!fixed && /^[^.;]{0,75}?\b(?:in|on|into|onto|over|under|for|to|between|around|down|inside|across|near|along|at)\s+(?:the\s+[a-z ]{2,24}\s+(?:of|on|half of)\s+|one (?:half|side) of\s+|\d\/\d of\s+)?(?:each|every)\b(?!\s+(?:other|time|side|addition))/i.test(A)) { t.c = "keep"; return; }
      if (!fixed && /(?:^|[,;(]\s*|\b(?:and|then|to)\s+)(?:[a-z]+ly\s+)?(?:to|for|on|in|into|onto|over|with|(?:top(?:p)?|brush|drizzl|fill|cover|sprinkl|coat|garnish|spread|layer|stuff|rub|serv|season|divid|wrap|dot|dust|spoon|glaz|shap|press|flatten|roll|lay)(?:e|ing)?)\b[^.;,]{0,30}?\b(?:each|every)\b(?!\s+(?:of the (?:two|2)\b|other|time|addition|adding|side of))[^.;]*$|\b(?:on|in|into|over|to) each,[^.;]*$/i.test(B) && !/\b(?:and|then)\s+(?:cook|bake|sauté|saute|add|heat|stir|whisk|melt)\b[^.;]*$/i.test(B)) { t.c = "keep"; return; }
      if (/\beach\s+(?:made\s+)?(?:from|with|weighing|using|about|containing|half with)\s+(?:about\s+)?$/i.test(B)) { t.c = "keep"; return; }
      /* amounts for one piece at a time: "one tortilla ... add 1 tbsp cheese ... repeat", "in the center of the leaves" */
      if (measure && !fixed && onePiece(T, t, B, A, S)) { t.c = "keep"; return; }
      /* the filling of one cake layer, a sauce put on a plate: not certain, so kept and marked */
      if (measure && (/\b(?:set|place|put) (?:one|the first) (?:cake )?layer on\b/i.test(T.slice(0, t.s)) && /\b(?:spread|fill with)\s+(?:about\s+|a\s+)?(?:heaping\s+)?(?:about\s+)?$/i.test(B) || /^[^.;,]{0,40}\bto a plate\b/i.test(A))) { t.c = "mark"; return; }
      /* one portion, ball or piece */
      if (measure && new RegExp(`^\\)?\\s*(?:-?\\s*sized?\\s+)?${PORTION}\\b`, "i").test(A)) { t.c = "keep"; return; }
      if (measure && new RegExp(`\\b${GROUPN}\\s*\\(?\\s*(?:of|that\\s+weighs?|weighing|weigh|at)?\\s*(?:about|approximately|approx\\.?|around|roughly|~)?\\s*$`, "i").test(B) && new RegExp(`(?:\\(|\\bof|\\bweigh\\w*|\\babout|\\baround|\\bapproximately|\\broughly|~)\\s*(?:about|approximately|around|roughly)?\\s*$`, "i").test(B) && !/\b(?:two|2|half|thirds?|rest|remaining)\b[^.;,]*$/i.test(B) && !((t.u === "cup" && t.a >= 1 || grams(t.a, t.u) >= 300) && /\(/.test(B.slice(-12)))) { t.c = "keep"; return; }
      if (measure && !fixed && /\b(?:scoop|portion(?! off)|drop|roll|shape|form|ladle|dispense|pipe|measure|take|pinch off|grab|start with)\s+(?:out\s+)?(?:(?:into|in)\s+)?(?:a\s+)?(?:about|approximately|roughly|around|scant|heaped|heaping|generous|level|rounded|\s)*\s*$/i.test(B) && /^\)?\s*(?:\([^)]*\)\s*)?(?:of\s+)?(?:the\s+|your\s+)?(?:[a-z]+\s+){0,2}?(?:dough|batter|filling|mixture|mix|mince|meat|rice|masa|paste|mash|custard)\b/i.test(A) && !/^[^.;]{0,30}\bfor (?:the )?(?:lid|top|dusting)/i.test(A)) { t.c = "keep"; return; }
      if (measure && !fixed && /\binto\s+(?:(?:a|small|round|bite\W?size|smooth|golf|walnut)\s+)*(?:ball|patty|patties|balls|oval|ovals|oblong|cylinder|disc|disk|round)\b/i.test(A.slice(0, 80)) && /^\)?\s*(?:\([^)]*\)\s*)?of\b/i.test(A)) { t.c = "keep"; return; }
      if (measure && !/\b(?:half|thirds?|rest|remaining|all|quarter)\b[^.;]*$/i.test(B) && /\bbatter\b,?\s*(?:into|in|to|on)?[^.;,]{0,25},?\s*(?:about|using about|approximately)?\s*\(?\s*$/i.test(B) && /^\s*(?:\)|\/|\(|for|at|$)/i.test(A)) { t.c = "keep"; return; }
      if (measure && !fixed && /\b(?:place|put|spoon|spread|add|drop|lay|set|ladle|pour|scoop)\s+(?:about|approximately|roughly|around|some|a scant|\s)*$/i.test(B) && (new RegExp(`^\\)?\\s*(?:\\([^)]*\\)\\s*)?(?:heaping\\s+)?(?:of\\s+)?(?:the\\s+|your\\s+)?(?:[a-z]+\\s+){0,2}?(?:filling|mixture|dough|batter|stuffing|meat|cheese|sauce|jam)\\b[^.;]{0,20}?\\b(?:in|on|onto|into|near|at|along|down|just|to)\\s+(?:the\\s+|one\\s+)?(?:wide\\s+|very\\s+)?${DEST}\\b`, "i").test(A) || /^\)?\s*(?:\([^)]*\)\s*)?(?:of\s+)?(?:the\s+|your\s+)?(?:[a-z]+\s+){0,2}?(?:filling|mixture|dough|batter|stuffing|masa|cream)\s+(?:in|on|onto|into|to)\s+(?:a|one|your)\s+(?!(?:small |medium |deep |clean |separate |shallow )*(?:bowl|large|pan|pot|saucepan|skillet|baking|blender|food|jug|plate|dish))/i.test(A))) { t.c = "keep"; return; }
      if (t.word && /\b(?:using|with|use|take)\s+$/i.test(B) && !/^\s+(?:\w+\s+)?of\b/i.test(T.slice(t.us != null ? t.us + t.uw.length : t.e))) { t.c = "none"; return; }
    });
    /* "2-tablespoon portions (57 g each)", "900g/2lb loaf tin", "1 tbsp (30 g) of dough": one amount written twice */
    for (let i = 1; i < tk.length; i++) { const p = tk[i - 1], t = tk[i]; if (!isMeas(p) || !isMeas(t) || p.word || t.word || t.why === "srv") continue; const between = T.slice(p.e, t.s); if (!/^\.?\s*(?:[\/=(,]|or\b|\(?about\b)?\s*[\/=(~]?\s*(?:about|approx\.?|ca\.?|roughly|or)?\s*$/i.test(between) || between.trim() === "," || !between.trim()) { if (!(p.c === "keep" && p.hy && new RegExp(`^\\s*${PORTION}\\s*\\((?:about\\s+)?$`, "i").test(between))) continue; }
      const c = p.c === "mark" || t.c === "mark" ? "mark" : p.c === "keep" || t.c === "keep" ? "keep" : null; if (c) { p.c = t.c = c; if (c === "mark") p.nomark = true; let j = i - 1; while (j > 0 && isMeas(tk[j - 1]) && /^\s*[\/(]\s*(?:about\s+)?$/.test(T.slice(tk[j - 1].e, tk[j].s))) { tk[--j].c = c; if (c === "mark") tk[j].nomark = true; } } }
    return tk;
  }
  const isMeas = t => t.k === "v" || t.k === "w";

  /* ---------- counts in the directions: "the 3 yolks", "3 of the eggs", "8 prawns", "one bunch of kale" ----------
     Only the ingredient list can tell what they are, so context() reads the list and all the directions of a recipe once.
     A count scales when it is the listed amount, a stated share of it ("3 of the eggs", "the remaining 2") or shares that
     add up to it. Any other count of a listed food stays and is marked; a count for one piece or one round stays as it is. */
  const one1 = w => { w = w.toLowerCase().replace(/['’]s$/, "").replace(/^chil(?:l?ies|lis?|is?|es?)$/, "chile"); return /^(?:leaf|leaves)$/.test(w) ? "leaf" : /(?:ss|us|is)$/.test(w) || w.length < 4 ? w : /ies$/.test(w) ? w.slice(0, -3) + "y" : /(?:tomato|potato|ch|sh|x|ss)es$/.test(w) ? w.slice(0, -2) : /halves$/.test(w) ? "half" : w.replace(/s$/, ""); };
  const STOPW = /^(?:and|or|with|in|into|to|on|onto|from|for|until|over|then|at|by|as|but|if|is|are|was|were|will|should|per|each|every|plus|about|when|while|through|using|well|together|a|an|if|so|too|it|them|side|sides|time|times|minutes?|hours?|days?|inch|inches|batch|batches|layers?|rounds?|rows?|parts?|portions?|equal|servings?|bowls?|pans?|plates?|sheets? of (?:foil|paper)|baking|pots?|halves|hands?|forks?|spoons?|knives|ways?|more|most|times)$/i;
  const SMALLW = /^(?:of|the|your|remaining|reserved|other|fresh|freshly|dried|large|medium|small|big|whole|raw|ripe|peeled|chopped|sliced|minced|crushed|diced|grated|beaten|cooked|boiled|hot|cold|warm|red|white|green|yellow|black|brown|sweet|extra|lightly|finely|good|thin|thick|bone|boneless|skinless|optional|halved|quartered|unpeeled|soaked|toasted|roasted|egg)$/i;
  const NOTFOOD = /^(?:wedges?|slices?|pieces?|rings?|strips?|halves|half|quarters?|juice|zest|peels?|mixtures?|sauces?|sizes?|sized|layers?|chunks?|cubes?|rounds?|balls?|patt(?:y|ies)|stock|broth|noodles?|paste|powder|flour|oil|dough|bowls?|packages?|bags?|cans?|jars?|cups?|wash|ends?|sides?|tops?|tips?|mark|marks|stems?|cakes?|pan|skillet|dish|cutters?|presse?s?|rolls?|holes?|corners?|edges?)$/i;
  function mainWords(item) { return String(item).toLowerCase().replace(/\([^)]*\)/g, " ").replace(/\b(red|green|yellow|white|black|large|medium|small|fresh|dried) or (?=(?:red|green|yellow|orange|white|black|large|medium|small|fresh|dried)\b)/g, "$1 ").split(/,|;|\bor\b|\bwith\b|\bfor\b|\bfrom\b|\bin\b|\bplus\b|\band\b|\//)[0].match(/[a-zà-ÿ'’-]+/g) || []; }
  function context(lines, steps) {
    const foods = lines.map(([g, amt, qt]) => {
      const L = read(g, amt, qt), h = L.head, note = String(g.item || ""), w = mainWords(h && h.e > L.item0 ? L.T.slice(h.ne, L.note0).replace(/^\s*\([^)]*\)/, "") : note).map(one1).filter(x => x !== "of"), last = w[w.length - 1]; if (!last || SMALLW.test(last) && !/^(?:egg|white)$/.test(last)) return null;
      const heads = new Set([last]); if (/^(?:fillet|half|piece|steak|clove|bulb|stalk|leaf|breast|thigh|leg|pod|stick|sprig|sheet|ear|head)$/.test(last) && w.length > 1) heads.add(w[w.length - 2]);
      const cnt = h && h.c === "scale" && (!h.k || h.k === "c" || h.k === "k"), unit = cnt && h.k === "c" && h.u !== "egg" ? h.u : ""; if (unit) heads.add(unit);
      if (heads.has("egg")) heads.add("yolk").add("white");
      return { w: new Set(w.concat(unit || [])), heads, unit, q: cnt ? topOf(h) : null };
    }).filter(Boolean);
    const ctx = { foods, seen: new Map() }, all = [];
    steps.forEach((s, k) => { const T = String(s || ""), tk = tokens(T, 0); stepWords(T, tk); countWords(T, tk, ctx); tk.forEach(t => { const c = countOf(T, t, ctx); if (c && !c.portion) all.push({ k, n: c.n, q: c.q, id: c.id }); }); });
    /* shares: the counts of one food that add up to the listed amount, in one step or over all of them */
    for (const id of new Set(all.map(x => x.id))) {
      const A = all.filter(x => x.id === id), Q = A[0].q; if (Q == null) continue; const sh = new Set(), add = L => { if (L.length > 1 && Math.abs(L.reduce((n, x) => n + x.n, 0) - Q) < .01) L.forEach(x => sh.add(x.n)); };
      add(A); steps.forEach((s, k) => add(A.filter(x => x.k === k))); ctx.seen.set(id, sh);
    }
    return ctx;
  }
  const PROC = "\\b(?:each|every|per|at a time|place|lay|layer|top|cut|slice|repeat|between|on top|arrange|skewer|roll|wrap)\\b";
  /* what a number in a direction counts: {id, n, q, noun, portion, share} or null */
  function countOf(T, t, ctx) {
    if (t.hy || t.odd || t.sub || t.k && t.k !== "c" || /^(?:pinch|handful|drop|knob|piece)$/.test(t.u)) return null;
    const from = t.word ? t.us != null ? t.us : t.e : t.uw ? t.e - t.uw.length : t.e, A = T.slice(from), B = T.slice(0, t.s), next = T.slice(t.e), n = t.b != null ? t.b : t.a; let m, at = 0, hit = null, i = 0, mods = [];
    if (/[\d\/.x×:]\s*$/.test(B) || /^\s*[\/x×%°:]|^-|^\s+the\b/.test(next) || /[a-z]\s+or\s*$/i.test(B) && !new RegExp(`(?:\\d|\\b(?:${NWORD.join("|")}))\\s+or\\s*$`, "i").test(B)) return null;
    /* "1/3 of the sugar" is the same share of any amount */
    if (n < 1 && /^\s*(?:of\b|the\b|(?:[a-z]+\s+)?whites\b)/i.test(next)) return null;
    const rx = /^(\s*)([a-zà-ÿ'’-]+)/i; let rest = A;
    while (i++ < 7 && (m = rx.exec(rest))) {
      const w = m[2], s = one1(w); let e = at + m[0].length; if (STOPW.test(w)) break;
      const F = ctx.foods.filter(f => f.heads.has(s) && mods.every(x => f.w.has(x) || x === "egg" || SMALLW.test(x) && !ctx.foods.some(g => g !== f && g.heads.has(s) && g.w.has(x))));
      if (F.length && !(hit && hit.unit && !F.some(f => hit.F.includes(f)))) hit = { F: hit && hit.unit ? F.filter(f => hit.F.includes(f)) : F, s, w, a: from + at + m[1].length, b: from + e, unit: (unitOf(w) || [])[1] === "c" && !/^(?:egg|clove)$/.test(s), first: hit && hit.first || hit && hit.unit && [hit.a, hit.b] || null };
      else if (hit) { if (NOTFOOD.test(w)) return null; if (/^(?:of|the)$/i.test(w)) { at = e; rest = A.slice(at); continue; } if (!SMALLW.test(w) && !/(?:ed|ly)$/.test(w) && !hit.unit && one1(hit.w) === hit.w.toLowerCase()) return null; break; }
      else if (ctx.foods.some(f => f.w.has(s))) mods.push(s); else if (!SMALLW.test(w) && !/(?:ed|ly)$/.test(w)) break;
      if (!hit && /(?:ed|ly)$/.test(w) && /^,\s*[a-z]/i.test(A.slice(e))) e++;
      at = e; rest = A.slice(at);
    }
    /* "the rind of all 4": the limes named just before */
    if (!hit && /\ball\s+(?:of\s+)?(?:the\s+)?$/i.test(B) && !t.uw) { const [a0] = sentence(T, t.s, t.e), was = (T.slice(a0, t.s).match(/[a-zà-ÿ]+/gi) || []).map(one1), f = ctx.foods.find(x => x.q === n && [...x.heads].some(h => was.includes(h))); if (f) return { id: String(ctx.foods.indexOf(f)), n, q: f.q, noun: { a: t.e, b: t.e }, share: true, of: true }; }
    /* "zest of one orange" where the list has orange juice: a whole one, counted like "1 orange" */
    if (!hit) { const w = WHOLE.exec(A), n1 = w && one1(w[2].split(" ").pop()); if (t.word && w && !w[1].includes(",") && ctx.foods.some(f => f.w.has(n1)) && !/\b(?:each|every|per|apiece|at a time|servings?|half|halves|quarters?|first|another|other|if|or|option\w*|only)\b/i.test(T.slice(...sentence(T, t.s, t.e))) && !/\b(?:in|into|about|for)\s*$/i.test(B)) return { id: n1, n, q: n, noun: { a: from + w[1].length, b: from + w[0].length }, many: /s$/i.test(w[2]) }; }
    /* "2 leaves of basil", "2 sprigs parsley": a listed food counted in another way than the list does */
    if (!hit && t.k === "c" && n > 1 && !new RegExp(PROC, "i").test(T.slice(...sentence(T, t.s, t.e)))) { const x = /^(\s+(?:of\s+)?(?:(?:fresh|dried)\s+)?)([a-zà-ÿ]+)/i.exec(next), s = x && one1(x[2]); if (x && ctx.foods.some(f => f.heads.has(s))) return /\bas in a collage\b/i.test(T) ? null : { id: "?" + s, n, q: null, noun: { a: t.e + x[1].length, b: t.e + x[0].length }, many: true }; }
    if (!hit) return null;
    const [sa, sb] = sentence(T, t.s, t.e), S = T.slice(sa, sb), many = one1(hit.w) !== hit.w.toLowerCase(), Fq = hit.F.filter(f => f.q != null);
    /* "5 Lightly flour your hands", "one red": not a count of anything */
    if (!Fq.length && n > 1 && !many || /^\s*(?:for|serves)\b.*\bservings?\b/i.test(S) || /\bfor \d+ servings?\b/i.test(S)) return null;
    if (/\bthe\s+$/i.test(B) && n === hit.F.length && n > 1 && !Fq.some(f => f.q === n)) return null; /* "the two flours" */
    { const o = /\b(?:remaining|the rest of the|the other)\s+([a-zà-ÿ]+)/i.exec(T.slice(hit.b)), f = o && Fq.length > 1 && Fq.find(x => x.w.has(one1(o[1]))); if (f) { Fq.length = 0; Fq.push(f); } } /* "on 2 slices, top with the remaining bread" */
    const Q = Fq.length === 1 ? Fq[0].q : Fq.length ? (Fq.find(f => Math.abs(f.q - n) < .01) || { q: Fq.reduce((x, f) => x + f.q, 0) }).q : null, bef = undot(T.slice(sa, t.s)), aft = undot(T.slice(hit.b, sb));
    const whole = WHOLE.test(" " + hit.w) || hit.s === "clove" || hit.s === "egg", left = /\b(?:remaining|reserved|other)\s+$/i.test(B) || /^\s+(?:remaining|other|reserved)\b/i.test(next);
    const portion = /\bas in a collage\b/i.test(T) || /\b(?:each|every|per|apiece|at a time|at once|servings?)\b/i.test(bef.split(/[,;]/).pop().slice(-60) + " " + aft.split(/[,;]/)[0]) || /\b(?:each|every)\s+(?!other)[a-z]+\s+(?:[a-z]+\s+)?with\b/i.test(bef) || /\b(?:on|onto|in|into|over|between|to|for|with|of|per)\s+(?:each|every|skewer)\b/i.test(aft)
      || n === 1 && !left && (new RegExp(`\\b(?:repeat|one by one|continue|in front of you|the others?(?=\\s*(?:[.,;)]|$|ones?\\b|halves|half|${hit.s}))|(?:the rest|remaining)(?=\\s*(?:[.,;)]|$|(?:of the )?(?:[a-z]+ )?${hit.s})))`, "i").test(T.slice(sa)) || /\b(?:on|onto|over|around|inside|(?:cent(?:er|re)|middle|edge|end|top|side) of)\s+$/i.test(B) || Q >= 4 && !whole) || /\b(?:in|into|like|than|as)\s+(?:about\s+)?$/i.test(B);
    const share = left || Q != null && n < Q && (/^\s*of\s+(?:the|your|these|those)\b/i.test(next) || whole || Math.abs(n - Q / 2) < .01 && n > 1 && /\b(?:the remaining|remaining|the rest|the other)\b/i.test(T.slice(hit.b)) && !/\brepeat/i.test(T.slice(sa)));
    return { id: [...new Set(hit.F.map(f => ctx.foods.indexOf(f)))].join(), n, q: Q, noun: hit, portion, share, many, of: /^\s*of\s+the\b/i.test(next) };
  }
  const COUNTW = new RegExp(`\\b(${NWORD.join("|")})\\b(?=\\s+[a-z])`, "gi");
  function countWords(T, tk, ctx) {
    let m; COUNTW.lastIndex = 0;
    while ((m = COUNTW.exec(T))) { const s = m.index, e = s + m[0].length; if (tk.some(t => t.s < e && t.e > s)) continue; const t = { s, e, ne: e, raw: m[0], as: m[0], bs: "", sep: "", a: WORDN[m[0].toLowerCase()], b: null, sp: "", adj: "", uw: "", u: "", k: "", word: true, count: true }; if (countOf(T, t, ctx) || /^\s+(?:or|to)\s+(?:two|three|four|five|six)\b/i.test(T.slice(e))) tk.push(t); }
    tk.sort((p, q) => p.s - q.s);
  }
  function classifyCounts(T, tk, ctx) {
    for (const t of tk) {
      if (t.c === "scale" && t.k) continue; if (t.why === "pieces") continue;
      const c = countOf(T, t, ctx); if (!c) { if (t.count) t.c = "none"; continue; } if (t.c === "keep") continue;
      const sh = ctx.seen.get(c.id), sure = c.q != null && (Math.abs(c.n - c.q) < .01 || c.share || sh && sh.has(c.n));
      if (c.portion) { t.c = "none"; continue; }
      if (sure) {
        t.c = "scale"; t.cnt = true; if (t.u === "egg") continue; const p = c.noun.first || [c.noun.a, c.noun.b]; delete t.pl; delete t.sg;
        if (t.k && t.u !== "egg" || c.of) continue; /* "2 sheets": the unit word is written with the number; "3 of the eggs" stays plural */
        if (t.b == null && !c.many) t.pl = p; else if (c.many) t.sg = p;
      } else if (t.c !== "scale") { t.c = "mark"; t.why = "count"; const n = /^\s+(?:(?:halves|half|quarters|slices|wedges|pieces|strips)\b|of\s+(?:the\s+)?[a-zà-ÿ]+)/i.exec(T.slice(c.noun.b)); t.me = c.noun.b + (n ? n[0].length : 0); }
    }
    /* "1 or 2 slices", "one or two leaves": both numbers alike */
    for (let i = 1; i < tk.length; i++) { const p = tk[i - 1], t = tk[i]; if (t.cnt && p.c === "none" && !p.k && /^\s*(?:or|to)\s*$/i.test(T.slice(p.e, t.s))) { p.c = "scale"; p.cnt = true; } }
  }

  /* ---------- writing the scaled text ---------- */
  const same = f => !f || Math.abs(f - 1) < 1e-6;
  const small = (r, u) => { const z = Math.round(r * 4) / 4; return z; };
  function scaled(t, f, keepUnit) {
    if (t.more) { const o = scaled({ ...t, more: false, as: "two" }, f); return { ...o, a: (/^A/.test(t.as) ? "Another " : "another ") + o.a }; }
    if (t.half) { const o = amount(t.a * f, null, ""); return { x: t.a * f, u: t.u, a: o.a, b: "", num: o.a }; }
    if (t.word) { const v = t.a * f, i = Math.round(v), w = Math.abs(v - i) < 1e-9 && i >= 1 && i <= 12 ? NWORD[i - 1] : null; return { x: v, u: t.u, a: w ? (/^[A-Z]/.test(t.as) ? w[0].toUpperCase() + w.slice(1) : w) : amount(v, null, "").a, b: "", num: amount(v, null, "").a }; }
    const v = t.exact != null ? t.exact : t.a;
    if (t.sub) {
      const K = t.sub.u === "oz" ? 16 : 1000, tot = (v * K + t.sub.a) * f; let w = Math.floor(tot / K + 1e-9), r = tot - w * K; r = K === 16 ? small(r) : Math.round(r); if (r >= K) { w++; r = 0; }
      const lo = K === 16 ? one(r, "oz", {}) || deci(r) : String(r);
      if (!w) { const o = amount(tot, null, t.sub.u); return { a: o.a, b: "", u: o.u, x: tot, text: o.a + t.sub.sp + unitText(t.sub.uw, t.sub.u, o.u, tot) }; }
      const big = w + t.sp + unitText(t.uw, t.u, t.u, w); return { a: String(w), b: "", u: t.u, x: w, lo: r ? lo : "", text: big + (r ? " " + lo + t.sub.sp + t.sub.uw : "") };
    }
    const dec = t.exact == null && !isMetric(t.u) && /\d*\.\d/.test(t.as + t.bs), o = amount(v * f, t.b == null ? null : t.b * f, t.u, { dec, keepUnit });
    if (/,/.test(t.as)) { o.a = commas(o.a); o.b = commas(o.b); }
    const top = o.y != null ? o.y : o.x;
    o.text = o.a + (o.b ? "–" + o.b : "") + (t.uw ? (o.u !== t.u && !t.sp ? " " : t.sp) + t.adj + (t.hy || t.fix ? t.uw : unitText(t.uw, t.u, o.u, top)) : "");
    o.x = top; return o;
  }
  const commas = s => /^\d{4,}$/.test(s) ? s.replace(/\B(?=(\d{3})+$)/g, ",") : s;
  const MARK = [" (original recipe)", ", original recipe"], TOTAL = " in total";
  const inBr = (T, p) => /\([^)]*$/.test(T.slice(0, p)) && /^[^(]*\)/.test(T.slice(p));
  /* the changes to make: [{s, e, out, t, o}] replaces T[s,e); kind "mark" and "total" only insert */
  function edits(T, tk, f, headX) {
    const E = [];
    for (const t of tk) {
      if (t.c === "scale") {
        const o = scaled(t, f); E.push({ kind: "scale", s: t.s, e: t.word ? t.e : t.e, out: t.word ? o.a : o.text, t, o });
        if (t.word && t.uw && t.us != null && !t.fix) E.push({ kind: "unit", s: t.us, e: t.us + t.uw.length, out: plural(t.uw, o.x > 1.01), t, o });
        if (t.pl && o.x > 1.01 && t.a <= 1.01) E.push({ kind: "unit", s: t.pl[0], e: t.pl[1], out: plural(T.slice(t.pl[0], t.pl[1]), true), t, o });
        if (t.sg && o.x <= 1.01) E.push({ kind: "unit", s: t.sg[0], e: t.sg[1], out: plural(T.slice(t.sg[0], t.sg[1]), false), t, o });
        if (t.one && headX > 1.01 && !/^\)?\s*(?:in\s+)?total/i.test(T.slice(t.e))) E.push({ kind: "total", s: t.e, e: t.e, out: TOTAL, t });
      } else if (t.c === "mark" && !t.nomark) {
        /* at the end of its bracket, and after "each": "(3-4 cups cooked, original recipe)", "(580 g) each (original recipe)" */
        let p = t.me || t.e, m; if (inBr(T, p)) { if ((m = /^[^(),;\/\d]{1,30}(?=\))/.exec(T.slice(p)))) p += m[0].length; if ((m = /^\)\s*each\b/i.exec(T.slice(p)))) p += m[0].length; }
        E.push({ kind: "mark", s: p, e: p, out: MARK[inBr(T, p) ? 1 : 0], t, br: inBr(T, p), late: p !== (t.me || t.e) });
      }
    }
    return E.sort((a, b) => a.s - b.s || a.e - b.e);
  }
  function parts(T, E, from = 0, to = T.length) {
    const P = []; let last = from;
    for (const x of E) { if (x.s < from || x.s > to || x.s === to && x.e === to && to < T.length && x.kind === "scale") continue; if (x.s > last) P.push({ text: T.slice(last, x.s) }); P.push({ text: x.out, ed: x }); last = Math.max(last, x.e); }
    if (last < to) P.push({ text: T.slice(last, to) });
    return P;
  }
  const join = P => P.map(p => p.text).join("");

  /* ---------- ingredient lines ---------- */
  const UWRX = new RegExp(`^\\s*-?\\s*(?:${UW})(?![a-zA-ZÀ-ɏ\\d])`, "i");
  const LEADW = /^(?:about|approx\w*\.?|heap\w+|rounded|level|scant|generous|plus|another|up to|at least|\+|>|~|≈|\s)*$/i;
  const NOTEWORDS = new RegExp(`(\\b(?:juice|zest|peel|rind|grated zest)[a-z\\/ ]*?\\bof\\s+)${W1}\\b()`, "gi");
  const PACKWORDS = new RegExp(`((?:^|[(\\s])(?!in\\s))${W1}(?=\\s+(?:(?:about|large|medium|small|regular|\\d+(?:[.\\/]\\d+)?[- ]?(?:oz|ounces?|g|ml|inch|cm)?)[\\s-]*){0,3}(?:${CONT}|ball of|large or|small or|dozen|sheets?|cups?|tablespoons?|teaspoons?|pints?|quarts?|pounds?|lemons?|limes?|oranges?|eggs?|chicken legs|4-inch|garlic cloves?)\\b)()`, "gi");
  const cache = new Map();
  function memo(k, fn) { let v = cache.get(k); if (!v) { if (cache.size > 6000) cache.clear(); v = fn(); cache.set(k, v); } return v; }
  /* g: {q, u, item, note}; amt: the amount as written at the original servings ("8 tablespoons (113 g)"), qt: its number part */
  function read(g, amt, qt) {
    return memo("I" + (g.q == null ? "" : g.q) + "|" + qt + "|" + amt + "|" + g.item + "|" + (g.note || ""), () => {
      const item = String(g.item || ""), T = (amt ? amt + " " : "") + item + (g.note ? ", " + g.note : ""), item0 = amt ? amt.length + 1 : 0, note0 = item0 + item.length, L = { T, item0, note0 };
      let split = item0, merged = false;
      if (g.q != null && !g.u) { split = qt.length; if (/^\d+$/.test(qt) && new RegExp(`^(?:\\d+\\/\\d+|[${G}])\\s+(?!-)`, "i").test(item) && !/^\S+\s*-?\s*(?:inch|in\.|cm|mm)/i.test(item)) { split = 0; merged = true; } else if (UWRX.test(item) || /^(?:to|-|–)\s*\d/.test(item)) split = 0; }
      const tk = L.tk = tokens(T, split);
      if (g.q == null) { words(T, tk, NOTEWORDS); }
      words(T, tk, NOTEWORDS); words(T, tk, PACKWORDS);
      if (g.q != null && tk[0] && tk[0].s === 0) { L.headAt = 0; if (!merged && tk[0].as === qt) tk[0].exact = g.q; }
      else if (g.q == null && tk[0] && (tk[0].s < item0 || LEADW.test(T.slice(0, tk[0].s)))) L.headAt = tk[0].s;
      L.sized = new RegExp(`[\\d${G}]\\s*-?\\s?(?:oz|ounces?|g|grams?|ml|lbs?|pounds?)\\.?\\)?\\s+${CONT}\\b`, "i").test(T.slice(0, item0 || note0));
      classify(L); return L;
    });
  }
  function ing(g, amt, qt, f) {
    const L = read(g, amt, qt), h = L.head, hx = h && h.c === "scale" ? (h.exact != null ? h.exact : h.a) * f : 0;
    const E = edits(L.T, L.tk, f, hx);
    return { T: L.T, E, L, text: join(parts(L.T, E)), amt: join(parts(L.T, E, 0, Math.max(0, L.item0 - 1))), item: join(parts(L.T, E, Math.max(L.item0, h && h.e > L.item0 ? h.e : 0), L.note0)).trim(), note: L.note0 < L.T.length ? join(parts(L.T, E, L.note0 + 2)) : "" };
  }
  /* ---------- free text: directions ("step") and swaps ("swap") ---------- */
  const STEPWORDS = new RegExp(`((?:^|[\\s(]))(${NWORD.join("|")}|an?|half an?|another)\\s+(?=(?:(?:heaped|heaping|level|rounded|scant|generous|large|medium|small|beaten|whole|more|extra)\\s+)?(cups?|tablespoons?|tbsps?|teaspoons?|tsps?|ounces?|pounds?|lbs?|lit(?:er|re)s?|pints?|quarts?|cans?|sticks?|eggs?|cloves?)\\b)`, "gi");
  let ctxN = 0;
  function readText(T, mode, ctx) {
    return memo((ctx && mode !== "swap" ? "C" + (ctx.id || (ctx.id = ++ctxN)) : "") + mode + T, () => {
      const tk = tokens(T, 0);
      if (mode === "swap") { words(T, tk, NOTEWORDS); words(T, tk, PACKWORDS); const L = { T, tk, item0: 0, note0: T.length, headAt: tk[0] && LEADW.test(T.slice(0, tk[0].s)) ? tk[0].s : null }; classify(L); return tk; }
      stepWords(T, tk); if (ctx) countWords(T, tk, ctx); classifyStep(T, tk); if (ctx) classifyCounts(T, tk, ctx); return tk;
    });
  }
  const ANDHALF = new RegExp(`(^|[\\s(])((\\d+|${NWORD.join("|")})\\s+and\\s+(?:a|one|1)?\\s*(half|½|/2|quarter|¼|/4))\\s+(cups?|tablespoons?|tbsps?|teaspoons?|tsps?|ounces?|pounds?|lbs?|lit(?:er|re)s?|kilos?)\\b`, "gi");
  function stepWords(T, tk) {
    let m; ANDHALF.lastIndex = 0;
    /* "2 and a half cups" is one amount */
    while ((m = ANDHALF.exec(T))) { const s = m.index + m[1].length, e = s + m[2].length, us = T.indexOf(m[5], e), n = unitOf(m[5]); if (!n) continue; for (let i = tk.length; i--;) if (tk[i].s < us + m[5].length && tk[i].e > s) tk.splice(i, 1); tk.push({ s, e, ne: e, raw: m[2], as: m[2], bs: "", sep: "", a: (WORDN[m[3].toLowerCase()] || +m[3]) + (/quarter|¼|4/.test(m[4]) ? .25 : .5), b: null, sp: "", adj: "", uw: m[5], u: n[0], k: n[1], us, word: true, half: true, pl: null }); }
    /* "an eighth of a liter" */
    if ((m = /\b(?:an?|one) (eighth|quarter) of an? (?=(lit(?:er|re))\b)/i.exec(T))) { const s = m.index, e = s + m[0].length - 1; for (let i = tk.length; i--;) if (tk[i].s < e + m[2].length + 1 && tk[i].e > s) tk.splice(i, 1); tk.push({ s, e, ne: e, raw: m[0], as: m[0], bs: "", sep: "", a: /^e/i.test(m[1]) ? .125 : .25, b: null, sp: " ", adj: "", uw: m[2], u: "l", k: unitOf("l")[1], us: e + 1, word: true, half: true, pl: null }); }
    STEPWORDS.lastIndex = 0;
    while ((m = STEPWORDS.exec(T))) {
      const s = m.index + m[1].length, e = s + m[2].length, more = /^another$/i.test(m[2]), art = /^an?$/i.test(m[2]), us = T.indexOf(m[3], e), n = unitOf(m[3]), after = T.slice(us + m[3].length);
      /* "a tablespoon of oil" is an amount; "a teaspoon", "a cup of tea", "a stick blender" are not */
      if (art && (!/^(?:tbsp|tsp|cup|pint|quart|l|lb|oz)$/.test(n[0]) || !/^\s+of\s+(?!coffee|(?:strong |hot )?tea\b|a\b|each|bitter|milk or)/i.test(after) || /\b(?:into|using|or|than|half|(?:enjoy|serve|taken|paired|warm|cold)\s+with)\s*$/i.test(T.slice(0, s)) || /\b(?:drop|swirl)\s+in\s*$/i.test(T.slice(0, s)) && /^\s+of\s+batter/i.test(after) || /\btop\s+with\s*$/i.test(T.slice(0, s)) && /\b(?:cases|cent(?:er|re))\b/i.test(T.slice(...sentence(T, s, e))))) continue;
      if (more && (!/^[vw]$/.test(n[1]) || /^\s*,?\s*(?:or\b|at a time)/i.test(after))) continue;
      if (n[0] === "can" && !/^\s*(?:of\b|\()/i.test(after) || /\bof\s*$/i.test(T.slice(0, s)) && art) continue;
      if (!art && /^\s*blender/i.test(after) || (/\binto\s*$/i.test(T.slice(0, s)) || /\bor\s*$/i.test(T.slice(0, s)) && !/^[vw]$/.test(n[1])) && /^one$/i.test(m[2])) continue;
      if (tk.some(t => t.s < e && t.e > s)) continue;
      tk.push({ s, e, ne: e, raw: m[2], as: m[2], bs: "", sep: "", a: more ? 1 : wval(m[2]), b: null, sp: "", adj: "", uw: m[3], u: n[0], k: n[1], us, word: true, art, more, pl: n[0] === "egg" && /^\s+(?:yolk|white)\b/i.test(after) ? [us + m[3].length + 1, us + m[3].length + /^\s+\w+/.exec(after)[0].length] : null, fix: n[0] === "egg" && /^\s+(?:yolk|white|wash)/i.test(after) });
    }
    tk.sort((p, q) => p.s - q.s);
  }
  /* ctx: what context() found out about the recipe the direction belongs to */
  function text(T, f, mode, ctx) { T = String(T || ""); if (same(f)) return { T, E: [], text: T, parts: [{ text: T }] }; const tk = readText(T, mode || "step", ctx), h = mode === "swap" && tk[0] && tk[0].s === 0 ? tk[0].a * f : 0, E = edits(T, tk, f, h), P = parts(T, E); return { T, E, tk, parts: P, text: join(P) }; }

  /* ---------- the same changes in the Arabic text ----------
     Every number in an Arabic translation is the English number, so each one is found by its digits (and its unit word),
     in order, and gets the same new amount; the unit word after it takes the right form. */
  const rxq = s => s.replace(/[.*+?^${}()|[\]\\\/]/g, "\\$&").replace(/\s+/g, "\\s*");
  function arabic(A, tk, E, f, W) {
    /* W: {forms: {tbsp: [...]}, unitAr(u, q)} */
    const used = [], out = [], free = (p, q) => used.every(([x, y]) => q <= x || p >= y), byT = new Map(); let missed = 0;
    E.forEach(x => { const l = byT.get(x.t) || []; l.push(x); byT.set(x.t, l); });
    const all = [...new Set(Object.values(W.forms).flat())].sort((a, b) => b.length - a.length).map(rxq).join("|");
    for (const t of tk) {
      const ed = byT.get(t); let hit = null;
      const pats = t.half ? [Math.floor(t.a) + " و½", Math.floor(t.a) + " و1/2", Math.floor(t.a) + " ونصف", Math.floor(t.a) + " و 1/2"] : t.word ? [String(t.a === .5 ? "½" : t.a)] : [t.as], forms = (W.forms[t.u] || []);
      for (const strict of [true, false]) {
        const rx = new RegExp(`(${pats.map(rxq).join("|")}${t.b != null ? `\\s*(?:-|–|—|إلى|حتى|to|أو)\\s*${rxq(t.bs)}` : ""})(?![\\d\\/${G}]|\\.\\d|\\s+\\d+\\/\\d|\\s*[${G}])(\\s*-?\\s*(?:(?:مسطحة|ممتلئة|مكوّرة|مكورة|وافرة|ناقصة قليلًا|كبيرة|صغيرة)\\s+)?)(${all})?(?![ء-يً-ْ])`, "g"); let k;
        while ((k = rx.exec(A))) {
          const s = k.index, pc = A[s - 1] || "";
          if (/[\d\/.]/.test(pc) && !/[^\d\s]\s*\/$/.test(A.slice(0, s)) || new RegExp(`[${G}]`).test(pc)) { rx.lastIndex = s + 1; continue; }
          const e = s + k[1].length + (k[3] ? k[2].length + k[3].length : 0);
          if (!free(s, e)) continue;
          /* a counted thing is never the "1" of "1 inch" or "5 minutes" */
          if (ed && !t.k && !k[3] && /^\s*-?\s*(?:بوص|سم(?![ء-يً-ْ])|سنتيمتر|مم(?![ء-يً-ْ])|ملم|دقيق[ةت]|دقائق|ساع|ثاني|ثوان|درج|أيام|يوم|°|%)/.test(A.slice(e)) || ed && t.k === "c" && t.word && !k[3] && /^\s*-?\s*(?:بوص|سم(?![ء-يً-ْ])|سنتيمتر|مم(?![ء-يً-ْ])|ملم|دقيق[ةت]|دقائق|ساع|ثاني|ثوان|درج|°|%)/.test(A.slice(e))) continue;
          if (strict && forms.length && !(k[3] && forms.includes(k[3]))) continue;
          hit = { s, e, unit: k[3], sp: k[2], ne: s + k[1].length }; break;
        }
        if (hit || t.word) break;
      }
      /* "the two eggs (2) that remain": the dual word goes with the number */
      if (hit && ed && t.a === 2 && !t.word) { const p = /البيضت(?:ين|ان)\s*\($/.exec(A.slice(0, hit.s)), n = p && /^\)(\s+المتبقيت(?:ين|ان))?/.exec(A.slice(hit.e)); if (n) hit = { s: p.index, e: hit.e + n[0].length, ne: hit.s, unit: W.unitAr("egg", String(t.a * f)) || "بيضة", sp: " ", pre: "الـ ", post: n[1] ? " المتبقية" : "" }; }
      if (!hit && t.word && ed) hit = arWord(A, t, free, W);
      if (!hit) { if (ed) missed++; continue; }
      if (t.sub) { const r2 = new RegExp(`^\\s*(?:و\\s*)?${rxq(t.sub.as)}\\s*(${all})?`).exec(A.slice(hit.e)); if (r2) hit.e += r2[0].length; }
      used.push([hit.s, hit.e]);
      if (!ed) continue;
      for (const x of ed) {
        if (x.kind === "unit") continue;
        if (x.kind === "scale") {
          let o = x.o; if (!hit.unit && o.u !== t.u) o = scaled(t, f, true);
          const top = o.b || o.num || o.a; let txt = (t.word ? o.num : o.a) + (o.b ? "–" + o.b : "");
          if (hit.unit) txt += (hit.sp && !/-/.test(hit.sp) ? hit.sp : " ") + (forms.includes(hit.unit) || o.u !== t.u ? W.unitAr(o.u, top) || hit.unit : hit.unit);
          if (hit.tat) txt = "ـ" + txt;
          if (o.lo) txt += " " + o.lo + " " + W.unitAr(t.sub.u, o.lo);
          out.push({ s: hit.s, e: hit.e, out: (hit.pre || "") + txt + (hit.post || ""), ed: x });
        } else if (x.kind === "total") out.push({ s: hit.e, e: hit.e, out: " إجمالًا", ed: x });
        else { let p = hit.e; if ((t.me || t.uw) && !hit.unit && !hit.pre) { const n = /^\s*(?:\/\s*\d+\s*)?[ء-يً-ْ]+(?:\s+لحم)?(?:\s+(?:متساوية|متساوي|صغيرة|كبيرة|كرات)[ً-ْا]*)?/.exec(A.slice(p)); if (n) p += n[0].length; } if (x.late && inBr(A, p)) { const n = /^[^()،؛\/\d]{1,30}(?=\))/.exec(A.slice(p)); if (n) p += n[0].length; } out.push({ s: p, e: p, out: inBr(A, p) ? "، للوصفة الأصلية" : " (للوصفة الأصلية)", ed: x }); }
      }
    }
    out.sort((a, b) => a.s - b.s || a.e - b.e);
    const P = []; let last = 0;
    for (const x of out) { if (x.s < last) continue; if (x.s > last) P.push({ text: A.slice(last, x.s) }); P.push({ text: x.out, ed: x.ed, was: A.slice(x.s, x.e) }); last = x.e; }
    if (last < A.length) P.push({ text: A.slice(last) });
    if (missed) P.push({ text: " (الكمية المكتوبة بالحروف للوصفة الأصلية)", ed: { kind: "mark" } });
    return { text: join(P), parts: P, missed };
  }
  /* amounts written as words in Arabic: "ملعقة كبيرة من", "كوبين", "ثلاث ملاعق كبيرة" */
  const DUAL = { cup: "كوبان|كوبين", tbsp: "ملعقتان كبيرتان|ملعقتين كبيرتين", tsp: "ملعقتان صغيرتان|ملعقتين صغيرتين", egg: "بيضتان|بيضتين", can: "علبتان|علبتين", package: "عبوتان|عبوتين", l: "لتران|لترين", lb: "رطلان|رطلين", clove: "فصان|فصين|فصّان|فصّين", stick: "إصبعان|إصبعين" };
  const ANUM = { 3: "ثلاثة?", 4: "أربعة?", 5: "خمسة?", 6: "ستة?", 7: "سبعة?", 8: "ثماني(?:ة)?|ثمان", 9: "تسعة?", 10: "عشرة?" };
  function arWord(A, t, free, W) {
    const forms = (W.forms[t.u] || []).slice().sort((a, b) => b.length - a.length).map(rxq); let rx, k;
    if (!forms.length) {
      /* "juice of one" / "one packet": the number word itself is replaced ("كيس واحد" -> "كيس (عدد 2)", "نصف ليمونة" -> "1 ليمونة") */
      const r = t.a === 1 ? /واحد(?:ة|ًا|اً)?(?![ء-ي])/g : t.a === .5 ? /نصف(?![ء-ي])/g : t.a === 2 ? /(ليمون|برتقال|عبو|علب)ت(?:ين|ان)(?![ء-ي])/g : null; if (!r) return null;
      while ((k = r.exec(A))) if (free(k.index, r.lastIndex)) return { s: k.index, e: r.lastIndex, ne: r.lastIndex, pre: t.a === 1 ? "(عدد " : "", post: t.a === 1 ? ")" : t.a === 2 ? " " + k[1] + "ة" : "" };
      return null;
    }
    /* "the two remaining eggs", "the four eggs", "four egg yolks" */
    if (t.u === "egg") {
      const w = "(?![ء-يً-ْ])", r = t.a === 2 ? new RegExp(`ال(بيضت(?:ين|ان))(\\s+المتبقيت(?:ين|ان))?${w}`, "g") : ANUM[t.a] ? new RegExp(`ال(بيضات)\\s+ال(?:${ANUM[t.a]})${w}`, "g") : null;
      while (r && (k = r.exec(A))) if (free(k.index, r.lastIndex)) return { s: k.index, e: r.lastIndex, ne: k.index, unit: "بيضة", sp: " ", tat: true, pre: "ال", post: t.a === 2 && k[2] ? " المتبقية" : "" };
      const y = ANUM[t.a] && new RegExp(`(?:${ANUM[t.a]})(?=\\s+صفار\\s+بيض)`, "g");
      while (y && (k = y.exec(A))) if (free(k.index, y.lastIndex)) return { s: k.index, e: y.lastIndex, ne: y.lastIndex };
    }
    if (t.a === 2 && DUAL[t.u]) rx = `()(${DUAL[t.u]})`; else if (t.a === 1) rx = `()(${forms.join("|")})(?:(\\s+(?:كاملة|كبيرة|نيئة))?\\s+واحد(?:ة|ًا|اً)?)?`; else if (t.a === .5) rx = `(نصف\\s+)(${forms.join("|")})`; else if (ANUM[t.a]) rx = `((?:${ANUM[t.a]})\\s+)(${forms.join("|")})`; else return null;
    const r = new RegExp("((?:^|[\\s(])(?:وب|و|ب|لـ?)?)" + rx + "(?![ء-يً-ْ])", "g");
    while ((k = r.exec(A))) { const s = k.index + k[1].length, e = k.index + k[0].length; if (!free(s, e) || t.a === 1 && /(?:[\d½⅓⅔¼¾⅛⅙⅚⅜⅝⅞]|نصف|ربع|ثلث|بعض|عدة|كل|باستخدام|بضع)\s*$/.test(A.slice(0, s))) continue; const u = t.a === 2 ? W.unitAr(t.u, 1) : k[3]; return { s, e, ne: s, unit: u, sp: " ", tat: /[بل]$/.test(k[1]), post: t.a === 1 && k[4] || "" }; }
    return null;
  }

  /* ---------- for the grocery list: amounts in units that can be added up ----------
     They are read from the scaled line itself (the numbers and decisions of ing), so the list and the recipe page cannot
     disagree. A number the page keeps for the original recipe (a rate, a size) gives no amount here: null, "see recipe".
     Ranges count their upper end, so there is enough. people: the number of servings, for "2 chops per person". */
  const CANON = { cl: ["ml", 10], dl: ["ml", 100], pint: ["pint", 1], quart: ["quart", 1], gallon: ["gallon", 1] };
  const topOf = t => t.b != null ? t.b : t.exact != null ? t.exact : t.a;
  function qty(g, amt, qt, f = 1, people = f) {
    /* at the original servings the page shows a rounded number ("⅓ tsp" for .375): the list says the same */
    const top = t => t.b == null && same(f) && t.exact != null && Math.abs(t.exact / t.a - 1) > .04 ? t.a : topOf(t);
    const L = read(g, amt, qt), T = L.T, h = L.head, k = L.per ? people : f, m = (t, x = top(t)) => { const c = CANON[t.u]; return c ? { q: x * c[1] * k, u: c[0] } : { q: x * k, u: t.u }; };
    if (!h) {
      const j = T.slice(L.item0).match(new RegExp(`\\b(?:juice|zest|peel|rind)[a-z\\/ ]*?\\b(?:of|from)\\s+(?:about\\s+)?(${N}|${W1})\\b`, "i")); if (j && /\b(lemons?|limes?|oranges?|grapefruits?|clementines?|mandarins?)\b/i.test(g.item)) { const v = /^[a-z]/i.test(j[1]) ? wval(j[1]) : num(j[1]); if (v > 0 && v < 100) return [{ q: v * k, u: "" }]; }
      /* "lemon juice, from 1 lemon": the fruit to buy */
      const fr = /\b(?:juice|zest|segments|peel)\b/i.test(g.item) && T.match(new RegExp(`\\bfrom\\s+(${N})\\s+(?:[a-z]+\\s+){0,3}(lemon|lime|orange|grapefruit)s?\\b`, "i")); if (fr) return [{ q: num(fr[1]) * k, u: fr[2].toLowerCase() }];
      /* the only amount stands behind the name: "vinegar, 1-½ cups" */
      const am = L.tk.filter(t => t.c === "scale" && isMeas(t)); return am.length === 1 && !/\b(?:or|each|from|for|per)\b/i.test(T) ? [m(am[0])] : null;
    }
    if (h.c !== "scale" && !L.per) { const am = h.k === "%" || /^\s*%/.test(T.slice(h.ne)) ? L.tk.filter(t => t.c === "scale" && isMeas(t)) : []; return am.length === 1 ? [m(am[0])] : null; }
    const out = [], i = L.tk.indexOf(h), nx = L.tk[i + 1], more = L.tk.filter(t => t !== h && t.c === "scale" && isMeas(t) && t.s < Math.max(L.item0, h.e + 12) && (t.why === "plus" || /(?:\bplus|\+|\band)\s*$/i.test(T.slice(h.e, t.s))));
    if (h.sub) out.push(m(h, top(h) + h.sub.a / (h.sub.u === "oz" ? 16 : 1000)));
    /* "5 ½ + 1/8 tsp": the unit stands once, at the end */
    else if (!h.k && nx && isMeas(nx) && nx.c === "scale" && /^\s*\+\s*$/.test(T.slice(h.e, nx.s))) return [m({ u: nx.u }, top(h)), m(nx)];
    /* "1 teaspoon-2 tablespoons": the upper end */
    else if (isMeas(h)) out.push(nx && nx.c === "scale" && nx.k === h.k && /^\s*(?:-|–|to)\s*$/.test(T.slice(h.e, nx.s)) ? m(nx) : m(h));
    if (out.length) return out.concat(more.map(t => m(t)));
    if (h.k === "n" && !h.hy && T[h.e] !== "-") return [{ q: top(h) * k, u: h.uw.replace(/^inches$/i, "inch") }]; /* "5 cm piece of ginger" */
    /* a count: the unit word with the size of one package, without the number and without totals */
    let u = "", v = top(h);
    if (!(h.uw && !g.u && h.s === 0 && g.q != null)) {
      const from = h.word ? h.e : g.q != null ? qt.length : h.ne, to = Math.max(from, L.item0 - 1), cut = L.tk.filter(t => t !== h && t.s >= from && t.e <= to && t.c !== "keep"), stop = more.length ? T.slice(from, to).search(/\s*(?:\bplus|\+|\band)\s/i) : -1;
      u = T.slice(from, stop >= 0 ? from + stop : to);
      cut.sort((a, b) => b.s - a.s).forEach(t => { if (t.e - from <= u.length) u = u.slice(0, t.s - from) + "\u0001" + u.slice(t.e - from); });
      u = u.replace(/\u0001\s*(?:in total|total)?/g, "\u0001").replace(/\(([^()]*)\)/g, (w, x) => /\u0001/.test(x) ? (x = x.replace(/[\s,\/=–-]*(?:to\s+|about\s+)?\u0001/g, "").replace(/^[\s,\/]+|[\s,\/]+$/g, ""), /\d/.test(x) ? "(" + x + ")" : "") : w);
      if (/^\s*\+\s*\u0001/.test(u)) { v += cut.reduce((n, t) => n + top(t), 0); u = ""; } /* "1 + 1" */
      u = u.replace(/^\s*(?:to|-|–)\s*[\d\s\/.½⅓⅔¼¾⅛]+/i, "").replace(/\u0001/g, "").replace(/\s+/g, " ").trim();
      /* always the singular, so "3 cloves" and "1 clove" add up; the list writes the plural */
      if (!u && h.uw && g.q == null) u = h.uw; /* "~1 can soup" */
      const w = LABEL.exec(u); if (w) u = u.slice(0, w.index) + plural(w[0], false).toLowerCase() + u.slice(w.index + w[0].length);
    }
    return [{ q: v * k, u }].concat(more.map(t => m(t)));
  }
  const LABEL = new RegExp(`\\b(?:${CONT.slice(3, -1)}|cloves?|slices?|stalks?|heads?|fillets?|leaf|leaves|sprigs?|bunch(?:es)?|sticks?|sheets?|pieces?|cubes?|drops?|pinch(?:es)?|dash(?:es)?|handfuls?|blocks?|rolls?|strands?|threads?|stems?|glass(?:es)?|spoons?|splash(?:es)?|squeezes?|ladles?|scoops?|blades?|portions?|knobs?|teacups?|lemons?|limes?|oranges?|grapefruits?|pints?|quarts?|gallons?|inch(?:es)?)\\b(?!-)`, "i");
  /* a count with its unit word: "3 cans (400 g)", "2 boxes", "1 lemon" */
  const label = (u, x) => { const w = LABEL.exec(u || ""); return w && x > 1.01 ? u.slice(0, w.index) + plural(w[0], true) + u.slice(w.index + w[0].length) : u || ""; };
  const BARE = /^(?:firm|watery|fresh|large|small|medium|ripe|dried)$/i;
  /* the name to show on the list: "½ pounds ground beef" -> "ground beef", because its amount stands beside it */
  function food(g, amt, qt) {
    const L = read(g, amt, qt), h = L.head, item = String(g.item || ""), nx = h && L.tk[L.tk.indexOf(h) + 1];
    if (nx && !h.k && isMeas(nx) && nx.s >= L.item0 && /^\s*\+\s*$/.test(L.T.slice(h.e, nx.s))) return L.T.slice(nx.e, L.note0).trim() || item;
    let n = item; const at = p => { const s = L.T.slice(p, L.note0).replace(/^[.\s]+/, "").replace(/^of\s+/i, "").trim(); return s || item; };
    /* a bracket that only repeats the amount ("(1 kg)", "(400 g in total)") goes too; the size of one ("(170 g)" each) stays */
    const skipBr = e => { const b = /^\.?\s*\([^)]*\)/.exec(L.T.slice(e)); return b && L.tk.some(t => t.s > e && t.e < e + b[0].length) && L.tk.every(t => t.s < e || t.e > e + b[0].length || t.c !== "keep") ? e + b[0].length : e; };
    if (h && h.c === "scale" && h.e > L.item0) {
      if (g.q != null ? isMeas(h) || h.k === "n" && !h.hy && L.T[h.e] !== "-" || h.s === 0 && (h.as !== qt || h.b != null) : h.s >= L.item0 && /^(?:about|around|approx\.?|approximately|~|\s)*$/i.test(L.T.slice(L.item0, h.s))) {
        let e = skipBr((isMeas(h) || h.k === "n" || g.q == null && h.uw && h.u !== "egg") ? h.e : h.ne);
        if (/^\s*(?:-|–|to)\s*\d/.test(L.T.slice(e, L.note0))) { if (nx) e = nx.e; }
        n = at(e);
      }
    }
    const ea = /^ea\.?\s+(?=\S)/i.exec(n); if (ea && g.q != null && n === item) {
      const p = L.item0 + ea[0].length - 1, e = skipBr(p), w = e > p && h && !h.k && h.a >= 1 && L.tk.find(t => t.s > p && t.e < e && /^(?:oz|lb|g|kg)$/.test(t.u || "")); n = at(e);
      /* "4 ea. (24 ounces) fillets": 6 ounces each, for any number of them */
      if (w && !BARE.test(n)) { const o = amount(w.a / h.a, w.b == null ? null : w.b / h.a, w.u), q = o.a + (o.b ? "-" + o.b : "") + " " + o.u; n += ` (${/^\s*(?:\(\s*)?(?:about|around|approx\w*\.?|~)/i.test(L.T.slice(p, w.s)) || h.a > 1 ? "about " : ""}${q} each)`; }
    }
    return BARE.test(n) ? item : n;
  }
  /* a total for the shop: teaspoons ("v") or ounces ("w") in the unit a shopper uses, in halves, thirds, quarters and eighths.
     Up to 5% is rounded silently, up to 6.5% says "about"; anything further off goes to the smaller unit. */
  const FW = [[0, ""], [1, ""]], FH = [[0, ""], [1 / 2, "½"], [1, ""]], FE = F2.filter(x => !/[⅙⅚]/.test(x[1]));
  function coarse(x, least) {
    if (x >= 20) return String(Math.round(x));
    const ex = near(x, FE); if (ex.v > 0 && ex.err < .004 && !(x >= 6 && /[⅛⅜⅝⅞]/.test(ex.s))) return ex.s; /* "14 oz", not "14 ⅛ oz" */
    for (const [from, F] of [[6, FW], [3, FH], [0, F1]]) { const n = x >= from && near(x, F); if (n && n.v > 0 && n.err <= .03) return n.s; }
    return ex.v > 0 && ex.err <= MAXERR ? ex.s : ex.v > 0 && ex.err <= least ? "about " + ex.s : null;
  }
  function total(x, kind, metric) {
    if (!(x > 0)) return "";
    const put = (n, u) => n + " " + (u === "cup" ? plural(u, !/^(?:about )?(?:1|[^\d\s])$/.test(n)) : u); let n;
    if (kind === "w") {
      if (x >= 15.5 && (n = coarse(x / 16, .065))) return put(n, "lb"); if (x >= (metric ? 1 : .24) && (n = coarse(x, .065))) return put(n, "oz");
      const g = x * 28.35; if (metric) return put(g >= 10 ? String(Math.round(g)) : trim(g, g < 1 ? 2 : 1), "g"); /* "2 g" of spice, not 1/14 oz */
      return put(amount(x, null, "oz").a, "oz");
    }
    if (x >= 11.5 && (n = coarse(x / 48, x < 36 ? .065 : .07))) return put(n, "cup");
    /* 4 tsp and 5 tsp are clearer than 1 ⅓ and 1 ⅔ tbsp */
    if (x >= 2.95 && !(x > 3.2 && x < 5.8 && Math.abs(x - 4.5) > .15) && (n = coarse(x / 3, .065))) return put(n, "tbsp");
    return put(x >= 1 && coarse(x, 0) || amount(x, null, "tsp").a, "tsp");
  }

  return { context, num, tokens, amount, one, unitText, plural, unitOf, ing, text, arabic, qty, food, label, total, G, N, same, CONT };
})();
if (typeof window !== "undefined") window.SCALE = SCALE;
