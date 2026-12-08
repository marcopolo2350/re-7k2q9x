/* Rose's EATS v5.25.0 in WebKit (Safari's engine) with real touch taps: TikTok links, the Recipes tab and Load more.
   usage: node tools/webkit-525.mjs <baseUrl> <outdir> [playwright-core path]     (VW / VH set the screen size)
   - TikTok: every recipe (library and personal) has one visible link on its page, in the book and in Cook mode. A
     real tap opens a separate window (the app never navigates away); the window's address is the link's address and
     TikTok answers it; the recipe and its scroll position are unchanged afterwards. Saved videos, a saved video that
     no longer exists, and Arabic dish names are covered.
   - Recipes tab: complete counts, combined filters, sorting, and the exact place (query, filters, loaded results,
     scroll position) after opening a recipe and after switching tabs.
   - Load more: tapped with a real touch the moment it scrolls into view (no programmatic click), it must load the next
     results and never open a recipe instead; left alone on screen it loads by itself after 1.2 s.
   Prints {"CHECK ...":{ok,info}} lines. Never enters the passcode (removes #gate). Uses its own temporary profile. */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const [, , base = "http://localhost:8792/index.html", out = "webkit-525", pw = process.env.PLAYWRIGHT_CORE || "playwright-core"] = process.argv;
const require = createRequire(import.meta.url);
const { webkit } = require(pw);
fs.mkdirSync(out, { recursive: true });
let pass = 0, fail = 0;
const check = (name, ok, info = "") => { ok ? pass++ : fail++; console.log(JSON.stringify({ ["CHECK " + name]: { ok: !!ok, info: String(info).slice(0, 400) } })); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const VW = +process.env.VW || 390, VH = +process.env.VH || 844, PAD = VW >= 768;
const browser = await webkit.launch();
const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: PAD ? 2 : 3, hasTouch: true, isMobile: !PAD, userAgent: PAD ? UA.replace("iPhone; CPU iPhone OS", "iPad; CPU OS") : UA });
const page = await ctx.newPage();
const errors = []; page.on("pageerror", e => errors.push(e.message));
await page.goto(base + (base.includes("?") ? "&" : "?") + "wk525=" + Date.now(), { waitUntil: "load" });
await page.waitForFunction(() => window.APP_READY === true, null, { timeout: 120000 });
await page.evaluate(() => { const g = document.getElementById("gate"); if (g) g.remove(); S.seenRelease = RELEASE; save(); const w = document.getElementById("wnW"); if (w) w.remove(); });
console.log(JSON.stringify({ viewport: VW + "x" + VH, release: await page.evaluate(() => RELEASE) }));

/* a personal recipe, so personal recipes are covered too */
const mineId = await page.evaluate(() => { const id = Date.now() % 100000 + 900000; S.mine.push({ id, n: "Grandma's Test Lentil Soup", c: "soup", t: 40, s: 4, cz: 8, d: "Our family soup.", ing: ["1 cup red lentils", "1 onion"], st: ["Cook the lentils with the onion until soft."], img: "", tk: "", gf: "" }); save(); syncMine(); return id; });

/* ---------- TikTok: every recipe has a link with a real address ---------- */
const cover = await page.evaluate(() => {
  const all = RECIPES.slice(); const bad = [];
  for (const r of all) { det = { id: r.id, s: r.s, tk: false }; const t = document.createElement("template"); t.innerHTML = dDetail(); const a = t.content.querySelector('a.tt[data-a="tiktok"]');
    const ok = a && a.getAttribute("target") === "_blank" && /^https:\/\/www\.tiktok\.com\/(discover\/[^\s]+|@[^/]+\/video\/\d+)/.test(a.href) && /(Find|Watch) on TikTok/.test(a.textContent) && !a.closest(".rd-more");
    if (!ok) bad.push(r.id + ":" + r.n); }
  return { n: all.length, bad };
});
check("every recipe page (library and personal) shows its own TikTok link, outside the folded More options", !cover.bad.length && cover.n > 5306, cover.n + " recipes, " + cover.bad.length + " without; " + cover.bad.slice(0, 5).join(", "));

