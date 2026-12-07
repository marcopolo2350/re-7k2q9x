/* Navigation restore, SVG icons, version display. Loaded after every other app script.
   - Restores direct tabs for the animated Cookbook and the Pantry (v3.0 had folded them away: the page-turn book was
     reachable from nowhere and Pantry was labelled "Kitchen").
   - Replaces decorative interface emojis with local SVG icons (food emojis used as recipe art are left alone).
   - Shows the running release/build under Settings and offers a data-safe update. */
// RELEASE (the displayed release number) is defined in release.js, set by tools/release.py.
const ICONS = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  book: '<path d="M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14"/>',
  jar: '<path d="M8 3h8v3H8zM6 8c0-1 1-2 2-2h8c1 0 2 1 2 2v11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z"/><path d="M6 12h12"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  cart: '<path d="M3 4h2l2.5 11h10l2-8H6.5"/><circle cx="9" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/>',
  pot: '<path d="M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM2 10h20M9 6c0-2 2-2 2-4M14 6c0-2 2-2 2-4"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01"/>',
  knife: '<path d="M4 20l9-9M13 11l5-8c2 4 1 8-3 11z"/>',
  bowl: '<path d="M3 11h18a9 9 0 0 1-18 0zM8 7c0-1.5 1.5-1.5 1.5-3"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  warn: '<path d="M12 3l10 18H2zM12 10v5M12 18h.01"/>',
  bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9h.01M15 15h.01M9 15h.01M15 9h.01"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  flame: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 2 1 2 0-3 1-5 2-8z"/>',
  star: '<path d="M12 3l2.7 6 6.3.6-4.8 4.3 1.5 6.3L12 17l-5.7 3.2 1.5-6.3L3 9.6 9.3 9z"/>',
  signal: '<path d="M5 20v-4M10 20v-8M15 20V8M20 20V4"/>',
  heart: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', up: '<path d="M6 15l6-6 6 6"/>', down: '<path d="M6 9l6 6 6-6"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  speaker: '<path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>', speakeroff: '<path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 10l4 4M21 10l-4 4"/>',
  play: '<path d="M8 5l11 7-11 7z"/>', pause: '<path d="M8 5v14M16 5v14"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>', box: '<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/>', plate: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/>'
};
const ic = (n, c) => `<svg class="ico ${c || ""}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[n] || ""}</svg>`;

/* ---- tabs: Home, Cookbook (the animated book), Favorites, Pantry, Plan, Shop, Cook ---- */
TABS.splice(0, TABS.length, ["home", ic("home"), "Home"], ["cookbook", ic("book"), "Cookbook"], ["favorites", ic("heart"), "Favorites"], ["pantry", ic("jar"), "Pantry"], ["plan", ic("cal"), "Plan"], ["groceries", ic("cart"), "Shop"], ["cook", ic("pot"), "Cook"]);

/* ---- Cookbook tab keeps a way to the searchable recipe list ---- */
const _vCookbook = V.cookbook;
V.cookbook = () => _vCookbook() + `<button class="btn full ghost" style="margin-top:12px" data-a="go" data-t="recipes">${ic("signal")} Browse and search all recipes</button>`;

/* ---- Home: two direct doors at the top ---- */
const _vHomeNav = V.home;
V.home = function () {
  let h = _vHomeNav();
  const resume = S.resume && RID[S.resume.id];
  const cook = resume
    ? `<button class="nt" data-a="resume">${ic("book")}<b>Cookbook</b><small>Continue: ${esc(RID[S.resume.id].n)}</small></button>`
    : `<button class="nt" data-a="go" data-t="cookbook">${ic("book")}<b>Cookbook</b><small>Open the book</small></button>`;
  const pn = (S.pantry || []).length;
  const tiles = `<div class="nav-tiles">${cook}<button class="nt" data-a="go" data-t="pantry">${ic("jar")}<b>Pantry</b><small>${pn} ingredient${pn === 1 ? "" : "s"} · what can I make</small></button></div>`;
  return h.includes('<section class="dash">') ? h.replace('<section class="dash">', () => tiles + '<section class="dash">') : tiles + h;
};

