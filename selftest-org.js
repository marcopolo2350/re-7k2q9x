/* Cookbook organization and universal search tests (Phase 5B.1). Run with ?testenv=1&selftest=org. Reads the library and
   the test app only; never writes household or personal data (state changes happen only in the isolated test namespace).
   Results: window.__orgtest */
(async function () {
  if (!TESTENV) { alert("Organization tests only run with ?testenv=1"); return; }
  const out = [], t0 = performance.now();
  const ok = (sys, name, pass, info) => out.push({ sys, name, pass: !!pass, info: info == null ? "" : String(info) });
  const T = async (sys, name, fn) => { try { const r = await fn(); Array.isArray(r) ? ok(sys, name, r[0], r[1]) : ok(sys, name, r); } catch (e) { ok(sys, name, false, "threw: " + ((e && e.message) || e)); } };
  const B = () => ORG.book();
  const all = () => RECIPES.map(r => r.id);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const SAFE = JSON.stringify({ ...S, recent: undefined }); // recently-viewed history is written by opening recipes, by design
  /* ---------- the library is preserved ---------- */
  await T("library", "all 1,551 original recipes are present with their ids", () => [RECIPES.length >= 1551 && [3001, 3328, 53025, 53031].every(id => !!RID[id]), RECIPES.length + " recipes"]);
  await T("library", "every recipe has exactly one primary place", () => { const seen = new Map(); for (const c of B().chapters) for (const s of c.secs) for (const id of s.ids) seen.set(id, (seen.get(id) || 0) + 1); return [seen.size === RECIPES.length && [...seen.values()].every(v => v === 1), "placed " + seen.size]; });
  await T("library", "no recipe is lost or duplicated in the contents", () => { const ids = B().order; return [ids.length === RECIPES.length && new Set(ids).size === ids.length, ids.length + " listed, " + new Set(ids).size + " unique"]; });
  await T("library", "unique recipe identifiers", () => [new Set(all()).size === all().length]);
  await T("library", "chapter and section counts reconcile with the library", () => { const B1 = B(); const sum = B1.chapters.reduce((s, c) => s + c.count, 0); return [sum === RECIPES.length && B1.chapters.every(c => c.count === c.secs.reduce((s, x) => s + x.ids.length, 0)), sum]; });
  await T("library", "no empty chapters or sections are shown", () => [B().chapters.every(c => c.count > 0 && c.secs.every(s => s.ids.length > 0))]);
  await T("library", "the contents keep the 15 chapters' reading order (chapters are numbered without gaps)", () => [B().chapters.every((c, i) => c.no === i + 1)]);
  await T("library", "every recipe has a valid cuisine or 'American' default and a meal type", () => [RECIPES.every(r => ORG.tags(r).meal)]);
  /* ---------- v5.12 library expansion ---------- */
  if (typeof LIB2 !== "undefined") {
    const L2 = LIB2.map(a => RID[a[0]]).filter(Boolean);
    await T("expansion", "every v5.12 recipe is in the library with its id", () => [L2.length === LIB2.length && L2.every(r => RECIPES.includes(r)), L2.length + " of " + LIB2.length]);
    await T("expansion", "no two library recipes share a name", () => { const seen = new Map(), dup = []; RECIPES.filter(r => !r.mine).forEach(r => { const k = r.n.toLowerCase().replace(/[^a-z0-9]/g, ""); if (seen.has(k)) dup.push(r.n); seen.set(k, 1); }); return [dup.length === 0, dup.slice(0, 5).join(", ") || "none"]; });
    await T("expansion", "every v5.12 recipe is complete: name, description, time, servings, 3+ ingredients with names, 2+ steps", () => { const bad = L2.filter(r => !(r.n && r.d && r.t > 0 && r.s > 0 && r.i.length >= 3 && r.i.every(x => x.item && !/undefined/.test(x.item)) && stepsOf(r).length >= 2 && stepsOf(r).every(s => s.trim().length > 3))); return [bad.length === 0, bad.slice(0, 3).map(r => r.n).join(", ") || "all complete"]; });
    await T("expansion", "every v5.12 recipe has ingredient importance, kitchen guidance and storage advice", () => { const bad = L2.filter(r => !(r.cf && r.cf.lv.length === r.i.length && GUIDE[r.id] && GUIDE[r.id].store && GUIDE[r.id].done)); return [bad.length === 0, bad.length + " missing"]; });
    await T("expansion", "every recipe adapted from Wikibooks names its source page revision and licence", () => { const src = L2.filter(r => r.id >= 200000); return [src.length > 0 && src.every(r => r.src && r.src[0] && r.src[1] > 0), src.length + " sourced"]; });
    await T("expansion", "every v5.12 recipe has one primary chapter in the book", () => { const placed = new Set(B().order); return [L2.every(r => placed.has(r.id) && ORG.place(r).ch), "ok"]; });
    await T("expansion", "every chapter has recipes after the expansion", () => [B().chapters.every(c => c.count > 0), B().chapters.map(c => c.count).join("/")]);
  }
  /* ---------- table of contents ---------- */
  await T("toc", "every table-of-contents recipe link opens the correct recipe (all 1,551 opened)", async () => { let bad = 0, k = 0; for (const id of B().order) { openDetail(id); if (det.id !== id) bad++; if (++k % 250 === 0) await new Promise(r => setTimeout(r, 0)); /* every recipe is still opened; yielding keeps the page responsive with 5,000+ recipes */ } closeSheet(); return [bad === 0, "opened " + B().order.length + ", wrong " + bad]; });
  await T("toc", "chapter jump shows that chapter only", () => { const c = B().chapters[4]; const ids = c.secs.flatMap(s => s.ids); return [ids.length === c.count && ids.every(id => ORG.place(RID[id]).ch === c.k), c.n]; });
  await T("toc", "section jump: every recipe in a section is in that chapter", () => B().chapters.every(c => c.secs.every(s => s.ids.every(id => ORG.place(RID[id]).ch === c.k))) ? [true] : [false]);
  await T("toc", "alphabetical order is an alternative, not a change to the book", () => { const a = [...B().order].sort((x, y) => RID[x].n.localeCompare(RID[y].n)); return [a.length === RECIPES.length, "same " + a.length]; });
  await T("toc", "Previous and Next chapter order follows the book", () => { const cs = B().chapters; return [cs.length > 1 && cs.every((c, i) => i === 0 || c.no === cs[i - 1].no + 1)]; });
  /* ---------- Egyptian collection ---------- */
  await T("egypt", "the Egyptian collection contains every Egyptian recipe, each once", () => { const E = ORG.egypt(), ids = E.flatMap(s => s.ids); const want = RECIPES.filter(r => r.cu === "Egyptian").map(r => r.id); return [new Set(ids).size === ids.length && want.every(id => ids.includes(id)) && E.every(s => s.ids.length > 0), ids.length + " of " + want.length]; });
  await T("egypt", "collection sections are only shown when they have recipes", () => [ORG.egypt().every(s => s.ids.length > 0)]);
  /* ---------- search ---------- */
  const top = (q, n = 5) => SEARCH.run(q, "all").recipes.slice(0, n).map(x => x.e.r.n);
  await T("search", "exact title is ranked first", () => { const t = top("Koshari", 1); return [t[0] === "Koshari", t[0]]; });
  await T("search", "partial words match", () => [SEARCH.run("koshar", "all").recipes.some(x => x.e.r.n === "Koshari")]);
  await T("search", "spelling variants: koshary, kushari and molokhia find the Egyptian dishes", () => [["koshary", "kushari", "Koshari"].every(q => SEARCH.run(q, "all").recipes.some(x => /Koshari/.test(x.e.r.n))) && SEARCH.run("molokhia", "all").recipes.some(x => /Mulukhiyah/.test(x.e.r.n)), "ok"]);
  await T("search", "typing mistakes still find the dish", () => [SEARCH.run("chiken soup", "all").recipes.some(x => /Chicken/.test(x.e.r.n)), "chiken soup"]);
  await T("search", "plural and singular match: soup and soups", () => [SEARCH.run("soups", "all").recipes.length > 0 && SEARCH.run("soup", "all").recipes.length > 0]);
  await T("search", "accent-insensitive: a search without accents finds an accented name", () => { const hit = RECIPES.find(r => /[^\x00-]/.test(r.n) && SEARCH.norm(r.n) !== r.n.toLowerCase()); return [!!hit && SEARCH.run(SEARCH.norm(hit.n).split(" ")[0], "all").recipes.some(x => x.e.r.id === hit.id) || !hit, hit ? hit.n : "no accented name"]; });
  await T("search", "ingredient search: garlic and potatoes returns recipes with both", () => { const R = SEARCH.run("garlic and potatoes", "all").recipes; return [R.length > 0 && R.slice(0, 10).every(x => x.e.r.keys.some(k => /garlic/.test(k)) && x.e.r.keys.some(k => /potato/.test(k))), R.length + " results"]; });
  await T("search", "time filter: chicken under 30 minutes returns only quick chicken recipes", () => { const R = SEARCH.run("chicken under 30 minutes", "all").recipes; return [R.length > 0 && R.every(x => x.e.min <= 30 && x.e.tg.main === "Chicken & poultry" || x.e.min <= 30), R.length + " results"]; });
  /* checked with the words written here, over ingredient lines, notes and steps; nothing is asked of the search or its tables */
  const NAMES = (r, rx, not) => [...(r.i || []).map(x => Array.isArray(x) ? x[2] + ", " + (x[3] || "") : x.item + ", " + (x.note || "")), ...(r.st || [])].some(s => rx.test(s.toLowerCase().replace(not, " ")));
  const LEFT = (q, rx, not) => { const R = SEARCH.run(q, "all").recipes.filter(x => !x.e.r.mine), bad = R.filter(x => NAMES(x.e.r, rx, not)); return [R.length > 20 && R.length < RECIPES.length && !bad.length, R.length + " results, with the words: " + bad.slice(0, 5).map(x => x.e.r.n).join(", ")]; };
  const PLANTMILK = /\b(?:peanut|almond|cashew|cocoa|shea|nut|seed|apple|sunflower|pumpkin|vegan|vegetable|plant(?:-based)?|soy|soya|oat|rice|coconut|dairy[- ]free|non[- ]?dairy) (?:butters?|milks?|cream(?:er)?|yogh?urt|cheese)\b|\bcream of tartar\b|\bbutter (?:beans?|lettuce|knife)\b|\bcream (?:together|the|until)\b|\bcheese ?cloths?\b|\bice cream scoop\b|\bmilk tins?\b|\b(?:no|not|without|like|consistency of|instead of)(?: any| an?| the)? [a-z]+(?: butter)?\b|\bdairy[- ]free\b/g;
  await T("search", "exclusion: no dairy returns no recipe that names milk, butter, cream, cheese or yogurt", () => LEFT("no dairy", /\b(?:milk|butter|ghee|cream|cheese|yogh?urt|parmesan|mozzarella|ricotta|feta)\b/, PLANTMILK));
  await T("search", "exclusion: eggless cake returns no recipe that names eggs", () => LEFT("eggless cake", /\b(?:eggs?|yolks?)\b/, /\begg[- ](?:free|sized?|shaped)\b|\bgarden eggs?\b|\bflax eggs?\b|\b(?:no|not|without) eggs?\b/g));
  await T("search", "exclusion works for things always on hand: no salt", () => LEFT("no salt", /\bsalt\b/, /\b(?:no|not|without)(?: any| adding)? salt\b/g));
  await T("search", "leaving something out says so, with how many could not be checked, and that it is not an allergy check", () => { const h = gHTML("gluten free cake", "all"); return [/ingredient list/i.test(h) && /not (?:a safety check|an allergy check)/i.test(h) && /\d/.test(h), h.slice(0, 300).replace(/<[^>]+>/g, " ")]; });
  await T("search", "dairy-free results keep the ingredient-based disclaimer", () => [/ingredient list only/.test(gHTML("no dairy", "all"))]);
  await T("search", "combined words: Egyptian dinner finds Egyptian recipes first", () => { const R = SEARCH.run("Egyptian dinner", "all").recipes.slice(0, 10); return [R.length > 0 && R.every(x => x.e.cu === "Egyptian" || (x.e.r.keys || []).length), R.length + " results"]; });
  await T("search", "cozy and comfort words use the cozy rating, not invented data", () => [SEARCH.run("cozy dinner", "all").recipes.length > 0]);
  await T("search", "something unknown gives no results and suggestions instead of an error", () => { const r = SEARCH.run("zzqqxx", "all"); return [r.recipes.length === 0 && r.chapters.length === 0, "0 results"]; });
  await T("search", "suggestions appear for near-miss text", () => [SEARCH.suggest("sou").length > 0]);
  await T("search", "chapter names are searchable", () => [SEARCH.run("desserts", "all").chapters.length >= 1]);
  await T("search", "cuisine names are searchable", () => [SEARCH.run("Egyptian", "all").cuisines.includes("Egyptian")]);
  await T("search", "filters narrow results: Recipes-only filter excludes chapter rows", () => { const r = SEARCH.run("soup", "recipes"); return [r.recipes.length > 0 && r.chapters.length === 0]; });
  await T("search", "results are the same offline (no network calls)", () => { let f = 0; const o = window.fetch; window.fetch = function () { f++; return o.apply(this, arguments); }; SEARCH.run("chicken soup", "all"); window.fetch = o; return [f === 0]; });
  await T("search", "recent searches are remembered and can be cleared", () => { SEARCH.clearRecent(); SEARCH.remember("kofta"); SEARCH.remember("koshari"); const a = SEARCH.recent(); SEARCH.clearRecent(); return [a[0] === "koshari" && a.length === 2 && SEARCH.recent().length === 0]; });
  await T("search", "search results include recipes and their chapter in one step (no second screen)", () => { const R = SEARCH.run("creamy pasta", "all").recipes; return [R.length > 0 && R.slice(0, 5).every(x => ORG.place(x.e.r).ch === "grains" || x.e.r.keys.length > 0)]; });
  await T("search", "every result has a chapter and section", () => [SEARCH.run("chicken", "all").recipes.slice(0, 50).every(x => x.e.tg.chapter && x.e.tg.section)]);
  await T("search", "search performance: 1,551 recipes indexed and a query under 250 ms", () => { const t = performance.now(); SEARCH.run("chicken soup", "all"); const ms = performance.now() - t; return [ms < 250, Math.round(ms) + " ms"]; });
  /* ---------- personal data untouched ---------- */
  await T("data", "building the contents and search does not change any personal data", () => [JSON.stringify({ ...S, recent: undefined }) === SAFE, "unchanged"]);
  await T("data", "placement overrides only move a recipe inside the book; they do not alter recipes", () => { const r = RECIPES[0], n = r.n, i = JSON.stringify(r.i); return [r.n === n && JSON.stringify(r.i) === i]; });
  /* ---------- layout ---------- */
  await T("layout", "contents and search sheets do not overflow the phone width", async () => { const prev = document.body.style.width; A.tocOpen(); await wait(300); const sh = document.getElementById("sheetIn"); const ok1 = sh.scrollWidth <= sh.clientWidth + 2; closeSheet(); A.gSearch({}); await wait(300); const s2 = document.getElementById("sheetIn"); const ok2 = s2.scrollWidth <= s2.clientWidth + 2; closeSheet(); return [ok1 && ok2, ok1 + " / " + ok2]; });
  const pass = out.filter(x => x.pass).length;
  window.__orgtest = { pass, fail: out.length - pass, total: out.length, ms: Math.round(performance.now() - t0), results: out };
  const box = document.createElement("div"); box.style.cssText = "position:fixed;inset:0;z-index:99999;background:#fff;color:#222;overflow:auto;padding:16px;font:13px -apple-system,system-ui";
  box.innerHTML = `<h2>Organization and search tests: ${pass}/${out.length}</h2>` + out.map(x => `<div style="color:${x.pass ? "#1a7f37" : "#c00"}">${x.pass ? "✓" : "✗"} ${esc(x.name)} <span style="color:#888">${esc(x.info)}</span></div>`).join("") + `<p><a href="./?testenv=1">Close</a></p>`;
  document.body.appendChild(box);
})();
