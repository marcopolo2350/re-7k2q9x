/* Navigation restore, SVG icons, version display. Loaded after every other app script.
   - Restores direct tabs for the animated Cookbook and the Pantry (v3.0 had folded them away: the page-turn book was
     reachable from nowhere and Pantry was labelled "Kitchen").
   - Replaces decorative interface emojis with local SVG icons (food emojis used as recipe art are left alone).
   - Shows the running release/build under Settings and offers a data-safe update. */
// RELEASE (the displayed release number) is defined in release.js, set by tools/release.py.
const ICONS = {
  folder: '<path d="M3.5 7a1.5 1.5 0 0 1 1.5-1.5h4.2l2 2.3H19A1.5 1.5 0 0 1 20.5 9.3V17A1.5 1.5 0 0 1 19 18.5H5A1.5 1.5 0 0 1 3.5 17z"/><path d="M12 10.7v5M9.5 13.2h5"/>',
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
/* ---- v5.24.2: "The Enchanted Rose", the signature Favorites animation (3.5 s since v5.25.0; stage plan in favFx below) ----
   Starts only when someone taps a heart to save (from the A.fav action, never from rendering), after the favorite is
   already saved. Five distinct stages, drawn in one screen-level SVG overlay that ignores touches:
     1 Heartbeat        0.0-0.4 s  the heart beats ruby red, golden rings expand across the screen with a soft glow,
                                   a ripple crosses the recipe photo and a gold light traces the card
     2 Enchanted Bloom  0.4-1.2 s  a long golden vine draws itself across the screen with tendrils and 12 leaves; three
                                   roses bloom along it, growing in size, then the large central rose
     3 Crystal Heart    1.2-2.0 s  the central rose opens to reveal a large faceted ruby heart (about 40% of the screen's
                                   shorter side, capped on tablets) with slowly turning ribbons, floating petals, shimmer
     4 Magical Journey  2.0-2.9 s  the heart sweeps across the screen to the Favorites tab; the vine dissolves into 140
                                   points of stardust; petals, ruby hearts, gold motes and a ribbon of light follow
     5 Grand Finale     2.9-3.5 s  the Favorites icon becomes a ruby jewel in a large golden wreath, a ring of light and a
                                   wave cross the screen and tab bar, rose petals fall slowly, and the tab is left showing
                                   its solid red heart
   No text, toast or sound. Removing a favorite is a quiet return to the outline. A new tap, unsaving, or moving to
   another screen fades a running animation out within a quarter second. If the tab bar is hidden (a panel or the book
   is open) the heart rises and dissolves into stardust and petals instead of stage 5. With Reduce Motion, only the
   heart changes. All positions come from the real screen size and element positions (portrait, landscape, iPad). */
const favRM = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
let favLayer = null; const FXRUN = new Set();
function favFxLayer() { if (!favLayer || !favLayer.isConnected) { favLayer = document.createElement("div"); favLayer.className = "fxl"; favLayer.setAttribute("aria-hidden", "true"); document.body.appendChild(favLayer); } return favLayer; }
function favNearest(id, rect) {
  let best = null, bd = 1e9;
  document.querySelectorAll(`[data-a="fav"][data-id="${id}"],[data-a="dFav"][data-id="${id}"]`).forEach(e => { const r = e.getBoundingClientRect(); if (!r.width || !r.height) return; const d = rect ? Math.hypot(r.left - rect.left, r.top - rect.top) : 0; if (d < bd) { bd = d; best = e; } });
  return bd < 160 ? best : null;
}
const ER_NS = "http://www.w3.org/2000/svg";
function erEl(tag, at, parent) { const e = document.createElementNS(ER_NS, tag); if (at) for (const k in at) e.setAttribute(k, at[k]); if (parent) parent.appendChild(e); return e; }
const ER_PETAL = "M0 0 C-13 -3 -17 -20 -8 -27 C-3 -31 3 -31 8 -27 C17 -20 13 -3 0 0Z"; /* broad, rounded rose petal */
const ER_LEAF = "M0 0 C6 -7 16 -7 22 0 C16 7 6 7 0 0Z";
const ER_HEART = "M0 18 C-26 2 -30 -14 -16 -22 C-8 -27 -2 -22 0 -15 C2 -22 8 -27 16 -22 C30 -14 26 2 0 18Z";
function erDefs(svg) {
  const d = erEl("defs", null, svg);
  d.innerHTML = `<linearGradient id="erGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF3C8"/><stop offset=".45" stop-color="#E8C066"/><stop offset="1" stop-color="#B8862E"/></linearGradient>
<radialGradient id="erPetal" cx="0" cy="-4" r="30" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#5E0B1C"/><stop offset=".45" stop-color="#B5132F"/><stop offset=".82" stop-color="#E0465F"/><stop offset="1" stop-color="#F7A9B7"/></radialGradient>
<radialGradient id="erPetal2" cx="0" cy="-2" r="22" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4A0716"/><stop offset=".6" stop-color="#9E1029"/><stop offset="1" stop-color="#D8354F"/></radialGradient>
<linearGradient id="erLoose" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7B3C0"/><stop offset=".6" stop-color="#D23A55"/><stop offset="1" stop-color="#8E1430"/></linearGradient>
<linearGradient id="erLeaf" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#B98F37"/><stop offset=".5" stop-color="#E9CF86"/><stop offset="1" stop-color="#C9A04A"/></linearGradient>
<radialGradient id="erRuby" cx="-8" cy="-12" r="34" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FF8396"/><stop offset=".35" stop-color="#E0193C"/><stop offset=".75" stop-color="#9C0C26"/><stop offset="1" stop-color="#5A0614"/></radialGradient>
<radialGradient id="erRipple"><stop offset="0" stop-color="#FFF1C4" stop-opacity=".75"/><stop offset=".55" stop-color="#E8C066" stop-opacity=".32"/><stop offset="1" stop-color="#E8C066" stop-opacity="0"/></radialGradient>
<radialGradient id="erHalo"><stop offset="0" stop-color="#FFE9B0" stop-opacity=".8"/><stop offset=".5" stop-color="#F3B6C2" stop-opacity=".25"/><stop offset="1" stop-color="#F3B6C2" stop-opacity="0"/></radialGradient>
<linearGradient id="erShine" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#FFF6DA" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="erWave" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#F3D38A" stop-opacity="0"/><stop offset=".5" stop-color="#F3D38A" stop-opacity=".7"/><stop offset="1" stop-color="#F3D38A" stop-opacity="0"/></linearGradient>
<filter id="erSoft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
<clipPath id="erHeartClip"><path d="${ER_HEART}"/></clipPath>`;
}
/* a layered rose drawn around (0,0): outer, middle and inner petal rings and a curled centre */
function erRose(parent, x, y, s, big) {
  const pos = erEl("g", { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(3)})`, class: big ? "er-rose er-big" : "er-rose" }, parent);
  const halo = erEl("circle", { r: 40, fill: "url(#erHalo)", class: "er-halo" }, pos);
  /* overlapping rings, each turned against the last, with pink-lit petal edges: outer, middle, inner, then a cupped centre */
  const rings = [[5, 1, 0, "url(#erPetal)", "#F7A9B7"], [5, .76, 36, "url(#erPetal)", "#F08BA0"], [5, .54, 12, "url(#erPetal2)", "#E86A82"], [4, .36, 50, "url(#erPetal2)", "#D9506B"]].map(([n, k, off, f, edge]) => {
    const g = erEl("g", { class: "er-ring" }, pos);
    for (let i = 0; i < n; i++) erEl("path", { d: ER_PETAL, fill: f, stroke: edge, "stroke-opacity": .75, "stroke-width": .9 / k, transform: `rotate(${off + i * 360 / n}) scale(${k})` }, g);
    return g;
  });
  const c = erEl("g", { class: "er-ring" }, pos);
  erEl("circle", { r: 5.5, fill: "#5A0818" }, c);
  ["M-4 1 C-5 -5 4 -7 5 -1", "M-2.5 -1.5 C-2 -4 2.5 -4 2.6 -1 C2.6 1.6 -0.4 2.4 -1.2 0.4", "M-6 3 C-7 6 -1 8 3 6"].forEach(d => erEl("path", { d, fill: "none", stroke: "#F07A90", "stroke-width": 1.1, "stroke-linecap": "round" }, c));
  rings.push(c);
  return { pos, rings, halo };
}
function erCrystal(parent, x, y, s) {
  const pos = erEl("g", { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})`, class: "er-crystal" }, parent);
  const jr = erEl("g", null, pos), fl = erEl("g", null, jr), body = erEl("g", { transform: `scale(${s.toFixed(3)})` }, fl);
  erEl("circle", { r: 34, fill: "url(#erHalo)" }, body);
  erEl("path", { d: ER_HEART, fill: "url(#erRuby)", stroke: "url(#erGold)", "stroke-width": 1.4, "stroke-linejoin": "round" }, body);
  /* facets: light from the upper left, shade lower right */
  [["M0 -15 L-16 -22 L-8 0Z", "rgba(255,255,255,.28)"], ["M0 -15 L-8 0 L0 18Z", "rgba(255,255,255,.12)"], ["M0 -15 L16 -22 L8 0Z", "rgba(255,255,255,.08)"], ["M0 -15 L8 0 L0 18Z", "rgba(60,0,15,.22)"],
   ["M-16 -22 L-26 -6 L-8 0Z", "rgba(255,200,210,.22)"], ["M16 -22 L26 -6 L8 0Z", "rgba(60,0,15,.18)"], ["M-26 -6 L0 18 L-8 0Z", "rgba(80,0,20,.12)"], ["M26 -6 L0 18 L8 0Z", "rgba(50,0,12,.3)"]]
    .forEach(([d, f]) => erEl("path", { d, fill: f, stroke: "rgba(255,230,200,.25)", "stroke-width": .4 }, body));
  erEl("ellipse", { cx: -11, cy: -14, rx: 5, ry: 2.6, fill: "rgba(255,255,255,.85)", transform: "rotate(-30 -11 -14)" }, body);
  const shineClip = erEl("g", { "clip-path": "url(#erHeartClip)" }, body);
  const shine = erEl("rect", { x: -6, y: -30, width: 12, height: 60, fill: "url(#erShine)", transform: "skewX(-20)" }, shineClip);
  const rib = erEl("g", { class: "er-ribbons" }, fl);
  const ribbons = [-18, 24].map(a => erEl("ellipse", { rx: 46 * s, ry: 12 * s, fill: "none", stroke: "url(#erGold)", "stroke-width": 1.8, "stroke-linecap": "round", pathLength: 100, "stroke-dasharray": "26 74", transform: `rotate(${a})`, class: "er-ribbon", opacity: .9 }, rib));
  return { pos, jr, fl, body, shine, ribbons, rib };
}
function favFxCancel(fast) {
  FXRUN.forEach(run => { run.dead = true; run.t.forEach(clearTimeout); run.a.forEach(a => { try { a.cancel(); } catch (e) {} });
    if (run.tab) run.tab.classList.remove("er-jewel-on", "fav-pulse");
    const svg = run.svg; if (!svg) return; if (fast || !svg.animate) { svg.remove(); return; }
    const f = svg.animate([{ opacity: getComputedStyle(svg).opacity }, { opacity: 0 }], { duration: 250, fill: "forwards" }); f.onfinish = () => svg.remove(); setTimeout(() => svg.remove(), 400); });
  FXRUN.clear();
}
/* the Enchanted Rose, v5.25.0: stages start at 0, 0.4, 1.2, 2.0 and 2.9 s and it ends at 3.5 s (they were 0, 1.0, 3.0, 4.5, 6.5 and 8.3 s)
   heartbeat + golden rings 0-0.4 | vine and roses 0.4-1.2 | crystal heart and ribbons 1.2-2.0 | flight to Favorites 2.0-2.9 | wreath, wave, petals 2.9-3.5 */
