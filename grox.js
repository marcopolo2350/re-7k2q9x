/* v5.28.1 (stage 2: groceries and pantry). The grocery list comes first: where the list comes from, the two toggles, aisle
   order and the quick-add chips sit under one Options row. Share sends the list through the phone's share sheet and falls
   back to Copy. Ratings show as five stars everywhere; the saved 1-10 values are not rewritten. */
"use strict";
(function () {
  const AR = () => typeof LANG !== "undefined" && LANG.cur() === "ar";
  const L = (e, a) => AR() ? a : e;

  /* ratings: stored 1..10 (unchanged). Shown as 1..5 stars. Tapping star n stores n*2. */
  /* v5.28.3: a stored 1-10 rating is shown exactly, with a half star for odd values (7 -> 3.5) */
  window.starCls = (v, n) => v >= n * 2 ? " on" : v === n * 2 - 1 ? " half" : "";
  window.stars5 = v => v ? Math.max(1, Math.min(5, Math.round(v / 2))) : 0;

  let gOpen = false;
  document.addEventListener("toggle", e => { if (e.target && e.target.id === "gOpt") gOpen = e.target.open; }, true);
  const _vg = V.groceries;
  V.groceries = function () {
    const h = _vg.apply(this, arguments);
    try {
      const t = document.createElement("template"); t.innerHTML = h; const d = t.content;
      const sel = d.querySelector('select[data-ch="gmode"]'); if (!sel) return h;
      const card = sel.closest(".card");
      const tog = [...card.querySelectorAll("label.toggle")].filter(x => x.querySelector('[data-ch="skipopt"],[data-ch="hidep"]'));
      const ais = d.querySelector('[data-a="lAisles"]');
      const chips = [...d.querySelectorAll("div.chips")].find(c => c.querySelector('[data-a="staple"]') && !c.closest(".card"));
      const det = document.createElement("details"); det.id = "gOpt"; det.className = "gopt"; if (gOpen) det.open = true;
      const sum = document.createElement("summary"); sum.setAttribute("data-noi18n", ""); sum.textContent = "⚙ " + L("Options", "خيارات"); det.appendChild(sum);
      det.appendChild(sel); tog.forEach(x => det.appendChild(x));
      if (ais) { const row = ais.parentElement; const w = document.createElement("div"); w.style.margin = "8px 0"; w.appendChild(ais); det.appendChild(w); if (row && !row.children.length) row.remove(); }
      if (chips) { const lb = document.createElement("div"); lb.className = "mut small"; lb.setAttribute("data-noi18n", ""); lb.style.margin = "8px 0 4px"; lb.textContent = L("Quick add", "إضافة سريعة"); det.appendChild(lb); chips.style.padding = "0"; det.appendChild(chips); }
      card.appendChild(det);
      const cp = d.querySelector('[data-a="copyList"]');
      if (cp) {
        const more = document.createElement("div"); more.className = "row g8 wrap"; more.style.marginTop = "10px";
        const hint = cp.parentElement.nextElementSibling;
        const b0 = document.createElement("button"); b0.className = "btn sm"; b0.setAttribute("data-a", "gShare"); b0.setAttribute("data-noi18n", ""); b0.textContent = "📤 " + L("Share list", "شارك القائمة"); cp.parentElement.insertBefore(b0, cp);
        ["copyList", "dlList", "gClear"].forEach(k => { const x = card.querySelector(`[data-a="${k}"]`); if (x) more.appendChild(x); });
        det.appendChild(more); if (hint && hint.classList.contains("mut")) det.appendChild(hint);
      }
      if (0) { const b = document.createElement("button"); b.className = "btn sm"; b.setAttribute("data-a", "gShare"); b.setAttribute("data-noi18n", ""); b.textContent = "📤 " + L("Share list", "شارك القائمة"); cp.parentElement.insertBefore(b, cp); }
      return t.innerHTML;
    } catch (e) { return h; }
  };
  A.gShare = async () => {
    const text = listText();
    if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === "AbortError") return; } }
    copyText(text, L("Grocery list copied", "تم نسخ قائمة المشتريات"));
  };
})();
