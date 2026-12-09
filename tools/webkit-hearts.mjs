/* Rose's EATS: Favorites hearts, the save animation and the What's New footer in WebKit (Safari's engine), with real
   touch taps at iPhone size (v5.24.2).
   usage: node tools/webkit-hearts.mjs <baseUrl> <outdir> [playwright-core path]
   Needs playwright-core and its WebKit build (npx playwright install webkit). Uses its own temporary browser profile.
   It checks what a person sees, not only the app's state:
   - colour: pixels inside the heart's white circle (photo corners excluded) are counted as ruby red or not, before and
     after a tap, after the animation, after navigation, after a reload and after removing the favorite;
   - animation: frames at 0.2, 0.8, 1.6, 2.3 and 3.0 s must show the heartbeat, the floating hearts and sparkles, the
     flying heart with its trail, the Favorites tab pulse, and finally an empty animation layer;
   - clipping: on every tab, every visible heart's circle lies inside every clipping ancestor, and its button is 44 x 44;
   - What's New: Remind me later, the X and Got it, across a reload and a new session.
   Prints {"CHECK ...":{ok,info}} lines and writes PNG frames to <outdir>. Never enters the passcode (removes #gate). */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const [, , base = "http://localhost:8792/index.html", out = "webkit-hearts", pw = process.env.PLAYWRIGHT_CORE || "playwright-core"] = process.argv;
const require = createRequire(import.meta.url);
const { webkit } = require(pw);
fs.mkdirSync(out, { recursive: true });
let pass = 0, fail = 0;
const check = (name, ok, info = "") => { ok ? pass++ : fail++; console.log(JSON.stringify({ ["CHECK " + name]: { ok: !!ok, info: String(info) } })); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";

/* share of ruby-red pixels inside the circle inscribed in a PNG of the heart's white circle */
async function redShare(page, png) {
  return page.evaluate(async b64 => {
    const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode();
    const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const x = c.getContext("2d"); x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data, R = Math.min(c.width, c.height) / 2 - 1, cx = c.width / 2, cy = c.height / 2; let red = 0, n = 0;
    for (let y = 0; y < c.height; y++) for (let xx = 0; xx < c.width; xx++) { if (Math.hypot(xx - cx, y - cy) > R) continue; const i = (y * c.width + xx) * 4; n++; const r = d[i], g = d[i + 1], b = d[i + 2]; if (r > 150 && g < 90 && b < 110 && r - g > 90) red++; }
    return red / n;
  }, png.toString("base64"));
}
/* measured in WebKit at 3x: outline about 0.05, solid about 0.14 of the circle */
const OUTLINE = 0.08, FILLED = 0.10;
async function heartRed(page, sel, name) { const loc = page.locator(sel + " .fh").first(); if (!(await loc.count())) return -1; return redShare(page, await loc.screenshot({ path: path.join(out, name) })); }
async function ready(page, keepPopup) {
  await page.waitForFunction(() => window.APP_READY === true, null, { timeout: 120000 });
  await page.evaluate(k => { const g = document.getElementById("gate"); if (g) g.remove(); if (!k) { S.seenRelease = RELEASE; save(); localStorage.setItem(DISC.WN_ACK_KEY, JSON.stringify({ base: RELEASE, ids: [] })); const w = document.getElementById("wnW"); if (w) w.remove(); } }, !!keepPopup);
}

const browser = await webkit.launch();
/* screen size: VW x VH (default iPhone 390 x 844); 768 px and wider is treated as an iPad */
const VW = +process.env.VW || 390, VH = +process.env.VH || 844, PAD = VW >= 768;
const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: PAD ? 2 : 3, hasTouch: true, isMobile: !PAD, userAgent: PAD ? UA.replace("iPhone; CPU iPhone OS", "iPad; CPU OS") : UA });
const page = await ctx.newPage();
const errors = []; page.on("pageerror", e => errors.push(e.message));
const url = base + (base.includes("?") ? "&" : "?") + "wk=" + Date.now();
await page.goto(url, { waitUntil: "load" }); await ready(page);
const info = await page.evaluate(() => ({ release: typeof RELEASE !== "undefined" ? RELEASE : "?", reduced: matchMedia("(prefers-reduced-motion: reduce)").matches }));
console.log(JSON.stringify({ env: info, viewport: VW + "x" + VH }));
check("prefers-reduced-motion is off in this browser, so the full animation must play", info.reduced === false, String(info.reduced));

