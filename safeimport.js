/* Rose's EATS v5.11.1 corrective release. Loaded last.
   1. A sharing code (ROSESEATS1) only adds to this phone. A field the code does not contain is never touched; an empty
      field in the code removes nothing; a record that differs from this phone's is kept as this phone has it unless the
      person ticks "use the code's version". The preview lists what is added, unchanged, different and kept.
   2. A complete backup file still replaces what it contains, but keeps any field the file does not contain.
   3. Reset everything starts from exactly the state of a fresh installation (all schema fields present). */
"use strict";

/* ---------- 3. Reset everything = a genuine fresh installation ---------- */
function freshInstall() { const s = fresh(); s.schema = SCHEMA; migrate(s); if (!Array.isArray(s.books)) s.books = []; return s; }

/* ---------- 1. sharing codes ---------- */
const CODE_FIELDS = { fav: "favorites", cooked: "cooked recipes", bm: "bookmarks", hidden: "deleted recipes", recent: "recently viewed",
  pantry: "pantry items", soon: "use-soon items", myIng: "my ingredients", basket: "recipes on the grocery list", checked: "grocery ticks",
  extras: "grocery extras", plan: "planned meals", tk: "TikTok links", rating: "ratings", notes: "notes", photos: "recipe photos",
  gone: "used-up grocery items", mine: "own recipes", books: "personal cookbooks", left: "leftovers", log: "cooking log entries",
  resume: "cooking resume point", thr: "match setting", maxMiss: "missing-ingredient setting", gmode: "grocery list mode",
  hidePantry: "hide-pantry setting", night: "night mode" };
const ONE = { basket: "grocery-list recipe", checked: "grocery tick", extras: "grocery extra", plan: "planned meal", tk: "TikTok link",
  rating: "rating", notes: "note", photos: "recipe photo", gone: "used-up grocery item", mine: "own recipe", books: "personal cookbook", resume: "cooking resume point" };
const KEPT_LABELS = { hist: "cooking history", ver: "your recipe versions", cols: "collections", inv: "pantry amounts and dates",
  invTx: "pantry change log", buyCount: "shopping frequency", equip: "kitchen equipment", aisleOrder: "aisle order", prefs: "preferences",
  offline: "recipes saved for offline", rej: "dismissed suggestions", hh: "household sharing", timers: "timers" };
const jsn = x => JSON.stringify(x);
const cln = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x));
const nrm = x => String(x || "").trim().toLowerCase();
const isEmpty = x => x == null || (Array.isArray(x) ? !x.length : typeof x === "object" ? !Object.keys(x).length : false);