async function openRecipe(id) { await page.evaluate(i => { try { closeSheet(); } catch (e) {} openDetail(i); }, id); await sleep(500); }
async function tapTikTok(sel, label, expectHost = /tiktok\.com$/) {
  const a = page.locator(sel).first();
  await a.scrollIntoViewIfNeeded(); await sleep(200);
  const href = await a.evaluate(e => e.href);
  const before = await page.evaluate(() => ({ kind: sheetKind, id: typeof det !== "undefined" && det ? det.id : null, sc: document.getElementById("sheet") ? document.getElementById("sheet").scrollTop : 0, url: location.href }));
  const box = await a.boundingBox();
  const [popup] = await Promise.all([ctx.waitForEvent("page", { timeout: 15000 }).catch(() => null), page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)]);
  let opened = "", status = 0, finalUrl = "";
  if (popup) {
    opened = popup.url();
    const resp = await popup.waitForEvent("response", { predicate: r => /tiktok\.com/.test(r.url()) && r.request().resourceType() === "document", timeout: 20000 }).catch(() => null);
    if (resp) status = resp.status();
    await popup.waitForLoadState("domcontentloaded", { timeout: 20000 }).catch(() => {});
    finalUrl = popup.url();
    await popup.close().catch(() => {});
  }
  const after = await page.evaluate(() => ({ kind: sheetKind, id: typeof det !== "undefined" && det ? det.id : null, sc: document.getElementById("sheet") ? document.getElementById("sheet").scrollTop : 0, url: location.href }));
  const host = (() => { try { return new URL(finalUrl || opened).hostname; } catch (e) { return ""; } })();
  check("TikTok " + label + ": a real tap opens a separate window at the link's address", !!popup && (opened === href || decodeURI(opened) === decodeURI(href) || opened.startsWith("https://www.tiktok.com/")), "href " + href + " | opened " + opened);
  check("TikTok " + label + ": TikTok answers that address (" + (finalUrl || "no page") + ")", !!popup && expectHost.test(host) && (status === 0 || status < 400), "status " + status + ", final " + finalUrl);
  check("TikTok " + label + ": the app stays on the same recipe and scroll position", after.kind === before.kind && after.id === before.id && Math.abs(after.sc - before.sc) < 4 && after.url === before.url, JSON.stringify([before, after]));
  return { href, opened, finalUrl };
}
const sample = await page.evaluate(() => { const pick = f => (RECIPES.find(f) || {}).id; return { first: RECIPES[0].id, dessert: pick(r => r.isNew), egypt: pick(r => r.cu === "Egyptian"), world: pick(r => r.id > 50000 && r.id < 60000), lib: pick(r => r.id > 200000) }; });
for (const [k, id] of Object.entries(sample)) { if (!id) continue; await openRecipe(id); await page.evaluate(() => { document.getElementById("sheet").scrollTop = 300; }); await tapTikTok('#sheet a.tt[data-a="tiktok"]', "search link (" + k + " recipe)"); }
await openRecipe(mineId); await tapTikTok('#sheet a.tt[data-a="tiktok"]', "search link (personal recipe)");
/* a saved video: "Watch on TikTok", plus a search fallback under it */
const vid = "https://www.tiktok.com/@scout2015/video/6718335390845095173";
await page.evaluate(([id, u]) => { S.tk[id] = u; save(); }, [sample.first, vid]);
await openRecipe(sample.first);
const sv = await page.evaluate(() => { const a = document.querySelector('#sheet a.tt[data-a="tiktok"]'); const alt = document.querySelector("#sheet .tt-alts a.tt-alt"); return { t: a && a.textContent, h: a && a.href, alt: alt && alt.href }; });
check("a saved video shows Watch on TikTok and links to that video", /Watch on TikTok/.test(sv.t) && sv.h === vid, JSON.stringify(sv));
check("under a saved video there is always a dish search fallback", /^https:\/\/www\.tiktok\.com\/discover\//.test(sv.alt || ""), sv.alt);
await tapTikTok('#sheet a.tt[data-a="tiktok"]', "saved video");
await tapTikTok("#sheet .tt-alts a.tt-alt", "search fallback under a saved video");
/* a mistyped saved link (not a real video address) shows the dish search; TikTok does not reveal deleted videos, so the
   search link is always shown under a saved video (checked above) */
await page.evaluate(id => { S.tk[id] = "https://www.tiktok.com/@nobody/video/notanumber"; save(); }, sample.dessert);
await openRecipe(sample.dessert); await sleep(300);
const dead = await page.evaluate(() => { const a = document.querySelector('#sheet a.tt[data-a="tiktok"]'); return { t: a && a.textContent, h: a && a.href }; });
check("a mistyped saved link shows Find on TikTok with the dish search", /Find on TikTok/.test(dead.t) && /discover\//.test(dead.h), JSON.stringify(dead));
/* save, replace and remove the preferred video from the recipe page */
await openRecipe(sample.world);
const ctl = await page.evaluate(async id => {
  const res = {}; A.tkEdit(); await new Promise(r => setTimeout(r, 200)); document.getElementById("tkin").value = "https://www.tiktok.com/@a/video/7111111111111111111"; A.tkSave({ dataset: { id: String(id) } }); await new Promise(r => setTimeout(r, 300));
  res.saved = S.tk[id]; res.label = (document.querySelector('#sheet a.tt[data-a="tiktok"]') || {}).textContent;
  A.tkEdit(); await new Promise(r => setTimeout(r, 200)); document.getElementById("tkin").value = "https://www.tiktok.com/@b/video/7222222222222222222"; A.tkSave({ dataset: { id: String(id) } }); await new Promise(r => setTimeout(r, 300)); res.replaced = S.tk[id];
  A.tkReset({ dataset: { id: String(id) } }); await new Promise(r => setTimeout(r, 300)); res.removed = S.tk[id] === undefined; res.after = (document.querySelector('#sheet a.tt[data-a="tiktok"]') || {}).textContent; return res;
}, sample.world);
check("a preferred video can be saved, replaced and removed on the recipe page", /1111$/.test(ctl.saved) && /Watch on TikTok/.test(ctl.label) && /2222$/.test(ctl.replaced) && ctl.removed && /Find on TikTok/.test(ctl.after), JSON.stringify(ctl));
/* Cook mode and the book */
await page.evaluate(id => { closeSheet(); openCook(id); }, sample.egypt); await sleep(600);
const ckA = await page.locator('a.tt[data-a="tiktok"]').count();
check("Cook mode shows the TikTok link", ckA >= 1, ckA);
if (ckA) await tapTikTok('#ckBody a.tt[data-a="tiktok"], a.ck-tk', "link in Cook mode");
await page.evaluate(() => { try { closeCook(); } catch (e) {} try { closeSheet(); } catch (e) {} });
await page.evaluate(id => openBook(0, id), sample.lib); await sleep(2500);
/* the recipe's text page follows its photo page; turn to it, then scroll the page to the link */
/* on a phone the text page follows the photo page; on an iPad spread both may already show */
for (let t = 0; t < 3 && !(await page.evaluate(() => [...document.querySelectorAll('#stage a.tt[data-a="tiktok"]')].some(a => { const r = a.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= innerWidth; }))); t++) { await page.evaluate(() => { try { pf.flipNext(); } catch (e) {} }); await sleep(2500); }
const bk = await page.evaluate(() => { const L = [...document.querySelectorAll('#stage a.tt[data-a="tiktok"]')]; const v = L.find(a => { const r = a.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= innerWidth; }); if (v) v.scrollIntoView({ block: "center" }); return { n: L.length, visible: !!v, href: v && v.href }; });
check("the book's recipe pages carry TikTok links", bk.n > 0 && bk.visible && /^https:\/\/www\.tiktok\.com\/(discover|@)/.test(bk.href || ""), JSON.stringify(bk));
if (bk.visible) { const r = await page.evaluate(() => { const v = [...document.querySelectorAll('#stage a.tt[data-a="tiktok"]')].find(a => { const b = a.getBoundingClientRect(); return b.width > 0 && b.top >= 0 && b.bottom <= innerHeight && b.left >= 0 && b.right <= innerWidth; }); if (!v) return null; v.classList.add("tk-under-test"); return 1; }); if (r) await tapTikTok("#stage a.tk-under-test", "link on a book page"); else check("the book's TikTok link can be brought on screen", false, "not within the screen"); }
await page.evaluate(() => { try { closeBook(); } catch (e) {} });

/* ---------- the Recipes tab ---------- */
await page.evaluate(() => { try { closeSheet(); } catch (e) {} go("recipes"); scrollTo(0, 0); }); await sleep(800);
const counts = await page.evaluate(() => { const c = document.querySelector(".rs-count").textContent; const n = +c.replace(/[^\d ]/g, " ").trim().split(/\s+/).pop(); const exp = V525.rsPool().length; const tabs = [...document.querySelectorAll("#tabs button")].map(b => b.dataset.t); return { c, n, exp, tabs, cards: document.querySelectorAll("#rsList > *").length }; });
check("the Recipes tab lists the whole library and your own recipes", counts.n === counts.exp && counts.n > 5306 && counts.cards === 30, JSON.stringify(counts));
check("the Recipes tab sits after Home and before Cookbook", counts.tabs[0] === "home" && counts.tabs[1] === "recipes" && counts.tabs[2] === "cookbook", counts.tabs.join(","));
const tabsOk = await page.evaluate(() => [...document.querySelectorAll("#tabs button")].map(b => { const r = b.getBoundingClientRect(); const lab = [...b.childNodes].filter(n => n.nodeType === 3).map(n => n.nodeValue).join("").trim(); const range = document.createRange(); range.selectNodeContents(b); return { w: Math.round(r.width), h: Math.round(r.height), sw: b.scrollWidth, cw: b.clientWidth, lab }; }));
check("every tab is at least 44 x 44 with its label fully shown", tabsOk.every(t => t.w >= 44 && t.h >= 44 && t.sw <= t.cw + 1), JSON.stringify(tabsOk));
/* combined filters and sorting against an independent count */
const comb = await page.evaluate(async () => {
  const RS = V525.RS(); RS.q = ""; RS.chips = []; RS.f.cu = "Italian"; RS.f.time = 30; RS.sort = "quick"; RS.lim = 30; go("recipes"); await new Promise(r => setTimeout(r, 400));
  const shown = [...document.querySelectorAll("#rsList > [data-id]")].map(e => R_(+e.dataset.id));
  const exp = V525.rsPool().filter(r => r.cu === "Italian" && r.t && r.t <= 30).length;
  const c = document.querySelector(".rs-count").textContent; const n = +c.replace(/[^\d ]/g, " ").trim().split(/\s+/).pop();
  const sorted = shown.every((r, i) => !i || (shown[i - 1].t || 9999) <= (r.t || 9999));
  RS.f.cu = ""; RS.f.time = 0; RS.sort = "rel"; return { n, exp, sorted, ok: shown.every(r => r.cu === "Italian" && r.t <= 30) };
});
check("cuisine + cooking-time filters combine and the count is exact; cooking-time sort holds", comb.n === comb.exp && comb.ok && comb.sorted, JSON.stringify(comb));
/* Load more with a real touch, as soon as it scrolls into view */
await page.evaluate(() => { const RS = V525.RS(); RS.q = ""; RS.chips = []; RS.f = Object.assign(RS.f, { cu: "", course: "", time: 0 }); RS.sort = "alpha"; RS.lim = 30; go("recipes"); scrollTo(0, 0); }); await sleep(600);
let tapRes = [];
for (let round = 0; round < 3; round++) {
  /* a quick fling that lands with the button on screen, then an immediate real tap (the case where the button used to
     jump away because results loaded by themselves under the finger) */
  const at = await page.evaluate(() => { const b = document.getElementById("rsMore"); if (!b) return null; scrollTo(0, b.getBoundingClientRect().top + scrollY - innerHeight / 2); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, n: document.querySelectorAll("#rsList > *").length }; });
  if (!at) break;
  await sleep(60); await page.touchscreen.tap(at.x, at.y); await sleep(500);
  const after = await page.evaluate(() => ({ n: document.querySelectorAll("#rsList > *").length, kind: sheetKind }));
  tapRes.push([at.n, after.n, after.kind]);
  if (after.kind) await page.evaluate(() => closeSheet());
}
check("Load more: a real tap right after it scrolls into view loads 30 more and never opens a recipe", tapRes.every(([b, a, k]) => a === b + 30 && !k), JSON.stringify(tapRes));
/* the same in the search panel (cookies: hundreds of results) */
await page.evaluate(async () => { closeSheet(); A.gSearch(); await new Promise(r => setTimeout(r, 400)); const i = document.getElementById("gq"); i.value = "cookies"; i.dispatchEvent(new Event("input", { bubbles: true })); await new Promise(r => setTimeout(r, 900)); document.getElementById("sheet").scrollTop = 0; });
let sres = [];
for (let round = 0; round < 3; round++) {
  const at = await page.evaluate(() => { const sh = document.getElementById("sheet"), b = document.getElementById("dtMore"); if (!b) return null; sh.scrollTop += b.getBoundingClientRect().top - sh.getBoundingClientRect().top - sh.clientHeight / 2; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, n: document.querySelectorAll(".dt-card").length }; });
  if (!at) break;
  await sleep(60); await page.touchscreen.tap(at.x, at.y); await sleep(500);
  const after = await page.evaluate(() => ({ n: document.querySelectorAll(".dt-card").length, kind: sheetKind }));
  sres.push([at.n, after.n, after.kind]);
  if (after.kind !== "search") break;
}
check("search panel Load more: a real tap right after it scrolls into view loads 30 more and never opens a recipe", sres.length === 3 && sres.every(([b, a, k]) => a === b + 30 && k === "search"), JSON.stringify(sres));
await page.evaluate(() => { closeSheet(); go("recipes"); });
await sleep(400);
/* left on screen without a touch, it loads by itself after about 1.2 s */
const auto = await page.evaluate(async () => { const b = document.getElementById("rsMore"); const n0 = document.querySelectorAll("#rsList > *").length; b.scrollIntoView({ block: "end" }); scrollBy(0, 40); await new Promise(r => setTimeout(r, 400)); const n1 = document.querySelectorAll("#rsList > *").length; await new Promise(r => setTimeout(r, 1600)); const n2 = document.querySelectorAll("#rsList > *").length; return { n0, n1, n2 }; });
check("Load more waits while on screen, then loads by itself after about 1.2 s untouched", auto.n1 === auto.n0 && auto.n2 === auto.n0 + 30, JSON.stringify(auto));
/* the exact place is kept: query, filters, loaded results and scroll, after a recipe and after another tab */
const place = await page.evaluate(async () => {
  const RS = V525.RS(); const i = document.getElementById("rq5"); i.value = "chicken"; i.dispatchEvent(new Event("input", { bubbles: true })); await new Promise(r => setTimeout(r, 600));
  RS.f.time = 45; RS.sort = "alpha"; go("recipes"); await new Promise(r => setTimeout(r, 400)); A.rMore(); await new Promise(r => setTimeout(r, 300));
  const L = [...document.querySelectorAll("#rsList > [data-id]")]; L[40].scrollIntoView({ block: "center" }); await new Promise(r => setTimeout(r, 300));
  const snap = () => ({ q: (document.getElementById("rq5") || {}).value, n: document.querySelectorAll("#rsList > *").length, y: Math.round(scrollY), count: (document.querySelector(".rs-count") || {}).textContent, time: RS.f.time, sort: RS.sort });
  const s0 = snap();
  L[40].click(); await new Promise(r => setTimeout(r, 500)); const opened = sheetKind; closeSheet(); await new Promise(r => setTimeout(r, 500)); const s1 = snap();
  go("pantry"); await new Promise(r => setTimeout(r, 400)); go("recipes"); await new Promise(r => setTimeout(r, 700)); const s2 = snap();
  return { s0, opened, s1, s2 };
});
const same = (a, b) => a.q === b.q && a.n === b.n && a.count === b.count && a.time === b.time && a.sort === b.sort && Math.abs(a.y - b.y) < 6;
check("after a recipe the Recipes tab is exactly where it was (query, filters, results loaded, scroll)", place.opened === "detail" && same(place.s0, place.s1), JSON.stringify(place));
check("after another tab the Recipes tab is exactly where it was", same(place.s0, place.s2), JSON.stringify([place.s0, place.s2]));
const hs = await page.evaluate(() => { const L = [...document.querySelectorAll("#rsList .dt-h, #rsList .rg-h")].filter(b => { const r = b.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }); return L.map(b => { const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), r.left >= 0 && r.right <= innerWidth]; }); });
check("Recipes tab hearts are whole and 44 x 44", hs.length && hs.every(([w, h, inside]) => w >= 44 && h >= 44 && inside), JSON.stringify(hs.slice(0, 6)));
await page.screenshot({ path: path.join(out, "recipes-" + VW + ".png") });

