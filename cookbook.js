/* v5.24 cookbook: continuous page turning, reading position, bookmarks in the book, richer contents, TikTok everywhere.
   Loaded after discover.js. Everything extends the existing book (app.js, bookcontents.js, bookwindow.js); the page-flip
   engine, page arithmetic and the bounded page window are unchanged. */
"use strict";
/* the dessert sections now come from the shared classifier: rebuild the book order once it exists */
try { ORG.reset(); if (typeof FLAT !== "undefined") FLAT = null; if (typeof _CS !== "undefined") _CS = null; } catch (e) {}

/* ============ 1. swipe anywhere in the book ============
   Cause found in v5.24: the page-flip engine ignores a touch that starts on a button or link (clickEventForward), and the
   Contents page and recipe pages are mostly buttons and links, so a swipe there did nothing until something was tapped
   and the reader landed on a plainer page. Slow swipes (longer than the engine's swipe window) were ignored as well.
   This listener watches every touch in the book: a clearly horizontal swipe that the engine did not turn becomes a page
   turn. Vertical movement (scrolling a long recipe) never turns a page. */
(() => {
  let sx = 0, sy = 0, t0 = 0, p0 = 0, on = false;
  const open = () => $("#book") && $("#book").classList.contains("open");
  document.addEventListener("touchstart", e => {
    if (!open() || !e.target.closest || !e.target.closest("#stage") || e.touches.length > 1) { on = false; return; }
    const t = e.touches[0]; sx = t.clientX; sy = t.clientY; t0 = Date.now(); on = true; p0 = pf ? pf.getCurrentPageIndex() : 0;
  }, { capture: true, passive: true });
  document.addEventListener("touchend", e => {
    if (!on) return; on = false;
    const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy, dt = Date.now() - t0;
    if (Math.abs(dx) < 45 || Math.abs(dx) < 1.7 * Math.abs(dy) || dt > 1200) return;
    const tryTurn = (n) => { if (!pf) return; let s = "read"; try { s = pf.getState(); } catch (x) {} if (s !== "read") { if (n < 8) setTimeout(() => tryTurn(n + 1), 120); return; } if (pf.getCurrentPageIndex() !== p0) return; if (dx < 0) A.bkNext ? A.bkNext() : pf.flipNext(); else A.bkPrev ? A.bkPrev() : pf.flipPrev(); };
    setTimeout(() => tryTurn(0), 140);
  }, { capture: true, passive: true });
})();

