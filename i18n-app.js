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
  const _scale = scaleText;
  /* the Arabic directions with their amounts scaled exactly like the English ones: scale.js decides from the English which
     numbers are amounts, and each one is found in the Arabic sentence by its own number, in order (checked recipe by recipe
     in tools/parity.js and tools/test_scale.mjs) */
  function scaleAr(t, f, mode, r0) {
    const en = String(t || "").trim(); let a = LANG.content(en);
    if (!a && mode === "swap") { a = LANG.trAlways(en); if (a === en) a = null; }
    if (!a) return null;
    if (SCALE.same(f)) return esc(a);
    const r = SCALE.text(en, f, mode || "step", stepCtx(r0));
    return scaleHtml(SCALE.arabic(a, r.tk, r.E, f, LANG.scaleWords).parts);
  }
  LANG.addUI({ "see recipe": "انظر الوصفة", "Amounts in the chef's tips and notes are for the original recipe.": "الكميات المذكورة في نصائح الشيف وملاحظاته هي للوصفة الأصلية." });
  /* the grocery list: units and names that only it writes on their own */
  { const o = { "{#} extra-large": "{#} كبيرة جدًا", "{#} mg": "{#} ملليجرام", "{#} dag": "{#} ديكاجرام", "{#} pkg ({#} oz)": "{#} عبوة ({#} أونصة)", "{#} of an {#}-oz package": "{#} من عبوة وزنها {#} أونصات" };
    for (const [e, a] of Object.entries({ cup: "كوب", lb: "رطل", oz: "أونصة", tbsp: "ملعقة كبيرة", tsp: "ملعقة صغيرة" })) { o["about {#} " + e] = "حوالي {#} " + a; o["about {#} " + e + "s"] = "حوالي {#} " + a; }
    for (const [e, a] of Object.entries({ sheet: "ورقة", dash: "رشة", squeeze: "عصرة", sachet: "كيس", teacup: "فنجان شاي", strand: "خيط", spoon: "ملعقة", glass: "كوب زجاجي", cube: "مكعب", container: "عبوة", "small container": "عبوة صغيرة", splash: "رشة سائلة", portion: "حصة", ladle: "مغرفة", scoop: "مغرفة", stem: "ساق", blade: "قطعة", block: "قالب" })) { o["{#} " + e] = "{#} " + a; o["{#} " + SCALE.plural(e, true)] = "{#} " + a; }
    LANG.addUI(o);
    LANG.addUI({ "Recipe {#} / {#}": "الوصفة {#} / {#}", "Our own recipe": "وصفتنا الخاصة", "One of our own. ♡": "من وصفاتنا الخاصة. ♡", "{#} tiny pinch": "{#} رشة صغيرة جدًا" }); /* the line above each name in the Cookbook */
    LANG.addUI({ "Broiler/fryer chicken": "دجاجة للشوي أو القلي", "2 cm pieces of pandan leaf": "قطع من ورق الباندان طول الواحدة 2 سم", "Piece cinnamon stick": "قطعة عود قرفة", "Wild salmon fillets with skin": "فيليه سلمون بري بالجلد", "1.4 oz toffee candy bars": "ألواح حلوى توفي، 1.4 أونصة للواحد", "Powdered spirulina": "سبيرولينا مطحونة", "Piece ginger root": "قطعة جذر زنجبيل", "Cooked lasagne noodles": "شرائح اللازانيا المسلوقة", "Inside skirt steak": "قطعة لحم الحجاب الحاجز الداخلية (سكيرت ستيك)", "Whole chicken washed and jointed": "دجاجة كاملة، مغسولة ومقطعة إلى أجزاء", "9-inch (23 cm) unbaked pie shell": "قاعدة فطيرة غير مخبوزة مقاس 9 بوصات (23 سم)", "Chinese sweet sausages (lạp xưởng)": "سجق صيني حلو (لاب شونج)", "Large ham hocks": "كوارع خنزير كبيرة", "1-inch (2.5 cm) pieces of string cheese": "قطع جبن خيطي بطول 1 بوصة (2.5 سم)", "Sirloin steaks": "ستيك سيرلوين", "Chopped medium onions": "بصل متوسط الحجم مفروم", "Skinless chicken thighs": "أفخاذ دجاج منزوعة الجلد", "Pasteurized egg whites": "بياض بيض مبستر", "Bottom round roast": "قطعة لحم بقري من أسفل الفخذ للتحمير", "Cod fillets": "فيليه سمك القد", "Glacé cherries (optional)": "كرز مسكّر (اختياري)", "Skinless wild salmon fillets": "شرائح سلمون بري منزوعة الجلد", "Pickling cucumber": "خيار مخلل صغير", "Potato starch (katakuriko)": "نشا البطاطس (katakuriko)", "New york strip steaks": "ستيك نيويورك ستريب", "Medium-sized eel": "ثعبان بحر متوسط الحجم", "Whole leg of lamb": "فخذ ضأن كامل", "Halibut fillets": "قطع فيليه سمك الهلبوت", "Whole broiler/fryer chicken": "دجاجة كاملة للشوي أو القلي", "Large aubergine (eggplant)": "باذنجانة كبيرة", "1 inch-thick tenderloin steaks": "شرائح ستيك فيليه بسمك 1 بوصة", "Bruised galangal": "خولنجان مهروس قليلًا", "2 inch cubes leche flan": "مكعبات كريم كراميل (ليتشه فلان) بحجم 2 بوصة", "Strip steak": "ستيك ستريب", "Peeled small-to-medium-size ripe banana": "موزة ناضجة مقشرة صغيرة إلى متوسطة الحجم", "Round/brisket of corned beef": "قطعة لحم بقري مملح من الفخذ أو الصدر", "Piece cassia bark or cinnamon stick": "قطعة لحاء كاسيا أو عود قرفة", "Pompano fillet": "فيليه سمك بومبانو", "Mahi-mahi fillet": "فيليه سمك ماهي ماهي (الدورادو)", "Salmon filets": "فيليه سلمون", "Coho or silver salmon filets": "فيليه سلمون كوهو أو سلمون فضي", "Crumbled feta cheese for garnish": "جبن فيتا مفتت للتزيين", "Whole pekin duckling": "بطة بكين صغيرة كاملة", "Fresh tuna steaks": "شرائح تونة طازجة", "Skin-on wild salmon filets": "فيليه سلمون بري بالجلد", "Smoked fish or dried fish (optional)": "سمك مدخن أو سمك مجفف (اختياري)", "Large pitted green olives": "زيتون أخضر كبير منزوع النوى", "Raw ham hocks": "كوارع هام نيئة", "Boneless strip steaks": "ستيك خاصرة قصيرة منزوع العظم", "Swordfish fillets": "فيليه سمك أبو سيف", "4 cm thick boneless pork chops": "ريش لحم خنزير منزوعة العظم بسمك 4 سم", "Ginseng root": "جذر الجينسنج", "Turnips (each is one handful)": "لفت (كل واحدة بحجم حفنة)", "Celery root or 3-4 celery stalks": "جذر الكرفس أو 3-4 أعواد كرفس", "Piece of ginger root": "قطعة من جذر الزنجبيل", "St. sixtus 8 degree abbey beer": "بيرة أديرة قوية 8 درجات", "Joint of loin or leg of pork": "قطعة من خاصرة أو فخذ الخنزير", "Whole turkey": "ديك رومي كامل", "Whole roasted chicken": "دجاجة كاملة محمّرة", "3-ounce salmon steaks": "شرائح ستيك سلمون وزن 3 أونصات للواحدة", "Champagne vinaigrette": "صلصة الخل والزيت بالشمبانيا", "Piece fresh turmeric root": "قطعة جذر كركم طازج", "Fish stock/broth": "مرق سمك", "Piece cinnamon": "قطعة قرفة", "Oil (olive oil preferred)": "زيت (يُفضَّل زيت الزيتون)", "(1 foot-long) french or italian loaf": "رغيف فرنسي أو إيطالي (بطول 1 قدم)", "Ready-made pie crust": "قاعدة فطيرة جاهزة", "1 inch-thick new york strip steaks": "شرائح ستيك نيويورك ستريب بسمك 1 بوصة", "Whole fresh duck": "بطة كاملة طازجة", "Large mushrooms": "حبات فطر كبيرة الحجم", "Boneless skinless chicken breast halves": "أنصاف صدور دجاج منزوعة العظم والجلد", "Wild salmon filets with skin": "فيليه سلمون بري بالجلد", "Flounder or other flat fish fillets": "شرائح سمك موسى أو غيره من الأسماك المفلطحة", "1/4-inch (0.5 cm) french bread baguette slices": "شرائح خبز باجيت فرنسي بسمك 1/4 بوصة (0.5 سم)", "Dry porcini mushrooms": "فطر بورتشيني مجفف", "\"cameroon peppers\" or yellow habanero chiles": "«فلفل الكاميرون» أو فلفل هابانيرو أصفر حار" });
    LANG.addUI({ "Dried small shrimps": "جمبري صغير مجفف", "Rigatoni pasta": "مكرونة ريجاتوني", "Black and/or white pepper": "فلفل أسود و/أو أبيض", "Unpasteurized cow's milk": "حليب بقر غير مبستر", "Sliced dill pickles": "مخلل خيار بالشبت مقطع شرائح", "Shelled corn": "حبوب ذرة مفروطة", "Tomato pulp": "لب طماطم", "Cameroonian smoked fish": "سمك مدخن كاميروني", "Bite-size smoked turkey pieces": "قطع ديك رومي مدخن بحجم اللقمة", "Homogenized whole milk": "حليب كامل الدسم متجانس", "Malvani special masala": "خلطة الماسالا المالفانية الخاصة", "Garam masala": "جارام ماسالا", "Ice cream (usually vanilla)": "آيس كريم (فانيليا عادةً)", "Cooked small pasta (see notes)": "مكرونة صغيرة مطبوخة (انظر الملاحظات)", "Skimmed gravy": "مرق لحم منزوع الدهن", "Ground or whole cumin (jeera)": "كمون مطحون أو حب (جيرا)", "Empty sour cream cups filled with dill": "علب كريمة حامضة فارغة مملوءة بالشبت", "Any flavorless high-smoke point oil": "أي زيت عديم النكهة ذي نقطة تدخين عالية", "Flavorless high smoke point oil": "زيت عديم النكهة ذو نقطة تدخين عالية", "Pork head": "رأس خنزير", "Pig's heart": "قلب خنزير", "Pig's lungs": "رئة خنزير", "Pig's intestines": "أمعاء خنزير", "Salmon/fish stock": "مرق سلمون/سمك", "Chopped jalapeños": "هالابينو مفروم", "Slices of deli turkey": "شرائح من الديك الرومي المطبوخ الجاهز (ديلي)", "Slices of cooked bacon": "شرائح من اللحم المقدد المطبوخ" }); }
  scaleText = function (t, f, mode, r) {
    if (!AR() || LANG.isMine(t)) return _scale.apply(this, arguments); /* your own recipe: as you wrote it */
    const v = scaleAr(t, f, mode, r); return v == null ? _scale.apply(this, arguments) : v;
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
  let IDX = null, IDXN = "";
  function index() {
    const pool = RECIPES, key = pool.length + SEARCH.mineSig(); /* includes your own recipes, as they are after an edit */
    if (IDX && IDXN === key) return IDX;
    IDX = pool.map(r => {
      const name = anorm((r.mine ? r.n : LANG.content(r.n) || "") + " " + (HAS_AR.test(r.d || "") ? (String(r.d).match(/[؀-ۿ\s]{3,}/g) || []).join(" ") : ""));
      const ing = anorm((r.i || []).map(g => r.mine ? g.item : LANG.content(g.item) || "").join(" "));
      let tags = ""; try { tags = anorm([...tagsOf(r)].filter(k => DTAG[k]).map(k => LANG.trAlways(DTAG[k][1])).join(" ") + " " + (r.cu ? LANG.trAlways(r.cu) : "")); } catch (e) {}
      const en = norm(r.n + " " + (r.keys || []).join(" "));
      return { r, n: name.split(" ").map(strip), i: ing.split(" ").map(strip), t: tags.split(" ").map(strip), name, en };
    });
    IDXN = key; return IDX;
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

  window.I18NAPP = { scaleEn: (t, f, r) => _scale(t, f, "step", r), scaleAr, arSearch, anorm, index, trText, mineNames };
})();
