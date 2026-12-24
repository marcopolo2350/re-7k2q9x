/* v5.30.0: every defect the first independent review found, as a check. Run with ?testenv=1 in a fresh profile. */
(async () => {
  const fail = []; let pass = 0; const ok = (n, c, i) => { if (c) pass++; else fail.push(n + (i !== undefined ? " :: " + JSON.stringify(i).slice(0, 300) : "")); }, sl = ms => new Promise(r => setTimeout(r, ms));
  const q = s => document.querySelector(s), qa = s => [...document.querySelectorAll(s)]; { const g = q("#gate"); g && g.remove(); }
  const inert = () => ["view", "tabs"].some(i => document.getElementById(i).inert); await sl(1000);
  /* 1 cooking started from a panel, a recipe page, the plan and the Cook tab: the app answers afterwards */
  go("home"); sheet(`<div class="d-body"><h2>x</h2><button data-a="cook" data-id="52772">c</button></div>`, "lDQ"); await sl(100); ok("a panel puts the page behind it aside", inert());
  q('#sheetIn [data-a="cook"]').click(); await sl(300); ok("cooking opened", q("#cook").classList.contains("open")); closeCook(); await sl(200); ok("after cooking from a panel the app answers", !inert() && !q("#cook").classList.contains("open"));
  q('#tabs [data-t="plan"]').click(); await sl(200); ok("and Plan opens", tab === "plan");
  openDetail(52772); await sl(200); openCook(52772, 4); await sl(200); closeCook(); await sl(250); { const open = q("#shw").classList.contains("open"); ok("after cooking from a recipe: page behind matches what is open", inert() === open); closeSheet(); await sl(100); ok("and closing it frees the app", !inert()); }
  q("#shw").classList.remove("open"); sheetKind = null; await sl(50); ok("closed by other code: still free", !inert());
  /* 2 versions of a paused recipe */
  const HELD = BASE.filter(r => r.hold); ok("nine recipes are paused", HELD.length === 9, HELD.length);
  HELD.forEach((b, k) => { S.ver[700100 + k] = { id: 700100 + k, base: b.id, name: "Our " + k, s: b.s, method: "", ing: b.i.map(g => ingText(g, 1)), st: stepsOf(b).concat("My own line " + k), tips: [] }; }); syncMine();
  const leak = []; for (let k = 0; k < HELD.length; k++) { const id = 700100 + k, r = R_(id), src = stepsOf(HELD[k]).filter(x => x.length > 25).map(x => x.slice(0, 40)); const see = (w, t) => { if (src.some(x => t.includes(x))) leak.push([id, w]); };
    openDetail(id); await sl(60); see("page", q("#sheetIn").textContent); if (!/My own line/.test(q("#sheetIn details.gsec2:last-of-type") ? q("#sheetIn").textContent : "")) leak.push([id, "own line missing"]); if (q('#sheetIn .rd-main [data-a="cook"]')) leak.push([id, "cook"]);
    see("share", String(typeof RSHARE_TEXT === "function" ? RSHARE_TEXT(r) : "")); see("st", r.st.join(" ")); openCook(id); await sl(20); if (q("#cook").classList.contains("open")) { leak.push([id, "cooks"]); closeCook(); } A.lVerEdit({ dataset: { id } }); if (q("#vf")) leak.push([id, "edit form"]); closeSheet(); }
  ok("no step of a paused recipe shows through a version", !leak.length, leak); S.ver = {}; syncMine();
  /* 4 needed is needed */
  const need = (id, rx) => { const r = R_(id), k = r.keys.find(x => rx.test(x)); return k ? r.imp[k] : "?"; };
  ok("needed things are not optional", need(202115, /heavy cream/) === "N" && need(200187, /curry powder/) === "N" && need(201588, /milk/) !== "O", [need(202115, /heavy cream/), need(200187, /curry powder/), need(201588, /milk/)]);
  { const bad = []; for (const [id, rx] of [[200931, /chees/], [202115, /heavy cream/], [200187, /curry powder/], [201588, /milk/]]) { const r = R_(id); S.pantry = r.keys.filter(k => !rx.test(k)); pReset(); const st = stats(r); if (st.tier === "ready") bad.push([id, st.tier]); } ok("nothing is ready while a needed thing is missing", !bad.length, bad); }
  ok("a line that says if desired on its own stays optional", R_(201097).ilv[R_(201097).i.findIndex(g => /chocolate curls/.test(g.item))] === "O");
  /* 5 servings of a paused recipe */
  { const d = document.createElement("div"); d.innerHTML = `<ul id="bi-200993"></ul><span id="sv-200993">4</span>`; document.body.append(d); A.bkS({ dataset: { id: "200993", v: "4" } }); ok("the book does not scale a paused recipe", !bServ[200993] && q("#sv-200993").textContent === "4"); d.remove(); pd = { id: 200993, s: R_(200993).s, m: "D", q: "" }; const s0 = pd.s; A.pdS({ dataset: { v: "4" } }); ok("nor does the planner", pd.s === s0); closeSheet();
    S.week = iso(curMon()); S.plan = { [todayIso()]: [{ uid: "h", id: 200993, s: 24, m: "D" }] }; ok("nor the shopping list", sources().every(x => x.s === x.r.s)); S.plan = {}; }
  /* changed servings are explained at the steps; metric amounts are not rounded to kitchen fractions */
  openDetail(52772); ok("no note at the original servings", !q(".stepn")); det.s = 8; rerSheet(); ok("changed servings: a note at the steps", /follow your 8 servings/.test((q(".stepn") || {}).textContent || "")); closeSheet();
  { const bad = []; for (const r of BASE) r.i.forEach((g, k) => { if (g.q == null || !METRIC.test(String(g.u || "").trim()) || g.q >= 1000) return; if (Math.abs(parseFloat(fmtQU(g.q, g.u)) - g.q) > g.q * .05) bad.push([r.id, g.q, g.u]); }); const b = R_(210116), li = ingLi(b, b.s); ok("metric amounts in the book are within 5%", !bad.length && !/¼ l\b/.test(li.replace(/<[^>]+>/g, "")), bad.slice(0, 5)); }
  /* 6 never suggested */
  { S.pantry = BASE.filter(r => r.hold).flatMap(r => r.keys); pReset(); const p = pantryLists(), bad = p.ready.concat(p.near).filter(m => heldBase(m.r)).map(m => m.r.id); for (let i = 0; i < 40; i++) { DZ.seed = i; DZ.vibe = "any"; DZ.useP = true; decide().forEach(x => { if (heldBase(x.r)) bad.push(x.r.id); }); } useScores().forEach(x => { if (heldBase(x.r)) bad.push(x.r.id); }); ok("paused recipes are never suggested", !bad.length, bad); }
  /* 7 Undo after shopping keeps newer changes */
  S.pantry = ["rice"]; S.extras = [{ uid: "n", name: "Napkins", amt: "", done: true }]; S.checked = {}; save(); A.toPantry(); await sl(50); { const was = S.pantry.includes("napkins"); S.pantry.push("milk"); save(); A.undoBar ? (q("#undoBar button").click()) : 0; await sl(50); ok("undo after shopping keeps what was added since", was && S.pantry.includes("milk") && S.pantry.includes("rice") && !S.pantry.includes("napkins") && S.extras.some(x => x.uid === "n"), S.pantry); }
  /* 8, 9, 10 time limits */
  ok("60+ minutes is not 30 minutes", !tFits(R_(201898), 30), tNeed(R_(201898)));
  pd = { id: 0, m: "D", q: "", f: { sug: 0, time: 30, sort: "alpha", lim: 30 } }; ok("the planner uses the source's time too", !pdItems().some(x => !tFits(x, 30)), pdItems().filter(x => !tFits(x, 30)).length);
  S.mine = [{ id: 1001, n: "Blank stew", c: "comfort", t: 0, s: 0, d: "", ing: ["1 onion", "2 carrots"], st: ["Cook."], img: "" }]; syncMine(); ok("a blank time is not a short time", !tFits(R_(1001), 15) && !/15 minutes/.test(String((typeof ORG !== "undefined" ? ORG : BOOKORG).timeOf(R_(1001)))), 1); S.mine = []; syncMine();
  /* 12 */ S.plan = { [todayIso()]: [{ uid: "a", id: 52772, s: 4, m: "D" }] }; go("cook"); await sl(200); ok("Cook tab says about", /about 65 min/.test(q("#view").innerText), (q(".ck-tc") || {}).innerText); S.plan = {};
  /* 13 undo of a list line after changing the week */
  { const w0 = iso(curMon()), w1 = iso(addDays(fromIso(w0), 7)); S.week = w0; go("groceries"); A.gdel({ dataset: { k: "rice" } }); const g0 = !!gone()["rice"]; S.week = w1; render(); q("#undoBar button").click(); const wk = S.week; S.week = w0; ok("undo returns the line to its own week", g0 && !gone()["rice"] && wk === w1); }
  /* 14 one bar, one clock */
  actBar("one", [["x", () => {}]]); const t1 = window.UNDOT; S.extras = [{ uid: "n2", name: "Cups", amt: "", done: true }]; S.checked = {}; A.toPantry(); ok("a newer undo restarts the clock", window.UNDOT !== t1 && q("#undoBar").classList.contains("on"));
  /* 16 */ S.equip = {}; ok("equipment is read from the real steps", BASE.filter(r => r.hold).some(r => reqEq(r).length > 0), BASE.filter(r => r.hold).map(r => reqEq(r).length));
  /* 17 */ S.pantry = []; pReset(); ok("nothing to buy is not 'missing 1 to 3 things'", pantryLists().near.every(m => m.buy.length > 0));
  /* 18 another window repairs unreadable data */
  { S = freshInstall(); S.fav = [20]; STORE.replace(S); const good = localStorage.getItem(KEY); localStorage.setItem(KEY, '{"fav":[1'); S = load(); ok("unreadable data stops saving", !!DAMAGED && STORE.blocked); await damagedAsk(); localStorage.setItem(KEY, good); await leaveDamaged(freshInstall(), "x"); ok("repaired data wins over starting empty", !DAMAGED && S.fav.includes(20) && JSON.parse(localStorage.getItem(KEY)).fav.includes(20) && !q("#shw").classList.contains("open")); }
  /* second review, D4: an edited own recipe is searched as it is now */
  { S.mine = [{ id: 1001, n: "Zorbo cake", c: "treats", t: 20, s: 4, d: "", ing: ["2 cups flour", "1 banana"], st: ["Bake."], img: "" }]; syncMine(); const f = () => SEARCH.run("zorbo no eggs", "recipes", true).recipes.some(x => x.id === 1001), a = f(), a2 = baseResults("zorbo no eggs").list.some(x => x.id === 1001);
    S.mine = [{ id: 1001, n: "Zorbo cake", c: "treats", t: 20, s: 4, d: "", ing: ["2 cups flour", "3 eggs"], st: ["Bake."], img: "" }]; syncMine(); ok("an edited own recipe is searched as it is now", a && a2 && !f() && !baseResults("zorbo no eggs").list.some(x => x.id === 1001), [a, a2, f()]); S.mine = []; syncMine(); }
  /* D10: Arabic in the search sheet; and an own recipe edited in Arabic */
  { await LANG.load(); const n = () => (document.querySelectorAll("#sheetIn #dtList > *") || []).length, put = v => { gQ = v; sheet(gHTML(v, "all"), "search"); }; put("كيك بدون بيض"); const a = n(), t = q("#sheetIn").innerText; put("دجاج"); const b = n(); put(""); const c = /Find your next favorite|Try/.test(q("#sheetIn").innerText) && !q("#sheetIn #dtRes"); closeSheet();
    ok("Arabic search works in the search sheet", a > 5 && b > 5 && c && /Left out|استُبعد/.test(t), [a, b, c, t.slice(0, 160)]);
    S.mine = [{ id: 1001, n: "زوربو", c: "treats", t: 20, s: 4, d: "", ing: ["1 banana"], st: ["Bake."], img: "" }]; syncMine(); const x = baseResults("زوربو").list.length; S.mine = [{ id: 1001, n: "كعكة", c: "treats", t: 20, s: 4, d: "", ing: ["1 banana"], st: ["Bake."], img: "" }]; syncMine(); ok("an own recipe renamed in Arabic is found by its new name only", x === 1 && !baseResults("زوربو").list.length, [x, baseResults("زوربو").list.length]); S.mine = []; syncMine(); }
  /* D1: "Leave out" counts the recipes whose words leave the meat open, and does not list them */
  { const f = { ...V525.RS().f, excl: ["pork"], roles: [], prot: [], diet: [] }, a = RF.apply(BASE, f), L = new Set(a.list.map(r => r.id)), U = new Set(a.unchecked.map(r => r.id)); ok("leave out pork: doubtful ones are counted, not listed", [210286, 201720].every(i => !L.has(i)) && U.size > 50 && BASE.every(r => L.has(r.id) === (HAS.contains(r, "pork") === "no")), [L.size, U.size]); }
  /* D9: a word nobody knows */
  ok("an unknown word after 'no' is said, not ignored", /Nothing was left out/.test(HAS.line(null, "no xyzzy")) && !HAS.line(null, "no bake cheesecake") && !HAS.line(null, "chicken soup"));
  /* page code cannot come in through entry numbers */
  { const m = migrate(Object.assign(fresh(), { plan: { "2026-12-24": [{ uid: '"><img src=x>', id: 20, s: 4, m: "D" }] }, extras: [{ uid: "ok-1", name: "a" }] })); ok("entry numbers are cleaned", !/[<>"]/.test(m.plan["2026-12-24"][0].uid) && m.extras[0].uid === "ok-1", m.plan); }
  S = freshInstall(); STORE.replace(S); syncMine(); return { pass, fail };
})()
