/* Rose's EATS v5.25.0 bilingual recipe audit (test tool, runs in the app page; not loaded by the app).
   window.__PARITY() compares, for every library recipe:
   - directions scaled to double and half servings: the scaled amounts must be identical in English and Arabic;
   - every number, fraction and temperature in every translated text against its English original;
   - ingredient lines: amount and unit identical.
   Returns counts and examples of any difference. */
(() => {
  /* a scaled amount may be written as a word ("two cups") or, in Arabic, joined to the word before it ("بـ2 كوب", "الـ4 بيضات");
     one that cannot be read at all counts as different */
  const WN = { half: "½", one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", ten: "10", eleven: "11", twelve: "12" };
  const amounts = h => [...String(h).matchAll(/<b class="scq"[^>]*>([^<]*)<\/b>/g)].map(m => { const s = m[1].replace(/^\(عدد /, "").replace(/^(?:ال)?ـ/, "").replace(/^another /i, "").replace(/^[a-z]+/i, w => WN[w.toLowerCase()] || w); return (s.match(/^[\d.\s½⅓⅔¼¾⅛⅜⅝⅞⅙⅚–\/]+/) || ["unread: " + m[1]])[0].replace(/\s+/g, " ").trim(); }).sort();
  const WORDNUM = s => String(s).replace(/^half an?\b/i, '½').replace(/^(one|two|three|four|five|six)\b/i, w => ({ one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 })[w.toLowerCase()]).replace(/(^|\()(one|two|three|four|five|six)(?=\s+(?:\d|[a-z]+\s+\d|packages?|boxes|box|cans?)|\s*$)/gi, (m, p, w) => p + ({ one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 })[w.toLowerCase()]); /* "Two 8-ounce packages" = "2 …" */
  const NUM = /\d+(?:\.\d+)?(?:\s+\d+\/\d+)?|\d+\/\d+|[½⅓⅔¼¾⅛⅜⅝⅞⅙⅚]/g, nums = s => (String(s).match(NUM) || []).map(x => x.replace(/\s+/g, " ")).sort().join("|");
  const TEN = /°\s*([FC])\b|\bdegrees?\s+(F|C)(?:ahrenheit|elsius)?\b/gi, TAR = /°\s*([FC])/g, temps = (s, rx) => [...String(s).matchAll(rx)].map(m => (m[1] || m[2]).toUpperCase()).sort().join("");
  window.__PARITY = () => {
    const out = { recipes: 0, steps: 0, scaleChecks: 0, scaleBad: [], texts: 0, numBad: [], tempBad: [], missing: [], ingLines: 0, ingBad: [] };
    const seen = new Set();
    const text = (en, kind, id) => { en = String(en || "").trim(); if (en.length < 2 || !/[A-Za-z]/.test(en) || /^https?:\/\/\S+$/.test(en) || seen.has(en)) return; seen.add(en); out.texts++; const a = LANG.content(en); if (!a) { out.missing.push([id, kind, en.slice(0, 80)]); return; } if (nums(en) !== nums(a)) out.numBad.push([id, kind, en.slice(0, 90), a.slice(0, 90)]); if (temps(en, TEN) !== temps(a, TAR)) out.tempBad.push([id, kind, en.slice(0, 90), a.slice(0, 90)]); };
    const walk = (o, kind, id) => { if (o == null) return; if (typeof o === "string") return text(o, kind, id); if (Array.isArray(o)) return o.forEach(x => walk(x, kind, id)); if (typeof o === "object") for (const k in o) if (!["lv", "rl", "k", "s", "ok", "keys"].includes(k)) walk(o[k], kind, id); };
    for (const r of RECIPES) {
      if (r.mine) continue; out.recipes++;
      text(r.n, "name", r.id); text(r.d, "description", r.id); text(r.gf, "good for", r.id);
      (r.i || []).forEach(g => { text(g.item, "ingredient", r.id); text(g.note, "ingredient note", r.id);
        /* every number of the English ingredient line appears in the Arabic line (a size such as "5 -inch" moves next
           to the inch in Arabic, so the numbers are compared, not their position) */
        out.ingLines++; const en = ingText(g, 1), ar = LANG.trAlways(en).replace(/[⁦-⁩]/g, "");
        if (/[A-Za-z]{3}/.test(ar.replace(/\([^()]*\)/g, "").replace(/°\s*[FC]/g, "")) || nums(WORDNUM(en).replace(/^(\d+)\s+(\d+\/\d+)-(inch|in)/, "$1 ; $2-$3")) !== nums(ar)) out.ingBad.push([r.id, en, ar]); });
      (r.st || []).forEach(s => { out.steps++; text(s, "direction", r.id);
        for (const f of [2, 0.5]) { const a = I18NAPP.scaleAr(s, f, "step", r); if (a == null) continue; out.scaleChecks++; const e = amounts(I18NAPP.scaleEn(s, f, r)).join(","), x = amounts(a).join(","); if (e !== x && /الكمية المكتوبة بالحروف للوصفة الأصلية/.test(a)) out.scaleNoted = (out.scaleNoted || 0) + 1; /* the Arabic step says itself that its amount in words is for the original recipe */
          else if (e !== x) out.scaleBad.push([r.id, f, e, x, s.slice(0, 120), LANG.content(s).slice(0, 120)]); } });
      if (r.cf) { walk(r.cf.w, "why it matters", r.id); Object.values(r.cf.sub || {}).forEach(x => { text(x.x, "substitution", r.id); text(x.d, "substitution", r.id); }); (r.cf.tips || []).forEach(t => text(t.t, "pro tip", r.id)); }
      try { (RNOTES(r) || []).forEach(t => text(t, "cook note", r.id)); } catch (e) {}
      if (typeof GUIDE !== "undefined") walk(GUIDE[r.id], "storage & food safety", r.id);
      if (typeof VARS !== "undefined") walk(VARS[r.id], "variation", r.id);
      if (typeof RISK !== "undefined") walk(RISK[r.id], "allergen & risk", r.id);
    }
    const lim = k => { out[k + "Count"] = out[k].length; out[k] = out[k].slice(0, 30); };
    ["scaleBad", "numBad", "tempBad", "missing", "ingBad"].forEach(lim);
    return out;
  };
})();
/* ingredient lines whose Arabic still has English words, or reads awkwardly ("2 8-ounce packages") */
window.__INGLINES = () => { const out = new Set(); for (const r of RECIPES) { if (r.mine) continue; for (const g of r.i || []) { const en = ingText(g, 1), ar = LANG.trAlways(en).replace(/[\u2066-\u2069]/g, ""); if (/[A-Za-z]{3}/.test(ar.replace(/\([^()]*\)/g, "").replace(/°\s*[FC]/g, "")) || (/\d+-(ounce|oz|inch|pound|lb)/i.test(en) && /\d\s+\d+-/.test(ar))) out.add(en); } } return [...out]; };
