/* Rose's EATS: safety copies of the saved data, and what happens when the saved data cannot be read. Loaded after share/hook.js.
   Nothing here needs the user to do anything while all is well. The copies live in their own small database, so an older app
   version can still open the photo database unchanged. */
"use strict";
const COPIES = {
  name: TESTENV ? "roses-eats-copies-test" : "roses-eats-copies", db: null,
  open() { return this.db ? Promise.resolve(this.db) : new Promise((ok, no) => { const r = indexedDB.open(this.name, 1); r.onupgradeneeded = () => r.result.createObjectStore("copies", { keyPath: "at" }); r.onsuccess = () => { this.db = r.result; ok(this.db); }; r.onerror = () => no(r.error); }); },
  async run(mode, fn) { const db = await this.open(); return new Promise((ok, no) => { const t = db.transaction("copies", mode), q = fn(t.objectStore("copies")); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }); },
  put(x) { return this.run("readwrite", s => s.put(x)); }, all() { return this.run("readonly", s => s.getAll()); }, del(k) { return this.run("readwrite", s => s.delete(k)); }
};
/* one good copy a day, the last three kept */
async function keepCopy(force) {
  if (STORE.blocked) return false;
  try {
    const L = (await COPIES.all()).filter(x => x.kind === "good").sort((a, b) => b.at - a.at);
    const raw = localStorage.getItem(KEY); if (!raw || (L[0] && L[0].raw === raw)) return false;
    if (!force && L[0] && Date.now() - L[0].at < 20 * 36e5) return false;
    await COPIES.put({ at: Date.now(), kind: "good", raw });
    for (const x of L.slice(2)) await COPIES.del(x.at);
    return true;
  } catch (e) { return false; }
}
setTimeout(() => keepCopy(false), 5000);

/* ---------- saved data that cannot be read ---------- */
let damagedOpen = false;
async function damagedAsk() {
  if (!DAMAGED || damagedOpen) return; damagedOpen = true;
  let L = []; try { L = (await COPIES.all()).filter(x => x.kind === "good").sort((a, b) => b.at - a.at); } catch (e) {}
  sheet(`<div class="d-body" style="padding-top:22px" id="dmgAsk"><h2 class="d-t">Your saved data can't be read</h2><p>The recipes are fine. Your own favorites, notes, plans and pantry are stored in a file this app can't open right now. <b>It has not been changed or deleted</b>, and nothing new is saved until you choose.</p>
${L.map((x, i) => `<button class="btn full${i ? " ghost" : " big"}" style="margin-top:8px" data-a="dmgCopy" data-at="${x.at}">Use the automatic copy from ${esc(new Date(x.at).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }))}</button>`).join("")}
<button class="btn ghost full" style="margin-top:8px" data-a="lImportFile">Restore from a backup file</button><button class="btn ghost full" style="margin-top:8px" data-a="dmgSave">Save the unreadable file to look at later</button><button class="btn ghost full" style="margin-top:8px" data-a="dmgFresh">Start with empty lists</button><p class="mut small">Whatever you choose, the unreadable file is kept on this device as well.</p></div>`, "damaged");
}
/* keep the unreadable text somewhere else before anything may replace it */
async function keepDamaged() {
  if (!DAMAGED) return true;
  try { await COPIES.put({ at: Date.now(), kind: "damaged", raw: DAMAGED.raw }); return true; } catch (e) {}
  try { localStorage.setItem(KEY + ".damaged", DAMAGED.raw); return true; } catch (e) {}
  toast("There is no room to keep the unreadable file. Save it first, then choose again."); return false;
}
/* another window has already put readable data back: use it, and never write over it */
function healed() {
  let o = null; try { o = JSON.parse(LSAFE.getItem(KEY)); } catch (e) {} if (!DAMAGED || !o || typeof o !== "object" || Array.isArray(o)) return false;
  const rd = STORE.read(); if (rd.damaged || !rd.data) return false;
  S = migrate(Object.assign(fresh(), rd.data)); DAMAGED = null; damagedOpen = false; try { onhSig = null; onhSync(); } catch (e) {} syncMine(); if (document.getElementById("dmgAsk")) closeSheet(); render(true); toast("Your data is back ♡"); return true;
}
async function dropCopies() { try { for (const x of await COPIES.all()) await COPIES.del(x.at); localStorage.removeItem(KEY + ".damaged"); } catch (e) {} }
async function leaveDamaged(ns, msg) {
  if (healed()) return true;
  if (!(await keepDamaged())) return false;
  if (!STORE.replace(ns)) { toast("Not saved: this browser's storage is full or turned off."); return false; }
  S = ns; DAMAGED = null; damagedOpen = false; try { onhSig = null; onhSync(); } catch (e) {} syncMine(); closeSheet(); render(true); if (msg) toast(msg); return true;
}
A.dmgCopy = async el => { const x = (await COPIES.all()).find(c => c.at === +el.dataset.at); let o = null; try { o = JSON.parse(x.raw); } catch (e) {} if (!o) { toast("That copy can't be read either"); return; } await leaveDamaged(migrate(Object.assign(fresh(), o)), "Your data is back ♡"); };
A.dmgFresh = () => confirmDlg("Start with empty lists?", "The unreadable file is kept, but the app starts without your favorites, notes and plans.", "Start empty", () => leaveDamaged(freshInstall(), "Started fresh"));
A.dmgSave = () => { if (DAMAGED) dl("roses-eats-unreadable-" + todayIso() + ".txt", DAMAGED.raw, "text/plain"); };
{ const _close = closeSheet; closeSheet = function () { const r = _close.apply(this, arguments); if (DAMAGED) { damagedOpen = false; setTimeout(() => { if (DAMAGED && !sheetKind) damagedAsk(); }, 900); } return r; }; }
if (DAMAGED) (f => window.APP_READY ? f() : addEventListener("app-ready", f, { once: true }))(() => setTimeout(damagedAsk, 50));

/* ---------- backup: record it only when it really happened ---------- */
A.lExport = async () => {
  if (DAMAGED) { A.dmgSave(); return; }
  save(); const b = await fullBackup(), t = JSON.stringify(b), name = "roses-eats-backup-" + todayIso() + ".json";
  const miss = b.photosMissing ? " Your personal photos could not be read, so they are not in this file." : "";
  const done = m => { S.prefs.lastBackup = Date.now(); save(); toast(m + miss); const c = $("#dataCard"); if (c) { const d = document.createElement("div"); d.innerHTML = dataCard(); c.replaceWith(d.firstElementChild); } };
  let f = null; try { f = new File([t], name, { type: "application/json" }); } catch (e) {}
  if (f && navigator.canShare && navigator.canShare({ files: [f] })) {
    try { await navigator.share({ files: [f], title: "Rose's EATS backup" }); done("Backup saved ✓"); return; }
    catch (e) { if (e && e.name === "AbortError") { toast("Backup cancelled. No file was saved."); return; } /* sharing refused: fall through to a download */ }
  }
  dl(name, t, "application/json"); done("Backup sent to your downloads ✓");
};