/* ============ 2. where am I: page labels and the saved reading position ============ */
const FRONT = ["Cover", "Welcome", "Contents"];
/* keep the page, chapter and scroll details when the same recipe is saved again */
const _saveResume_c = saveResume;
saveResume = function (part, id) { const old = S.resume; const r = _saveResume_c.apply(this, arguments); if (old && S.resume && old.id === S.resume.id) for (const k of ["page", "side", "pos", "ch", "chn", "scroll"]) if (old[k] !== undefined && S.resume[k] === undefined) S.resume[k] = old[k]; return r; };
const _syncCnt_c = syncCnt;
syncCnt = function (p) {
  const r = _syncCnt_c.apply(this, arguments);
  try {
    if (p < PG0 && $("#bkCnt")) $("#bkCnt").textContent = FRONT[p] || "Cover";
    const k = Math.floor((p - PG0) / 2);
    if (p >= PG0 && k < BL.length && S.resume && S.resume.id === BL[k].id) {
      const B = bookPart ? null : ORG.book(); const ch = B ? B.chapters.find(c => c.secs.some(s => s.ids.includes(BL[k].id))) : null;
      Object.assign(S.resume, { page: p, side: (p - PG0) % 2, pos: k, ch: ch ? ch.k : "", chn: ch ? ch.n : "" });
      if (!S.resume.scroll || S.resume.scroll.id !== BL[k].id) S.resume.scroll = { id: BL[k].id, y: 0 };
      save();
    }
  } catch (e) {}
  return r;
};
/* remember how far down a recipe page was scrolled */
let scrT = 0;
document.addEventListener("scroll", e => {
  const el = e.target; if (!el || !el.classList || !el.classList.contains("scr") || !el.closest("#stage")) return;
  clearTimeout(scrT); scrT = setTimeout(() => { try { const k = pf ? Math.floor((pf.getCurrentPageIndex() - PG0) / 2) : -1; if (k >= 0 && BL[k] && S.resume && S.resume.id === BL[k].id) { S.resume.scroll = { id: BL[k].id, y: Math.round(el.scrollTop) }; save(); } } catch (x) {} }, 250);
}, true);
/* the recipe a saved position points to; if it was removed, the nearest page that still exists */
function resumeTarget() {
  const R = S.resume; if (!R) return null;
  const okId = id => RID[id] && !(S.hidden || []).includes(id);
  if (okId(R.id)) return { id: R.id, exact: true };
  const L = bookList(0); if (!L.length) return null;
  const k = Math.max(0, Math.min(L.length - 1, +R.pos || 0)); return { id: L[k].id, exact: false };
}
function restoreReading(t) {
  const y0 = S.resume && S.resume.scroll && S.resume.scroll.id === t.id ? S.resume.scroll.y : 0;
  openBook(S.resume && S.resume.part && t.exact ? S.resume.part : 0, t.id);
  const want = S.resume && S.resume.side === 1 && t.exact;
  setTimeout(() => {
    try {
      const k = BL.findIndex(r => r.id === t.id); if (k < 0) return;
      if (want && innerWidth <= innerHeight) { pf.turnToPage(pageOf(k) + 1); syncCnt(pageOf(k) + 1); }
      const y = y0; if (y && S.resume) S.resume.scroll = { id: t.id, y };
      if (y) { let n = 0; const put = () => { const sc = [...document.querySelectorAll("#stage .scr")].find(el => el.querySelector(`[data-a="tiktok"][data-id="${t.id}"]`) && el.getBoundingClientRect().width > 0); if (sc) { sc.scrollTop = y; if (Math.abs(sc.scrollTop - y) < 4) return; } if (++n < 16) setTimeout(put, 250); }; setTimeout(put, 300); }
    } catch (e) {}
  }, 450);
  if (!t.exact) toast("That recipe was removed, so the book opens at the nearest page");
}

/* ============ 3. "Continue where you left off?" when the book is opened ============ */
let bookClosedAt = 0, popShown = false;
const _closeBook_c = closeBook; closeBook = function () { bookClosedAt = Date.now(); A.bkPopX(); return _closeBook_c.apply(this, arguments); };
const _openBook_c = openBook;
openBook = function (part, startId) {
  const r = _openBook_c.apply(this, arguments);
  try {
    const t = !startId && !part && !(typeof MYB !== "undefined" && MYB) && resumeTarget();
    /* only when the book is opened fresh, not when it was closed a moment ago or is already being read */
    if (t && Date.now() - bookClosedAt > 60000 && (S.resume.page || 0) >= PG0) setTimeout(() => showResumePop(t), 500);
  } catch (e) {}
  return r;
};
function showResumePop(t) {
  if (!$("#book").classList.contains("open") || $("#bkPop")) return;
  if (pf && pf.getCurrentPageIndex() > 0) return; /* already turned pages */
  const r = RID[t.id]; if (!r) return;
  const u = realImg(r);
  const d = document.createElement("div"); d.id = "bkPop"; d.className = "bkpop-w";
  d.innerHTML = `<div class="bkpop" role="dialog" aria-modal="true" aria-labelledby="bkPopT"><div class="bkpop-top"><b id="bkPopT">Continue where you left off?</b><button class="wn-x" data-a="bkPopX" aria-label="Close">${ic("x")}</button></div>
<div class="bkpop-r">${u ? `<img src="${u}" alt="" class="bkpop-img">` : `<span class="bkpop-img dt-none"></span>`}<div><b>${esc(r.n)}</b><small>${esc(S.resume.chn || subOf_(r))}${t.exact ? "" : " · nearest page to where you were"}</small></div></div>
<div class="wn-act"><button class="btn gold full" data-a="bkPopGo">Continue reading</button><button class="btn ghost full" data-a="bkPopStart">Start from the beginning</button><button class="btn ghost full" data-a="bkPopToc">Open the Contents</button></div></div>`;
  d.dataset.id = t.id; d.dataset.exact = t.exact ? "1" : "";
  $("#book").appendChild(d); $("#book").classList.add("bkpop-on");
  /* start below the book's top bar so no control is covered */
  try { const bar = document.querySelector("#book .bk-bar"); const top = bar ? Math.max(0, bar.getBoundingClientRect().bottom - $("#book").getBoundingClientRect().top) : 0; d.style.top = top + "px"; } catch (e) {}
}
/* using the book's own controls (Contents, recipe picker, arrows, Exit) answers the question: the popup closes */
document.addEventListener("click", e => { if ($("#bkPop") && e.target.closest && e.target.closest("#book .bk-bar, #book .bk-nav")) A.bkPopX(); }, true);
document.addEventListener("change", e => { if ($("#bkPop") && e.target.closest && e.target.closest("#book .bk-bar")) A.bkPopX(); }, true);
const subOf_ = r => { try { return ORG.tags(r).chapter; } catch (e) { return ""; } };
A.bkPopX = () => { const p = $("#bkPop"); if (p) p.remove(); $("#book").classList.remove("bkpop-on"); };
A.bkPopStart = () => A.bkPopX();
A.bkPopGo = () => { const p = $("#bkPop"); const t = { id: +p.dataset.id, exact: !!p.dataset.exact }; A.bkPopX(); restoreReading(t); };
A.bkPopToc = () => { A.bkPopX(); if (pf) { pf.turnToPage(2); syncCnt(2); } };