/* ---- replace decorative emojis with SVG icons ---- */
const EMOJI = [["👩‍🍳", "pot"], ["🗓", "cal"], ["🏠", "home"], ["📖", "book"], ["📚", "book"], ["🧺", "jar"], ["🛒", "cart"], ["⏱", "timer"], ["🆘", "help"], ["🔪", "knife"],
  ["🥣", "bowl"], ["🛟", "shield"], ["✅", "check"], ["⚠", "warn"], ["⛔", "warn"], ["🔖", "bookmark"], ["🎰", "dice"], ["🌍", "globe"], ["🔥", "flame"], ["⭐", "star"],
  ["📶", "signal"], ["💛", "heart"], ["🔎", "search"], ["🔍", "search"], ["⚙", "gear"], ["🤔", ""],
  ["🔊", "speaker"], ["🔈", "speakeroff"], ["▶", "play"], ["⏸", "pause"], ["✏", "edit"], ["🗑", "trash"], ["⏰", "timer"], ["⬇", "down"], ["♥", "heart"], ["🥡", "box"], ["🍽", "plate"]];
const EMAP = Object.fromEntries(EMOJI);
const ERE = new RegExp("(" + EMOJI.map(e => e[0]).join("|") + ")\\uFE0F?", "g");
/* any other pictographic emoji (with its joiners, skin tones and variation selectors) is decorative and removed */
const XRE = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}]/u;
const stripE = s => s.replace(/(?:[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}][\u{1F3FB}-\u{1F3FF}️⃣]*‍?)+ ?/gu, "").replace(/^\s*[·•]\s*/, "");
function iconify(root) {
  if (!root) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => {
    if (!XRE.test(n.nodeValue)) return NodeFilter.FILTER_REJECT;
    const p = n.parentNode; if (!p || /^(SCRIPT|STYLE|TEXTAREA|TITLE)$/.test(p.nodeName)) return NodeFilter.FILTER_REJECT;
    return NodeFilter.FILTER_ACCEPT; } });
  const nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
  nodes.forEach(n => {
    /* in pickers and inside the book's pages, emojis are simply removed; elsewhere known ones become SVG icons */
    if (/^(OPTION|SELECT|OPTGROUP)$/.test(n.parentNode.nodeName) || n.parentNode.closest("#book,#stage")) { n.nodeValue = stripE(n.nodeValue); return; }
    const t = n.nodeValue, frag = document.createDocumentFragment(); let last = 0, m; ERE.lastIndex = 0;
    while ((m = ERE.exec(t))) { frag.appendChild(document.createTextNode(t.slice(last, m.index))); const k = EMAP[m[1]]; if (k) { const s = document.createElement("span"); s.className = "ei"; s.innerHTML = ic(k); frag.appendChild(s); } last = m.index + m[0].length; }
    frag.appendChild(document.createTextNode(t.slice(last)));
    frag.childNodes.forEach(c => { if (c.nodeType === 3) c.nodeValue = stripE(c.nodeValue); });
    n.parentNode.replaceChild(frag, n);
  });
}
let _iq = 0;

/* batched on a short timer: a backgrounded page still runs it (an animation frame may never come), and it can never block the page */
new MutationObserver(() => { if (_iq) return; _iq = setTimeout(() => { _iq = 0; heartify(document.body); iconify(document.body); }, 30); }).observe(document.body, { childList: true, subtree: true });

/* ---- Shop tab: selected meals have their own page ---- */
const _vGrocNav = V.groceries;
V.groceries = () => { const n = Object.keys(S.basket || {}).filter(id => RID[id]).length; return (n ? `<button class="card row sb selbar" data-a="go" data-t="selected"><span><b>${n}</b> selected meal${n === 1 ? "" : "s"}</span><span>View meals ›</span></button>` : "") + _vGrocNav(); };

/* ---- version display and data-safe update ---- */
/* The running build is the version of the service worker that served this page, asked directly (v5.11.1 and later answer);
   the newest cache name is only a fallback for older workers, which cannot answer. */
