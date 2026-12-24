/* v5.25.0 "New Since Your Last Visit": one announcement per device covering everything installed since this device last
   acknowledged an announcement. Replaces the version-by-version popup (discover.js wnMaybe / wnShow).
   - Per device: the acknowledgement lives in this device's own storage (KEY + "-wnack"), never in the recipe data, so
     backups, restoring a backup and household sharing never carry it to another device. Automatic updates keep it.
   - What is "new": every change in RELEASE_NOTES of an installed release (never newer than this app's RELEASE) that this
     device has not acknowledged. Each change has a stable identifier (version + heading), so nothing is announced twice.
   - One popup: missed releases are combined into New Additions, New Features and Bug Fixes & Improvements (only the
     sections that have something). Changes to the same feature are merged and shown as the newest, current description.
   - Got it — Don't show again acknowledges exactly the changes shown; Remind me later (and the X) keeps them for the next
     app session. Opening the app never counts as reading it. A later update before Got it simply joins the same popup.
   - Never over cooking, a running timer, typing or a form (discover.js busy()); waits for the passcode screen.
   - The dated Update History in Settings is unchanged: it still lists every release on its own. */
"use strict";
(function () {
  const ACK_KEY = (typeof KEY !== "undefined" ? KEY : "roses-eats-v1") + "-wnack";
  const LATER = "re-wn-later2";
  const cur = () => typeof RELEASE !== "undefined" ? RELEASE : "0";
  const vc = DISC.vcmp;
  /* the device's record: { base: last release acknowledged in full, ids: changes acknowledged individually } */
  function rec() {
    let r = null; try { r = JSON.parse(localStorage.getItem(ACK_KEY) || "null"); } catch (e) {}
    if (!r || typeof r !== "object") { r = { base: (typeof S !== "undefined" && S.seenRelease) || (typeof FIRSTRUN !== "undefined" && FIRSTRUN ? cur() : "0"), ids: [] }; try { localStorage.setItem(ACK_KEY, JSON.stringify(r)); } catch (e) {} }
    if (!Array.isArray(r.ids)) r.ids = [];
    return r;
  }
  const saveRec = r => { try { localStorage.setItem(ACK_KEY, JSON.stringify(r)); } catch (e) {} };
  /* changes that describe the same feature: only the newest description is shown (it describes what is there now) */
  const FEATURE = {
    "Signature Favorites Animation": "save-animation", "A signature save animation": "save-animation", "The Enchanted Rose": "save-animation", "The Enchanted Rose, now 3.5 seconds": "save-animation",
    "TikTok Recipe Videos": "tiktok", "TikTok links that open": "tiktok",
    "What's New Notifications": "announcements", "Got it or Remind me later": "announcements", "The full v5.24.0 announcement": "announcements", "New Since Your Last Visit": "announcements",
    "Permanent Update History": "history", "What's New — Update History": "history",
    "Fixed Favorites hearts so saved recipes display a solid red heart throughout the app": "fav-hearts", "Favorites hearts": "fav-hearts",
    "Improved Favorites synchronization across recipe collections and screens": "fav-sync", "Hearts stay in step": "fav-sync"
  };
  const SEC = { add: "New Additions", feat: "New Features", fix: "Bug Fixes & Improvements" };
  const kindSec = k => k === "recipes" || k === "photos" ? "add" : k === "better" || k === "fixed" ? "fix" : "feat";
  const annSec = h => /addition/i.test(h) ? "add" : /fix|improv/i.test(h) ? "fix" : "feat";
  /* every change this device has not acknowledged, newest release first */
  function pending() {
    const r = rec(), seen = new Set(r.ids);
    const L = (typeof RELEASE_NOTES !== "undefined" ? RELEASE_NOTES : []).filter(n => n.popup !== false && vc(n.v, r.base) > 0 && vc(n.v, cur()) <= 0).slice().sort((a, b) => vc(b.v, a.v));
    const out = []; let coveredBelow = null;
    for (const n of L) {
      if (coveredBelow && vc(n.v, coveredBelow) <= 0) continue;
      /* a release with a combined announcement covers itself and older releases back to `since`, when the device had
         not seen anything after `since` */
      if (n.announce && vc(r.base, n.announce.since) <= 0) {
        n.announce.sections.forEach(([h, its]) => its.forEach(([i, t, d]) => out.push({ id: n.v + ":" + t, v: n.v, date: n.date, sec: annSec(h), icon: i, t, d: d || "" })));
        coveredBelow = n.v; /* the older releases it covers are already described by it */
        continue;
      }
      n.items.forEach(([i, t, d, k]) => out.push({ id: n.v + ":" + t, v: n.v, date: n.date, sec: kindSec(k), icon: i, t, d: d || "" }));
    }
    /* drop acknowledged changes, then merge changes to the same feature (newest first wins) and exact repeats */
    const fresh = out.filter(c => !seen.has(c.id)), keep = [], used = new Set();
    for (const c of fresh) { const f = FEATURE[c.t] || "t:" + c.t.toLowerCase(); if (used.has(f)) { (keep.find(k => k.f === f) || {}).also = ((keep.find(k => k.f === f) || {}).also || []).concat(c.id); continue; } used.add(f); keep.push(Object.assign({ f }, c)); }
    return keep;
  }
  const fmtLong = d => { try { return new Date(d + "T12:00:00").toLocaleDateString(typeof LANG !== "undefined" && LANG.cur() === "ar" ? "ar-EG-u-nu-latn" : "en-US", { year: "numeric", month: "long", day: "numeric" }); } catch (e) { return d; } };
  /* v5.25.1: the popup is organised by release series. What is new on this device comes first and its pull-downs are
     open; every earlier series since 5.24 (shown again, already read) sits in a closed pull-down below, so nothing
     is hidden but the first screen stays short. Only the new changes are acknowledged by Got it. */
  const SERIES_MIN = "5.24.0";
  const seriesOf = v => String(v).replace(/^v/, "").split(".").slice(0, 2).join(".");
  function groups(list) {
    const newIds = new Set(list.flatMap(c => [c.id].concat(c.also || [])));
    const all = list.map(c => Object.assign({ isNew: true }, c)), used = new Set(all.map(c => c.f));
    const notes = (typeof RELEASE_NOTES !== "undefined" ? RELEASE_NOTES : []).filter(n => n.popup !== false && vc(n.v, SERIES_MIN) >= 0 && vc(n.v, cur()) <= 0).slice().sort((a, b) => vc(b.v, a.v));
    for (const n of notes) for (const [i, t, d, k] of n.items) {
      const f = FEATURE[t] || "t:" + t.toLowerCase(); if (used.has(f)) continue; used.add(f);
      all.push({ f, id: n.v + ":" + t, v: n.v, date: n.date, sec: kindSec(k), icon: i, t, d: d || "", isNew: newIds.has(n.v + ":" + t) });
    }
    const G = new Map();
    for (const c of all) { const k = seriesOf(c.v); if (!G.has(k)) G.set(k, []); G.get(k).push(c); }
    return [...G.entries()].sort((a, b) => vc(b[0] + ".0", a[0] + ".0")).map(([k, items]) => ({ k, items, hasNew: items.some(c => c.isNew) }));
  }
  function show(list) {
    if (!list.length || document.getElementById("wnW")) return false;
    const ar = typeof LANG !== "undefined" && LANG.cur() === "ar", L = (en, a) => ar ? a : en;
    const SECL = { add: L("New Additions", "إضافات جديدة"), feat: L("New Features", "ميزات جديدة"), fix: L("Bug Fixes & Improvements", "إصلاحات وتحسينات") };
    const dates = [...new Set(list.map(c => c.date))].sort(), vs = [...new Set(list.map(c => c.v))].sort(vc);
    const range = dates.length > 1 ? fmtLong(dates[0]) + " – " + fmtLong(dates[dates.length - 1]) : fmtLong(dates[0]);
    const item = c => `<div class="wn-it${c.d ? "" : " wn-one"}">${ic(c.icon)}<div><b>${esc(noteText(c.t))}${c.isNew ? `<span class="wn-new" data-noi18n>${L("NEW", "جديد")}</span>` : ""}</b>${c.d ? `<p>${esc(noteText(c.d))}</p>` : ""}</div></div>`;
    const sec = (items, k) => { const a = items.filter(c => c.sec === k); return a.length ? `<h3 class="wn-h">${esc(SECL[k])}</h3>${a.map(item).join("")}` : ""; };
    const G = groups(list);
    const gHTML = G.map(g => {
      const ids = g.items.map(c => c.v).sort(vc), lo = ids[0], hi = ids[ids.length - 1], ds = g.items.map(c => c.date).sort();
      const title = lo === hi ? L("Version ", "الإصدار ") + lo.replace(/^v/, "") : L("Versions ", "الإصدارات ") + lo.replace(/^v/, "") + " – " + hi.replace(/^v/, "");
      const meta = `${fmtLong(ds[0])}${ds[ds.length - 1] !== ds[0] ? " – " + fmtLong(ds[ds.length - 1]) : ""} · ${g.items.length} ${L(g.items.length === 1 ? "change" : "changes", "تغيير")}`;
      return `<details class="wn-g"${g.hasNew ? " open" : ""}><summary><span class="wn-gt" data-noi18n>${esc(title)}${g.hasNew ? `<span class="wn-new" data-noi18n>${L("NEW", "جديد")}</span>` : `<span class="wn-read" data-noi18n>${L("already seen", "تمت رؤيتها")}</span>`}</span><span class="wn-gm" data-noi18n>${esc(meta)}</span></summary>${sec(g.items, "add")}${sec(g.items, "feat")}${sec(g.items, "fix")}</details>`;
    }).join("");
    const w = document.createElement("div"); w.className = "wn-w"; w.id = "wnW"; w.dataset.ids = JSON.stringify(list.flatMap(c => [c.id].concat(c.also || [])));
    w.innerHTML = `<div class="wn" role="dialog" aria-modal="true" aria-labelledby="wnT"><div class="wn-top"><b id="wnT">New Since Your Last Visit</b><button class="wn-x" data-a="wnLater" aria-label="${L("Close for now (remind me later)", "إغلاق الآن (ذكّرني لاحقًا)")}">${ic("x")}</button></div>
<div class="wn-body"><p class="wn-range" data-noi18n>${esc(range)}</p><p class="wn-v wn-vs" data-noi18n>${vs.length > 1 ? L("Versions ", "الإصدارات ") + esc(vs[0].replace(/^v/, "")) + " – " + esc(vs[vs.length - 1].replace(/^v/, "")) : L("Version ", "الإصدار ") + esc(vs[0].replace(/^v/, ""))}</p><p class="wn-hint" data-noi18n>${L("Tap a version to open or close its list of changes.", "اضغط على أي إصدار لفتح قائمة تغييراته أو إغلاقها.")}</p>${gHTML}</div>
<div class="wn-act"><button class="btn gold full" data-a="wnAck" data-noi18n>${L("Got it — let me know about the next update", "فهمت — أخبرني بالتحديث القادم")}</button><button class="btn ghost full" data-a="wnLater" data-noi18n>${L("Remind me later", "ذكّرني لاحقًا")}</button><p class="wn-note" data-noi18n>${L("You can always revisit updates in Settings → What's New.", "يمكنك دائمًا مراجعة التحديثات من الإعدادات ← ما الجديد.")}</p></div></div>`;
    document.body.appendChild(w);
    setTimeout(() => { const b = w.querySelector(".wn-act .btn"); if (b) b.focus({ preventScroll: true }); }, 50);
    return true;
  }
  /* Got it: exactly the changes in the popup are acknowledged on this device; when nothing is left unacknowledged the
     device's base moves to this release */
  function ack() {
    const w = document.getElementById("wnW"); let ids = []; try { ids = JSON.parse(w && w.dataset.ids || "[]"); } catch (e) {}
    if (w) w.remove();
    const r = rec(); r.ids = [...new Set(r.ids.concat(ids))]; saveRec(r);
    if (!pending().length) { r.base = cur(); r.ids = []; saveRec(r); }
    try { if (typeof S !== "undefined") { S.seenRelease = r.base; save(); } } catch (e) {} /* kept for older code that reads it */
    try { sessionStorage.removeItem(LATER); } catch (e) {}
  }
  function later() { const w = document.getElementById("wnW"); if (w) w.remove(); try { sessionStorage.setItem(LATER, "1"); } catch (e) {} }
  function maybe() {
    if (typeof S === "undefined" || document.getElementById("wnW")) return false;
    { const g = document.getElementById("gate"); if (g) { const cs = getComputedStyle(g); if (cs.display !== "none" && cs.visibility !== "hidden") return false; } }
    if (DISC.busy() || ($("#shw") && $("#shw").classList.contains("open") && sheetKind !== "search")) return false;
    try { if (sessionStorage.getItem(LATER)) return true; } catch (e) {} /* Remind me later: again in the next session */
    const list = pending(); if (!list.length) return true; /* nothing new: no popup, and nothing is marked read */
    show(list); return true;
  }
  wnMaybe = maybe; wnAck = ack; wnLater = later;
  A.wnAck = () => ack(); A.wnLater = () => later(); A.wnClose = () => later();
  Object.assign(window.DISC, { wnMaybe: maybe, wnAck: ack, wnLater: later, WN_LATER: LATER, wnPending: pending, wnShowSince: show, wnRecord: rec, WN_ACK_KEY: ACK_KEY });
  /* restoring a backup never changes this device's announcements (the record is not part of backups); the old
     seenRelease merge in discover.js only touches the mirror field */
})();
