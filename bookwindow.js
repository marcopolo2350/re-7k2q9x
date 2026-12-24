/* Bounded page window for the animated book.
   The book used to build all 3,180 pages (about 150,000 elements) before it could open. Now only the pages around the
   reader are built: the cover/contents front matter, the current spread and RADIUS pages either side. When the reader
   comes within EDGE pages of the window's end, the window is rebuilt around the current page once the turn finishes.
   The same page-flip engine draws every page, so the animation, swipe and corner-drag are unchanged.
   `pf` keeps the page-flip interface with whole-book page numbers, so contents links, the picker, chapter and recipe
   jumps, bookmarks, Continue reading, personal cookbooks and the tests all work as before. Loaded after finish.js. */
"use strict";
const BW = { RADIUS: 24, EDGE: 6, a: 0, b: 0, inner: null, total: 0, busy: false, builds: 0, pending: false, turning: 0 };
const bwTotal = () => PG0 + 2 * BL.length + 4;
/* build the page HTML for recipes ka..kb-1 only; bookPages() is reused unchanged (front matter, recipe pages, end pages) */
function bwPages(ka, kb) {
  const real = BL; let calls = 0;
  BL = { length: real.length, forEach(fn) { calls++; if (calls === 1) { real.forEach(fn); return; } for (let k = ka; k < kb; k++) fn(real[k], k); } };
  let html; try { html = bookPages(); } finally { BL = real; }
  const P = html.split(/(?=<div class="bpg )/);
  return { front: P.slice(0, PG0), rec: P.slice(PG0, PG0 + 2 * (kb - ka)), end: P.slice(PG0 + 2 * (kb - ka)) };
}
/* the window [a, b) of whole-book page numbers around page g; a is 0 or odd (a left page) and b is odd (just after a right page), so spreads pair exactly as in the full book */
function bwRange(g) {
  const T = bwTotal(); let a = Math.max(0, g - BW.RADIUS), b = Math.min(T, g + BW.RADIUS + 1);
  if (a <= PG0 + 1) a = 0; else if (a % 2 === 0) a--;
  if (b >= T - 4) b = T; else if (b % 2 === 0) b++; /* end just after a right-hand (recipe) page */
  return [a, b];
}
function bwBuild(g, animate) {
  const st = $("#stage"); if (BW.inner) { try { BW.inner.destroy(); } catch (e) {} BW.inner = null; }
  st.innerHTML = "";
  const land = innerWidth > innerHeight; bLand = land; $("#book").classList.toggle("port", !land); $("#book").classList.toggle("land", land);
  const W = st.clientWidth, H = st.clientHeight; let w, h;
  if (land) { h = H; w = Math.min(W / 2, h * 1.08); h = Math.min(h, w / 0.8); } else { w = Math.min(W, 560); h = H; }
  w = Math.floor(w); h = Math.floor(h);
  const T = bwTotal(); g = Math.max(0, Math.min(T - 1, g | 0));
  const [a, b] = bwRange(g); BW.a = a; BW.b = b; BW.total = T; BW.builds++;
  const ka = Math.max(0, Math.floor((Math.max(a, PG0) - PG0) / 2)), kb = Math.min(BL.length, Math.ceil((Math.min(b, T - 4) - PG0) / 2));
  const parts = bwPages(ka, kb);
  const pages = (a === 0 ? parts.front : []).concat(parts.rec, b === T ? parts.end : []);
  const el = document.createElement("div"); el.className = "fb"; el.innerHTML = pages.join(""); st.appendChild(el);
  const inner = new St.PageFlip(el, { width: w, height: h, size: "fixed", showCover: a === 0, usePortrait: true, mobileScrollSupport: true, maxShadowOpacity: .55, flippingTime: 900, drawShadow: true, disableFlipByClick: true, clickEventForward: true, swipeDistance: 25, showPageCorners: true, startPage: g - a, autoSize: true, startZIndex: 0, useMouseEvents: document.documentElement.dir !== "rtl" /* v5.25.0: in Arabic the app turns pages from its own right-to-left swipes (i18n-app.js) */ });
  inner.loadFromHTML(el.querySelectorAll(".bpg"));
  inner.on("flip", e => { const p = BW.a + e.data; syncCnt(p); bwMaybeShift(p); });
  BW.inner = inner;
  syncCnt(g);
  if (typeof refreshBook === "function") try { refreshBook(); } catch (e) {}
}
/* move the window once the turn has finished (never during an animation or a drag).
   One shift at a time: the page-flip engine reports several page changes for a single turn, and each used to queue its
   own rebuild, so one turn rebuilt the window up to three times in a row and every rebuild replaced the engine the reader
   was turning. Now later reports join the pending shift, and the shift checks again, on the page it will centre on,
   that the window still needs to move. */
const bwNear = p => (BW.b < BW.total && p >= BW.b - BW.EDGE) || (BW.a > 0 && p <= BW.a + BW.EDGE);
function bwMaybeShift(p) {
  if (BW.pending || !bwNear(p)) return;
  BW.pending = true;
  const go = () => {
    if (!BW.inner) { BW.pending = false; return; }
    let s = ""; try { s = BW.inner.getState(); } catch (e) {}
    if ((s && s !== "read") || Date.now() < BW.turning) { setTimeout(go, 120); return; } /* a turn that is still being started keeps this engine: replacing it now would swallow the turn (KI-1) */
    BW.pending = false;
    const g = BW.a + BW.inner.getCurrentPageIndex();
    if (bwNear(g)) bwBuild(g);
  };
  setTimeout(go, 60);
}
const bwIn = g => g >= BW.a && g < BW.b;
/* whole-book page numbers in, whole-book page numbers out */
/* v5.25.0: on a portrait screen wider than one page (iPad portrait, from about 600 px) the page-flip engine ignores a turn that starts at
   the top corner (its default); the same turn from the bottom corner works. A turn that moved nothing is therefore repeated once
   from the bottom corner (the page turns were silent no-ops on iPad portrait in v5.24.x). */
function bwTurn(name, g0) {
  const inner = BW.inner; if (!inner) return;
  BW.turning = Date.now() + 750;
  inner[name]();
  const still = () => BW.inner === inner && inner.getState() === "read" && BW.a + inner.getCurrentPageIndex() === g0;
  setTimeout(() => { try { if (still()) inner[name]("bottom"); } catch (e) {} }, 160);
  /* on the largest portrait screens (about 1000 px and wider) the engine lays the page out taller than the screen, so neither corner is
     reachable; the page then turns without the curl, so the book can always be read */
  setTimeout(() => { try { if (still()) { const to = g0 + (name === "flipNext" ? 1 : -1); if (to >= 0 && to < BW.total) bwProxy.turnToPage(to); } } catch (e) {} }, 650);
}
const bwProxy = {
  getCurrentPageIndex: () => BW.inner ? BW.a + BW.inner.getCurrentPageIndex() : 0,
  getPageCount: () => BW.total,
  flip(g) { g = +g; if (BW.inner && bwIn(g)) BW.inner.flip(g - BW.a); else bwBuild(g); },
  turnToPage(g) { g = +g; if (BW.inner && bwIn(g)) BW.inner.turnToPage(g - BW.a); else bwBuild(g); },
  flipNext() { const g = this.getCurrentPageIndex(); if (BW.inner && (bwIn(g + 2) || BW.b === BW.total)) bwTurn("flipNext", g); else { bwBuild(g); BW.inner && bwTurn("flipNext", g); } },
  flipPrev() { const g = this.getCurrentPageIndex(); if (BW.inner && (bwIn(g - 2) || BW.a === 0)) bwTurn("flipPrev", g); else { bwBuild(g); BW.inner && bwTurn("flipPrev", g); } },
  getState: () => BW.inner ? BW.inner.getState() : "read",
  on() { return this; },
  destroy() { if (BW.inner) { try { BW.inner.destroy(); } catch (e) {} } BW.inner = null; }
};
buildBook = function (start) { bwBuild(start || 0); pf = bwProxy; };
/* the book window answers "is the book open and ready" for tests and readiness checks */
window.__bookwin = BW;

/* ---- application readiness ----
   This is the last script. When it has run, every part of the app exists: the library, organisation, search, the book,
   sharing and the screens. Controls stay hidden until then (design.css), and test suites start on this signal
   instead of after a fixed delay. */
/* v5.24: the ready signal moved to cookbook.js, which now loads last (after discover.js), so nothing can open the book
   or start a test before the v5.24 chapter order, search and updater exist */