const BOOT_SW = "serviceWorker" in navigator ? navigator.serviceWorker.controller : null;
function swVersion(w, ms) {
  return new Promise(ok => {
    if (!w) return ok("");
    const ch = new MessageChannel(); const t = setTimeout(() => ok(""), ms || 1500);
    ch.port1.onmessage = e => { clearTimeout(t); ok((e.data && e.data.version) || ""); };
    try { w.postMessage({ type: "version" }, [ch.port2]); } catch (e) { clearTimeout(t); ok(""); }
  });
}
let _bootBuild = null;
const bootBuild = () => _bootBuild || (_bootBuild = swVersion(BOOT_SW));
async function appBuild() {
  let running = await bootBuild(), latest = "";
  if (!running) try { const k = (await caches.keys()).filter(x => x.startsWith("shell-")); running = k.length ? k[k.length - 1].slice(6) : ""; } catch (e) {}
  try { const t = await (await fetch("sw.js", { cache: "no-store" })).text(); latest = (t.match(/const VERSION="([^"]+)"/) || [])[1] || ""; } catch (e) {}
  return { running, latest };
}
const _settingsNav = settings;
settings = function () {
  _settingsNav();
  const host = document.querySelector("#sheetIn .d-body"); if (!host) return;
  const box = document.createElement("section"); box.className = "verbox"; box.setAttribute("aria-label", "App version");
  box.innerHTML = `<h3>About this app</h3><div class="small">Release <b>${RELEASE}</b> · ${RECIPES.length} recipes</div><div class="small" id="verLine">Checking build…</div>`;
  host.appendChild(box);
  if (_upd) { updLine("Downloading the new version… keep the app open."); return; }
  appBuild().then(({ running, latest }) => {
    const el = document.getElementById("verLine"); if (!el || _upd) return;
    if (running && latest && running !== latest) { el.innerHTML = `Running build ${esc(running)}; a newer build ${esc(latest)} is available. <button class="btn sm" data-a="appUpdate">Update now (keeps your data)</button>`; }
    else el.textContent = running ? `Build ${running} · up to date` : "Build information unavailable offline";
  });
};
/* Update now: download the new worker, wait until it has activated and controls this page, then reload once.
   If that cannot complete, nothing reloads: the status says which build is still running and offers a retry. */
let _upd = null, UPD_WAIT = 45000; /* how long to wait for the new version to take over */
function updLine(html) { const el = document.getElementById("verLine"); if (el) el.innerHTML = html; }
async function waitForBuild(reg, want, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const c = navigator.serviceWorker.controller;
    if (c && (await swVersion(c, 1000)) === want) return true;
    if (reg.waiting && !reg.installing) { try { reg.waiting.postMessage({ type: "skip" }); } catch (e) {} }
    await new Promise(r => setTimeout(r, 300));
  }
  return false;
}
async function runUpdate() {
  const { running, latest } = await appBuild();
  const fail = why => { updLine(`${esc(why)} Still running build ${esc(running || "unknown")}; your data is unchanged. <button class="btn sm" data-a="appUpdate">Try again</button>`); toast(why); return false; };
  if (!latest) return fail("Couldn't reach the site to download the update.");
  if (running === latest) { updLine(`Build ${esc(running)} · up to date`); toast("Already up to date"); return true; }
  updLine("Downloading the new version… keep the app open."); toast("Downloading the update…");
  let reg = null; try { reg = await navigator.serviceWorker.getRegistration(); } catch (e) {}
  if (!reg) return fail("Offline support isn't set up in this browser, so it can't update here.");
  try { await reg.update(); } catch (e) { return fail("Couldn't download the update."); }
  if (!(await waitForBuild(reg, latest, UPD_WAIT))) return fail("The update didn't finish installing.");
  try { sessionStorage.setItem("upd-expect", latest); } catch (e) {}
  location.reload(); return true;
}
A.appUpdate = () => _upd || (_upd = runUpdate().finally(() => { _upd = null; }));
/* after the reload, confirm the build that is actually running (shown once; never reloads again by itself) */
(() => {
  let want = ""; try { want = sessionStorage.getItem("upd-expect") || ""; sessionStorage.removeItem("upd-expect"); } catch (e) {}
  if (!want) return;
  bootBuild().then(b => { window.UPDATE_RESULT = { want, running: b, ok: b === want }; toast(b === want ? "Updated to build " + b + " ✓" : "The update didn't take effect yet. Settings → About this app (at the bottom) → Update now to try again"); });
})();
/* if a newer build is waiting at launch, say so once per session */
appBuild().then(({ running, latest }) => { if (running && latest && running !== latest && !sessionStorage.getItem("upd")) { try { sessionStorage.setItem("upd", "1"); } catch (e) {} toast("A newer version is ready: Settings → About this app (at the bottom) → Update now"); } });

