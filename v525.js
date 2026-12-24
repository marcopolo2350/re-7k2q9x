/* v5.25.0: TikTok links that really open, the Recipes tab, and a Load more button that stays tappable.
   Loaded after cookbook.js (the last app script). Everything here reuses the existing recipe library, search engine
   (SEARCH via discover.js baseResults), classification (tagsOf / hasTag / DTAG), filters (applyFilters / filtersPanel),
   sorting (sortL), favourites (A.fav, the Enchanted Rose) and the recipe page. No second recipe list is created. */
"use strict";

/* ===================================================================================================================
   1. TikTok
   Why the old buttons failed (found in v5.25.0):
   - On the recipe page the button was moved into the folded "More options" section by the v5.13 recipe-page layout
     (finish.js), so most people never saw it. The tests only checked that the button existed in the HTML.
   - A tap ran script that sent the page to a private TikTok app address (snssdk1233://), then 1.8 s later replaced the
     whole app with the TikTok website. iPhone Safari shows "address is invalid" for such addresses when the app is not
     installed, the installed (Home Screen) app silently ignores them, and the late page replacement is blocked or takes
     the app away from the recipe. A saved video first waited for a network check, which loses the tap's permission to
     open a new page.
   Now every TikTok control is an ordinary link (<a href target="_blank">). TikTok's own app-link list
   (tiktok.com/.well-known/apple-app-site-association) includes the discover and video paths, so on an iPhone with the
   TikTok app those links open the app; otherwise Safari opens TikTok's page in a separate window. Discover pages
   for dishes TikTok has no topic page for forward to TikTok search for the same words (checked for English and
   Arabic phrases). The app itself never navigates away, so the recipe and its scroll position stay where they were.
   =================================================================================================================== */