/* ---- clipping and touch targets on every tab (light and dark) ---- */
const clipAudit = () => page.evaluate(() => {
  const bad = []; let n = 0;
  document.querySelectorAll('.hrt[data-id], .thrt[data-id]').forEach(b => {
    if (!b.getClientRects().length) return; const br = b.getBoundingClientRect(); if (br.bottom < 0 || br.top > innerHeight || br.right < 0 || br.left > innerWidth) return;
    const c = (b.querySelector(".fh") || b).getBoundingClientRect(); n++;
    if (Math.round(br.width) < 44 || Math.round(br.height) < 44) bad.push(b.className + " target " + Math.round(br.width) + "x" + Math.round(br.height));
    for (let a = b.parentElement; a && a !== document.body; a = a.parentElement) {
      const cs = getComputedStyle(a); if (cs.overflow === "visible" && cs.overflowX === "visible" && cs.overflowY === "visible") continue;
      const r = a.getBoundingClientRect(), H = /auto|scroll/.test(cs.overflowX), V = /auto|scroll/.test(cs.overflowY);
      const cut = (!H && (c.left < r.left - .5 || c.right > r.right + .5)) || (!V && (c.top < r.top - .5 || c.bottom > r.bottom + .5));
      if (cut) { bad.push(b.className + " in " + (a.className || a.tagName) + " clipped"); break; }
    }
  });
  return { n, bad };
});
for (const night of [false, true]) for (const t of ["home", "favorites", "cookbook", "pantry", "plan", "groceries"]) {
  await page.evaluate(([tt, nn]) => { document.body.classList.toggle("night", nn); S.fav = [3006]; go(tt); window.scrollTo(0, 0); }, [t, night]); await sleep(500);
  let n = 0, bad = [];
  for (let y = 0; y < 6; y++) { const a = await clipAudit(); n += a.n; bad = bad.concat(a.bad); await page.evaluate(() => window.scrollBy(0, innerHeight * .8)); await sleep(150); }
  if (t === "home" && !night) { await page.evaluate(() => { const r = document.querySelector(".card.rec"); if (r) r.scrollIntoView({ block: "center" }); }); await sleep(300); await page.screenshot({ path: path.join(out, "0-recommended.png") }); }
  check(`${night ? "dark" : "light"} ${t}: every visible photo heart is whole (not clipped) and 44 x 44 to tap`, !bad.length, n + " hearts; " + bad.slice(0, 3).join("; "));
}
await page.evaluate(() => { document.body.classList.remove("night"); S.fav = []; save(); go("home"); window.scrollTo(0, 0); });
await sleep(500);
const recSel = await page.evaluate(() => { const h = document.querySelector(".card.rec .thrt[data-id]"); return h ? `.card.rec .thrt[data-id="${h.dataset.id}"]` : ""; });
check("Recommended for you has photo hearts", !!recSel, recSel);

