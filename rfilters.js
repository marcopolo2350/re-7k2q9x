/* Rose's EATS Stage 3c: dish type, protein, diet and "leave out" choices on the Recipes tab.

   What a recipe IS comes from two tables built ahead of time and never changed by the app:
     tools/classify/classes.js   protein and diet for every library recipe (Stage 1, corrected in Stage 3a)
     tools/classify/dishes.js    dish type for every library recipe (Stage 2)
   tools/classify/filters.js answers "which recipes match these choices" from those tables. This file only draws the
   choices and passes them on. It changes no recipe, no saved data and no other screen.

   Three rules the screen must keep:
     1. A recipe whose dish type is still held for review is never listed under a dish type. When a dish type is chosen,
        the ones that match every other choice are counted and can be shown apart, without a dish type.
     2. A recipe you added yourself gets its dish type from the Type you chose. Its protein and diet are read from its own
        ingredient lines with the same rules as the library (tools/classify/own.js). If that cannot settle the question,
        it is never listed as matching: it is shown apart as "Not yet checked". The same goes for a library recipe that
        may contain eggs, dairy, gluten or nuts when one of those is left out.
     3. The older "Dish type" and "Main ingredient" lists are replaced on this tab only. The finer chips (cookies, pasta,
        holidays...), the Breakfast / Lunch / Dinner row and every other filter work as before. */
