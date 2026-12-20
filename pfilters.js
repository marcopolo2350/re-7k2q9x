/* Rose's EATS Stage 3d: dish type, "breakfast dishes only" / "stews and curries only", protein, diet and "leave out" choices in the Plan tab's recipe picker
   ("Add to the planner").

   The answers come from the same engine and tables as the Recipes tab (rfilters.js -> tools/classify/filters.js). This file
   only draws the choices in the picker and passes them on. It does not change the Recipes tab, any recipe, or saved data:
   the choices live in the open picker only and start empty each time it opens.

   The picker's own controls are kept as they were: search, "Suits <meal>" / "All recipes", the time limit and the sort.
   The new choices narrow what those give, in the same order.

   The same three rules as the Recipes tab:
     1. A recipe whose dish type is still held for review is never listed under a dish type. When a dish type is chosen,
        the held recipes that match every other choice are counted and can be shown apart, without a dish type.
     2. A recipe you added yourself gets its dish type from the Type you chose; its protein and diet are read from its own
        ingredient lines. If they cannot settle the question it is never listed as matching: it is shown apart as
        "Not yet checked".
     3. Nothing is assumed about a recipe the tables or the ingredient lines cannot answer. */
"use strict";
const PF = (function () {
  const T = (en, ar) => (typeof LANG !== "undefined" && LANG.cur() === "ar") ? ar : en;
  const arr = v => Array.isArray(v) ? v : [];
  const eng = () => (typeof RF !== "undefined" ? RF.eng() : null);
  function f() { const x = pdF(); ["roles", "prot", "diet", "excl"].forEach(k => { x[k] = arr(x[k]); }); x.bk = !!x.bk; x.stew = !!x.stew; x.show = x.show === "held" || x.show === "unchecked" ? x.show : ""; return x; }
  const sel = x => ({ roles: x.roles, bk: x.bk, stew: x.stew, protein: x.prot, diet: x.diet, exclude: x.excl });
  const on = x => !!(eng() && (x.roles.length || x.prot.length || x.diet.length || x.excl.length || x.bk || x.stew));
  const roleName = k => { const x = RF.ROLES.find(r => r[0] === k); return x ? T(RFILTER.ROLE_NAMES[k], x[1]) : k; };

  /* the picker's list before and after the new choices. pdItems is the picker's own function (app.js): search, suits,
     time and sort. The engine keeps the order it is given. */
  const _items = pdItems;
  let LAST = { pool: [], list: [], held: [], unchecked: [], matched: 0, show: "" };
  function compute() {
    const x = f(), pool = _items();
    if (!on(x)) { x.show = ""; return LAST = { pool, list: pool, held: [], unchecked: [], matched: pool.length, show: "" }; }
    const r = eng().apply(pool, sel(x));
    let list = r.list;
    if (x.show === "held" && r.held.length) list = r.held; else if (x.show === "unchecked" && r.unchecked.length) list = r.unchecked; else x.show = "";
    return LAST = { pool, list, held: r.held, unchecked: r.unchecked, matched: r.list.length, show: x.show };
  }
  pdItems = function () { return compute().list; };

  /* ---- drawing ---- */
  const chip = (act, k, label, isOn, n) => `<button class="chip${isOn ? " on" : ""}" data-a="${act}" data-k="${esc(k)}" aria-pressed="${isOn}">${esc(label)}${n == null ? "" : ` <span class="dt-c">${n}</span>`}</button>`;
  function rows() {
    const e = eng(); if (!e) return "";
    const x = f(), s = sel(x), pool = _items(), rc = {}, pc = {}, dc = { vegetarian: 0, vegan: 0 };
    e.apply(pool, s, { except: "roles" }).list.forEach(r => e.facts(r).roles.forEach(k => { rc[k] = (rc[k] || 0) + 1; }));
    e.apply(pool, s, { except: "protein" }).list.forEach(r => RF.PROT.forEach(([k]) => { if (e.mainHas(r, k)) pc[k] = (pc[k] || 0) + 1; }));
    e.apply(pool, s, { except: "diet" }).list.forEach(r => { const y = e.facts(r); if (y.veg) dc.vegetarian++; if (y.vegan) dc.vegan++; });
    const dish = `<div class="rs-cats pf-roles" role="group" aria-label="${T("Dish type", "نوع الطبق")}">${chip("pRole", "", T("All dish types", "كل الأنواع"), !x.roles.length)}${RF.ROLES.filter(([k]) => rc[k] || x.roles.includes(k)).map(([k]) => chip("pRole", k, roleName(k), x.roles.includes(k), rc[k] || 0)).join("")}</div>`;
    const prot = `<div class="rs-cats pf-prot" role="group" aria-label="${T("Protein or diet", "البروتين أو النظام الغذائي")}">${chip("pProt", "", T("Any protein", "أي بروتين"), !x.prot.length && !x.diet.length)}${RF.PROT.filter(([k]) => pc[k] || x.prot.includes(k)).map(([k, en, ar]) => chip("pProt", k, T(en, ar), x.prot.includes(k), pc[k] || 0)).join("")}<span class="rs-sep" aria-hidden="true"></span>${RF.DIET.filter(([k]) => dc[k] || x.diet.includes(k)).map(([k, en, ar]) => chip("pDiet", k, T(en, ar), x.diet.includes(k), dc[k])).join("")}</div>`;
    const excl = `<div class="rs-cats pf-excl" role="group" aria-label="${T("Leave out", "بدون")}"><span class="pf-lab">${T("Leave out", "بدون")}</span>${RF.EXCL.map(([k, en, ar]) => chip("pExcl", k, T(en, ar), x.excl.includes(k))).join("")}</div>`;
    /* the two switches of the Recipes tab, with the same count: how many recipes are left with that switch on */
    const nSt = e.apply(pool, Object.assign({}, s, { stew: true })).list.length, nBk = e.apply(pool, Object.assign({}, s, { bk: true })).list.length;
    const only = `<div class="rs-cats pf-only" role="group" aria-label="${T("Only", "فقط")}"><span class="pf-lab">${T("Only", "فقط")}</span>${chip("pBk", "bk", T("Breakfast dishes only", "أطباق الفطور فقط"), x.bk, nBk)}${chip("pStew", "stew", T("Stews and curries only", "اليخنات والكاري فقط"), x.stew, nSt)}</div>`;
    return `<div id="pfc" data-noi18n>${dish}${only}${prot}${excl}</div>`;
  }
  /* the lines under the count, above the list (inside #pdl, so they follow the search box) */
  function notes() {
    const x = f(), R = LAST, h = R.held.length, u = R.unchecked.length;
    if (!on(x)) return "";
    const back = `<button class="link" data-a="pShow" data-k="">${T("Back to results", "العودة إلى النتائج")}</button>`;
    if (R.show === "held") return `<p class="rf-note on" data-noi18n role="status">${T(
      `${h === 1 ? "This recipe matches" : "These " + h + " recipes match"} your other choices. ${h === 1 ? "Its" : "Their"} dish type has not been confirmed yet.`,
      `${h === 1 ? "هذه الوصفة تطابق" : "هذه الوصفات (" + h + ") تطابق"} اختياراتك الأخرى. نوع الطبق لم يُؤكَّد بعد.`)} ${back}</p>`;
    if (R.show === "unchecked") return `<p class="rf-note on" data-noi18n role="status"><b>${T("Not yet checked.", "لم يتم التحقق بعد.")}</b> ${T(
      `${u === 1 ? "This recipe of yours matches" : "These " + u + " recipes of yours match"} your other choices, but the ingredients as written do not settle this one. Nothing is assumed about ${u === 1 ? "it" : "them"}.`,
      `${u === 1 ? "وصفتك هذه تطابق" : "وصفاتك هذه (" + u + ") تطابق"} اختياراتك الأخرى، لكن المكوّنات كما كُتبت لا تحسم هذا الاختيار. لا نفترض عنها شيئًا.`)} ${back}</p>`;
    let out = "";
    if (h) out += `<p class="rf-note" data-noi18n>${T(`${h} more recipe${h === 1 ? " matches" : "s match"} your other choices but ${h === 1 ? "is" : "are"} not sorted by dish type yet.`, `${h === 1 ? "وصفة أخرى تطابق" : h + " وصفة أخرى تطابق"} اختياراتك الأخرى لكن لم يُحدَّد نوع طبقها بعد.`)} <button class="link" data-a="pShow" data-k="held">${T(h === 1 ? "Show it" : "Show them", "اعرضها")}</button></p>`;
    if (u) out += `<p class="rf-note" data-noi18n><b>${T("Not yet checked:", "لم يتم التحقق بعد:")}</b> ${T(`${u} of your own recipes could not be settled from ${u === 1 ? "its" : "their"} ingredients.`, `${u === 1 ? "وصفة واحدة من وصفاتك" : u + " من وصفاتك"} لم تحسم مكوّناتها هذا الاختيار.`)} <button class="link" data-a="pShow" data-k="unchecked">${T(u === 1 ? "Show it" : "Show them", "اعرضها")}</button></p>`;
    out += `<p class="mut small pf-about" data-noi18n>${T("Dish type and protein come from an automatic reading of each recipe; nobody has checked every one.", "نوع الطبق والبروتين مأخوذان من قراءة آلية لكل وصفة، ولم يراجع أحدٌ كل وصفة على حدة.")}</p>`;
    return out;
  }

  /* the picker: the three chip rows go under the time chips (above the sort); the lines go at the top of the list */
  const _list = pdListHTML;
  pdListHTML = function () { const L = _list(); if (!eng()) return L; const i = L.indexOf("</div>") + 6; return i > 5 ? L.slice(0, i) + notes() + L.slice(i) : notes() + L; };   /* under the count */
  const _dPlan = dPlan;
  dPlan = function () {
    const h = _dPlan();
    if (!eng() || pd.id) return h;
    return h.replace('<select class="inp" data-ch="pdsort"', () => rows() + '<select class="inp" data-ch="pdsort"');
  };

  return { eng, compute, rows, notes, last: () => LAST };
})();