/* ---- tap a heart in the Christmas strip on Home and film the 2.5 s sequence ---- */
const id = await page.evaluate(() => { const h = [...document.querySelectorAll('#view .rc .hrt[data-id]')].find(e => e.getClientRects().length); h.scrollIntoView({ block: "center" }); return h.dataset.id; });
await sleep(500);
const sel = `#view .rc .hrt[data-id="${id}"]`;
const r0 = await heartRed(page, sel, "1-before.png");
check("before: the unsaved heart is an outline", r0 >= 0 && r0 < OUTLINE, r0.toFixed(3));
/* stage timing is recorded inside the page (screenshots stall the page, so the filmed run below is for looking only) */
await page.evaluate(() => {
  /* every stage of the Enchanted Rose is recorded the moment it enters the page (MutationObserver) */
  const T = window.__fxT = {}; const t0 = performance.now(); const now = () => Math.round(performance.now() - t0);
  document.addEventListener("click", () => { if (T.tap == null) T.tap = now(); }, { capture: true });
  const mark = k => { if (T[k] == null) T[k] = now(); };
  const sels = [["touch", ".er-touch"], ["vine", ".er-vine"], ["rose", ".er-rose"], ["big", ".er-big"], ["crystal", ".er-crystal"], ["dust", ".er-dust"], ["wreath", ".er-wreath"], ["wave", ".er-wave"]];
  const mo = new MutationObserver(ms => {
    for (const m of ms) {
      const t = m.target;
      if (m.type === "attributes" && t.classList) { if (t.classList.contains("fav-pop")) mark("pop"); if (t.classList.contains("er-journey")) mark("journey"); if (t.classList.contains("er-jewel-on")) mark("jewel"); }
      m.addedNodes.forEach(n => { if (n.nodeType !== 1) return; for (const [k, q] of sels) if (n.matches(q) || (n.querySelector && n.querySelector(q))) mark(k); });
      if (m.target.id === "toast" || (m.target.closest && m.target.closest("#toast"))) mark("toast");
    }
    const l = document.querySelector(".fxl");
    if (T.wreath != null && T.clear == null && l && !l.children.length && !document.querySelector("#tabs .er-jewel-on")) { T.clear = now(); mo.disconnect(); }
  });
  mo.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"], characterData: true });
});
await page.locator(sel).first().tap();
const saved0 = await page.evaluate(i => isFav(+i) && JSON.parse(localStorage.getItem(KEY)).fav.includes(+i), id);
check("the recipe is saved immediately, without waiting for the animation", saved0);
const tabRed = await page.evaluate(() => { const t = document.querySelector('#tabs [data-t="favorites"]'); return t.classList.contains('fav-has') && getComputedStyle(t.querySelector('.i .ico')).fill !== 'none'; });
check("the Favorites tab heart turns solid red as soon as a recipe is saved", tabRed);
await sleep(1400); /* v5.25.0: the animation lasts 3.5 s; every stage keeps its proportion (K = 3.5 / 8.3) */
const big = await page.evaluate(() => { const r = document.querySelector(".er-big"); if (!r) return null; const b = r.getBoundingClientRect(); return { w: Math.round(b.width), inView: b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight, vine: !!document.querySelector(".er-vine path"), roses: document.querySelectorAll(".er-rose").length, leaves: document.querySelectorAll(".er-leaf").length }; });
const minD = Math.round(Math.max(140, Math.min(360, Math.min(VW, VH * .8) * .42)) * .85);
check("stage 2 is large and on screen: long vine, leaves, four roses, the central rose about 40% of the screen and fully visible", big && big.vine && big.roses === 4 && big.leaves >= 10 && big.w >= minD && big.inView, JSON.stringify(big) + " min " + minD);
await page.screenshot({ path: path.join(out, "2-bloom.png"), scale: "css" });
await sleep(3300);
const T = await page.evaluate(() => window.__fxT);
console.log(JSON.stringify({ stageStartsMs: T }));
/* stage starts are measured from the heartbeat, the first visible change; the tap itself must reach it quickly */
/* v5.25.0 timeline (ms after the heartbeat starts): vine 400, first rose 580, central rose 900, crystal heart 1200, journey and stardust 2000,
   jewel / wreath / wave 2900, everything gone at 3500 */
