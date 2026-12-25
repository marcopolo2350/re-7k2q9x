/* v5.25.0 English / العربية.
   How it works (nothing about the stored recipes, ingredients, Favorites, Pantry, grocery list, plan, bookmarks or
   cooking history changes when the language changes):
   - The app keeps building every screen in English from the same data with the same identifiers. A display layer then
     shows each piece of text in Arabic: interface text from ar/ui.js, recipe text from ar/c*.js (the whole library,
     translated sentence by sentence with every number, temperature and unit checked against the English; see
     docs/RELEASE-5.25.0.md). Recipe text is looked up by a fingerprint of the exact English sentence, so the English
     itself is never shipped twice.
   - Ingredient lines are rebuilt as amount + Arabic unit + Arabic ingredient, and directions are translated before the
     servings scaler and the unit converter see them; both understand the Arabic unit words, so scaling and
     conversions keep working.
   - Your own recipes and notes are never translated (marked data-noi18n); they stay exactly as you typed them.
   - Everything is bundled with the app and cached for offline use. No translation service, account or key.
   This file is loaded before units.js so its page watcher runs before the unit converter's. */
"use strict";
const LANG = (() => {
  const KEY = "re-lang";
  let cur = "en"; try { cur = localStorage.getItem(KEY) === "ar" ? "ar" : "en"; } catch (e) {}
  const UI = Object.create(null), UIT = Object.create(null), C = new Map();
  const MISS = new Set(); let missOn = false;
  /* cyrb53: the same function builds the data files (tools/i18n_build.py) */
  function h(str) {
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0, ch; i < str.length; i++) { ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507); h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507); h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }
  const numTpl = s => s.replace(/\d+(?:[.,:]\d+)*/g, "{#}");
  /* interface strings with numbers are stored as templates ("Showing {#} of {#} recipes"); empty values mean "not text" */
  function addUI(o) { for (const k in o) { const v = o[k]; if (!v) continue; if (k.includes("{#}")) UIT[k] = v; else { UI[k] = v; if (/\d/.test(k)) UIT[numTpl(k)] = v; } } }
  function addC(o) { for (const k in o) C.set(k, o[k]); }
  /* recipe text by its exact English; the book and some cards capitalise the first letter ("Onion" for "onion") */
  const content = s => { let v = C.get(h(s)); if (v == null && s) { const f = s.charAt(0), g = f === f.toUpperCase() ? f.toLowerCase() : f.toUpperCase(); if (g !== f) v = C.get(h(g + s.slice(1))); } return v; };
  /* ---------- Arabic units (the same words the translations use) ---------- */
  const UAR = { packs: ["عبوة", "عبوات"], pack: ["عبوة", "عبوات"], packets: ["كيس", "أكياس"], packages: ["عبوة", "عبوات"], fillet: ["شريحة فيليه", "شرائح فيليه"], fillets: ["شريحة فيليه", "شرائح فيليه"], heads: ["رأس", "رؤوس"], bag: ["كيس", "أكياس"], bags: ["كيس", "أكياس"], qt: ["كوارت", "كوارت"], drop: ["قطرة", "قطرات"], drops: ["قطرة", "قطرات"], carton: ["علبة كرتون", "علب كرتون"], cartons: ["علبة كرتون", "علب كرتون"], jars: ["برطمان", "برطمانات"], bottle: ["زجاجة", "زجاجات"], bottles: ["زجاجة", "زجاجات"], box: ["علبة", "علب"], boxes: ["علبة", "علب"], bunches: ["حزمة", "حزم"], sprigs: ["عرق", "عروق"], stalks: ["عود", "أعواد"], squares: ["مربع", "مربعات"], envelope: ["ظرف", "ظروف"], envelopes: ["ظرف", "ظروف"], tins: ["علبة", "علب"], tin: ["علبة", "علب"], ounce: ["أونصة", "أونصات"], cup: ["كوب", "أكواب"], cups: ["كوب", "أكواب"], tbsp: ["ملعقة كبيرة", "ملاعق كبيرة"], tablespoon: ["ملعقة كبيرة", "ملاعق كبيرة"], tablespoons: ["ملعقة كبيرة", "ملاعق كبيرة"],
    tsp: ["ملعقة صغيرة", "ملاعق صغيرة"], teaspoon: ["ملعقة صغيرة", "ملاعق صغيرة"], teaspoons: ["ملعقة صغيرة", "ملاعق صغيرة"], oz: ["أونصة", "أونصات"], ounce: ["أونصة", "أونصات"], ounces: ["أونصة", "أونصات"],
    "fl oz": ["أونصة سائلة", "أونصات سائلة"], lb: ["رطل", "أرطال"], lbs: ["رطل", "أرطال"], pound: ["رطل", "أرطال"], pounds: ["رطل", "أرطال"], g: ["جرام", "جرام"], gram: ["جرام", "جرام"], grams: ["جرام", "جرام"],
    kg: ["كيلوجرام", "كيلوجرام"], ml: ["مل", "مل"], l: ["لتر", "لترات"], L: ["لتر", "لترات"], liter: ["لتر", "لترات"], liters: ["لتر", "لترات"], litre: ["لتر", "لترات"], litres: ["لتر", "لترات"],
    pint: ["باينت", "باينت"], pints: ["باينت", "باينت"], quart: ["كوارت", "كوارت"], quarts: ["كوارت", "كوارت"], gallon: ["جالون", "جالونات"], gallons: ["جالون", "جالونات"],
    in: ["بوصة", "بوصات"], inch: ["بوصة", "بوصات"], inches: ["بوصة", "بوصات"], cm: ["سم", "سم"], mm: ["مم", "مم"], cl: ["سنتيلتر", "سنتيلتر"], dl: ["ديسيلتر", "ديسيلتر"],
    clove: ["فص", "فصوص"], cloves: ["فص", "فصوص"], can: ["علبة", "علب"], cans: ["علبة", "علب"], stick: ["إصبع", "أصابع"], sticks: ["إصبع", "أصابع"], pinch: ["رشة", "رشات"], slice: ["شريحة", "شرائح"], slices: ["شريحة", "شرائح"],
    egg: ["بيضة", "بيضات"], eggs: ["بيضة", "بيضات"], jar: ["برطمان", "برطمانات"], head: ["رأس", "رؤوس"], stalk: ["عود", "أعواد"], bunch: ["حزمة", "حزم"], package: ["عبوة", "عبوات"], packet: ["كيس", "أكياس"], dash: ["رشة", "رشات"], handful: ["حفنة", "حفنات"], piece: ["قطعة", "قطع"], pieces: ["قطعة", "قطع"], sprig: ["عرق", "عروق"], leaf: ["ورقة", "أوراق"], leaves: ["ورقة", "أوراق"] };
  const FRV = { "½": .5, "⅓": 1 / 3, "⅔": 2 / 3, "¼": .25, "¾": .75, "⅛": .125, "⅜": .375, "⅝": .625, "⅞": .875, "⅙": 1 / 6, "⅚": 5 / 6 };
  const qval = q => { q = String(q).trim(); let m; if ((m = q.match(/^(\d+)\s*([½⅓⅔¼¾⅛⅜⅝⅞⅙⅚])$/))) return +m[1] + FRV[m[2]]; if (FRV[q] != null) return FRV[q]; if ((m = q.match(/^(\d+)\s+(\d+)\/(\d+)$/))) return +m[1] + m[2] / m[3]; if ((m = q.match(/^(\d+)\/(\d+)$/))) return m[1] / m[2]; const r = q.match(/(\d+(?:\.\d+)?)\s*$/); return r ? +r[1] : 1; };
  /* Arabic plural after a number: 3-10 whole units take the plural, everything else the singular (Egyptian recipe style) */
  function unitAr(u, q) { const w = UAR[u] || UAR[String(u).toLowerCase()]; if (!w) { const t = content(String(u)) || UI[u]; return t || null; } const v = q == null ? 1 : qval(q); return v >= 3 && v <= 10 && Math.abs(v - Math.round(v)) < 1e-9 ? w[1] : w[0]; }
  /* ---------- translating one piece of text ---------- */
  const DAYS = { Sunday: "الأحد", Monday: "الاثنين", Tuesday: "الثلاثاء", Wednesday: "الأربعاء", Thursday: "الخميس", Friday: "الجمعة", Saturday: "السبت", Sun: "الأحد", Mon: "الاثنين", Tue: "الثلاثاء", Wed: "الأربعاء", Thu: "الخميس", Fri: "الجمعة", Sat: "السبت" };
  const MONTHS = { January: "يناير", February: "فبراير", March: "مارس", April: "أبريل", May: "مايو", June: "يونيو", July: "يوليو", August: "أغسطس", September: "سبتمبر", October: "أكتوبر", November: "نوفمبر", December: "ديسمبر", Jan: "يناير", Feb: "فبراير", Mar: "مارس", Apr: "أبريل", Jun: "يونيو", Jul: "يوليو", Aug: "أغسطس", Sep: "سبتمبر", Sept: "سبتمبر", Oct: "أكتوبر", Nov: "نوفمبر", Dec: "ديسمبر" };
  const DATE_RX = new RegExp("^(?:(" + Object.keys(DAYS).join("|") + "),?\\s+)?(" + Object.keys(MONTHS).join("|") + ")\\s+(\\d{1,2})(?:,\\s*(\\d{4}))?$");
  const QTY = "(?:\\d+(?:\\.\\d+)?(?:\\s+\\d+\\/\\d+)?|\\d+\\/\\d+|\\d*[½⅓⅔¼¾⅛⅜⅝⅞⅙⅚])(?:\\s*[-–]\\s*(?:\\d+(?:\\.\\d+)?|\\d*[½⅓⅔¼¾⅛⅜⅝⅞⅙⅚]))?";
  const ING_RX = new RegExp("^(" + QTY + ")?\\s*(" + Object.keys(UAR).sort((a, b) => b.length - a.length).map(u => u.replace(/ /g, "\\s+")).join("|") + ")?\\.?\\s+(.+)$", "i");
  /* the ingredient and its note at the end of a line: "unsalted butter, softened", "almonds, blanched, whole" */
  function itemTail(rest) {
    let v = content(rest); if (v != null) return v;
    for (let i = rest.indexOf(", "); i >= 0; i = rest.indexOf(", ", i + 1)) {
      const a = content(rest.slice(0, i)); if (a == null) continue;
      const n = rest.slice(i + 2); let note = content(n);
      if (note == null) { const parts = n.split(", ").map(x => content(x) || UI[x]); if (parts.every(Boolean)) note = parts.join("، "); }
      if (note == null) note = tr1(n, 2); if (note == null) continue;
      return a + "، " + note;
    }
    return null;
  }
  /* an amount part: numbers, fractions, ranges, brackets and unit words ("8 tbsp (113 g)", "1 cup plus 2 tbsp") */
  const UNIT_KEYS = Object.keys(UAR).sort((a, b) => b.length - a.length);
  function amountAr(a) {
    let firstQ = (a.match(/\d+(?:\.\d+)?(?:\s+\d+\/\d+)?|\d+\/\d+|[½⅓⅔¼¾⅛⅜⅝⅞⅙⅚]/) || [null])[0];
    let out = a.replace(/\ba pinch\b/gi, "رشة").replace(/\b(plus|and|or|to|each|about|heaped|level|scant|generous|large|small|medium)\b/gi, w => ({ plus: "و", and: "و", or: "أو", to: "إلى", each: "لكل", about: "حوالي", heaped: "ممتلئة", level: "مسطحة", scant: "ناقصة قليلًا", generous: "وافرة", large: "كبيرة", small: "صغيرة", medium: "متوسطة" })[w.toLowerCase()]);
    out = out.replace(new RegExp("(\\d+(?:\\.\\d+)?(?:\\s+\\d+\\/\\d+)?|\\d+\\/\\d+|\\d*[½⅓⅔¼¾⅛⅜⅝⅞⅙⅚])?(\\s*)\\b(" + UNIT_KEYS.map(u => u.replace(/ /g, "\\s+")).join("|") + ")\\b\\.?", "gi"),(m, q, sp, u) => (q || "") + (q ? " " : sp) + (unitAr(u, q || firstQ) || u));
    return /[A-Za-z]/.test(out.replace(/°\s*[FC]/g, "")) ? null : out;
  }
  const LEAD = { about: "حوالي", approximately: "حوالي", approx: "حوالي", rounded: "مكوّرة", heaped: "ممتلئة", heaping: "ممتلئة", scant: "ناقصة قليلًا", generous: "وافرة", tiny: "صغيرة جدًا", large: "كبيرة", small: "صغيرة", level: "مسطحة" };
  const NUMW = { one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", "half an": "½", "half a": "½" };
  function ingLine(s) {
    /* "1 1/2 cups all-purpose flour, sifted" -> amount, unit, ingredient, note; the ingredient is found from the end */
    /* a leading word ("about 1 cup", "Rounded 1/2 teaspoon") or a number written as a word ("Two 8-ounce packages") */
    const lw = s.match(/^(about|approximately|approx\.?|rounded|heaped|heaping|scant|generous|tiny)\s+(.+)$/i);
    if (lw) { const r = ingLine(lw[2]); if (r) return LEAD[lw[1].toLowerCase().replace(".", "")] + " " + r; }
    const nw = s.match(/^(one|two|three|four|five|six|half an|half a)\s+(.+)$/i);
    if (nw) { const w = NUMW[nw[1].toLowerCase()]; const r = ingLine(w + " " + nw[2]); if (r) return r; }
    if (!/^[\d½⅓⅔¼¾⅛⅜⅝⅞⅙⅚]/.test(s)) return null;
    /* "5 -inch piece fresh ginger": the number is the size, so it goes with the inch, never as a count */
    const dim = s.match(/^([\d½⅓⅔¼¾⅛⅜⅝⅞⅙⅚][\d\s\/½⅓⅔¼¾⅛⅜⅝⅞⅙⅚.]*?)\s*(-\s*(?:inch(?:es)?|in\.?|cm|centimet(?:er|re)s?)\b.*)$/i);
    if (dim) { const it = itemTail(dim[2]) || content(dim[2]); if (it) { const rx = /(^|\s|ب)(ال)?(بوصة|سم)(?![ء-ي])/; if (rx.test(it)) return it.replace(rx, (w, pre, al, u) => (pre === "ب" ? "ب" : pre) + (pre === "ب" ? "" : "") + dim[1].trim() + " " + u); } }
    for (let i = s.indexOf(" "); i > 0; i = s.indexOf(" ", i + 1)) {
      const it = itemTail(s.slice(i + 1)); if (it == null) continue;
      const am = amountAr(s.slice(0, i).trim()); if (am == null) continue;
      return am + " " + it;
    }
    return null;
  }
  /* ingredient lines for another number of servings: the Arabic is the published line's Arabic with the same new amounts
     (scale.js decides them once, from the English), found here by the English text the page shows */
  const SCL = new Map(); let sclBusy = false;
  const wordsAr = u => [...new Set([].concat(UAR[u] || [], { cup: ["كوبًا", "كوبا"], g: ["جرامات", "جم"], kg: ["كيلوجرامات", "كجم", "كيلو"], ml: ["ملليلتر"], egg: ["بيض"], l: ["لترًا"], lb: ["رطلًا"], stick: ["إصبعًا"] }[u] || []))];
  const SCALEW = { forms: {}, unitAr };
  ["cup", "tbsp", "tsp", "oz", "fl oz", "lb", "g", "kg", "ml", "cl", "dl", "l", "pint", "quart", "gallon", "clove", "can", "stick", "egg", "package"].forEach(u => { SCALEW.forms[u] = wordsAr(u); });
  function addScaled(r, f) {
    if (cur !== "ar" || !r || !r.E.length) return;
    if (SCL.size > 3000) SCL.clear();
    const tk = r.tk || r.L.tk, put = (en, from, to) => {
      const was = r.T.slice(from, to).trim(); en = String(en || "").trim(); if (!en || en === was) return;
      const fn = () => { let a; sclBusy = true; try { a = tr(was); } finally { sclBusy = false; } if (a === was) return null; const t = tk.filter(x => x.s >= from && x.e <= to); return SCALE.arabic(a, t, r.E.filter(x => t.includes(x.t)), f, SCALEW).text; };
      SCL.set(en, fn); SCL.set(en.charAt(0).toUpperCase() + en.slice(1), fn);
    };
    put(r.text, 0, r.T.length);
    if (r.L) { const i0 = r.L.item0, n0 = r.L.note0, h = r.L.head; if (i0) put(r.amt, 0, i0); put(r.item, Math.max(i0, h && h.e > i0 ? h.e : 0), n0); if (r.note) put(r.note, n0 + 2, r.T.length); }
  }
  /* every text of your own recipes (names, descriptions, ingredients, notes, directions): never translated, anywhere */
  let MINE = new Set(), MINESIG = "";
  function mine() {
    try {
      const L = typeof S !== "undefined" && Array.isArray(S.mine) ? S.mine : []; const sig = L.length + ":" + JSON.stringify(L).length;
      if (sig !== MINESIG) { MINESIG = sig; MINE = new Set(); const add = x => { x = String(x || "").trim(); if (x) MINE.add(x); };
        L.forEach(m => { add(m.n); add(m.d); add(m.gf); add(m.story); (m.st || []).forEach(add); (m.ing || []).forEach(add); const r = typeof R_ === "function" ? R_(m.id) : null; if (r) { (r.i || []).forEach(g => { add(g.item); add(g.note); try { add(ingText(g, 1)); } catch (e) {} }); (r.st || []).forEach(add); } }); }
    } catch (e) {}
    return MINE;
  }
  function tr(s) {
    if (!s || !/[A-Za-z]/.test(s)) return s;
    if (mine().has(String(s).trim())) return s;
    const lead = s.match(/^\s*/)[0], trail = s.match(/\s*$/)[0], core = s.trim();
    const t = tr1(core); return t == null ? s : lead + t + trail;
  }
  const QU_RX = new RegExp("^(" + QTY + ")\\s*(" + Object.keys(UAR).sort((a, b) => b.length - a.length).map(u => u.replace(/ /g, "\\s+")).join("|") + ")\\.?$", "i");
  function tr1(core, depth) {
    depth = depth || 0; if (depth > 3) return null; let m0;
    const sl = sclBusy ? null : SCL.get(core); if (sl) { const a = sl(); if (a) return a; }
    if (!sclBusy && core.startsWith("• ") && SCL.has(core.slice(2))) { const a = SCL.get(core.slice(2))(); if (a) return "• " + a; } /* shared text */
    let v = UI[core]; if (v != null) return v;
    v = content(core); if (v != null) return v;
    if (/\d/.test(core)) { const tp = UIT[numTpl(core)]; if (tp != null) { const ns = core.match(/\d+(?:[.,:]\d+)*/g); let i = 0; return tp.replace(/\{#\}/g, () => ns[i++] || ""); } }
    if (/[½⅓⅔¼¾⅛⅜⅝⅞⅙⅚]/.test(core)) { const rx = /\d+\s?[½⅓⅔¼¾⅛⅜⅝⅞⅙⅚]|[½⅓⅔¼¾⅛⅜⅝⅞⅙⅚]|\d+(?:[.,:]\d+)*/g, tp = UIT[core.replace(rx, "{#}")]; if (tp != null) { const ns = core.match(rx); let i = 0; return tp.replace(/\{#\}/g, () => ns[i++] || ""); } } /* "1 ½ sheets" */
    /* a note after its ingredient, as the Cookbook writes it: ", reserved" */
    if (core.startsWith(", ")) { const r = tr1(core.slice(2), depth + 1); if (r != null) return "، " + r; }
    /* "salmon steaks (about 6 oz each)" on the grocery list */
    m0 = core.match(/^(.+) \((about )?([\d½⅓⅔¼¾⅛⅜⅝⅞ -]+) (oz|lb|g|kg) each\)$/); if (m0) { const r = tr1(m0[1], depth + 1), u = m0[4] === "kg" ? "كيلوجرام" : unitAr(m0[4], m0[3]); if (r != null && u) return r + " (" + (m0[2] ? "حوالي " : "") + m0[3] + " " + u + " للواحدة)"; }
    const dm = core.match(DATE_RX); if (dm) return (dm[1] ? DAYS[dm[1]] + " " : "") + dm[3] + " " + MONTHS[dm[2]] + (dm[4] ? " " + dm[4] : "");
    v = ingLine(core); if (v) return v;
    /* an amount on its own, as some notes are ("1 oz each", "8 ounces each", "about 16 squares") */
    if (/^[\d½⅓⅔¼¾⅛⅜⅝⅞⅙⅚]/.test(core) && core.length < 40) { const am = amountAr(core); if (am != null) return am; }
    /* an amount with a unit on its own ("240 ml", "2 cups"), as the unit converter shows it */
    m0 = core.match(QU_RX); if (m0) { const u = unitAr(m0[2], m0[1]); if (u) return m0[1] + " " + u; }
    /* a leading symbol or emoji (💡, •, ✓, ▶, ★, numbers like "3."): translate the rest */
    let m = core.match(/^([^A-Za-z(]+?)\s*([A-Za-z(].*)$/s);
    if (m && m[1].trim()) { const r = tr1(m[2], depth + 1); if (r != null) return m[1].trim().replace(/,/g, "،").replace(/;/g, "؛") + " " + r; }
    /* trailing punctuation or symbols */
    m = core.match(/^(.*?[A-Za-z)])\s*([.:;,!?…→›»✕×+]+|\s[^A-Za-z]{1,3})$/s);
    if (m) { const r = tr1(m[1], depth + 1); if (r != null) return r + m[2].replace(/\?/g, "؟").replace(/;/g, "؛").replace(/,/g, "،"); }
    /* "Label: text" where the label is interface text ("Food safety: …", "Photo: …", "Swap: …") */
    m0 = core.match(/^([A-Za-z][A-Za-z0-9' ]{0,28}):\s+(.+)$/s);
    if (m0) { const L = UI[m0[1]] != null ? UI[m0[1]] : tr1(m0[1], depth + 1); if (L != null) { const r = tr1(m0[2], depth + 1); if (r != null || UI[m0[1]] != null) return L + ": " + (r != null ? r : m0[2]); } }
    /* an ingredient with its note, without an amount ("dark brown sugar, packed") */
    if (core.length < 160) { v = itemTail(core); if (v != null) return v; }
    /* a source name in brackets, then a sentence: "(Joy of Baking). Ingredient amounts …" */
    m0 = core.match(/^(\([^()]*\)[.,;:]?\s*)(.+)$/s); if (m0) { const r = tr1(m0[2], depth + 1); if (r != null) return m0[1] + r; }
    /* "X +3 more", "for X (Tue)", "Prep closer to the day for X" */
    m0 = core.match(/^(.+?)\s+\+(\d+) more$/); if (m0) { const r = tr1(m0[1], depth + 1); if (r != null) return r + " +" + m0[2] + " " + (UI["more"] || "أخرى"); }
    m0 = core.match(/^(.+?)\s+\((Sun|Mon|Tue|Wed|Thu|Fri|Sat)\)$/); if (m0) { const r = tr1(m0[1], depth + 1); if (r != null) return r + " (" + DAYS[m0[2]] + ")"; }
    /* several sentences: each one on its own */
    if (/\.\s+[A-Z]/.test(core) && core.length < 900) { const parts = core.split(/(?<=\.)\s+(?=[A-Z])/); if (parts.length > 1) { const out = parts.map(p => tr1(p.trim(), depth + 1)); if (out.every(x => x != null)) return out.join(" "); } }
    /* the unit converter's label: "2 cups, tap to convert" */
    if (/, tap to convert$/.test(core)) { const r = tr1(core.slice(0, -16), depth + 1); return (r != null ? r : core.slice(0, -16)) + "، اضغط للتحويل"; }
    /* interface text around a recipe name: "Continue cooking Simple Spaghetti", "Open Basbousa", "Koshari · saved" */
    if (core.length < 240) {
      for (let i = core.indexOf(" "); i > 0; i = core.indexOf(" ", i + 1)) {
        const L = core.slice(0, i), R = core.slice(i + 1);
        if (UI[L] != null) { const c = content(R); if (c != null) return UI[L] + " " + c; }
        if (UI[R] != null) { const c = content(L); if (c != null) return c + " " + UI[R]; }
        const L2 = L.replace(/:$/, ""); if (L2 !== L && UI[L2] != null) { const c = content(R); if (c != null) return UI[L2] + ": " + c; }
      }
    }
    /* "Italian · 30 min · Around the world" and similar */
    for (const sep of [" · ", " — ", " – ", " | ", " / "]) if (core.includes(sep)) { const parts = core.split(sep); const out = parts.map(p => /[A-Za-z]/.test(p) ? tr1(p.trim(), depth + 1) : p.trim()); if (out.every(x => x != null)) return out.join(sep === " / " ? " / " : sep); }
    if (missOn) MISS.add(core);
    return null;
  }
  /* numbers and amounts inside Arabic text are kept in their written order ("1 1/2", "350°F (175°C)", "2-3") */
  /* a whole number followed by a fraction ("1 1/2", "1½") would be shown in the wrong order inside Arabic text, so it is
     kept together; amounts followed by a unit are left to the unit converter, which shows them in their own box */
  const AR_UNITS = "أونصة سائلة|ملعقة كبيرة|ملاعق كبيرة|ملعقة صغيرة|ملاعق صغيرة|كيلوجرام|جرام|ملليلتر|مل|لتر|لترات|أكواب|كوب|أونصة|أونصات|أرطال|رطل|بوصة|بوصات|سم|مم|باينت|كوارت|جالون";
  const ISO_RX = new RegExp("(\\d+\\s+\\d+\\/\\d+|\\d+\\s*[½⅓⅔¼¾⅛⅜⅝⅞⅙⅚])(?!\\s*(?:" + AR_UNITS + "))", "g");
  const iso = s => s.replace(ISO_RX, "⁦$1⁩");
  /* ---------- the page watcher ---------- */
  const ORIG = new WeakMap(), SET = new WeakMap();
  const SKIPT = new Set(["SCRIPT", "STYLE", "TEXTAREA", "NOSCRIPT", "CODE", "TITLE"]);
  const ATTRS = ["placeholder", "aria-label", "title", "alt"];
  const skipEl = el => { for (let e = el; e; e = e.parentElement) { if (SKIPT.has(e.tagName) || e.isContentEditable) return true; if (e.hasAttribute && e.hasAttribute("data-noi18n")) return true; } return false; };
  function doText(n) {
    const v = n.nodeValue;
    /* a lone English comma or semicolon between two translated pieces */
    if (v && /^\s*[,;]\s*$/.test(v) && SET.get(n) !== v && !(n.parentElement && skipEl(n.parentElement))) { const o = v.replace(",", "،").replace(";", "؛"); ORIG.set(n, v); SET.set(n, o); n.nodeValue = o; return; }
    if (!v || !/[A-Za-z]/.test(v)) return;
    if (SET.get(n) === v) return;
    if (n.parentElement && skipEl(n.parentElement)) return;
    const t = tr(v); if (t === v) return;
    const out = iso(t); ORIG.set(n, v); SET.set(n, out); n.nodeValue = out;
  }
  function doAttrs(el) {
    for (const a of ATTRS) { const v = el.getAttribute(a); if (!v || !/[A-Za-z]/.test(v)) continue; const k = "i18n" + a; if (el[k] === v) continue; const t = tr(v); if (t !== v) { el["o" + k] = v; el[k] = t; el.setAttribute(a, t); } }
    if (el.tagName === "INPUT" && /^(button|submit)$/.test(el.type) && el.value && /[A-Za-z]/.test(el.value) && el.i18nvalue !== el.value) { const t = tr(el.value); if (t !== el.value) { el.oi18nvalue = el.value; el.i18nvalue = t; el.value = t; } }
  }
  function walk(root) {
    if (cur !== "ar" || !root) return;
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 || SKIPT.has(root.tagName)) return;
    if (skipEl(root)) return;
    doAttrs(root);
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, { acceptNode: n => n.nodeType === 1 ? (SKIPT.has(n.tagName) || (n.hasAttribute("data-noi18n")) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) : NodeFilter.FILTER_ACCEPT });
    let n; while ((n = tw.nextNode())) { if (n.nodeType === 3) doText(n); else doAttrs(n); }
  }
  let mo = null;
  function watch() {
    if (mo) return;
    mo = new MutationObserver(ms => {
      if (cur !== "ar") return;
      for (const m of ms) {
        if (m.type === "characterData") doText(m.target);
        else if (m.type === "attributes") { if (m.target.nodeType === 1 && !skipEl(m.target)) doAttrs(m.target); }
        else m.addedNodes.forEach(walk);
      }
    });
    mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  /* back to English: put every original text back */
  function restore(root) {
    const tw = document.createTreeWalker(root || document.documentElement, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n; while ((n = tw.nextNode())) {
      if (n.nodeType === 3) { if (ORIG.has(n) && SET.get(n) === n.nodeValue) { n.nodeValue = ORIG.get(n); SET.delete(n); } }
      else { for (const a of ATTRS) { const k = "i18n" + a; if (n[k] && n.getAttribute(a) === n[k]) { n.setAttribute(a, n["o" + k]); n[k] = null; } } if (n.i18nvalue && n.value === n.i18nvalue) { n.value = n.oi18nvalue; n.i18nvalue = null; } }
    }
  }
  /* ---------- data files ---------- */
  const DATA = typeof I18N_FILES !== "undefined" ? I18N_FILES : { ui: "ar/ui.js", c: [] };
  let loading = null;
  const loadScript = src => new Promise((ok, bad) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => bad(new Error("could not load " + src)); document.head.appendChild(s); });
  function load() { if (!loading) loading = Promise.all([DATA.ui].concat(DATA.c).map(loadScript)).then(() => { readyData = true; }); return loading; }
  let readyData = false;
  /* ---------- switching ---------- */
  function applyDir() {
    const ar = cur === "ar"; const d = document.documentElement;
    d.lang = ar ? "ar" : "en"; d.dir = ar ? "rtl" : "ltr"; document.body && document.body.classList.toggle("lang-ar", ar);
  }
  async function set(l) {
    l = l === "ar" ? "ar" : "en"; if (l === cur && (l === "en" || readyData)) return;
    if (l === "ar") { document.body.classList.add("lang-loading"); try { await load(); } catch (e) { document.body.classList.remove("lang-loading"); if (typeof toast === "function") toast("Arabic could not be loaded. Check the connection once, then it works offline."); return false; } document.body.classList.remove("lang-loading"); }
    cur = l; try { localStorage.setItem(KEY, l); } catch (e) {}
    applyDir();
    if (l === "ar") { watch(); walk(document.documentElement); }
    else restore();
    try { if (typeof render === "function") render(true); } catch (e) {}
    try { if (typeof refreshAfterLang === "function") refreshAfterLang(); } catch (e) {}
    dispatchEvent(new CustomEvent("langchange", { detail: l }));
    return true;
  }
  /* the watcher always exists from here on (before units.js creates its own), so in Arabic the text is translated
     before the unit converter looks at it; while English is shown it does nothing */
  watch();
  /* start in Arabic when chosen before */
  if (cur === "ar") { applyDir(); load().then(() => walk(document.documentElement)).catch(() => {}); }
  return {
    cur: () => cur, set, load, tr: s => cur === "ar" ? tr(String(s)) : String(s), trAlways: tr, h, addUI, addC, content, unitAr, addScaled, scaleWords: SCALEW, iso, walk, restore,
    recipeName: r => r && !r.mine && content(r.n) || "", isMine: t => mine().has(String(t || "").trim()), ready: () => readyData,
    miss: { on() { missOn = true; MISS.clear(); }, off() { missOn = false; }, list: () => [...MISS] },
    stats: () => ({ ui: Object.keys(UI).length, content: C.size })
  };
})();