/* ---- taps ---- */
{
  const tog = (a, k) => { const i = a.indexOf(k); if (i >= 0) a.splice(i, 1); else a.push(k); };
  const re = () => { const x = pdF(); x.lim = 30; x.show = ""; rerSheet(); };
  A.pRole = el => { const x = pdF(), k = el.dataset.k; x.roles = Array.isArray(x.roles) ? x.roles : []; if (!k) x.roles = []; else tog(x.roles, k); re(); };
  A.pProt = el => { const x = pdF(), k = el.dataset.k; x.prot = Array.isArray(x.prot) ? x.prot : []; if (!k) { x.prot = []; x.diet = []; } else tog(x.prot, k); re(); };
  A.pDiet = el => { const x = pdF(); x.diet = Array.isArray(x.diet) ? x.diet : []; tog(x.diet, el.dataset.k); re(); };
  A.pExcl = el => { const x = pdF(); x.excl = Array.isArray(x.excl) ? x.excl : []; tog(x.excl, el.dataset.k); re(); };
  A.pBk = () => { const x = pdF(); x.bk = !x.bk; re(); };
  A.pStew = () => { const x = pdF(); x.stew = !x.stew; re(); };
  A.pShow = el => { const x = pdF(); x.lim = 30; x.show = el.dataset.k === "held" || el.dataset.k === "unchecked" ? el.dataset.k : ""; rerSheet(); };
  /* the search box redraws only the list; the chip counts follow it too */
  document.addEventListener("input", e => {
    const el = e.target; if (!el || !el.dataset || el.dataset.in !== "pdq" || !PF.eng()) return;
    const c = document.getElementById("pfc"); if (c) c.outerHTML = PF.rows();
  });
}