"use strict";
const RF = (function () {
  const AR = () => typeof LANG !== "undefined" && LANG.cur() === "ar";
  const T = (en, ar) => AR() ? ar : en;
  const ROLES = [["main", "طبق رئيسي"], ["dessert", "حلويات"], ["soup", "شوربة"], ["side", "طبق جانبي"], ["salad", "سلطة"], ["bread", "خبز"], ["appetizer", "مقبلات"], ["condiment", "صلصات وتغميسات"], ["drink", "مشروبات"], ["snack", "وجبة خفيفة"], ["component", "أساسيات"]];
  const PROT = [["chicken", "Chicken", "دجاج"], ["beef", "Beef", "لحم بقري"], ["beef:steak", "Steak", "ستيك"], ["pork", "Pork", "لحم خنزير"], ["lamb & goat", "Lamb & goat", "ضأن وماعز"], ["turkey", "Turkey", "ديك رومي"], ["duck & other poultry", "Duck & other poultry", "بط وطيور أخرى"], ["fish", "Fish", "سمك"], ["shellfish", "Shellfish", "قشريات ومحار"]];
  const DIET = [["vegetarian", "Vegetarian", "نباتي"], ["vegan", "Vegan", "نباتي صِرف"]];
  const EXCL = [["seafood", "Seafood", "مأكولات بحرية"], ["fish", "Fish", "سمك"], ["shellfish", "Shellfish", "قشريات ومحار"], ["chicken", "Chicken", "دجاج"], ["turkey", "Turkey", "ديك رومي"], ["duck & other poultry", "Duck & other poultry", "بط وطيور أخرى"], ["beef", "Beef", "لحم بقري"], ["pork", "Pork", "لحم خنزير"], ["lamb & goat", "Lamb & goat", "ضأن وماعز"], ["eggs", "Eggs", "بيض"], ["dairy", "Dairy", "ألبان"], ["gluten", "Gluten", "غلوتين"], ["nuts", "Nuts", "مكسرات"]];
  const BYLIST = ["eggs", "dairy", "gluten", "nuts"];     /* these have a "may contain" answer: see contains.js */
  const roleName = k => { const x = ROLES.find(r => r[0] === k); return x ? T(RFILTER.ROLE_NAMES[k], x[1]) : k; };
  /* choices saved by the older lists on this tab, carried over once */
  const OLD_COURSE = { desserts: "dessert", breads: "bread", soups: "soup", salads: "salad", mains: "main", sides: "side", appetizers: "appetizer", drinks: "drink", sauces: "condiment", snacks: "snack" };
  const OLD_MAIN = { chicken: ["prot", "chicken"], steak: ["prot", "beef:steak"], beef: ["prot", "beef"], pork: ["prot", "pork"], lamb: ["prot", "lamb & goat"], veg: ["diet", "vegetarian"], soup: ["roles", "soup"], dessert: ["roles", "dessert"] };

  /* ---- the engine, made on first use ---- */
  let ENG = null;
  const OWNC = new Map();
  function ownRow(r) {
    let sig = ""; try { sig = r.n + "\u0001" + JSON.stringify(r.i) + "\u0001" + (r.st || []).join("\u0001") + "\u0001" + r.s; } catch (e) {}
    let c = OWNC.get(r.id);
    if (!c || c.sig !== sig) { let row = null; try { row = typeof ROWN !== "undefined" ? ROWN.classify(r) : null; } catch (e) { row = null; } c = { sig, row }; OWNC.set(r.id, c); }
    return c.row;
  }
  function eng() {
    if (!ENG && typeof RFILTER !== "undefined" && typeof RCLASS !== "undefined" && typeof RDISH !== "undefined") {
      try { ENG = RFILTER.create({ protein: RCLASS.r, codes: RCLASS.a, dish: RDISH.r }, { hasTag, isFav, pantry: pstat, ownRow, timeOk: tFits, may: (r, t) => typeof HAS !== "undefined" && HAS.may(r, t) }); } catch (e) { ENG = null; }
    }
    return ENG;
  }

  /* ---- the choices ---- */
  const arr = v => Array.isArray(v) ? v : [];
  function fix(f) {
    ["roles", "prot", "diet", "excl"].forEach(k => { f[k] = arr(f[k]); });
    f.bk = !!f.bk; f.stew = !!f.stew;
    if (!eng()) return f;                       /* without the tables the old lists keep working */
    const add = (k, v) => { if (!f[k].includes(v)) f[k].push(v); };
    if (f.course) { const c = f.course; if (OLD_COURSE[c]) add("roles", OLD_COURSE[c]); else if (c === "stews") f.stew = true; else if (c === "breakfast") f.bk = true; f.course = ""; }
    if (f.mn) { const m = f.mn; if (OLD_MAIN[m]) add(OLD_MAIN[m][0], OLD_MAIN[m][1]); else if (m === "seafood") { add("prot", "fish"); add("prot", "shellfish"); } f.mn = ""; }
    return f;
  }
  const sel = f => ({ roles: f.roles, bk: f.bk, stew: f.stew, protein: f.prot, diet: f.diet, exclude: f.excl });
  const on = f => !!(eng() && (arr(f.roles).length || arr(f.prot).length || arr(f.diet).length || arr(f.excl).length || f.bk || f.stew));
  const chosen = f => arr(f.roles).length + arr(f.prot).length + arr(f.diet).length;      /* shown as chips, not counted on the Filters button */
  const inPanel = f => (arr(f.excl).length ? 1 : 0) + (f.bk ? 1 : 0) + (f.stew ? 1 : 0);
  function apply(list, f) { const e = eng(); if (!e) return { list, held: [], unchecked: [] }; return e.apply(list, sel(f)); }
  /* with no sort chosen, recipes whose first dish type was picked come before those listed there as a second type */
  function second(r, f) { const e = eng(); if (!e || !arr(f.roles).length) return 0; return f.roles.includes(e.facts(r).primary) ? 0 : 1; }

  /* ---- drawing ---- */
  const chip = (act, k, label, on, n, cls) => `<button class="chip${cls ? " " + cls : ""}${on ? " on" : ""}" data-a="${act}" data-k="${esc(k)}" aria-pressed="${on}">${esc(label)}${n == null ? "" : ` <span class="dt-c">${n}</span>`}</button>`;
  /* the two chip rows. pool = the recipes that pass every choice other than the ones drawn here */
  function rows(pool, f) {
    const e = eng(); if (!e) return "";
    const s = sel(f), rc = {}, pc = {}, dc = { vegetarian: 0, vegan: 0 };
    e.apply(pool, s, { except: "roles" }).list.forEach(r => e.facts(r).roles.forEach(x => { rc[x] = (rc[x] || 0) + 1; }));
    e.apply(pool, s, { except: "protein" }).list.forEach(r => PROT.forEach(([k]) => { if (e.mainHas(r, k)) pc[k] = (pc[k] || 0) + 1; }));
    e.apply(pool, s, { except: "diet" }).list.forEach(r => { const x = e.facts(r); if (x.veg) dc.vegetarian++; if (x.vegan) dc.vegan++; });
    const dish = `<div class="rs-cats rf-roles" role="group" aria-label="${T("Dish type", "نوع الطبق")}" data-noi18n>${chip("rRole", "", T("All dish types", "كل الأنواع"), !f.roles.length)}${ROLES.filter(([k]) => rc[k] || f.roles.includes(k)).map(([k]) => chip("rRole", k, roleName(k), f.roles.includes(k), rc[k] || 0)).join("")}</div>`;
    const prot = `<div class="rs-cats rf-prot" role="group" aria-label="${T("Protein or diet", "البروتين أو النظام الغذائي")}" data-noi18n>${chip("rProt", "", T("Any protein", "أي بروتين"), !f.prot.length && !f.diet.length)}${PROT.filter(([k]) => pc[k] || f.prot.includes(k)).map(([k, en, ar]) => chip("rProt", k, T(en, ar), f.prot.includes(k), pc[k] || 0)).join("")}<span class="rs-sep" aria-hidden="true"></span>${DIET.filter(([k]) => dc[k] || f.diet.includes(k)).map(([k, en, ar]) => chip("rDiet", k, T(en, ar), f.diet.includes(k), dc[k])).join("")}</div>`;
    return dish + prot;
  }
  /* the parts added to the Filters panel: "leave out" first, the two short lists and the plain-words note last */
  function panelTop(f) {
    if (!eng()) return "";
    return `<div class="rf-grp" data-noi18n><span class="rf-lab">${T("Leave out", "بدون")}</span><div class="rf-chips" role="group" aria-label="${T("Leave out", "بدون")}">${EXCL.map(([k, en, ar]) => chip("rExcl", k, T(en, ar), f.excl.includes(k))).join("")}</div><span class="rf-hint">${T("Removes a recipe that has it anywhere, even as a stock or a sauce. Recipes that may have it are not listed either, only counted.", "يستبعد أي وصفة تحتوي عليه بأي شكل، حتى لو كان مرقًا أو صلصة. والوصفات التي قد تحتوي عليه لا تظهر أيضًا، بل تُعدّ فقط.")} ${T("Goes by the ingredient list and steps. Not an allergy check.", "يعتمد على قائمة المكوّنات والخطوات، وليس فحصًا للحساسية.")}</span></div>`;
  }
  function panel(pool, f) {
    const e = eng(); if (!e) return "";
    const s = sel(f);
    const nSt = e.apply(pool, Object.assign({}, s, { stew: true })).list.length, nBk = e.apply(pool, Object.assign({}, s, { bk: true })).list.length;
    let heldAll = 0; try { for (const k in RDISH.r) if (RDISH.r[k].rev) heldAll++; } catch (x) {}
    return `<label class="toggle" style="padding:0" data-noi18n><span class="sw"><input type="checkbox" data-ch="rStew" ${f.stew ? "checked" : ""}><span></span></span>${T("Stews and curries only", "اليخنات والكاري فقط")} (${nSt})</label>
<label class="toggle" style="padding:0" data-noi18n><span class="sw"><input type="checkbox" data-ch="rBk" ${f.bk ? "checked" : ""}><span></span></span>${T("Breakfast dishes only", "أطباق الفطور فقط")} (${nBk})</label>
<p class="mut small rf-about" data-noi18n>${T(
      `Dish type, protein and “leave out” come from an automatic reading of each recipe's title and ingredients. Samples were checked, but nobody has read every recipe one by one. ${heldAll} recipes are not sorted by dish type yet: they stay in search and in the full list, and never appear under a dish type. The stew and breakfast lists are short and miss some recipes; search finds those.`,
      `نوع الطبق والبروتين وخيارات «بدون» مأخوذة من قراءة آلية لعنوان كل وصفة ومكوّناتها. رُوجعت عيّنات منها، لكن لم يقرأ أحدٌ كل وصفة على حدة. هناك ${heldAll} وصفة لم يُحدَّد نوع طبقها بعد: تبقى في البحث وفي القائمة الكاملة، ولا تظهر تحت أي نوع طبق. قائمتا اليخنات والفطور قصيرتان وقد تنقصهما بعض الوصفات، والبحث يجدها.`)}</p>`;
  }
  /* What is said about recipes the choice could not be settled for. Your own recipes alone: their ingredients. Otherwise library
     recipes are among them: something in them may contain what was left out. Used by the Recipes tab and the planner. */
  function uncheckedLine(L, open) {
    const n = L.length, one = n === 1;
    if (L.every(r => r.mine)) return open ? T(
      `${one ? "This recipe of yours matches" : "These " + n + " recipes of yours match"} your other choices, but the ingredients as written do not settle this one. Nothing is assumed about ${one ? "it" : "them"}.`,
      `${one ? "وصفتك هذه تطابق" : "وصفاتك هذه (" + n + ") تطابق"} اختياراتك الأخرى، لكن المكوّنات كما كُتبت لا تحسم هذا الاختيار. لا نفترض عنها شيئًا.`)
      : T(`${n} of your own recipes could not be settled from ${one ? "its" : "their"} ingredients.`, `${one ? "وصفة واحدة من وصفاتك" : n + " من وصفاتك"} لم تحسم مكوّناتها هذا الاختيار.`);
    return open ? T(
      `${one ? "This recipe matches" : "These " + n + " recipes match"} your other choices, but ${one ? "it" : "each"} may contain something you left out: a product that varies by brand, something suggested for serving, or an unclear line. Read ${one ? "it" : "them"} before you cook.`,
      `${one ? "هذه الوصفة تطابق" : "هذه الوصفات (" + n + ") تطابق"} اختياراتك الأخرى، لكنها قد تحتوي على شيء استبعدته: منتج يختلف حسب الماركة، أو إضافة مقترحة عند التقديم، أو سطر غير واضح. اقرأها قبل الطبخ.`)
      : T(`${n} more recipe${one ? "" : "s"} may contain something you left out, so ${one ? "it is" : "they are"} not listed.`, `${one ? "وصفة أخرى قد تحتوي" : n + " وصفة أخرى قد تحتوي"} على شيء استبعدته، لذلك لا تظهر هنا.`);
  }
  const listLine = f => arr(f.excl).some(k => BYLIST.includes(k)) ? `<p class="rf-note" data-noi18n>${T("Left out by the ingredient list and steps only. This is not an allergy check: read the labels.", "الاستبعاد يعتمد على قائمة المكوّنات والخطوات فقط، وليس فحصًا للحساسية: اقرأ الملصقات.")}</p>` : "";
  /* the lines under the result count: recipes that match everything else but cannot be listed as matching */
  function notes(res) {
    const h = res.held.length, u = res.unchecked.length, show = res.show;
    const about = typeof RS !== "undefined" ? listLine(RS.f) : "";
    if (!h && !u && !show) return about;
    const back = `<button class="link" data-a="rShow" data-k="">${T("Back to results", "العودة إلى النتائج")}</button>`;
    if (show === "held") return `<p class="rf-note on" data-noi18n role="status">${T(
      `${h === 1 ? "This recipe matches" : "These " + h + " recipes match"} your other choices. ${h === 1 ? "Its" : "Their"} dish type has not been confirmed yet, so ${h === 1 ? "it is" : "they are"} not listed under a dish type.`,
      `${h === 1 ? "هذه الوصفة تطابق" : "هذه الوصفات (" + h + ") تطابق"} اختياراتك الأخرى. نوع الطبق لم يُؤكَّد بعد، لذلك لا تظهر تحت أي نوع طبق.`)} ${back}</p>`;
    if (show === "unchecked") return `<p class="rf-note on" data-noi18n role="status"><b>${T("Not yet checked.", "لم يتم التحقق بعد.")}</b> ${uncheckedLine(res.unchecked, true)} ${back}</p>`;
    let out = "";
    if (h) out += `<p class="rf-note" data-noi18n>${T(`${h} more recipe${h === 1 ? " matches" : "s match"} your other choices but ${h === 1 ? "is" : "are"} not sorted by dish type yet.`, `${h === 1 ? "وصفة أخرى تطابق" : h + " وصفة أخرى تطابق"} اختياراتك الأخرى لكن لم يُحدَّد نوع طبقها بعد.`)} <button class="link" data-a="rShow" data-k="held">${T(h === 1 ? "Show it" : "Show them", h === 1 ? "اعرضها" : "اعرضها")}</button></p>`;
    if (u) out += `<p class="rf-note" data-noi18n><b>${T("Not yet checked:", "لم يتم التحقق بعد:")}</b> ${uncheckedLine(res.unchecked)} <button class="link" data-a="rShow" data-k="unchecked">${T(u === 1 ? "Show it" : "Show them", "اعرضها")}</button></p>`;
    return about + out;
  }

  /* ---- what a card on this tab says about dish type: the table's answer, or nothing for a held recipe ---- */
  let INTAB = 0;
  const COURSE = new Set(Object.keys(DTAG).filter(k => DTAG[k][0] === "course").map(k => DTAG[k][1]));
  const _subOf = subOf;
  subOf = function (r) {
    const old = _subOf(r);
    if (!INTAB || !COURSE.has(old)) return old;        /* a finer group (Cookies, Pasta & noodles) or the chapter name stays */
    const e = eng(); if (!e) return old;
    const p = e.facts(r).primary;
    return p ? roleName(p) : "";
  };
  function wrap(fn) { INTAB++; try { return String(fn()).replace(/(class="(?:rg-m|dt-m)">) · /, "$1"); } finally { INTAB--; } }

  /* The counts the tab shows beside a cuisine, a method, a time or a finer chip come from applyFilters. On this tab they
     must also respect the dish, protein, diet and leave-out choices, or a count would promise recipes the list will not
     show. raw() gives the tab the list before those choices, which it needs to work out the held and unchecked lists. */
  const _af = applyFilters; let RAW = 0;
  applyFilters = function (L, except) {
    const out = _af(L, except);
    if (RAW || DS !== RS || !on(RS.f)) return out;
    return eng().apply(out, sel(RS.f)).list;
  };
  function raw(fn) { RAW++; try { return fn(); } finally { RAW--; } }

  return { uncheckedLine, listLine, eng, fix, on, chosen, inPanel, apply, second, rows, panel, panelTop, notes, wrap, raw, ownRow, ROLES, PROT, DIET, EXCL };
})();

/* ---- taps ---- */
{
  const tog = (a, k) => { const i = a.indexOf(k); if (i >= 0) a.splice(i, 1); else a.push(k); };
  A.rRole = el => { const k = el.dataset.k; RF.fix(RS.f); if (!k) RS.f.roles = []; else tog(RS.f.roles, k); rsReset(); rsRefresh(true); };
  A.rProt = el => { const k = el.dataset.k; RF.fix(RS.f); if (!k) { RS.f.prot = []; RS.f.diet = []; } else tog(RS.f.prot, k); rsReset(); rsRefresh(true); };
  A.rDiet = el => { RF.fix(RS.f); tog(RS.f.diet, el.dataset.k); rsReset(); rsRefresh(true); };
  A.rExcl = el => { RF.fix(RS.f); tog(RS.f.excl, el.dataset.k); rsReset(); rsRefresh(); };
  A.rShow = el => { rsReset(); RS.show = el.dataset.k === "held" || el.dataset.k === "unchecked" ? el.dataset.k : ""; rsRefresh(true); };
  document.addEventListener("change", e => {
    const el = e.target; if (!el || !el.dataset) return;
    if (el.dataset.ch === "rStew") { RF.fix(RS.f); RS.f.stew = el.checked; rsReset(); rsRefresh(); }
    else if (el.dataset.ch === "rBk") { RF.fix(RS.f); RS.f.bk = el.checked; rsReset(); rsRefresh(); }
  });
}
