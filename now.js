/* v5.28.2 (stage 3). "What can I cook right now?" on Home: three recipes for this time of day, ranked by what the pantry
   already covers, favorites and ratings. No filters. Also the Appearance setting (Automatic / Light / Dark); the theme
   itself is applied by the small script at the top of index.html and the html.dark rules in design.css. */
"use strict";
(function () {
  const AR = () => typeof LANG !== "undefined" && LANG.cur() === "ar";
  const L = (e, a) => AR() ? a : e;
  const nm = r => (AR() && !r.mine && LANG.recipeName(r)) || r.n;
  function mealNow() { const d = new Date(), h = d.getHours() + d.getMinutes() / 60; return h < 10.5 ? "breakfast" : h < 15 ? "lunch" : h < 21.5 ? "dinner" : "snack"; }
  const MN = { breakfast: ["breakfast", "الفطور"], lunch: ["lunch", "الغداء"], dinner: ["dinner", "العشاء"], snack: ["a late snack", "وجبة خفيفة"] };
  const NOTMEAL = /\b(rub|seasoning|spice (mix|blend)|marinade|dressing|vinaigrette|sauce|gravy|syrup|stock|broth|brine|glaze|frosting|icing|butter|mayonnaise|aioli|pickle[sd]?|relish|jam|chutney|dip)\b/i;
  let NOW = null;
  function rank(meal) {
    const hid = new Set(S.hidden || []), t = fromIso(todayIso()), recent = new Set();
    (S.log || []).forEach(x => { if (x && x.date && (t - fromIso(x.date)) / 864e5 <= 5) recent.add(x.id); });
    return RECIPES.filter(r => !hid.has(r.id) && !recent.has(r.id) && !(S.rating[r.id] && S.rating[r.id] <= 4) && MEALX.ok(r, meal, "") && (meal === "lunch" || meal === "dinner" ? isDish(r) : !notMeal(r)) && !(typeof riskRestricted === "function" && riskRestricted(r)) && (r.t || 0) <= 90 && r.keys.length >= 5 && r.c !== "sides" && !NOTMEAL.test(r.n)).map(r => {
      const st = stats(r); let s = st.pct / 12 - st.miss.length * .7;
      if (isFav(r.id)) s += 3; if ((S.rating[r.id] || 0) >= 8) s += 2; if ((r.t || 0) <= 45) s += 1;
      return { r, st, s };
    }).sort((a, b) => b.s - a.s || a.r.t - b.r.t || a.r.n.localeCompare(b.r.n));
  }
  function three(list, from) {
    const out = [], cats = new Set(); let i = from;
    for (; i < list.length && out.length < 3; i++) { const x = list[i]; if (cats.has(x.r.c) && list.length - i > 3) continue; cats.add(x.r.c); out.push(x); }
    return { out, next: i };
  }
  function nowHTML() {
    const { out, next } = three(NOW.list, NOW.at); NOW.next = next;
    const cards = out.map(x => { const r = x.r, n = x.st.need + x.st.sub.length;
      return `<button class="nowc" data-a="open" data-id="${r.id}">${mini(r)}<span class="pn"><b>${esc(nm(r))}</b><small>⏱ ${typeof LANG !== "undefined" ? LANG.tr(tShort(r)) : tShort(r)} · ${n ? L(`missing ${n}`, `ينقص ${n}`) : L("you have everything", "كل شيء متوفر")}${isFav(r.id) ? " · ♥" : ""}</small></span><span class="nowgo">›</span></button>`; }).join("");
    return `<div class="d-body" style="padding-top:22px" data-noi18n><h2 class="d-t">${L("Cook right now", "اطبخ الآن")}</h2>
<p class="mut small" style="margin-top:-4px">${L(`Three ideas for ${MN[NOW.meal][0]}, starting with what your pantry already covers.`, `ثلاث أفكار لـ${MN[NOW.meal][1]}، تبدأ بما يغطيه مخزنك.`)}</p>
${cards || `<div class="empty">${L("Nothing fits right now.", "لا شيء مناسب الآن.")}</div>`}
${NOW.next < NOW.list.length ? `<button class="btn ghost full" style="margin-top:10px" data-a="nowMore">${L("Show three others", "اعرض ثلاثًا أخرى")}</button>` : ""}</div>`;
  }
  A.cookNow = () => { const meal = mealNow(); NOW = { meal, list: rank(meal), at: 0 }; sheet(nowHTML(), "now"); };
  A.nowMore = () => { if (!NOW) return; NOW.at = NOW.next >= NOW.list.length ? 0 : NOW.next; $("#sheetIn").innerHTML = nowHTML(); $("#sheet").scrollTop = 0; };
  window.__nowRank = rank;

  const _vh = V.home;
  V.home = function () {
    const h = _vh.apply(this, arguments);
    const btn = `<button class="nowbtn" data-a="cookNow" data-noi18n><span><b>${L("What can I cook right now?", "ماذا أطبخ الآن؟")}</b><small>${L("Three ideas from your pantry and favorites", "ثلاث أفكار من مخزنك ومفضلاتك")}</small></span><span class="nowgo">›</span></button>`;
    const i = h.indexOf("</section>");
    return i >= 0 ? h.slice(0, i + 10) + btn + h.slice(i + 10) : btn + h;
  };

  /* ---------- Appearance (replaces the old on/off night switch in Settings) ---------- */
  const tv = () => window.themePref ? themePref() : "auto";
  const themeCard = () => `<div class="card small" id="themeCard" data-noi18n style="margin-bottom:12px"><b>${L("Appearance", "المظهر")}</b><div class="mut small" style="margin:2px 0 8px">${L("Automatic follows your phone's light or dark setting.", "«تلقائي» يتبع إعداد الوضع الفاتح أو الداكن في هاتفك.")}</div><div class="chips" style="padding:0">${[["auto", L("Automatic", "تلقائي")], ["light", L("Light", "فاتح")], ["dark", "🌙 " + L("Dark", "داكن")]].map(([k, t]) => `<button class="chip${tv() === k ? " on" : ""}" data-a="setTheme" data-v="${k}" aria-pressed="${tv() === k}">${t}</button>`).join("")}</div></div>`;
  A.setTheme = el => { const v = el.dataset.v; try { if (v === "auto") localStorage.removeItem("re-theme"); else localStorage.setItem("re-theme", v); } catch (e) {} S.night = v === "dark"; save(); if (window.applyTheme) applyTheme(); const c = $("#themeCard"); if (c) c.outerHTML = themeCard(); };
  const _st = settings;
  settings = function () {
    const r = _st.apply(this, arguments);
    const old = document.querySelector('#sheetIn [data-ch="night"]'), lab = old && old.closest("label");
    if (!$("#themeCard")) { if (lab) lab.outerHTML = themeCard(); else { const h = $("#sheetIn .d-body h2"); if (h) h.insertAdjacentHTML("afterend", themeCard()); } }
    return r;
  };
  if (window.applyTheme) applyTheme();
})();
