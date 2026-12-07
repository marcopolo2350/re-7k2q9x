/* Layout overlap check (v5.23). Finds visible things that draw on top of each other: navigation controls over headings
   or text, headings over buttons, images over text. Used by selftest-layout.js and the layout harness at many widths.
   LAYOUT_OVERLAPS(root?) -> [{a, b, area}] ; LAYOUT_TARGETS(root?) -> controls smaller than 44 x 44. */
(function () {
  const vis = e => { /* hidden if any closed <details> above it, at any level, contains it outside its own summary */ for (let x = e, d; x && (d = x.closest("details:not([open])")); x = d.parentElement) { const sum = d.querySelector(":scope > summary"); if (!sum || !sum.contains(e)) return false; } const s = getComputedStyle(e); if (s.visibility === "hidden" || s.display === "none" || +s.opacity === 0) return false; const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth; };
  const ownText = e => [...e.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim());
  const name = e => (e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + (typeof e.className === "string" && e.className.trim() ? "." + e.className.trim().split(/\s+/).slice(0, 2).join(".") : "") + " “" + (e.getAttribute("aria-label") || e.textContent || e.alt || "").trim().replace(/\s+/g, " ").slice(0, 30) + "”");
  /* text rectangles: the actual glyph boxes, so a wide block with short text does not count as covering its whole width */
  function textBox(e) {
    if (/^(BUTTON|IMG|SELECT|INPUT|SVG|A)$/i.test(e.tagName) || e.getAttribute("role") === "button") return e.getBoundingClientRect();
    const rg = document.createRange(), out = [];
    for (const n of e.childNodes) if (n.nodeType === 3 && n.nodeValue.trim()) { rg.selectNodeContents(n); for (const q of rg.getClientRects()) if (q.width > 1 && q.height > 1) out.push(clip(e, q)); }
    return out.length ? out : null;
  }
  /* cut a box down to what its scrolling/clipping ancestors actually show */
  function clip(e, b) {
    b = { left: b.left, top: b.top, right: b.right, bottom: b.bottom };
    for (let p = e.parentElement; p && p !== document.documentElement; p = p.parentElement) {
      const s = getComputedStyle(p); if (s.overflowX === "visible" && s.overflowY === "visible") continue;
      const r = p.getBoundingClientRect(); b.left = Math.max(b.left, r.left); b.top = Math.max(b.top, r.top); b.right = Math.min(b.right, r.right); b.bottom = Math.min(b.bottom, r.bottom);
    }
    b.width = b.right - b.left; b.height = b.bottom - b.top; return b;
  }
  /* an opaque navigation bar (sticky header row, top bar, tab bar) that content scrolls beneath hides it: not an overlap */
  const BARS = ".shbar,.top,.tabs,.ck-top,.bk-bar,.rsbar";
  function underBar(a, b, x, y) {
    const t = document.elementFromPoint(x, y), bar = t && t.closest(BARS); if (!bar) return false;
    if (a.contains(bar) || b.contains(bar) || (bar.contains(a) && bar.contains(b))) return false;
    const c = getComputedStyle(bar).backgroundColor.match(/[\d.]+/g), img = getComputedStyle(bar).backgroundImage;
    return img !== "none" || !c || c.length < 4 || +c[3] >= .9;
  }
  function items(root) {
    const out = [];
    (root || document.body).querySelectorAll("button,[role=button],a,select,input:not([type=hidden]):not([type=file]),img,svg,h1,h2,h3,h4,label,p,li,span,b,small,div,td,th").forEach(e => {
      if (e.closest("svg") && e.tagName.toLowerCase() !== "svg") return;
      const ctl = e.matches("button,[role=button],a,select,input");
      if (!ctl && e.tagName !== "IMG" && e.tagName.toLowerCase() !== "svg" && !ownText(e)) return;
      if (!ctl && e.closest("button,[role=button],a,select,label.btn")) return; // parts of a control are the control
      if (e.tagName.toLowerCase() === "svg" && e.closest("button,a")) return;
      if (!vis(e)) return;
      let b = textBox(e); if (!b) return; if (!Array.isArray(b)) b = [clip(e, b)]; b = b.filter(q => q.width > 1 && q.height > 1); if (b.length) out.push({ e, rs: b, ctl });
    });
    return out;
  }
  /* is either one actually painted over the other at the overlap? (ignores boxes clipped away by a scroller) */
  function painted(x, y, a, b) {
    const t = document.elementFromPoint(x, y); if (!t) return false;
    return (a.contains(t) || t.contains(a) || b.contains(t) || t.contains(b));
  }
  window.LAYOUT_OVERLAPS = function (root, min) {
    min = min || 6; const L = items(root), bad = [];
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const A = L[i], B = L[j]; if (A.e.contains(B.e) || B.e.contains(A.e)) continue;
      let hit = 0;
      for (const p of A.rs) { for (const q of B.rs) {
        const w = Math.min(p.right, q.right) - Math.max(p.left, q.left), h = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
        if (w < min || h < min) continue;
        const cx = Math.max(p.left, q.left) + w / 2, cy = Math.max(p.top, q.top) + h / 2;
        if (cx < 0 || cy < 0 || cx > innerWidth || cy > innerHeight || !painted(cx, cy, A.e, B.e) || underBar(A.e, B.e, cx, cy)) continue;
        hit = Math.round(w * h); break; } if (hit) break; }
      if (hit) bad.push({ a: name(A.e), b: name(B.e), area: hit });
    }
    return bad;
  };
  window.LAYOUT_TARGETS = function (root, sel) {
    return [...(root || document).querySelectorAll(sel || ".sx,.shbar button,.ck-top button,.bk-bar button,.bk-bar select,.rsx,[data-a=closeSheet],[data-a=closeCook],[data-a=closeBook],.backres,nav button")].filter(vis)
      .map(e => ({ e, r: e.getBoundingClientRect() })).filter(x => x.r.width < 43.5 || x.r.height < 43.5).map(x => name(x.e) + " " + Math.round(x.r.width) + "x" + Math.round(x.r.height));
  };
})();