/* read and validate a code; returns only the fields the code actually contains */
function codeIncoming(text) {
  const t = String(text || "").trim();
  if (!t.startsWith("ROSESEATS1:")) throw new Error("not a code");
  const o = JSON.parse(decodeURIComponent(escape(atob(t.slice(11)))));
  if (!o || typeof o !== "object" || !o.v) throw new Error("bad");
  const f = cleanImport(t); /* the existing validation rules for records */
  const has = k => Object.prototype.hasOwnProperty.call(o, k) && o[k] != null;
  const inMine = new Set((has("mine") ? f.mine : []).map(m => m.id));
  const okId = x => !!RID[x] || inMine.has(+x);
  const ids = a => Array.isArray(a) ? [...new Set(a.map(Number).filter(okId))] : [];
  const strs = a => Array.isArray(a) ? [...new Set(a.filter(x => typeof x === "string" && x.length < 60))] : [];
  const keyed = (obj, test, map) => { const out = {}; if (obj && typeof obj === "object" && !Array.isArray(obj)) for (const [k, v] of Object.entries(obj)) if (okId(k) && test(v)) out[k] = map ? map(v) : v; return out; };
  const I = {};
  ["fav", "cooked", "bm", "hidden"].forEach(k => { if (has(k)) I[k] = ids(o[k]); });
  if (has("recent")) I.recent = ids(o.recent).slice(0, 12);
  ["pantry", "myIng"].forEach(k => { if (has(k)) I[k] = strs(o[k]); });
  if (has("soon")) I.soon = Array.isArray(o.soon) ? [...new Set(o.soon.filter(x => typeof x === "string"))] : [];
  if (has("basket")) I.basket = keyed(o.basket, v => v > 0 && v <= 24, v => +v);
  if (has("checked")) I.checked = cln(f.checked);
  if (has("extras")) I.extras = cln(f.extras);
  if (has("plan")) { I.plan = {}; if (typeof o.plan === "object") for (const [d, E] of Object.entries(o.plan)) if (/^\d{4}-\d\d-\d\d$/.test(d) && Array.isArray(E)) { const L = E.filter(e => e && okId(e.id)).map(e => ({ uid: String(e.uid || uid()), id: +e.id, s: Math.min(24, Math.max(1, +e.s || 2)), m: MT[e.m] ? e.m : "D" })); if (L.length) I.plan[d] = L; } }
  if (has("tk")) I.tk = keyed(o.tk, v => validTk(v));
  if (has("rating")) I.rating = keyed(o.rating, v => v >= 1 && v <= 10, v => Math.round(v));
  if (has("notes")) I.notes = keyed(o.notes, () => true, v => String(v).slice(0, 1200));
  if (has("photos")) I.photos = keyed(o.photos, v => typeof v === "string" && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v));
  if (has("gone")) I.gone = cln(f.gone);
  if (has("mine")) I.mine = cln(f.mine);
  if (has("books")) I.books = cln(f.books || []);
  if (has("left")) I.left = cln(f.left).map(x => (x.type ? x : Object.assign(x, { type: "dish" })));
  if (has("log")) I.log = cln(f.log);
  if (has("resume") && o.resume && okId(o.resume.id)) I.resume = { part: +o.resume.part || 0, id: +o.resume.id, at: +o.resume.at || 0 };
  ["thr", "maxMiss"].forEach(k => { if (typeof o[k] === "number") I[k] = o[k]; });
  if (["all", "week", "selected"].includes(o.gmode)) I.gmode = o.gmode;
  if (has("hidePantry")) I.hidePantry = o.hidePantry !== false;
  if (has("night")) I.night = !!o.night;
  const absent = Object.keys(CODE_FIELDS).filter(k => !(k in I));
  const empty = Object.keys(I).filter(k => isEmpty(I[k]));
  return { I, absent, empty };
}

/* an own recipe or cookbook from the other phone that has the same number as a different one here gets a new number,
   and everything in the code that points at it (favorites, plans, notes, cookbook chapters...) follows */
function codeRemap(I, local) {
  const map = {};
  if (I.mine) {
    const lm = local.mine || [];
    let next = 1000 + [...lm, ...I.mine].reduce((a, x) => Math.max(a, x.id - 1000), 0) + 1;
    for (const m of I.mine) { const L = lm.find(x => x.id === m.id); if (L && nrm(L.n) !== nrm(m.n)) { map[m.id] = next; m.id = next++; } }
  }
  const r = x => (map[x] != null ? map[x] : x);
  if (Object.keys(map).length) {
    ["fav", "cooked", "bm", "hidden", "recent"].forEach(k => { if (I[k]) I[k] = I[k].map(r); });
    ["basket", "tk", "rating", "notes", "photos"].forEach(k => { if (I[k]) I[k] = Object.fromEntries(Object.entries(I[k]).map(([k2, v]) => [String(r(+k2)), v])); });
    if (I.plan) Object.values(I.plan).forEach(E => E.forEach(e => { e.id = r(e.id); }));
    ["left", "log"].forEach(k => { if (I[k]) I[k].forEach(x => { if (typeof x.id === "number") x.id = r(x.id); }); });
    if (I.books) I.books.forEach(b => b.chapters.forEach(c => { c.ids = c.ids.map(r); }));
    if (I.resume) I.resume.id = r(I.resume.id);
  }
  if (I.books) {
    const lb = local.books || [];
    for (const b of I.books) { const L = lb.find(x => x.id === b.id); if (L && nrm(L.title) !== nrm(b.title)) b.id = Math.max(Date.now(), ...lb.map(x => +x.id || 0), ...I.books.map(x => +x.id || 0)) + 1; }
  }
  return map;
}
const planView = e => jsn({ uid: String(e.uid), id: +e.id, s: Math.min(24, Math.max(1, +e.s || 2)), m: MT[e.m] ? e.m : "D" });
const extraView = x => jsn({ uid: String(x.uid), name: String(x.name || "").slice(0, 80), amt: String(x.amt || "").slice(0, 20), done: !!x.done });
const bookView = b => jsn({ id: b.id, title: b.title || "", sub: b.sub || "", ded: b.ded || "", cover: b.cover, img: b.img || "", chapters: (b.chapters || []).map(c => ({ name: c.name, ids: c.ids })) });

