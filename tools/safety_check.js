/* Checks the hidden-steps recipes and the restored source warnings on every screen, in the running app (?testenv=1).
   Paste into the console or run through tools/cdp.mjs; returns {pass, fail:[...]}. */
(async () => {
  const fail = []; let pass = 0; const ok = (n, c, i) => { if (c) pass++; else fail.push(n + (i ? " :: " + String(i).slice(0, 200) : "")); };
  const TEN = [201025, 201001, 200993, 201561, 201418, 200467, 200465, 200537, 201895, 200540], sl = ms => new Promise(r => setTimeout(r, ms));
  const g = document.getElementById("gate"); g && g.remove(); const plain = h => { const d = document.createElement("div"); d.innerHTML = h; return d.textContent; };
  S = freshInstall(); STORE.replace(S); syncMine();
  ok("exactly the ten paused recipes are hidden", JSON.stringify(BASE.filter(r => r.hold).map(r => r.id).sort()) === JSON.stringify(TEN.slice().sort()) && JSON.stringify([...SAFE_HOLD].sort()) === JSON.stringify(Object.keys(SAFETY).filter(i => SAFETY[i].hold).map(Number).sort()));
  ok("5,306 library recipes", BASE.length === 5306, BASE.length);
  for (const id of TEN) {
    const r = R_(id), W = SAFETY[id].n[0][2], orig = r.stHeld, long = orig.filter(s => s.length > 30).map(s => s.slice(0, 40)), leak = t => long.filter(s => t.includes(s) && !W.includes(s));
    ok(id + " original steps kept", Array.isArray(orig) && orig.length >= 4);
    openDetail(id); let t = document.getElementById("sheetIn").innerText;
    ok(id + " page: warning in full, above the ingredients", t.includes(W) && t.indexOf(W.slice(0, 40)) < t.indexOf("Ingredients"), t.slice(0, 200)); ok(id + " page: no step text", !leak(t).length, leak(t)[0]);
    ok(id + " page: no cook button, no serving changes", !document.querySelector('#sheetIn [data-a="cook"],#sheetIn [data-a="ds"],#sheetIn [data-a="kServ"],#sheetIn .kserv')); ok(id + " page: warning once", t.split(W).length === 2 && t.split(W.slice(0, 40)).length === 2 + (String(r.d).includes(W.slice(0, 40)) ? 1 : 0));
    ok(id + " page: says it is not reviewed and links the source", /Not reviewed yet/.test(t) && !!document.querySelector('#sheetIn .hold a[href*="oldid=' + SAFETY[id].n[0][1] + '"]'));
    ok(id + " ingredients still listed", r.i.every(x => t.toLowerCase().includes(String(x.item).split(" ")[0].toLowerCase())));
    closeSheet(); openCook(id); ok(id + " cooking mode stays closed and shows the warning", !document.getElementById("cook").classList.contains("open") && document.getElementById("sheetIn").innerText.includes(W.slice(0, 60))); closeSheet();
    const sh = RSHARE_TEXT(r, true); ok(id + " shared text: warning, no steps", sh.includes(W) && !leak(sh).length); const pr = plain(printHTML({ title: "x", chapters: [{ name: "a", ids: [id] }] })); ok(id + " print: warning, no steps", pr.includes(W) && !leak(pr).length);
    ok(id + " in the recipe list", RECIPES.some(x => x.id === id));
    S.cookSess = { id, i: 1, s: 4, done: {}, at: Date.now() }; try { A.kResume(); } catch (e) {} ok(id + " an old cooking session cannot reopen the steps", !document.getElementById("cook").classList.contains("open")); delete S.cookSess; closeSheet();
    A.lVerNew({ dataset: { id } }); ok(id + " no new version from hidden steps", sheetKind !== "ver"); closeSheet();
    S.ver[900050] = { id: 900050, base: id, name: "Ours", s: 4, ing: ["1 egg"], st: ["My own way of doing it."], tips: [] }; syncMine(); const v = R_(900050);
    if (v) { openDetail(900050); t = document.getElementById("sheetIn"); ok(id + " an existing own version keeps its steps and shows the warning", t.textContent.includes("My own way of doing it.") && t.textContent.includes(W.slice(0, 60)) && !t.querySelector('[data-a="cook"]')); closeSheet(); } else fail.push(id + " own version missing");
    delete S.ver[900050]; syncMine();
  }
  for (const q of [{ seed: 1 }, { seed: 2, diet: "veg" }, { seed: 3, time: 30 }, { seed: 4, mood: "cozy" }]) { const R = recommend(q, 400).all; ok("Tonight never suggests a hidden recipe " + JSON.stringify(q), !R.some(x => x.r.hold)); }
  /* every other note: shown in full, once, with its source, above the steps */
  const rest = Object.keys(SAFETY).map(Number).filter(i => !SAFETY[i].hold); let badP = [], badAr = [];
  for (const id of rest) { det = { id, s: R_(id).s, tk: false }; const d = document.createElement("div"); d.innerHTML = dDetail(); const t = d.textContent; for (const n of SAFETY[id].n) if (t.split(n[2]).length !== 2 || t.indexOf(n[2]) < t.indexOf("Directions") || t.indexOf(n[2]) > t.indexOf(R_(id).st[0].slice(0, 30), t.indexOf("Directions")) || (n[0] !== "gap" && !d.querySelector(".srcn a[href]"))) badP.push(id); if (!d.querySelector('[data-a="cook"]')) badP.push(id + " cook button gone"); }
  ok("all " + rest.length + " other notes stand once, before the steps, with a source", !badP.length, badP.join(","));
  const gsWrong = BASE.filter(r => /Cook ground meat/.test(guideSafety(r)) && !/ground|mince|sausage|burger|meatball|chorizo|kofta|kefta|bratwurst|mett|meat ?loaf|hackfleisch|chopped|venison/i.test(r.n + JSON.stringify(r.i) + stepsOf(r).join(" "))).length; ok("no minced-garlic recipe gets the ground-meat box", gsWrong === 0 && !guideSafety(R_(200817)) && !guideSafety(R_(200993)) && BASE.every(r => !G(r.id) || !/Cook poultry/.test(G(r.id).safety || "") || /Cook poultry/.test(guideSafety(r))), gsWrong);
  for (const k of Object.keys(SAFETY)) for (const n of SAFETY[k].n) if (!SAFETY_AR[n[2]] || !/[\u0600-\u06FF]/.test(SAFETY_AR[n[2]])) badAr.push(k); ok("every note has Arabic", !badAr.length, badAr.join(","));
  /* v5.30.1: the cautions the first check had missed, by recipe and by the words that matter */
  const MISSED = { 200540: ["hospitalization or even death", "scale the caffeine"], 201561: ["art-grade can be toxic", "75% phosphoric acid is corrosive", "at least 15 minutes", "median lethal dose"], 200564: ["more than triple"], 201663: ["more than triple"], 200293: ["boiled briskly for at least 20 minutes", "slow cooker will not do"], 201101: ["phytohaemagglutinin"], 200367: ["raw eggs", "pregnant"], 201013: ["some species are toxic"], 202416: ["toxic to human health"], 201028: ["anaphylactic", "aflatoxin"], 210271: ["on the day it is made"] };
  for (const [id, ws] of Object.entries(MISSED)) {
    openDetail(+id); const t = document.getElementById("sheetIn").innerText; ok(id + " page shows the whole caution", ws.every(w => t.includes(w)), ws.filter(w => !t.includes(w))); closeSheet();
    const sh = RSHARE_TEXT(R_(+id), true), pr = plain(printHTML({ title: "x", chapters: [{ name: "a", ids: [+id] }] })); ok(id + " shared and printed with the whole caution", ws.every(w => sh.includes(w) && pr.includes(w)));
    ok(id + " paused only if it is one of the ten", !!R_(+id).hold === TEN.includes(+id));
  }
  /* Arabic: nothing in the safety boxes stays in English */
  await LANG.set("ar"); await sl(600);
  for (const id of TEN.concat([200564, 201663, 200293, 201101, 200367, 201013, 202416, 201028, 210271, 53324, 53506, 210015, 200362, 220167, 52847])) {
    if (!R_(id)) continue; openDetail(id); await sl(900); const box = document.querySelector("#sheetIn .rnote,#sheetIn .hold");
    if (!box) { if (SAFETY[id]) fail.push(id + " no box in Arabic"); continue; }
    const c = box.cloneNode(true); c.querySelectorAll("[data-noi18n]").forEach(x => x.remove()); const left = (c.textContent.match(/[A-Za-z]{4,}/g) || []).filter(w => !/^(NaOH|NCHFP|Hominy|without|Lye|https?|Sodium|Hydroxide|MSDS|Wikibooks|KochWiki)$/i.test(w));
    ok(id + " Arabic box has no English left", !left.length, left.slice(0, 8).join(" ")); closeSheet();
  }
  const AR1 = LANG.trAlways(RNOTES(R_(201025))[0]); ok("Arabic shared text of the warning", /[\u0600-\u06FF]/.test(AR1) && !/caustic/.test(AR1), AR1);
  await LANG.set("en"); await sl(300);
  S = freshInstall(); STORE.replace(S); syncMine(); closeSheet();
  return { pass, fail };
})()
