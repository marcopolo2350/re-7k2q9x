/* v5.25.0 permanent checks: TikTok links, the Recipes tab, English / العربية (coverage, accuracy of every translated
   number, temperature and unit, right-to-left, search, personal data unchanged by switching, backups).
   Run with ?testenv=1&selftest=v525. Results: window.__v525test. Uses only the test copy of the data. */
(async function () {
  if (!TESTENV) { alert("These tests only run with ?testenv=1"); return; }
  const out = [], t0 = performance.now();
  const ok = (name, pass, info) => out.push({ name, pass: !!pass, info: info == null ? "" : String(info).slice(0, 600) });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const ORIG = localStorage.getItem(KEY), LANG0 = LANG.cur();
  const tmpl = document.createElement("template");
  const parse = h => { tmpl.innerHTML = h; return tmpl.content; };
  try {
    { const g = document.getElementById("gate"); if (g) g.remove(); const w = document.getElementById("wnW"); if (w) w.remove(); }
    if (LANG.cur() !== "en") await LANG.set("en");
    /* ---------- v5.28.3 permanent checks: half-star ratings, and leftovers against a real plan and grocery list ---------- */
    { const keep = JSON.stringify([S.rating, S.plan, S.basket, S.gmode, S.week, S.checked]);
      const ids = RECIPES.slice(40, 50).map(r => r.id); S.rating = {}; ids.forEach((id, i) => S.rating[id] = i + 1);
      const cls = v => [1, 2, 3, 4, 5].map(n => { const c = starCls(v, n); return c === " on" ? "1" : c === " half" ? "h" : "0"; }).join("");
      const all = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(cls).join(" ");
      ok("every 1-10 rating maps to exact stars with halves (7 = three and a half)", all === "h0000 10000 1h000 11000 11h00 11100 111h0 11110 1111h 11111", all);
      openDetail(ids[6]); await sleep(400);
      const row = () => [...document.querySelectorAll("#sheetIn .rating.r5 button")], shown = () => row().map(b => b.classList.contains("on") ? "1" : b.classList.contains("half") ? "h" : "0").join("");
      ok("the recipe page shows a saved 7 as 3.5 stars and leaves it stored as 7", shown() === "111h0" && S.rating[ids[6]] === 7, shown() + " stored " + S.rating[ids[6]]);
      row()[3].click(); await sleep(300); const t1 = S.rating[ids[6]]; row()[3].click(); await sleep(300); const t2 = S.rating[ids[6]];
      ok("tapping a star sets a whole star, tapping it again clears it, other ratings are untouched", t1 === 8 && t2 === undefined && ids.filter((x, i) => i !== 6).every((id, i) => S.rating[id] === (i < 6 ? i + 1 : i + 2)), t1 + " then " + t2);
      closeSheet();
      const meas = r => r.i.filter(g => !SKIP.has(g.item) && g.q != null).map(g => g.item); let X, Y, sh;
      find: for (const a of RECIPES.slice(100, 600)) { const ma = new Set(meas(a)); if (ma.size < 5) continue; for (const b of RECIPES.slice(600, 1200)) { const mb = meas(b), c = mb.filter(k => ma.has(k)); if (c.length && mb.length - c.length >= 2 && ma.size - c.length >= 2) { X = a; Y = b; sh = c; break find; } } }
      const snap = () => { const o = {}; grocery().forEach(e => o[e.key] = [e.v, e.w, e.g, e.m].map(n => +n.toFixed(3)).join("|") + JSON.stringify(e.o)); return o; }, J = JSON.stringify;
      const tot = o => k => { const p = (o[k] || "0|0|0|0{}").split("{")[0].split("|").map(Number); return p; };
      S.week = iso(curMon()); const [d1, d2] = weekDates(S.week); S.gmode = "week"; S.basket = {}; S.checked = {};
      const fx = { uid: "x1", id: X.id, s: X.s, m: "D" }, fy = { uid: "y1", id: Y.id, s: Y.s, m: "D" }, lo = { uid: "l1", id: X.id, s: X.s, m: "L", lo: 1 };
      S.plan = { [d1]: [fx], [d2]: [fy] }; const base = snap();
      S.plan = { [d1]: [fx], [d2]: [fy, lo] }; const withLo = snap();
      ok("planning leftovers for lunch adds nothing to a populated grocery list", Object.keys(base).length >= 8 && J(base) === J(withLo), Object.keys(base).length + " items, " + X.n + " + " + Y.n);
      S.plan = { [d1]: [fx], [d2]: [fy, { ...lo, lo: 0 }] }; const fresh = snap(); const xk = meas(X).find(k => !sh.includes(k));
      ok("the same lunch cooked fresh does add to the list (control)", J(fresh) !== J(withLo) && fresh[xk] !== withLo[xk], xk + ": " + withLo[xk] + " -> " + fresh[xk]);
      S.plan = { [d1]: [fx] }; const xo = snap(); S.plan = { [d2]: [fy] }; const yo = snap();
      const sum = tot(xo)(sh[0]).map((n, i) => +(n + tot(yo)(sh[0])[i]).toFixed(3)), got = tot(withLo)(sh[0]);
      ok("an ingredient shared with another fresh meal keeps the full amount both need", J(sum) === J(got), sh[0] + ": " + J(got) + " = " + J(tot(xo)(sh[0])) + " + " + J(tot(yo)(sh[0])));
      S.plan = { [d2]: [lo, fy] }; const loY = snap();
      ok("leftovers alone are not shopped for, and the other meal's ingredients all stay", J(loY) === J(yo) && !!loY[sh[0]], Object.keys(loY).length + " items");
      S.gmode = "all"; S.basket = { [X.id]: X.s }; S.plan = { [d2]: [fy] }; const b1 = snap(); S.plan = { [d2]: [fy, lo] }; const b2 = snap();
      ok("a recipe ticked for shopping stays on the list when its leftovers are also planned", J(b1) === J(b2) && !!b2[xk], xk + ": " + b2[xk]);
      [S.rating, S.plan, S.basket, S.gmode, S.week, S.checked] = JSON.parse(keep); }

    /* ---------- TikTok ---------- */
    const all = RECIPES.slice();
    let noLink = [], badHref = [], folded = 0, old = 0;
    for (const r of all) {
      det = { id: r.id, s: r.s, tk: false }; const c = parse(dDetail()); const a = c.querySelector('a.tt[data-a="tiktok"]');
      if (!a) { noLink.push(r.id); continue; }
      if (a.closest(".rd-more")) folded++;
      if (c.querySelector('button.tt[data-a="tiktok"]')) old++;
      const h = a.getAttribute("href") || "";
      if (!(a.getAttribute("target") === "_blank" && /noopener/.test(a.getAttribute("rel") || "") && (/^https:\/\/www\.tiktok\.com\/discover\/[^\s/?#]+$/.test(h) || validTk(h)))) badHref.push(r.id + " " + h);
    }
    ok("every recipe page has a TikTok link (an ordinary link that opens separately)", !noLink.length && !old, all.length + " recipes; without: " + noLink.slice(0, 5));
    ok("the TikTok link is never folded into More options", folded === 0, folded);
    ok("every TikTok address is a real TikTok discover / video address", !badHref.length, badHref.slice(0, 4).join(" | "));
    const slugs = [["Crème Brûlée", "creme-brulee"], ["Barazek (Syrian Sesame Cookies)", null], ["كشري مصري", "كشري-مصري"], ["Mac & Cheese!!", "mac-cheese"]];
    ok("dish names become clean TikTok addresses (accents, symbols, Arabic)", slugs.every(([q, s]) => s == null || V525.TK.slug(q) === s), slugs.map(([q]) => V525.TK.slug(q)).join(" | "));
    ok("no private TikTok app addresses are used any more", !/snssdk|intent:\/\//.test(dDetail()) && typeof tiktokOpen === "function" && !/snssdk/.test(String(tiktokOpen)), "");
    { BL = RECIPES.slice(); const p = bwPages(0, BL.length); const pages = p.rec.join(""); const n = (pages.match(/<a class="tt[^"]*" href="https:\/\/www\.tiktok\.com\//g) || []).length; ok("every recipe page in the book has a TikTok link", n === RECIPES.length, n + " / " + RECIPES.length); }
    { const r = RECIPES[0]; S.tk[r.id] = "https://www.tiktok.com/@x/video/7123456789012345678"; det = { id: r.id, s: r.s, tk: false }; const c = parse(dDetail()); const a = c.querySelector('a.tt[data-a="tiktok"]'), alt = c.querySelector(".tt-alts a.tt-alt"); ok("a saved video: Watch on TikTok, with the dish search always offered under it", a && a.getAttribute("href") === S.tk[r.id] && /Watch on TikTok/.test(a.textContent) && alt && /\/discover\//.test(alt.getAttribute("href")), a && a.outerHTML.slice(0, 120)); delete S.tk[r.id]; }

    /* ---------- Recipes tab ---------- */
    ok("the Recipes tab sits after Home and before Cookbook", TABS[0][0] === "home" && TABS[1][0] === "recipes" && TABS[2][0] === "cookbook", TABS.map(t => t[0]).join(","));
    go("recipes"); await sleep(200);
    ok("the Recipes tab shows the whole library with an accurate count", +($(".rs-count").textContent.match(/(\d+) recipes/) || [])[1] === RECIPES.length && document.querySelectorAll("#rsList > *").length === 30 && !!$("#rsMore"), $(".rs-count").textContent);
    ok("the Cookbook is still its own screen with its own book", typeof V.cookbook === "function" && /openBook/.test(V.cookbook()), "");
    { const RS = V525.RS(); const k = JSON.stringify(RS); RS.q = ""; RS.f.nu = true; RS.sort = "new"; const L = V525.rsCompute().L; ok("Recently added lists exactly the recipes marked new", L.length === RECIPES.filter(r => r.isNew).length && L.every(r => r.isNew), L.length); Object.assign(RS, JSON.parse(k)); }
    { const RS = V525.RS(); const k = JSON.stringify(RS); RS.q = "chicken"; RS.f = Object.assign(RS.f, { cu: "", time: 0, course: "", nu: false }); RS.sort = "alpha"; const L = V525.rsCompute().L; ok("search + A to Z sort", L.length > 50 && L.every((r, i) => !i || L[i - 1].n.localeCompare(r.n) <= 0), L.length); Object.assign(RS, JSON.parse(k)); }
    { const RS = V525.RS(); const k = JSON.stringify(RS); RS.q = ""; RS.sort = "pantry"; const L = V525.rsCompute().L.slice(0, 200); const b = L.map(r => DISC && typeof pstat === "function" ? pstat(r).buy : 0); ok("best pantry match sort", b.every((x, i) => !i || b[i - 1] <= x), b.slice(0, 8).join(",")); Object.assign(RS, JSON.parse(k)); }

    /* ---------- language: data never changes ---------- */
    const before = localStorage.getItem(KEY);
    const okAr = await LANG.set("ar");
    ok("Arabic loads from the bundled files", okAr !== false && LANG.cur() === "ar" && LANG.ready(), JSON.stringify(LANG.stats()));
    ok("the page turns right to left", document.documentElement.dir === "rtl" && document.documentElement.lang === "ar", document.documentElement.dir);
    await LANG.set("en");
    ok("switching language never changes saved data (Favorites, pantry, lists, plans, bookmarks, history)", localStorage.getItem(KEY) === before, "");
    await LANG.set("ar");

    /* ---------- coverage of the whole library ---------- */
    const C = LANG.content, missing = {}, numBad = [], tempBad = [];
    const NUM = /\d+(?:\.\d+)?(?:\s+\d+\/\d+)?|\d+\/\d+|[½⅓⅔¼¾⅛⅜⅝⅞]/g, nums = s => (String(s).match(NUM) || []).map(x => x.replace(/\s+/g, " ")).sort().join("|");
    const TEN = /°\s*([FC])\b|\bdegrees?\s+(F|C)(?:ahrenheit|elsius)?\b/gi, /* the same rule every translation batch passed */ TAR = /°\s*([FC])/g, temps = (s, rx) => [...String(s).matchAll(rx)].map(m => (m[1] || m[2]).toUpperCase()).sort().join("");
    const need = (kind, en) => { en = String(en || "").trim(); if (en.length < 2 || !/[A-Za-z]/.test(en) || /^https?:\/\/\S+$/.test(en)) return; /* web addresses stay as they are */ const a = C(en); if (!a) { (missing[kind] = missing[kind] || []).push(en.slice(0, 60)); return; } if (nums(en) !== nums(a)) numBad.push(en.slice(0, 50) + " → " + a.slice(0, 50)); if (temps(en, TEN) !== temps(a, TAR)) tempBad.push(en.slice(0, 50)); };
    const lib = RECIPES.filter(r => !r.mine);
    for (const r of lib) {
      need("names", r.n); need("descriptions", r.d); need("good for", r.gf);
      (r.i || []).forEach(g => { need("ingredients", g.item); need("ingredient notes", g.note); });
      (r.st || []).forEach(s => need("directions", s));
      if (r.cf) { Object.values(r.cf.w || {}).forEach(s => need("why it matters", s)); Object.values(r.cf.sub || {}).forEach(s => { need("substitutions", s.x); need("substitutions", s.d); }); (r.cf.tips || []).forEach(t => need("pro tips", t.t)); }
      const walk = (o, kind) => { if (o == null) return; if (typeof o === "string") return need(kind, o); if (Array.isArray(o)) return o.forEach(x => walk(x, kind)); if (typeof o === "object") for (const k in o) if (!["lv", "rl", "k", "s", "ok", "keys"].includes(k)) walk(o[k], kind); };
      if (typeof GUIDE !== "undefined") walk(GUIDE[r.id], "food safety & storage"); if (typeof VARS !== "undefined") walk(VARS[r.id], "variations"); if (typeof RISK !== "undefined") walk(RISK[r.id], "allergen & risk notes");
    }
    const mk = Object.entries(missing).map(([k, v]) => k + ": " + v.length + " (e.g. " + v.slice(0, 2).join(" / ") + ")");
    ok("all " + lib.length + " library recipes are fully translated (names, ingredients, directions, tips, substitutions, food safety, variations)", !mk.length, mk.join(" | "));
    ok("every translated number is exactly the English number", !numBad.length, numBad.length + " " + numBad.slice(0, 3).join(" || "));
    ok("every translated temperature keeps °F / °C", !tempBad.length, tempBad.length + " " + tempBad.slice(0, 3).join(" || "));

    /* ---------- both languages describe the same recipe: the full bilingual audit (tools/parity.js) ---------- */
    await new Promise(res => { const sc = document.createElement("script"); sc.src = "tools/parity.js?" + Date.now(); sc.onload = res; sc.onerror = res; document.head.appendChild(sc); });
    if (window.__PARITY) {
      const P = __PARITY();
      ok("bilingual audit: every recipe text of all " + P.recipes + " recipes is translated (" + P.texts + " texts)", P.missingCount === 0, JSON.stringify(P.missing.slice(0, 3)));
      ok("bilingual audit: every number and fraction in every translation equals the English", P.numBadCount === 0, JSON.stringify(P.numBad.slice(0, 3)));
      ok("bilingual audit: every temperature keeps its °F / °C", P.tempBadCount === 0, JSON.stringify(P.tempBad.slice(0, 3)));
      ok("bilingual audit: all " + P.ingLines + " ingredient lines carry the same amounts in Arabic, with no English left", P.ingBadCount === 0, JSON.stringify(P.ingBad.slice(0, 3)));
      ok("bilingual audit: scaled directions (double and half servings, " + P.scaleChecks + " checks) give identical amounts in English and Arabic", P.scaleBadCount === 0 && (P.scaleNoted || 0) <= 30, "noted " + P.scaleNoted + " " + JSON.stringify(P.scaleBad.slice(0, 3)));
    } else ok("bilingual audit ran", false, "tools/parity.js did not load");
    /* the English scaler: "1½ cups" doubles to 3, "1 large egg" to 2, "1 /4 tsp" is not mistaken for 4 tsp */
    { const t = x => (I18NAPP.scaleEn(x, 2).match(/<b class="scq"[^>]*>([^<]*)<\/b>/g) || []).map(h => h.replace(/<[^>]+>/g, "")).join("|");
      ok("English scaling: 1½ cups → 3 cups, 1 large egg → 2 large eggs, 2 more cups → 4 more cups, 1 /4 tsp left alone", t("Add 1½ cups milk.") === "3 cups" && t("Beat in 1 large egg.") === "2 large eggs" && t("Add 2 more cups of broth.") === "4 more cups" && t("Add 1 /4 tsp salt.") === "", [t("Add 1½ cups milk."), t("Beat in 1 large egg."), t("Add 2 more cups of broth."), t("Add 1 /4 tsp salt.")].join(" / ")); }
    /* amounts that look wrong in a source are shown with a warning, never changed */
    { const A = AMOUNTCHECK.all(); const g = A.find(x => x.issues.some(i => i.kind === "garbled"));
      ok("garbled source amounts are found (" + A.length + " recipes), e.g. “" + (g ? g.issues[0].text : "") + "”", A.length > 0 && !!g, A.map(x => x.id).join(","));
      if (g) { await LANG.set("en"); openDetail(g.id); await sleep(400); const w1 = document.querySelector("#sheetIn .amt-warn"); const en1 = w1 && w1.textContent; closeSheet(); await LANG.set("ar"); openDetail(g.id); await sleep(500); const w2 = document.querySelector("#sheetIn .amt-warn"); const ar1 = w2 && w2.textContent; closeSheet();
        ok("the recipe page shows the warning in English and in Arabic, with the amount exactly as published", !!en1 && /Check before cooking/.test(en1) && en1.includes(g.issues[0].text) && !!ar1 && /راجع قبل الطبخ/.test(ar1) && ar1.includes(g.issues[0].text), (en1 || "").slice(0, 80) + " / " + (ar1 || "").slice(0, 80)); } }
    /* TikTok: a copyable search phrase under every link */
    { det = { id: RECIPES[0].id, s: RECIPES[0].s, tk: false }; const c = parse(dDetail()); const b = c.querySelector('[data-a="tkCopy"]'); ok("every TikTok link has a copyable search phrase as a fallback", !!b && (b.dataset.q || "").length > 3, b && b.dataset.q); }

    /* ---------- the recipe page in Arabic ---------- */
    const pick = [RECIPES.find(r => r.cu === "Egyptian" && /basbousa/i.test(r.n)) || RECIPES.find(r => r.cu === "Egyptian"), RECIPES.find(r => r.isNew), RECIPES[0]].filter(Boolean);
    for (const r of pick) {
      openDetail(r.id); await sleep(400);
      const body = document.getElementById("sheetIn");
      const left = [...body.querySelectorAll(".d-t,.d-desc,.ings li .q,.steps li,.tipbox p")].map(e => e.textContent).filter(t => /[A-Za-z]{3,}/.test(t.replace(/°\s*[FC]|\([^)]*\)/g, "")));
      ok("Arabic recipe page has no English left: " + r.n, !left.length, left.slice(0, 3).join(" | "));
      /* each ingredient line keeps the exact amount */
      const en = r.i.map(g => ingText(g, 1)), arL = [...body.querySelectorAll(".ings li .q")].map(e => e.textContent.replace(/[⁦-⁩]/g, ""));
      const amt = s => (s.match(/^[\d½⅓⅔¼¾⅛\s./-]+/) || [""])[0].trim();
      ok("Arabic ingredient amounts equal the English amounts: " + r.n, en.length === arL.length && en.every((e, k) => amt(e) === amt(arL[k])), en.map(amt).join(",") + " / " + arL.map(amt).join(","));
      /* servings scaling still scales (Arabic units) */
      det.s = r.s * 2; rerSheet(); await sleep(200);
      const sc = body.querySelectorAll(".steps .scq").length, scEn = (() => { return r.st.map(x => x.match(/\d+\s*(cups?|tablespoons?|tbsps?|teaspoons?|tsps?|ounces?|oz|pounds?|lbs?|grams?|g|kg|ml|lit(?:er|re)s?|l|cloves?|cans?|sticks?|eggs?)\b/gi) || []).flat(); })().length;
      ok("doubling servings scales exactly the same amounts in Arabic as in English: " + r.n, sc === scEn, sc + " / " + scEn);
      det.s = r.s; closeSheet();
    }
    /* ---------- interface coverage on the main screens ---------- */
    const NAMES = /Rose['’]s EATS|ROSE['’]S EATS|THE NEXT ONE|TikTok|Safari|Instant Pot|TheMealDB|themealdb\.com|USDA|FoodData Central|SR Legacy|KochWiki|Wikibooks|Wikimedia Commons|Openverse|Flickr|Pexels|CC BY(-SA)?( [\d.]+)?|iPhone|iPad|[\w-]*\.json|PDF/g;
    const allowed = s => (s = s.replace(NAMES, " "), !/[A-Za-z]{3,}/.test(s)) || /^(Rose's EATS|ROSE'S EATS|THE NEXT ONE|TikTok|CC BY(-SA)? [\d.]+|Wikibooks|KochWiki|TheMealDB|Openverse|Flickr|Wikimedia Commons|iPhone|iPad|PDF|OK)$/i.test(s.trim()) || /^[\d\s.,:%°FC×x+\-–/()·]+$/.test(s.trim());
    const engOn = () => { const L = []; const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) { const p = n.parentElement; if (!p || p.closest("script,style,textarea,[data-noi18n],.brand,.pcred,a[href^='http']")) continue; const t = n.nodeValue.trim(); const t2 = t.replace(/\([^()]*\)/g, ' '); /* an original dish name in brackets is allowed */ if (!/[A-Za-z]{3,}/.test(t2) || allowed(t2)) continue; const b = p.getBoundingClientRect(); if (!b.width || !b.height) continue; L.push(t.slice(0, 50)); } return [...new Set(L)]; };
    for (const t of TABS.map(x => x[0])) { go(t); await sleep(250); const e = engOn(); ok("Arabic screen has no English text: " + t, !e.length, e.slice(0, 6).join(" | ")); }
    settings(); await sleep(300); { const e = engOn(); ok("Arabic Settings has no English text (apart from the language names)", !e.length, e.slice(0, 6).join(" | ")); } closeSheet();
    { const miss = (RELEASE_NOTES || []).flatMap(n => [n.title, ...(n.items || []).flatMap(i => Array.isArray(i) ? i.slice(1, 3) : [i])]).filter(s => typeof s === "string" && /[A-Za-z]{3}/.test(s)).map(s => s.replace("@NEWCOUNT@", RECIPES.filter(r => r.isNew).length)).filter(s => !/[؀-ۿ]/.test(LANG.trAlways(s))); ok("every What's New and Update History entry has Arabic", !miss.length, miss.length + " " + miss.slice(0, 3).join(" | ")); }
    /* ---------- Arabic search ---------- */
    const sr = q => baseResults(q).list;
    const kosh = sr("كشري"), chick = sr("فراخ"), chick2 = sr("دجاج"), tam = sr("طعميه"), mix = sr("chicken");
    ok("Arabic search finds dishes by Arabic name (كشري)", kosh.some(r => /kosh/i.test(r.n)), kosh.slice(0, 3).map(r => r.n).join(", "));
    ok("Egyptian and standard words find the same dishes (فراخ = دجاج)", chick.length > 30 && chick.length === chick2.length, chick.length + " / " + chick2.length);
    ok("spelling variants are recognised (طعميه / طعمية, ة/ه, ى/ي)", tam.length > 0 && sr("طعمية").length === tam.length, tam.length);
    ok("English search still works with the Arabic interface", mix.length > 100, mix.length);
    /* ---------- personal recipes and notes stay as typed ---------- */
    { const id = 990001; S.mine.push({ id, n: "Chicken soup (mine)", c: "soup", t: 30, s: 4, cz: 8, d: "Grandma's way.", ing: ["1 cup rice"], st: ["Cook the rice."], img: "", tk: "", gf: "" }); syncMine(); S.notes[RECIPES[0].id] = "Extra garlic next time"; openDetail(id); await sleep(400);
      const t = $("#sheetIn .d-t").textContent, st = $("#sheetIn .steps li").textContent; ok("your own recipes are never translated", /Chicken soup \(mine\)/.test(t) && /Cook the rice/.test(st), t + " / " + st);
      closeSheet(); openDetail(RECIPES[0].id); await sleep(300); const ta = $("#sheetIn textarea[data-in=note]"); ok("your notes stay exactly as written", ta && ta.value === "Extra garlic next time", ta && ta.value); closeSheet(); }
    /* ---------- backups in Arabic ---------- */
    { const code = typeof exportCode === "function" ? exportCode() : null; ok("a backup made with the Arabic interface contains no language-specific data", !code || !/[؀-ۿ]/.test(JSON.stringify(S)), ""); }
  } catch (e) { ok("tests ran to the end", false, e && e.stack || e); }
  finally { if (ORIG != null) localStorage.setItem(KEY, ORIG); else localStorage.removeItem(KEY); S = load(); syncMine(); try { await LANG.set(LANG0); } catch (e) {} try { closeSheet(); render(); } catch (e) {} }
  const pass = out.filter(x => x.pass).length;
  window.__v525test = { pass, fail: out.length - pass, total: out.length, ms: Math.round(performance.now() - t0), results: out };
  const box = document.createElement("div"); box.setAttribute("data-noi18n", "");
  box.style.cssText = "position:fixed;inset:0;z-index:99999;background:#fff;color:#222;overflow:auto;padding:16px;font:13px -apple-system,system-ui;direction:ltr;text-align:left";
  box.innerHTML = `<h2>v5.25.0 tests: ${pass}/${out.length}</h2>` + out.map(x => `<div style="color:${x.pass ? "#1a7f37" : "#c00"}">${x.pass ? "✓" : "✗"} ${esc(x.name)} <span style="color:#888">${esc(x.info)}</span></div>`).join("");
  document.body.appendChild(box);
})();