/* merge into a copy of this phone's data; returns the result keeping this phone's versions (st) and the result using the
   code's versions of differing records (alt), with counts for the preview */
function codeMerge(local, I) {
  const M = cln(local), add = {}, same = {}, conf = [];
  const bump = (o, k) => { o[k] = (o[k] || 0) + 1; };
  const rn = id => { const x = RID[id] || (I.mine || []).find(m => m.id === +id); return x ? x.n : "recipe " + id; };
  for (const k of ["fav", "cooked", "bm", "hidden", "pantry", "soon", "myIng", "recent"]) if (I[k]) {
    if (!Array.isArray(M[k])) M[k] = [];
    const have = new Set(M[k].map(String));
    for (const x of I[k]) { if (have.has(String(x))) bump(same, k); else if (k === "recent" && M.recent.length >= 12) continue; else { M[k].push(x); have.add(String(x)); bump(add, k); } }
  }
  for (const k of ["basket", "tk", "rating", "notes", "photos", "checked", "gone"]) if (I[k]) {
    if (!M[k] || typeof M[k] !== "object") M[k] = {};
    for (const [key, v] of Object.entries(I[k])) {
      if (!(key in M[k])) { M[k][key] = cln(v); bump(add, k); }
      else if (jsn(M[k][key]) === jsn(v)) bump(same, k);
      else conf.push({ k, what: ONE[k] + (["checked", "gone"].includes(k) ? "" : " for " + rn(key)), set: X => { X[k][key] = cln(v); } });
    }
  }
  if (I.plan) {
    if (!M.plan || typeof M.plan !== "object") M.plan = {};
    const at = {}; for (const [d, E] of Object.entries(M.plan)) (E || []).forEach(e => { at[e.uid] = d; });
    for (const [d, E] of Object.entries(I.plan)) for (const e of E) {
      const ld = at[e.uid];
      if (ld) { const le = M.plan[ld].find(x => x.uid === e.uid); if (ld === d && planView(le) === planView(e)) bump(same, "plan"); else conf.push({ k: "plan", what: "planned meal: " + rn(e.id) + " on " + d, set: X => { for (const dd of Object.keys(X.plan)) { X.plan[dd] = X.plan[dd].filter(x => x.uid !== e.uid); if (!X.plan[dd].length) delete X.plan[dd]; } (X.plan[d] = X.plan[d] || []).push(cln(e)); } }); }
      else if ((M.plan[d] || []).some(x => x.id === e.id && (x.m || "D") === (e.m || "D"))) bump(same, "plan");
      else { (M.plan[d] = M.plan[d] || []).push(cln(e)); at[e.uid] = d; bump(add, "plan"); }
    }
  }
  if (I.extras) {
    if (!Array.isArray(M.extras)) M.extras = [];
    for (const x of I.extras) {
      const u = M.extras.find(y => y.uid === x.uid);
      if (u) { if (extraView(u) === extraView(x)) bump(same, "extras"); else conf.push({ k: "extras", what: "grocery extra: " + x.name, set: X => { const i = X.extras.findIndex(y => y.uid === x.uid); X.extras[i] = cln(x); } }); }
      else if (M.extras.some(y => nrm(y.name) === nrm(x.name))) bump(same, "extras");
      else { M.extras.push(cln(x)); bump(add, "extras"); }
    }
  }
  for (const k of ["left", "log"]) if (I[k]) {
    if (!Array.isArray(M[k])) M[k] = [];
    const have = new Set(M[k].map(jsn));
    for (const x of I[k]) { if (have.has(jsn(x))) bump(same, k); else { M[k].push(cln(x)); have.add(jsn(x)); bump(add, k); } }
  }
  if (I.mine) {
    if (!Array.isArray(M.mine)) M.mine = [];
    for (const m of I.mine) {
      const L = M.mine.find(x => x.id === m.id);
      if (!L) { M.mine.push(cln(m)); bump(add, "mine"); }
      else if (jsn(L) === jsn(m)) bump(same, "mine");
      else conf.push({ k: "mine", what: "own recipe: " + m.n, set: X => { const j = X.mine.findIndex(x => x.id === m.id); X.mine[j] = Object.assign({}, X.mine[j], cln(m)); } });
    }
  }
  if (I.books) {
    if (!Array.isArray(M.books)) M.books = [];
    for (const b of I.books) {
      const L = M.books.find(x => x.id === b.id);
      if (!L) { M.books.push(cln(b)); bump(add, "books"); }
      else if (bookView(L) === bookView(b)) bump(same, "books");
      else conf.push({ k: "books", what: "personal cookbook: " + b.title, set: X => { const j = X.books.findIndex(x => x.id === b.id); X.books[j] = Object.assign({}, X.books[j], cln(b)); } });
    }
  }
  if (I.resume) {
    if (!M.resume) { M.resume = cln(I.resume); bump(add, "resume"); }
    else if (jsn(M.resume) === jsn(I.resume)) bump(same, "resume");
    else conf.push({ k: "resume", what: "cooking resume point", set: X => { X.resume = cln(I.resume); } });
  }
  for (const k of ["thr", "maxMiss", "gmode", "hidePantry", "night"]) if (k in I) {
    if (jsn(M[k]) === jsn(I[k])) bump(same, k);
    else conf.push({ k, what: CODE_FIELDS[k] + ": " + String(M[k]) + " here, " + String(I[k]) + " in the code", set: X => { X[k] = I[k]; } });
  }
  const alt = cln(M); conf.forEach(c => c.set(alt));
  return { st: M, alt, add, same, conf };
}

