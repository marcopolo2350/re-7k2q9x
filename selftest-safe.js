/* v5.11.1 regression tests: non-destructive sharing codes, complete-backup field keeping, Reset everything, Update now.
   Run with ?testenv=1&selftest=safe. Results: window.__safetest. Uses only the test copy of the data (roses-eats-TEST). */
(async function () {
  if (!TESTENV) { alert("These tests only run with ?testenv=1"); return; }
  const out = [], t0 = performance.now();
  const ok = (name, pass, info) => out.push({ name, pass: !!pass, info: info == null ? "" : String(info) });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const srt = x => Array.isArray(x) ? x.map(srt) : x && typeof x === "object" ? Object.fromEntries(Object.keys(x).sort().map(k => [k, srt(x[k])])) : x;
  const J = x => JSON.stringify(srt(x)); /* key order does not matter */
  const dk = (x, y) => { x = typeof x === "string" ? JSON.parse(x) : x; y = typeof y === "string" ? JSON.parse(y) : y; return [...new Set([...Object.keys(x), ...Object.keys(y)])].filter(k => J(x[k]) !== J(y[k])).map(k => k + ":" + String(J(x[k])).slice(0, 60) + "|" + String(J(y[k])).slice(0, 60)).join("  "); };
  const stored = () => { const o = JSON.parse(localStorage.getItem(KEY)); delete o._rev; return J(o); }; /* _rev is the save counter of statemerge.js, not user data */
  const code = o => "ROSESEATS1:" + btoa(unescape(encodeURIComponent(JSON.stringify(o))));
  const tapA = a => { const b = document.querySelector(`#sheetIn [data-a="${a}"]`); if (b) b.click(); return !!b; };
  const sheetText = () => (document.getElementById("sheetIn") || {}).textContent || "";
  const without = (s, keys) => { const c = JSON.parse(J(s)); keys.concat(["importId"]).forEach(k => delete c[k]); return J(c); };
  const ORIG = localStorage.getItem(KEY);
  try {
    const B = RECIPES.filter(r => !r.mine).slice(0, 12).map(r => r.id);
    const px = (() => { const c = document.createElement("canvas"); c.width = c.height = 8; c.getContext("2d").fillRect(0, 0, 8, 8); return c.toDataURL("image/jpeg", .8); })();
    function seed() {
      S = freshInstall();
      S.fav = [B[0], B[1]]; S.cooked = [B[2]]; S.bm = [B[3]]; S.pantry = ["salt", "garlic", "onion"]; S.basket = { [B[4]]: 4 };
      S.plan = { "2026-12-01": [{ uid: "pA", id: B[5], s: 4, m: "D" }] }; S.notes = { [B[0]]: "Double the garlic" }; S.rating = { [B[1]]: 9 };
      S.extras = [{ uid: "x1", name: "Lemons", amt: "3", done: false }];
      S.mine = [{ id: 1001, n: "Teta Samia Zucchini", c: "comfort", t: 50, s: 4, d: "", ing: ["2 zucchini", "1 cup rice"], st: ["Cook"], img: "", from: "Teta Samia", story: "Saturdays" }];
      S.books = [{ id: 7, title: "Family Table", sub: "", ded: "For Mama", cover: "olive", img: "", chapters: [{ name: "Mains", ids: [1001, B[0]] }] }];
      S.photos = { [B[6]]: px };
      S.hist = { [B[2]]: [{ at: "2026-11-01", s: 4, note: "great" }] }; S.ver = { [B[0]]: [{ name: "Less salt", ing: ["x"] }] };
      S.cols[0].ids = [B[0], 1001]; S.inv = { garlic: { q: 3, u: "head", bought: "2026-11-20", exp: "2026-12-10" } };
      S.equip.airfryer = 1; S.prefs = { lastBackup: 1764000000000, units: "metric" }; S.offline = { [B[0]]: 1 }; S.buyCount = { garlic: 5 }; S.aisleOrder = ["produce"];
      S = migrate(S); save(); syncMine(); render(); go("home"); save(); /* snapshot the settled state, after the app's own normalisation */
      return J(S);
    }
    try { await IDB.put("mine-1001", px); } catch (e) {}

    /* 1. partial code from an older app version: only favorites and pantry */
    let before = seed();
    await importBackup(code({ v: 1, fav: [B[7]], pantry: ["leeks", "garlic"] })); await sleep(50);
    const t1 = sheetText();
    ok("a sharing code is labelled as a sharing code, not a complete backup", /Sharing code/.test(t1) && /not a complete backup/.test(t1), t1.slice(0, 80));
    ok("the preview lists what will be added", /1\s*favorite/.test(t1) && /pantry item/.test(t1));
    ok("the preview lists what is kept, including fields the code does not contain", /cooking history/.test(t1) && /collections/.test(t1) && /pantry amounts and dates/.test(t1) && /not in this code: [^.]*notes/.test(t1));
    tapA("lImpYes"); await sleep(400);
    ok("a partial code adds favorites and pantry items", J(S.fav) === J([B[0], B[1], B[7]]) && J(S.pantry) === J(["salt", "garlic", "onion", "leeks"]), J(S.fav) + " " + J(S.pantry));
    ok("a partial code leaves every other field exactly as it was (history, versions, collections, pantry amounts, equipment, preferences, photos, cookbooks, own recipes, notes)", without(S, ["fav", "pantry"]) === without(JSON.parse(before), ["fav", "pantry"]), dk(without(S, ["fav", "pantry"]), without(JSON.parse(before), ["fav", "pantry"])));
    let idb = null; try { idb = await IDB.get("mine-1001"); } catch (e) {}
    ok("a personal photo stored on the phone is untouched", idb === px);

    /* 2. Undo import after a code import */
    tapA("closeSheet"); A.lUndoImport(); await sleep(50); tapA("cfYes"); await sleep(300);
    ok("Undo import restores the data from before the code import, exactly", without(S, []) === without(JSON.parse(before), []), dk(without(S, []), without(JSON.parse(before), [])));

    /* 3. explicitly empty fields remove nothing */
    before = seed();
    await importBackup(code({ v: 1, fav: [], notes: {}, plan: {}, mine: [], books: [], pantry: [] })); await sleep(50);
    const t3 = sheetText();
    ok("a code whose fields are empty says nothing will change", /Nothing will change/.test(t3) && /Empty in the code/.test(t3) && !document.querySelector('#sheetIn [data-a="lImpYes"]'));
    ok("empty fields in a code do not erase anything", J(S) === before);
    tapA("closeSheet");

    /* 4. overlapping records: different note and rating, same-number own recipe with another name */
    before = seed();
    const over = { v: 1, notes: { [B[0]]: "Half the garlic", [B[8]]: "New note" }, rating: { [B[1]]: 6 }, fav: [1001],
      mine: [{ id: 1001, n: "Aunt Mona Lentils", c: "comfort", t: 40, s: 4, d: "", ing: ["1 cup lentils"], st: ["Simmer"], img: "" }],
      books: [{ id: 7, title: "Mona's Book", sub: "", ded: "", cover: "olive", img: "", chapters: [{ name: "Soups", ids: [1001] }] }],
      plan: { "2026-12-01": [{ uid: "pA", id: B[5], s: 2, m: "D" }] } };
    await importBackup(code(over)); await sleep(50);
    const t4 = sheetText();
    ok("conflicting records are listed, not silently overwritten", /Different on this phone \(3\)/.test(t4) && /note for/.test(t4) && /rating for/.test(t4) && /planned meal/.test(t4), (t4.match(/Different on this phone \(\d+\)/) || [""])[0]);
    tapA("lImpYes"); await sleep(400);
    const lent = S.mine.find(m => m.n === "Aunt Mona Lentils"), mona = S.books.find(b => b.title === "Mona's Book");
    ok("by default this phone's version of a conflicting note, rating and plan is kept", S.notes[B[0]] === "Double the garlic" && S.rating[B[1]] === 9 && S.plan["2026-12-01"][0].s === 4);
    ok("new records in the same code are still added", S.notes[B[8]] === "New note");
    ok("an own recipe with the same number but a different name is added under a new number; the local one is untouched", lent && lent.id !== 1001 && J(S.mine.find(m => m.id === 1001)) === J(JSON.parse(before).mine[0]), lent && lent.id);
    ok("the code's links to that recipe follow its new number (favorite, cookbook chapter)", lent && S.fav.includes(lent.id) && !S.fav.includes(1001) && mona && J(mona.chapters[0].ids) === J([lent.id]));
    ok("a different cookbook with the same number is added beside the local one", mona && mona.id !== 7 && J(S.books.find(b => b.id === 7)) === J(JSON.parse(before).books[0]));
    /* same code with "use the code's version" ticked */
    before = seed();
    await importBackup(code(over)); await sleep(50);
    const cb = document.getElementById("cmReplace"); if (cb) cb.checked = true;
    tapA("lImpYes"); await sleep(400);
    ok("ticking 'use the code's version' replaces only the listed conflicts", S.notes[B[0]] === "Half the garlic" && S.rating[B[1]] === 6 && S.plan["2026-12-01"][0].s === 2 && J(S.hist) === J(JSON.parse(before).hist) && J(S.cols) === J(JSON.parse(before).cols));

    /* nested records: a cookbook with the same name but other chapters, a second meal on an already planned day */
    before = seed();
    await importBackup(code({ v: 1, books: [{ id: 7, title: "Family Table", sub: "", ded: "", cover: "olive", img: "", chapters: [{ name: "Desserts", ids: [B[2]] }] }],
      plan: { "2026-12-01": [{ uid: "pB", id: B[7], s: 2, m: "L" }] }, photos: { [B[6]]: px.replace(/.{4}$/, "AAA=") } })); await sleep(50);
    tapA("lImpYes"); await sleep(400);
    const b0 = JSON.parse(before);
    ok("nested records: this phone's cookbook chapters, recipe photo and planned dinner are kept; the new lunch is added beside them",
      J(S.books) === J(b0.books) && S.photos[B[6]] === px && S.plan["2026-12-01"].length === 2 && J(S.plan["2026-12-01"][0]) === J(b0.plan["2026-12-01"][0]) && J(S.hist) === J(b0.hist) && J(S.inv) === J(b0.inv) && J(S.cols) === J(b0.cols) && J(S.prefs) === J(b0.prefs),
      dk(S, before));

    /* 5. duplicate import and this phone's own code */
    before = seed();
    const c5 = code({ v: 1, fav: [B[9]], extras: [{ uid: "x2", name: "Mint", amt: "", done: false }] });
    await importBackup(c5); await sleep(50); tapA("lImpYes"); await sleep(400);
    const once = J(S);
    await importBackup(c5); await sleep(50);
    ok("importing the same code twice: the second time nothing will change", /Nothing will change/.test(sheetText()));
    tapA("closeSheet");
    ok("a duplicate import adds no duplicates", J(S) === once && S.fav.filter(x => x === B[9]).length === 1 && S.extras.filter(x => x.name === "Mint").length === 1);
    await importBackup(expCode()); await sleep(50);
    ok("this phone's own sharing code changes nothing on this phone", /Nothing will change/.test(sheetText()), (sheetText().match(/Different on this phone \(\d+\)/) || [""])[0]);
    tapA("closeSheet");

    /* every import entry point goes through the protected paths */
    before = seed(); closeSheet(); settings(); await sleep(100);
    document.getElementById("impT").value = code({ v: 1, fav: [B[9]] }); A.impGo(); await sleep(100);
    ok("Settings 'Import pasted code' opens the sharing-code preview and changes nothing before confirming", /Sharing code/.test(sheetText()) && J(S) === before && stored() === before);
    closeSheet(); doImport(J({ app: "Rose's EATS", exported: "x", state: JSON.parse(before) })); await sleep(100);
    ok("Settings 'Import .json file' (the older route) opens the complete-backup preview with an undo copy", /Complete backup/.test(sheetText()) && J(S) === before);
    closeSheet(); await importBackup(code({ v: 1, fav: [B[9]] })); await sleep(50);
    ok("Backup & restore 'Restore from file' with a sharing code inside uses the sharing-code preview", /Sharing code/.test(sheetText()) && J(S) === before);
    closeSheet();

    /* 6. malformed codes */
    before = seed(); closeSheet(); pendingImport = null;
    for (const bad of ["ROSESEATS1:@@@not-base64", "ROSESEATS1:" + btoa("{}"), "ROSESEATS1:" + btoa("[1,2]"), "hello there"]) doImport(bad);
    await sleep(100);
    ok("malformed codes change nothing and open no import", J(S) === before && stored() === before && pendingImport === null && !document.getElementById("shw").classList.contains("open"), dk(S, before));

    /* 7. interrupted import: the save fails half-way */
    before = seed();
    await importBackup(code({ v: 1, fav: [B[10]] })); await sleep(50);
    const real = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) { if (k === KEY) throw new Error("QuotaExceeded"); return real.call(this, k, v); };
    try { tapA("lImpYes"); await sleep(400); } finally { Storage.prototype.setItem = real; }
    ok("an import interrupted while saving leaves this phone's data unchanged", J(S) === before && stored() === before);
    localStorage.setItem(KEY + ".restore-pending", J({ id: "imp-x", at: Date.now() }));
    ok("a restore killed before finishing is detected at the next start", checkInterruptedRestore() === "interrupted");
    localStorage.removeItem(KEY + ".restore-pending"); closeSheet();

    /* 8. complete backup files: still a full restore, but fields missing from the file are kept */
    before = seed();
    const full = await fullBackup(); const st = JSON.parse(J(full.state)); st.fav = [B[11]]; delete st.hist; delete st.cols; delete st.inv;
    doImport(J({ app: "Rose's EATS", format: 2, state: st, photos: {} })); await sleep(100);
    const t8 = sheetText();
    ok("Import .json file shows the complete-backup preview (with an undo copy), not an instant replace", /Complete backup/.test(t8) && /Not in this backup, so kept/.test(t8) && J(S) === before);
    tapA("lImpYes"); await sleep(400);
    const b8 = JSON.parse(before);
    ok("a complete backup replaces what it contains", J(S.fav) === J([B[11]]));
    ok("a complete backup keeps fields the file does not contain (history, collections, pantry amounts)", J(S.hist) === J(b8.hist) && J(S.cols) === J(b8.cols) && J(S.inv) === J(b8.inv));
    before = seed();
    const fb = J(await fullBackup()); S.fav = []; save();
    await importBackup(fb); await sleep(50); tapA("lImpYes"); await sleep(400);
    ok("a complete backup of this phone restores every field exactly", without(S, []) === without(JSON.parse(before), []), dk(without(S, []), without(JSON.parse(before), [])));

    /* 9. Reset everything */
    before = seed(); await sleep(1500);
    ok("the saved copy matches the data in use before the reset test", stored() === J(S), dk(stored(), J(S)));
    before = J(S); const pre = stored();
    A.resetAll(); await sleep(50); tapA("closeSheet"); await sleep(100);
    ok("cancelling Reset everything changes nothing", J(S) === before && stored() === pre, dk(S, before) + " // " + dk(stored(), before));
    A.resetAll(); await sleep(50);
    ok("Reset everything still asks for confirmation", sheetKind === "confirm" && /Reset everything/.test(sheetText()));
    go("home"); tapA("cfYes"); await sleep(300);
    const fields = ["hist", "ver", "cols", "rej", "recent", "inv", "buyCount", "equip", "aisleOrder", "offline", "prefs", "books", "invTx"];
    ok("after a reset every schema field is initialised", fields.every(k => S[k] != null) && S.schema === SCHEMA && S.cols.length === 8, fields.filter(k => S[k] == null).join(","));
    ok("after a reset Home renders at once", (() => { try { return V.home().length > 200 && document.getElementById("view").textContent.trim().length > 50; } catch (e) { return false; } })());
    const broken = TABS.filter(([k]) => { try { go(k); return !(document.getElementById("view").textContent.trim().length > 20); } catch (e) { return true; } }).map(t => t[0]);
    ok("after a reset every primary screen opens", !broken.length, broken.join(","));
    let soonOk = true; try { soonItems(); A.lUse(); closeSheet(); } catch (e) { soonOk = false; }
    ok("after a reset Pantry tools work", soonOk);
    S.fav.push(B[0]); S.pantry.push("leeks"); S.inv.leeks = { exp: todayIso() }; save();
    ok("after a reset new personal information saves", JSON.parse(localStorage.getItem(KEY)).fav.includes(B[0]) && soonItems().some(x => x.k === "leeks"));
    ok("the reset state reloads the same (nothing is lost or re-defaulted)", J(load()) === J(S));
    const keep = localStorage.getItem(KEY); localStorage.removeItem(KEY); const genuine = load(); localStorage.setItem(KEY, keep);
    const fi = freshInstall();
    ok("reset uses the same fields as a genuine fresh installation", Object.keys(genuine).every(k => k in fi), Object.keys(genuine).filter(k => !(k in fi)).join(","));
    go("home");

    /* 10. automatic updates (v5.24) */
    const ctrl = navigator.serviceWorker && navigator.serviceWorker.controller;
    const v = await swVersion(ctrl), served = ((await (await fetch("sw.js", { cache: "no-store" })).text()).match(/VERSION="([^"]+)"/) || [])[1];
    ok("the running build is read from the worker that controls the page", v && v === served, v + " / " + served);
    /* v5.24: updates install themselves; Settings keeps only a quiet version line and the release history */
    closeSheet(); settings(); await sleep(300);
    const vb = document.querySelector("#sheetIn .verbox");
    ok("Settings has no manual update controls, only the version line", !!vb && !vb.querySelector('[data-a="appUpdate"]') && !vb.querySelector('[data-a="relHist"]') && /updates install automatically/.test(vb.textContent), vb && vb.textContent);
    /* v5.24.1: What's New — Update History, from the same RELEASE_NOTES as the popup */
    {
      const seenH = S.seenRelease; S.seenRelease = RELEASE;
      const uh = document.querySelector("#sheetIn #uhist"), rs = uh ? [...uh.querySelectorAll("details.uh-r")] : [];
      const want = RELEASE_NOTES.filter(n => DISC.vcmp(n.v, RELEASE) <= 0).length;
      const vers = rs.map(d => (d.querySelector(".uh-l1 b").textContent.match(/Version (\S+)/) || [])[1]);
      ok("Settings shows What's New — Update History with every release announcement", !!uh && /What's New — Update History/.test(uh.textContent) && rs.length === want && want >= 40, rs.length + " of " + want);
      ok("the history is newest first", vers.every((v, i) => i === 0 || DISC.vcmp(vers[i - 1], v) > 0) && DISC.vcmp(vers[0], RELEASE) === 0, vers.slice(0, 4).join(", "));
      ok("only the newest release has the Latest Update badge and starts open", uh.querySelectorAll(".uh-badge").length === 1 && !!rs[0].querySelector(".uh-badge") && /Latest Update/.test(rs[0].textContent) && rs[0].open && rs.slice(1).every(d => !d.open));
      ok("each release shows its date, version and summary", rs.every(d => /Version \S+/.test(d.textContent) && /20\d\d/.test(d.querySelector(".uh-d").textContent) && d.querySelector(".uh-t") && d.querySelector(".wn-it")));
      const r524 = rs[vers.indexOf("5.24.0")];
      ok("the complete v5.24.0 announcement is in the history, dated December 7, 2026", !!r524 && RELEASE_NOTES.find(n => n.v === "5.24.0").date === "2026-12-07" && r524.querySelectorAll(".wn-it").length >= 12 && /TikTok/.test(r524.textContent) && /Holidays/.test(r524.textContent), r524 && r524.querySelector(".uh-d").textContent);
      const s1 = rs[1].querySelector("summary"); s1.click(); const opened = rs[1].open; s1.click();
      ok("a release opens and closes when tapped", opened === true && rs[1].open === false);
      ok("reading the history never changes what was seen or brings back the popup", S.seenRelease === RELEASE && !document.getElementById("wnW") && DISC.notesSince(RELEASE).length === 0);
      ok("the popup only ever announces releases made for it, never the older history", DISC.notesSince("0").every(n => n.popup !== false) && DISC.notesSince("0").length < RELEASE_NOTES.length && DISC.notesSince("v5.23.0").every(n => DISC.vcmp(n.v, "5.24.0") >= 0));
      const swTxt = await (await fetch("sw.js", { cache: "no-store" })).text();
      ok("the release notes are stored for offline use", /"releasenotes\.js\?v=\d+":"[0-9a-f]{64}"/.test(swTxt));
      /* v5.25.0 "New Since Your Last Visit": per-device record, one consolidated popup, Got it / Remind me later */
      { const K = DISC.WN_ACK_KEY, keepRec = localStorage.getItem(K), setBase = v => localStorage.setItem(K, JSON.stringify({ base: v, ids: [] }));
        const g = document.getElementById("gate"), gd = g ? g.style.display : ""; if (g) g.style.display = "none";
        closeSheet(); if (typeof ck !== "undefined") ck = null; { const w = document.getElementById("wnW"); if (w) w.remove(); }
        setBase("v5.23.0"); const P = DISC.wnPending();
        ok("a device away since v5.23.0 gets one summary in New Additions / New Features / Bug Fixes & Improvements", P.length > 15 && ["add", "feat", "fix"].every(k => P.some(c => c.sec === k)), P.length);
        ok("changes to the same feature appear once, as the newest description", P.filter(c => /animation|Enchanted Rose/i.test(c.t)).length === 1 && P.some(c => c.t === "The Enchanted Rose, now 3.5 seconds") && !P.some(c => c.t === "The Enchanted Rose") && P.filter(c => /TikTok/.test(c.t)).length === 1, P.filter(c => /animation|Rose|TikTok/.test(c.t)).map(c => c.t).join(" | "));
        ok("nothing newer than the installed release is announced", P.every(c => DISC.vcmp(c.v, RELEASE) <= 0));
        setBase("v5.24.2"); const P2 = DISC.wnPending();
        ok("a device that acknowledged v5.24.2 sees only what came after", P2.length > 0 && P2.every(c => DISC.vcmp(c.v, "5.24.2") > 0), P2.map(c => c.v + " " + c.t).join(" | "));
        sessionStorage.removeItem(DISC.WN_LATER); DISC.wnMaybe(); const w = document.getElementById("wnW");
        ok("the popup is titled New Since Your Last Visit, shows its date range and the two buttons", !!w && /New Since Your Last Visit/.test(w.textContent) && !!w.querySelector(".wn-range") && !!w.querySelector('[data-a="wnAck"]') && !!w.querySelector('[data-a="wnLater"]'));
        DISC.wnLater(); const again = (DISC.wnMaybe(), !!document.getElementById("wnW"));
        ok("Remind me later keeps it for the next session without acknowledging anything", !again && JSON.parse(localStorage.getItem(K)).base === "v5.24.2" && DISC.wnPending().length === P2.length);
        sessionStorage.removeItem(DISC.WN_LATER); DISC.wnMaybe(); const back = !!document.getElementById("wnW"); DISC.wnAck();
        ok("the next session shows it again; Got it acknowledges exactly those changes on this device", back && DISC.wnPending().length === 0 && DISC.vcmp(JSON.parse(localStorage.getItem(K)).base, RELEASE) === 0 && (sessionStorage.removeItem(DISC.WN_LATER), DISC.wnMaybe(), !document.getElementById("wnW")));
        ok("opening the app never marks anything as read", (setBase("v5.24.2"), DISC.wnMaybe(), DISC.wnLater(), JSON.parse(localStorage.getItem(K)).base === "v5.24.2"));
        ok("the acknowledgement is not part of backups or shared data", !JSON.stringify(S).includes("wnack") && K !== KEY);
        try { if (typeof cleanImport === "function") { setBase("v5.25.0"); const n = cleanImport(JSON.stringify(Object.assign({}, S, { seenRelease: "v5.0" }))); ok("restoring an old backup never brings announcements back on this device", JSON.parse(localStorage.getItem(K)).base === "v5.25.0" && !!n); } } catch (e) { ok("restoring an old backup never brings announcements back on this device", false, e.message); }
        if (keepRec != null) localStorage.setItem(K, keepRec); else localStorage.removeItem(K);
        { const w2 = document.getElementById("wnW"); if (w2) w2.remove(); } if (g) g.style.display = gd; }
      S.seenRelease = seenH;
    }
    /* v5.24.1: the new desserts file under their source's dish type */
    {
      const N = RECIPES.filter(r => typeof LIB3_GROUP !== "undefined" && LIB3_GROUP[r.id]);
      const T = { cookies: "Cookies", cakes: "Cakes", "brownies-bars": "Brownies & bars", "pies-tarts": "Pies & tarts", cheesecakes: "Cheesecakes", pastries: "Pastries" };
      const bad = N.filter(r => !DISC.hasTag(r, "desserts") || (T[LIB3_GROUP[r.id]] && DISC.subOf(r) !== T[LIB3_GROUP[r.id]]));
      ok("every new dessert is a dessert and shows its source's dish type (90 cookies)", N.length === 218 && !bad.length && N.filter(r => LIB3_GROUP[r.id] === "cookies" && DISC.subOf(r) === "Cookies").length === 90, bad.slice(0, 3).map(r => r.n + " -> " + DISC.subOf(r)).join("; "));
    }
    /* v5.24.1: one Favorites heart everywhere, from S.fav */
    {
      const fav0 = S.fav.slice(); closeSheet();
      /* any recipe with a heart on Home today (the holiday strip rotates daily) */
      S.fav = []; save(); go("home"); await sleep(400);
      const h0 = [...document.querySelectorAll('#view [data-a="fav"][data-id]')].find(e => e.getClientRects().length);
      const pb = R_(+(h0 ? h0.dataset.id : 3006)); S.fav = [pb.id]; save(); render(true); await sleep(300);
      const audit = () => [...document.querySelectorAll('[data-a="fav"][data-id],[data-a="dFav"][data-id]')].filter(e => e.getClientRects().length).filter(e => { const on = isFav(+e.dataset.id), i = e.querySelector(".ico"); return !i || (getComputedStyle(i).fill !== "none") !== on || e.classList.contains("fav-on") !== on || /[♥♡]/.test(e.textContent); });
      const hs = [...document.querySelectorAll(`[data-a="fav"][data-id="${pb.id}"]`)];
      ok("a saved recipe shows a solid red heart on Home and unsaved ones an outline", hs.length >= 1 && hs.every(e => e.classList.contains("fav-on")) && !audit().length, hs.length + " / bad " + audit().length);
      openDetail(pb.id); await sleep(300);
      ok("the recipe page heart matches Favorites", !audit().length);
      A.fav({ dataset: { id: String(pb.id) } }); await sleep(50);
      ok("removing a favorite updates every heart for that recipe at once (recipe page and Home behind it)", !isFav(pb.id) && [...document.querySelectorAll(`[data-a="fav"][data-id="${pb.id}"]`)].every(e => !e.classList.contains("fav-on")) && !audit().length);
      closeSheet(); A.gSearch(); await sleep(200); { const i = document.getElementById("gq"); i.value = pb.n; i.dispatchEvent(new Event("input", { bubbles: true })); } await sleep(500);
      const sh = document.querySelector(`.dt-h[data-id="${pb.id}"]`); if (sh) sh.click(); await sleep(50);
      ok("saving from search results updates the result and Home together", !!sh && isFav(pb.id) && !audit().length && [...document.querySelectorAll(`[data-a="fav"][data-id="${pb.id}"]`)].every(e => e.classList.contains("fav-on")));
      ok("the saved state is stored in the one Favorites list", JSON.parse(localStorage.getItem(KEY)).fav.includes(pb.id));
      closeSheet(); await sleep(4200); render(true); await sleep(100);
      ok("redrawing a screen never plays the save animation (only taps do)", !document.querySelector(".fav-pop, .fav-unpop") && !(document.querySelector(".fxl") && document.querySelector(".fxl").children.length));
      /* v5.24.2: photo hearts are whole (never clipped by a rounded photo) and 44 x 44 to tap */
      { go("home"); await sleep(300); const bad = []; let n = 0;
        document.querySelectorAll(".hrt[data-id], .thrt[data-id]").forEach(b => { if (!b.getClientRects().length) return; n++; const br = b.getBoundingClientRect(), c = (b.querySelector(".fh") || b).getBoundingClientRect();
          if (Math.round(br.width) < 44 || Math.round(br.height) < 44) bad.push("target " + Math.round(br.width));
          for (let a = b.parentElement; a && a !== document.body; a = a.parentElement) { const cs = getComputedStyle(a); if (cs.overflowX === "visible" && cs.overflowY === "visible") continue; const r = a.getBoundingClientRect(), H = /auto|scroll/.test(cs.overflowX), V = /auto|scroll/.test(cs.overflowY); if ((!H && (c.left < r.left - .5 || c.right > r.right + .5)) || (!V && (c.top < r.top - .5 || c.bottom > r.bottom + .5))) { bad.push("clipped by " + (a.className || a.tagName)); break; } } });
        ok("every photo heart on Home (Christmas strip, Recommended for you) is whole and 44 x 44 to tap", n >= 4 && !bad.length && !!document.querySelector(".card.rec .thrt[data-id]"), n + " hearts; " + bad.slice(0, 3).join("; ")); }
      /* v5.24.2: the Favorites tab heart follows the collection on every screen */
      { const tabF = () => document.querySelector('#tabs [data-t="favorites"]');
        S.fav = []; save(); go("home"); await sleep(150); const empty = !tabF().classList.contains("fav-has") && getComputedStyle(tabF().querySelector(".i .ico")).fill === "none";
        S.fav = [3006]; save(); go("pantry"); await sleep(150); const red = tabF().classList.contains("fav-has") && getComputedStyle(tabF().querySelector(".i .ico")).fill !== "none" && !tabF().classList.contains("on");
        A.fav({ dataset: { id: "3006" } }); await sleep(100); const back = !tabF().classList.contains("fav-has");
        ok("the Favorites tab heart is solid red whenever Favorites holds a recipe (on any screen) and an outline when it is empty", empty && red && back, [empty, red, back].join(" ")); await sleep(4200); }
      S.fav = fav0; save(); render(true);
    }
    closeSheet();
    /* never reloads into a new version while cooking, typing or with a form open */
    const realCk = ck; ck = { id: RECIPES[0].id, i: 0, s: 2, got: {}, done: {} };
    ok("an update never takes over during Cook mode", DISC.busy() === "cooking");
    ck = realCk;
    DISC.UPD.pending = true; const was = location.href; ck = { id: RECIPES[0].id, i: 0, s: 2, got: {}, done: {} }; DISC.applyUpdate("test"); ck = realCk;
    ok("a pending update waits instead of reloading while busy", DISC.UPD.pending === true && location.href === was);
    DISC.UPD.pending = false;
    const swText = await (await fetch("sw.js", { cache: "no-store" })).text();
    ok("the service worker verifies every downloaded file before switching versions", /const HASH=\{"index\.html":"[0-9a-f]{64}"/.test(swText) && /checksum/.test(swText) && /if\(!had\)await caches\.delete\(SHELL\)/.test(swText));
  } catch (e) { ok("tests ran to the end", false, e && e.stack || e); }
  finally { if (ORIG != null) localStorage.setItem(KEY, ORIG); else localStorage.removeItem(KEY); S = load(); syncMine(); try { closeSheet(); render(); } catch (e) {} }
  const pass = out.filter(x => x.pass).length;
  window.__safetest = { pass, fail: out.length - pass, total: out.length, ms: Math.round(performance.now() - t0), results: out };
  const box = document.createElement("div");
  box.style.cssText = "position:fixed;inset:0;z-index:99999;background:#fff;color:#222;overflow:auto;padding:16px;font:13px -apple-system,system-ui";
  box.innerHTML = `<h2>v5.11.1 safety tests: ${pass}/${out.length}</h2>` + out.map(x => `<div style="color:${x.pass ? "#1a7f37" : "#c00"}">${x.pass ? "✓" : "✗"} ${esc(x.name)} <span style="color:#888">${esc(x.info)}</span></div>`).join("") + `<p><a href="./?testenv=1">Close</a></p>`;
  document.body.appendChild(box);
})();
