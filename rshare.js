/* Recipe sharing (share icon, links that open one recipe) and safe-area navigation (Back pill, bottom Back). */
(function () {
  "use strict";
  const ICO = '<svg class="ico" viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="M7.5 7.5 12 3l4.5 4.5"/><path d="M8 10.5H6.5A1.5 1.5 0 0 0 5 12v7.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V12a1.5 1.5 0 0 0-1.5-1.5H16"/></svg>';
  const escH = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const pub = r => !!r && !r.mine;
  const link = id => location.origin + location.pathname + "#r=" + id;
  const shareBtn = (id, cls) => `<button class="${cls}" data-a="shareR" data-id="${id}" aria-label="Share recipe" title="Share">${ICO}<span class="rsl">Share</span></button>`;

  /* add the share icon next to every Favorite heart (recipe page and cookbook pages) */
  const FAV = /(<button ([^>]*?)data-a="fav"[^>]*?data-id="(\d+)"[^>]*>[\s\S]*?<\/button>)/g;
  if (typeof dDetail === "function") { const d0 = dDetail; dDetail = function () { return d0.apply(this, arguments).replace(FAV, (m, b, c, id) => { const k = (/class="([^"]*)"/.exec(c) || [, "btn ghost"])[1].replace(/\b(rose|sage|on|active)\b/g, "").trim(); return b + shareBtn(id, k + " rsh"); }); }; }
  if (typeof bookPages === "function") { const b0 = bookPages; bookPages = function () { return b0.apply(this, arguments).replace(FAV, (m, b, c, id) => b + shareBtn(id, "rsh bk")); }; }

  /* text of a recipe, with the reader's saved unit choices */
  function recipeText(r, withLink) {
    const sv = (typeof det !== "undefined" && det && det.id === r.id) ? det.s : r.s, f = sv / r.s;
    const conv = t => (window.UNITCONV && UNITCONV.convertText ? UNITCONV.convertText(r.id, t) : t);
    let t = r.n + "\n";
    if (r.d) t += r.d + "\n";
    if (window.RNOTES) RNOTES(r).forEach(x => { t += "Note: " + x + "\n"; });
    t += "\nIngredients (serves " + sShort(r, sv) + ")\n" + r.i.map(g => "• " + conv(ingText(g, f))).join("\n");
    const plain = h => { const d = document.createElement("div"); d.innerHTML = h; return d.textContent; };
    t += "\n\nDirections\n" + r.st.map((s, k) => (k + 1) + ". " + conv(typeof scaleText === "function" ? plain(scaleText(s, f, "step", r)) : s)).join("\n");
    if (withLink && pub(r)) t += "\n\n" + link(r.id);
    return t;
  }
  window.RSHARE_TEXT = recipeText;
  async function nativeShare(data) {
    if (navigator.share) { try { await navigator.share(data); return true; } catch (e) { return e && e.name === "AbortError"; } }
    return false;
  }
  async function shareLink(r) {
    if (await nativeShare({ title: r.n, text: r.n + " — from Rose's EATS", url: link(r.id) })) return;
    copyText(link(r.id), "Recipe link copied");
  }
  async function shareFull(r) {
    const t = recipeText(r, true);
    if (await nativeShare({ title: r.n, text: t })) return;
    copyText(t, "Recipe copied");
  }

  /* small menu under the share icon */
  let menu = null;
  const closeM = () => { if (menu) { menu.remove(); menu = null; } };
  function openShare(btn, r) {
    closeM();
    menu = document.createElement("div"); menu.className = "ucm rsm"; menu.setAttribute("role", "menu");
    let h = `<div class="uch">Share ${escH(r.n)}</div>`;
    if (pub(r)) {
      h += `<button role="menuitem" data-s="link"><span>Share link</span><small>${navigator.share ? "Messages, WhatsApp, Mail…" : "copies the link"}</small></button>`;
      h += `<button role="menuitem" data-s="copy"><span>Copy recipe link</span><small>opens this recipe</small></button>`;
    }
    h += `<button role="menuitem" data-s="full"><span>Share full recipe</span><small>ingredients &amp; directions</small></button>`;
    if (!pub(r)) h += `<div class="rsn">Your own recipes are shared as text only. Nothing private leaves this phone in a link.</div>`;
    menu.innerHTML = h; document.body.appendChild(menu);
    const rc = btn.getBoundingClientRect(), mw = menu.offsetWidth, mh = menu.offsetHeight, st = safeTop();
    let x = Math.min(Math.max(8, rc.right - mw), innerWidth - mw - 8), y = rc.bottom + 6;
    if (y + mh > innerHeight - 8) y = Math.max(st + 8, rc.top - mh - 6);
    menu.style.left = x + "px"; menu.style.top = y + "px";
    menu.addEventListener("click", e => {
      e.stopPropagation(); const b = e.target.closest("button[data-s]"); if (!b) return; const k = b.dataset.s; closeM();
      if (k === "link") shareLink(r); else if (k === "copy") copyText(link(r.id), "Recipe link copied"); else shareFull(r);
    });
    const f = menu.querySelector("button"); if (f) f.focus({ preventScroll: true });
  }
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest('[data-a="shareR"]');
    if (b) { e.preventDefault(); e.stopPropagation(); const r = typeof R_ === "function" ? R_(+b.dataset.id) : null; if (r) openShare(b, r); return; }
    if (menu && !e.target.closest(".rsm")) closeM();
  }, true);
  ["pointerdown", "mousedown", "touchstart", "touchend", "mouseup", "pointerup"].forEach(t => document.addEventListener(t, e => { if (e.target.closest && e.target.closest('[data-a="shareR"],.rsm')) e.stopPropagation(); }, true));
  document.addEventListener("keydown", e => { if (e.key === "Escape" && menu) closeM(); }, true);
  addEventListener("scroll", e => { if (menu && !(e.target.closest && e.target.closest(".rsm"))) closeM(); }, true);

  /* safe-area top in px (for popovers) */
  let probe = null;
  function safeTop() {
    if (!probe) { probe = document.createElement("div"); probe.style.cssText = "position:fixed;top:0;left:0;width:0;height:env(safe-area-inset-top);visibility:hidden;pointer-events:none"; document.body.appendChild(probe); }
    return probe.offsetHeight || 0;
  }
  window.RSAFE = { safeTop, recipeText, link };

  /* Back pill + bottom Back on sheets */
  if (typeof sheet === "function") {
    const s0 = sheet;
    sheet = function (html, kind) {
      const r = s0.apply(this, arguments);
      const x = document.querySelector("#sheet .sx");
      if (x) { const back = kind === "detail"; x.innerHTML = back ? '<span aria-hidden="true" class="chev"></span>Back' : '<span aria-hidden="true">✕</span>Close'; x.setAttribute("aria-label", back ? "Back" : "Close"); x.classList.toggle("bk", back); }
      const inner = document.getElementById("sheetIn");
      if (inner && !inner.querySelector(".shfoot")) inner.insertAdjacentHTML("beforeend", `<div class="shfoot"><button class="btn ghost full" data-a="closeSheet">${kind === "detail" ? "‹ Back" : "Close"}</button></div>`);
      return r;
    };
  }

  /* links that open one recipe: #r=<id> */
  function sharedView(r) {
    let o = document.getElementById("rshared"); if (o) o.remove();
    o = document.createElement("div"); o.id = "rshared"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", r.n);
    const ing = r.i.map(g => `<li>${escH(ingText(g, 1))}</li>`).join(""), st = r.st.map(s => `<li>${escH(s)}</li>`).join("");
    o.innerHTML = `<div class="rsbar"><button class="rsx" data-x="1"><span aria-hidden="true" class="chev"></span>Close</button><span>Rose's EATS</span></div>
<div class="rsbody"><div class="kick">Shared recipe</div><h2>${escH(r.n)}</h2>${r.d ? `<p class="desc">${escH(r.d)}</p>` : ""}
<h3>Ingredients <small>serves ${sShort(r)}</small></h3><ul>${ing}</ul><h3>Directions</h3>${window.RNOTE_BOX ? RNOTE_BOX(r) : ""}<ol>${st}</ol>
<button class="rsx full" data-x="1">Close</button></div>`;
    o.addEventListener("click", e => { if (e.target.closest("[data-x]")) { o.remove(); clearHash(); } });
    document.body.appendChild(o);
  }
  function clearHash() { try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {} }
  function fromLink() {
    const m = /^#r=(\d+)$/.exec(location.hash || ""); if (!m) return;
    const r = typeof R_ === "function" ? R_(+m[1]) : null;
    if (!pub(r)) { clearHash(); return; }
    if (document.getElementById("gate")) { sharedView(r); return; } // locked: show only this public recipe, the app stays locked
    clearHash(); try { if (typeof closeBook === "function" && document.getElementById("book").classList.contains("open")) closeBook(); } catch (e) {}
    openDetail(r.id);
  }
  addEventListener("hashchange", fromLink);
  if (document.readyState === "complete") setTimeout(fromLink, 0); else addEventListener("load", () => setTimeout(fromLink, 0));

  const css = document.createElement("style");
  css.textContent = `
.rsh:not(.rq){display:inline-flex;align-items:center;justify-content:center;gap:6px}
.rsh:not(.rq) svg{flex:none;margin-top:-2px}
.rsh.bk .rsl{display:none}
.rsm .rsn{font-size:12px;opacity:.7;padding:6px 10px 4px;max-width:260px}
.sheet{max-height:min(92%,calc(100% - env(safe-area-inset-top) - 14px))}
.sheet{padding-left:env(safe-area-inset-left);padding-right:env(safe-area-inset-right)}
/* v5.23: navigation lives in its own header row that takes real layout space; the page heading starts below it, nothing scrolls under it */
.shbar{position:sticky;top:0;z-index:6;display:flex;align-items:center;gap:8px;min-height:56px;box-sizing:border-box;padding:6px 12px;margin:0;background:var(--bg,#FBF5EC);border-radius:24px 24px 0 0;box-shadow:0 1px 0 rgba(0,0,0,.07)}
.sx{position:static;float:none;margin:0;width:auto;min-width:48px;min-height:44px;height:auto;padding:0 15px 0 12px;border-radius:22px;display:inline-flex;align-items:center;justify-content:center;gap:6px;font:600 15px -apple-system,system-ui,sans-serif;background:rgba(255,253,248,.94);color:#3B1D24;border:1px solid rgba(0,0,0,.1);box-shadow:none}
body.night .sx{background:rgba(40,28,26,.92);color:#F3E3CF}
.chev{width:9px;height:9px;border-left:2.2px solid currentColor;border-bottom:2.2px solid currentColor;transform:rotate(45deg);margin-left:3px;flex:none}
.shfoot{padding:14px 18px 4px;clear:both}
.shfoot .btn{min-height:48px}
.bk-bar .ibtn,.bk-bar select{height:44px;min-width:44px}
#cook [data-a="closeCook"]{min-width:44px;min-height:44px}
#techPop{padding-bottom:env(safe-area-inset-bottom)}
.ucm{max-height:min(60vh,420px,calc(100vh - env(safe-area-inset-top) - env(safe-area-inset-bottom) - 24px))}
#rshared{position:fixed;inset:0;z-index:10000;overflow-y:auto;-webkit-overflow-scrolling:touch;background:var(--bg,#FBF5EC);color:var(--ink,#2B1A1A);padding:0 env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
#rshared .rsbar{position:sticky;top:0;display:flex;align-items:center;gap:12px;padding:calc(env(safe-area-inset-top) + 8px) 14px 8px;background:inherit;font:700 15px 'Iowan Old Style',Georgia,serif;letter-spacing:.04em;z-index:2;box-shadow:0 1px 0 rgba(0,0,0,.06)}
#rshared .rsx{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;min-width:48px;padding:0 16px 0 12px;border-radius:22px;border:1px solid rgba(0,0,0,.12);background:rgba(255,255,255,.7);font:600 15px -apple-system,system-ui,sans-serif;color:inherit}
#rshared .rsx.full{width:100%;margin:22px 0 10px;min-height:48px}
#rshared .rsbody{max-width:680px;margin:0 auto;padding:14px 20px 20px;font:16px/1.55 -apple-system,system-ui,sans-serif}
#rshared h2{font:700 28px/1.15 'Iowan Old Style',Georgia,serif;margin:4px 0 8px}
#rshared h3{font:700 19px 'Iowan Old Style',Georgia,serif;margin:22px 0 6px}#rshared h3 small{font:13px -apple-system,sans-serif;opacity:.65;margin-left:6px}
#rshared .kick{font-size:12px;letter-spacing:.08em;text-transform:uppercase;opacity:.6}
#rshared .desc{opacity:.8;margin:0}
#rshared li{margin:5px 0}`;
  document.head.appendChild(css);
})();