function codePlan(text) { const inc = codeIncoming(text); codeRemap(inc.I, S); return Object.assign(inc, codeMerge(S, inc.I)); }
function keptLabels(keys) { return [...new Set(keys.map(k => KEPT_LABELS[k] || CODE_FIELDS[k]).filter(Boolean))]; }

function codePreview(text) {
  let p; try { p = codePlan(text); } catch (e) { toast("That code didn't work. Copy the whole thing and try again. Nothing was changed."); return; }
  pendingImport = { mode: "code", text: String(text).trim(), photos: {}, st: p.st, cnt: p.add };
  const addL = Object.entries(p.add).map(([k, n]) => `<li><b>${n}</b> ${esc(n === 1 && ONE[k] ? ONE[k] : CODE_FIELDS[k])}</li>`).join("");
  const nSame = Object.values(p.same).reduce((a, n) => a + n, 0);
  const kept = keptLabels(Object.keys(S).filter(k => KEPT_LABELS[k])).concat(["personal photos stored on this phone"]);
  const notIn = keptLabels(p.absent), emp = keptLabels(p.empty);
  const nothing = !addL && !p.conf.length;
  sheet(`<div class="d-body" style="padding-top:22px" id="codePrev"><h2 class="d-t">Sharing code: import preview</h2>
<p class="mut">This is a <b>sharing code</b>, not a complete backup. It only adds to this phone. Nothing here is deleted, and nothing is replaced unless you choose it below.</p>
<h3>Will be added</h3>${addL ? `<ul>${addL}</ul>` : `<p class="mut">Nothing new.</p>`}
${nSame ? `<p class="mut"><b>${nSame}</b> item${nSame === 1 ? " is" : "s are"} already on this phone exactly as in the code and stay as they are.</p>` : ""}
${p.conf.length ? `<h3>Different on this phone (${p.conf.length})</h3><ul>${p.conf.slice(0, 12).map(c => `<li>${esc(c.what)}</li>`).join("")}${p.conf.length > 12 ? `<li>and ${p.conf.length - 12} more</li>` : ""}</ul>
<label class="row g8" style="align-items:flex-start"><input type="checkbox" id="cmReplace"> <span>Use the code's version for ${p.conf.length === 1 ? "this item" : "these " + p.conf.length + " items"}. Otherwise this phone's version is kept.</span></label>` : ""}
<h3>Kept exactly as they are on this phone</h3><p class="mut">${esc(kept.join(", "))}${notIn.length ? `; not in this code: ${esc(notIn.join(", "))}` : ""}.</p>
${emp.length ? `<p class="mut">Empty in the code (nothing here is removed): ${esc(emp.join(", "))}.</p>` : ""}
${nothing ? `<p><b>Everything in this code is already on this phone. Nothing will change.</b></p><button class="btn full" data-a="closeSheet">Close</button>`
    : `<p class="mut">A copy of the current data is saved first; Settings → Undo last import puts it back.</p><button class="btn full big" data-a="lImpYes">Add to this phone</button><button class="btn ghost full" style="margin-top:8px" data-a="closeSheet">Cancel</button>`}</div>`, "imp");
}

