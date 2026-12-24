/* v5.25.0 English / العربية, the parts that need the rest of the app: the Language section in Settings, directions in
   Arabic before servings are scaled, Arabic search (with spelling variants and common ingredient synonyms), your own
   recipes kept exactly as typed, shared recipe text, dialogs, and the right-to-left book. Loaded after v525.js. */
"use strict";
(function () {
  const AR = () => LANG.cur() === "ar";

  /* ---------- 1. Settings → Language ---------- */
  const langCard = () => `<section class="card lang-card" id="langCard" aria-labelledby="langH" data-noi18n><h3 id="langH">Language · <span lang="ar">اللغة</span></h3>
<div class="lang-opts" role="radiogroup" aria-labelledby="langH">
<button class="lang-o${!AR() ? " on" : ""}" role="radio" aria-checked="${!AR()}" data-a="setLang" data-l="en" lang="en" dir="ltr"><b>English</b></button>
<button class="lang-o${AR() ? " on" : ""}" role="radio" aria-checked="${AR()}" data-a="setLang" data-l="ar" lang="ar" dir="rtl"><b>العربية — Arabic</b></button></div>
<p class="mut small lang-n" lang="${AR() ? "ar" : "en"}" dir="auto">${AR() ? "تتغير لغة التطبيق كله فورًا. وصفاتك ومفضلاتك ومخزنك وقوائمك تبقى كما هي، ووصفاتك وملاحظاتك الشخصية تبقى كما كتبتها." : "The whole app changes at once. Your recipes, Favorites, pantry, lists and plans stay exactly as they are, and your own recipes and notes stay as you wrote them."}</p></section>`;
  const _settings = settings;
  settings = function () {
    const r = _settings.apply(this, arguments);
    const body = document.querySelector("#sheetIn .d-body"), h = body && body.querySelector(".d-t");
    if (h && !document.getElementById("langCard")) h.insertAdjacentHTML("afterend", langCard());
    return r;
  };
  A.setLang = async el => {
    const l = el.dataset.l; if (l === LANG.cur()) return;
    document.querySelectorAll(".lang-o").forEach(b => b.setAttribute("aria-busy", "true"));
    const ok = await LANG.set(l);
    if (ok === false) { document.querySelectorAll(".lang-o").forEach(b => b.removeAttribute("aria-busy")); return; }
    const sc = $("#sheet") ? $("#sheet").scrollTop : 0;
    if (sheetKind) { try { settings(); $("#sheet").scrollTop = sc; } catch (e) {} }
    if (typeof toast === "function") toast(l === "ar" ? "تم التغيير إلى العربية" : "Changed to English");
  };
  window.refreshAfterLang = function () {
    try { if (sheetKind === "detail") rerSheet(); } catch (e) {}
    try { if (typeof favTab === "function") favTab(); } catch (e) {}
    try { if ($("#book") && $("#book").classList.contains("open") && typeof bwBuild === "function" && pf) bwBuild(pf.getCurrentPageIndex ? pf.getCurrentPageIndex() : 0, false); } catch (e) {}
  };

  /* ---------- 2. directions: translated first, then scaled with the Arabic unit words ---------- */
  const AR_UNIT_WORDS = "ملعقة كبيرة|ملاعق كبيرة|ملعقة صغيرة|ملاعق صغيرة|أكواب|كوبًا|كوب|أونصات|أونصة|أرطال|رطل|كيلوجرام|جرامات|جرام|ملليلتر|مل|لترات|لتر|فصوص|فص|علب|علبة|أصابع|إصبع|بيضات|بيضة|بيض";
  const UNIT_CANON = { cup: "cup", cups: "cup", tablespoon: "tbsp", tablespoons: "tbsp", tbsp: "tbsp", tbsps: "tbsp", teaspoon: "tsp", teaspoons: "tsp", tsp: "tsp", tsps: "tsp", ounce: "oz", ounces: "oz", oz: "oz", pound: "lb", pounds: "lb", lb: "lb", lbs: "lb", gram: "g", grams: "g", g: "g", kg: "kg", kilogram: "kg", kilograms: "kg", ml: "ml", milliliter: "ml", milliliters: "ml", millilitre: "ml", millilitres: "ml", liter: "l", liters: "l", litre: "l", litres: "l", l: "l", clove: "clove", cloves: "clove", can: "can", cans: "can", stick: "stick", sticks: "stick", egg: "egg", eggs: "egg" };
  const _scale = scaleText;
  /* the Arabic directions with their amounts scaled exactly like the English ones (checked recipe by recipe in
     selftest-v525.js: both languages give the same scaled amounts) */
  function scaleAr(t, f) {
    /* Arabic follows the English exactly: every amount the English scaler scales (kitchen.js QRX) is found in the Arabic
       sentence by its own number, in order, and replaced by the same scaled amount; the Arabic unit word after it gets
       the right form. Nothing else in the Arabic changes, so both languages always show the same quantities. */
    const en = String(t || "").trim(), a = LANG.content(en); if (!a) return null;
    if (!f || Math.abs(f - 1) < 1e-6) return esc(a);
    const rx = new RegExp(QRX.source, "gi"), reps = [], used = [];
    const free = (p, q) => used.every(([x, y]) => q <= x || p >= y);
    let m;
    while ((m = rx.exec(en))) {
      const x = numOf(m[1]) * f, y = m[3] ? numOf(m[3]) * f : null; let u = m[5]; const qa = String(u).match(QADJ); if (qa) u = qa[2];
      const canon = (UNIT_CANON[u.toLowerCase()] || u.toLowerCase());
      const num = s2 => s2.replace(/[.*+?^${}()|[\]\\\/]/g, "\\$&").replace(/\s+/g, "\\s+");
      if (m.index > 0 && /[\/\d.]/.test(en[m.index - 1])) continue; /* the same amounts the English scaler skips */
      const pat = new RegExp("(" + num(m[1]) + (m[3] ? "\\s*(?:-|–|إلى|to)\\s*" + num(m[3]) : "") + ")(?![\\d/.½⅓⅔¼¾⅛])(\\s*)(" + AR_UNIT_WORDS + ")?(?![ء-ي])", "g");
      let hit = null, k;
      while ((k = pat.exec(a))) {
        const st = k.index, pc = a[st - 1] || "", pc2 = a[st - 2] || "";
        if (/[\/\d.½⅓⅔¼¾⅛]/.test(pc)) continue; /* exactly the English rule: never right after a slash, a digit or a point */
        const en2 = st + k[1].length + (k[3] ? k[2].length + k[3].length : 0);
        if (free(st, en2)) { hit = { st, en: en2, unit: k[3], sp: k[2] }; break; }
      }
      if (!hit) continue;
      used.push([hit.st, hit.en]);
      const val = fmtQU(x, canon) + (y != null ? "–" + fmtQU(y, canon) : "");
      const unitTxt = hit.unit ? (hit.sp || " ") + (LANG.unitAr(canon, fmtQU(y != null ? y : x, canon)) || hit.unit) : "";
      reps.push([hit.st, hit.en, `<b class="scq" title="${esc(a.slice(hit.st, hit.en))}">${esc(val + unitTxt)}</b>`]);
    }
    reps.sort((p, q) => p[0] - q[0]);
    let out = "", last = 0;
    for (const [st, e, h] of reps) { out += esc(a.slice(last, st)) + h; last = e; }
    return out + esc(a.slice(last));
  }
  scaleText = function (t, f) {
    if (!AR() || LANG.isMine(t)) return _scale.apply(this, arguments); /* your own recipe: as you wrote it */
    const v = scaleAr(t, f); return v == null ? _scale.apply(this, arguments) : v;
  };

  /* ---------- 3. your own recipes stay exactly as you typed them ---------- */
  const _dd = dDetail;
  dDetail = function () {
    const h = _dd.apply(this, arguments); const r = R_(det.id);
    if (!r || !r.mine) return h;
    return h.replace(/<h2 class="d-t"/, '<h2 data-noi18n class="d-t"').replace(/<p class="d-desc"/, '<p data-noi18n class="d-desc"').replace(/<ul class="ings"/g, '<ul data-noi18n class="ings"').replace(/<ol class="steps"/g, '<ol data-noi18n class="steps"');
  };
  /* and in lists and cards: a personal recipe's name is never looked up */
  const mineNames = () => new Set((S.mine || []).map(m => m.n));
  document.addEventListener("langchange", () => {});

  /* ---------- 4. Arabic search (works whichever language the app is showing) ---------- */
  const HAS_AR = /[؀-ۿ]/;
  const anorm = s => String(s || "").replace(/[ً-ٰٟـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/[^ء-يa-z0-9 ]+/gi, " ").replace(/\s+/g, " ").trim().toLowerCase();
  const strip = w => w.length > 4 && w.startsWith("ال") ? w.slice(2) : w.length > 4 && /^(وال|بال|كال|فال)/.test(w) ? w.slice(3) : w;
  const SYN_AR = [["دجاج", "فراخ", "فرخه", "دجاجه"], ["لحم", "لحمه", "لحوم"], ["ارز", "رز"], ["طماطم", "بندوره", "طماطه"], ["كوسه", "كوسا"], ["باذنجان", "بتنجان", "بدنجان"], ["خبز", "عيش"], ["فلافل", "طعميه", "طعمية"],
    ["مكرونه", "معكرونه", "باستا", "مقرونه"], ["شوربه", "حساء", "شوربة"], ["كيك", "كيكه", "كعكه"], ["بسكويت", "بسكوت", "كوكيز"], ["جمبري", "روبيان", "قريدس"], ["حليب", "لبن"], ["كريمه", "قشطه"], ["بطاطس", "بطاطا"],
    ["كزبره", "كسبره"], ["سمك", "اسماك", "سمكه"], ["حلويات", "حلو", "حلا", "حلوي"], ["بسبوسه", "هريسه"], ["كنافه", "كنافة"], ["ملوخيه", "ملوخيا"], ["كشري", "كشاري"], ["فول", "فول مدمس"], ["محشي", "محشى", "محاشي"],
    ["فطير", "فطيره", "فطائر"], ["سلطه", "سلطات"], ["صوص", "صلصه"], ["بيض", "بيضه"], ["جبن", "جبنه"], ["زبده", "زبد"], ["سمنه", "سمن"], ["فلفل رومي", "فلفل حلو", "فليفله"], ["ليمون", "لمون"], ["موز", "موزه"]];
  const SYNM = new Map(); SYN_AR.forEach(g => { const n = g.map(x => strip(anorm(x))); n.forEach(x => SYNM.set(x, n)); });
  let IDX = null, IDXN = 0;
  function index() {
    const pool = RECIPES; /* includes your own recipes */
    if (IDX && IDXN === pool.length) return IDX;
    IDX = pool.map(r => {
      const name = anorm((r.mine ? r.n : LANG.content(r.n) || "") + " " + (HAS_AR.test(r.d || "") ? (String(r.d).match(/[؀-ۿ\s]{3,}/g) || []).join(" ") : ""));
      const ing = anorm((r.i || []).map(g => r.mine ? g.item : LANG.content(g.item) || "").join(" "));
      let tags = ""; try { tags = anorm([...tagsOf(r)].filter(k => DTAG[k]).map(k => LANG.trAlways(DTAG[k][1])).join(" ") + " " + (r.cu ? LANG.trAlways(r.cu) : "")); } catch (e) {}
      const en = norm(r.n + " " + (r.keys || []).join(" "));
      return { r, n: name.split(" ").map(strip), i: ing.split(" ").map(strip), t: tags.split(" ").map(strip), name, en };
    });
    IDXN = pool.length; return IDX;
  }
  function arSearch(q) {
    const words = anorm(q).split(" ").filter(w => w.length > 1 && !/^(و|في|من|مع|عن|على|بدون|طريقه|عمل|وصفه|وصفات|اكله|اكلات)$/.test(w));
    if (!words.length) return [];
    const groups = words.map(w => { const s = strip(w); return /[a-z0-9]/.test(s) ? { en: s } : { ar: SYNM.get(s) || [s] }; });
    const out = [];
    for (const e of index()) {
      let score = 0, ok = true;
      for (const g of groups) {
        if (g.en) { if (e.en.includes(g.en)) { score += 2; continue; } ok = false; break; }
        const hit = (L, w) => L.some(x => x === w || (w.length > 2 && x.startsWith(w)));
        let s = 0; for (const w of g.ar) { if (hit(e.n, w)) { s = Math.max(s, 5); } else if (hit(e.t, w)) { s = Math.max(s, 3); } else if (hit(e.i, w)) { s = Math.max(s, 1); } }
        if (!s) { ok = false; break; } score += s;
      }
      if (ok) { const phrase = anorm(q); if (e.name.includes(phrase)) score += 6; out.push([score, e.r]); }
    }
    out.sort((a, b) => b[0] - a[0] || (LANG.content(a[1].n) || a[1].n).localeCompare(LANG.content(b[1].n) || b[1].n, "ar"));
    return out.map(x => x[1]);
  }
  let pendingAr = false;
  const _base = baseResults;
  baseResults = function (q) {
    if (!HAS_AR.test(q || "")) return _base.apply(this, arguments);
    if (!LANG.ready()) {
      if (!pendingAr) { pendingAr = true; LANG.load().then(() => { pendingAr = false; IDX = null; try { if (tab === "recipes" && typeof rsRefresh === "function") rsRefresh(); } catch (e) {} try { if (sheetKind === "search") refreshRes(true); } catch (e) {} }).catch(() => { pendingAr = false; }); }
      return { list: [], tags: [] };
    }
    /* "كيك بدون بيض", "شوربة نباتية": the rest is searched as always, then what contains it or may contain it is left out (contains.js) */
    const c = typeof HAS !== "undefined" ? HAS.parse(q) : null;
    if (!c) return { list: arSearch(q), tags: [] };
    const out = leaveOut(q, c, s => HAS_AR.test(s) ? { list: arSearch(s), tags: [] } : _base(s));
    const p = anorm(q), named = c.rest ? out.list.filter(r => anorm(LANG.content(r.n) || "").includes(p)) : [];
    if (named.length) { const ids = new Set(named.map(r => r.id)); out.list = named.concat(out.list.filter(r => !ids.has(r.id))); }
    return out;
  };
  /* sorting A to Z follows the language shown */
  const _sortL = sortL;
  sortL = function (L, base) {
    if (AR() && DS.sort === "alpha") return L.slice().sort((a, b) => (LANG.content(a.n) || a.n).localeCompare(LANG.content(b.n) || b.n, "ar"));
    return _sortL.apply(this, arguments);
  };

  /* ---------- 5. dialogs and shared text ---------- */
  ["alert", "confirm", "prompt"].forEach(k => { const f = window[k]; if (typeof f !== "function") return; window[k] = function (msg, ...rest) { return f.call(window, AR() ? LANG.tr(String(msg == null ? "" : msg)) : msg, ...rest); }; });
  const trText = t => String(t || "").split("\n").map(l => /[A-Za-z]/.test(l) && !/^https?:\/\//.test(l.trim()) ? LANG.tr(l) : l).join("\n");
  if (navigator.share) { const sh = navigator.share.bind(navigator); try { navigator.share = function (d) { if (AR() && d) d = Object.assign({}, d, d.text ? { text: trText(d.text) } : {}, d.title ? { title: trText(d.title) } : {}); return sh(d); }; } catch (e) {} }
  if (navigator.clipboard && navigator.clipboard.writeText) { const wt = navigator.clipboard.writeText.bind(navigator.clipboard); try { navigator.clipboard.writeText = function (t) { return wt(AR() && /\n/.test(String(t)) ? trText(t) : t); }; } catch (e) {} }
  if (window.RSHARE_TEXT) { const rt = window.RSHARE_TEXT; window.RSHARE_TEXT = function () { const t = rt.apply(this, arguments); return AR() ? trText(t) : t; }; }

  /* ---------- 6. the book in Arabic: pages turn right to left ----------
     The page-turning stage is mirrored (design.css), so the engine's own drag handling would run backwards. In Arabic
     the engine's touch handling is off (bookwindow.js) and the book's swipe listener (cookbook.js) turns to the next
     page on a swipe to the right, back on a swipe to the left, as in an Arabic book; the Next arrow sits on the left. */
  const navGlyphs = () => { const l = document.querySelector(".bk-nav.l"), r = document.querySelector(".bk-nav.r"); if (l) l.textContent = AR() ? "›" : "‹"; if (r) r.textContent = AR() ? "‹" : "›"; };
  navGlyphs(); addEventListener("langchange", navGlyphs);
  /* read-aloud in Cook mode speaks the Arabic step with an Arabic voice */
  try { if (window.speechSynthesis && speechSynthesis.speak) { const sp = speechSynthesis.speak.bind(speechSynthesis); speechSynthesis.speak = function (u) { try { if (AR() && u) { if (/[A-Za-z]/.test(u.text)) u.text = LANG.tr(u.text); u.lang = "ar-EG"; } } catch (e) {} return sp(u); }; } } catch (e) {}

  window.I18NAPP = { scaleEn: (t, f) => _scale(t, f), scaleAr, arSearch, anorm, index, trText, mineNames };
})();