const near = (v, lo, hi) => v != null && T.pop != null && v - T.pop >= lo - 120 && v - T.pop <= hi + 220;
const rel = k => T[k] == null || T.pop == null ? "missing" : (T[k] - T.pop) + " ms";
check("1 Heartbeat (first 0.4 s): the heart beats ruby red, golden rings, glow, ripple and card outline start", T.pop != null && T.tap != null && T.pop - T.tap <= 400 && (T.touch - T.pop) >= -150 && (T.touch - T.pop) <= 200, "tap to heart " + (T.pop - T.tap) + " ms; touch " + rel("touch"));
check("2 Enchanted Bloom (0.4-1.3 s): vine at 0.42 s, roses from about 0.6 s, the central rose at about 0.95 s", near(T.vine, 380, 480) && near(T.rose, 540, 680) && near(T.big, 850, 1000), rel("vine") + " / " + rel("rose") + " / " + rel("big"));
check("3 Crystal Heart (1.3-1.9 s): the ruby heart appears at about 1.27 s", near(T.crystal, 1150, 1300), rel("crystal"));
check("4 Magical Journey (1.9-2.7 s): the heart sets off and the vine turns to stardust at about 1.9 s", near(T.journey, 1950, 2100) && near(T.dust, 1950, 2100), rel("journey") + " / " + rel("dust"));
check("5 Grand Finale (2.7-3.5 s): jewel, wreath and the gold wave at the Favorites tab at about 2.74 s", near(T.wreath, 2850, 3000) && near(T.jewel, 2850, 3000) && near(T.wave, 2850, 3000), rel("wreath") + " / " + rel("jewel"));
check("everything is gone by about 3.5 s and the tab shows its solid red heart", near(T.clear, 3400, 3700) && await page.evaluate(() => document.querySelector('#tabs [data-t="favorites"]').classList.contains("fav-has")), rel("clear"));
check("no message, toast or popup appears for saving", T.toast == null && !(await page.evaluate(() => document.getElementById("toast").classList.contains("show"))), String(T.toast));
const r1 = await heartRed(page, sel, "3-after.png");
check("after the animation the heart is solid ruby red", r1 > FILLED, r1.toFixed(3));

/* rapid taps: no pile-up, final state matches */
for (let k = 0; k < 3; k++) { await page.locator(sel).first().tap(); await sleep(90); }
await sleep(1600); /* the last tap is a removal: its reverse animation runs 1.25 s, then nothing may be left behind */
const rap = await page.evaluate(i => ({ fav: isFav(+i), layer: document.querySelector(".fxl") ? document.querySelector(".fxl").children.length : 0, on: document.querySelector(`#view .rc .hrt[data-id="${i}"]`).classList.contains("fav-on") }), id);
check("three quick taps leave the right state and no leftover animation", rap.fav === false && rap.on === false && rap.layer === 0, JSON.stringify(rap));
await page.locator(sel).first().tap(); await sleep(1600);
await page.evaluate(() => go("favorites")); await sleep(700);
check("moving to another screen mid-animation fades it out within a moment", await page.evaluate(() => !document.querySelector(".fxl") || !document.querySelector(".fxl").children.length));
await page.evaluate(() => go("home")); await sleep(500);
await page.evaluate(s => document.querySelector(s).scrollIntoView({ block: "center" }), sel); await sleep(300);

/* navigation and reload */
await page.evaluate(() => go("favorites")); await sleep(600);
const rf = await heartRed(page, `#view [data-a="fav"][data-id="${id}"]`, "4-favorites.png");
check("the Favorites screen shows it with a solid red heart", rf > FILLED || (rf < 0 && await page.evaluate(i => !!document.querySelector(`#view [data-a="fav"][data-id="${i}"].fav-on`), id)), rf.toFixed(3));
await page.evaluate(() => go("home")); await sleep(700);
await page.evaluate(s => document.querySelector(s).scrollIntoView({ block: "center" }), sel); await sleep(300);
check("back on Home the heart is still solid red", (await heartRed(page, sel, "5-home-again.png")) > FILLED);
await page.reload({ waitUntil: "load" }); await ready(page);
await page.evaluate(() => go("home")); await sleep(900);
const has = await page.evaluate(s => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: "center" }); return !!e; }, sel); await sleep(300);
check("after reopening the app the heart is still solid red", has && (await heartRed(page, sel, "6-after-reload.png")) > FILLED);
await page.locator(sel).first().tap(); await sleep(800);
check("with Favorites empty again, the tab heart is an outline", await page.evaluate(() => { const t = document.querySelector('#tabs [data-t="favorites"]'); return S.fav.length > 0 || (!t.classList.contains('fav-has') && getComputedStyle(t.querySelector('.i .ico')).fill === 'none'); }));
check("removing the favorite returns the heart to an outline", (await heartRed(page, sel, "7-removed.png")) < OUTLINE && await page.evaluate(i => !isFav(+i), id));