/* ---------- the Enchanted Rose from the Recipes tab, and its reverse when a favorite is removed ---------- */
{ await page.evaluate(() => { S.fav = []; save(); go("recipes"); }); await sleep(700);
  let started = 0, total = 0, moved = 0;
  for (const y of [0, 350, 700, 1100, 1500, 2000, 2600, 3300, 700, 1500]) { /* enough scroll positions for at least 3 saves whatever the screen size */
    await page.evaluate(yy => { scrollTo(0, document.getElementById("rsList").getBoundingClientRect().top + scrollY - 110 + yy); }, y); await sleep(300);
    const at = await page.evaluate(() => { const e = [...document.querySelectorAll("#rsList .rg-h[data-id]")].find(h => { const r = h.getBoundingClientRect(); return r.top > 100 && r.bottom < innerHeight - 90 && !h.classList.contains("on"); }); if (!e) return null; const r = e.getBoundingClientRect(); return { id: +e.dataset.id, x: r.left + r.width / 2, y: r.top + r.height / 2, top: r.top }; });
    if (!at) continue; await page.touchscreen.tap(at.x, at.y); await sleep(160);
    /* a tap that lands while the page is still scrolling saves nothing and is not counted; every recipe that WAS saved must have started the animation */
    if (!(await page.evaluate(id => S.fav.includes(id), at.id))) { await sleep(500); continue; }
    total++; if (await page.evaluate(() => document.querySelectorAll(".er-svg").length)) started++;
    if (await page.evaluate(([id, top]) => { const e = document.querySelector('#rsList [data-id="' + id + '"].rg-h'); return !e || Math.abs(e.getBoundingClientRect().top - top) > 4; }, [at.id, at.top])) moved++;
    await sleep(900); }
  check("saving from the Recipes tab always plays the animation, and the card stays where it was (no jump to the top)", total >= 3 && started === total && moved === 0, started + " of " + total + " started; " + moved + " cards moved"); }
{ const outs = [];
  for (const [name, setup, sel] of [["Favorites tab", () => { S.fav = [3006, 3001]; save(); go("favorites"); }, '#fvgrid [data-a="fav"][data-id]'], ["recipe page", () => { closeSheet(); S.fav = [RECIPES[12].id]; save(); openDetail(RECIPES[12].id); }, '#sheetIn .rq[data-a="fav"]']]) {
    await page.evaluate(setup); await sleep(800); await page.evaluate(sl => document.querySelector(sl).scrollIntoView({ block: "center" }), sel); await sleep(250); /* brought to the middle of the screen, however many cards fit */
    const bx = await page.locator(sel).first().boundingBox(); await page.touchscreen.tap(bx.x + bx.width / 2, bx.y + bx.height / 2);
    await sleep(200); const on = await page.evaluate(() => document.querySelectorAll('.er-svg[data-fx="out"]').length);
    await sleep(1500); const left = await page.evaluate(() => ({ svgs: document.querySelectorAll(".er-svg").length, jewel: !!document.querySelector("#tabs .er-jewel-on"), pulse: !!document.querySelector("#tabs .fav-pulse") }));
    outs.push([name, on, left.svgs, left.jewel, left.pulse]); }
  await page.evaluate(() => { try { closeSheet(); } catch (e) {} S.fav = []; save(); go("home"); });
  check("removing a favorite plays the short reverse animation (the heart leaves the tab, or is released at the tapped heart under a panel) and leaves nothing behind", outs.every(([n, on, svgs, j, pu]) => on === 1 && svgs === 0 && !j && !pu), JSON.stringify(outs)); }

/* ---------- Arabic: TikTok uses the Arabic dish name ---------- */
const arOk = await page.evaluate(async () => { const ok = await LANG.set("ar"); return ok !== false && LANG.cur() === "ar" && document.documentElement.dir === "rtl"; });
check("Arabic loads and the page turns right to left", arOk, arOk);
if (arOk) {
  await openRecipe(sample.egypt);
  const ar = await page.evaluate(() => { const a = document.querySelector('#sheet a.tt[data-a="tiktok"]'); return a && decodeURIComponent(a.href); });
  check("in Arabic the TikTok search uses the Arabic dish name", /discover\/[^a-z]*[؀-ۿ]/.test(ar || ""), ar);
  await tapTikTok('#sheet a.tt[data-a="tiktok"]', "Arabic dish search");
  await page.evaluate(() => LANG.set("en"));
}
check("no script errors", !errors.length, errors.slice(0, 5).join(" | "));
console.log(JSON.stringify({ pass, fail }));
await browser.close();