const TKX = {
  /* letters (any script) and digits, joined with hyphens; Latin accents removed (crème brûlée -> creme-brulee) */
  slug(q) {
    return String(q || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
      .replace(/[ً-ٰٟ]/g, "") /* Arabic short-vowel marks */
      .replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 90).replace(/-+$/, "");
  },
  discover(q) { const s = TKX.slug(q); return s ? "https://www.tiktok.com/discover/" + s.split("-").map(encodeURIComponent).join("-") : "https://www.tiktok.com/"; },
  search(q) { return "https://www.tiktok.com/search?q=" + encodeURIComponent(String(q || "").trim()); },
  /* a saved link counts when it is a TikTok video, profile, short or topic address; a mistyped one (for example a video
     number with letters) shows the dish search instead. Deleted videos cannot be detected without a TikTok account or
     key (TikTok's public oEmbed answers the same for deleted and existing videos, checked 2026-12-07), so the dish search
     link is always shown under a saved video. */
  saved(r) { const u = r && S.tk && S.tk[r.id]; if (!u || !validTk(u)) return ""; try { const x = new URL(u), p = x.pathname; if (/^vm\.|^vt\./i.test(x.hostname)) return p.length > 2 ? u : ""; if (/\/video\//.test(p)) return /\/video\/\d{6,}(\/|$)/.test(p) ? u : ""; return /^\/(@[^/]+|t\/\w+|discover\/.+|tag\/.+)/.test(p) ? u : ""; } catch (e) { return ""; } },
  /* the dish name used for searching: Arabic interface -> the Arabic dish name; otherwise the native / English name */
  query(r, lang) {
    lang = lang || (typeof LANG !== "undefined" ? LANG.cur() : "en");
    if (lang === "ar" && typeof LANG !== "undefined") { const a = LANG.recipeName(r); if (a && /[؀-ۿ]/.test(a)) return "طريقة عمل " + a.replace(/[()«»"]/g, " ").replace(/\s+/g, " ").trim(); }
    return COOKBOOK.tkQuery(r);
  },
  dead: new Map(), /* saved video address -> true when TikTok says it no longer exists */
  href(r) { const s = TKX.saved(r); return s && !TKX.dead.get(s) ? s : TKX.discover(TKX.query(r)); },
  label(r) { const s = TKX.saved(r); return s && !TKX.dead.get(s) ? "Watch on TikTok" : "Find on TikTok"; }
};
const TKI5 = '<svg class="ico tki" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3v11.2a3.3 3.3 0 1 1-3.3-3.3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M14 3c.4 2.6 2.2 4.4 5 4.6" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
function tkLink(r, cls) {
  const ar = typeof LANG !== "undefined" && LANG.cur() === "ar", L = (en, a) => ar ? a : en;
  const s = TKX.saved(r), dead = s && TKX.dead.get(s), watch = s && !dead, q = TKX.query(r);
  const sub = watch ? L("Your saved video", "الفيديو المحفوظ") : dead ? L("Saved video unavailable · searching instead", "الفيديو المحفوظ غير متاح · سنبحث بدلًا منه") : "“" + esc(q) + "”";
  const alt = []; /* always a search fallback under a saved video, and the other language's name when it differs */
  if (watch) alt.push(`<a class="tt-alt" href="${esc(TKX.discover(q))}" target="_blank" rel="noopener noreferrer" data-tk="alt" data-noi18n>${L("Video not playing? Find", "الفيديو لا يعمل؟ ابحث عن")} “${esc(q)}” ${L("on TikTok", "على تيك توك")}</a>`);
  if (typeof LANG !== "undefined") { const other = TKX.query(r, ar ? "en" : "ar"); if (other && other !== q) alt.push(`<a class="tt-alt" href="${esc(TKX.discover(other))}" target="_blank" rel="noopener noreferrer" data-tk="alt" data-noi18n dir="auto">${L("Also search", "ابحث أيضًا عن")} “<bdi lang="${ar ? "en" : "ar"}">${esc(other)}</bdi>”</a>`); }
  /* a copyable search phrase, for when TikTok will not open from a link (pasted into TikTok's own search) */
  alt.push(`<button class="tt-alt tt-copy" type="button" data-a="tkCopy" data-q="${esc(q)}" data-noi18n>${L("Copy the search words", "انسخ كلمات البحث")}: “<bdi>${esc(q)}</bdi>”</button>`);
  return `<a class="tt ${cls || ""}" href="${esc(TKX.href(r))}" target="_blank" rel="noopener noreferrer" data-a="tiktok" data-id="${r.id}" data-tk="${watch ? "video" : "search"}" data-noi18n>${TKI5}<span>${watch ? L("Watch on TikTok", "شاهد على تيك توك") : L("Find on TikTok", "ابحث على تيك توك")}</span><small dir="auto">${sub}</small></a>${alt.length ? `<div class="tt-alts">${alt.join("")}</div>` : ""}`;
}
const TK_BTN_RE = /<button class="tt[^"]*" data-a="tiktok" data-id="(-?\d+)">[\s\S]*?<\/button>/g;
const tkSwap = h => h.replace(TK_BTN_RE, (m, id) => { const r = RID[+id] || R_(+id); if (!r) return m; const cls = (m.match(/class="tt ([^"]*)"/) || [])[1] || ""; return tkLink(r, cls.trim()); });
/* recipe page: the TikTok link sits with the main actions (never folded away) */
{ const _dd = dDetail; dDetail = function () {
  let h = tkSwap(_dd.apply(this, arguments));
  const t = document.createElement("template"); t.innerHTML = h;
  const a = t.content.querySelector('a.tt[data-a="tiktok"]'), main = t.content.querySelector(".rd-main"), row = main && main.querySelector(".rq-row");
  if (a && main) { const alts = a.nextElementSibling && a.nextElementSibling.classList.contains("tt-alts") ? a.nextElementSibling : null; (row || main.lastElementChild).after(a); if (alts) a.after(alts); }
  /* clearer names for the saved-link controls: save, replace, remove */
  const d = document.createElement("div"); d.appendChild(t.content.cloneNode(true)); h = d.innerHTML;
  return h.replace(">Reset to search<", ">Remove saved video<").replace("✏️ Change your saved link", "✏️ Replace or remove your saved video").replace("Found the perfect TikTok? Save the link", "Save your favorite TikTok video for this recipe").replace(">Save link<", ">Save video link<");
}; }
{ const _bp = bookPages; bookPages = function () { return tkSwap(_bp.apply(this, arguments)); }; }
{ const _rc = rCook; rCook = function () { const v = _rc.apply(this, arguments); try { const b = $("#ckBody"); if (b) b.querySelectorAll('button.tt[data-a="tiktok"]').forEach(x => { const r = R_(+x.dataset.id); if (r) { const w = document.createElement("div"); w.innerHTML = tkLink(r, "ck-tk"); x.replaceWith(...w.childNodes); } }); } catch (e) {} return v; }; }
A.tkCopy = el => { const q = el.dataset.q || ""; const ar = typeof LANG !== "undefined" && LANG.cur() === "ar"; const done = () => toast((ar ? "تم النسخ: " : "Copied: ") + q + (ar ? " — الصقها في بحث تيك توك" : " — paste it into TikTok's search")); try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(q).then(done, () => { fallbackCopy(q); done(); }); else { fallbackCopy(q); done(); } } catch (e) { fallbackCopy(q); done(); } };
function fallbackCopy(q) { try { const t = document.createElement("textarea"); t.value = q; t.setAttribute("readonly", ""); t.style.cssText = "position:fixed;opacity:0;top:0"; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove(); } catch (e) {} }
/* anything that still calls the old functions (Home "Search TikTok", "Can't find it? Search on TikTok") opens the same
   kind of link, synchronously inside the tap */
function tkOpenUrl(u) {
  const a = document.createElement("a"); a.href = u; a.target = "_blank"; a.rel = "noopener noreferrer"; a.style.display = "none";
  document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 0);
}
tiktokSearch = function (q) { q = String(q || "").trim(); if (!q) return; tkOpenUrl(TKX.discover(q)); };
tiktokOpen = function (r) { if (r) tkOpenUrl(TKX.href(r)); };
tkUrl = function (r) { return TKX.href(r); };
/* links (<a>) are not intercepted by the app's click handler, so the browser opens them itself; this keeps a record for
   the tests and never cancels the tap */
const TKLOG = [];
document.addEventListener("click", e => { const a = e.target.closest && e.target.closest('a.tt, a.tt-alt'); if (a) TKLOG.push({ href: a.href, t: Date.now() }); }, true);

/* ===================================================================================================================
   2. Load more that stays tappable (search panel and Recipes tab)
   Results used to load automatically the moment the Load more button touched the screen, so the button jumped down
   just as a finger reached it and the tap could land on a recipe card instead. Now results load automatically only
   while the button is still below the screen (it starts 600 px early); once the button is on screen it waits for a
   tap, and loads by itself only after it has been in view for 1.2 s with no finger on the screen.
   =================================================================================================================== */
const TOUCH = { down: false, last: 0 };
["pointerdown", "touchstart"].forEach(t => document.addEventListener(t, () => { TOUCH.down = true; TOUCH.last = Date.now(); }, { capture: true, passive: true }));
["pointerup", "pointercancel", "touchend", "touchcancel"].forEach(t => document.addEventListener(t, () => { TOUCH.down = false; TOUCH.last = Date.now(); }, { capture: true, passive: true }));
function smartMore(btn, load, root) {
  if (!btn || !("IntersectionObserver" in window)) return null;
  let timer = 0;
  const visible = () => { const b = btn.getBoundingClientRect(); const top = root ? root.getBoundingClientRect().top : 0, bot = root ? root.getBoundingClientRect().bottom : innerHeight; return btn.isConnected && b.height > 0 && b.top < bot && b.bottom > top; };
  const io = new IntersectionObserver(es => {
    if (!es.some(x => x.isIntersecting) || !btn.isConnected) return;
    if (!visible()) { io.disconnect(); clearTimeout(timer); load(); return; }
    clearTimeout(timer);
    const wait = () => { timer = setTimeout(() => { if (!btn.isConnected) return; if (!visible()) return; if (TOUCH.down || Date.now() - TOUCH.last < 1200) { wait(); return; } io.disconnect(); load(); }, 1200); };
    wait();
  }, { root: root || null, rootMargin: "600px 0px" });
  io.observe(btn);
  return { stop() { io.disconnect(); clearTimeout(timer); } };
}
let SMORE = null;
watchMore = function () { try { if (SMORE) SMORE.stop(); SMORE = smartMore($("#dtMore"), () => { if ($("#dtMore")) A.dMore(); }, $("#sheet")); } catch (e) {} };
{ const _dm = A.dMore; A.dMore = function () { if (SMORE) SMORE.stop(); return _dm.apply(this, arguments); }; }

/* ===================================================================================================================
   3. The Recipes tab: the whole library in one place, separate from the animated Cookbook
   =================================================================================================================== */
const RS_KEY = "re-recipes-v1";
const RS_F0 = () => ({ cu: "", course: "", mn: "", method: "", time: 0, pantry: "", occ: "", fav: false, nu: false, eq: false, part: 0, meal: "", taste: "", roles: [], prot: [], diet: [], excl: [], bk: false, stew: false });
let RS = { q: "", chips: [], f: RS_F0(), sort: "rel", lim: 30, view: "grid", kind: "recipes" };
try { const s = JSON.parse(sessionStorage.getItem(RS_KEY) || "null"); if (s && s.f) RS = Object.assign(RS, s, { f: Object.assign(RS_F0(), s.f) }); } catch (e) {}
RS.show = "";   /* Stage 3c: "held" or "unchecked" while one of those two side lists is open; never kept between visits */
const RFX = () => typeof RF !== "undefined" ? RF : null;   /* rfilters.js: dish type, protein, diet and leave-out choices */
const rsSave = () => { try { sessionStorage.setItem(RS_KEY, JSON.stringify(RS)); } catch (e) {} };
/* the discovery functions read the global DS; the Recipes tab lends them its own state for the length of one call */
function withRS(fn) { const keep = DS; DS = RS; try { return fn(); } finally { DS = keep; } }
const rsMine = () => (S.mine || []).map(m => R_(m.id)).filter(Boolean);
/* RECIPES already holds your own recipes (syncMine adds them) and leaves out removed ones */
const rsPool = () => RECIPES.slice();
/* when each recipe joined the library, as far as the app records it: the v5.24.0 dessert collection (marked new), the
   v5.13 KochWiki translations, the v5.12 Wikibooks library, then the original collection; your own recipes count as
   newest. Within a group, higher numbers were added later. */
const LIB2IDS = (() => { const m = new Map(); try { if (typeof LIB2 !== "undefined") LIB2.forEach(a => { const id = Array.isArray(a) ? a[0] : a && a.id; const src = typeof LIB2_SRC !== "undefined" ? LIB2_SRC[id] : null; m.set(id, src && /kochwiki/.test(JSON.stringify(src)) ? 3 : 2); }); } catch (e) {} return m; })();
const addedRank = r => r.mine ? 5 : r.isNew ? 4 : LIB2IDS.get(r.id) || 1;
function rsCompute() {
  return withRS(() => {
    const q = String(RS.q || "").trim();
    let base;
    if (q) { base = baseResults(q); base.list = base.list.slice(); const ids = new Set(base.list.map(r => r.id)); const mq = norm(q); rsMine().forEach(r => { if (!ids.has(r.id) && norm(r.n + " " + (r.keys || []).join(" ")).includes(mq) && !(base.diet && HAS.check(r, base.diet.c))) base.list.push(r); }); }
    else base = { list: rsPool(), tags: [] };
    base.list = base.list.filter(r => !(S.hidden || []).includes(r.id));
    const rf = RFX(); if (rf) rf.fix(RS.f);
    let L = rf ? rf.raw(() => applyFilters(base.list)) : applyFilters(base.list);
    if (RS.f.eq && typeof missingEq === "function") L = L.filter(r => !missingEq(r).length);
    if (+RS.f.part) L = L.filter(r => (r.mine ? MINE_P : r.p) === +RS.f.part);
    /* Stage 3c: dish type, protein, diet and leave-out are answered by the filter engine from the classification tables.
       held = dish type not confirmed yet; unchecked = your own recipes whose ingredients do not settle the choice.
       Neither is ever listed as matching; both are counted against every other choice so they can be shown apart. */
    const mt = r => !(RS.f.meal || RS.f.taste) || MEALX.ok(r, RS.f.meal, RS.f.taste);
    const pool = L.filter(mt);   /* everything but the engine's choices: what the dish and protein chips count from */
    let held = [], unchecked = [];
    if (rf && rf.on(RS.f)) { const res = rf.apply(L, RS.f); L = res.list; held = res.held.filter(mt); unchecked = res.unchecked.filter(mt); }
    const pre = L; /* before the meal and taste choice, so their counts show what each would give */
    if (RS.f.meal || RS.f.taste) L = L.filter(mt);
    const matched = L.length;
    if (RS.show === "held" && held.length) L = held; else if (RS.show === "unchecked" && unchecked.length) L = unchecked; else RS.show = "";
    const two = r => rf ? rf.second(r, RS.f) : 0;
    /* browsing order never depends on what is saved: a saved recipe must stay under the finger, so Favorites are not sorted first here */
    const cookedN = r => (S.hist[r.id] || []).length + (isCooked(r.id) ? 1 : 0);
    L = RS.sort === "za" ? L.slice().sort((a, b) => b.n.localeCompare(a.n))
      : RS.sort === "rated" ? L.slice().sort((a, b) => (S.rating[b.id] || 0) - (S.rating[a.id] || 0) || a.n.localeCompare(b.n))
      : RS.sort === "cooked" ? L.slice().sort((a, b) => cookedN(b) - cookedN(a) || a.n.localeCompare(b.n))
      : RS.sort === "steps" ? L.slice().sort((a, b) => stepsOf(a).length - stepsOf(b).length || a.n.localeCompare(b.n))
      : RS.sort === "new" ? L.slice().sort((a, b) => addedRank(b) - addedRank(a) || b.id - a.id)
      : (RS.sort === "rel" && !q) ? L.slice().sort((a, b) => (two(a) - two(b)) || ((!!realImg(b)) - (!!realImg(a))) || a.n.localeCompare(b.n))
      : sortL(L, base);
    return { base, L, pre, pool, held, unchecked, matched, show: RS.show };
  });
}
let RLAST = null;
const RICON = '<path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M8 20a3 3 0 0 1 0-6h10M9 8h6M9 11h4"/>';
if (typeof ICONS !== "undefined") { ICONS.recipes = RICON; ICONS.grid = '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>'; ICONS.list = '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="5" cy="6" r="1.2"/><circle cx="5" cy="12" r="1.2"/><circle cx="5" cy="18" r="1.2"/>'; }
/* the large-photo card; the heart has its own 44 x 44 corner over the photo and plays the Enchanted Rose */
function rgCard(r) {
  const f = isFav(r.id), u = realImg(r);
  return `<div class="rg-card" data-a="dOpen" data-id="${r.id}" role="button" tabindex="0" aria-label="${esc(r.n)}"><div class="rg-ph">${u ? `<img src="${u}" alt="" loading="lazy" decoding="async">` : art(r)}</div><div class="rg-b"><b class="rg-n">${esc(r.n)}</b><span class="rg-m">${esc(subOf(r))}${r.cu ? " · " + esc(r.cu) : ""}${r.t ? " · " + tShort(r) : ""}</span>${avail(r)}</div><button class="dt-h rg-h${f ? " on" : ""}" data-a="dFav" data-id="${r.id}" aria-pressed="${f}" aria-label="${f ? "Remove from favorites" : "Save to favorites"}">${ic("heart")}</button></div>`;
}
const rsNo = n => n ? `<i class="rs-no" data-noi18n aria-hidden="true">${n}</i>` : "";
const rsCard0 = (r, n) => { if (RS.view === "list") return rcard(r).replace(/^(<[^>]*>)/, "$1" + rsNo(n)).replace(/^<div class="dt-card"/, '<div class="dt-card rs-numd"'); return rgCard(r).replace(/^(<[^>]*>)/, "$1" + rsNo(n)); };
/* on this tab a card's dish type comes from the dish-type table (nothing is shown for a recipe still held for review) */
const rsCard = (r, n) => { const rf = RFX(); return rf ? rf.wrap(() => rsCard0(r, n)) : rsCard0(r, n); };
const rsCount = (n, shown) => n > shown ? `Showing ${shown} of ${n} recipes` : `${n} recipe${n === 1 ? "" : "s"}`;
const RS_ENG = ["roles", "prot", "diet", "excl", "bk", "stew"];
const rsActive = () => Object.entries(RS.f).filter(([k, v]) => v && k !== "meal" && k !== "taste" && !RS_ENG.includes(k) && !(k === "time" && !+v) && !(k === "part" && !+v)).length + (RFX() ? RFX().inPanel(RS.f) : 0);
/* the dish, protein and diet chips are visible choices of their own, like the meal row: not counted on the Filters button */
const rsChosen = () => RFX() ? RFX().chosen(RS.f) : 0;
function rsFilters(base, pool) {
  let h = withRS(() => filtersPanel(base));
  const rf = RFX();
  if (rf && rf.eng()) {   /* the two older lists are replaced by the dish and protein chips above the results */
    h = h.replace(/<label>Dish type<select[\s\S]*?<\/select><\/label>\n?/, "").replace(/<label>Main ingredient<select[\s\S]*?<\/select><\/label>\n?/, "");
    h = h.replace('<div class="row g8" style="margin-top:6px">', () => rf.panel(pool || [], RS.f) + '<div class="row g8" style="margin-top:6px">').replace(/(<div class="dt-filt" id="dtFilt">\n?)/, (m, a) => a + rf.panelTop(RS.f));
  }
  h = h.replace(/data-ch="dF"/g, 'data-ch="rF"').replace(/data-ch="dFav"/g, 'data-ch="rFav"').replace(/data-a="dFiltClose"/g, 'data-a="rFiltClose"').replace(/data-a="dFiltReset"/g, 'data-a="rFiltReset"').replace('id="dtFilt"', 'id="rsFilt"');
  const parts = [1, 2, 3, 4, 5, 6, 7, 8].filter(p => p < MINE_P || rsMine().length);
  const extra = `<label>Cookbook part<select class="inp" data-ch="rF" data-k="part">${opt(0, RS.f.part, "All parts")}${parts.map(p => opt(p, RS.f.part, stripLab(PARTS[p]))).join("")}</select></label>
<label class="toggle" style="padding:0"><span class="sw"><input type="checkbox" data-ch="rEq" ${RS.f.eq ? "checked" : ""}><span></span></span>Only what my kitchen can make</label>
<label class="toggle" style="padding:0"><span class="sw"><input type="checkbox" data-ch="rNew" ${RS.f.nu ? "checked" : ""}><span></span></span>Recently added only</label>`;
  return h.replace('<label class="toggle"', extra + '<label class="toggle"');
}
let RFOPEN = false;
function rsResults() {
  const { base, L, pre, pool } = RLAST = rsCompute();
  const rf = RFX(), rfOn = !!(rf && rf.eng());
  const n = L.length, shown = Math.min(n, Math.max(30, RS.lim));
  const chips = withRS(() => chipList(base));
  /* categories: dish types with their counts in the current results */
  const cc = {}; if (!rfOn) withRS(() => applyFilters(base.list, "course")).forEach(r => tagsOf(r).forEach(k => { if (DTAG[k] && DTAG[k][0] === "course") cc[k] = (cc[k] || 0) + 1; }));
  const cats = Object.keys(DTAG).filter(k => DTAG[k][0] === "course" && cc[k]);
  const ar = typeof LANG !== "undefined" && LANG.cur() === "ar", ML = (en, a) => ar ? a : en;
  const mc = {}, tc = {}; MEALX.MEALS.forEach(([k]) => mc[k] = pre.filter(r => MEALX.ok(r, k, RS.f.taste)).length); MEALX.TASTES.forEach(([k]) => tc[k] = pre.filter(r => MEALX.ok(r, RS.f.meal, k)).length);
  const mealRow = `<div class="rs-meals" role="group" aria-label="${ML("Meal and taste", "الوجبة والطعم")}" data-noi18n><button class="chip rs-m${!RS.f.meal ? " on" : ""}" data-a="rMeal" data-k="" aria-pressed="${!RS.f.meal}">${ML("Any meal", "أي وجبة")}</button>${MEALX.MEALS.map(([k, en, a]) => `<button class="chip rs-m${RS.f.meal === k ? " on" : ""}" data-a="rMeal" data-k="${k}" aria-pressed="${RS.f.meal === k}">${ML(en, a)} <span class="dt-c">${mc[k]}</span></button>`).join("")}<span class="rs-sep" aria-hidden="true"></span>${MEALX.TASTES.map(([k, en, a]) => `<button class="chip rs-t${RS.f.taste === k ? " on" : ""}" data-a="rTaste" data-k="${k}" aria-pressed="${RS.f.taste === k}">${ML(en, a)} <span class="dt-c">${tc[k]}</span></button>`).join("")}</div>`;
  const catRow = rfOn ? rf.rows(pool, RS.f) : `<div class="rs-cats" role="group" aria-label="Categories"><button class="chip${!RS.f.course ? " on" : ""}" data-a="rCat" data-k="" aria-pressed="${!RS.f.course}">All</button>${cats.map(k => `<button class="chip${RS.f.course === k ? " on" : ""}" data-a="rCat" data-k="${k}" aria-pressed="${RS.f.course === k}">${esc(DTAG[k][1])} <span class="dt-c">${cc[k]}</span></button>`).join("")}</div>`;
  const sel = RS.chips.map(k => `<button class="chip on" data-a="rChip" data-k="${k}" aria-pressed="true">${esc(DTAG[k][1])} ✕</button>`).join("");
  const sub = chips.filter(([k]) => DTAG[k][0] !== "course").map(([k, c]) => `<button class="chip" data-a="rChip" data-k="${k}" aria-pressed="false">${esc(DTAG[k][1])} <span class="dt-c">${c}</span></button>`).join("");
  const af = rsActive();
  const q = String(RS.q || "").trim();
  return `${mealRow}${catRow}${sel || sub ? `<div class="dt-chips rs-sub" role="group" aria-label="Subcategories">${sel}${sub}</div>` : ""}
<div class="dt-bar rs-bar"><button class="btn sm ghost dt-fb" data-a="rFilt" aria-expanded="${RFOPEN}">Filters${af ? ` <b class="dt-badge">${af}</b>` : ""}</button>
<label class="dt-sort"><span class="sr">Sort</span><select class="inp" data-ch="rSort" aria-label="Sort recipes">${opt("rel", RS.sort, "Most relevant")}${opt("alpha", RS.sort, "A to Z")}${opt("quick", RS.sort, "Cooking time")}${opt("new", RS.sort, "Newest additions")}${opt("pantry", RS.sort, "Best pantry match")}${opt("fewest", RS.sort, "Fewest ingredients")}${opt("steps", RS.sort, "Fewest steps")}${opt("rated", RS.sort, "Highest rated by you")}${opt("cooked", RS.sort, "Most cooked")}${opt("za", RS.sort, "Z to A")}</select></label>
<span class="rs-view" role="group" aria-label="Layout"><button class="rs-vb${RS.view === "grid" ? " on" : ""}" data-a="rView" data-v="grid" aria-pressed="${RS.view === "grid"}" aria-label="Large photos">${ic("grid")}</button><button class="rs-vb${RS.view === "list" ? " on" : ""}" data-a="rView" data-v="list" aria-pressed="${RS.view === "list"}" aria-label="List">${ic("list")}</button></span></div>
${RFOPEN ? rsFilters(base, pool) : ""}
<p class="mut small dt-count rs-count" aria-live="polite">${rsCount(n, shown)}</p>${typeof HAS !== "undefined" ? HAS.line(base.diet, RS.q) : ""}${rfOn ? rf.notes(RLAST) : ""}
<div class="${RS.view === "list" ? "dt-list" : "rg-grid"}" id="rsList">${L.slice(0, shown).map((r, i) => rsCard(r, i + 1)).join("")}</div>
${n > shown ? `<button class="btn ghost full dt-more" data-a="rMore" id="rsMore">Load more recipes<small>${n - shown} more recipe${n - shown === 1 ? "" : "s"} available</small></button>` : ""}
${!n ? `<div class="empty">Nothing matches all of these. <button class="link" data-a="rFiltReset">Clear filters</button>${q ? `<br><a class="tt-alt" href="${esc(TKX.discover(q))}" target="_blank" rel="noopener noreferrer">Find “${esc(q)}” on TikTok</a>` : ""}</div>` : ""}`;
}
function rsRecent() {
  if (String(RS.q || "").trim() || rsActive() || rsChosen() || RS.chips.length || RS.f.meal || RS.f.taste) return "";
  const L = RECIPES.filter(r => r.isNew && !(S.hidden || []).includes(r.id));
  if (!L.length) return "";
  return `<section class="rs-new"><div class="row sb"><h3>Recently added</h3><button class="link" data-a="rNewAll">See all ${L.length}</button></div><div class="rs-strip">${L.slice(0, 14).map(r => RFX() ? RFX().wrap(() => rgCard(r)) : rgCard(r)).join("")}</div></section>`;
}
V.recipes = function () {
  const bc = Object.keys(S.basket).length;
  return `<h1 class="h1">Recipes</h1>
${bc ? `<div class="card row sb rs-basket"><span><b>${bc}</b> recipe${bc > 1 ? "s" : ""} selected for groceries</span><span class="row" style="gap:4px"><button class="btn sm" data-a="go" data-t="groceries">Groceries →</button><button class="btn sm ghost" data-a="clearBasket">Clear</button></span></div>` : ""}
<form class="rs-search" data-f="rsS" role="search"><input class="search" id="rq5" type="search" enterkeyhint="search" autocomplete="off" placeholder="Search recipes, ingredients or cuisines" aria-label="Search recipes" value="${esc(RS.q)}"></form>
<div class="rs-acts"><button class="chip" data-a="addMine">${ic("plus")} Add a recipe</button><button class="chip" data-a="lCols">Collections</button><button class="chip" data-a="go" data-t="cookbook">${ic("book")} Open the Cookbook</button><button class="chip" data-a="tkSearch">${TKI5} Search TikTok</button></div>
${rsRecent()}<section class="rs-res" id="rsRes">${rsResults()}</section>`;
};
{ const _fg = fillGrid; fillGrid = function () { if (!document.getElementById("rgrid")) return; return _fg.apply(this, arguments); }; }
let RMORE = null;
function rsWatch() { try { if (RMORE) RMORE.stop(); RMORE = smartMore($("#rsMore"), () => { if ($("#rsMore")) A.rMore(); }, null); } catch (e) {} }
function rsRefresh(top) {
  const box = $("#rsRes"); if (!box || tab !== "recipes") return;
  const y = scrollY; box.innerHTML = rsResults();
  const nw = document.querySelector(".rs-new"), want = rsRecent();
  if (nw && !want) nw.remove(); else if (!nw && want) box.insertAdjacentHTML("beforebegin", want);
  if (top) { const t = box.getBoundingClientRect().top + scrollY - 70; if (scrollY > t) scrollTo(0, Math.max(0, t)); } else scrollTo(0, y);
  rsSave(); rsWatch(); try { favSync(box); } catch (e) {}
}
const rsReset = () => { RS.lim = 30; RS.show = ""; };
A.rMeal = el => { RS.f.meal = RS.f.meal === el.dataset.k ? "" : el.dataset.k; rsReset(); rsRefresh(true); };
A.rTaste = el => { RS.f.taste = RS.f.taste === el.dataset.k ? "" : el.dataset.k; rsReset(); rsRefresh(true); };
A.rCat = el => { RS.f.course = el.dataset.k; RS.chips = RS.chips.filter(k => DTAG[k][0] !== "course"); rsReset(); rsRefresh(true); };
A.rChip = el => { const k = el.dataset.k, i = RS.chips.indexOf(k); if (i >= 0) RS.chips.splice(i, 1); else RS.chips.push(k); rsReset(); rsRefresh(true); };
A.rFilt = () => { RFOPEN = !RFOPEN; rsRefresh(); };
A.rFiltClose = () => { RFOPEN = false; rsRefresh(true); };
A.rFiltReset = () => { RS.f = RS_F0(); RS.chips = []; rsReset(); rsRefresh(true); };
A.rView = el => { RS.view = el.dataset.v === "list" ? "list" : "grid"; rsRefresh(); };
A.rNewAll = () => { RS.f.nu = true; RS.sort = "new"; rsReset(); rsRefresh(true); };
A.rMore = () => {
  if (RMORE) RMORE.stop();
  const list = $("#rsList"); if (!list || !RLAST) { RS.lim += 30; rsRefresh(); return; }
  const have = list.children.length, n = RLAST.L.length, add = RLAST.L.slice(have, have + 30);
  list.insertAdjacentHTML("beforeend", add.map((r, i) => rsCard(r, have + i + 1)).join("")); RS.lim = have + add.length; rsSave();
  const c = document.querySelector("#rsRes .rs-count"); if (c) c.textContent = rsCount(n, RS.lim);
  const m = $("#rsMore"); if (m) { if (n > RS.lim) m.innerHTML = `Load more recipes<small>${n - RS.lim} more recipe${n - RS.lim === 1 ? "" : "s"} available</small>`; else m.remove(); }
  try { favSync(list); } catch (e) {}
  rsWatch();
};
document.addEventListener("change", e => {
  const el = e.target; if (!el || !el.dataset) return;
  const ch = el.dataset.ch;
  if (ch === "rF") { const k = el.dataset.k; RS.f[k] = (k === "time" || k === "part") ? +el.value : el.value; rsReset(); rsRefresh(); }
  else if (ch === "rFav") { RS.f.fav = el.checked; rsReset(); rsRefresh(); }
  else if (ch === "rEq") { RS.f.eq = el.checked; rsReset(); rsRefresh(); }
  else if (ch === "rNew") { RS.f.nu = el.checked; rsReset(); rsRefresh(); }
  else if (ch === "rSort") { RS.sort = el.value; rsReset(); rsRefresh(true); }
});
let RQT = 0;
document.addEventListener("input", e => { if (e.target && e.target.id === "rq5") { const v = e.target.value; clearTimeout(RQT); RQT = setTimeout(() => { if (norm(v) !== norm(RS.q)) { RS.chips = []; rsReset(); } RS.q = v; rsRefresh(); }, 220); } }, true);
document.addEventListener("submit", e => { if (e.target && e.target.dataset && e.target.dataset.f === "rsS") { e.preventDefault(); e.stopImmediatePropagation(); const i = $("#rq5"); if (i) { i.blur(); RS.q = i.value; rsReset(); rsRefresh(true); } } }, true);
/* the tab: after Home, before the Cookbook */
if (!TABS.some(t => t[0] === "recipes")) TABS.splice(1, 0, ["recipes", ic("recipes"), "Recipes"]);
/* coming back to the tab rebuilds exactly the results that were loaded, then the saved scroll position is restored by
   the existing tab-position code (discover.js keeps TABY for "recipes"); the Load more watcher starts after each draw */
{ const _r = render; render = function () { const v = _r.apply(this, arguments); if (tab === "recipes") { rsWatch(); try { favSync($("#view")); } catch (e) {} } return v; }; }

/* a heart tapped on the Recipes tab changes in place: the page is not rebuilt (it would jump and lose the tapped heart) */
let FAVTAP = false;
{ const _after = after; after = function () { if (FAVTAP && tab === "recipes" && !sheetKind) { try { favSync(document); favTab(); } catch (e) {} return; } return _after.apply(this, arguments); }; }
{ const _dFav = A.dFav; A.dFav = function (el) { const inTab = tab === "recipes" && !sheetKind && !!(el && el.closest && el.closest("#rsRes, .rs-new")); FAVTAP = inTab; let r; try { r = _dFav.apply(this, arguments); } finally { FAVTAP = false; } if (inTab && RS.f.fav) setTimeout(() => { if (tab === "recipes") rsRefresh(); }, 400); return r; }; }
window.V525 = { TK: TKX, tkLink, smartMore, TOUCH, TKLOG, RS: () => RS, rsCompute, rsPool, addedRank, withRS };
if (/[?&]selftest=v525/.test(location.search)) (f => window.APP_READY ? f() : addEventListener("app-ready", f, { once: true }))(() => { const b = document.createElement("script"); b.src = "selftest-v525.js?v=" + Date.now(); document.body.appendChild(b); });

/* ===================================================================================================================
   v5.25.1: keeping your place in a long Recipes list.
   Every card carries its number in the current results. After scrolling past the search box, a button at the bottom
   shows where you are ("Recipe 214 of 5306") and jumps to the top; once you are at the top, the same spot becomes
   "Back to recipe 214", which returns to exactly where you were. Searching or filtering starts a new list and clears it.
   =================================================================================================================== */
const RP = { el: null, back: null, raf: 0 };
const rpAr = () => typeof LANG !== "undefined" && LANG.cur() === "ar";
function rpNow() {
  const list = document.getElementById("rsList"); if (!list) return 0;
  for (const c of list.children) { if (c.getBoundingClientRect().bottom > 90) { const i = c.querySelector(".rs-no"); return i ? +i.textContent : 0; } }
  return 0;
}
function rpEnsure() {
  if (RP.el) return RP.el;
  const b = document.createElement("button"); b.type = "button"; b.className = "rs-jump"; b.hidden = true; b.setAttribute("data-noi18n", "");
  b.addEventListener("click", () => {
    if (RP.mode === "back" && RP.back) { const y = RP.back.y; RP.back = null; scrollTo({ top: y, behavior: "auto" }); }
    else { RP.back = { y: scrollY, n: rpNow() }; scrollTo({ top: 0, behavior: "auto" }); }
    rpUpdate();
  });
  document.body.appendChild(b); return (RP.el = b);
}
function rpUpdate() {
  RP.raf = 0; const b = rpEnsure(), ar = rpAr();
  const on = tab === "recipes" && !sheetKind && !!document.getElementById("rsList");
  if (!on) { b.hidden = true; return; }
  const tb = document.getElementById("tabs"); b.style.bottom = ((tb ? tb.offsetHeight : 64) + 12) + "px";
  const total = RLAST && RLAST.L ? RLAST.L.length : 0;
  if (scrollY > 700) {
    const n = rpNow(); RP.mode = "top"; b.hidden = false;
    b.textContent = ar ? `↑ إلى البحث · وصفة ${n} من ${total}` : `↑ Search · recipe ${n} of ${total}`;
    b.setAttribute("aria-label", ar ? "العودة إلى أعلى القائمة للبحث" : "Jump to the top to search");
  } else if (RP.back && RP.back.y - scrollY > 500) {
    RP.mode = "back"; b.hidden = false;
    b.textContent = ar ? `↓ العودة إلى الوصفة ${RP.back.n}` : `↓ Back to recipe ${RP.back.n}`;
    b.setAttribute("aria-label", ar ? "العودة إلى مكانك في القائمة" : "Return to where you were in the list");
  } else { if (RP.back && Math.abs(RP.back.y - scrollY) <= 500 && scrollY < 700) RP.back = null; b.hidden = true; }
}
addEventListener("scroll", () => { if (!RP.raf) RP.raf = requestAnimationFrame(rpUpdate); }, { passive: true });
{ const _rr = rsRefresh; rsRefresh = function () { RP.back = null; const v = _rr.apply(this, arguments); rpUpdate(); return v; }; }
{ const _rn = render; render = function () { const v = _rn.apply(this, arguments); if (tab !== "recipes") RP.back = null; rpUpdate(); return v; }; }
