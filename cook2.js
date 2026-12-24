/* v5.25.2: the Cook tab. A way to stop cooking, many more techniques, a Tips & tricks collection, and a natural reading voice.
   Loaded after v525.js. Everything is added around the existing cook mode (kitchen.js), Cook tab (life.js) and technique guide.
   The text here is written in English and Arabic side by side; it is marked data-noi18n so the Arabic is exactly what is written. */
"use strict";
(function () {
  const AR = () => typeof LANG !== "undefined" && LANG.cur() === "ar";
  const L = (e, a) => AR() ? a : e;

  /* ======================================================================================================== 1. Stop cooking */
  function stopCooking() {
    try { speakAuto = false; } catch (e) {}
    try { speechSynthesis.cancel(); } catch (e) {}
    delete S.cookSess; S.timers = []; save();
    if (typeof ck !== "undefined" && ck) closeCook(); else render(true);
    try { if (typeof tAfter === "function") tAfter(); } catch (e) {}
    toast(L("Cooking stopped. Your place and timers were cleared.", "تم إيقاف الطبخ ومسح مكانك والمؤقّتات."));
  }
  A.kStop = () => {
    const ss = S.cookSess, id = (typeof ck !== "undefined" && ck) ? ck.id : (ss && ss.id), r = id ? R_(id) : null, nt = (S.timers || []).length;
    if (!r && !nt) { toast(L("Nothing is being cooked right now.", "لا يوجد طبخ جارٍ الآن.")); return; }
    const en = [r ? "your place in " + r.n : "", nt ? nt + " running timer" + (nt > 1 ? "s" : "") : ""].filter(Boolean).join(" and ");
    const ar = [r ? "مكانك في " + r.n : "", nt ? nt + " مؤقّت جارٍ" : ""].filter(Boolean).join(" و");
    confirmDlg(L("Stop cooking?", "إيقاف الطبخ؟"), L(`This clears ${en}. Your saved recipes and notes are not touched.`, `سيُمسح ${ar}. لا تتأثر الوصفات المحفوظة ولا الملاحظات.`),
      L("Yes, stop cooking", "نعم، أوقف الطبخ"), stopCooking);
    try { if (typeof ck !== "undefined" && ck) $("#shw").style.zIndex = 300; } catch (e) {}
  };
  { const _r = rCook; rCook = function () { _r.apply(this, arguments); const c = $("#cook"); if (c && !c.querySelector(".ck-stopw")) c.insertAdjacentHTML("beforeend", `<div class="ck-stopw"><button class="link" data-a="kStop" data-noi18n>${L("Stop cooking", "إيقاف الطبخ")}</button></div>`); }; }

  /* ======================================================================================================== 2. Techniques */
  /* name, how, mistake: each [English, Arabic]; g = group. Existing technique entries (life.js TECH) are kept and grouped too. */
  const GROUPS = [
    ["knife", "Knife skills", "مهارات السكين"], ["heat", "Heat and browning", "الحرارة والتحمير"], ["sauce", "Sauces, seasoning and flavor", "الصلصات والتتبيل والنكهة"],
    ["bake", "Baking and dough", "الخَبز والعجين"], ["done", "Doneness and safety", "النضج والسلامة"]
  ];
  const OLD = { knife: ["dice", "mince", "julienne", "chiffonade", "zest"], heat: ["blanch", "sear", "saute", "braise", "simmer", "caramelize", "deglaze", "reduce", "rest", "bloom"], sauce: ["emulsify", "temper"], bake: ["fold", "knead", "proof", "cream", "whisk"] };
  const T2 = [];
  const t = (g, n, na, h, ha, m, ma) => T2.push({ g, n: [n, na], h: [h, ha], m: [m, ma] });
  t("knife", "Claw grip", "قبضة المخلب",
    "Curl the fingertips of your guiding hand under and tuck the thumb behind them, so the flat of the blade rides against your knuckles. Use a gentle rocking motion and let the knife do the work.",
    "اثنِ أطراف أصابع يدك الممسكة للداخل وخبّئ الإبهام خلفها، فيستند جانب النصل إلى مفاصل أصابعك. استخدم حركة هزّ خفيفة ودع السكين تقوم بالعمل.",
    "Reaching over the food with flat, open fingers lets the blade slip onto them. Put a damp towel under the board so it doesn't slide.",
    "مدّ الأصابع مفتوحة فوق الطعام يجعل النصل ينزلق عليها. ضع منشفة مبلّلة تحت لوح التقطيع كي لا يتحرك.");
  t("knife", "Dice an onion", "تقطيع البصل مكعبات",
    "Halve it through the root and peel. Make horizontal cuts toward the root without cutting through, then vertical cuts, then slice across. The root holds everything together while you cut.",
    "اقطع البصلة نصفين عبر الجذر وقشّرها. اعمل شقوقًا أفقية باتجاه الجذر دون قطعه تمامًا، ثم شقوقًا رأسية، ثم قطّعها عرضيًا. يبقى الجذر ممسكًا بالقطع أثناء التقطيع.",
    "Cutting the root off first makes the onion fall apart and the pieces come out uneven.",
    "قطع الجذر أولًا يجعل البصلة تتفكك وتخرج القطع غير متساوية.");
  t("knife", "Peel and crush garlic", "تقشير الثوم وهرسه",
    "Press a clove under the flat of a knife until the skin splits, then slip it off. To make a paste, slice, sprinkle with a pinch of salt and drag the flat of the knife over it until smooth.",
    "اضغط فصّ الثوم تحت الجانب المسطّح من السكين حتى تنشقّ القشرة ثم انزعها. لعمل معجون، شرّحه وانثر عليه قليلًا من الملح وافرده بالجانب المسطّح من السكين حتى يصير ناعمًا.",
    "Old garlic with a green sprout tastes harsh. Cut the sprout out before using it.",
    "الثوم القديم الذي فيه برعم أخضر طعمه لاذع. اقطع البرعم قبل الاستعمال.");
  t("knife", "Brunoise", "برونوا (مكعبات صغيرة جدًا)",
    "Julienne first, then gather the sticks and cut across into tiny cubes about ⅛ in (3 mm). Use it where the pieces should melt into a sauce, soup base or stuffing.",
    "قطّع الخضار أولًا أعوادًا رفيعة، ثم اجمعها واقطعها عرضيًا إلى مكعبات صغيرة نحو ⅛ بوصة (3 مم). تُستعمل حيث يجب أن تذوب القطع في الصلصة أو أساس الحساء أو الحشوة.",
    "Starting with uneven sticks gives cubes in every size, and they cook unevenly.",
    "البدء بأعواد غير متساوية يعطي مكعبات بأحجام مختلفة تنضج بشكل غير متساوٍ.");
  t("knife", "Supreme citrus", "فصوص الحمضيات الخالية من القشر",
    "Slice off the top and bottom, cut away the peel and white pith following the curve of the fruit, then cut between the membranes to free clean segments. Squeeze the leftover core for juice.",
    "اقطع الطرف العلوي والسفلي، ثم أزل القشرة والجزء الأبيض بقطع منحنٍ يتبع شكل الثمرة، ثم اقطع بين الأغشية لتحرير الفصوص نظيفة. اعصر البقية للحصول على العصير.",
    "Leaving the white pith on makes the segments bitter.", "ترك الجزء الأبيض يجعل الفصوص مُرّة.");
  t("heat", "Toast spices, nuts and seeds", "تحميص التوابل والمكسرات والبذور",
    "Heat them in a dry pan over medium heat, shaking often, for 1 to 4 minutes until fragrant and a shade darker. Tip them onto a cool plate right away.",
    "سخّنها في مقلاة جافة على نار متوسطة مع هزّها باستمرار من دقيقة إلى 4 دقائق حتى تفوح رائحتها ويغمق لونها قليلًا. انقلها فورًا إلى طبق بارد.",
    "Walking away: they go from toasted to burnt in seconds and keep cooking in the hot pan.",
    "الابتعاد عنها: تنتقل من محمّصة إلى محروقة في ثوانٍ وتستمر في النضج في المقلاة الساخنة.");
  t("heat", "Roast vegetables", "تحميص الخضار في الفرن",
    "Cut the pieces evenly, toss with oil and salt, and spread in a single layer on a hot sheet pan at 425°F (220°C). Turn once, halfway through.",
    "قطّع الخضار بحجم متساوٍ، وقلّبها بالزيت والملح، وافردها في طبقة واحدة على صينية ساخنة عند 425°ف (220°م). اقلبها مرة واحدة في منتصف الوقت.",
    "Crowding the pan makes them steam and go soft instead of browning. Use two pans if needed.",
    "تكديس الخضار يجعلها تُطهى بالبخار وتلين بدل أن تتحمّر. استعمل صينيتين عند الحاجة.");
  t("heat", "Stir-fry", "القلي السريع (ستير فراي)",
    "Prep and line up everything first, because it moves fast. Heat the pan until very hot, add an oil with a high smoke point, cook in small batches, keep the food moving and add the sauce at the end.",
    "جهّز كل شيء ورتّبه أولًا لأن الطبخ سريع. سخّن المقلاة جدًا، وأضف زيتًا ذا نقطة دخان عالية، واطهُ على دفعات صغيرة، وحرّك الطعام باستمرار، وأضف الصلصة في النهاية.",
    "Overloading the pan or adding cold, wet food drops the temperature, and the food stews instead of frying.",
    "إكثار الطعام في المقلاة أو إضافة طعام بارد ومبلّل يخفض الحرارة فيُطهى الطعام بالسلق بدل القلي.");
  t("heat", "Poach", "السلق الهادئ (البوشيه)",
    "Cover the food with liquid at about 160 to 180°F (70 to 82°C): it should barely tremble, with no bubbles rising. The gentle heat keeps eggs, fish and chicken tender.",
    "غطِّ الطعام بسائل حرارته نحو 160 إلى 180°ف (70 إلى 82°م): يرتجف بالكاد دون فقاعات صاعدة. الحرارة الهادئة تُبقي البيض والسمك والدجاج طرية.",
    "Letting it boil makes eggs rubbery and breaks fish apart.", "الغليان يجعل البيض مطّاطيًا ويفتّت السمك.");
  t("heat", "Steam", "الطهي على البخار",
    "Bring the water to a boil below the basket, add the food, cover tightly and keep the water level below the food.",
    "اترك الماء يغلي تحت السلة، ثم ضع الطعام وغطِّ بإحكام وأبقِ مستوى الماء دون الطعام.",
    "Lifting the lid often, or letting the pot boil dry.", "رفع الغطاء مرارًا أو ترك الإناء يجفّ من الماء.");
  t("heat", "Boil pasta", "سلق المعكرونة",
    "Use plenty of water and salt it well; it should taste like mild sea water. Stir at the start, save a cup of the starchy water, then finish the pasta in the sauce for a minute with a splash of that water.",
    "استعمل ماءً وفيرًا وملّحه جيدًا حتى يكون طعمه كماء البحر الخفيف. حرّك في البداية، واحتفظ بكوب من ماء السلق النشوي، ثم أنهِ المعكرونة في الصلصة دقيقة مع رشّة من ذلك الماء.",
    "Rinsing pasta washes off the starch that makes sauce cling. Rinse only for cold salads.",
    "شطف المعكرونة يزيل النشا الذي يجعل الصلصة تلتصق بها. اشطفها فقط للسلطات الباردة.");
  t("heat", "Render fat", "إذابة الدهن",
    "Start bacon, duck skin or fatty cuts in a cold pan over medium-low heat so the fat melts slowly and the skin turns crisp.",
    "ابدأ بالبيكون أو جلد البط أو القطع الدهنية في مقلاة باردة على نار متوسطة إلى هادئة ليذوب الدهن ببطء ويصير الجلد مقرمشًا.",
    "Starting in a hot pan burns the outside before the fat has melted.", "البدء في مقلاة ساخنة يحرق الخارج قبل أن يذوب الدهن.");
  t("heat", "Make a pan sauce", "تحضير صلصة المقلاة",
    "After searing, pour off excess fat, soften a little shallot or garlic, deglaze with wine or stock, reduce by about half, then swirl in a knob of cold butter off the heat.",
    "بعد التحمير اسكب الدهن الزائد، وأذبل قليلًا من الكراث الأخضر الصغير أو الثوم، وأضف النبيذ أو المرق وقلّصه إلى نحو النصف، ثم حرّك فيه قطعة زبدة باردة بعيدًا عن النار.",
    "Boiling the sauce after the butter goes in makes it separate and turn greasy.",
    "غلي الصلصة بعد إضافة الزبدة يفصلها ويجعلها دهنية.");
  t("heat", "Sweat vegetables", "إذبال الخضار",
    "Cook chopped onions or other vegetables gently in a little fat with a pinch of salt, stirring often, until soft and translucent but not browned.",
    "اطهُ البصل المقطّع أو غيره بهدوء في قليل من الدهن مع رشّة ملح مع التحريك المتكرر حتى يلين ويصير شفافًا دون أن يتحمّر.",
    "High heat browns them and gives bitterness instead of mild sweetness.", "الحرارة العالية تحمّره وتعطي مرارة بدل الحلاوة الخفيفة.");
  t("sauce", "Make a roux", "تحضير الروكس",
    "Cook equal parts butter and flour, stirring, for 1 to 2 minutes for a white sauce (longer for golden or brown). Add warm milk or stock gradually while whisking.",
    "اطهُ كميتين متساويتين من الزبدة والدقيق مع التحريك من دقيقة إلى دقيقتين للصلصة البيضاء (وأطول للون الذهبي أو البني). أضف الحليب أو المرق الدافئ تدريجيًا مع الخفق.",
    "Adding all the liquid at once makes lumps. If it lumps, whisk hard or blend.",
    "إضافة كل السائل دفعة واحدة تكوّن تكتلات. وإذا تكتّلت اخفقها بقوة أو اخلطها بالخلاط.");
  t("sauce", "Thicken with a slurry", "التسميك بمزيج النشا",
    "Stir cornstarch with an equal amount of cold water until smooth, whisk it into a simmering sauce and cook about a minute until it turns glossy.",
    "حرّك النشا مع كمية مساوية من الماء البارد حتى يصير ناعمًا، ثم اخفقه في صلصة تغلي بهدوء واطهُ نحو دقيقة حتى يصير لامعًا.",
    "Adding cornstarch straight to hot liquid makes clumps.", "إضافة النشا مباشرة إلى سائل ساخن تكوّن كتلًا.");
  t("sauce", "Season in layers, then fix at the end", "التتبيل على مراحل ثم التصحيح في النهاية",
    "Add a pinch of salt at each stage, then taste at the end. Flat? Add salt. Heavy or dull? Add acid such as lemon or vinegar. Too sharp? Add a little fat or sweetness.",
    "أضف رشّة ملح في كل مرحلة ثم تذوّق في النهاية. الطعم باهت؟ أضف ملحًا. ثقيل أو مطفأ؟ أضف حامضًا كالليمون أو الخل. حادّ جدًا؟ أضف قليلًا من الدهن أو السكر.",
    "Salting only at the end leaves the flavor on the surface instead of inside the food.",
    "التمليح في النهاية فقط يترك النكهة على السطح لا داخل الطعام.");
  t("sauce", "Marinate", "التتبيل بالنقع",
    "Use salt, acid, oil and aromatics. Fish and shellfish need only 15 to 30 minutes in an acidic marinade, chicken a few hours, tougher meat up to overnight. Always in the fridge.",
    "استعمل الملح والحمض والزيت والمنكّهات. السمك والمأكولات البحرية تكفيها 15 إلى 30 دقيقة في مَرينَاد حمضي، والدجاج بضع ساعات، واللحم القاسي حتى الليل. دائمًا في الثلاجة.",
    "Too long in acid turns the surface mushy. Never use leftover raw-meat marinade as a sauce unless you boil it first.",
    "البقاء طويلًا في الحمض يجعل السطح هلاميًا. لا تستعمل بقايا مَرينَاد اللحم النيئ صلصةً إلا بعد غليها.");
  t("sauce", "Brine", "النقع في محلول ملحي",
    "Dissolve salt in cold water (roughly 5 percent, about 50 g per liter), submerge chicken or pork for 1 to 4 hours in the fridge, then pat dry. It keeps the meat juicy.",
    "أذب الملح في ماء بارد (نحو 5 بالمئة أي قرابة 50 غ لكل لتر)، وانقع الدجاج أو لحم الخنزير من ساعة إلى 4 ساعات في الثلاجة، ثم جفّفه. يُبقي اللحم عصيريًا.",
    "Brining too long makes meat spongy and salty, and salting the pan sauce afterwards makes it worse.",
    "الإطالة في النقع تجعل اللحم إسفنجيًا ومالحًا، وتمليح صلصة المقلاة بعدها يزيد الأمر سوءًا.");
  t("sauce", "Bread and fry (dredge)", "التغليف بالدقيق والبيض والبقسماط ثم القلي",
    "Set up three bowls: seasoned flour, beaten egg, crumbs. Keep one hand for dry and one for wet. Press the crumbs on, rest 10 minutes, then fry in oil at about 350°F (175°C).",
    "جهّز ثلاث أوانٍ: دقيق متبّل، وبيض مخفوق، وبقسماط. استعمل يدًا للجاف ويدًا للمبلّل. اضغط البقسماط، واتركه 10 دقائق، ثم اقلِه في زيت عند نحو 350°ف (175°م).",
    "Oil that's too cool soaks into the breading. Oil that's too hot burns it before the inside is cooked.",
    "الزيت الفاتر يتشرّبه الغلاف، والزيت الشديد السخونة يحرقه قبل أن ينضج الداخل.");
  t("bake", "Measure flour correctly", "قياس الدقيق بشكل صحيح",
    "Fluff the flour, spoon it into the cup and level with a knife. A kitchen scale is even better, and every baking recipe works best by weight.",
    "فكّ الدقيق بالملعقة ثم املأ به الكوب وسوِّ السطح بسكين. الميزان أفضل، وكل وصفات الخبز تنجح أكثر بالوزن.",
    "Scooping with the cup packs in extra flour, and cakes and cookies turn dry and dense.",
    "الغرف بالكوب يضغط دقيقًا زائدًا فتصير الكعكات والبسكويت جافة وثقيلة.");
  t("bake", "Room-temperature ingredients", "مكونات بحرارة الغرفة",
    "Butter should dent under a finger but not look greasy (about 65°F or 18°C). Take eggs out 30 minutes ahead, or set them in warm water for 5 minutes.",
    "يجب أن تنغرز الإصبع في الزبدة دون أن تبدو دهنية (نحو 65°ف أو 18°م). أخرج البيض قبل 30 دقيقة، أو ضعه في ماء دافئ 5 دقائق.",
    "Cold eggs added to creamed butter make the batter curdle and bake dense.",
    "البيض البارد المضاف إلى الزبدة المخفوقة يجعل الخليط يتقطّع ويُخبز ثقيلًا.");
  t("bake", "Whip egg whites and cream", "خفق بياض البيض والكريمة",
    "Use a clean, dry bowl. Soft peaks bend over when you lift the whisk; stiff peaks stand straight. Add sugar gradually once the whites are foamy.",
    "استعمل وعاءً نظيفًا وجافًا. القمم الطرية تنحني عند رفع المخفقة، والقمم الجامدة تقف مستقيمة. أضف السكر تدريجيًا بعد أن يصير البياض رغويًا.",
    "A trace of yolk or grease stops whites from whipping, and over-whipped cream turns grainy, then to butter.",
    "أثر من الصفار أو الدهن يمنع خفق البياض، والكريمة المبالغ في خفقها تتحبّب ثم تتحول إلى زبدة.");
  t("bake", "Blind bake a crust", "خَبز العجينة مسبقًا",
    "Chill the shell, line it with parchment, fill with pie weights or dried beans, and bake until the edges are set. Remove the weights and bake until pale gold.",
    "برّد القالب بالعجينة، وبطّنه بورق الزبدة، واملأه بأثقال الفطيرة أو فاصوليا جافة، واخبزه حتى تثبت الحواف. أزل الأثقال واخبز حتى يصير اللون ذهبيًا فاتحًا.",
    "Skipping the chill makes the crust shrink and slump.", "ترك التبريد يجعل العجينة تنكمش وتنهار.");
  t("bake", "Melt chocolate gently", "إذابة الشوكولاتة بلطف",
    "Chop it, then melt in a bowl over barely simmering water (the bowl must not touch the water), or microwave at half power in 20-second bursts, stirring each time.",
    "قطّعها ثم أذبها في وعاء فوق ماء يكاد لا يغلي (على ألا يلمس الوعاء الماء)، أو في الميكروويف بنصف القدرة على فترات 20 ثانية مع التحريك كل مرة.",
    "A drop of water or steam makes chocolate seize into a grainy lump.", "قطرة ماء أو بخار تجعل الشوكولاتة تتكتّل وتتحبّب.");
  t("bake", "Cool before cutting", "التبريد قبل التقطيع",
    "Cakes, bread and bars finish setting as they cool. Wait until just warm, or follow the recipe's cooling time.",
    "الكعك والخبز والألواح تكمل تماسكها أثناء التبريد. انتظر حتى تصير دافئة فقط أو التزم بوقت التبريد في الوصفة.",
    "Slicing hot bread lets the steam out and leaves the crumb gummy.", "تقطيع الخبز وهو ساخن يُخرج البخار فتصير الفتّة لزجة.");
  t("done", "Use a thermometer", "استخدام ميزان الحرارة",
    "Insert it into the thickest part, away from bone. Poultry 165°F (74°C), ground meat 160°F (71°C), whole cuts of beef, pork and lamb and fish 145°F (63°C), with beef, pork and lamb rested 3 minutes.",
    "أدخله في أسمك جزء بعيدًا عن العظم. الدواجن 165°ف (74°م)، واللحم المفروم 160°ف (71°م)، والقطع الكاملة من البقر والخنزير والضأن والسمك 145°ف (63°م) مع ترك اللحم 3 دقائق للراحة.",
    "Judging by color: meat can brown before it is safe, or stay pink when it is.",
    "الحكم بالألوان: قد يتحمّر اللحم قبل أن ينضج بأمان، وقد يبقى ورديًا وهو ناضج.");
  t("done", "Boil eggs", "سلق البيض",
    "Lower eggs into simmering water. About 6 to 7 minutes gives a jammy yolk and 10 to 12 minutes fully set. Move them to ice water straight away.",
    "ضع البيض في ماء يغلي بهدوء. نحو 6 إلى 7 دقائق تعطي صفارًا طريًا و10 إلى 12 دقيقة تعطي بيضًا متماسكًا. انقله فورًا إلى ماء مثلج.",
    "Skipping the ice water leaves a green ring around the yolk and makes the egg harder to peel.",
    "ترك الماء المثلج يترك حلقة خضراء حول الصفار ويصعّب التقشير.");

  A.lTechAll = () => {
    const mist = L("Common mistake:", "خطأ شائع:");
    const old = k => { const x = TECH[k]; return x ? `<details class="help"><summary>${x[0]}</summary><p>${x[1]}</p><p class="mut"><b>Common mistake:</b> ${x[2]}</p></details>` : ""; };
    const nw = x => `<details class="help" data-noi18n><summary>${esc(L(x.n[0], x.n[1]))}</summary><p>${esc(L(x.h[0], x.h[1]))}</p><p class="mut"><b>${mist}</b> ${esc(L(x.m[0], x.m[1]))}</p></details>`;
    const body = GROUPS.map(([g, en, ar]) => `<h3 class="tg-h" data-noi18n>${esc(L(en, ar))}</h3>${(OLD[g] || []).map(old).join("")}${T2.filter(x => x.g === g).map(nw).join("")}`).join("");
    const n = Object.keys(TECH).length + T2.length;
    sheet(`<div class="d-body" style="padding-top:22px"><h2 class="d-t" data-noi18n>🔪 ${L("Technique guide", "دليل التقنيات")}</h2><p class="mut small" data-noi18n>${L(`${n} techniques. Tap one to open it.`, `${n} تقنية. اضغط على أي واحدة لفتحها.`)}</p>${body}</div>`, "tech");
  };

  /* ======================================================================================================== 3. Tips and tricks */
  const TIPS = [
    ["Flavor", "النكهة", [
      ["Taste as you cook", "تذوّق أثناء الطبخ", "Taste at every stage with a clean spoon. A recipe is a guide; your salt, your stove and your ingredients are different.", "تذوّق في كل مرحلة بملعقة نظيفة. الوصفة دليل فقط؛ فملحك وموقدك ومكوناتك مختلفة."],
      ["Acid wakes up a dull dish", "الحمض يوقظ الطبق الباهت", "A squeeze of lemon or a splash of vinegar at the end brightens soups, stews, beans and sauces.", "عصرة ليمون أو رشّة خل في النهاية تنعش الحساء واليخنات والفول والصلصات."],
      ["Bloom spices in oil", "فتّق التوابل في الزيت", "Fry ground spices in a little oil for 20 to 30 seconds before adding liquid. It deepens the flavor.", "قلِّ التوابل المطحونة في قليل من الزيت 20 إلى 30 ثانية قبل إضافة السائل. هذا يعمّق النكهة."],
      ["Add garlic late", "أضف الثوم متأخرًا", "Garlic burns in seconds and turns bitter. Add it after the onions have softened, and stir for 30 seconds.", "الثوم يحترق في ثوانٍ ويصير مرًّا. أضفه بعد أن يذبل البصل وحرّكه نحو 30 ثانية."],
      ["Herbs: tender at the end, woody at the start", "الأعشاب: الطرية في النهاية والخشبية في البداية", "Parsley, cilantro, dill and basil go in at the end. Rosemary, thyme and bay leaves can simmer for a long time.", "البقدونس والكزبرة والشبت والريحان تُضاف في النهاية. أما إكليل الجبل والزعتر وورق الغار فتتحمل الغليان الطويل."],
      ["Season in layers", "تبّل على مراحل", "A pinch of salt at each stage builds flavor all the way through. Check again at the end.", "رشّة ملح في كل مرحلة تبني النكهة من الداخل. تحقّق مرة أخرى في النهاية."]
    ]],
    ["Prep", "التحضير", [
      ["Read the whole recipe first", "اقرأ الوصفة كاملة أولًا", "Then measure and chop everything before heating anything. Cooking goes smoothly when nothing is a surprise.", "ثم قِس وقطّع كل شيء قبل تسخين أي شيء. يسير الطبخ بسلاسة حين لا تفاجئك خطوة."],
      ["A sharp knife is a safe knife", "السكين الحادة سكين آمنة", "A dull knife slips. Keep yours sharp, and use a damp towel under the cutting board so it can't slide.", "السكين الكليلة تنزلق. أبقِ سكينك حادة وضع منشفة مبلّلة تحت اللوح كي لا يتحرك."],
      ["Weigh when you bake", "زِن عند الخَبز", "Cups vary a lot with flour; grams don't. A cheap kitchen scale makes baking far more reliable.", "الأكواب تختلف كثيرًا مع الدقيق، أما الغرامات فلا. ميزان مطبخ رخيص يجعل الخبز أكثر ثباتًا."],
      ["Dry food browns, wet food steams", "الطعام الجاف يتحمّر والمبلّل ينضج بالبخار", "Pat meat, fish and vegetables dry with a paper towel before they go in the pan.", "جفّف اللحم والسمك والخضار بمنديل ورقي قبل وضعها في المقلاة."],
      ["Bring cold food out first", "أخرج الطعام البارد قبل الطبخ", "Take steaks and chops out of the fridge for 20 to 30 minutes before cooking, so they cook evenly. Not longer.", "أخرج الستيك والقطع من الثلاجة قبل الطبخ بـ20 إلى 30 دقيقة لتنضج بشكل متساوٍ. وليس أكثر."]
    ]],
    ["Heat", "الحرارة", [
      ["Let the pan heat first", "اترك المقلاة تسخن أولًا", "Add oil to a hot pan and wait for it to shimmer. Food in a cold pan sticks.", "ضع الزيت في مقلاة ساخنة وانتظر حتى يلمع. الطعام في مقلاة باردة يلتصق."],
      ["Don't crowd the pan", "لا تُكدّس المقلاة", "Crowded food steams. Cook in batches so each piece touches the hot surface.", "الطعام المتكدّس يُطهى بالبخار. اطهُ على دفعات ليلمس كل قطعة السطح الساخن."],
      ["Leave it alone", "اتركه دون تحريك", "Seared food releases from the pan by itself when it is browned. If it sticks, it isn't ready to turn.", "الطعام المحمّر ينفصل عن المقلاة وحده حين يتحمّر. إن التصق فلم يحن وقت قلبه."],
      ["Medium-low is a real setting", "النار الهادئة إعداد حقيقي", "Onions, garlic, eggs and sauces with cream or cheese do best on gentle heat. Patience beats high heat.", "البصل والثوم والبيض والصلصات بالكريمة أو الجبن تنجح على نار هادئة. الصبر أفضل من النار العالية."],
      ["Know your oven", "اعرف فرنك", "Many ovens run 25°F hot or cold. An inexpensive oven thermometer shows the real temperature. Always preheat fully.", "كثير من الأفران تسخن أو تبرد بنحو 25°ف عن المضبوط. ميزان حرارة رخيص للفرن يبيّن الحقيقة. وسخّن الفرن دائمًا تمامًا."],
      ["Lid on to heat, lid off to thicken", "الغطاء للتسخين وبدونه للتكثيف", "A lid brings a pot to a simmer faster. To thicken a sauce, take the lid off so the steam can escape.", "الغطاء يوصل الإناء إلى الغليان أسرع. ولتكثيف الصلصة انزع الغطاء ليخرج البخار."]
    ]],
    ["Rescue", "الإنقاذ", [
      ["Too salty", "مالح جدًا", "You can't take salt out. Add more of the other ingredients, or unsalted liquid, then balance with a little acid or sweetness.", "لا يمكن إخراج الملح. زِد من المكونات الأخرى أو أضف سائلًا غير مملّح ثم وازن بقليل من الحمض أو السكر."],
      ["Sauce too thin or too thick", "صلصة خفيفة جدًا أو ثقيلة جدًا", "Too thin: simmer uncovered, or stir in a cornstarch slurry. Too thick: add a splash of stock or water.", "خفيفة: دعها تغلي بلا غطاء أو أضف مزيج نشا. ثقيلة: أضف رشّة مرق أو ماء."],
      ["Sauce is splitting", "الصلصة تنفصل", "Take it off the heat and whisk in a spoonful of cold water or cream, a little at a time.", "ارفعها عن النار واخفق فيها ملعقة ماء بارد أو كريمة قليلًا قليلًا."],
      ["Burnt on the bottom", "احترق القاع", "Don't scrape. Move the unburnt food to a clean pot and stop stirring the bottom.", "لا تكشط. انقل الجزء غير المحروق إلى إناء نظيف ولا تحرّك القاع."],
      ["Dish tastes flat", "الطعم باهت", "It usually needs salt first, then acid. Taste after each fix.", "غالبًا يحتاج ملحًا أولًا ثم حمضًا. تذوّق بعد كل تعديل."]
    ]],
    ["Safety", "السلامة", [
      ["Keep raw and ready-to-eat apart", "افصل النيئ عن الجاهز", "Use separate boards and knives for raw meat. Don't rinse raw chicken: it spreads germs around the sink.", "استعمل ألواحًا وسكاكين منفصلة للّحم النيئ. لا تغسل الدجاج النيئ فهو ينشر الجراثيم في المغسلة."],
      ["Use a thermometer", "استعمل ميزان حرارة", "165°F (74°C) for poultry, 160°F (71°C) for ground meat, 145°F (63°C) for whole cuts and fish.", "165°ف (74°م) للدواجن، و160°ف (71°م) للمفروم، و145°ف (63°م) للقطع الكاملة والسمك."],
      ["Two-hour rule", "قاعدة الساعتين", "Refrigerate leftovers within 2 hours (1 hour if it is above 90°F). Reheat to 165°F.", "برّد الأطعمة المتبقية خلال ساعتين (ساعة إذا كانت الحرارة فوق 90°ف). وأعد تسخينها حتى 165°ف."],
      ["Thaw safely", "أذب التجميد بأمان", "In the fridge, in cold water changed every 30 minutes, or in the microwave. Never on the counter.", "في الثلاجة أو في ماء بارد يُغيَّر كل 30 دقيقة أو في الميكروويف. لا تتركه على الطاولة."],
      ["Raw dough and batter", "العجين والخليط النيئ", "Raw flour and raw eggs can carry germs. Don't taste dough or batter before it is baked.", "الدقيق النيئ والبيض النيئ قد يحملان جراثيم. لا تتذوق العجين أو الخليط قبل خَبزه."]
    ]]
  ];
  const allTips = () => TIPS.flatMap(g => g[2]);
  const tipOfDay = () => { const a = allTips(); return a[Math.floor(Date.now() / 864e5) % a.length]; };
  A.kTips = () => {
    const body = TIPS.map(([en, ar, L2]) => `<h3 class="tg-h" data-noi18n>${esc(L(en, ar))}</h3>${L2.map(x => `<details class="help" data-noi18n><summary>${esc(L(x[0], x[1]))}</summary><p>${esc(L(x[2], x[3]))}</p></details>`).join("")}`).join("");
    sheet(`<div class="d-body" style="padding-top:22px"><h2 class="d-t" data-noi18n>${SV.bulb} ${L("Tips & tricks", "نصائح وحيل")}</h2><p class="mut small" data-noi18n>${L(`${allTips().length} tips from the kitchen. Tap one to open it.`, `${allTips().length} نصيحة من المطبخ. اضغط على أي واحدة لفتحها.`)}</p>${body}</div>`, "tips");
  };

  /* ======================================================================================================== 4. The Cook tab */
  /* refined line icons (one family: 24 px, thin round strokes) */
  const svg = p => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const SV = {
    timer: svg('<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.6 1.8M9.5 3h5M12 3v3M18.3 6.7l1.2-1.2"/>'),
    help: svg('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.4"/><path d="M6 6l3.6 3.6M18 6l-3.6 3.6M6 18l3.6-3.6M18 18l-3.6-3.6"/>'),
    knife: svg('<g transform="rotate(-38 12 12)"><rect x="1.5" y="9.6" width="6.500" height="3.800" rx="1.600"/><path d="M8 9.600h12.200c1.300 0 2.300.8 2.800 1.800-1.800 2.900-5.300 4.600-9.300 4.600H8z"/><path d="M8 9.600v6.400"/></g>'),
    bulb: svg('<path d="M9 17.5h6M10 20.5h4M12 3.5a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3.5z"/>'),
    prep: svg('<rect x="5" y="4.5" width="14" height="16" rx="2"/><path d="M9 4.5h6v2.5H9zM8.5 11.5l1.5 1.5 2.5-2.7M8.5 16.5h7"/>'),
    voice: svg('<path d="M5 9.5v5M8.5 7v10M12 4.5v15M15.5 8v8M19 10.5v3"/>'),
    stop: svg('<rect x="6.5" y="6.5" width="11" height="11" rx="2"/>'),
    pot: svg('<path d="M4.5 10.5h15v5.5a3 3 0 0 1-3 3h-9a3 3 0 0 1-3-3zM2.8 10.5h18.4M9 6.5c0-1 .8-1.4.8-2.3M13 6.5c0-1 .8-1.4.8-2.3"/>')
  };
  V.cook = function () {
    const ss = S.cookSess, r = ss && R_(ss.id), t = todayIso(), today = (S.plan[t] || []).map(e => R_(e.id)).filter(Boolean), tip = tipOfDay(), nt = (S.timers || []).length;
    const step = r ? (ss.i >= 0 ? L(`Step ${ss.i + 1} of ${r.st.length}`, `الخطوة ${ss.i + 1} من ${r.st.length}`) : L("Getting ingredients ready", "تجهيز المكونات")) : "";
    const pct = r ? Math.max(4, Math.round(100 * Math.max(0, ss.i + 1) / (r.st.length + 1))) : 0;
    const hero = r ? `<section class="ck-hero on"><div class="ck-hr">${mini(r, 1)}<div class="ck-hn"><small data-noi18n>${L("Cooking now", "تطبخ الآن")}</small><b>${esc(r.n)}</b><span data-noi18n>${step}</span></div></div>
<div class="ck-bar"><i style="width:${pct}%"></i></div>
<div class="ck-hb"><button class="btn big" data-a="kResume" data-noi18n>${L("Resume cooking", "متابعة الطبخ")}</button><button class="btn ghost" data-a="kStop" data-noi18n>${SV.stop} ${L("Stop", "إيقاف")}</button></div></section>`
      : `<section class="ck-hero"><div class="ck-hi" aria-hidden="true">${SV.pot}</div><b data-noi18n>${L("What are we cooking?", "ماذا سنطبخ اليوم؟")}</b><p class="mut" data-noi18n>${L("Pick any recipe and tap Start cooking for step-by-step mode with timers, swaps and read-aloud.", "اختر أي وصفة واضغط «ابدأ الطبخ» لوضع الخطوات مع المؤقّتات والبدائل والقراءة بالصوت.")}</p><button class="btn big" data-a="go" data-t="recipes" data-noi18n>${L("Browse recipes", "تصفّح الوصفات")}</button></section>`;
    const tl = S.timeline ? `<section class="card ck-tl"><div><b data-noi18n>⏱ ${L("Tonight's plan", "خطة الليلة")}</b><div class="mut small" data-noi18n>${L("Eat at", "موعد الأكل")} ${hhmm(S.timeline.serveAt)}</div></div><button class="btn sm" data-a="kTLOpen" data-noi18n>${L("Open plan", "افتح الخطة")}</button></section>` : "";
    const td = today.length ? `<h2 class="ck-h" data-noi18n>${L("On today's plan", "في خطة اليوم")}</h2><div class="ck-today">${today.map(x => `<div class="ck-tc">${mini(x, 1)}<b>${esc(x.n)}</b><small>${typeof tShort === "function" ? (AR() ? LANG.tr(tShort(x)) : tShort(x)) : x.t + " min"}</small><button class="btn sm" data-a="cook" data-id="${x.id}" data-noi18n>${L("Cook", "اطبخ")}</button></div>`).join("")}</div>` : "";
    const tile = (a, ic0, en, ar, sub) => `<button class="ck-tile" data-a="${a}" data-noi18n><span class="ck-ti">${ic0}</span><b>${L(en, ar)}</b><small>${sub}</small></button>`;
    const nTech = Object.keys(TECH).length + T2.length, nTip = allTips().length;
    const tools = `<h2 class="ck-h" data-noi18n>${L("Kitchen tools", "أدوات المطبخ")}</h2><div class="ck-tools">${
      tile("timers", SV.timer, "Timers", "المؤقّتات", (nt ? L(nt + " running · ", nt + " جارٍ · ") : "") + L("Count down several steps at once", "عدّ تنازلي لعدة خطوات معًا"))}${
      tile("kHelp", SV.help, "Kitchen help", "مساعدة المطبخ", L("Dish went wrong? Find a quick fix", "الطبق لم ينجح؟ اعثر على حل سريع"))}${
      tile("lTechAll", SV.knife, "Techniques", "التقنيات", L(nTech + " how-to guides, from dicing to baking", nTech + " دليلًا من التقطيع إلى الخَبز"))}${
      tile("kTips", SV.bulb, "Tips & tricks", "نصائح وحيل", L(nTip + " small habits for better flavor", nTip + " عادة صغيرة لنكهة أفضل"))}${
      tile("lPrep", SV.prep, "Prep plan", "خطة التحضير", L("Prep shared ingredients once for the week's meals", "جهّز المكونات المشتركة مرة واحدة لوجبات الأسبوع"))}${
      tile("kVoice", SV.voice, "Reading voice", "صوت القراءة", L("Choose how steps sound when read aloud", "اختر كيف تُسمع الخطوات عند قراءتها"))}</div>`;
    const tp = `<section class="ck-tip" data-a="kTips" role="button" tabindex="0" data-noi18n><small>${SV.bulb} ${L("Tip of the day", "نصيحة اليوم")}</small><b>${esc(L(tip[0], tip[1]))}</b><span>${esc(L(tip[2], tip[3]))}</span></section>`;
    return `<div class="ck-hdr"><h1 class="h1">${L("Cooking", "الطبخ")}</h1><button class="chip ck-stop-tab" data-a="kStop" data-noi18n>${SV.stop} ${L("Stop cooking", "إيقاف الطبخ")}</button></div>${hero}${tl}${td}${tools}${tp}`;
  };

  /* ======================================================================================================== 5. A natural reading voice */
  const BAD = /^(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Wobble|Good News|Jester|Organ|Superstar|Trinoids|Whisper|Zarvox|Fred|Junior|Ralph|Kathy|Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley)\b/i;
  const GOOD = /premium|enhanced|natural|neural|online|siri|wavenet/i;
  const NAMES = /\b(Samantha|Ava|Allison|Serena|Nicky|Karen|Moira|Tessa|Daniel|Aria|Jenny|Sonia|Libby|Google US English|Google UK English Female|Zoe)\b/i;
  const norm = l => String(l || "").replace("_", "-").toLowerCase();
  const voices = () => { try { return speechSynthesis.getVoices() || []; } catch (e) { return []; } };
  const prefKey = "re-voice", rateKey = "re-voice-rate";
  const rate = () => { const r = parseFloat(localStorage.getItem(rateKey)); return r >= .6 && r <= 1.3 ? r : .92; };
  function score(v) {
    let s = 0; const l = norm(v.lang), n = v.name || "";
    if (BAD.test(n)) return -100;
    if (l === "en-us") s += 20; else if (l === "en-gb" || l === "en-au" || l === "en-ca") s += 14; else if (l.startsWith("en")) s += 6;
    if (GOOD.test(n)) s += 50; if (NAMES.test(n)) s += 30; if (/compact/i.test(n)) s -= 25; if (v.localService) s += 4; if (v.default) s += 2;
    return s;
  }
  function pick(lang) {
    if (lang === "ar") { const a = voices().filter(v => norm(v.lang).startsWith("ar")); return a.sort((x, y) => (GOOD.test(y.name) - GOOD.test(x.name)))[0] || null; }
    const vs = voices().filter(v => norm(v.lang).startsWith("en")); if (!vs.length) return null;
    let want = ""; try { want = localStorage.getItem(prefKey) || ""; } catch (e) {}
    return (want && vs.find(v => v.name === want)) || vs.slice().sort((a, b) => score(b) - score(a))[0];
  }
  /* turn written cooking text into words a person would say */
  const FR = { "½": "one half", "¼": "one quarter", "¾": "three quarters", "⅓": "one third", "⅔": "two thirds", "⅛": "one eighth", "⅜": "three eighths", "⅝": "five eighths", "⅞": "seven eighths", "⅙": "one sixth", "⅚": "five sixths" };
  function prep(t, lang) {
    t = String(t).replace(/<[^>]+>/g, " ").replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "");
    if (lang === "en") {
      t = t.replace(/(\d+)\s*([½¼¾⅓⅔⅛⅜⅝⅞⅙⅚])/g, (m, n, f) => n + " and " + (f === "½" ? "a half" : f === "¼" ? "a quarter" : FR[f])).replace(/[½¼¾⅓⅔⅛⅜⅝⅞⅙⅚]/g, f => FR[f])
        .replace(/(\d+)\s*°\s*F\b/g, "$1 degrees Fahrenheit").replace(/(\d+)\s*°\s*C\b/g, "$1 degrees Celsius").replace(/°/g, " degrees ")
        .replace(/(\d+)\s*[–-]\s*(\d+)/g, "$1 to $2")
        .replace(/\b(\d+(?:\.\d+)?)\s*tbsp\b\.?/gi, (m, n) => n + (+n === 1 ? " tablespoon" : " tablespoons"))
        .replace(/\b(\d+(?:\.\d+)?)\s*tsp\b\.?/gi, (m, n) => n + (+n === 1 ? " teaspoon" : " teaspoons"))
        .replace(/\b(\d+(?:\.\d+)?)\s*oz\b\.?/gi, (m, n) => n + (+n === 1 ? " ounce" : " ounces"))
        .replace(/\b(\d+(?:\.\d+)?)\s*lbs?\b\.?/gi, (m, n) => n + (+n === 1 ? " pound" : " pounds"))
        .replace(/\b(\d+(?:\.\d+)?)\s*mins?\b\.?/gi, (m, n) => n + (+n === 1 ? " minute" : " minutes"))
        .replace(/\b(\d+(?:\.\d+)?)\s*(?:hrs?|h)\b\.?/gi, (m, n) => n + (+n === 1 ? " hour" : " hours"))
        .replace(/\b(\d+(?:\.\d+)?)\s*secs?\b\.?/gi, (m, n) => n + (+n === 1 ? " second" : " seconds"))
        .replace(/(\d)\s*kg\b/g, "$1 kilograms").replace(/(\d)\s*ml\b/gi, "$1 milliliters").replace(/(\d)\s*cm\b/g, "$1 centimeters").replace(/(\d)\s*g\b/g, "$1 grams")
        .replace(/\s*&\s*/g, " and ").replace(/~/g, "about ").replace(/\bw\/\s*/gi, "with ").replace(/\s*\/\s*/g, " or ");
    }
    t = t.replace(/\s*[(\[]\s*/g, ", ").replace(/\s*[)\]]/g, ",").replace(/\s+/g, " ").trim().replace(/,\s*([.!?؟])/g, "$1").replace(/,\s*$/, "");
    const parts = t.split(/(?<=[.!?؟])\s+/).map(x => x.trim()).filter(Boolean);
    return parts.length ? parts : [t];
  }
  let token = 0;
  try { if (window.speechSynthesis) { const _c = speechSynthesis.cancel.bind(speechSynthesis); speechSynthesis.cancel = function () { token++; return _c(); }; } } catch (e) {}
  const speakNice = function (text) {
    if (!canSpeak()) { toast(L("Spoken steps aren't supported on this device", "القراءة بالصوت غير مدعومة على هذا الجهاز")); return; }
    try { speechSynthesis.cancel(); } catch (e) {}
    const my = ++token, lang = AR() ? "ar" : "en", parts = prep(text, lang), v = pick(lang), r = rate(); let i = 0;
    const next = () => {
      if (my !== token || i >= parts.length) return;
      const u = new SpeechSynthesisUtterance(parts[i++]);
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = lang === "ar" ? "ar-EG" : "en-US";
      u.rate = r; u.pitch = 1; u.volume = 1;
      u.onend = () => setTimeout(next, 220); u.onerror = () => {};
      try { speechSynthesis.speak(u); } catch (e) {}
    };
    setTimeout(() => { if (my === token) next(); }, 60);
  };
  speak = speakNice;

  A.kVoice = () => {
    if (!canSpeak()) { toast(L("Spoken steps aren't supported on this device", "القراءة بالصوت غير مدعومة على هذا الجهاز")); return; }
    const lang = AR() ? "ar" : "en", all = voices().filter(v => norm(v.lang).startsWith(lang)).filter(v => !BAD.test(v.name));
    const cur = pick(lang), sorted = lang === "en" ? all.slice().sort((a, b) => score(b) - score(a)).slice(0, 12) : all.slice(0, 12), r = rate();
    const rb = (v, en, ar) => `<button class="btn sm ${Math.abs(r - v) < .01 ? "" : "ghost"}" data-a="kVoiceRate" data-v="${v}" data-noi18n>${L(en, ar)}</button>`;
    sheet(`<div class="d-body" style="padding-top:22px"><h2 class="d-t" data-noi18n>${SV.voice} ${L("Reading voice", "صوت القراءة")}</h2>
<p class="mut small" data-noi18n>${L("Pick the voice that sounds best to you. Tap one to hear it. Steps are read a sentence at a time, with natural pauses, and quantities are spoken the way you'd say them.", "اختر الصوت الذي يعجبك. اضغط على أي صوت لتسمعه. تُقرأ الخطوات جملة جملة مع وقفات طبيعية، وتُنطق الكميات كما تنطقها أنت.")}</p>
<div class="row g8 wrap" style="margin:8px 0">${rb(.8, "Slower", "أبطأ")}${rb(.92, "Normal", "عادي")}${rb(1.05, "Faster", "أسرع")}</div>
${sorted.length ? sorted.map(v => `<button class="btn full ${cur && cur.name === v.name ? "" : "ghost"}" style="margin-top:6px;text-align:start" data-a="kVoiceSet" data-n="${esc(v.name)}" data-noi18n>${cur && cur.name === v.name ? "✓ " : ""}${esc(v.name)} <small>${esc(v.lang)}</small></button>`).join("") : `<p class="mut" data-noi18n>${L("This device has not shared any voices with the app yet. Close this and try again in a moment.", "لم يشارك هذا الجهاز أي أصوات مع التطبيق بعد. أغلق هذه النافذة وحاول بعد لحظة.")}</p>`}
<p class="mut small" style="margin-top:12px" data-noi18n>${L("The voices come from your phone. For a more natural one on iPhone: Settings → Accessibility → Spoken Content → Voices, then download an Enhanced or Premium voice. It will appear here.", "الأصوات تأتي من هاتفك. للحصول على صوت أكثر طبيعية في آيفون: الإعدادات ← تيسير الاستخدام ← المحتوى المنطوق ← الأصوات، ثم نزّل صوتًا محسّنًا أو متميزًا. سيظهر هنا.")}</p></div>`, "voice");
    try { if (typeof ck !== "undefined" && ck) $("#shw").style.zIndex = 300; } catch (e) {}
  };
  const sample = () => speakNice(L("Next, add the garlic and stir for thirty seconds, until it smells wonderful.", "بعد ذلك أضف الثوم وحرّك لمدة ثلاثين ثانية حتى تفوح رائحته الطيبة."));
  A.kVoiceSet = el => { try { localStorage.setItem(prefKey, el.dataset.n); } catch (e) {} A.kVoice(); sample(); };
  A.kVoiceRate = el => { try { localStorage.setItem(rateKey, el.dataset.v); } catch (e) {} A.kVoice(); sample(); };

  /* ======================================================================================================== 6. Cookbook tab: open to a chapter
     The old "Open to a part" list counted recipes by the original six parts (for example 21 "Rose's originals"), which no longer
     describes the book: the book is ordered by chapter and section, like its Contents. The list now shows the real chapters
     and the real counts, taken from the same source as the Contents. */
  { const _cb = V.cookbook; V.cookbook = function () {
    const h = _cb.apply(this, arguments); let B = null; try { B = ORG.book(); } catch (e) {} if (!B) return h;
    const own = (S.mine || []).length;
    const rows = `<div class="h2">${L("Open to a chapter", "افتح على فصل")}</div>` +
      `<button class="prow" data-a="openBook" data-part="0"><span class="mini" style="--g1:#9B3450;--g2:#5A1626;color:#E8C48C;font:700 18px var(--serif)">★</span><span class="pn">${L("The whole book", "الكتاب كاملًا")}<small>${B.total} ${L("recipes in", "وصفة في")} ${B.chapters.length} ${L("chapters", "فصلًا")}</small></span></button>` +
      B.chapters.map(c => `<button class="prow" data-a="gChapter" data-k="${c.k}"><span class="mini" style="--g1:#9B3450;--g2:#5A1626;color:#E8C48C;font:700 18px var(--serif)">${c.e || c.no}</span><span class="pn">${c.no}. ${esc(c.n)}<small>${c.count} ${L("recipes", "وصفة")}</small></span></button>`).join("") +
      (own ? `<button class="prow" data-a="openBook" data-part="8"><span class="mini" style="--g1:#9B3450;--g2:#5A1626;color:#E8C48C;font:700 18px var(--serif)">♥</span><span class="pn">${L("Our own recipes", "وصفاتنا الخاصة")}<small>${own} ${L("recipes", "وصفة")}</small></span></button>` : "");
    return h.replace(/<div class="h2">Open to a part<\/div>(?:\s*<button class="prow" data-a="openBook"[\s\S]*?<\/button>)+/, () => rows);
  }; }
})();