/* confirm: recompute against the data as it is now, then use the existing protected restore (undo copy, interrupted-restore guard) */
const _lImpYesSafe = A.lImpYes;
A.lImpYes = async () => {
  const v = pendingImport; if (!v) return;
  if (v.mode === "code") {
    let p; try { p = codePlan(v.text); } catch (e) { toast("That code didn't work. Nothing was changed."); return; }
    const cb = document.getElementById("cmReplace"); v.st = cb && cb.checked ? p.alt : p.st;
  }
  await _lImpYesSafe();
  if (v.mode === "code" && pendingImport === null) toast("Added from the sharing code ♡");
};

/* ---------- 2. complete backups keep fields they do not contain ---------- */
const _importBackupSafe = importBackup;
importBackup = async function (text) {
  const t = String(text || "").trim();
  if (t.startsWith("ROSESEATS1:")) return codePreview(t);
  pendingImport = null;
  await _importBackupSafe(text);
  const v = pendingImport; if (!v || v.mode === "code" || sheetKind !== "imp") return;
  const absent = Object.keys(S).filter(k => !(k in v.st) && k !== "importId");
  absent.forEach(k => { v.st[k] = cln(S[k]); });
  const box = document.querySelector("#sheetIn .d-body"); if (!box) return;
  const h = box.querySelector(".d-t"); if (h) h.textContent = "Complete backup: import preview";
  const lab = keptLabels(absent);
  if (lab.length) { const w = box.querySelector(".warn"); const p = document.createElement("p"); p.className = "mut"; p.textContent = "Not in this backup, so kept as they are on this phone: " + lab.join(", ") + "."; if (w) w.after(p); else box.appendChild(p); }
};

/* the Settings "Import pasted code" and "Import .json file" buttons go through the same protected paths */
doImport = function (txt) {
  const t = String(txt || "").trim();
  if (t.startsWith("ROSESEATS1:")) return codePreview(t);
  let o = null; try { o = JSON.parse(t); } catch (e) {}
  if (o && typeof o === "object") return importBackup(t);
  toast("That code didn't work. Copy the whole thing and try again.");
};

if (/[?&]selftest=safe/.test(location.search)) (f => window.APP_READY ? f() : addEventListener("app-ready", f, { once: true }))(() => { const b = document.createElement("script"); b.src = "selftest-safe.js?v=" + Date.now(); document.body.appendChild(b); });
