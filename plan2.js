/* v5.28.0 (stage 1: meal planning). One-tap Swap for a planned meal, a Fill that chooses well (favorites, pantry, variety,
   nothing hidden or just cooked, any meal slot), and leftovers that go straight onto tomorrow's lunch. Nothing here changes
   the shape of saved data: plan entries keep {uid,id,s,m,lo}; leftovers entries (lo:1) were already left out of groceries. */
"use strict";
(function () {
  const AR = () => typeof LANG !== "undefined" && LANG.cur() === "ar";
  const L = (e, a) => AR() ? a : e;
  const SLOT = { B: "breakfast", L: "lunch", D: "dinner", S: "snack" };
  const fits = (r, m) => MEALX.ok(r, SLOT[m] || "dinner", "") || (m === "S" && MEALX.ok(r, "dessert", ""));
  const nm = r => (AR() && !r.mine && LANG.recipeName(r)) || r.n;

  /* ---------- a small bar above the tabs with one or more buttons ---------- */
  function actBar(msg, btns) {
    let b = $("#undoBar"); if (!b) { b = document.createElement("div"); b.id = "undoBar"; document.body.appendChild(b); }
    b.innerHTML = `<span></span>` + btns.map((x, i) => `<button type="button" data-a="abBtn" data-i="${i}">${esc(x[0])}</button>`).join("");
    b.firstChild.textContent = msg; b.className = "on"; b.setAttribute("data-noi18n", ""); actBar.btns = btns;
    const tb = $("#tabs"); b.style.bottom = ((tb ? tb.offsetHeight : 64) + 12) + "px";
    clearTimeout(window.UNDOT); window.UNDOT = setTimeout(actBar.hide, 9000); /* one bar, one clock */
  }
  actBar.hide = () => { const b = $("#undoBar"); if (b) b.className = ""; actBar.btns = null; };
  A.abBtn = el => { const x = (actBar.btns || [])[+el.dataset.i]; if (!x) return; if (!x[2]) actBar.hide(); x[1](); };
  window.actBar = actBar;

  const hiddenSet = () => new Set(S.hidden || []);
  const lowRated = id => { const v = S.rating[id]; return v && v <= 4; };
  const recentIds = days => { const out = new Set(); const t = fromIso(todayIso()); (S.log || []).forEach(x => { if (x && x.date && (t - fromIso(x.date)) / 864e5 <= days) out.add(x.id); }); return out; };
  const weekIds = () => new Set(weekEntries(S.week).map(e => e.id));

  /* ---------- 1. Swap ---------- */
  let SW = null;
  function similar(e) {
    const cur = R_(e.id), hid = hiddenSet(), used = weekIds();
    const pre = RECIPES.filter(r => r.id !== e.id && !hid.has(r.id) && !used.has(r.id) && !lowRated(r.id) && fits(r, e.m)).map(r => {
      let s = 0;
      if (cur) { if (r.c === cur.c) s += 3; if (cur.cu && r.cu === cur.cu) s += 2; const d = Math.abs((r.t || 0) - (cur.t || 0)); s += d <= 15 ? 1.5 : d <= 30 ? .5 : 0; }
      if (isFav(r.id)) s += 2; if ((S.rating[r.id] || 0) >= 8) s += 1;
      return { r, s };
    }).sort((a, b) => b.s - a.s || a.r.n.localeCompare(b.r.n)).slice(0, 80);
    pre.forEach(x => { x.s += stats(x.r).pct / 50; });
    return pre.sort((a, b) => b.s - a.s || a.r.n.localeCompare(b.r.n)).map(x => x.r.id);
  }
  function swapTo(k) {
    const e = (S.plan[SW.date] || []).find(x => x.uid === SW.uid); if (!e) { actBar.hide(); return; }
    if (k < 0) { e.id = SW.orig.id; if (SW.orig.lo) e.lo = SW.orig.lo; else delete e.lo; }
    else { SW.i = k % SW.list.length; e.id = SW.list[SW.i]; delete e.lo; }
    save(); render(true);
    if (k < 0) { toast(L("Put back", "أُعيدت كما كانت")); return; }
    actBar(L("Swapped to ", "تم التبديل إلى ") + nm(R_(e.id)), [
      [L("Another", "غيرها"), () => swapTo(SW.i + 1), 1],
      [L("Undo", "تراجع"), () => swapTo(-1)],
      [L("Choose", "اختر"), () => A.lReplace({ dataset: { date: SW.date, u: SW.uid } })]]);
  }
  A.pSwap = el => {
    const date = el.dataset.date, u = el.dataset.u, e = (S.plan[date] || []).find(x => x.uid === u); if (!e) return;
    const list = similar(e);
    if (!list.length) { A.lReplace(el); return; }
    SW = { date, uid: u, orig: { id: e.id, lo: e.lo }, list, i: 0 }; swapTo(0);
  };

  /* ---------- 2. Fill empty days ---------- */
  const fillM = () => { const v = (S.prefs || {}).fillM; return typeof v === "string" && /^[BLD]+$/.test(v) ? v : "D"; };
  function fillDates() { const t = todayIso(), ds = weekDates(S.week); return ds.includes(t) ? ds.filter(d => d >= t) : ds; }
  const emptySlots = ms => fillDates().flatMap(d => ms.split("").filter(m => !(S.plan[d] || []).some(e => e.m === m)).map(m => ({ d, m })));
  function fillSheet() {
    const ms = fillM(), n = emptySlots(ms).length;
    return `<div class="d-body" style="padding-top:22px" data-noi18n><h2 class="d-t">${L("Fill empty days", "املأ الأيام الفارغة")}</h2>
<p class="mut small" style="margin-top:-4px">${L("Picks favorites and what your pantry covers first, keeps the week varied, and skips hidden recipes and anything cooked in the last two weeks.", "يختار المفضلة وما يغطيه مخزنك أولًا، ويُنوّع الأسبوع، ويتجاوز الوصفات المخفية وما طُبخ في آخر أسبوعين.")}</p>
<div class="chips" style="padding:6px 0 12px">${[["B", L("Breakfast", "الفطور")], ["L", L("Lunch", "الغداء")], ["D", L("Dinner", "العشاء")]].map(([k, t]) => `<button class="chip${ms.includes(k) ? " on" : ""}" data-a="pFillM" data-v="${k}" aria-pressed="${ms.includes(k)}">${t}</button>`).join("")}</div>
<button class="btn full big" data-a="pFillGo" ${n ? "" : "disabled"}>${n ? L(`Fill ${n} empty meal${n === 1 ? "" : "s"}`, `املأ ${n} من الوجبات الفارغة`) : L("Nothing to fill", "لا شيء لملئه")}</button></div>`;
  }
  A.fillWeek = () => sheet(fillSheet(), "fill");
  A.pFillM = el => { let ms = fillM(); const k = el.dataset.v; ms = ms.includes(k) ? ms.replace(k, "") : ms + k; if (!ms) ms = k; S.prefs = S.prefs || {}; S.prefs.fillM = "BLD".split("").filter(x => ms.includes(x)).join(""); save(); $("#sheetIn").innerHTML = fillSheet(); };
  function fillPick(slots) {
    const hid = hiddenSet(), recent = recentIds(14), used = weekIds();
    const seenC = {}, seenU = {};
    weekEntries(S.week).forEach(e => { const r = R_(e.id); if (r) { seenC[r.c] = (seenC[r.c] || 0) + 1; if (r.cu) seenU[r.cu] = (seenU[r.cu] || 0) + 1; } });
    const pools = {};
    const pool = m => pools[m] || (pools[m] = RECIPES.filter(r => !hid.has(r.id) && !(typeof riskRestricted === "function" && riskRestricted(r)) && !recent.has(r.id) && !lowRated(r.id) && fits(r, m) && (m === "B" ? !notMeal(r) : isDish(r)) && !(m === "D" && (r.t || 0) > 150)).map(r => {
      let s = Math.random() * 1.5 + stats(r).pct / 40;
      if (isFav(r.id)) s += 3; if ((S.rating[r.id] || 0) >= 8) s += 2;
      if (m !== "D" && (r.t || 0) <= 30) s += 1; if (m === "D" && (r.t || 0) <= 60) s += .5;
      return { r, s };
    }));
    const out = [];
    slots.forEach(sl => {
      let best = null, bs = -1e9;
      for (const x of pool(sl.m)) { if (used.has(x.r.id)) continue; const v = x.s - 2 * (seenC[x.r.c] || 0) - 1.5 * (x.r.cu ? (seenU[x.r.cu] || 0) : 0); if (v > bs) { bs = v; best = x.r; } }
      if (!best) return;
      used.add(best.id); seenC[best.c] = (seenC[best.c] || 0) + 1; if (best.cu) seenU[best.cu] = (seenU[best.cu] || 0) + 1;
      out.push({ d: sl.d, m: sl.m, r: best });
    });
    return out;
  }
  A.pFillGo = () => {
    const picks = fillPick(emptySlots(fillM())); closeSheet();
    if (!picks.length) { toast(L("Every day already has something!", "كل الأيام فيها وجبات!")); return; }
    const uids = [];
    picks.forEach(p => { const u = uid(); uids.push([p.d, u]); (S.plan[p.d] = S.plan[p.d] || []).push({ uid: u, id: p.r.id, s: p.r.s, m: p.m }); });
    save(); render(true);
    actBar(L(`Added ${picks.length} meal${picks.length === 1 ? "" : "s"}`, `أُضيفت ${picks.length} وجبات`), [[L("Undo", "تراجع"), () => {
      uids.forEach(([d, u]) => { if (S.plan[d]) { S.plan[d] = S.plan[d].filter(e => e.uid !== u); if (!S.plan[d].length) delete S.plan[d]; } });
      save(); render(true); toast(L("Undone", "تم التراجع"));
    }]]);
  };
  window.__fillPick = (ms) => fillPick(emptySlots(ms || fillM()));

  /* ---------- the planner rows and the Fill button ---------- */
  const _vp = V.plan;
  V.plan = function () {
    return _vp.apply(this, arguments)
      .replace(/data-a="lReplace"( data-date="[^"]+" data-u="[^"]+") aria-label="Replace recipe" title="Replace"/g, (m, a) => `data-a="pSwap"${a} aria-label="${L("Swap for something similar", "بدّلها بوصفة مشابهة")}" title="${L("Swap", "تبديل")}"`)
      .replace("🎲 Fill empty days with dinners", "✨ " + L("Fill empty days", "املأ الأيام الفارغة"));
  };

  /* ---------- 3. leftovers -> tomorrow's lunch ---------- */
  const tomorrow = () => iso(addDays(fromIso(todayIso()), 1));
  A.cLeft = el => {
    const id = +el.dataset.id; S.left = S.left || [];
    if (!S.left.some(x => x.id === id && x.date === todayIso())) S.left.push({ uid: uid(), id, date: todayIso() });
    save();
    const b = $("#cLeft"); if (!b) return;
    const has = (S.plan[tomorrow()] || []).some(e => e.id === id && e.lo);
    b.outerHTML = `<div class="mut" style="margin-top:14px" data-noi18n>✓ ${L("Leftovers saved", "تم حفظ المتبقي")}</div>` + (has ? "" : `<button class="btn ghost full" id="cLunch" style="margin-top:8px" data-a="cLunch" data-id="${id}" data-noi18n>🗓 ${L("Have them for lunch tomorrow", "اجعلها غداء الغد")}</button>`);
  };
  A.cLunch = el => {
    const id = +el.dataset.id, r = R_(id), d = tomorrow(); if (!r) return;
    S.plan[d] = S.plan[d] || [];
    if (!S.plan[d].some(e => e.id === id && e.lo)) S.plan[d].push({ uid: uid(), id, s: r.s, m: "L", lo: 1 });
    save();
    const b = $("#cLunch"); if (b) b.outerHTML = `<div class="mut" style="margin-top:8px" data-noi18n>✓ ${L("On tomorrow's plan for lunch. Nothing is added to groceries.", "أُضيفت لغداء الغد. لا يُضاف شيء إلى المشتريات.")}</div>`;
  };
})();
