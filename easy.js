/* v5.27.0: less work. (1) Rating a dish takes one tap on the "cooked!" screen. (2) Leftovers are one optional button there, not a
   separate question. (4) "Add to pantry" after shopping is one tap with an Undo, and an almost-empty pantry offers the ingredients
   that recipes use most as one-tap choices. The planner's starting meal (3) lives in app.js. */
"use strict";
(function () {
  const AR = () => typeof LANG !== "undefined" && LANG.cur() === "ar";
  const L = (e, a) => AR() ? a : e;

  /* ---------- the cooked! screen ---------- */
  const _lc = logCooked;
  logCooked = function (id) {
    _lc(id);
    const r = R_(id); if (!r) return;
    const cur = S.rating[id] || 0;
    const stars = [1, 2, 3, 4, 5].map(n => `<button class="cstar${starCls(cur, n)}" data-a="cStar" data-id="${id}" data-v="${n}" aria-label="${n}">★</button>`).join("");
    sheet(`<div class="d-body" style="padding-top:28px;text-align:center"><div style="font-size:52px">🎉</div><h2 class="d-t">${esc(r.n)}: cooked!</h2>
<p class="mut" data-noi18n>${L("How was it? Tap a star.", "كيف كانت؟ اضغط على نجمة.")}</p><div class="cstars" id="cstars" data-noi18n>${stars}</div>
<button class="btn ghost full" id="cLeft" style="margin-top:14px" data-a="cLeft" data-id="${id}" data-noi18n>🥡 ${L("Save the leftovers", "احفظ المتبقي")}</button>
<button class="btn full big" style="margin-top:8px" data-a="closeSheet" data-noi18n>${L("Done", "تم")}</button>
<button class="link" style="margin-top:8px;min-height:44px" data-a="lHistAdd" data-id="${id}" data-noi18n>📓 ${L("Add notes or a photo", "أضف ملاحظات أو صورة")}</button></div>`, "cooked");
  };
  A.cStar = el => {
    const id = +el.dataset.id, n = +el.dataset.v;
    if (S.rating[id] === n * 2) { delete S.rating[id]; } else S.rating[id] = n * 2;
    save(); const cur = S.rating[id] || 0;
    document.querySelectorAll("#cstars .cstar").forEach((b, i) => { b.className = "cstar" + starCls(cur, i + 1); });
  };
  A.cLeft = el => {
    const id = +el.dataset.id; S.left = S.left || [];
    if (!S.left.some(x => x.id === id && x.date === todayIso())) S.left.push({ uid: uid(), id, date: todayIso() });
    save(); const b = $("#cLeft"); if (b) { b.textContent = "✓ " + L("Leftovers saved", "تم حفظ المتبقي"); b.disabled = true; }
  };

  /* ---------- "Add to pantry" after shopping: one tap, with Undo ---------- */
  function snack(msg, undo) {
    let b = $("#undoBar"); if (!b) { b = document.createElement("div"); b.id = "undoBar"; document.body.appendChild(b); }
    b.innerHTML = `<span></span><button type="button" data-a="undoBar">${L("Undo", "تراجع")}</button>`; b.firstChild.textContent = msg; b.className = "on"; snack.undo = undo;
    const tb = $("#tabs"); b.style.bottom = ((tb ? tb.offsetHeight : 64) + 12) + "px";
    clearTimeout(window.UNDOT); window.UNDOT = setTimeout(() => { b.className = ""; snack.undo = null; }, 7000);
  }
  A.undoBar = () => { const u = snack.undo; snack.undo = null; const b = $("#undoBar"); if (b) b.className = ""; if (u) u(); };
  A.toPantry = () => {
    const c = chk(), ks = Object.keys(c).filter(k => c[k]), xs = S.extras.filter(x => x.done).map(x => x.name.toLowerCase()), all = [...new Set(ks.concat(xs))];
    if (!all.length) { toast(L("Check items off first", "علّم المشتريات أولًا")); return; }
    /* Undo takes back exactly these changes, so nothing added since then (here or in another window) is lost */
    const wk = S.week, ticks = Object.assign({}, c), put = all.filter(k => !inP(k)), ex = S.extras.filter(x => x.done).map(x => Object.assign({}, x)), inv = {}; all.forEach(k => { if (S.inv[k]) inv[k] = { bought: S.inv[k].bought, low: S.inv[k].low }; });
    all.forEach(k => { if (!inP(k)) S.pantry.push(k); S.buyCount[k] = (S.buyCount[k] || 0) + 1; const e = S.inv[k]; if (e) { e.bought = todayIso(); delete e.low; } });
    delete S.checked[S.week]; S.extras = S.extras.filter(x => !x.done); save(); render(true);
    snack(L(`${all.length} item${all.length === 1 ? "" : "s"} added to the pantry 🧺`, `أُضيف ${all.length} إلى المخزن 🧺`), () => {
      S.pantry = S.pantry.filter(k => !put.includes(k)); all.forEach(k => { if ((S.buyCount[k] || 0) > 1) S.buyCount[k]--; else delete S.buyCount[k]; });
      Object.entries(inv).forEach(([k, o]) => { const e = S.inv[k]; if (e) for (const f of ["bought", "low"]) if (o[f] === undefined) delete e[f]; else e[f] = o[f]; });
      S.checked[wk] = Object.assign({}, ticks, S.checked[wk]); ex.forEach(x => { if (!S.extras.some(y => y.uid === x.uid)) S.extras.push(x); }); save(); render(true); toast(L("Undone", "تم التراجع")); });
  };

  /* ---------- an almost-empty pantry: tap what you usually have ---------- */
  let SEED = null;
  function seedList() {
    if (SEED) return SEED; const n = {};
    RECIPES.forEach(r => (r.keys || []).forEach(k => { if (k && k[0] !== "(") n[k] = (n[k] || 0) + 1; }));
    SEED = Object.entries(n).filter(([k]) => !(typeof sp1 === "function" && sp1(k)) && k.length < 24 && !/\d/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 80).map(x => x[0]).reduce((o, k) => (o.some(x => ingMatch(x, k) && ingMatch(k, x)) ? o : o.concat(k)), []).slice(0, 30); /* egg and eggs are one choice */
    return SEED;
  }
  const _vp = V.pantry;
  V.pantry = function () {
    const h = _vp.apply(this, arguments);
    if ((S.prefs || {}).pantryHint || S.pantry.length >= 12) return h;
    const chips = seedList().map(k => `<button class="chip${inP(k) ? " on" : ""}" data-a="pSeed" data-k="${esc(k)}" aria-pressed="${inP(k)}">${esc(L(cap(k), LANG.tr(cap(k))))}</button>`).join("");
    const card = `<section class="card seedc" data-noi18n><b>${L("What do you usually have?", "ماذا لديك عادةً؟")}</b><div class="mut small" style="margin:2px 0 8px">${L("Tap the ones you keep at home. This is the list recipes use most.", "اضغط على ما تحتفظ به في بيتك. هذه أكثر المكونات استعمالًا في الوصفات.")}</div><div class="seedr">${chips}</div><button class="btn sm" style="margin-top:10px" data-a="pSeedDone">${L("Done", "تم")}</button></section>`;
    return /<\/h1>/.test(h) ? h.replace(/<\/h1>/, "</h1>" + card) : card + h;
  };
  A.pSeed = el => { const k = el.dataset.k; if (inP(k)) S.pantry = S.pantry.filter(x => x !== k); else S.pantry.push(k); save(); render(true); };
  A.pSeedDone = () => { S.prefs = S.prefs || {}; S.prefs.pantryHint = 1; save(); render(true); };
})();