/* ---- hearts on recipe thumbnails: tap the heart to save or unsave, like other recipe apps ----
   Added to every large clickable thumbnail (art and large mini) outside the book and the recipe sheet. Recipe cards
   (.rc) already carry their own heart. The heart is a button with data-a="fav", so the global click handler toggles the
   favorite instead of opening the recipe. */
/* ---- v5.24.1: one Favorites heart everywhere ----
   Every favorite button (data-a="fav" or "dFav" with data-id) shows the state of S.fav: a solid red heart when saved, an
   outlined heart when not. Screens used to draw "♥"/"♡" text, and iconify() turned "♥" into the outline icon while "♡"
   stayed text, so a saved recipe looked unsaved. favSync() replaces those glyphs with one heart icon and sets the
   "fav-on" class from isFav(); CSS fills the icon only for fav-on. It runs on every render and DOM change (via heartify)
   and right after every toggle, so all copies of a recipe's heart change together. */
const HEART_SEL = '[data-a="fav"][data-id],[data-a="dFav"][data-id]';
function favSync(root) {
  if (!root || typeof isFav !== "function") return;
  (root.matches && root.matches(HEART_SEL) ? [root] : root.querySelectorAll(HEART_SEL)).forEach(el => {
    const id = +el.dataset.id, on = isFav(id);
    if (!el.querySelector(".ico")) {
      const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); const ts = []; while (tw.nextNode()) ts.push(tw.currentNode);
      let done = false;
      ts.forEach(t => { if (/[♥♡]/.test(t.nodeValue)) { const parts = t.nodeValue.split(/[♥♡]️?/); const f = document.createDocumentFragment(); parts.forEach((p, i) => { if (i) { if (!done) { const s = document.createElement("span"); s.className = "ei fh"; s.innerHTML = ic("heart"); f.appendChild(s); done = true; } } if (p) f.appendChild(document.createTextNode(p)); }); t.parentNode.replaceChild(f, t); } });
      if (!done && !el.textContent.trim()) { const s = document.createElement("span"); s.className = "ei fh"; s.innerHTML = ic("heart"); el.appendChild(s); }
    }
    if (el.classList.contains("fav-on") !== on || el.getAttribute("aria-pressed") !== String(on)) {
      el.classList.toggle("fav-on", on); el.setAttribute("aria-pressed", String(on));
      if (el.matches(".dt-h, .qa")) el.classList.toggle("on", on);
      if (el.matches(".btn")) { el.classList.toggle("rose", on); el.classList.toggle("ghost", !on); }
      for (const t of el.childNodes) if (t.nodeType === 3 && /^\s*Saved?\s*$/.test(t.nodeValue)) t.nodeValue = t.nodeValue.replace(/Saved?/, on ? "Saved" : "Save");
      if (!el.textContent.trim() || el.matches(".hrt, .thrt, .dt-h")) el.setAttribute("aria-label", on ? "Remove from favorites" : "Save to favorites");
    }
  });
}
/* ---- v5.24.1: the signature Favorites animation ----
   Plays only when someone taps a heart (it is started from the A.fav action, never from rendering), after the toggle has
   been saved, on whatever copy of that heart is on screen. Saving: the heart fills ruby red with a heartbeat bounce,
   small rose hearts and champagne-gold sparkles burst out, a heart floats to the Favorites tab (when the tab bar is
   visible) and the tab pulses; about 800 ms. Removing: a short, quiet shrink back to the outline. CSS + SVG + the
   browser's own Web Animations, in a layer that ignores touches; a new tap cancels the previous run. With Reduce Motion,
   only the heart's state changes. Vibration is used only where the browser supports it (not iPhone Safari). */
