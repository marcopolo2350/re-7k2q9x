/* Rose's EATS Arabic coverage crawler (v5.25.0). Runs inside the app page (headless test browser, own profile).
   Visits every tab, then taps every safe control on each screen and in each panel it opens (two levels deep), with
   the Arabic interface on, and records every piece of visible text that is still English:
     window.__I18N.crawl({depth}) -> { miss: [...], toasts: [...], visited: n }
   Controls that delete, reset, import, share or leave the app are never tapped. */
(() => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const SKIP = /del|remove|reset|clear|wipe|restore|import|export|backup|gone|hide|share|tiktok|tk|logout|forget|undo|unlink|leave|house|join|sync|pair|code|camera|photo|recPhoto|copy|print|download|install|update|reload|setLang|wnAck|wnLater|bkPop|cancelAll|stopAll|lStop|night|theme/i;
  const toasts = new Set();
  const seenToast = new MutationObserver(() => { const t = document.getElementById("toast"); if (t && t.textContent.trim()) toasts.add(t.textContent.trim()); });
  const visibleText = () => {
    const out = [];
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: n => {
      const p = n.parentElement; if (!p || !/[A-Za-z]{2}/.test(n.nodeValue)) return NodeFilter.FILTER_REJECT;
      if (p.closest("script,style,textarea,[data-noi18n]")) return NodeFilter.FILTER_REJECT;
      const r = p.getBoundingClientRect(); if (!r.width || !r.height) return NodeFilter.FILTER_REJECT;
      const cs = getComputedStyle(p); if (cs.visibility === "hidden" || cs.display === "none") return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT; } });
    let n; while ((n = tw.nextNode())) out.push(n.nodeValue.trim());
    document.querySelectorAll("option").forEach(o => { if (!o.closest("[data-noi18n]") && /[A-Za-z]{2}/.test(o.textContent)) out.push(o.textContent.trim()); });
    document.querySelectorAll("[placeholder],[aria-label],[title]").forEach(e => { if (e.closest("[data-noi18n]")) return; for (const a of ["placeholder", "aria-label", "title"]) { const v = e.getAttribute(a); if (v && /[A-Za-z]{2}/.test(v)) out.push(v.trim()); } });
    return out;
  };
  const all = new Set();
  const grab = () => { visibleText().forEach(t => all.add(t)); document.querySelectorAll("details").forEach(d => d.open = true); visibleText().forEach(t => all.add(t)); };
  const state = () => ({ tab, sheet: typeof sheetKind !== "undefined" ? sheetKind : null, book: document.getElementById("book") && document.getElementById("book").classList.contains("open"), cook: typeof ck !== "undefined" && !!ck });
  const home = async t => {
    try { if (typeof ck !== "undefined" && ck && typeof closeCook === "function") closeCook(); } catch (e) {}
    try { if (document.getElementById("book").classList.contains("open") && typeof closeBook === "function") closeBook(); } catch (e) {}
    try { if (sheetKind) closeSheet(); } catch (e) {}
    document.querySelectorAll(".ucm,#wnW,.modal,.dlg").forEach(e => { try { e.remove(); } catch (x) {} });
    try { go(t); } catch (e) {} await sleep(250);
  };
  const controls = root => [...(root || document).querySelectorAll("[data-a]")].filter(e => { const a = e.dataset.a; if (!a || SKIP.test(a)) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
  const sig = e => e.dataset.a + "|" + (e.dataset.t || e.dataset.k || e.dataset.v || e.dataset.l || "") ;
  async function tapAll(where, depth, restore) {
    const done = new Set();
    for (let guard = 0; guard < 400; guard++) {
      await restore();
      const list = controls(where());
      const e = list.find(x => !done.has(sig(x)));
      if (!e) break;
      done.add(sig(e));
      try { e.click(); } catch (x) {}
      await sleep(260); grab();
      if (depth > 1 && (sheetKind || document.querySelector(".ucm"))) {
        const inner = () => document.querySelector(".ucm") || document.getElementById("sheetIn");
        const before = sig(e);
        const sub = new Set();
        for (let g2 = 0; g2 < 60; g2++) {
          const l2 = controls(inner()).filter(x => !sub.has(sig(x)));
          if (!l2.length) break;
          const x = l2[0]; sub.add(sig(x));
          try { x.click(); } catch (y) {}
          await sleep(220); grab();
          if (!sheetKind) break;
        }
      }
    }
  }
  async function crawl(opt) {
    opt = opt || {}; LANG.miss.on(); all.clear(); toasts.clear();
    seenToast.observe(document.body, { childList: true, subtree: true, characterData: true });
    const tabs = TABS.map(t => t[0]);
    /* seed some personal data so lists, grocery and plan screens have content */
    try { const ids = RECIPES.slice(0, 6).map(r => r.id); ids.forEach(id => { if (!S.fav.includes(id)) S.fav.push(id); S.basket[id] = R_(id).s; }); save(); } catch (e) {}
    for (const t of tabs) { await home(t); grab(); if (opt.depth !== 0) await tapAll(() => document.getElementById("view"), opt.depth || 2, () => home(t)); }
    /* recipe page, cook mode, settings, What's New, search, book */
    const id = opt.recipe || RECIPES[0].id;
    const det = async () => { await home("home"); openDetail(id); await sleep(400); };
    await det(); grab(); await tapAll(() => document.getElementById("sheetIn"), 1, det);
    const set = async () => { await home("home"); settings(); await sleep(400); document.querySelectorAll("#sheetIn details").forEach(d => d.open = true); };
    await set(); grab(); await tapAll(() => document.getElementById("sheetIn"), 1, set);
    try { await home("home"); DISC.wnShow(DISC.histList()); await sleep(400); grab(); } catch (e) {}
    const srch = async () => { await home("home"); A.gSearch(); await sleep(400); const i = document.getElementById("gq"); if (i) { i.value = "chicken"; i.dispatchEvent(new Event("input", { bubbles: true })); } await sleep(600); };
    await srch(); grab(); await tapAll(() => document.getElementById("sheetIn"), 1, srch);
    try { await home("home"); openCook(id); await sleep(400); grab(); for (let i = 0; i < 4; i++) { const nx = document.querySelector('[data-a="ckNext"]'); if (!nx) break; nx.click(); await sleep(250); grab(); } } catch (e) {}
    try { await home("cookbook"); openBook(0); await sleep(1500); grab(); for (let i = 0; i < 6; i++) { try { pf.flipNext(); } catch (e) {} await sleep(1100); grab(); } const toc = document.getElementById("bkToc"); if (toc) { toc.click(); await sleep(800); grab(); } } catch (e) {}
    try { await home("recipes"); A.rFilt(); await sleep(300); grab(); A.rFilt(); } catch (e) {}
    try { await home("home"); A.gSearch(); await sleep(300); const i = document.getElementById("gq"); i.value = "soup"; i.dispatchEvent(new Event("input", { bubbles: true })); await sleep(600); A.dFilt(); await sleep(300); grab(); } catch (e) {}
    try { await home("home"); timers && timers(); await sleep(300); grab(); } catch (e) {}
    await home("home");
    seenToast.disconnect();
    const miss = LANG.miss.list(); LANG.miss.off();
    return { miss, seen: [...all], toasts: [...toasts] };
  }
  window.__I18N = { crawl, visibleText };
})();
