/* v5.25.0 amount check: amounts in a recipe's source text that look garbled or contradict themselves are shown with a
   visible warning on the recipe page (English and Arabic), so nobody cooks from an unusable amount without knowing.
   The source text itself is never changed: an amount is corrected only when the original source supports the
   correction, and none is guessed. Checks:
   - digits run together with a letter ("2ß0 g");
   - a size with no number in front of it ("-inch piece");
   - a fraction broken by a space ("1 /4 tsp");
   - a Fahrenheit and Celsius pair that do not match (more than 15 °C apart, e.g. "400°F (250°C)"; fan-oven settings excluded).
   AMOUNTCHECK.issues(r) lists them for one recipe; AMOUNTCHECK.all() for the whole library (used by the tests). */
"use strict";
const AMOUNTCHECK = (() => {
  const leaves = (o, a) => { if (o == null) return a; if (typeof o === "string") a.push(o); else if (Array.isArray(o)) o.forEach(x => leaves(x, a)); else if (typeof o === "object") for (const k in o) leaves(o[k], a); return a; };
  const texts = r => [].concat((r.i || []).map(g => typeof ingText === "function" ? ingText(g, 1) : g.item), r.st || [], r.cf && r.cf.tips ? r.cf.tips.map(t => t.t) : [], typeof GUIDE !== "undefined" ? leaves(GUIDE[r.id], []) : [], typeof VARS !== "undefined" ? leaves(VARS[r.id], []) : []);
  function find(t) {
    const out = []; t = String(t || "");
    let m;
    const A = /\d+[A-WYZa-wyzßÄÖÜäöü]\d+(?:\s*(?:g|kg|ml|l|oz|lb|cups?|tbsp|tsp)\b)?/g; while ((m = A.exec(t))) out.push(["garbled", m[0]]);
    const B = /(^|[\s(])(-\s*(?:inch(?:es)?|cm)\b)/gi; while ((m = B.exec(t))) { const before = t.slice(0, m.index + m[1].length).trimEnd(); if (!/[\d½⅓⅔¼¾⅛]$/.test(before)) out.push(["nonumber", t.slice(m.index + m[1].length, m.index + m[1].length + 20).trim()]); }
    const C = /\d+\s+\/\s*\d+/g; while ((m = C.exec(t))) out.push(["fraction", m[0]]);
    const D = /(\d{2,3})\s*°?\s*F\b[^.;]{0,12}?(\d{2,3})\s*°?\s*C\b|(\d{2,3})\s*°?\s*C\b[^.;]{0,12}?(\d{2,3})\s*°?\s*F\b/g;
    while ((m = D.exec(t))) { const F = +(m[1] || m[4]), Cc = +(m[2] || m[3]); if (F >= 150 && !/fan|convection/i.test(m[0]) && Math.abs((F - 32) * 5 / 9 - Cc) > 15) out.push(["temperature", m[0]]); } /* fan-oven settings are lower on purpose */
    /* gas mark against Fahrenheit (4 = 350, 5 = 375, 6 = 400 ...) */
    const GM = { 1: 275, 2: 300, 3: 325, 4: 350, 5: 375, 6: 400, 7: 425, 8: 450, 9: 475 };
    const G = /(\d{3})\s*°?\s*F\b[^.;]{0,25}?gas(?:\s+mark)?\s*(\d)\b|gas(?:\s+mark)?\s*(\d)\b[^.;]{0,25}?(\d{3})\s*°?\s*F\b/gi;
    while ((m = G.exec(t))) { const F = +(m[1] || m[4]), g = +(m[2] || m[3]); if (GM[g] && Math.abs(GM[g] - F) > 30) out.push(["gasmark", m[0]]); }
    return out;
  }
  const cache = new Map();
  function issues(r) {
    if (!r || r.mine) return [];
    if (cache.has(r.id)) return cache.get(r.id);
    const seen = new Set(), out = [];
    for (const t of texts(r)) for (const [k, v] of find(t)) { const key = k + v; if (!seen.has(key)) { seen.add(key); out.push({ kind: k, text: v, line: String(t).slice(0, 160) }); } }
    cache.set(r.id, out); return out;
  }
  const L = (en, ar) => typeof LANG !== "undefined" && LANG.cur() === "ar" ? ar : en;
  const WHY = { garbled: ["the numbers are run together with a letter", "الأرقام مختلطة بحرف"], nonumber: ["the size has no number", "المقاس بلا رقم"], fraction: ["the fraction is broken by a space", "الكسر مفصول بمسافة"], temperature: ["the °F and °C do not match", "درجتا الفهرنهايت والمئوية غير متطابقتين"], gasmark: ["the gas mark does not match the °F", "رقم الغاز لا يطابق الدرجة بالفهرنهايت"] };
  function box(r) {
    const L2 = issues(r); if (!L2.length) return "";
    return `<div class="amt-warn" role="note" data-noi18n><b>⚠ ${esc(L("Check before cooking", "راجع قبل الطبخ"))}</b><p>${esc(L("This recipe's source has amounts that look wrong. They are shown exactly as published; compare with the original recipe before cooking:", "مصدر هذه الوصفة فيه مقادير تبدو خاطئة. نعرضها كما نُشرت تمامًا؛ قارنها بالوصفة الأصلية قبل الطبخ:"))}</p><ul>${L2.map(x => `<li><bdi dir="ltr">“${esc(x.text)}”</bdi> — ${esc(L(WHY[x.kind][0], WHY[x.kind][1]))}</li>`).join("")}</ul></div>`;
  }
  function all() { const out = []; for (const r of RECIPES) { const L2 = issues(r); if (L2.length) out.push({ id: r.id, n: r.n, issues: L2 }); } return out; }
  /* on the recipe page, above the ingredients */
  if (typeof dDetail === "function") { const _d = dDetail; dDetail = function () { const h = _d.apply(this, arguments); const r = R_(det.id); const b = box(r); if (!b) return h; const i = h.indexOf('<div class="sec-h"><h3>'); return i >= 0 ? h.slice(0, i) + b + h.slice(i) : h + b; }; }
  return { issues, all, find, box };
})();