const FX_OLD = [0, 1000, 3000, 4500, 6500, 8300], FX_NEW = [0, 400, 1200, 2000, 2900, 3500];
const FX_F = FX_NEW.slice(1).map((n, i) => (n - FX_NEW[i]) / (FX_OLD[i + 1] - FX_OLD[i]));
/* v5.25.0: the reverse of the save story. When a favorite is removed, a small ruby heart lifts off the Favorites tab, arcs up to the
   heart that was tapped and dissolves there as that heart turns to an outline: about one second, no text or sound, drawn in the same
   screen-level layer, never blocks touches. A new tap, or moving to another screen, ends it at once (favFxCancel). */
function favOut(btn) {
  const tab = document.querySelector('#tabs [data-t="favorites"]'), ti = tab && tab.querySelector(".i"); if (!ti) return;
  const tr = ti.getBoundingClientRect(); if (!tr.width || !tr.height) return;
  const tx = tr.left + tr.width / 2, ty = tr.top + tr.height / 2;
  const hb = (btn.querySelector(".ico") || btn).getBoundingClientRect(); if (!hb.width) return;
  const hx = hb.left + hb.width / 2, hy = hb.top + hb.height / 2;
  const top = document.elementFromPoint(tx, ty), covered = !top || !top.closest("#tabs"); /* a panel covers the tab bar: then the heart is released where it was tapped, without the flight */
  const W = innerWidth, H = innerHeight, k = Math.max(.9, Math.min(1.6, Math.min(W, H) / 390)), f = n => n.toFixed(1);
  const run = { t: [], a: [], dead: false, tab }; FXRUN.add(run);
  const svg = erEl("svg", { class: "er-svg", width: W, height: H, viewBox: `0 0 ${W} ${H}` }); svg.dataset.fx = "out"; run.svg = svg; erDefs(svg); favFxLayer().appendChild(svg);
  const anim = (el, kf, o) => { if (!el || !el.animate) return null; const a = el.animate(kf, Object.assign({ fill: "both" }, o)); run.a.push(a); return a; };
  const at = (ms, fn) => run.t.push(setTimeout(() => { if (!run.dead) fn(); }, ms));
  const grp = (x, y) => erEl("g", { transform: `translate(${f(x)} ${f(y)})` }, svg);
  const D0 = covered ? 0 : 650; /* when the arrival at the tapped heart begins */
  if (!covered) { tab.classList.add("fav-pulse"); at(460, () => tab.classList.remove("fav-pulse")); }
  /* a soft gold glow where the heart leaves the tab */
  if (!covered) anim(erEl("circle", { r: 22 * k, fill: "url(#erHalo)" }, grp(tx, ty)), [{ transform: "scale(.3)", opacity: 0 }, { transform: "scale(1)", opacity: 1, offset: .35 }, { transform: "scale(1.5)", opacity: 0 }], { duration: 420, easing: "ease-out" });
  /* the flight: up from the tab and over to the tapped heart on a curve, growing, then settling to the icon's size */
  const lift = Math.max(70, Math.min(220, Math.abs(ty - hy) * .35 + 60)), cx = (tx + hx) / 2 + (hx < W / 2 ? 44 : -44) * k, cy = Math.min(ty, hy) - lift;
  const P = u => ({ x: (1 - u) * (1 - u) * tx + 2 * (1 - u) * u * cx + u * u * hx, y: (1 - u) * (1 - u) * ty + 2 * (1 - u) * u * cy + u * u * hy });
  const sz = u => (.3 + .34 * Math.min(1, u * 1.7) - .1 * Math.max(0, (u - .6) / .4)) * k;
  const heart = covered ? grp(hx, hy) : grp(tx, ty), hp = erEl("path", { d: ER_HEART, fill: "url(#erRuby)", stroke: "url(#erGold)", "stroke-width": 1.8, "stroke-linejoin": "round" }, heart);
  const kf = []; for (let i = 0; i <= 10; i++) { const u = i / 10, q = P(u); kf.push({ transform: `translate(${f(q.x - tx)}px,${f(q.y - ty)}px) rotate(${f(-18 + 30 * u)}deg) scale(${sz(u).toFixed(3)})`, opacity: i === 0 ? 0 : 1, offset: u }); }
  if (!covered) anim(hp, kf, { duration: 600, delay: 60, easing: "cubic-bezier(.35,.1,.3,1)" });
  /* arrival: the heart opens up and dissolves while a ring of light and a few gold motes and petals are released */
  const end = covered ? `translate(0px,0px) rotate(12deg) scale(${sz(1).toFixed(3)})` : kf[10].transform;
  anim(hp, [{ transform: end, opacity: 1 }, { transform: end.replace(/scale\([^)]*\)/, `scale(${(sz(1) * 1.3).toFixed(3)})`), opacity: .8, offset: .4 }, { transform: end.replace(/scale\([^)]*\)/, `scale(${(sz(1) * 1.9).toFixed(3)})`), opacity: 0 }], { duration: 340, delay: D0, easing: "ease-out" });
  anim(erEl("circle", { r: 16 * k, fill: "none", stroke: "url(#erGold)", "stroke-width": 1.6 }, grp(hx, hy)), [{ transform: "scale(.2)", opacity: .9 }, { transform: "scale(1.7)", opacity: 0 }], { duration: 480, delay: D0 - 10, easing: "cubic-bezier(.2,.6,.3,1)" });
  for (let i = 0; i < 5; i++) { const a2 = -Math.PI / 2 + (i - 2) * .75 + (Math.random() - .5) * .3, d = (24 + Math.random() * 22) * k;
    anim(erEl("circle", { r: (1.6 + Math.random() * 1.4) * k, fill: "#F3D38A" }, grp(hx, hy)), [{ transform: "translate(0,0) scale(.4)", opacity: 0 }, { opacity: 1, offset: .25 }, { transform: `translate(${f(Math.cos(a2) * d)}px,${f(Math.sin(a2) * d)}px) scale(1)`, opacity: 0 }], { duration: 480, delay: D0 + 10 + i * 25, easing: "ease-out" }); }
  for (let i = 0; i < 3; i++) { const sx = (i - 1) * 18 * k + (Math.random() - .5) * 10;
    anim(erEl("ellipse", { rx: 3 * k, ry: 4.6 * k, fill: "url(#erLoose)" }, grp(hx, hy)), [{ transform: "translate(0,0) rotate(0)", opacity: 0 }, { opacity: .95, offset: .15 }, { transform: `translate(${f(sx)}px,${f((34 + Math.random() * 16) * k)}px) rotate(${f((Math.random() - .5) * 160)}deg)`, opacity: 0 }], { duration: 520, delay: D0 + 30 + i * 60, easing: "ease-in" }); }
  at(D0 + 650, () => { svg.remove(); FXRUN.delete(run); });
}
function favFx(id, rect, on) {
  favFxCancel(false);
  let btn = favNearest(id, rect);
  /* v5.25.0: when the list was rebuilt after the tap and the heart moved or is gone (sorted lists, removed cards), the story still
     plays from where the heart was tapped instead of silently not starting */
  if (!btn) { if (!rect) return; btn = { classList: { add() {}, remove() {} }, offsetWidth: 0, querySelector: () => null, getBoundingClientRect: () => rect }; }
  try { if (navigator.vibrate) navigator.vibrate(on ? 12 : 6); } catch (e) {}
  btn.classList.remove("fav-pop", "fav-unpop");
  if (favRM()) return;
  void btn.offsetWidth; btn.classList.add(on ? "fav-pop" : "fav-unpop");
  clearTimeout(btn._fxT); btn._fxT = setTimeout(() => btn.classList.remove("fav-pop", "fav-unpop"), on ? 480 : 400);
  if (!on) { try { favOut(btn); } catch (e) {} return; }
  /* sizes: decoration scale k, and the central rose / crystal heart at about 40% of the screen's shorter side
     (capped on tablets so it stays a centrepiece, not a wall) */
  const W = innerWidth, H = innerHeight, S0 = Math.min(W, H), k = Math.max(.9, Math.min(1.6, S0 / 390));
  const D = Math.max(140, Math.min(360, Math.min(W, H * .8) * .42));
  const run = { t: [], a: [], dead: false }; FXRUN.add(run);
  /* v5.25.0: the whole story runs in 3.5 s instead of 8.3 s. Each stage keeps all its effects but is compressed into its own
     window of the new timeline (FX_NEW); times written inside a stage are multiplied by that stage's factor: */
  let cur = FX_F[0];
  const at = (ms, f) => { const sp = cur; run.t.push(setTimeout(() => { if (run.dead) return; const prev = cur; cur = sp; try { f(); } finally { cur = prev; } }, ms * sp)); };
  const atStage = (n, f) => { const sp = FX_F[n]; run.t.push(setTimeout(() => { if (run.dead) return; const prev = cur; cur = sp; try { f(); } finally { cur = prev; } }, FX_NEW[n])); };
  const anim = (el, kf, o) => { if (!el || !el.animate) return null; o = Object.assign({ fill: "both" }, o); if (o.duration != null) o.duration *= cur; if (o.delay) o.delay *= cur; const a = el.animate(kf, o); run.a.push(a); return a; };
  const f = n => n.toFixed(1), cl = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const ico = btn.querySelector(".ico"), hb = (ico || btn).getBoundingClientRect(), hx = hb.left + hb.width / 2, hy = hb.top + hb.height / 2;
  const svg = erEl("svg", { class: "er-svg", width: W, height: H, viewBox: `0 0 ${W} ${H}` }); svg.dataset.fx = id; run.svg = svg; erDefs(svg); favFxLayer().appendChild(svg);
  const where = () => [typeof tab !== "undefined" ? tab : "", typeof sheetKind !== "undefined" ? sheetKind : "", (document.getElementById("book") || { classList: { contains: () => false } }).classList.contains("open")].join("|");
  const w0 = where(); const watch = setInterval(() => { if (run.dead || !svg.isConnected) { clearInterval(watch); return; } if (where() !== w0) { clearInterval(watch); favFxCancel(false); } }, 150); run.t.push(watch);
  const petal = (x, y, dxp, dyp, dur, dl, big) => { const g = erEl("g", { transform: `translate(${f(x)} ${f(y)}) scale(${(big ? 1.5 : 1) * k})`, class: "er-petal" }, svg); const p = erEl("path", { d: "M0 0 C-5 -4 -6 -12 0 -16 C6 -12 5 -4 0 0Z", fill: "url(#erLoose)", style: "transform-origin:0 -8px" }, g);
    const rot = (dxp > 0 ? 1 : -1) * (160 + Math.random() * 200), sx = dxp / ((big ? 1.5 : 1) * k), sy = dyp / ((big ? 1.5 : 1) * k);
    anim(p, [{ transform: "translate(0,0) rotate(0) scale(.6)", opacity: 0 }, { opacity: .95, offset: .1 }, { transform: `translate(${f(sx * .35 + 12)}px,${f(sy * .3)}px) rotate(${f(rot * .35)}deg) scale(1)`, offset: .4 }, { transform: `translate(${f(sx * .7 - 10)}px,${f(sy * .68)}px) rotate(${f(rot * .7)}deg) scale(.95)`, offset: .75 }, { transform: `translate(${f(sx)}px,${f(sy)}px) rotate(${f(rot)}deg) scale(.8)`, opacity: 0 }], { duration: dur, delay: dl, easing: "cubic-bezier(.3,.1,.5,1)" }); at(dl + dur + 40, () => g.remove()); };

  /* ---------- 1 HEARTBEAT 0-1 s: ruby heartbeat, expanding golden rings, luminous glow, photo ripple, card trace ---------- */
  const touch = erEl("g", { class: "er-touch" }, svg);
  const glow = erEl("circle", { cx: hx, cy: hy, r: 70 * k, fill: "url(#erHalo)", style: `transform-origin:${f(hx)}px ${f(hy)}px` }, touch);
  anim(glow, [{ transform: "scale(.2)", opacity: 0 }, { transform: "scale(1.1)", opacity: 1, offset: .2 }, { transform: "scale(.8)", opacity: .7, offset: .45 }, { transform: "scale(1.2)", opacity: .9, offset: .65 }, { transform: "scale(1.6)", opacity: 0 }], { duration: 1150, easing: "ease-out" });
  const RR = Math.min(S0 * .55, 300 * k);
  [0, 260, 520].forEach((dl, i) => { const g = erEl("g", { transform: `translate(${f(hx)} ${f(hy)})`, style: "transform-origin:0 0" }, touch);
    erEl("circle", { r: RR, fill: "none", stroke: "#F3D38A", "stroke-width": (12 - i * 2) * k, opacity: .3 }, g);
    erEl("circle", { r: RR, fill: "none", stroke: i === 1 ? "#E8B54A" : "url(#erGold)", "stroke-width": (3.6 - i * .8) * k, class: "er-ring" }, g);
    anim(g, [{ transform: "scale(.05)", opacity: 0 }, { transform: "scale(.25)", opacity: 1, offset: .2 }, { transform: "scale(1)", opacity: 0 }], { duration: 950, delay: dl, easing: "cubic-bezier(.2,.6,.3,1)" }); });
  const card = btn.closest(".rc, .card, .dt-card, [data-a='open'], .rq, .qa, .btn") || btn;
  const photo = btn.closest(".art, .mini") || card.querySelector(".art, .mini, .dt-img, img") || null;
  const cr = card.getBoundingClientRect(), pr = photo ? photo.getBoundingClientRect() : null;
  const rad = el => Math.min(30, parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0);
  if (pr && pr.width > 20) {
    const cp = erEl("clipPath", { id: "erPhoto" + id }, svg.querySelector("defs")); erEl("rect", { x: pr.left, y: pr.top, width: pr.width, height: pr.height, rx: rad(photo) }, cp);
    const g = erEl("g", { "clip-path": `url(#erPhoto${id})` }, touch), R = Math.max(...[[pr.left, pr.top], [pr.right, pr.top], [pr.left, pr.bottom], [pr.right, pr.bottom]].map(([x, y]) => Math.hypot(x - hx, y - hy)));
    const c = erEl("circle", { cx: hx, cy: hy, r: R, fill: "url(#erRipple)", class: "er-ripple", style: `transform-origin:${f(hx)}px ${f(hy)}px` }, g);
    anim(c, [{ transform: "scale(.04)", opacity: 0 }, { transform: "scale(.4)", opacity: 1, offset: .3 }, { transform: "scale(1)", opacity: 0 }], { duration: 900, easing: "ease-out" });
  }
  const trace = erEl("g", { class: "er-trace" }, touch), rr = { x: cr.left + .5, y: cr.top + .5, width: Math.max(1, cr.width - 1), height: Math.max(1, cr.height - 1), rx: rad(card) };
  [[6, .3, "#F3D38A"], [1.8, 1, "url(#erGold)"]].forEach(([w, o, st]) => { const r = erEl("rect", Object.assign({ fill: "none", stroke: st, "stroke-width": w, opacity: o, pathLength: 100, "stroke-dasharray": "100 100" }, rr), trace); anim(r, [{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }], { duration: 800, easing: "cubic-bezier(.4,0,.2,1)" }); });
  anim(trace, [{ opacity: 1 }, { opacity: 1, offset: .6 }, { opacity: 0 }], { duration: 1800 });
  at(1900, () => touch.remove());

  /* the bloom point B: the centre of the screen area away from the heart, with room for the large rose */
  const M = 30 * k, half = D / 2 + 12;
  let bx = W / 2, by = hy > H * .5 ? H * .34 : H * .6;
  bx = cl(bx, half + M, W - half - M); by = cl(by, half + M + 40, H - half - 120);
  const dx = bx - hx, dy = by - hy, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux, sd = hx < W / 2 ? 1 : -1;
  const LX = Math.max(L, W * .8); /* sideways swings follow the screen width, so the vine crosses the screen */
  const P = (a, b) => [cl(hx + ux * L * a + nx * LX * b * sd, M, W - M), cl(hy + uy * L * a + ny * LX * b * sd, M, H - M)];
  const pts = [[hx, hy], P(.06, .75), P(.32, .62), P(.42, .02), P(.52, -.62), P(.78, -.7), P(.86, -.18), P(.9, .25), P(.98, .22), [bx, by]];
  const seg = (a, b, c, d) => `C${f(a[0])} ${f(a[1])} ${f(b[0])} ${f(b[1])} ${f(c[0])} ${f(c[1])}`;
  const vineD = `M${f(pts[0][0])} ${f(pts[0][1])} ${seg(pts[1], pts[2], pts[3])} ${seg(pts[4], pts[5], pts[6])} ${seg(pts[7], pts[8], pts[9])}`;
  const vineG = erEl("g", { class: "er-vine" });
  const vGlow = erEl("path", { d: vineD, fill: "none", stroke: "#F7DE9C", "stroke-width": 11 * k, "stroke-linecap": "round", opacity: .32 }, vineG); /* glow as a wide soft stroke: no blur filter, cheap to draw */
  const vine = erEl("path", { d: vineD, fill: "none", stroke: "url(#erGold)", "stroke-width": 3.4 * k, "stroke-linecap": "round" }, vineG);
  const roses = [];

  /* ---------- 2 ENCHANTED BLOOM 1-3 s: a long golden vine, leaves, three roses and the large central rose ---------- */
  atStage(1, () => {
    svg.appendChild(vineG);
    const len = vine.getTotalLength(), pt = t => vine.getPointAtLength(len * t);
    const ang = t => { const a = pt(Math.max(0, t - .01)), b = pt(Math.min(1, t + .01)); return Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI; };
    [vine, vGlow].forEach(p => { p.setAttribute("stroke-dasharray", `${len} ${len}`); anim(p, [{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 1600, easing: "cubic-bezier(.4,.05,.35,1)" }); });
    const grow = u => 1600 * u; /* when the vine reaches fraction u */
    [[.18, 1], [.36, -1], [.55, 1], [.7, -1], [.86, 1]].forEach(([t, s2]) => at(grow(t), () => {
      const p = pt(t), a = ang(t) * Math.PI / 180, n = [-Math.sin(a) * s2, Math.cos(a) * s2], q = (u, v) => `${f(p.x + Math.cos(a) * u * k + n[0] * v * k)} ${f(p.y + Math.sin(a) * u * k + n[1] * v * k)}`;
      const tp = erEl("path", { d: `M${f(p.x)} ${f(p.y)} C${q(5, 18)} ${q(24, 30)} ${q(27, 13)} C${q(28, 4)} ${q(18, 3)} ${q(17, 10)}`, fill: "none", stroke: "url(#erGold)", "stroke-width": 1.8 * k, "stroke-linecap": "round", class: "er-tendril" }, vineG); const tl = tp.getTotalLength();
      tp.setAttribute("stroke-dasharray", `${tl} ${tl}`); anim(tp, [{ strokeDashoffset: tl }, { strokeDashoffset: 0 }], { duration: 500, easing: "ease-out" }); }));
    [.08, .14, .22, .29, .38, .45, .52, .6, .66, .74, .81, .9].forEach((t, i) => at(grow(t), () => {
      const p = pt(t), a = ang(t) + (i % 2 ? 58 : -58), g = erEl("g", { transform: `translate(${f(p.x)} ${f(p.y)}) rotate(${a.toFixed(0)}) scale(${(k * (1 + (i % 3) * .18)).toFixed(2)})`, class: "er-leaf" }, vineG);
      const l = erEl("g", { style: "transform-origin:0 0" }, g); erEl("path", { d: ER_LEAF, fill: "url(#erLeaf)", stroke: "rgba(140,100,30,.5)", "stroke-width": .5 }, l); erEl("path", { d: "M1 0 L20 0", stroke: "rgba(255,245,210,.8)", "stroke-width": .6 }, l);
      anim(l, [{ transform: "scale(0) rotate(-30deg)", opacity: 0 }, { transform: "scale(1.12) rotate(4deg)", opacity: 1, offset: .7 }, { transform: "scale(1) rotate(0)", opacity: 1 }], { duration: 420, easing: "ease-out" }); }));
    const bloom = (r, big) => { r.halo.style.transformOrigin = "0 0"; anim(r.halo, [{ opacity: 0, transform: "scale(.3)" }, { opacity: 1, transform: "scale(1)" }], { duration: big ? 800 : 560, easing: "ease-out" });
      r.rings.forEach((g, j) => { g.style.transformOrigin = "0 0"; anim(g, [{ transform: "scale(.08) rotate(-80deg)", opacity: 0 }, { transform: "scale(1.06) rotate(6deg)", opacity: 1, offset: .75 }, { transform: "scale(1) rotate(0)", opacity: 1 }], { duration: big ? 560 : 520, delay: (4 - j) * (big ? 55 : 70), easing: "cubic-bezier(.2,.8,.3,1)" }); }); };
    /* three roses along the vine, growing in size; the large central rose where the vine ends */
    [[.3, .42, 450], [.55, .5, 750], [.8, .58, 1050]].forEach(([t, s, ms]) => at(ms, () => { const p = pt(t), r = erRose(vineG, p.x, p.y, s * D / 60, false); roses.push(r); bloom(r, false);
      for (let i = 0; i < 3; i++) petal(p.x, p.y, (i % 2 ? 1 : -1) * (40 + i * 30) * k, (80 + i * 40) * k, 2400 + i * 200, 300 + i * 160); }));
    at(1250, () => { const r = erRose(vineG, bx, by, D / 60, true); roses.push(r); run.big = r; bloom(r, true); });
  });

  /* ---------- 3 CRYSTAL HEART 3-4.5 s: the central rose opens to reveal a large faceted ruby heart ---------- */
  let crystal = null; const CS = D * .86 / 56;
  atStage(2, () => {
    const big = run.big; if (!big) return;
    big.rings.forEach((g, j) => anim(g, [{ transform: "scale(1) rotate(0)", opacity: 1 }, { transform: `scale(${(1.45 - j * .08).toFixed(2)}) rotate(${j % 2 ? 26 : -26}deg)`, opacity: 0 }], { duration: 800 + j * 80, easing: "cubic-bezier(.3,.6,.4,1)" }));
    at(900, () => big.pos.remove());
    crystal = erCrystal(svg, bx, by, CS); [crystal.jr, crystal.fl, crystal.rib].forEach(g => { g.style.transformOrigin = "0 0"; });
    anim(crystal.body, [{ transform: `scale(${f(CS * .2)})`, opacity: 0 }, { transform: `scale(${(CS * 1.1).toFixed(3)})`, opacity: 1, offset: .7 }, { transform: `scale(${CS.toFixed(3)})`, opacity: 1 }], { duration: 650, delay: 120, easing: "ease-out" });
    anim(crystal.fl, [{ transform: "translate(0,0) rotate(-6deg) scale(1,1)" }, { transform: "translate(0,-8px) rotate(4deg) scale(.82,1)", offset: .3 }, { transform: "translate(0,-3px) rotate(-3deg) scale(1,1)", offset: .6 }, { transform: "translate(0,-7px) rotate(5deg) scale(.88,1)" }], { duration: 1500, delay: 200, easing: "ease-in-out" });
    anim(crystal.shine, [{ transform: "skewX(-20deg) translateX(-34px)" }, { transform: "skewX(-20deg) translateX(34px)" }], { duration: 650, delay: 400, iterations: 2, easing: "ease-in-out" });
    crystal.ribbons.forEach((e, i) => anim(e, [{ strokeDashoffset: i ? 0 : 100 }, { strokeDashoffset: i ? 100 : 0 }], { duration: 1500, delay: 250, iterations: Infinity, easing: "linear" }));
    anim(crystal.rib, [{ opacity: 0, transform: "rotate(0)" }, { opacity: 1, transform: "rotate(25deg)", offset: .2 }, { opacity: 1, transform: "rotate(-30deg)" }], { duration: 3200, delay: 250, easing: "ease-in-out" });
    /* floating petals and shimmering light around it */
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; petal(bx + Math.cos(a) * D * .45, by + Math.sin(a) * D * .45, Math.cos(a) * 60 * k, Math.sin(a) * 40 * k + 50 * k, 2200, 300 + i * 120); }
    const sh = erEl("g", { class: "er-shimmer" }, svg);
    for (let i = 0; i < 16; i++) { const a = Math.random() * Math.PI * 2, r = D * (.45 + Math.random() * .25), c = erEl("circle", { cx: f(bx + Math.cos(a) * r), cy: f(by + Math.sin(a) * r), r: (1.2 + Math.random() * 1.6) * k, fill: i % 3 ? "#FFF1C9" : "#F6B7C4", style: "transform-origin:center" }, sh);
      anim(c, [{ opacity: 0, transform: "scale(.3)" }, { opacity: 1, transform: "scale(1.3)", offset: .4 }, { opacity: 0, transform: "scale(.4)" }], { duration: 900, delay: 250 + i * 70, iterations: 1, easing: "ease-in-out" }); }
    at(1650, () => sh.remove());
  });

  /* ---------- 4 MAGICAL JOURNEY 4.5-6.5 s: a sweeping flight to the Favorites tab with a long magical trail ---------- */
  const tabB = document.querySelector('#tabs [data-t="favorites"]'), tr = tabB && tabB.getBoundingClientRect();
  const tabOk = !!(tabB && tr.width && tr.top >= 0 && tr.bottom <= H + 1 && (() => { const e = document.elementFromPoint(tr.left + tr.width / 2, tr.top + tr.height / 2); return !!e && tabB.contains(e); })());
  const ix = tabB && tabB.querySelector(".i"), ir = ix ? ix.getBoundingClientRect() : tr;
  const tx = tabOk ? ir.left + ir.width / 2 : bx, ty = tabOk ? ir.top + ir.height / 2 : -60;
  const jx = tx - bx, jy = ty - by, side = bx < W / 2 ? 1 : -1;
  const c1 = [side * W * .34, -H * .16], c2 = [jx - side * W * .42, jy - H * .3];
  const J = t => { const u = 1 - t; return [3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * jx, 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * jy]; };
  const ease = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  const endS = tabOk ? Math.max(.12, 30 / (56 * CS)) : .4;
  atStage(3, () => {
    if (!crystal) return;
    crystal.pos.classList.add("er-journey");
    const kf = []; for (let i = 0; i <= 32; i++) { const u = i / 32, [x, y] = J(ease(u)); kf.push({ transform: `translate(${f(x)}px,${f(y)}px) scale(${(1 - (1 - endS) * u).toFixed(3)}) rotate(${f(Math.sin(u * Math.PI * 2) * 10)}deg)`, opacity: tabOk ? 1 : 1 - .9 * u }); }
    anim(crystal.jr, kf, { duration: 2000, easing: "linear" });
    const len = vine.getTotalLength(), dust = erEl("g", { class: "er-dust" }, svg);
    for (let i = 0; i < 140; i++) { const t = i / 139, p = vine.getPointAtLength(len * t), d = erEl("circle", { cx: f(p.x + (Math.random() - .5) * 8), cy: f(p.y + (Math.random() - .5) * 8), r: ((1 + Math.random() * 1.6) * k).toFixed(2), fill: i % 4 ? "#FFF1C9" : "#F6B7C4" }, dust);
      anim(d, [{ opacity: 0, transform: "translate(0,0)" }, { opacity: 1, offset: .25 }, { opacity: 0, transform: `translate(${f((Math.random() - .5) * 34)}px,${f(-14 - Math.random() * 40)}px)` }], { duration: 1100, delay: t * 900, easing: "ease-out" }); }
    anim(vineG, [{ opacity: 1 }, { opacity: 0 }], { duration: 1100, easing: "ease-in" });
    at(2100, () => { vineG.remove(); dust.remove(); });
    for (let i = 1; i <= 26; i++) at(i * 72, () => { const [x, y] = J(ease(Math.max(0, i * 72 / 2000 - .03))), X = bx + x, Y = by + y;
      if (i % 3 === 0) petal(X, Y, (i % 2 ? 1 : -1) * 40 * k, 70 * k, 1400, 0, true);
      else { const g = erEl("g", { transform: `translate(${f(X)} ${f(Y)})`, class: "er-trail" }, svg); const n = i % 3 === 1 ? erEl("path", { d: ER_HEART, fill: "url(#erRuby)", transform: `scale(${(.3 * k).toFixed(2)})` }, erEl("g", { style: "transform-origin:0 0" }, g)).parentNode : erEl("circle", { r: 3.2 * k, fill: "#FFE7A8", style: "transform-origin:0 0" }, g);
        anim(n, [{ opacity: 0, transform: "scale(.4)" }, { opacity: 1, transform: "scale(1)", offset: .2 }, { opacity: 0, transform: `translate(${f((Math.random() - .5) * 26)}px,${f(10 + Math.random() * 22)}px) scale(.5)` }], { duration: 1000, easing: "ease-out" }); at(1050, () => g.remove()); } });
    const rd = []; for (let i = 0; i <= 28; i++) { const [x, y] = J(ease(i / 28)); rd.push(`${f(bx + x)} ${f(by + y)}`); }
    [[8 * k, .25, "#F7DE9C"], [2.4 * k, .85, "url(#erGold)"]].forEach(([w, o, st]) => { const ribbon = erEl("path", { d: "M" + rd.join(" L"), fill: "none", stroke: st, "stroke-width": w, "stroke-linecap": "round", opacity: o, class: "er-path" }, svg); const rl = ribbon.getTotalLength();
      ribbon.setAttribute("stroke-dasharray", `${f(rl * .28)} ${f(rl)}`); anim(ribbon, [{ strokeDashoffset: rl * .28 }, { strokeDashoffset: -rl }], { duration: 2100, easing: "cubic-bezier(.65,0,.35,1)" }); at(2150, () => ribbon.remove()); });
  });

  /* ---------- 5 GRAND FINALE 6.5-8 s: the jewel lands in a large golden wreath, a wave of light, a slow petal shower ---------- */
  atStage(4, () => {
    if (crystal) crystal.pos.remove();
    const shower = n => { for (let i = 0; i < n; i++) { const x = W * (.05 + .9 * Math.random()), y = -20 - Math.random() * H * .15; petal(x, y, (Math.random() - .5) * 120 * k, H * (.6 + Math.random() * .3), 1100 + Math.random() * 200, i * 16, true); } };
    if (!tabOk) { const g = erEl("g", { class: "er-dust" }, svg); for (let i = 0; i < 30; i++) { const c = erEl("circle", { cx: f(bx + jx * .9 + (Math.random() - .5) * 60), cy: f(Math.max(10, by + jy * .9) + Math.random() * 40), r: 1.6 * k, fill: "#FFF1C9" }, g); anim(c, [{ opacity: 0 }, { opacity: 1, offset: .3 }, { opacity: 0, transform: `translate(0,${f(-20 - Math.random() * 30)}px)` }], { duration: 900, delay: i * 14 }); }
      shower(14); at(1550, () => { svg.remove(); FXRUN.delete(run); clearInterval(watch); }); return; }
    run.tab = tabB; tabB.classList.add("er-jewel-on");
    const wr = erEl("g", { transform: `translate(${f(tx)} ${f(ty)})`, class: "er-wreath" }, svg), inner = erEl("g", { style: "transform-origin:0 0" }, wr), WR = 1.6 * k;
    erEl("circle", { r: 46 * WR, fill: "url(#erHalo)" }, inner);
    const wreath = erEl("g", { transform: `scale(${WR.toFixed(2)})` }, inner);
    for (let i = 0; i < 16; i++) erEl("path", { d: ER_LEAF, fill: "url(#erLeaf)", transform: `rotate(${i * 22.5}) translate(16 0) rotate(${i % 2 ? 32 : -32}) scale(.55)` }, wreath);
    for (let i = 0; i < 8; i++) { const a = i * 45 + 22, r = erRose(wreath, Math.cos(a * Math.PI / 180) * 23, Math.sin(a * Math.PI / 180) * 23, .2, false); r.halo.remove(); }
    const jewel = erEl("g", { transform: "scale(.5)" }, wreath);
    erEl("path", { d: ER_HEART, fill: "url(#erRuby)", stroke: "url(#erGold)", "stroke-width": 2 }, jewel);
    erEl("path", { d: "M0 -15 L-16 -22 L-8 0Z", fill: "rgba(255,255,255,.3)" }, jewel); erEl("ellipse", { cx: -11, cy: -14, rx: 5, ry: 2.6, fill: "rgba(255,255,255,.85)" }, jewel);
    anim(inner, [{ transform: "scale(.15) rotate(-50deg)", opacity: 0 }, { transform: "scale(1.15) rotate(6deg)", opacity: 1, offset: .55 }, { transform: "scale(1) rotate(0)", opacity: 1 }], { duration: 520, easing: "cubic-bezier(.2,.8,.3,1)" });
    /* a radiant ring of light from the tab, and a wave across the tab bar */
    const ring = erEl("circle", { cx: f(tx), cy: f(ty), r: Math.max(W, H) * .5, fill: "none", stroke: "#F3D38A", "stroke-width": 3 * k, style: `transform-origin:${f(tx)}px ${f(ty)}px`, class: "er-ring" }, svg);
    anim(ring, [{ transform: "scale(.05)", opacity: .9 }, { transform: "scale(1)", opacity: 0 }], { duration: 1000, delay: 120, easing: "cubic-bezier(.2,.6,.3,1)" });
    const bar = document.getElementById("tabs"), brc = bar ? bar.getBoundingClientRect() : { left: 0, top: tr.top - 8, width: W, height: tr.height + 16 };
    const wave = erEl("rect", { x: brc.left - 200, y: brc.top, width: 200, height: brc.height, fill: "url(#erWave)", class: "er-wave" }, svg);
    anim(wave, [{ transform: "translateX(0)", opacity: 0 }, { opacity: 1, offset: .2 }, { transform: `translateX(${f(brc.width + 200)}px)`, opacity: 0 }], { duration: 850, delay: 200, easing: "cubic-bezier(.4,0,.2,1)" });
    at(150, () => shower(24));
    at(950, () => { anim(inner, [{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(1.35)" }], { duration: 450, easing: "ease-in" }); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; petal(tx + Math.cos(a) * 30 * k, ty + Math.sin(a) * 30 * k, Math.cos(a) * 60 * k, -60 * k - Math.abs(Math.sin(a)) * 40, 900, i * 20); } });
    at(1300, () => { tabB.classList.remove("er-jewel-on"); favTab(); });
    at(1800, () => { svg.remove(); FXRUN.delete(run); clearInterval(watch); });
  });
}

/* saving a favorite shows the Enchanted Rose instead of a message (removing one keeps its short message) */
let favQuiet = false;
{ const _toastF = toast; toast = function (t) { if (favQuiet && /saved to favou?rites/i.test(String(t))) return; const el = document.getElementById("toast"); if (el) el.classList.remove("tfav"); return _toastF.apply(this, arguments); }; }
{ const _favT = A.fav; if (_favT) A.fav = function (el) {
  const id = el && el.dataset ? +el.dataset.id : 0, rect = el && el.getBoundingClientRect ? el.getBoundingClientRect() : null;
  favQuiet = true; let r; try { r = _favT.apply(this, arguments); } finally { favQuiet = false; } favSync(document); favTab();
  if (id) { const on = isFav(id); setTimeout(() => { favSync(document); favFx(id, rect, on); }, 0); }
  return r;
}; }
/* v5.24.2: the Favorites tab's heart shows the collection: solid ruby red while it holds any recipe (on every screen),
   an outline when it is empty; the selected-tab styling stays separate */
function favTab() {
  const t = document.querySelector('#tabs [data-t="favorites"]'); if (!t) return;
  const has = typeof S !== "undefined" && Array.isArray(S.fav) && S.fav.some(id => RID[id] && !(S.hidden || []).includes(id));
  const svg = t.querySelector(".i svg");
  if (svg && !svg.querySelector("#tabRuby")) svg.insertAdjacentHTML("afterbegin", '<defs><linearGradient id="tabRuby" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ed4562"/><stop offset="1" stop-color="#a50930"/></linearGradient></defs>');
  const was = t.classList.contains("fav-has"); t.classList.toggle("fav-has", has);
  /* Safari can keep painting a gradient fill after the class that gave it is removed (a heart that 'stays red'); a forced repaint
     of the icon when the state flips makes it follow the state every time */
  if (was !== has && svg) { svg.style.visibility = "hidden"; void svg.getBoundingClientRect(); svg.style.visibility = ""; setTimeout(() => { const t2 = document.querySelector('#tabs [data-t="favorites"]'); if (t2 && t2.classList.contains("fav-has") !== has) t2.classList.toggle("fav-has", has); }, 60); }
}
function heartify(root) {
  if (!root || typeof isFav !== "function") return;
  root.querySelectorAll('[data-a="open"][data-id]').forEach(el => {
    if (el.tagName === "BUTTON" || el.closest("#book, #sheetIn, .rc, .rnav")) return;
    const th = el.matches(".art, .mini.lg") ? el : el.querySelector(".art, .mini.lg");
    const id = +el.dataset.id;
    if (!th || !RID[id]) return;
    /* v5.24.2: on small thumbnails (Recommended for you and other compact cards) the heart gets its own space in the
       card's upper-right corner instead of covering the small photo; large photos keep the overlay heart */
    const small = th.matches(".mini.lg"), host = small ? (el === th ? (th.parentElement || th) : el) : th;
    if (small) { const old = th.querySelector(":scope > .thrt"); if (old) old.remove(); host.classList.add("has-side-heart"); }
    let b = host.querySelector(":scope > .thrt");
    if (!b) { b = document.createElement("button"); b.className = small ? "thrt thrt-side" : "thrt"; b.dataset.a = "fav"; b.dataset.id = id; host.appendChild(b); }
    const on = isFav(id);
    if (b.dataset.on !== String(on)) { b.dataset.on = String(on); b.classList.toggle("on", on); }
  });
  favSync(root); favTab();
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
