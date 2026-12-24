/* Unit conversion menus.
   Every measurement shown anywhere in the app (ingredient lists, directions, cook mode, tips, book pages, swaps)
   becomes a tappable amount with a small ▾. Tapping it opens a menu of conversions: °F/°C, US volume (tsp, tbsp,
   fl oz, cup, pint, quart, gallon) and metric volume (ml, L), weight (g, kg, oz, lb), length (in, cm, mm), and,
   where the ingredient is known, volume <-> weight (e.g. cups of flour <-> grams). The page text is not changed until
   a conversion is chosen, so copying, sharing, search and the tests read the recipe exactly as written; "Original"
   puts it back. Works on whatever the app renders, by watching the page for new text. Loaded last. */
"use strict";
(function () {
  const FR = { "½": .5, "⅓": 1 / 3, "⅔": 2 / 3, "¼": .25, "¾": .75, "⅛": .125, "⅜": .375, "⅝": .625, "⅞": .875, "⅙": 1 / 6, "⅚": 5 / 6 };
  const FRC = "½⅓⅔¼¾⅛⅜⅝⅞⅙⅚";
  const NUM = `(?:\\d+(?:\\.\\d+)?\\s+\\d+\\/\\d+|\\d+\\s*[${FRC}]|\\d+\\/\\d+|\\d+(?:\\.\\d+)?|[${FRC}])`;
  /* unit word -> [dimension, factor to base (ml, g, °, cm)] */
  const U = [
    [/^(?:teaspoons?|tsps?\.?)$/i, "v", 4.92892, "tsp"],
    [/^(?:tablespoons?|tbsps?\.?|tbs\.?|tbls?\.?)$/i, "v", 14.7868, "tbsp"],
    [/^(?:fluid\s+ounces?|fl\.?\s*oz\.?)$/i, "v", 29.5735, "fl oz"],
    [/^cups?$/i, "v", 236.588, "cup"],
    [/^(?:pints?|pt\.?)$/i, "v", 473.176, "pint"],
    [/^(?:quarts?|qts?\.?)$/i, "v", 946.353, "quart"],
    [/^(?:gallons?|gal\.?)$/i, "v", 3785.41, "gallon"],
    [/^(?:millilit(?:er|re)s?|mls?)$/i, "v", 1, "ml"],
    [/^(?:centilit(?:er|re)s?|cl)$/i, "v", 10, "cl"],
    [/^(?:decilit(?:er|re)s?|dl)$/i, "v", 100, "dl"],
    [/^(?:lit(?:er|re)s?|l)$/i, "v", 1000, "L"],
    [/^(?:grams?|g|gr)$/i, "w", 1, "g"],
    [/^(?:kilograms?|kilos?|kg)$/i, "w", 1000, "kg"],
    [/^(?:ounces?|oz\.?)$/i, "w", 28.3495, "oz"],
    [/^(?:pounds?|lbs?\.?)$/i, "w", 453.592, "lb"],
    [/^(?:inch(?:es)?|in\.)$/i, "len", 2.54, "in"],
    [/^(?:centimet(?:er|re)s?|cm)$/i, "len", 1, "cm"],
    [/^(?:millimet(?:er|re)s?|mm)$/i, "len", .1, "mm"],
    [/^sticks?$/i, "v", 118.294, "stick"],
    /* v5.25.0: the Arabic unit words used by the Arabic recipe text (i18n.js) */
    [/^(?:أونصة سائلة|أونصات سائلة)$/, "v", 29.5735, "fl oz"],
    [/^(?:كوب|أكواب|كوبًا|كوبا)$/, "v", 236.588, "cup"],
    [/^(?:ملعقة كبيرة|ملاعق كبيرة)$/, "v", 14.7868, "tbsp"],
    [/^(?:ملعقة صغيرة|ملاعق صغيرة)$/, "v", 4.92892, "tsp"],
    [/^(?:أونصة|أونصات)$/, "w", 28.3495, "oz"],
    [/^(?:رطل|أرطال)$/, "w", 453.592, "lb"],
    [/^(?:كيلوجرام|كيلوجرامات|كجم)$/, "w", 1000, "kg"],
    [/^(?:جرام|جرامات|جم)$/, "w", 1, "g"],
    [/^(?:مل|ملليلتر)$/, "v", 1, "ml"],
    [/^(?:لتر|لترات)$/, "v", 1000, "L"],
    [/^(?:بوصة|بوصات)$/, "len", 2.54, "in"],
    [/^سم$/, "len", 1, "cm"],
    [/^مم$/, "len", .1, "mm"],
    [/^باينت$/, "v", 473.176, "pint"],
    [/^كوارت$/, "v", 946.353, "quart"],
    [/^(?:جالون|جالونات)$/, "v", 3785.41, "gallon"]
  ];
  const UW = "أونصة سائلة|أونصات سائلة|ملعقة كبيرة|ملاعق كبيرة|ملعقة صغيرة|ملاعق صغيرة|كيلوجرامات|كيلوجرام|كجم|جرامات|جرام|جم|ملليلتر|مل|لترات|لتر|أكواب|كوبًا|كوبا|كوب|أونصات|أونصة|أرطال|رطل|بوصات|بوصة|سم|مم|باينت|كوارت|جالونات|جالون|fluid\\s+ounces?|fl\\.?\\s*oz\\.?|teaspoons?|tablespoons?|tbsps?\\.?|tbls?\\.?|tbs\\.?|tsps?\\.?|cups?|pints?|pt\\.|quarts?|qts?\\.?|gallons?|gal\\.?|millilit(?:er|re)s?|centilit(?:er|re)s?|decilit(?:er|re)s?|lit(?:er|re)s?|mls?|cl|dl|l|kilograms?|kilos?|kg|grams?|gr|g|ounces?|oz\\.?|pounds?|lbs?\\.?|inch(?:es)?|in\\.|centimet(?:er|re)s?|millimet(?:er|re)s?|cm|mm|sticks?";
  const TEMP = `(?:\\s*°\\s*|\\s*º\\s*|\\s+degrees?\\s+|\\s*degrees?\\s*)(F(?:ahrenheit|arenheit|arenheight|ahrenheight)?|C(?:elsius|elcius|entigrade)?)?(?![a-z])`;
  const RX = new RegExp(
    `(${NUM})(?:\\s*(-|–|to|إلى|x|×)\\s*(${NUM}))?(?:(${TEMP})|(?:\\s*-\\s*|\\s*)(${UW})(?![a-zA-Z\u0600-\u06FF])|(?=\\s+(?:(?:baking|glass|metal|square|round|rectangular|casserole|cake|loaf|springform|tart|pie|sheet|roasting)\\s+)*(?:pans?|dish(?:es)?|tins?)\\b))`, "gi");
  const QUICK = new RegExp(`[0-9${FRC}]`);
  const numOf = s => {
    s = String(s).trim(); let m;
    if ((m = s.match(/^(\d+)\s*([½⅓⅔¼¾⅛⅜⅝⅞⅙⅚])$/))) return +m[1] + FR[m[2]];
    if (FR[s] != null) return FR[s];
    if ((m = s.match(/^(\d+(?:\.\d+)?)\s+(\d+)\/(\d+)$/))) return +m[1] + m[2] / m[3];
    if ((m = s.match(/^(\d+)\/(\d+)$/))) return m[2] > 0 ? m[1] / m[2] : NaN;
    return parseFloat(s);
  };
  /* grams per US cup, matched against the ingredient name (longest key first) */
  const DENS = {
    "water": 237, "milk": 245, "buttermilk": 245, "evaporated milk": 252, "condensed milk": 306, "coconut milk": 240,
    "heavy cream": 238, "whipping cream": 238, "cream": 238, "half-and-half": 242, "half and half": 242,
    "yogurt": 245, "yoghurt": 245, "sour cream": 230, "broth": 240, "stock": 240, "juice": 248, "wine": 236,
    "vinegar": 240, "soy sauce": 255, "oil": 218, "butter": 227, "ghee": 218, "samna": 218, "shortening": 205,
    "honey": 340, "maple syrup": 315, "syrup": 330, "molasses": 337, "corn syrup": 328,
    "sugar": 200, "granulated sugar": 200, "white sugar": 200, "caster sugar": 200, "brown sugar": 213,
    "powdered sugar": 120, "confectioners": 120, "icing sugar": 120,
    "flour": 125, "all-purpose flour": 125, "bread flour": 127, "whole wheat flour": 120, "cake flour": 114,
    "almond flour": 96, "rice flour": 158, "cornmeal": 138, "cornstarch": 128, "corn starch": 128, "semolina": 167,
    "cocoa": 85, "oats": 90, "rolled oats": 90, "rice": 185, "quinoa": 170, "lentils": 192, "bulgur": 140,
    "couscous": 173, "freekeh": 160, "salt": 288, "kosher salt": 240, "baking soda": 220, "baking powder": 192,
    "cheddar": 113, "mozzarella": 113, "shredded cheese": 113, "parmesan": 100, "feta": 150, "cream cheese": 232,
    "ricotta": 246, "chocolate chips": 170, "walnuts": 117, "pecans": 109, "almonds": 143, "pistachios": 123,
    "peanuts": 146, "pine nuts": 135, "hazelnuts": 135, "cashews": 137, "peanut butter": 258, "tahini": 240,
    "raisins": 145, "dates": 147, "shredded coconut": 85, "coconut": 85, "peas": 145, "corn": 165, "beans": 180,
    "chickpeas": 165, "fava beans": 170, "tomato sauce": 245, "tomato paste": 262, "crushed tomatoes": 240,
    "ketchup": 270, "mayonnaise": 220, "mustard": 250, "coffee": 237, "sesame seeds": 144, "breadcrumbs": 108,
    "bread crumbs": 108, "panko": 50, "spinach": 30, "molokhia": 60, "pasta": 100, "macaroni": 105, "noodles": 80
  };
  const DKEYS = Object.keys(DENS).sort((a, b) => b.length - a.length);
  /* the ingredient named first after the amount wins ("2 cups semolina with 2 cups cornmeal" is semolina); longest name on a tie */
  /* v5.25.0: Arabic names for the most common entries, so conversions by weight work in Arabic too */
  const DAR = [["دقيق متعدد الاستخدامات", "all-purpose flour"], ["دقيق", "flour"], ["سكر بودرة", "powdered sugar"], ["سكر بني", "brown sugar"], ["سكر", "sugar"], ["زبدة", "butter"], ["سمنة", "ghee"], ["زيت", "oil"], ["حليب مكثف", "condensed milk"], ["حليب", "milk"], ["ماء", "water"], ["مياه", "water"], ["كريمة", "cream"], ["زبادي", "yogurt"], ["عسل", "honey"], ["أرز", "rice"], ["رز", "rice"], ["سميد", "semolina"], ["نشا", "cornstarch"], ["كاكاو", "cocoa"], ["شوفان", "oats"], ["ملح", "salt"], ["مرق", "broth"], ["عصير", "juice"], ["خل", "vinegar"], ["عدس", "lentils"], ["برغل", "bulgur"], ["كسكسي", "couscous"], ["بيكنج صودا", "baking soda"], ["بيكنج باودر", "baking powder"], ["فريك", "freekeh"]];
  const densFor = s => { if (/[؀-ۿ]/.test(s || "")) { const t = String(s); let bi = Infinity, bk = null; for (const [a, e] of DAR) { const i = t.indexOf(a); if (i >= 0 && i < bi) { bi = i; bk = e; } } return bk && DENS[bk] != null ? DENS[bk] : null; } s = " " + String(s || "").toLowerCase() + " "; let bi = Infinity, bk = null; for (const k of DKEYS) { const i = s.indexOf(k); if (i >= 0 && (i < bi || (i === bi && k.length > bk.length))) { bi = i; bk = k; } } return bk ? DENS[bk] : null; };
  /* targets offered per dimension */
  const TV = [["tsp", 4.92892], ["tbsp", 14.7868], ["fl oz", 29.5735], ["cup", 236.588], ["pint", 473.176], ["quart", 946.353], ["gallon", 3785.41], ["ml", 1], ["L", 1000]];
  const TW = [["g", 1], ["kg", 1000], ["oz", 28.3495], ["lb", 453.592]];
  const TL = [["in", 2.54], ["cm", 1], ["mm", .1]];
  const PLU = { stick: "sticks", cup: "cups", pint: "pints", quart: "quarts", gallon: "gallons" };
  const US = new Set(["tsp", "tbsp", "cup", "pint", "quart", "gallon"]);
  function frac(x) {
    if (x >= 20) return String(Math.round(x));
    if (x < .12) return String(+x.toPrecision(2));
    const F = [[0, ""], [.125, "⅛"], [.25, "¼"], [1 / 3, "⅓"], [.375, "⅜"], [.5, "½"], [.625, "⅝"], [2 / 3, "⅔"], [.75, "¾"], [.875, "⅞"], [1, ""]];
    let w = Math.floor(x + 1e-9), fr = x - w, b = F[0], d = 9;
    for (const f of F) { const dd = Math.abs(fr - f[0]); if (dd < d) { d = dd; b = f; } }
    if (b[0] === 1) w++;
    return (w ? String(w) : "") + (b[1] ? (w ? " " : "") + b[1] : "") || "0";
  }
  function dec(x) {
    if (x >= 1000) return String(Math.round(x / 5) * 5);
    if (x >= 100) return String(Math.round(x));
    if (x >= 10) return String(Math.round(x * 2) / 2);
    return String(+x.toFixed(x < 1 ? 2 : 1));
  }
  const fmtV = (x, u) => (US.has(u) ? frac(x) : dec(x));
  const lab = (x, u) => (PLU[u] && x > 1.01 && fmtV(x, u) !== "1" ? PLU[u] : u);
  const unitOf = w => { const t = w.replace(/\s+/g, " ").trim(); for (const u of U) if (u[0].test(t)) return u; return null; };
  /* options for one parsed measurement */
  function options(m) {
    const out = [];
    const show = (a, b, u) => fmtV(a, u) + (b != null ? m.sep + fmtV(b, u) : "") + " " + lab(b != null ? b : a, u);
    if (m.dim === "t" && m.u === "?") {
      const r = (v, f) => String(Math.round(f ? (v - 32) * 5 / 9 : v * 9 / 5 + 32));
      const rr = f => r(m.a, f) + (m.b != null ? "–" + r(m.b, f) : "");
      return [[rr(true) + "°C", "if this is °F", "qC"], [rr(false) + "°F", "if this is °C", "qF"]];
    }
    if (m.dim === "t") {
      const c = v => (m.u === "F" ? (v - 32) * 5 / 9 : v * 9 / 5 + 32);
      const to = m.u === "F" ? "C" : "F";
      const r = v => String(Math.round(c(v)));
      out.push([`${r(m.a)}${m.b != null ? "–" + r(m.b) : ""}°${to}`, to === "C" ? "Celsius" : "Fahrenheit", "t" + to]);
      if (m.u === "F" && m.a >= 250 && m.a <= 550) {
        const g = v => Math.max(1, Math.min(10, Math.round((v - 250) / 25)));
        out.push([`Gas mark ${g(m.a)}${m.b != null && g(m.b) !== g(m.a) ? "–" + g(m.b) : ""}`, "UK oven setting", "gas"]);
      }
      if (m.u === "C" && m.a >= 120 && m.a <= 290) {
        const g = v => Math.max(1, Math.min(10, Math.round((v * 9 / 5 + 32 - 250) / 25)));
        out.push([`Gas mark ${g(m.a)}${m.b != null && g(m.b) !== g(m.a) ? "–" + g(m.b) : ""}`, "UK oven setting", "gas"]);
      }
      return out;
    }
    const base = v => v * m.f, add = (list, note) => {
      for (const [u, f] of list) {
        if (u === m.lab) continue;
        const a = base(m.a) / f, b = m.b != null ? base(m.b) / f : null;
        if (a < .01 || a > 1e6) continue;
        if (US.has(u) && (a < .12 && u !== "tsp" || (u === "gallon" && a < .25) || (u === "pint" && a < .25) || (u === "quart" && a < .25))) continue;
        if (u === "kg" && a < .1 || u === "L" && a < .1 || u === "tsp" && a > 12 || u === "tbsp" && (a > 24 || a < .25) || (u === "lb" || u === "oz") && a < .1) continue;
        out.push([show(a, b, u), note, u]);
      }
    };
    if (m.dim === "v") { add(TV, ""); if (m.d) { const g = { f: m.d / 236.588 }; addX(g, TW, "by weight"); } }
    else if (m.dim === "w") { add(TW, ""); if (m.d) { const g = { f: 236.588 / m.d }; addX(g, TV, "by volume"); } }
    else if (m.dim === "len") add(TL, "");
    function addX(g, list, note) {
      for (const [u, f] of list) {
        const a = base(m.a) * g.f / f, b = m.b != null ? base(m.b) * g.f / f : null;
        if (a < .05 || a > 1e5) continue;
        if (US.has(u) && u !== "tsp" && u !== "tbsp" && u !== "cup") continue;
        if (u === "kg" && a < .1 || (u === "lb" || u === "oz") && a < .1) continue;
        if (u === "tsp" && a > 6 || u === "tbsp" && (a < .5 || a > 8) || u === "cup" && a < .2) continue;
        out.push([show(a, b, u), "≈ " + note, "x" + u]);
      }
    }
    return out;
  }
  /* parse one regex match into a measurement, or null when it is not one */
  function parse(mt, after) {
    const a = numOf(mt[1]), b = mt[3] ? numOf(mt[3]) : null, sep = /[x×]/.test(mt[2] || "") ? " × " : "–";
    if (!isFinite(a) || (b != null && !isFinite(b))) return null;
    if (mt[4] != null) {
      if (sep !== "–") return null;
      let u = (mt[5] || "").charAt(0).toUpperCase();
      const raw = mt[4];
      if (!u) u = a >= 275 ? "F" : a >= 100 && !/^\s*(?:angle|turn|rotat)/i.test(after) ? "?" : null;
      if (!u) return null;
      return { dim: "t", u, a, b, sep };
    }
    const w = mt[6];
    if (!w) return mt[3] && sep === " × " && a <= 30 && b <= 30 ? { dim: "len", f: 2.54, lab: "in", a, b, sep } : null;
    const u = unitOf(w); if (!u) return null;
    if (u[3] === "stick" && !/butter|margarine|shortening/i.test(after.slice(0, 40))) return null;
    if (u[1] === "len" && a > 60) return null;
    if (sep !== "–" && u[1] !== "len") return null;
    const m = { dim: u[1], f: u[2], lab: u[3], a, b, sep };
    if (m.dim === "v" || m.dim === "w") m.d = densFor(after.slice(0, 60));
    return m;
  }
  const SKIP = new Set(["SCRIPT", "STYLE", "TEXTAREA", "INPUT", "SELECT", "OPTION", "NOSCRIPT", "SVG", "CANVAS", "TITLE", "HEAD", "CODE"]);
  function skipNode(n) {
    for (let e = n.parentElement; e; e = e.parentElement) {
      if (SKIP.has(e.tagName) || e.isContentEditable || (e.classList && (e.classList.contains("uc") || e.classList.contains("ucm") || e.classList.contains("noconv")))) return true;
    }
    return false;
  }
  let MS = [];
  function wrapText(node) {
    const t = node.nodeValue; if (!t || !QUICK.test(t)) return;
    RX.lastIndex = 0; let mt, last = 0, frag = null;
    while ((mt = RX.exec(t))) {
      const pre = t.slice(Math.max(0, mt.index - 1), mt.index);
      const retry = () => { RX.lastIndex = mt.index + mt[1].length; };
      const pre2 = t.slice(Math.max(0, mt.index - 4), mt.index);
      const okPre = (/[x×]/.test(pre) && /^\d/.test(mt[1])) || (pre === "/" && !/\d\s*\/$/.test(pre2)) || /fan$/i.test(pre2);
      if (/[A-Za-z0-9.\/]/.test(pre) && !okPre) { retry(); continue; }
      const after = t.slice(mt.index + mt[0].length);
      const after2 = after.length < 8 && node.parentElement ? after + " " + (node.parentElement.textContent || "").slice(0, 120) : after;
      const m = parse(mt, after2); if (!m || !options(m).length) { retry(); continue; }
      frag = frag || document.createDocumentFragment();
      frag.appendChild(document.createTextNode(t.slice(last, mt.index)));
      const s = document.createElement("span");
      s.className = "uc"; s.setAttribute("role", "button"); s.tabIndex = 0;
      s.setAttribute("aria-haspopup", "menu"); s.setAttribute("aria-label", mt[0].trim() + ", tap to convert");
      s.dataset.ui = String(MS.length); MS.push(m); s.dataset.o = mt[0];
      s.dataset.key = m.dim + ":" + (m.u || m.lab || ""); s.dataset.ctx = after.split(/[\n•]/)[0].slice(0, 40).toLowerCase().replace(/[^a-z]+/g, " ").trim().slice(0, 40);
      s.textContent = mt[0];
      frag.appendChild(s); last = mt.index + mt[0].length;
    }
    if (!frag) return;
    frag.appendChild(document.createTextNode(t.slice(last)));
    const par = node.parentNode;
    par.replaceChild(frag, node);
    const rid = ridOf(par);
    if (rid != null) { const sv = memGet()[rid]; if (sv) par.querySelectorAll(".uc[data-key]:not([data-c])").forEach(el => { const tk = sv[keyOf(el, rid)]; if (!tk) return; const o = options(MS[+el.dataset.ui]).find(x => x[2] === tk); if (o) pick(el, o[0]); }); }
  }
  function scan(root) {
    if (!root) return;
    if (root.nodeType === 3) { if (!skipNode(root)) wrapText(root); return; }
    if (root.nodeType !== 1 || SKIP.has(root.tagName)) return;
    if (root.closest && root.closest(".uc,.ucm,.noconv,[contenteditable=true]")) return;
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: n => (QUICK.test(n.nodeValue) && !skipNode(n) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT)
    });
    const list = []; let n; while ((n = tw.nextNode())) list.push(n);
    list.forEach(wrapText);
  }
  /* styles */
  const css = document.createElement("style");
  css.textContent = `.uc{display:inline-flex;align-items:center;gap:3px;vertical-align:baseline;cursor:pointer;white-space:nowrap;padding:0 5px 0 7px;margin:0 1px;line-height:1.45;border:1px solid color-mix(in srgb,currentColor 24%,transparent);border-radius:999px;background:color-mix(in srgb,currentColor 4%,transparent);font:inherit;-webkit-tap-highlight-color:transparent;transition:background .15s,border-color .15s;position:relative}
.uc::before{content:"";position:absolute;inset:-7px -2px}
.uc::after{content:"";width:5px;height:5px;margin:0 1px 2px 2px;border-right:1.6px solid currentColor;border-bottom:1.6px solid currentColor;transform:rotate(45deg);opacity:.55;flex:none}
.uc:hover,.uc:focus-visible,.uc.open{border-color:color-mix(in srgb,currentColor 45%,transparent);background:color-mix(in srgb,currentColor 9%,transparent);outline:none}
.uc.cv{border-color:color-mix(in srgb,var(--acc,#B0523A) 60%,transparent);background:color-mix(in srgb,var(--acc,#B0523A) 11%,transparent);font-weight:600}
.uc.cv::after{opacity:.85}
.ucm{position:fixed;z-index:100000;min-width:200px;max-width:min(320px,calc(100vw - 16px));max-height:min(60vh,420px);overflow:auto;background:var(--card,var(--bg,#fff));color:var(--ink,var(--fg,#222));border:1px solid color-mix(in srgb,currentColor 14%,transparent);border-radius:14px;box-shadow:0 12px 34px rgba(40,20,20,.22),0 2px 6px rgba(0,0,0,.08);padding:6px;font-size:15px;line-height:1.3}
.ucm .uch{font:600 11px/1.2 inherit;letter-spacing:.06em;text-transform:uppercase;opacity:.6;padding:6px 10px 6px}
.ucm button{display:flex;justify-content:space-between;align-items:center;gap:12px;width:100%;text-align:left;background:none;border:0;color:inherit;font:inherit;padding:9px 10px 9px 28px;border-radius:9px;cursor:pointer;min-height:42px;position:relative}
.ucm button:hover,.ucm button:focus-visible{background:color-mix(in srgb,currentColor 8%,transparent);outline:none}
.ucm button.on{font-weight:700;background:color-mix(in srgb,var(--acc,#B0523A) 10%,transparent)}
.ucm button.on::before{content:"✓";position:absolute;left:10px;color:var(--acc,#B0523A);font-weight:700}
.ucm button small{opacity:.6;font-size:12px;white-space:nowrap}
.ucm button.ucr{color:var(--acc,#B0523A);font-size:14px}
.ucm hr{border:0;border-top:1px solid color-mix(in srgb,currentColor 12%,transparent);margin:4px 2px}`;
  document.head.appendChild(css);
  /* remembered choices, per recipe */
  function memGet() { try { if (typeof S === "object" && S) { if (!S.uconv || typeof S.uconv !== "object") S.uconv = {}; return S.uconv; } } catch (e) {} return {}; }
  function memSave() { try { if (typeof save === "function") save(); } catch (e) {} }
  function memSet(rid, key, tk) {
    const all = memGet(), r = all[rid] || (all[rid] = {});
    if (tk) r[key] = tk; else { delete r[key]; if (!Object.keys(r).length) delete all[rid]; }
    memSave();
  }
  function memReset(rid) {
    const all = memGet(); delete all[rid]; memSave();
    document.querySelectorAll(".uc[data-c]").forEach(el => { if (ridOf(el) === rid) pick(el, null); });
  }
  /* stable id for one measurement: unit + the recipe ingredient it belongs to (else the words after it) */
  function keyOf(el, rid) {
    let item = "";
    try {
      const r = typeof R_ === "function" ? R_(rid) : null, par = el.parentElement;
      const nz = x => " " + String(x || "").toLowerCase().replace(/[^a-z]+/g, " ").trim() + " ";
      const find = t => { let best = ""; t = nz(t); for (const g of r.i) { const it = nz(g.item).trim(); if (it && it.length > best.length && t.includes(" " + it + " ")) best = it; } return best; };
      if (r && par && el.dataset.key.charAt(0) !== "t") {
        const ctx = el.dataset.ctx || "";
        if (ctx) item = find(ctx); // words right after the amount ("2 cups flour")
        else item = find([...par.childNodes].map(n => (n.nodeType === 3 || n === el) ? n.textContent : "").join(" ")); // amount ends the line ("beans, about 3 cups")
        if (!item && !ctx) { const row = par.closest("li,p,div"); if (row && !row.querySelector(".sing")) { const tw = document.createTreeWalker(row, NodeFilter.SHOW_TEXT); let t = "", n; while ((n = tw.nextNode())) t += " " + n.nodeValue; item = find(t); } }
      }
    } catch (e) {}
    return el.dataset.key + ":" + (item ? "i=" + item : el.dataset.ctx || "");
  }
  function ridOf(el) {
    try {
      if (!el || !el.closest) el = el && el.parentElement; if (!el) return null;
      const bp = el.closest(".bpg"); if (bp) { const d = bp.querySelector("[data-id]"); return d ? +d.dataset.id : null; }
      if (el.closest("#cook") && typeof ck !== "undefined" && ck) return ck.id;
      if (el.closest("#sheet") && typeof det !== "undefined" && det && typeof sheetKind !== "undefined" && sheetKind === "detail") return det.id;
    } catch (e) {}
    return null;
  }
  /* menu */
  let menu = null, owner = null;
  function closeMenu() { if (menu) { menu.remove(); menu = null; } if (owner) { owner.classList.remove("open"); owner.setAttribute("aria-expanded", "false"); owner = null; } }
  function pick(el, text) {
    if (text == null) { el.textContent = el.dataset.o; el.classList.remove("cv"); delete el.dataset.c; }
    else { el.textContent = text; el.classList.add("cv"); el.dataset.c = text; }
    el.setAttribute("aria-label", el.textContent.trim() + ", tap to convert");
  }
  function openMenu(el) {
    closeMenu();
    const m = MS[+el.dataset.ui]; if (!m) return;
    const opts = options(m);
    menu = document.createElement("div"); menu.className = "ucm"; menu.setAttribute("role", "menu");
    const cur = el.dataset.c || null;
    let h = `<div class="uch">Convert ${escH(el.dataset.o.trim())}</div><button role="menuitem" data-k="-1" class="${cur ? "" : "on"}"><span>${escH(el.dataset.o.trim())}</span><small>Original</small></button><hr>`;
    opts.forEach((o, i) => { h += `<button role="menuitem" data-k="${i}" class="${cur === o[0] ? "on" : ""}"><span>${escH(o[0])}</span><small>${escH(o[1])}</small></button>`; });
    const rid0 = ridOf(el), sv0 = rid0 != null ? memGet()[rid0] : null;
    if (sv0 && Object.keys(sv0).length) h += `<hr><button role="menuitem" data-k="reset" class="ucr"><span>Reset conversions</span><small>this recipe</small></button>`;
    menu.innerHTML = h;
    document.body.appendChild(menu);
    const r = el.getBoundingClientRect(), mw = menu.offsetWidth, mh = menu.offsetHeight;
    let x = Math.min(Math.max(8, r.left), innerWidth - mw - 8), y = r.bottom + 6;
    const sT = window.RSAFE ? RSAFE.safeTop() : 0; if (y + mh > innerHeight - 8) y = Math.max(sT + 8, r.top - mh - 6);
    menu.style.left = x + "px"; menu.style.top = y + "px";
    owner = el; el.classList.add("open"); el.setAttribute("aria-expanded", "true");
    menu.addEventListener("click", e => {
      e.stopPropagation(); e.preventDefault();
      const b = e.target.closest("button[data-k]"); if (!b) return;
      if (b.dataset.k === "reset") { closeMenu(); memReset(rid0); return; }
      const k = +b.dataset.k; pick(el, k < 0 ? null : opts[k][0]);
      const rid = ridOf(el);
      if (rid != null && el.dataset.key) {
        const kk = keyOf(el, rid), tk = k < 0 ? null : opts[k][2]; memSet(rid, kk, tk);
        /* same ingredient + same unit elsewhere on screen (list <-> directions): convert each from its own amount */
        if (kk.includes(":i=")) document.querySelectorAll(".uc[data-key]").forEach(x => { if (x === el || ridOf(x) !== rid || keyOf(x, rid) !== kk) return; if (!tk) { pick(x, null); return; } const o = options(MS[+x.dataset.ui]).find(y => y[2] === tk); if (o) pick(x, o[0]); });
      }
      closeMenu(); el.focus({ preventScroll: true });
    });
    const f = menu.querySelector("button.on") || menu.querySelector("button"); if (f) f.focus({ preventScroll: true });
  }
  const escH = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const stop = e => { if (e.target.closest && e.target.closest(".uc,.ucm")) e.stopPropagation(); };
  ["pointerdown", "mousedown", "touchstart", "touchend", "mouseup", "pointerup"].forEach(t => document.addEventListener(t, stop, true));
  document.addEventListener("click", e => {
    const u = e.target.closest && e.target.closest(".uc");
    if (u) { e.preventDefault(); e.stopPropagation(); if (owner === u) closeMenu(); else openMenu(u); return; }
    if (menu && !e.target.closest(".ucm")) closeMenu();
  }, true);
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && menu) { const o = owner; closeMenu(); if (o) o.focus(); return; }
    const u = e.target.closest && e.target.closest(".uc");
    if (u && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); e.stopPropagation(); openMenu(u); }
    if (menu && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault(); const bs = [...menu.querySelectorAll("button")], i = bs.indexOf(document.activeElement);
      bs[(i + (e.key === "ArrowDown" ? 1 : bs.length - 1)) % bs.length].focus();
    }
  }, true);
  addEventListener("scroll", e => { if (menu && !(e.target && e.target.closest && e.target.closest(".ucm"))) closeMenu(); }, true);
  addEventListener("resize", closeMenu);
  /* watch for anything the app renders */
  let pend = new Set(), sched = false;
  const flush = () => { sched = false; const p = pend; pend = new Set(); p.forEach(n => { if (n.isConnected) scan(n); }); };
  new MutationObserver(ms => {
    for (const m of ms) {
      if (m.type === "characterData") { pend.add(m.target); continue; }
      m.addedNodes.forEach(n => { if (n.nodeType === 1 && n.classList && (n.classList.contains("uc") || n.classList.contains("ucm"))) return; pend.add(n); });
    }
    if (!sched && pend.size) { sched = true; setTimeout(flush, 0); }
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
  scan(document.body);
  /* plain text with this recipe's saved conversions applied (for sharing) */
  function convertText(rid, text) {
    const sv = memGet()[rid]; if (!sv || !text) return text;
    const d = document.createElement("div"); d.textContent = text; wrapText(d.firstChild);
    d.querySelectorAll(".uc[data-key]").forEach(el => { const tk = sv[keyOf(el, rid)]; if (!tk) return; const o = options(MS[+el.dataset.ui]).find(x => x[2] === tk); if (o) el.textContent = o[0]; });
    return d.textContent;
  }
  window.UNITCONV = { scan, options, convertText, parse: s => { RX.lastIndex = 0; const mt = RX.exec(s); return mt ? parse(mt, s.slice(mt.index + mt[0].length)) : null; } };
})();