/* ============ 4. bookmark ribbon on every recipe page, and bookmarks in the Contents ============ */
function ribbons() {
  document.querySelectorAll("#stage .scr").forEach(sc => {
    const tk = sc.querySelector('[data-a="tiktok"][data-id]'); if (!tk) return;
    const id = +tk.dataset.id; let b = sc.querySelector(".bk-rib");
    if (!b) { b = document.createElement("button"); b.className = "bk-rib"; b.dataset.a = "bm"; b.dataset.id = id; sc.prepend(b); }
    const on = isBm(id); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); b.setAttribute("aria-label", on ? "Remove bookmark" : "Bookmark this page"); b.innerHTML = ic("bookmark");
  });
}
const _refreshBook_c = refreshBook; refreshBook = function () { const r = _refreshBook_c.apply(this, arguments); try { ribbons(); } catch (e) {} return r; };
const _bm_c = A.bm; A.bm = (el, e) => { const r = _bm_c(el, e); try { ribbons(); if (sheetKind === "toc") sheetOpenKeep(false); } catch (x) {} return r; };
A.bmDel = el => { const id = +el.dataset.id; S.bm = (S.bm || []).filter(x => x !== id); save(); toast("Bookmark removed"); try { ribbons(); } catch (e) {} if (sheetKind === "toc") sheetOpenKeep(false); };
/* open a recipe at its page in the animated book (closing whatever sheet is open) */
A.bkOpenAt = el => { const id = +el.dataset.id; sheetKind = null; closeSheet(); if ($("#book").classList.contains("open")) { const k = BL.findIndex(r => r.id === id); if (k >= 0) { pf.turnToPage(pageOf(k)); syncCnt(pageOf(k)); return; } } openBook(0, id); };