const favRM = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
let favLayer = null;
function favFxLayer() { if (!favLayer || !favLayer.isConnected) { favLayer = document.createElement("div"); favLayer.className = "fxl"; favLayer.setAttribute("aria-hidden", "true"); document.body.appendChild(favLayer); } return favLayer; }
function favNearest(id, rect) {
  let best = null, bd = 1e9;
  document.querySelectorAll(`[data-a="fav"][data-id="${id}"],[data-a="dFav"][data-id="${id}"]`).forEach(e => { const r = e.getBoundingClientRect(); if (!r.width || !r.height) return; const d = rect ? Math.hypot(r.left - rect.left, r.top - rect.top) : 0; if (d < bd) { bd = d; best = e; } });
  return bd < 160 ? best : null;
}
function favFx(id, rect, on) {
  const btn = favNearest(id, rect); if (!btn) return;
  try { if (navigator.vibrate) navigator.vibrate(on ? 12 : 6); } catch (e) {}
  if (favRM()) return;
  const L = favFxLayer(); L.querySelectorAll(`[data-fx="${id}"]`).forEach(n => n.remove());
  btn.classList.remove("fav-pop", "fav-unpop"); void btn.offsetWidth; btn.classList.add(on ? "fav-pop" : "fav-unpop");
  clearTimeout(btn._fxT); btn._fxT = setTimeout(() => btn.classList.remove("fav-pop", "fav-unpop"), 900);
  if (!on) return;
  const ico = btn.querySelector(".ico"), box = (ico || btn).getBoundingClientRect(), cx = box.left + box.width / 2, cy = box.top + box.height / 2;
  const b = document.createElement("div"); b.className = "fxb"; b.dataset.fx = id; b.style.left = cx + "px"; b.style.top = cy + "px";
  let h = "";
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 - Math.PI / 2 + .26, r = 30 + (i % 2) * 9; h += `<i class="fxh" style="--dx:${(Math.cos(a) * r).toFixed(1)}px;--dy:${(Math.sin(a) * r).toFixed(1)}px;--d:${i * 16}ms">${ic("heart")}</i>`; }
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, r = 21 + (i % 2) * 11; h += `<i class="fxs" style="--dx:${(Math.cos(a) * r).toFixed(1)}px;--dy:${(Math.sin(a) * r).toFixed(1)}px;--d:${30 + i * 18}ms"></i>`; }
  b.innerHTML = h; L.appendChild(b); setTimeout(() => b.remove(), 900);
  const tabB = document.querySelector('#tabs [data-t="favorites"]');
  if (!tabB || !tabB.animate) return;
  const tr = tabB.getBoundingClientRect(); if (!tr.width || tr.top < 0 || tr.bottom > innerHeight + 1) return;
  const hit = document.elementFromPoint(tr.left + tr.width / 2, tr.top + tr.height / 2); if (!hit || !tabB.contains(hit)) return;
  const f = document.createElement("div"); f.className = "fxf"; f.dataset.fx = id; f.innerHTML = ic("heart"); f.style.left = cx + "px"; f.style.top = cy + "px"; L.appendChild(f);
  const tx = tr.left + tr.width / 2 - cx, ty = tr.top + tr.height * .32 - cy;
  const an = f.animate([{ transform: "translate(0,0) scale(.5)", opacity: 0 }, { transform: "translate(0,-8px) scale(1.1)", opacity: 1, offset: .2 }, { transform: `translate(${tx * .45}px,${ty * .45 - 36}px) scale(.9)`, opacity: 1, offset: .55 }, { transform: `translate(${tx}px,${ty}px) scale(.42)`, opacity: .15 }], { duration: 600, delay: 90, easing: "cubic-bezier(.45,0,.25,1)", fill: "both" });
  an.onfinish = () => { f.remove(); tabB.classList.remove("fav-pulse"); void tabB.offsetWidth; tabB.classList.add("fav-pulse"); setTimeout(() => tabB.classList.remove("fav-pulse"), 320); };
}
/* the toast for saving gets a filled heart; any other toast clears that style */
{ const _toastF = toast; toast = function (t) { const el = document.getElementById("toast"); if (el) el.classList.remove("tfav"); return _toastF.apply(this, arguments); }; }
{ const _favT = A.fav; if (_favT) A.fav = function (el) {
  const id = el && el.dataset ? +el.dataset.id : 0, rect = el && el.getBoundingClientRect ? el.getBoundingClientRect() : null;
  const r = _favT.apply(this, arguments); favSync(document);
  if (id) { const on = isFav(id); if (on) { const t = document.getElementById("toast"); if (t) { t.innerHTML = `<span class="ei fh">${ic("heart")}</span> Saved to Favorites`; t.classList.add("tfav"); } } setTimeout(() => { favSync(document); favFx(id, rect, on); }, 0); }
  return r;
}; }
function heartify(root) {
  if (!root || typeof isFav !== "function") return;
  root.querySelectorAll('[data-a="open"][data-id]').forEach(el => {
    if (el.tagName === "BUTTON" || el.closest("#book, #sheetIn, .rc, .rnav")) return;
    const th = el.matches(".art, .mini.lg") ? el : el.querySelector(".art, .mini.lg");
    const id = +el.dataset.id;
    if (!th || !RID[id]) return;
    let b = th.querySelector(":scope > .thrt");
    if (!b) { b = document.createElement("button"); b.className = "thrt"; b.dataset.a = "fav"; b.dataset.id = id; th.appendChild(b); }
    const on = isFav(id);
    if (b.dataset.on !== String(on)) { b.dataset.on = String(on); b.classList.toggle("on", on); }
  });
  favSync(root);
}
const _renderNav = render;
/* v5.24.1: a redraw of the same tab (for example after saving a favorite) keeps each sideways-scrolling strip where it was,
   so the card you tapped stays under your finger */