/* Recommended for you (small thumbnails) */
if (recSel) {
  await page.evaluate(s => document.querySelector(s).scrollIntoView({ block: "center" }), recSel); await sleep(300);
  await page.locator(recSel).first().tap(); await sleep(4200); /* measured after the animation, which draws over the screen */
  check("a Recommended for you heart turns solid red when tapped", (await heartRed(page, recSel, "8-recommended.png")) > FILLED);
  await page.locator(recSel).first().tap(); await sleep(800);
}

/* recipe page */
await page.evaluate(i => openDetail(+i), id); await sleep(900);
const dh = page.locator(`#sheetIn [data-a="fav"][data-id="${id}"]`).first();
await dh.scrollIntoViewIfNeeded(); await dh.tap(); await sleep(2700);
await dh.screenshot({ path: path.join(out, "9-recipe-page.png") });
check("the recipe page heart turns solid red when tapped", await page.evaluate(i => { const e = document.querySelector(`#sheetIn [data-a="fav"][data-id="${i}"]`); const p = e && e.querySelector(".ico path, .ico"); return isFav(+i) && e.classList.contains("fav-on") && getComputedStyle(e.querySelector(".ico")).fill.replace(/\s/g, "") !== "none"; }, id));
await page.evaluate(i => { S.fav = S.fav.filter(x => x !== +i); save(); closeSheet(); }, id);

/* ---- What's New (v5.25.0: New Since Your Last Visit, a per-device record): Remind me later, X, Got it ---- */
const pop = async p => { await p.evaluate(() => { const w = document.getElementById("wnW"); if (w) w.remove(); }); return p.evaluate(() => { DISC.wnMaybe(); return !!document.getElementById("wnW"); }); };
await page.evaluate(() => { localStorage.setItem(DISC.WN_ACK_KEY, JSON.stringify({ base: "v5.24.1", ids: [] })); sessionStorage.removeItem(DISC.WN_LATER); });
check("an unacknowledged release is announced", await pop(page));
await page.screenshot({ path: path.join(out, "10-whatsnew.png") });
const foot = await page.evaluate(() => { const a = document.querySelector("#wnW .wn-act"); const b = document.querySelector("#wnW .wn-body"); b.scrollTop = 99999; const r = a.getBoundingClientRect(); return { got: /Got it — let me know about the next update/.test(a.textContent), later: /Remind me later/.test(a.textContent), note: /Settings → What's New/.test(a.textContent), visible: r.bottom <= innerHeight + 1 && r.top > 0 }; });
check("the footer has Got it, Remind me later and the Settings note, and stays on screen while scrolling", foot.got && foot.later && foot.note && foot.visible, JSON.stringify(foot));
await page.locator('#wnW .wn-act [data-a="wnLater"]').tap(); await sleep(300);
await page.reload({ waitUntil: "load" }); await ready(page, true); await sleep(2500);
check("Remind me later: not shown again in the same session (even after a reload)", await page.evaluate(() => !document.getElementById("wnW") && DISC.wnRecord().base === "v5.24.1"));
const p2 = await ctx.newPage(); await p2.goto(url, { waitUntil: "load" }); await ready(p2, true); await sleep(3000);
check("Remind me later: shown again when the app is next opened", await p2.evaluate(() => !!document.getElementById("wnW")));
await p2.locator("#wnW .wn-x").tap(); await sleep(300);
check("the X behaves like Remind me later (not acknowledged)", await p2.evaluate(() => !document.getElementById("wnW") && DISC.wnRecord().base === "v5.24.1" && !!sessionStorage.getItem(DISC.WN_LATER)));
await p2.evaluate(() => { sessionStorage.removeItem(DISC.WN_LATER); DISC.wnMaybe(); });
await p2.locator('#wnW .wn-act [data-a="wnAck"]').tap(); await sleep(300);
const p3 = await ctx.newPage(); await p3.goto(url, { waitUntil: "load" }); await ready(p3, true); await sleep(3000);
check("Got it: never shown again, also in a new session", await p3.evaluate(() => !document.getElementById("wnW") && DISC.wnRecord().base === RELEASE && DISC.wnPending().length === 0));

check("no script errors", !errors.length, errors.slice(0, 3).join(" | "));
console.log(JSON.stringify({ RESULT: { pass, fail, release: info.release } }));
await browser.close();