/* ============ 5. Contents: bookmarks, continue reading, occasions, thumbnails and page numbers ============ */
const thumbS = r => { const u = realImg(r); return u ? `<img class="toc-th" src="${u}" alt="" loading="lazy" decoding="async" width="44" height="44">` : `<span class="toc-th dt-none"></span>`; };
function pageNo(id) { try { const B = ORG.book(); const k = B.pos.get(id); return k == null ? "" : pageOf(k) + 1; } catch (e) { return ""; } }
const _tocHTML_c = tocHTML;
tocHTML = function (open) {
  let h = _tocHTML_c.apply(this, arguments);
  /* every recipe row: thumbnail, title, details and its page in the book */
  h = h.replace(/<button class="prow toc-r" data-a="gOpen" data-id="(\d+)"><span class="pn">([\s\S]*?)<\/span><small class="mut">([\s\S]*?)<\/small><\/button>/g, (m, id, n, sm) => { const r = RID[+id]; if (!r) return m; const pg = pageNo(+id); return `<div class="toc-row">${thumbS(r)}<button class="toc-rn" data-a="gOpen" data-id="${id}"><span class="pn">${n}</span><small class="mut">${sm}</small></button>${pg ? `<button class="toc-pg" data-a="bkOpenAt" data-id="${id}" aria-label="Open page ${pg} in the book">p. ${pg}</button>` : ""}</div>`; });
  const bms = (Array.isArray(S.bm) ? S.bm : []).filter(id => RID[id] && !(S.hidden || []).includes(id));
  const t = resumeTarget();
  const cont = t && RID[t.id] ? `<button class="toc-cont" data-a="bkPopGoFrom" data-id="${t.id}">${thumbS(RID[t.id])}<span><small>Continue reading</small><b>${esc(RID[t.id].n)}</b></span></button>` : "";
  const bmH = `<details class="toc-c toc-bm" ${bms.length ? "open" : ""}><summary>${ic("bookmark")} <b>Bookmarks</b> <span class="mut small">${bms.length}</span></summary>${bms.length ? bms.map(id => { const r = RID[id]; return `<div class="toc-row">${thumbS(r)}<button class="toc-rn" data-a="bkOpenAt" data-id="${id}"><span class="pn">${esc(r.n)}</span><small class="mut">${esc(subOf_(r))}${pageNo(id) ? " · p. " + pageNo(id) : ""}</small></button><button class="toc-pg" data-a="bmDel" data-id="${id}" aria-label="Remove bookmark">${ic("x")}</button></div>`; }).join("") : `<p class="mut small">Tap the ribbon on any recipe page in the book to bookmark it. Bookmarks are separate from Favorites.</p>`}</details>`;
  const occ = `<details class="toc-c"><summary>${ic("cal")} <b>Holidays & occasions</b> <span class="mut small">${OCC.length}</span></summary><div class="dt-occs" style="padding:8px 0">${OCC.map(([k, n]) => `<button class="chip" data-a="tocOcc" data-k="${k}">${esc(n)}</button>`).join("")}</div><p class="mut small">Each recipe stays in its own chapter; these collections only gather them.</p></details>`;
  return h.replace('<div id="tocList" style="margin-top:8px">', `${cont}${bmH}${occ}<div id="tocList" style="margin-top:8px">`);
};
A.bkPopGoFrom = el => { const id = +el.dataset.id; sheetKind = null; closeSheet(); const t = resumeTarget(); restoreReading(t && t.id === id ? t : { id, exact: true }); };
A.tocOcc = el => { DS.f.occ = el.dataset.k; DS.chips = []; DS.q = ""; DS.lim = 30; if ($("#book").classList.contains("open")) closeBook(); openDisc(); };
/* the Contents page inside the book links to bookmarks, occasions and search too */
const _bookToc_c = bookTocHTML;
bookTocHTML = function () { return _bookToc_c.apply(this, arguments).replace('<div class="btoc-more">', '<div class="btoc-more"><button data-a="tocOpen">Bookmarks and Continue reading</button><button data-a="occAll">Holidays & occasions</button>'); };

/* ============ 6. TikTok on every recipe ============
   No curated video links are shipped, so every recipe gets "Find on TikTok" with a dish-specific search; a video link you
   save on a recipe (or own recipe) becomes "Watch on TikTok". Nothing is invented and no TikTok account or key is needed. */