const hScrollers = v => [...v.querySelectorAll("div, ul, section")].filter(e => e.scrollWidth > e.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(e).overflowX));
render = function (k) {
  const v = document.getElementById("view"), t0 = tab; let sx = null;
  try { if (v) { sx = hScrollers(v).map(e => e.scrollLeft); if (!sx.some(x => x > 0)) sx = null; } } catch (e) { sx = null; }
  _renderNav(k);
  if (sx && tab === t0) try { const L = hScrollers(v); if (L.length === sx.length) L.forEach((e, i) => { e.scrollLeft = sx[i]; }); } catch (e) {}
  heartify(document.body); iconify(document.body);
};
if (!TABS.some(t => t[0] === tab)) tab = "home";
render(true);
document.body.classList.add("navready");

if (/[?&]selftest=nav/.test(location.search)) (f => window.APP_READY ? f() : addEventListener("app-ready", f, { once: true }))(() => { const b = document.createElement("script"); b.src = "selftest-nav.js?v=" + Date.now(); document.body.appendChild(b); }); /* starts when the whole app is ready, not after a fixed delay */

/* Backup codes (ROSESEATS1) are restored through a field-by-field whitelist; keep the reader fields too. */
const _cleanImportNav = cleanImport;
cleanImport = function (txt) {
  const f = _cleanImportNav(txt);
  let o = null; const t = (txt || "").trim();
  try { o = t.startsWith("ROSESEATS1:") ? JSON.parse(decodeURIComponent(escape(atob(t.slice(11))))) : JSON.parse(t); if (o && o.state) o = o.state; } catch (e) { return f; }
  if (Array.isArray(o.bm)) f.bm = o.bm.filter(x => RID[x]);
  if (Array.isArray(o.recent)) f.recent = o.recent.filter(x => RID[x]).slice(0, 12);
  if (o.resume && RID[o.resume.id]) f.resume = { part: +o.resume.part || 0, id: +o.resume.id, at: +o.resume.at || 0 };
  return f;
};
