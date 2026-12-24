/* Rose's EATS: reading the ingredients of a recipe the user typed in (Stage 3c).
   The library's 5,306 recipes are classified ahead of time (classes.js). A recipe the user adds is not in that table,
   so this file applies the same Stage 1 rules to it in the app: the patterns come from ownrules.js (generated from
   rules.py / roles.py / build.py / diet.py) and the logic below follows those files line by line. test_own.py runs this
   file on every library recipe and compares the answer with the Python.

   ROWN.classify(r) returns a row shaped like a classes.js row (with its gluten/dairy/eggs/nuts code in a), or null when this browser cannot run the patterns or
   the recipe has no ingredient lines. null always means "not checked": nothing is ever assumed.
   ROWN.known, when set, is a function that says whether an ingredient line names any food the library knows. A line that
   names none ("the usual stuff") cannot be read, so the recipe is never called vegetarian or free of anything. */
(function (root) {
  "use strict";
  const D = root.ROWN_RULES || (typeof require === "function" ? require("./ownrules.js") : null);
  /* Python's \b and \w follow Unicode letters ("consommé" ends at a word boundary); JavaScript's do not. Rewrite both. */
  const WC = "\\p{L}\\p{N}_";
  const WB = "(?:(?<=[" + WC + "])(?![" + WC + "])|(?<![" + WC + "])(?=[" + WC + "]))";
  /* The same two rewrites for European letters, digits and fraction signs only: exact for text that has nothing above U+024F
     but common punctuation and fractions, and far faster than all alphabets. LW is checked against \\p{L}\\p{N} in test_own.py. */
  const LW = "0-9A-Za-z_\\u00aa\\u00b2-\\u00b3\\u00b5\\u00b9-\\u00ba\\u00bc-\\u00be\\u00c0-\\u00d6\\u00d8-\\u00f6\\u00f8-\\u024f\\u2150-\\u2189";
  const LB = "(?:(?<=[" + LW + "])(?![" + LW + "])|(?<![" + LW + "])(?=[" + LW + "]))";
  function conv(src, WB, WC) {
    let o = "", cls = false;
    for (let i = 0; i < src.length; i++) {
      const c = src[i];
      if (c === "\\") { const n = src[++i]; if (n === "b" && !cls) o += WB; else if (n === "w") o += cls ? WC : "[" + WC + "]"; else o += "\\" + n; continue; }
      if (c === "[" && !cls) cls = true; else if (c === "]" && cls) cls = false;
      o += c;
    }
    return o;
  }
  const CACHE = new Map();
  function rx(src, flags) { const k = (flags || "") + "\u0001" + src; let r = CACHE.get(k); if (!r) { r = new RegExp(conv(src, WB, WC), "u" + (flags || "")); CACHE.set(k, r); } return r; }
  /* Plain letters only (most lines): JavaScript's own \b and \w mean the same as Python's there and are many times faster. */
  const ACACHE = new Map(), WIDE = /[^\x00-\x7f]/;
  function ax(src, flags) { const k = (flags || "") + "\u0001" + src; let r = ACACHE.get(k); if (!r) { r = new RegExp(src, (/\\p\{/.test(src) ? "u" : "") + (flags || "")); ACACHE.set(k, r); } return r; }
  const LCACHE = new Map(), OTHER = /[^\x00-\u024f\u2010-\u2027\u2030-\u205e\u2150-\u2189]/;
  function lx(src, flags) { const k = (flags || "") + "\u0001" + src; let r = LCACHE.get(k); if (!r) { r = new RegExp(conv(src, LB, LW), (/\\p\{/.test(src) ? "u" : "") + (flags || "")); LCACHE.set(k, r); } return r; }
  const rt = (src, flags, t) => !WIDE.test(t) ? ax(src, flags) : OTHER.test(t) ? rx(src, flags) : lx(src, flags);
  const search = (src, t) => rt(src, "", t).exec(t);
  const finditer = (src, t) => Array.from(t.matchAll(rt(src, "g", t)));
  const sub = (src, rep, t, fl) => t.replace(rt(src, "g" + (fl || ""), t), typeof rep === "function" ? (...a) => rep(a) : () => rep);
  const fullmatch = (src, t) => rt("^(?:" + src + ")$", "", t).exec(t);
  const norm = s => String(s == null ? "" : s).toLowerCase().replace(/’/g, "'").replace(/\s+/gu, " ").trim();
  const line = x => Array.isArray(x) ? x : [x.q, x.u, x.item, x.note];
  let READY = null;
  /* every pattern, compiled on purpose (own_run.mjs, before the comparison with the Python rules) */
  function compileAll() { [D.FLAVOR, D.FLAVOR2, D.NOTMEAT, D.NONDAIRY, D.LISTBROTH, D.STEAKOF, D.STEP_FLAV, D.DESCRIPTOR, D.CURED, D.CUREDWORD, D.DIET.NEGATED, D.DIET.SERVE, D.DIET.SENTENCE, D.DIET.NOTE_LABEL, D.DIET.NOTE_SEG, D.DIET.NOTE_FOR, D.DIET.NOTE_THE].forEach(p => rx(p)); D.RULES.forEach(x => rx(x[2])); D.PACK_VEG.concat(D.PACK_VEGAN).forEach(x => rx(x[0])); ["FREE", "OPEN", "YES", "MAY", "STEPNOT", "STEPYES", "STEPMAY", "TITLENOT", "TITLEYES"].forEach(n => D.DIET[n].forEach(p => rx(p))); return true; }
  /* can this browser run the patterns at all? The rest is prepared when it is first needed; a failure then leaves the recipe "not checked". */
  function ready() {
    if (READY !== null) return READY;
    try { if (!D) throw new Error("no rules"); new RegExp(conv("\\b\\w", WB, WC), "u"); new RegExp(conv("\\b\\w", LB, LW)); READY = true; } catch (e) { READY = false; api.error = e; }
    return READY;
  }

  /* ---- rules.py ---- */
  const OTHERFLESH = () => new Set(D.OTHERFLESH);
  function savoury(r) { let n = 0; for (const x of r.i) { const t = norm(line(x)[2]); if (search(D.SAVOURY, t) && !t.includes("mincemeat")) n++; } return n >= 2; }
  const uncured = item => { const t = norm(item); return search(D.CURED, t) ? sub(D.CURED, a => a[1] + " cured", t) : t; };
  const noPorkCured = r => r.i.some(x => search(D.CURED, norm(x[2]))) && !r.i.some(x => lineHits(uncured(x[2]), x[3], false)[0].some(h => h[0] === "pork"));
  function lineHits(item, note, meatMince) {
    let t = norm(item);
    for (const [p, to] of D.REWRITE) t = sub(p, /^\\(\d)$/.test(to) ? a => a[+to[1]] : to, t);
    if (!search("mince ?pies?", t)) t = sub("\\bmince ?meat\\b", meatMince ? "minced meat" : " ", t);
    if (note && search(D.STOCKWORD, norm(note)) && fullmatch("(" + D.ANIMALS + ")s?", t)) t = t + ", " + norm(note);
    const flav = new Set();
    for (const m of finditer(D.FLAVOR, t)) flav.add(m[1]);
    for (const m of finditer(D.FLAVOR2, t)) flav.add(m[1]);
    if (search(D.LISTBROTH, t)) { for (const m of finditer("\\b(" + D.ANIMALS + ")\\b", t)) flav.add(m[1]); t = "broth"; }
    let t2 = sub(D.FLAVOR, " ", t); t2 = sub(D.FLAVOR2, " ", t2); t2 = sub(D.NOTMEAT, " ", t2);
    t2 = sub(D.STEAKOF, a => a[1], t2);
    const t3 = sub(D.NONDAIRY, " ", t2);
    let hits = new Map(); const seen = new Set(); let beefword = null;
    for (const [g, s, p] of D.RULES) {
      if (seen.has(g)) continue;
      const m = search(p, g === "dairy" ? t3 : t2);
      if (m) { hits.set(g + "|" + s, [g, s]); seen.add(g); if (g === "beef") beefword = m[0]; }
    }
    if (search("\\b(lobster|crayfish|crab|shrimp|prawn|anchovy) butter\\b", t)) hits.set("dairy|dairy", ["dairy", "dairy"]);
    const groups = new Set([...hits.values()].map(h => h[0]));
    const other = OTHERFLESH();
    if (hits.has("beef|steak") && fullmatch("steaks?", beefword || "") && [...groups].some(g => other.has(g)) && !search("\\b(beef|ox)\\b", t2)) hits.delete("beef|steak");
    if (groups.has("unspecified meat") && [...groups].some(g => g !== "unspecified meat" && (D.MEATGROUPS.includes(g) || D.SEAGROUPS.includes(g)))) for (const [k, h] of [...hits]) if (h[0] === "unspecified meat") hits.delete(k);
    return [[...hits.values()], flav];
  }
  function nameHits(r) { const [h] = lineHits(noPorkCured(r) ? sub(D.CUREDWORD, " ", norm(r.n)) : r.n, "", false); return new Set(h.map(x => x[0])); }
  const flavGroup = w => Object.prototype.hasOwnProperty.call(D.FLAVGROUP, w) ? D.FLAVGROUP[w] : "other animal product";
  function stepFlavour(step) {
    let t = norm(step); t = sub(D.NOTMEAT, " ", t); const out = [];
    for (const m of finditer(D.STEP_STOCK, t)) out.push([m[0], flavGroup(m[1])]);
    for (const m of finditer(D.STEP_FLAV, sub(D.STEP_STOCK, " ", t))) out.push([m[1], flavGroup(m[1])]);
    return out;
  }
  function unreadable(item) {
    let t = norm(item); t = sub("\\(.*?\\)", " ", t); t = sub("[\\d.,/\\-–½¼¾]+", " ", t); t = sub(D.DESCRIPTOR, " ", t);
    return sub("[^a-zà-ÿ]", "", t).length < 3;
  }
  function packaged(r) {
    const vegq = new Set(), veganq = new Set(), sweet = !savoury(r);
    for (const x of r.i) {
      const t = norm(line(x)[2]);
      if (search("\\bsee above\\b|\\brecipe\\b|\\bhomemade\\b(?! or)", t)) continue;
      for (const [p, name] of D.PACK_VEG) if (search(p, t) && (!name.startsWith("jarred mincemeat") || sweet)) vegq.add(name);
      for (const [p, name] of D.PACK_VEGAN) if (search(p, t)) veganq.add(name);
    }
    return [[...vegq].sort(), [...veganq].sort()];
  }

  /* ---- roles.py ---- */
  function unitAmount(u) {
    const m = fullmatch("\\s*(\\d+(?:[.,]\\d+)?)?\\s*([½¼¾⅓⅔⅛])?(?:\\s*(?:-|–|to)\\s*(\\d+(?:[.,]\\d+)?)\\s*([½¼¾⅓⅔⅛])?)?\\s*([a-z]+)\\.?\\s*", u);
    if (!m || !(m[1] || m[2])) return null;
    const num = s => parseFloat(String(s || "0").replace(",", "."));
    const a = num(m[1]) + (D.VULGAR[m[2]] || 0);
    const b = (m[3] || m[4]) ? num(m[3]) + (D.VULGAR[m[4]] || 0) : a;
    return [(a + b) / 2, m[5]];
  }
  function grams(q, u, item, note) {
    const t = norm(item); u = String(u || "").toLowerCase().trim();
    if (q == null && u) { const ua = unitAmount(u); if (ua) { q = ua[0]; u = ua[1]; } }
    const m = search(D.INLINE, t);
    if (m) {
      const a = parseFloat(m[1].replace(",", ".")), b = m[2] ? parseFloat(m[2].replace(",", ".")) : a;
      const w = (a + b) / 2 * D.G_PER[m[3]];
      const each = search("\\bea\\.|\\beach\\b", t);
      return w * ((each && q) ? q : 1);
    }
    if (q == null) return null;
    const u0 = u ? u.split(/\s+/u)[0] : "";
    if (Object.prototype.hasOwnProperty.call(D.G_PER, u0)) return q * D.G_PER[u0];
    if (u0 === "cup" || u0 === "cups") return q * 140;
    if (u0 === "can" || u0 === "tin" || u0 === "jar") return q * 140;
    if (u0 === "package" || u0 === "packet" || u0 === "pack") return q * 340;
    if (["slice", "slices", "strip", "strips", "rasher", "rashers"].includes(u0)) return q * (search("bacon|pancetta|streaky", t) ? 15 : search("ham|prosciutto|salami", t) ? 25 : 30);
    if (["", "piece", "pieces", "large", "small", "medium", "whole"].includes(u0)) {
      if (search(D.SLICED, t) && search("sausage|sucuk|chorizo|salami|pepperoni|kielbasa|wurst", t)) return q * 10;
      if (search(D.SLICED, t) && search("\\bslices? ", t)) return q * (search("bacon|pancetta", t) ? 15 : 25);
      for (const src of [t, norm(note || "")]) for (const [p, g] of D.PIECE) if (src && search(p, src)) return q * g;
    }
    return null;
  }
  function roles(r) {
    const per = new Map(), flav = new Set(), mm = savoury(r), garnish = new Set(D.GARNISH_SUBS), FLESH = new Set(D.FLESH);
    for (const x of r.i) {
      const [q, u, item, note] = line(x);
      const [hits, f] = lineHits(uncured(item), note, mm); f.forEach(w => flav.add(w));
      const opt = !!search(D.OPTIONAL, sub("\\(optional:[^)]*\\)", " ", norm(String(item == null ? "" : item) + " " + (note || ""))));
      for (const [g, s] of hits) {
        let d = per.get(g); if (!d) { d = { subs: new Set(), g: 0, known: false, allopt: true, lines: 0, garn: true }; per.set(g, d); }
        if (!garnish.has(g + "|" + s) || (g === "fish" && !search(D.FISH_GARNISH, norm(item)))) d.garn = false;
        d.subs.add(s); d.lines++;
        if (!opt) d.allopt = false;
        if (FLESH.has(g)) { const w = grams(q, u, item, note); if (w != null) { d.g += w; d.known = true; } }
      }
    }
    const named = nameHits(r), serv = r.s || 4;
    for (const [g, d] of per) {
      if (!FLESH.has(g)) { d.role = "present"; continue; }
      if (d.allopt) { d.role = "minor"; d.why = "optional or garnish"; }
      else if (named.has(g)) { d.role = "main"; d.why = "named in title"; }
      else if (d.known && (d.g >= 225 || d.g / serv >= 55)) { d.role = "main"; d.why = "amount"; }
      else if (d.known && d.g < 115 && d.g / serv < 30) { d.role = "minor"; d.why = "small amount"; }
      else if (d.garn) { d.role = "minor"; d.why = "cured or garnish type, not in title"; }
      else { d.role = "main"; d.why = d.known ? "middling amount" : "amount unknown"; }
    }
    let solid = false;
    for (const [g, d] of per) if (FLESH.has(g) && d.role === "main" && ["named in title", "amount", "middling amount"].includes(d.why)) solid = true;
    for (const [g, d] of per) if (FLESH.has(g) && d.why === "amount unknown") { if (solid) { d.role = "minor"; d.why = "amount not given, another protein is the main"; } else d.why = "amount not given, only protein in the dish"; }
    return [per, flav];
  }

  /* ---- diet.py: gluten, dairy, eggs, nuts ---- */
  const T = () => D.DIET;
  const negated = t => sub(T().NEGWORD, " ", sub(T().NEGATED, "\u0001", t));
  function noteText(note) {
    const d = T(); let t = norm(note); t = t.replace(rt(d.NOTE_LABEL, "", t), " ");
    t = sub(d.NOTE_SEG, a => a[1] || "", t); t = sub(d.NOTE_FOR, " ", t); return sub(d.NOTE_THE, " ", t);
  }
  function lineText(item, note) { const n = note ? noteText(note) : ""; return negated(norm(item) + (n.trim() ? ", " + n : "")); }
  function lineState(k, text) {
    const d = T(), t = sub(d.FREE[k], " ", text), o = sub(d.OPEN[k], " ", t);
    return search(d.YES[k], o) ? 2 : (o !== t || search(d.MAY[k], o)) ? 1 : 0;
  }
  function stepHeads(k, lines, title) {
    const d = T(), key = d.KEYS[k], out = new Set();
    for (const t of lines) for (const m of finditer(d.FREE[k], t)) for (const h of d.HEADS[k]) if (search("\\b" + h + "\\b", m[0])) out.add(h);
    const hs = [...out];
    if (key === "g" && !out.has("flour") && lines.some(t => search(d.PLANT_FLOUR, t))) hs.push("flour");
    for (const h of d.OWN_NAME[k]) if (!hs.includes(h) && search("\\b" + h + "\\b", title)) hs.push(h);
    return hs.sort((a, b) => b.length - a.length || (a < b ? -1 : 1));
  }
  function stepState(k, steps, hs, lines) {
    const d = T(); let best = 0;
    const plant = d.KEYS[k] === "d" && !hs.includes("milk") && lines.some(t => search(d.PLANT_MILK, t)), hx = hs.length ? "\\b(?:" + hs.join("|") + ")\\b" : "";
    for (const st of steps) {
      let t = sub(d.STEPNOT[k], " ", sub(d.FREE[k], " ", norm(st))); if (hx) t = sub(hx, " ", t);
      for (const s of t.split(rt(d.SENTENCE, "", t))) {
        let s2 = negated(s);
        if (plant) { const s3 = sub("\\bmilk\\b", " ", s2); if (s3 !== s2) best = 1; s2 = s3; }
        if (search(d.STEPYES[k], s2)) { if (!search(d.SERVE, s2)) return 2; best = 1; }
        else if (search(d.STEPMAY[k], s2)) best = 1;
      }
    }
    return best;
  }
  /* The class code of one recipe: a character, as in classes.js. blind: a line could not be read. */
  function dietCode(r, blind) {
    const d = T(), lines = r.i.map(x => lineText(String(x[2]).replace(/^\s*goats\s*$/i, "goat cheese"), x[3])), title = norm(r.n); let v = 0;
    d.KEYS.forEach((key, k) => {
      let s = Math.max(0, ...lines.map(t => lineState(k, t)));
      if (s < 2) s = Math.max(s, stepState(k, r.stHeld || r.st, stepHeads(k, lines, title), lines));
      if (s === 0 && (blind || search(d.TITLEYES[k], sub(d.FREE[k], " ", sub(d.TITLENOT[k], " ", title))))) s = 1;
      v = v * 3 + s;
    });
    return v;
  }
  const codeChar = v => { const c = String.fromCharCode(D.DIET.CODE0 + v); return c === "\\" ? "~" : c; };

  /* ---- build.py: classify_recipe + finish ---- */
  /* Short names a person types that say too little or name a product: the answer stays open instead of "does not contain it".
     Only for recipes the person typed in; library lines are longer and are read by the Python rules. */
  const TERSE = {
    g: "self[- ]?rais(?:ing|ed)|self[- ]?rising|whole ?meal|whole ?wheat|elbows?|(?<!egg |taco |pie |tart |nut )shells|angel hair|bow[- ]?ties|alphabets|stars|kecap|satay|gravy|seitan|filo|phyllo",
    d: "(?:semi|full|half)?[- ]?skimmed(?! ?(?:soy|oat))|full[- ]fat|2 ?%|yog|laughing cow|babybel|philadelphia|half and half|caesar|ranch",
    e: "marsh ?mallows?|caesar|aioli|meringues?",
    n: "satay|pesto|nutella|praline|mixed fruit and nut",
    veg: "(?<!chicken |turkey |duck )(?:thighs?|wings?|drumsticks?|ribs?|spare ?ribs|cutlets?|tenderloins?|giblets|trotters?|shanks?|mince)|knorr|oxo|maggi|(?:stock|bouillon) (?:cubes?|pots?|powder)|jelly|jell-?o|caesar(?: dressing)?|demi[- ]?glace|p[aâ]t[eé]|kimchi|gravy|worcester(?:shire)?|marsh ?mallows?|gummies|dripping|suet"
  };
  const PLAIN_OK = "vegetable|vegan|vegetarian|veggie|meat[- ]?free|dairy[- ]?free|gluten[- ]?free|soy|soya|coconut|oat|almond|tofu|tempeh|mushroom|cauliflower|quorn|tvp";
  function terse(k, r) { return r.i.some(x => { const t = norm(x[2]); return search("(?<![\\w-])(?:" + TERSE[k] + ")(?![\\w-])", t) && !search("\\b(?:" + PLAIN_OK + ")\\b", t); }); }
  function classify(r0) {
    if (!r0 || !ready()) return null;
    const r = { n: String(r0.n || ""), s: r0.s, i: (r0.i || []).map(line).map(x => [x[0], x[1], String(x[2] == null ? "" : x[2]), x[3] == null ? "" : String(x[3])]).filter(x => x[2] !== "(no ingredients)"), st: r0.stHeld || r0.st || [] };
    if (!r.i.length) return null;
    try {
      const [per, flav] = roles(r);
      const main = D.FLESH.filter(g => per.has(g) && per.get(g).role === "main").sort();
      const minor = D.FLESH.filter(g => per.has(g) && per.get(g).role === "minor").sort();
      const fl = [...new Set([...flav].map(flavGroup))].filter(g => !main.includes(g) && !minor.includes(g)).sort();
      const subs = {}; main.concat(minor).forEach(g => subs[g] = [...per.get(g).subs].sort());
      const bad = r.i.filter(x => unreadable(x[2]) || (api.known && !api.known(x[2])));
      const code0 = dietCode(r, bad.length > 0), typed = !!r0.mine, open = (k, v) => v === 0 && typed && terse(k, r) ? 1 : v,
        code = open("g", Math.floor(code0 / 27)) * 27 + open("d", Math.floor(code0 / 9) % 3) * 9 + open("e", Math.floor(code0 / 3) % 3) * 3 + open("n", code0 % 3), dv = Math.floor(code / 9) % 3, ev = Math.floor(code / 3) % 3, eggs = ev === 2, dairy = dv === 2;
      const honey = r.i.some(x => { const t = norm(x[2]); return search("\\bhoney\\b", t) && !search("honeydew|honeycomb candy|black honey|asal eswed", t); });
      const present = new Set([...main, ...minor, ...fl]), FLESH = new Set(D.FLESH), NOFLAG = new Set(D.NOFLAG);
      const named = [...nameHits(r)].filter(g => FLESH.has(g) && !NOFLAG.has(g) && !present.has(g));
      const sav = savoury(r);
      let stepg = new Set(); const notPork = noPorkCured(r);
      for (let st of r.st) { if (main.length) st = sub("(?<!beef )\\bsteaks?\\b", " ", String(st), "i"); if (notPork) st = sub(D.CUREDWORD, " ", norm(st)); const [h] = lineHits(st, "", sav); h.forEach(x => { if (FLESH.has(x[0])) stepg.add(x[0]); }); }
      stepg = [...stepg].filter(g => !present.has(g) && !NOFLAG.has(g)).sort();
      const stepf = new Map();
      for (const st of r.st) for (const [w, g] of stepFlavour(st)) { if (present.has(g) || stepg.includes(g)) continue; if (g === "other animal product" && present.size) continue; if (!stepf.has(g)) stepf.set(g, w); }
      const stock = r.i.some(x => { const t = norm(x[2]); return search(D.UNSPEC_STOCK, t) && !search(D.STOCK_SOURCE, t); });
      const [vegq, veganq] = packaged(r);
      const flag = !!(named.length || stepg.length || stepf.size || bad.length || (stock && !(main.length || minor.length)) || (vegq.length && !(main.length || minor.length || fl.length)) || (typed && terse("veg", r)));
      const animal = main.length || minor.length || fl.length;
      const veg = !animal && !flag, plain = veg && !eggs && !dairy && !honey, vegan = plain && !dv && !ev;
      const o = {};
      if (main.length) o.m = main; if (minor.length) o.n = minor; if (fl.length) o.f = fl;
      const fg = [...new Set([...named, ...stepg, ...stepf.keys()])].sort(); if (fg.length) o.fg = fg;
      if (Object.keys(subs).length) o.s = subs;
      if (eggs) o.e = 1; if (dairy) o.d = 1; if (honey) o.h = 1;
      if (veg) o.veg = 1; if (vegan && !veganq.length) o.vegan = 1;
      if (flag) o.flag = "1";
      /* u: an ingredient could not be identified at all (a line with no name on it, or a stock with no source). Only then is
         "this recipe does not contain X" left open; the other reasons for a flag concern vegetarian and vegan only. */
      if (bad.length || (stock && !(main.length || minor.length))) o.u = 1;
      if (plain && veganq.length) o.vq = veganq;
      o.a = codeChar(code);
      return o;
    } catch (e) { return null; }
  }
  const api = { compileAll, LW, classify, ready, known: null };
  root.ROWN = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