function tkQuery(r) {
  const n = String(r.n || "").replace(/\s+/g, " ").trim();
  /* recipes titled "Native name (English description)" search by the native name */
  const m = n.match(/^([^()]+?)\s*\(([^()]+)\)\s*$/);
  let q = m ? m[1].trim() : n.replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
  q = q.replace(/\b(I{1,3}|IV|V)$/, "").replace(/\b(recipe|easy|best|homemade|classic)\b/gi, " ").replace(/\s+/g, " ").trim();
  if ((r.cu || "") === "Egyptian") { const ar = (String(r.d || "").match(/Arabic:\s*([؀-ۿ\s]+)/) || [])[1]; if (ar) return ar.trim() + " " + "طريقة عمل"; return q + " egyptian recipe"; }
  return q + (/recipe$/i.test(q) ? "" : " recipe");
}
tkUrl = function (r) { return S.tk[r.id] || "https://www.tiktok.com/search?q=" + encodeURIComponent(tkQuery(r)); };
const _tiktokOpen_c = tiktokOpen;
tiktokOpen = function (r) {
  const u = S.tk[r.id];
  if (!u) { tiktokSearch(tkQuery(r)); return; }
  /* a saved video that TikTok no longer has falls back to the search */
  if (navigator.onLine && typeof AbortController !== "undefined") {
    const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), 2500);
    fetch("https://www.tiktok.com/oembed?url=" + encodeURIComponent(u), { signal: ac.signal }).then(res => { clearTimeout(tm); if (res.status === 404 || res.status === 400) { toast("That saved video isn't available any more, so TikTok search opens instead"); tiktokSearch(tkQuery(r)); } else _tiktokOpen_c(r); }).catch(() => { clearTimeout(tm); _tiktokOpen_c(r); });
    return;
  }
  _tiktokOpen_c(r);
};
const TKI = '<svg class="ico tki" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3v11.2a3.3 3.3 0 1 1-3.3-3.3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M14 3c.4 2.6 2.2 4.4 5 4.6" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
const tkBtn = (r, cls) => `<button class="tt ${cls || ""}" data-a="tiktok" data-id="${r.id}">${TKI}<span>${S.tk[r.id] ? "Watch on TikTok" : "Find on TikTok"}</span><small>${S.tk[r.id] ? "your saved video" : "“" + esc(tkQuery(r)) + "”"}</small></button>`;
/* recipe page: one clearly labelled button (replaces the old line), with save / replace link controls kept below it */
const _dDetail_c = dDetail;
dDetail = function () { const h = _dDetail_c.apply(this, arguments); const r = R_(det.id); return h.replace(/<button class="tt" data-a="tiktok" data-id="-?\d+">[\s\S]*?<\/button>/, tkBtn(r)); };
/* the animated book's recipe pages */
const _bookPages_c = bookPages;
bookPages = function () { return _bookPages_c.apply(this, arguments).replace(/<button class="tk" data-a="tiktok" data-id="(-?\d+)">[\s\S]*?<\/button>/g, (m, id) => { const r = RID[+id] || R_(+id); return r ? tkBtn(r, "tk") : m; }); };
/* Cook mode */
const _rCook_c = rCook;
rCook = function () { const v = _rCook_c.apply(this, arguments); try { const b = $("#ckBody"), r = R_(ck.id); if (b && r && !b.querySelector('[data-a="tiktok"]')) b.insertAdjacentHTML("beforeend", tkBtn(r, "ck-tk")); } catch (e) {} return v; };

window.COOKBOOK = { tkQuery, resumeTarget, ribbons, FRONT, showResumePop };

/* ---- v5.24.2 iPad and wide screens ----
   The recipe page groups its ingredients and directions into two columns (.d-ing / .d-dir in .d-cols). On phones the
   columns stack exactly as before; from 900 px wide (iPad portrait and up, and wide multitasking windows) design.css
   puts them side by side with the ingredients kept in view while the directions scroll. Panels record what they show
   (#shw data-kind) so recipe, search and holiday panels can use the full width while forms stay comfortably narrow. */
function detailCols(h) {
  try {
    if (!h || h.indexOf("Directions") < 0) return h;
    const t = document.createElement("template"); t.innerHTML = h;
    const body = t.content.querySelector(".d-body"); if (!body || body.querySelector(".d-cols")) return h;
    const kids = [...body.children], head = e => e.matches("h3") ? e : e.querySelector(":scope > h3");
    const ii = kids.findIndex(e => { const x = head(e); return x && /^\s*Ingredients\b/.test(x.textContent); });
    const di = kids.findIndex((e, i) => i > ii && e.matches("h3") && /^\s*Directions\b/.test(e.textContent));
    if (ii < 0 || di < 0) return h;
    let end = di + 1; while (end < kids.length && !kids[end].matches("ol")) end++;
    if (end >= kids.length) return h;
    const cols = document.createElement("div"); cols.className = "d-cols";
    const a = document.createElement("div"); a.className = "d-ing"; const b = document.createElement("div"); b.className = "d-dir";
    body.insertBefore(cols, kids[ii]); cols.append(a, b);
    kids.slice(ii, di).forEach(e => a.appendChild(e)); kids.slice(di, end + 1).forEach(e => b.appendChild(e));
    return t.innerHTML;
  } catch (e) { return h; }
}
{ const _dDetail_w = dDetail; dDetail = function () { return detailCols(_dDetail_w.apply(this, arguments)); }; }
{ const _sheet_w = sheet; sheet = function (html, kind) { const r = _sheet_w.apply(this, arguments); const w = document.getElementById("shw"); if (w) w.dataset.kind = kind || ""; return r; }; }

/* ---- application readiness (moved here from bookwindow.js in v5.24: this is now the last script) ---- */
window.APP_READY = true;
document.body.classList.add("app-ready");
dispatchEvent(new Event("app-ready"));
