/* Recipe accuracy notes (v5.22, safety screening extended v5.23): cook-facing notes from the recipe consistency audit (AUDITFIX[id].note) plus a
   food-safety doneness line for meat/poultry recipes whose directions give no doneness cue. Shown on the recipe page,
   in the cookbook reader, in Cook mode and in shared recipe text. */
(function () {
  /* USDA FSIS safe minimum internal temperatures and FDA consumer guidance (raw/undercooked seafood and eggs, leftovers).
     A line is added only when the directions give no doneness cue of their own; nothing is added that contradicts the
     dish's own method (rare steak, runny yolks, raw dishes keep their method and get the raw-food advice instead). */
  const CUE = {
    any: /internal temperature|\b1[46]5\s*°|\b160\s*°|\b74\s*°|\b63\s*°|\b71\s*°|thermometer|cooked through|cook through|fully cooked/,
    poultry: /no longer pink|juices run clear|until (?:done|cooked)|until the chicken|until the turkey/,
    ground: /no longer pink|browned|until (?:done|cooked)|until the meat/,
    whole: /\brare\b|medium|well.done|to your liking|desired doneness|until (?:done|cooked|tender)|\btender\b|falls? apart|fork.tender/,
    sea: /opaque|flakes?|flaky|turns? pink|turn pink|pink and|shells? (?:have )?open|until (?:done|cooked|firm)|cooked through/,
  };
  const RAWDISH = /ceviche|tartare|tartar\b|carpaccio|sashimi|sushi|\bpoke\b|crudo|gravlax|graved|kitfo|yukhoe|kibbeh nayyeh|mett\b|hackepeter|steak tatar/;
  const RAWEGG = /mayonnaise|\bmayo\b|aioli|mousse|tiramis|eggnog|egg nog|caesar dressing|zabaione cru/;
  const LEFT = /leftover|reheat|re-heat|will keep|keeps (?:for|well|in)|store (?:in|it|them|covered|leftover)|make.ahead|can be made ahead/;
  const NOTMEAT = /broth|stock|bouillon|cube|powder|seasoning|\bfat\b|gravy|soup|base|flavou?r|extract|cooked|leftover|roasted|rotisserie|smoked|cured|ham\b|salami|prosciutto|pepperoni|chorizo seco|jerky|canned|tinned|sauce|paste|dried|bonito|dashi|anchov|mushroom|crayfish|imitation|surimi|cheese|lettuce|\begg|fish ?cake|salt pork|salted|rind|milk|bean|tomato|suet|corned|chipped|salt beef|dried beef|matjes|rollmop|brown shrimp|north sea shrimp|bismarck|vinegar|wine|flour|paper|cereal|chex|krispies/;
  const memo = new Map(), memoS = new Map();
  /* ---------- notes that belong to one recipe, each with its source (safety.js) ---------- */
  const SAF = typeof SAFETY !== "undefined" ? SAFETY : {}, LICB = "https://creativecommons.org/licenses/by-sa/";
  if (typeof LANG !== "undefined" && typeof SAFETY_AR !== "undefined") LANG.addUI(SAFETY_AR);
  const baseOf = r => (r && r.isVer ? R_(r.vbase) || r : r);
  const LEAD = { wb: "Warning from the recipe's source page", wbn: "Note from the recipe's source page", kw: "Warning from the recipe's source page", pub: "From the original recipe", gap: "This recipe leaves something out" };
  const lk = (u, t) => `<a href="${esc(u)}" target="_blank" rel="noopener" data-noi18n>${esc(t)}</a>`;
  function srcLine(b, n) {
    if (n[0] === "wb" || n[0] === "wbn") return `<p class="small"><span>Source:</span> ${lk("https://en.wikibooks.org/w/index.php?oldid=" + n[1], "Wikibooks, " + String(b.src ? b.src[0] : b.n).replace(/^Cookbook:/, ""))}, ${lk(LICB + "4.0/", "CC BY-SA 4.0")}. <span>Their wording, without the page's links and formatting.</span></p>`;
    if (n[0] === "kw") return `<details class="small"><summary>Our translation. Show the German original</summary><p lang="de" dir="ltr" data-noi18n>${esc(n[4])}</p></details><p class="small"><span>Source:</span> ${lk("https://www.kochwiki.org/w/index.php?oldid=" + n[1], "KochWiki, " + n[3])}, ${lk(LICB + "3.0/", "CC BY-SA 3.0")}.</p>`;
    if (n[0] === "pub") return `<p class="small"><span>Source, in our own words:</span> ${lk(n[1], n[3])}</p>`;
    return "";
  }
  const oneNote = (b, n) => `<div class="srcn noconv"><p><b>${LEAD[n[0]]}</b></p><p>${esc(n[2])}</p>${srcLine(b, n)}</div>`;
  /* the box for one recipe: source notes, and why the steps are hidden */
  function snote(r) {
    const b = baseOf(r), x = b && SAF[b.id], held = b && b.hold; if (!x && !held) return "";
    const L = x ? x.n.map(n => oneNote(b, n)).join("") : "";
    if (!held) return `<div class="rnote" role="note">${L}</div>`;
    return `<div class="risk flagged hold" role="note"><p><b>⛔ The steps are hidden for your safety</b></p>${L}<p>Our copy of this recipe had left this warning out. The steps stay hidden, and cooking mode, serving changes and suggestions stay off, until a person qualified in food safety has reviewed the recipe.</p><p class="small">Not reviewed yet. Nothing was deleted: the recipe is stored exactly as it was imported.</p></div>`;
  }
  if (typeof LANG !== "undefined" && typeof provAr === "function") provAr();
  if (typeof LANG !== "undefined") LANG.addUI({ /* What's New, v5.30.1 */
    "Eleven source warnings added, and one more recipe paused": "أُضيف أحد عشر تحذيرًا من المصادر، وأُوقفت وصفة أخرى مؤقتًا",
    "Citrus Energy Drink is paused for safety": "أُوقف مشروب الطاقة بالحمضيات مؤقتًا للسلامة",
    "Its original page has a serious warning about caffeine, and the app showed only the first line. The full warning is there now, and the steps are hidden until a qualified person has checked them. Nothing was deleted.": "في صفحته الأصلية تحذير مهم عن الكافيين، وكان التطبيق يعرض سطره الأول فقط. التحذير الكامل موجود الآن، وأُخفيت الخطوات حتى يراجعها شخص مؤهّل. لم يُحذف شيء.",
    "More warnings from the original recipes": "تحذيرات أخرى من الوصفات الأصلية",
    "Ten other recipes now show the full caution from their original page: OpenCola, Cola I, Pepper Soda, Brown Rice with Other Starches and Vegetables, Instant Pot Beans, Carbonara Pasta, Holiday Soda, Violet Lemonade, Homemade Peanut Butter and Coconut Orange Ice Cream.": "عشر وصفات أخرى تعرض الآن التحذير الكامل من صفحتها الأصلية: أوبن كولا، وكولا I، وصودا الفلفل، وأرز بني مع نشويات وخضروات أخرى، وفاصوليا في حلة الضغط الكهربائية، ومكرونة كاربونارا، وصودا الأعياد، وليموناضة البنفسج، وزبدة الفول السوداني المنزلية، وآيس كريم جوز الهند والبرتقال."
  });
  if (typeof LANG !== "undefined") LANG.addUI({ /* What's New, v5.30.0 */
    "Safer recipes, honest numbers, and saves you can rely on": "وصفات أكثر أمانًا وأرقام صادقة وحفظ يُعتمد عليه",
    "Nine recipes are paused for safety": "تسع وصفات متوقفة مؤقتًا للسلامة", "The pages they came from carry serious warnings that this app was missing. The warnings are back, and the steps are hidden until a qualified person has checked them. Nothing was deleted.": "صفحاتها الأصلية فيها تحذيرات مهمة كانت ناقصة هنا. عادت التحذيرات، وأُخفيت الخطوات حتى يراجعها شخص مؤهّل. لم يُحذف شيء.",
    "Change the servings and every amount follows": "غيّر عدد الحصص فتتغير كل الكميات", "Second amounts in brackets, ranges, fractions and amounts inside the steps now change too: 8 tablespoons (113 g) becomes 16 tablespoons (226 g). Times, temperatures and package sizes stay as they are.": "الكميات بين الأقواس والنطاقات والكسور والكميات داخل الخطوات تتغير الآن أيضًا: 8 ملاعق كبيرة (113 جم) تصبح 16 ملعقة كبيرة (226 جم). أما الأوقات ودرجات الحرارة وأحجام العبوات فتبقى كما هي.",
    "Leaving something out really leaves it out": "ما تستبعده يُستبعد فعلًا", "Search for gluten free cake, no dairy or eggless, and recipes that contain it are gone. The ones we can't be sure about are left out too, and counted. Gluten and nuts are new under Leave out. This is not an allergy check: always read the labels.": "ابحث عن كيك خالٍ من الغلوتين أو بدون ألبان أو بدون بيض، ولن تظهر الوصفات التي تحتوي عليه. وما لا نستطيع التأكد منه يُستبعد أيضًا ويُذكر عدده. وأضفنا الغلوتين والمكسرات إلى خيارات الاستبعاد. هذا ليس فحصًا للحساسية: اقرأ الملصقات دائمًا.",
    "See where times and servings come from": "اعرف مصدر الوقت وعدد الحصص", "Each recipe says if its time and servings come from the original recipe, were estimated, or were written for this app. Estimates say about.": "كل وصفة تذكر هل وقتها وعدد حصصها من الوصفة الأصلية، أم تقدير، أم كُتبا لهذا التطبيق. والتقدير تسبقه كلمة حوالي.",
    "Ready to cook means ready": "«جاهزة للطبخ» تعني جاهزة فعلًا", "A recipe counts as ready only when you have everything it needs. Small missing things and swaps are listed apart, by name.": "لا تُحسب الوصفة جاهزة إلا إذا كان عندك كل ما تحتاجه. والنواقص الصغيرة والبدائل تظهر وحدها بأسمائها.",
    "Your changes stay saved": "تغييراتك تبقى محفوظة", "If the app is open twice, changes made in both are kept. And a backup you cancel no longer counts as a backup.": "إذا كان التطبيق مفتوحًا مرتين، تبقى التغييرات من الاثنتين. والنسخة الاحتياطية التي تلغيها لم تعد تُحسب نسخة.",
    "Easier every day": "أسهل كل يوم", "Meals show their full names and today comes first. Removed something by mistake? Tap Undo. Timers no longer cover Back and Next while you cook.": "تظهر أسماء الوجبات كاملة واليوم الحالي أولًا. أزلت شيئًا بالخطأ؟ اضغط تراجع. ولم تعد المؤقتات تغطي زرّي رجوع والتالي أثناء الطبخ.",
    "Arabic cooking mode, complete": "وضع الطبخ بالعربية كاملًا", "Every cooking screen is now in Arabic, with amounts in the right order.": "كل شاشات الطبخ صارت بالعربية، والكميات بترتيبها الصحيح."
  });
  LANG.addUI({ /* readiness */
    "Mon Breakfast": "فطور الإثنين", "Mon Lunch": "غداء الإثنين", "Mon Dinner": "عشاء الإثنين", "Mon Snack": "وجبة خفيفة الإثنين", "Tue Breakfast": "فطور الثلاثاء", "Tue Lunch": "غداء الثلاثاء", "Tue Dinner": "عشاء الثلاثاء", "Tue Snack": "وجبة خفيفة الثلاثاء", "Wed Breakfast": "فطور الأربعاء", "Wed Lunch": "غداء الأربعاء", "Wed Dinner": "عشاء الأربعاء", "Wed Snack": "وجبة خفيفة الأربعاء", "Thu Breakfast": "فطور الخميس", "Thu Lunch": "غداء الخميس", "Thu Dinner": "عشاء الخميس", "Thu Snack": "وجبة خفيفة الخميس", "Fri Breakfast": "فطور الجمعة", "Fri Lunch": "غداء الجمعة", "Fri Dinner": "عشاء الجمعة", "Fri Snack": "وجبة خفيفة الجمعة", "Sat Breakfast": "فطور السبت", "Sat Lunch": "غداء السبت", "Sat Dinner": "عشاء السبت", "Sat Snack": "وجبة خفيفة السبت", "Sun Breakfast": "فطور الأحد", "Sun Lunch": "غداء الأحد", "Sun Dinner": "عشاء الأحد", "Sun Snack": "وجبة خفيفة الأحد",
    "Step {#} of {#}": "الخطوة {#} من {#}", "Step {#} of {#} · ✓ done": "الخطوة {#} من {#} · ✓ تمّت", "Step {#}": "الخطوة {#}", "Done, next ›": "تمّ، التالي ›", "Now": "الآن", "Done": "تمّ",
    "Start a {#} min timer": "ابدأ مؤقّت {#} دقيقة", "⏱ Start a {#} min timer": "⏱ ابدأ مؤقّت {#} دقيقة", "Start a {#} hr timer": "ابدأ مؤقّت {#} ساعة", "⏱ Start a {#} hr timer": "⏱ ابدأ مؤقّت {#} ساعة", "Start a {#} hr {#} min timer": "ابدأ مؤقّت {#} ساعة و{#} دقيقة", "⏱ Start a {#} hr {#} min timer": "⏱ ابدأ مؤقّت {#} ساعة و{#} دقيقة",
    "The recipe says to do this meanwhile": "تقول الوصفة أن تفعل هذا في الأثناء", "Preparation only: no stove or oven needed": "تحضير فقط: لا يحتاج إلى موقد أو فرن", "of it waiting": "منها انتظار", "Not in your pantry:": "ليس في مخزنك:", "Swap:": "البديل:", "Your screen may turn off": "قد تنطفئ شاشتك", "1 meal": "وجبة واحدة", "{#} meal": "{#} وجبة", "{#} meals": "{#} وجبات", "({#} hidden)": "({#} مخفية)", "(square with the arrow).": "(المربّع ذو السهم).", "(square with the arrow)": "(المربّع ذو السهم)", "Past day 4, check before eating · made today": "تجاوزت اليوم الرابع، افحصها قبل الأكل · طُبخت اليوم", "Past day 4, check before eating · made yesterday": "تجاوزت اليوم الرابع، افحصها قبل الأكل · طُبخت أمس", "Past day 4, check before eating · made {#} days ago": "تجاوزت اليوم الرابع، افحصها قبل الأكل · طُبخت قبل {#} أيام", "Eat by tomorrow · made today": "كُلها قبل نهاية الغد · طُبخت اليوم", "Eat by tomorrow · made yesterday": "كُلها قبل نهاية الغد · طُبخت أمس", "Eat by tomorrow · made {#} days ago": "كُلها قبل نهاية الغد · طُبخت قبل {#} أيام", "Good for {#} more days · made today": "صالحة {#} أيام أخرى · طُبخت اليوم", "Good for {#} more days · made yesterday": "صالحة {#} أيام أخرى · طُبخت أمس", "Good for {#} more days · made {#} days ago": "صالحة {#} أيام أخرى · طُبخت قبل {#} أيام", "☀️ Screen stays on": "☀️ الشاشة تبقى مضاءة", "Screen stays on": "الشاشة تبقى مضاءة",
    "oven": "فرن", "large pot": "قدر كبيرة", "skillet or frying pan": "مقلاة", "baking dish or tray": "صينية أو طبق فرن", "blender or food processor": "خلاط أو محضّرة طعام", "grill": "شواية", "whisk": "مضرب يدوي",
    "Only with my equipment": "بأدواتي فقط", "to use up soon": "للاستعمال قريبًا", "Keep photo offline": "احفظ الصورة دون إنترنت", "⬇ Keep photo offline": "⬇ احفظ الصورة دون إنترنت", "✓ Photo kept offline": "✓ الصورة محفوظة دون إنترنت", "Put checked items in my pantry": "ضع المشتريات في مخزني", "🧺 Put checked items in my pantry": "🧺 ضع المشتريات في مخزني", "Save to…": "احفظ في…",
    "ready with what you have": "جاهزة بما عندك", "Why: ready with what you have": "السبب: جاهزة بما عندك",
    "Ready to cook": "جاهزة للطبخ", "Ready with a swap": "جاهزة مع بديل", "Missing 1 small thing": "ينقص شيء بسيط واحد", "Missing {#} small things": "تنقص {#} أشياء بسيطة", "Uses only everyday basics": "مكوناتها أساسيات يومية فقط", "Need 1 ingredient": "ينقص مكوّن واحد", "Need {#} ingredients": "ينقص {#} مكوّنات",
    "Missing, small difference if left out:": "ناقص، والفرق بسيط إن تركته:", "Optional:": "اختياري:", "I have everything": "عندي كل شيء", "I can leave out small things": "يمكنني ترك الأشياء البسيطة", "Swaps are OK too": "والبدائل مقبولة أيضًا", "I'd buy 1 thing": "قد أشتري شيئًا واحدًا", "I'd buy up to 3 things": "قد أشتري حتى 3 أشياء",
    "Missing 1 to 3 things": "تنقص من 1 إلى 3 أشياء", "missing 1 to 3 things": "تنقصها من 1 إلى 3 أشياء", "ready to cook": "جاهزة للطبخ", "Ready to cook now": "جاهزة للطبخ الآن", "add your pantry": "أضف مخزنك", "only small things missing": "تنقصها أشياء بسيطة فقط", "one thing to buy": "شيء واحد للشراء", "Why: one thing to buy": "السبب: شيء واحد للشراء", "Why: only small things missing": "السبب: تنقصها أشياء بسيطة فقط", "Have {#} of {#}": "عندك {#} من {#}"
  });
  if (typeof LANG !== "undefined") {
    const A2 = {
      "Warning from the recipe's source page": "تحذير من صفحة مصدر الوصفة",
      "Note from the recipe's source page": "ملاحظة من صفحة مصدر الوصفة",
      "From the original recipe": "من الوصفة الأصلية",
      "This recipe leaves something out": "هذه الوصفة لا تذكر أمرًا مهمًا",
      "Source:": "المصدر:",
      "Source, in our own words:": "المصدر، بصياغتنا:",
      "Their wording, without the page's links and formatting.": "النص من المصدر، مترجم من الإنجليزية، من دون روابط الصفحة وتنسيقها.",
      "Our translation. Show the German original": "ترجمتنا. إظهار النص الألماني الأصلي",
      "⛔ The steps are hidden for your safety": "⛔ الخطوات مخفية من أجل سلامتك",
      "Our copy of this recipe had left this warning out. The steps stay hidden, and cooking mode, serving changes and suggestions stay off, until a person qualified in food safety has reviewed the recipe.": "كانت نسختنا من هذه الوصفة قد أسقطت هذا التحذير. ستبقى الخطوات مخفية، ويبقى وضع الطبخ وتغيير عدد الحصص والاقتراحات متوقفة، إلى أن يراجع الوصفة شخص مؤهل في سلامة الغذاء.",
      "Not reviewed yet. Nothing was deleted: the recipe is stored exactly as it was imported.": "لم تُراجع بعد. لم يُحذف شيء: الوصفة محفوظة تمامًا كما استُوردت.",
      "The steps are hidden until a person qualified in food safety has reviewed this recipe.": "الخطوات مخفية إلى أن يراجع هذه الوصفة شخص مؤهل في سلامة الغذاء.",
      "Cooking mode is off for this recipe": "وضع الطبخ متوقف لهذه الوصفة",
      "Amounts are for the original {#} servings. Changing servings is off until this recipe has been reviewed.": "الكميات للعدد الأصلي من الحصص: {#}. تغيير عدد الحصص متوقف إلى أن تُراجع هذه الوصفة.",
      "Show your own steps (not reviewed)": "إظهار خطواتك أنت (لم تُراجع)",
      "Changing servings is off until this recipe has been reviewed": "تغيير عدد الحصص متوقف حتى تُراجع هذه الوصفة",
      "You can edit this version once the recipe has been reviewed": "يمكنك تعديل هذه النسخة بعد مراجعة الوصفة", "Your data is back ♡": "عادت بياناتك ♡",
      "You can make your own version once this recipe has been reviewed": "يمكنك عمل نسختك الخاصة بعد مراجعة هذه الوصفة"
    };
    const say = k => A2[k] || k, ext = typeof SAFETY_AR !== "undefined" ? SAFETY_AR : {};
    for (const i in SAF) for (const n of SAF[i].n) if (ext[n[2]]) { const w = n[0] === "pub" ? " (" + n[3] + ")" : ""; A2[LEAD[n[0]] + w + ": " + n[2]] = say(LEAD[n[0]]) + w + ": " + ext[n[2]]; }
    LANG.addUI(A2); const C2 = {}; for (const o of [ext, A2]) for (const k in o) if (!k.includes("{#}")) C2[LANG.h(k)] = o[k]; LANG.addC(C2);
  }
  const snoteText = r => { const b = baseOf(r), x = b && SAF[b.id]; return x ? x.n.map(n => LEAD[n[0]] + (n[0] === "pub" ? " (" + n[3] + ")" : "") + ": " + n[2]) : []; };
  function safety(r) {
    if (memoS.has(r.id)) return memoS.get(r.id);
    const out = [], low = (r.st || []).join(" ").toLowerCase(), name = String(r.n || "").toLowerCase();
    if (!r.st || !r.st.length || /biltong|jerky|bresaola|\bcured\b|pickled|kilishi/.test(name)) { memoS.set(r.id, out); return out; }
    const it = r.i.map(g => String(g.item || "").toLowerCase()), meat = it.filter(x => !NOTMEAT.test(x));
    const has = re => meat.some(x => re.test(x)), cue = k => CUE.any.test(low) || CUE[k].test(low);
    const long = /\bhours?\b|\b(?:4[5-9]|[5-9]\d|1\d\d)\s*(?:-\s*\d+\s*)?min/.test(low);
    const raw = RAWDISH.test(name) || /\bserve(?:d)? raw\b|\braw fish\b/.test(low);
    if (raw && (has(/\bfish\b|salmon|tuna|trout|shrimp|prawn|scallop|beef|steak|lamb|pork|meat|mince|hackfleisch|octopus|squid|sea bass|snapper|halibut|cod|mackerel/)))
      out.push("Food safety: this dish is eaten raw (acid does not cook it safely). Use very fresh fish or meat from a trusted source (fish sold for raw eating, or previously frozen); not advised for pregnant people, young children, older adults or anyone with weakened immunity.");
    else {
      if (has(/chicken|turkey|duck|goose|poultry|hen\b|quail|pigeon|guinea fowl/)) { if (!cue("poultry")) out.push("Food safety: cook poultry until it reaches 165°F (74°C) in the thickest part."); }
      else if (has(/ground (beef|pork|lamb|meat|veal)|minced? (beef|pork|lamb|meat|veal|steak)|lean minced|\bmince\b|burger|sausage|hackfleisch|kofta|kefta/)) { if (!cue("ground")) out.push("Food safety: cook ground meat and sausages until they reach 160°F (71°C) in the center."); }
      else if (has(/\bliver\b|\bkidneys?\b|sweetbread|\btripe\b|kebda|\bleber/)) { if (!CUE.any.test(low)) out.push("Food safety: cook liver and other organ meats to 160°F (71°C)."); }
      else if (has(/\bpork\b|pork (chop|loin|shoulder|belly|tenderloin)/)) { if (!cue("whole") && !long) out.push("Food safety: cook whole cuts of pork to at least 145°F (63°C), then rest 3 minutes."); }
      else if (has(/\bbeef\b|steak|\blamb\b|mutton|\bveal\b|\bgoat\b|venison|sirloin|tenderloin|brisket|chuck|ribeye|rib eye|lamb chop/) && !has(/(?:salmon|tuna|fish|swordfish|halibut|cauliflower|cabbage) steak/)) { if (!cue("whole") && !long) out.push("Food safety: cook whole cuts of beef, lamb, veal or goat to at least 145°F (63°C), then rest 3 minutes."); }
      if (has(/\bfish\b|salmon|\bcod\b|tilapia|trout|halibut|haddock|snapper|sea bass|mackerel|sardine|catfish|tuna steak|fresh tuna|swordfish|shrimp|prawn|scallop|mussel|clam|oyster|crab|lobster|squid|calamari|octopus/) && !cue("sea"))
        out.push(has(/mussel|clam|oyster/) ? "Food safety: cook shellfish until the shells open and discard any that stay closed; cook fish and shrimp until opaque (145°F / 63°C for fish)." : "Food safety: cook fish to 145°F (63°C), until the flesh is opaque and separates easily; shrimp, prawns and scallops until firm and opaque.");
    }
    if (it.some(x => /\beggs?\b|yolk/.test(x)) && RAWEGG.test(name) && !/\bbake|oven|\b160\s*°|double boiler|until (?:thick|it coats)|custard|cook(?:ed)? (?:the )?(?:egg|yolk)/.test(low))
      out.push("Food safety: the eggs in this recipe are not cooked; use pasteurized eggs, especially for pregnant people, young children, older adults or anyone with weakened immunity.");
    if (LEFT.test(low) && !/^(baking|treats)$/.test(r.c) && meat.some(x => /chicken|turkey|beef|pork|lamb|\bfish\b|salmon|shrimp|prawn|crab|\brice\b|meat|sausage|seafood|mince/.test(x)))
      out.push("Food safety: refrigerate leftovers within 2 hours of cooking and eat within 3–4 days; reheat to 165°F (74°C), until steaming hot.");
    memoS.set(r.id, out); return out;
  }
  function notes(r) {
    if (!r) return [];
    if (memo.has(r.id)) return memo.get(r.id);
    const a = [], f = typeof AUDITFIX !== "undefined" && AUDITFIX[r.id];
    if (f && f.note) a.push(f.note);
    a.push(...safety(r));
    memo.set(r.id, a); return a;
  }
  const auto = r => { const n = notes(r); return n.length ? `<div class="rnote" role="note">${n.map(x => `<p>${/^Food safety:/.test(x) ? "🌡️ " : "⚠️ "}${esc(x)}</p>`).join("")}</div>` : ""; };
  /* everything that must be read before cooking; on a recipe page the "steps hidden" box already stands above the ingredients */
  const box = r => snote(r) + auto(r);
  const all = r => (r ? snoteText(r).concat(notes(r)) : []);
  window.RNOTES = all; window.RNOTE_BOX = box; window.SNOTE_BOX = snote;
  if (typeof stepsHtml === "function") { const _s = stepsHtml; stepsHtml = function (r, f) { return (baseOf(r) && baseOf(r).hold ? auto(r) : box(r)) + _s.apply(this, arguments); }; }
  if (typeof bookPages === "function") {
    const _b = bookPages;
    const fix = h => typeof h === "string" ? h.replace(/<ol class="st2" id="bs-(-?\d+)">/g, (m, id) => box(R_(+id)) + m) : h;
    bookPages = function () { const out = _b.apply(this, arguments); return Array.isArray(out) ? out.map(fix) : fix(out); };
  }
  if (typeof rCook === "function") {
    const _c = rCook;
    rCook = function () { const v = _c.apply(this, arguments); try { const r = R_(ck.id), b = document.getElementById("ckBody"); if (r && b && ck.i <= 0 && !b.querySelector(".rnote")) b.insertAdjacentHTML("afterbegin", box(r)); } catch (e) {} return v; };
  }
  const st = document.createElement("style");
  st.textContent = `.rnote{border:1.5px solid #d39b2a;background:color-mix(in srgb,#f2c14e 16%,transparent);border-radius:14px;padding:10px 12px;margin:10px 0;font-size:14px;line-height:1.4}.rnote p{margin:0}.prov{font-size:14px;line-height:1.45;margin:2px 0 12px;color:var(--mut,#6B5A4E)}.prov p{margin:0 0 3px}.prov summary{cursor:pointer;min-height:32px;display:flex;align-items:center;text-decoration:underline}.prov q{font-style:italic}.prov details p{margin:0 0 10px}.rnote p+p,.srcn p+p,.srcn details{margin-top:6px}.srcn+.srcn,.srcn+p{margin-top:12px}.srcn a,.rnote a{text-decoration:underline}.risk.hold{font-size:15px;line-height:1.45}.risk.hold p{margin:0 0 6px}.srcn summary{cursor:pointer;min-height:32px}`;
  document.head.appendChild(st);
})();
