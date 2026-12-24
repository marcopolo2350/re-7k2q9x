/* Every recipe has one origin for its time and one for its servings, and the library numbers are the same as in v5.29.0.
   Run in the running app (?testenv=1); BASEVALS = {id:[time,servings]} read from v5.29.0. Returns {pass, fail, counts}. */
(async BASEVALS => {
  const fail = []; let pass = 0; const ok = (n, c, i) => { if (c) pass++; else fail.push(n + (i !== undefined ? " :: " + JSON.stringify(i).slice(0, 260) : "")); }, sl = ms => new Promise(r => setTimeout(r, ms));
  const g = document.getElementById("gate"); g && g.remove(); S = freshInstall(); STORE.replace(S); syncMine();
  const counts = { t: {}, s: {}, shownDifferentSource: { t: 0, s: 0 } }, KINDS = ["src", "est", "app", "diff"];
  for (const r of BASE) for (const k of ["t", "s"]) { const o = originOf(r, k); counts[k][o] = (counts[k][o] || 0) + 1; if (!KINDS.includes(o)) fail.push(r.id + " " + k + " " + o); if (srcSays(r, k)) counts.shownDifferentSource[k]++; }
  ok("every library recipe has one origin for time and servings", KINDS.reduce((a, k) => a + (counts.t[k] || 0), 0) === 5306 && KINDS.reduce((a, k) => a + (counts.s[k] || 0), 0) === 5306, counts);
  ok("no recipe claims to be checked", !counts.t.checked && !counts.s.checked && !Object.keys(CHECKED).length);
  const ch = BASE.filter(r => !BASEVALS[r.id] || BASEVALS[r.id][0] !== r.t || BASEVALS[r.id][1] !== r.s); ok("all 5,306 stored times and servings are the same as in v5.29.0", BASE.length === 5306 && !ch.length, ch.slice(0, 5).map(r => r.id));
  ok("written-for-the-app recipes: 919", counts.t.app === 919 && counts.s.app === 919, [counts.t.app, counts.s.app]);
  const page = id => { det = { id, s: R_(id).s, tk: false }; const d = document.createElement("div"); d.innerHTML = dDetail(); return d; }, bad = [];
  for (const r of BASE) { const h = provHtml(r), t = h.replace(/<[^>]+>/g, " "); if (/undefined|null|NaN|\[object/.test(t)) bad.push(r.id); if (originOf(r, "t") === "est" && !/our estimate/.test(t)) bad.push(r.id); if (srcSays(r, "t") && !/The source says/.test(t)) bad.push(r.id); }
  ok("the sentence on every recipe page is complete", !bad.length, bad.slice(0, 6));
  let d = page(200156); ok("Banoffee Pie: our 15 min beside the source's 2 hours", /about 15 min/.test(d.querySelector(".d-meta").textContent) && /Time: our estimate\.\s*The source says 2 hr/.test(d.querySelector(".prov").textContent), d.querySelector(".prov").textContent);
  ok("Banoffee Pie is not among the 30-minute recipes", !tFits(R_(200156), 30)); ok("servings buttons say our estimate", /4 \(our estimate\)/.test(d.textContent) && !/4 \(original\)/.test(d.textContent));
  d = page(52772); ok("TheMealDB: marked as our estimate, with a link", /Time and servings: our estimate/.test(d.querySelector(".prov").textContent) && !!d.querySelector('.prov a[href*="themealdb.com/meal/52772"]'));
  d = page(1); ok("written for this app", /written for this app, not independently tested/.test(d.querySelector(".prov").textContent));
  const L30 = RECIPES.filter(r => tFits(r, 30)); ok("nothing under 30 minutes whose source says longer", L30.every(r => { const x = srcSays(r, "t"); return !x || !Array.isArray(x) || x[0] <= 30; }) && L30.length > 1400, L30.length);
  /* own recipes: blank stays blank, typed stays typed, and your own servings on a version are yours */
  S.mine = [{ id: 1001, n: "No numbers", c: "comfort", t: "", s: "", cz: 9, d: "", ing: ["1 cup rice"], st: ["Cook."] }, { id: 1002, n: "With numbers", c: "comfort", t: 25, s: 3, cz: 9, d: "", ing: ["1 cup rice"], st: ["Cook."] }]; syncMine();
  ok("a blank time is shown as not given, not 30 min", tShort(R_(1001)) === "time not given" && originOf(R_(1001), "s") === "none" && !tFits(R_(1001), 30)); ok("a typed time is the user's", tShort(R_(1002)) === "25 min" && originOf(R_(1002), "t") === "you" && originOf(R_(1002), "s") === "you" && tFits(R_(1002), 30));
  for (const [id, n] of [[1001, "blank"], [1002, "typed"]]) { try { openDetail(id); openCook(id); closeCook && closeCook(); ok("own recipe opens and cooks: " + n, true); } catch (e) { ok("own recipe opens and cooks: " + n, false, String(e)); } }
  S.ver[900050] = { id: 900050, base: 200156, name: "Ours", s: 7, ing: ["1 egg"], st: ["x."], tips: [] }; syncMine(); ok("servings changed in your version are yours, the time is still our estimate", originOf(R_(900050), "s") === "you" && originOf(R_(900050), "t") === "est"); delete S.ver[900050]; S.mine = []; syncMine();
  const pp = [["10 minutes", 10], ["Total time: 1 hour 20 minutes", 80], ["Prep time: 15 min\nCook time: 30 min", 45], ["Prep 15 min\nTotal time 50 minutes\nCook time 30 min", 50], ["Ready in 1.5 hours", 90], ["time: 25 min", 25]];
  for (const [t, v] of pp) { const p = parsePasted("Rice\n" + t + "\nIngredients\n1 cup rice\nSteps\nCook 10 minutes."); ok("pasted " + JSON.stringify(t), p.t === v && p.st.length === 1, [p.t, p.st, p.n]); }
  await LANG.set("ar"); await sl(700); const en = [];
  for (const id of [200156, 52772, 1, 200339, 200055, 210114, 220001, 200392]) { openDetail(id); await sl(700); const x = document.querySelector("#sheetIn .prov").cloneNode(true); x.querySelectorAll("[data-noi18n]").forEach(e => e.remove()); const w = (x.textContent + " " + document.querySelector("#sheetIn .d-meta span").textContent).match(/[A-Za-z]{2,}/g); if (w) en.push(id + ": " + w.join(" ")); closeSheet(); }
  ok("Arabic: no English left in the time and servings lines", !en.length, en); go("recipes"); await sl(900); const card = [...document.querySelectorAll(".rg-m")].slice(0, 30).map(e => e.textContent).filter(t => /about|\bmin\b|\bhr\b/.test(t)); ok("Arabic: cards", !card.length, card.slice(0, 3)); await LANG.set("en"); await sl(300);
  S = freshInstall(); STORE.replace(S); syncMine(); return { pass, fail, counts };
})(__BASEVALS__)
