/* v5.30.0 "care": easier and safer everyday use. Nothing here changes the shape of saved data.
   1 Undo for everything that is removed with one tap   2 timers that never cover the buttons   3 planned meals you can read
   4 a clear first visit   5 panels, focus, keyboard and spoken announcements   6 a short pantry list   7 small wording fixes */
"use strict";
(function () {
  const AR = () => typeof LANG !== "undefined" && LANG.cur() === "ar";
  const L = (e, a) => AR() ? a : e;
  const isOpen = () => typeof sheetKind !== "undefined" && !!sheetKind;
  const cooking = () => $("#cook") && $("#cook").classList.contains("open");

  /* ---------- 1. Undo ---------- */
  function undo(msg, back) {
    actBar(msg, [[L("Undo", "تراجع"), () => { back(); toast(L("Undone", "تم التراجع")); }]]);
    if (cooking()) placeTimers();
  }
  const redraw = () => { if (isOpen()) rerSheet(); else render(true); };
  const nmOf = e => { const r = e && R_(e.id); return r ? (AR() && !r.mine && LANG.recipeName(r)) || r.n : L("Meal", "الوجبة"); };
  A.peDel = el => {
    const d = el.dataset.date, list = S.plan[d] || [], i = list.findIndex(e => e.uid === el.dataset.u); if (i < 0) return; const e = list[i];
    delEntry(d, e.uid); render(true);
    undo(L(`Removed ${nmOf(e)}`, `أُزيلت ${nmOf(e)}`), () => { const P = S.plan[d] = S.plan[d] || []; if (!P.some(x => x.uid === e.uid)) P.splice(Math.min(i, P.length), 0, e); save(); render(true); });
  };
  A.gdel = el => {
    const k = el.dataset.k, was = chk()[k], wk = S.week; gone()[k] = 1; delete chk()[k]; save(); render(true);
    undo(L(`Took ${k} off the list`, `أُزيل ${LANG.tr(k)} من القائمة`), () => { const now = S.week; S.week = wk; delete gone()[k]; if (was) chk()[k] = was; S.week = now; save(); render(true); }); /* back into the week it was taken from */
  };
  A.exDel = el => {
    const i = S.extras.findIndex(x => x.uid === el.dataset.u); if (i < 0) return; const x = S.extras[i];
    S.extras = S.extras.filter(y => y.uid !== x.uid); save(); render(true);
    undo(L(`Took ${x.name} off the list`, `أُزيل ${x.name} من القائمة`), () => { if (!S.extras.some(y => y.uid === x.uid)) S.extras.splice(Math.min(i, S.extras.length), 0, x); save(); render(true); });
  };
  A.pmDel = el => {
    const k = el.dataset.k, i = S.pantry.indexOf(k), soon = (S.soon || []).includes(k); if (i < 0) return;
    S.pantry = S.pantry.filter(x => x !== k); S.soon = (S.soon || []).filter(x => x !== k); save(); render(true);
    undo(L(`Removed ${k} from your pantry`, `أُزيل ${LANG.tr(k)} من مخزنك`), () => { if (!S.pantry.includes(k)) S.pantry.splice(Math.min(i, S.pantry.length), 0, k); if (soon && !S.soon.includes(k)) S.soon.push(k); save(); render(true); });
  };
  A.tDel = el => {
    const T = S.timers || [], i = T.findIndex(t => t.uid === el.dataset.u); if (i < 0) return; const t = T[i];
    S.timers = T.filter(x => x.uid !== t.uid); save(); tickTimers(); if (sheetKind === "timers") $("#sheetIn").innerHTML = dTimers();
    if (!t.fired) undo(L(`Timer removed: ${t.label}`, `أُلغي المؤقّت: ${LANG.tr(t.label)}`), () => { if (!S.timers.some(x => x.uid === t.uid)) S.timers.splice(Math.min(i, S.timers.length), 0, t); save(); tickTimers(); if (sheetKind === "timers") $("#sheetIn").innerHTML = dTimers(); });
  };

  /* ---------- 2. timers: their own space above the buttons; the alarm is built once, spoken, and keeps the focus ---------- */
  const barMax = 2;
  function placeTimers() {
    const bar = $("#tbar"), ub = $("#undoBar"), body = $("#ckBody"), nav = document.querySelector("#cook .ck-nav"), on = bar.classList.contains("on");
    if (cooking() && nav) {
      const up = innerHeight - nav.getBoundingClientRect().top + 8, h = on ? bar.offsetHeight + 8 : 0;
      bar.style.bottom = up + "px"; if (ub && ub.className === "on") ub.style.bottom = (up + h) + "px";
      if (body) body.style.paddingBottom = (h + 20) + "px";
    } else { bar.style.bottom = ""; if (body) body.style.paddingBottom = ""; }
  }
  const left = t => t.fired ? L("DONE!", "انتهى!") : t.p ? L("paused ", "متوقف ") + mmss(t.left || 0) : mmss(t.end - Date.now());
  tickTimers = function () {
    const T = S.timers || [], now = Date.now(); let fired = false;
    T.forEach(t => { if (!t.fired && !t.p && t.end <= now) { t.fired = 1; fired = true; } }); if (fired) save();
    const ring = T.filter(t => t.fired), al = $("#alarm"), sig = ring.map(t => t.uid).join() + AR();
    if (ring.length) {
      if (!alarmT || now - alarmLast > 5500) alarmLoop();
      if (al.dataset.sig !== sig) {
        if (!al.classList.contains("on")) al._back = document.activeElement;
        al.dataset.sig = sig; al.setAttribute("role", "alertdialog"); al.setAttribute("aria-modal", "true"); al.setAttribute("aria-labelledby", "alT");
        const names = ring.map(t => esc(AR() ? LANG.tr(t.label) : t.label)).join(L(", ", "، "));
        al.innerHTML = `<div class="al-in" data-noi18n><div class="al-b" aria-hidden="true">⏰</div><div class="al-t" id="alT">${L(`${names} ${ring.length > 1 ? "are" : "is"} done!`, `انتهى وقت ${names}!`)}</div><button class="btn big full" data-a="tStop">${L("Stop alarm", "أوقف المنبّه")}</button><button class="btn ghost full" style="margin-top:10px" data-a="kSnooze">${L("Snooze 1 minute", "ذكّرني بعد دقيقة")}</button></div>`;
        al.classList.add("on"); const b = al.querySelector("button"); if (b) b.focus({ preventScroll: true });
      }
    } else {
      clearTimeout(alarmT); alarmT = null;
      if (al.classList.contains("on")) { al.classList.remove("on"); al.innerHTML = ""; al.dataset.sig = ""; const b = al._back; al._back = null; if (b && b.isConnected) try { b.focus({ preventScroll: true }); } catch (e) {} }
    }
    const bar = $("#tbar"); if (!T.length) { if (bar.classList.contains("on")) { bar.innerHTML = ""; bar.dataset.sig = ""; bar.classList.remove("on"); placeTimers(); } return; }
    const S1 = T.slice().sort((a, b) => (b.fired || 0) - (a.fired || 0) || a.end - b.end), show = S1.slice(0, barMax), more = T.length - show.length;
    const bs = show.map(t => t.uid + (t.fired ? "f" : "") + (t.p ? "p" : "") + t.label).join("|") + more + AR() + cooking();
    if (bar.dataset.sig !== bs) {
      bar.dataset.sig = bs; bar.classList.add("on"); bar.setAttribute("data-noi18n", "");
      bar.innerHTML = show.map(t => { const n = esc(AR() ? LANG.tr(t.label) : t.label); return `<div class="tchip ${t.fired ? "done" : ""}"><button class="tc-t" data-a="timers" aria-label="${L("Timer", "مؤقّت")}: ${n}"><span class="tc-n">⏱ ${n}</span><b data-tc="${t.uid}">${left(t)}</b></button><button class="tc-x" data-a="tDel" data-u="${t.uid}" aria-label="${L("Remove timer", "ألغِ المؤقّت")}: ${n}">✕</button></div>`; }).join("") + (more > 0 ? `<div class="tchip"><button class="tc-t" data-a="timers">${L(`+${more} more`, `+${more} أخرى`)}</button></div>` : "");
      placeTimers();
    } else show.forEach(t => { const b = bar.querySelector(`[data-tc="${t.uid}"]`), x = left(t); if (b && b.textContent !== x) b.textContent = x; });
  };
  { const r = rCook; rCook = function () { const v = r.apply(this, arguments); placeTimers(); cookA11y(); return v; }; }
  { const c = closeCook; closeCook = function () { const v = c.apply(this, arguments); $("#tbar").dataset.sig = ""; tickTimers(); placeTimers(); return v; }; }
  addEventListener("resize", () => { try { placeTimers(); } catch (e) {} });

  /* the phone answers a moment later whether it will keep the screen on: say what it answered */
  const wakeText = () => { const s = document.querySelector("#cook .ck-t small"); if (s) { const t = wl ? "☀️ Screen stays on" : "Your screen may turn off"; s.textContent = AR() ? LANG.tr(t) : t; } };
  { const w = wakeOn; wakeOn = async function () { const v = await w.apply(this, arguments); wakeText(); return v; }; }

  /* cooking mode: names and states for the step buttons, the whole ingredient list from any step, and an honest screen message */
  function cookA11y() {
    const c = $("#cook"); if (!c || !ck) return; const r = R_(ck.id); if (!r) return; const f = ck.s / r.s;
    c.querySelectorAll(".ck-dots button").forEach(b => { const k = +b.dataset.v; b.setAttribute("aria-label", (k < 0 ? L("Ingredients", "المكوّنات") : L(`Step ${k + 1}`, `الخطوة ${k + 1}`)) + (ck.done && ck.done[k] ? L(", done", "، تمّت") : "")); if (k === ck.i) b.setAttribute("aria-current", "step"); });
    c.querySelectorAll(".ck-ing li").forEach(li => { li.setAttribute("role", "checkbox"); li.setAttribute("aria-checked", li.classList.contains("got")); li.tabIndex = 0; });
    const body = $("#ckBody"), st = body && body.querySelector(".ck-step");
    if (st && !body.querySelector(".ck-all")) st.insertAdjacentHTML("afterend", `<details class="ck-all"><summary data-noi18n>${L("All ingredients", "كل المكوّنات")}</summary><ul>${r.i.map(g => `<li>${esc(ingText(g, f))}</li>`).join("")}</ul></details>`);
  }

  /* ---------- 3. planned meals: the name gets the whole line; three buttons with words, the rest under More ---------- */
  const _plan = V.plan;
  V.plan = function () {
    let h = _plan.apply(this, arguments);
    h = h.replace(/(<button class="x" (?:(?!<\/div>)[\s\S])*?data-a="peDel" data-date="([^"]+)" data-u="([^"]+)"[^>]*>✕<\/button>)/g, (m, all, d, u) => {
      const at = `data-date="${d}" data-u="${u}"`, e = (S.plan[d] || []).find(x => String(x.uid) === u), n = esc(nmOf(e));
      const b = (a, ic, t) => `<button class="pa" data-a="${a}" ${at} aria-label="${t}: ${n}"><span aria-hidden="true">${ic}</span> ${t}</button>`;
      return `<span class="pacts" data-noi18n>${b("pSwap", "⇄", L("Swap", "بدّل"))}${b("peEdit", "✎", L("Edit", "عدّل"))}${b("peMore", "⋯", L("More", "المزيد"))}${b("peDel", "✕", L("Remove", "أزل"))}</span>`;
    });
    /* this week: today comes first, days that have passed are folded below */
    const t = todayIso(), ds = weekDates(S.week), at = ds.indexOf(t);
    if (at > 0) {
      const parts = h.split(/(?=<div class="card day )/); const head = parts.shift();
      if (parts.length === 7) h = head + parts.slice(at).join("") + `<details class="pastd"${PASTOPEN ? " open" : ""}><summary data-noi18n>${L("Earlier this week", "سابقًا هذا الأسبوع")} (${ds.slice(0, at).reduce((n, d) => n + (S.plan[d] || []).length, 0)})</summary>${parts.slice(0, at).join("")}</details>`;
    }
    return h;
  };
  let PASTOPEN = false; document.addEventListener("toggle", e => { if (e.target.classList && e.target.classList.contains("pastd")) PASTOPEN = e.target.open; }, true);
  A.peMore = el => {
    const at = `data-date="${esc(el.dataset.date)}" data-u="${esc(el.dataset.u)}"`, e = (S.plan[el.dataset.date] || []).find(x => x.uid === el.dataset.u); if (!e) return;
    const b = (a, t, s) => `<button class="prow" data-a="peMoreGo" data-go="${a}" ${at}><span class="pn">${t}<small>${s}</small></span></button>`;
    sheet(`<div class="d-body" style="padding-top:22px" data-noi18n><h2 class="d-t">${esc(nmOf(e))}</h2>${b("lCopyE", L("Copy to another day", "انسخها إلى يوم آخر"), L("Choose the day and meal", "اختر اليوم والوجبة"))}${b("lLeftNext", L("Leftovers tomorrow", "المتبقي للغد"), L("Adds the leftovers to tomorrow's lunch", "يضيف المتبقي إلى غداء الغد"))}${b("lRepeat", L("Repeat next week", "كرّرها الأسبوع القادم"), L("The same day next week", "في اليوم نفسه من الأسبوع القادم"))}</div>`, "pemore");
  };
  A.peMoreGo = el => { const d = Object.assign({}, el.dataset); closeSheet(); const f = A[d.go]; if (f) f({ dataset: { date: d.date, u: d.u } }); };

  /* servings changed: amounts in the steps follow, but a count written in the middle of a sentence may not */
  { const d = dDetail; dDetail = function () { const h = d.apply(this, arguments), r = R_(det.id); if (!r || r.hold || det.s === r.s) return h;
      return h.replace(/<ol class="steps">/, m => `<p class="mut small stepn" data-noi18n>${L(`Amounts in the steps follow your ${det.s} servings. Numbers of pieces or pans may still be for the original ${r.s}.`, `الكميات في الخطوات محسوبة لـ ${det.s} حصص. أما عدد القطع أو الصواني فقد يبقى للعدد الأصلي ${r.s}.`)}</p>` + m); }; }

  /* ---------- 4. Home: a welcome for a first visit, and what is happening now at the top ---------- */
  const isNew = () => !(S.prefs || {}).hi && !S.fav.length && !S.mine.length && !S.cooked.length && !Object.keys(S.plan).some(d => (S.plan[d] || []).length) && S.pantry.length <= 4 && !S.cookSess;
  const _home = V.home;
  V.home = function () {
    let h = _home.apply(this, arguments);
    const hero = /<section class="hero2">[\s\S]*?<\/section>/.exec(h); if (!hero) return h;
    let top = "";
    if (isNew()) top += `<section class="card hi" data-noi18n><b>${L("Welcome. This is a home cookbook.", "أهلًا. هذا كتاب طبخ منزلي.")}</b><ul><li>${L("<b>Recipes</b>: find a dish and cook it step by step.", "<b>الوصفات</b>: اختر طبقًا واطبخه خطوة بخطوة.")}</li><li>${L("<b>Pantry</b>: tell it what you have, and it shows what you can cook.", "<b>المخزن</b>: أدخل ما عندك ليعرض ما يمكنك طبخه.")}</li><li>${L("<b>Plan</b>: choose meals for the week, and the shopping list writes itself.", "<b>الخطة</b>: اختر وجبات الأسبوع، وتُكتب قائمة التسوق وحدها.")}</li></ul><p class="mut small">${L("Everything stays on this device. No account.", "كل شيء يبقى على هذا الجهاز، بلا حساب.")}</p><button class="btn sm" data-a="hiOk">${L("OK", "حسنًا")}</button></section>`;
    const res = /<section class="card resume">[\s\S]*?<\/section>/.exec(h); if (res) { h = h.replace(res[0], ""); top += res[0]; }
    if ((S.plan[todayIso()] || []).some(e => R_(e.id))) { const td = /<section class="card"><div class="row sb"><b>(?:(?!<\/section>)[\s\S])*?data-t="plan">(?:(?!<\/section>)[\s\S])*?<div class="tn">[\s\S]*?<\/section>/.exec(h); if (td) { h = h.replace(td[0], ""); top += td[0]; } }
    if (!top) return h; const i = h.indexOf(hero[0]) + hero[0].length; return h.slice(0, i) + top + h.slice(i);
  };
  A.hiOk = () => { S.prefs = S.prefs || {}; S.prefs.hi = 1; save(); render(true); };

  /* ---------- 5. panels, focus, keyboard, announcements ---------- */
  let BACKTO = null;
  const keyOf = e => { if (!e || !e.getAttribute) return ""; if (e.id) return "#" + CSS.escape(e.id); const a = e.dataset && e.dataset.a; if (!a) return ""; return `[data-a="${CSS.escape(a)}"]` + ["id", "u", "k", "v", "t", "date", "it"].filter(k => e.dataset[k] != null).map(k => `[data-${k}="${CSS.escape(e.dataset[k])}"]`).join(""); };
  const refocus = (key, root) => { if (!key) return; const e = (root || document).querySelector(key); if (e && document.activeElement !== e) try { e.focus({ preventScroll: true }); } catch (x) {} };
  const behind = () => { const on = $("#shw").classList.contains("open") || !!cooking(); ["view", "tabs", "book"].map(i => document.getElementById(i)).concat(document.querySelector("header.top")).forEach(e => { if (e && e.inert !== on) e.inert = on; }); };
  /* follows what is really on the screen, whichever code opened or closed it */
  { const o = new MutationObserver(behind); for (const q of ["#shw", "#cook"]) o.observe($(q), { attributes: true, attributeFilter: ["class"] }); }
  { const s = sheet; sheet = function (html, kind) {
      const fresh = !isOpen() || sheetKind !== kind; if (!isOpen()) BACKTO = keyOf(document.activeElement);
      const v = s.apply(this, arguments), sh = $("#sheet");
      if (fresh) sh.scrollTop = 0; /* a new panel always opens at its top */
      sh.setAttribute("role", "dialog"); sh.setAttribute("aria-modal", "true"); const h = sh.querySelector("h1,h2"); if (h) { h.id = h.id || "shT"; sh.setAttribute("aria-labelledby", h.id); } else sh.removeAttribute("aria-labelledby");
      behind();
      if (fresh && !sh.contains(document.activeElement)) { sh.tabIndex = -1; try { sh.focus({ preventScroll: true }); } catch (e) {} }
      return v; }; }
  { const c = closeSheet; closeSheet = function () { const was = isOpen(), v = c.apply(this, arguments); behind(); if (was && !cooking()) { refocus(BACKTO); BACKTO = null; } return v; }; }
  { const r = render; render = function () { const ae = document.activeElement, k = ae && $("#view") && ($("#view").contains(ae) || $("#tabs").contains(ae)) ? keyOf(ae) : ""; const v = r.apply(this, arguments); marks(); refocus(k); return v; }; }
  { const r = rerSheet; rerSheet = function () { const ae = document.activeElement, k = $("#sheetIn").contains(ae) ? keyOf(ae) : ""; const v = r.apply(this, arguments); refocus(k, $("#sheetIn")); return v; }; }
  { const g = go; go = function (k) { const v = g.apply(this, arguments); marks(); return v; }; }
  function marks() {
    document.querySelectorAll("#tabs button").forEach(b => { if (b.classList.contains("on")) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    const v = $("#view"); if (!v) return;
    v.querySelectorAll(".h2").forEach(h => { if (h.tagName === "DIV" && !h.getAttribute("role")) { h.setAttribute("role", "heading"); h.setAttribute("aria-level", "2"); } });
    v.querySelectorAll(".gi[data-a]").forEach(x => { const n = x.querySelector("b"); x.setAttribute("role", "checkbox"); x.setAttribute("aria-checked", x.classList.contains("done")); x.tabIndex = 0; if (n) { x.setAttribute("aria-label", n.textContent); const d = x.querySelector(".gx"); if (d) d.setAttribute("aria-label", L("Remove", "أزل") + " " + n.textContent); } });
    v.querySelectorAll('[data-a]:not(button):not(a):not(input):not(select):not(textarea):not(label):not([role]):not(summary)').forEach(x => { if (x.querySelector("input,select,textarea")) return; x.setAttribute("role", "button"); if (!x.classList.contains("mini") && !x.querySelector(".mini:only-child")) x.tabIndex = 0; });
  }
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && $("#alarm").classList.contains("on")) { e.stopImmediatePropagation(); A.tStop(); return; }
    if (e.key !== "Enter" && e.key !== " ") return; const t = e.target;
    if (!t || !t.matches || t.matches("button,a,input,select,textarea,summary,.uc,.uc *") || !t.matches('[role="button"][data-a],[role="checkbox"][data-a]')) return;
    e.preventDefault(); t.click();
  }, true);
  { const t = $("#toast"); if (t) { t.setAttribute("role", "status"); t.setAttribute("aria-live", "polite"); } }

  /* "Our notes": say when it is saved */
  let NT = 0;
  document.addEventListener("input", e => { const t = e.target; if (!t.dataset || t.dataset.in !== "note") return; let s = t.nextElementSibling; if (!s || !s.classList.contains("nsaved")) { t.insertAdjacentHTML("afterend", `<div class="nsaved mut small" role="status" data-noi18n></div>`); s = t.nextElementSibling; } s.textContent = ""; clearTimeout(NT); NT = setTimeout(() => { s.textContent = L("Saved ✓", "تم الحفظ ✓"); }, 700); });

  /* ---------- 6. adding to the pantry: common foods first; the whole list answers a search ---------- */
  const COMMON = "chicken breast|chicken thighs|ground beef|beef|bacon|sausage|ham|shrimp|salmon|tuna|eggs|milk|yogurt|sour cream|heavy cream|cream cheese|cheddar cheese|mozzarella|parmesan|feta|onion|garlic|ginger|tomatoes|potatoes|sweet potatoes|carrots|celery|bell pepper|cucumber|lettuce|spinach|broccoli|cabbage|zucchini|eggplant|mushrooms|green onions|lemon|lime|apples|bananas|avocado|parsley|cilantro|frozen peas|corn|rice|pasta|spaghetti|bread|tortillas|oats|breadcrumbs|chickpeas|black beans|lentils|canned tomatoes|tomato paste|coconut milk|chicken broth|soy sauce|vinegar|honey|mayonnaise|mustard|ketchup|peanut butter|baking powder|baking soda|yeast|cornstarch|brown sugar|cocoa powder|vanilla extract|cinnamon|cumin|paprika|oregano|chili powder|turmeric|curry powder|bay leaves|almonds|walnuts|raisins".split("|");
  const plain = x => x.length <= 32 && !/^[\d(¼½¾⅓⅔.\-]/.test(x);
  const _kl = kList; let KN = 60;
  kList = function () {
    const q = kQ.trim().toLowerCase();
    if (!q && kAisle === "all") return `<div class="kchips">${COMMON.map(x => `<button class="kc ${inP(x) ? "on" : ""}" data-a="ktog" data-it="${x}" aria-pressed="${inP(x)}">${inP(x) ? "✓ " : ""}${x}</button>`).join("")}</div><p class="mut small" data-noi18n>${L("These are the most common. Search above for anything else.", "هذه الأكثر شيوعًا. ابحث في الأعلى عن أي شيء آخر.")}</p>`;
    const hit = ALLITEMS.filter(x => (kAisle === "all" || secOf(x) === kAisle) && (!q || x.includes(q)) && (plain(x) || inP(x))).sort((a, b) => (inP(b) - inP(a)) || (q ? (b.startsWith(q) - a.startsWith(q)) || a.length - b.length : COMMON.includes(b) - COMMON.includes(a)) || a.localeCompare(b));
    if (!hit.length) return _kl.apply(this, arguments);
    const L0 = hit.slice(0, KN);
    return `<div class="kchips">${L0.map(x => `<button class="kc ${inP(x) ? "on" : ""} ${(S.soon || []).includes(x) ? "soon" : ""}" data-a="ktog" data-it="${esc(x)}" aria-pressed="${inP(x)}">${inP(x) ? "✓ " : ""}${esc(x)}</button>`).join("")}</div>${hit.length > KN ? `<button class="btn ghost full" data-a="kMoreI" data-noi18n>${L(`Show more (${hit.length - KN})`, `اعرض المزيد (${hit.length - KN})`)}</button>` : ""}`;
  };
  A.kMoreI = () => { KN += 120; $("#klist").innerHTML = kList(); };

  /* ---------- 7. Arabic amounts read number first; day names keep their space ---------- */
  window.__care = { undo, placeTimers };
})();
