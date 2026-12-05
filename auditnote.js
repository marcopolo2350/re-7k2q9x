/* Recipe accuracy notes (v5.22): cook-facing notes from the recipe consistency audit (AUDITFIX[id].note) plus a
   food-safety doneness line for meat/poultry recipes whose directions give no doneness cue. Shown on the recipe page,
   in the cookbook reader, in Cook mode and in shared recipe text. */
(function () {
  const SAFE = /internal temperature|\b1[46]5\s*°|\b160\s*°|cooked through|no longer pink|juices run clear|until (?:done|cooked|opaque|firm|the chicken|the meat|the pork)|fully cooked|cook through|opaque/;
  const memo = new Map();
  function safety(r) {
    const low = (r.st || []).join(" ").toLowerCase(); if (!r.st || !r.st.length || SAFE.test(low)) return "";
    const it = r.i.map(g => String(g.item || "").toLowerCase()).filter(x => !/broth|stock|bouillon|cube|powder|seasoning|\bfat\b|gravy|soup|base|flavou?r|extract|cooked|leftover|roasted|rotisserie|smoked|cured|ham\b|salami|prosciutto|pepperoni|chorizo seco|jerky/.test(x));
    const has = re => it.some(x => re.test(x));
    if (has(/chicken|turkey|duck|goose|poultry|hen\b|quail|pigeon/)) return "Food safety: cook poultry until it reaches 165°F (74°C) in the thickest part.";
    if (has(/ground (beef|pork|lamb|meat|veal)|minced (beef|pork|lamb|meat|veal)|\bmince\b|burger|sausage/)) return "Food safety: cook ground meat and sausages until they reach 160°F (71°C) in the center.";
    if (has(/\bpork\b|pork (chop|loin|shoulder|belly|tenderloin)/)) return "Food safety: cook whole cuts of pork to at least 145°F (63°C), then rest 3 minutes.";
    return "";
  }
  function notes(r) {
    if (!r) return [];
    if (memo.has(r.id)) return memo.get(r.id);
    const a = [], f = typeof AUDITFIX !== "undefined" && AUDITFIX[r.id];
    if (f && f.note) a.push(f.note);
    const s = safety(r); if (s) a.push(s);
    memo.set(r.id, a); return a;
  }
  const box = r => { const n = notes(r); return n.length ? `<div class="rnote" role="note">${n.map(x => `<p>${/^Food safety:/.test(x) ? "🌡️ " : "⚠️ "}${esc(x)}</p>`).join("")}</div>` : ""; };
  window.RNOTES = notes; window.RNOTE_BOX = box;
  if (typeof stepsHtml === "function") { const _s = stepsHtml; stepsHtml = function (r, f) { return box(r) + _s.apply(this, arguments); }; }
  if (typeof bookPages === "function") {
    const _b = bookPages;
    const fix = h => typeof h === "string" ? h.replace(/<ol class="st2" id="bs-(-?\d+)">/g, (m, id) => box(R_(+id)) + m) : h;
    bookPages = function () { const out = _b.apply(this, arguments); return Array.isArray(out) ? out.map(fix) : fix(out); };
  }
  if (typeof rCook === "function") {
    const _c = rCook;
    rCook = function () { const v = _c.apply(this, arguments); try { const r = R_(ck.id), b = document.getElementById("ckBody"); if (r && b && ck.i <= 0 && !b.querySelector(".rnote")) b.insertAdjacentHTML("afterbegin", box(r)); } catch (e) {} return v; };
  }
  const st = document.createElement("style");
  st.textContent = `.rnote{border:1.5px solid #d39b2a;background:color-mix(in srgb,#f2c14e 16%,transparent);border-radius:14px;padding:10px 12px;margin:10px 0;font-size:14px;line-height:1.4}.rnote p{margin:0}.rnote p+p{margin-top:6px}`;
  document.head.appendChild(st);
})();
