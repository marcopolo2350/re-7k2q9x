/* Pantry views (v5.15): My Pantry (default) shows only what is in the pantry; Add Groceries is the existing catalogue
   (vHave: search, aisle filter, tap to add or remove, ✓ marks what you have); What can I make? is unchanged.
   All three use the same records: S.pantry (what you have), S.inv (amounts, units, dates, location), S.soon.
   No separate inventory store, so backup, restore, offline and upgrades behave exactly as before. */
let pmQ = "", pmCat = "all", pmSort = "alpha", pmEditing = false;
kSeg = "mine";

/* amounts are inventory transactions (share/pantry-tx.js: issues/fmt); older plain amounts in S.inv are the fallback */
function pmAmount(k) {
  try { if (typeof issues === "function") { const { r } = issues(k); if (r && r.tracked) return fmt(r.q, r.u); } } catch (e) {}
  const e = S.inv[k] || {}; return e.q ? e.q + (e.u ? " " + e.u : "") : "";
}
function pmDetails(k) {
  const e = S.inv[k] || {}, d = e.exp ? daysTo(e.exp) : null, loc = e.loc ? (LOC.find(l => l[0] === e.loc) || [0, ""])[1] : "";
  return [pmAmount(k), loc, e.exp ? (d < 0 ? "date passed" : d === 0 ? "use today" : "use by " + nice(e.exp)) : "",
    e.low ? "running low" : "", (S.soon || []).includes(k) ? "use soon" : ""].filter(Boolean).join(" · ");
}
const pmAisle = k => { const a = AISLES.find(x => x[0] === secOf(k)); return a ? a[1].replace(/^[^\p{L}]+/u, "").trim() : "Other"; };
function pmItems() {
  const q = pmQ.trim().toLowerCase();
  const L = S.pantry.filter(k => (pmCat === "all" || secOf(k) === pmCat) && (!q || k.toLowerCase().includes(q)));
  return pmSort === "cat" ? L.sort((a, b) => pmAisle(a).localeCompare(pmAisle(b)) || a.localeCompare(b)) : L.sort((a, b) => a.localeCompare(b));
}
function pmCount(shown) { const n = S.pantry.length; return shown === n ? `${n} item${n === 1 ? "" : "s"} in your pantry` : `${shown} of ${n} items`; }
function pmRow(k) {
  const det = pmDetails(k);
  return `<div class="pmrow"><div class="pn"><b>${esc(cap(k))}</b><small>${esc(pmAisle(k))}${det ? " · " + esc(det) : ""}</small></div>`
    + `<button class="x pmmore" data-a="pmEdit" data-k="${esc(k)}" aria-label="Details for ${esc(k)}" title="Details">⋯</button>`
    + `<button class="x pmdel" data-a="pmDel" data-k="${esc(k)}" aria-label="Remove ${esc(k)} from pantry">✕</button></div>`;
}
function pmList() {
  const L = pmItems();
  if (!L.length) return `<div class="empty">Nothing in your pantry matches.<br><button class="btn sm" style="margin-top:10px" data-a="pmReset">Clear search</button></div>`;
  if (pmSort !== "cat") return L.map(pmRow).join("");
  let out = "", cur = "";
  L.forEach(k => { const a = pmAisle(k); if (a !== cur) { out += `<div class="gsh pmsh">${esc(a)}</div>`; cur = a; } out += pmRow(k); });
  return out;
}
function pmFill() { const l = $("#pmlist"); if (l) l.innerHTML = pmList(); const c = $("#pmcnt"); if (c) c.textContent = pmCount(pmItems().length); }
function vMine() {
  const n = S.pantry.length;
  if (!n) return `<div class="empty big"><b>Your pantry is empty.</b><br>Add what's in your fridge, freezer and cupboards to see what you can cook.<br><button class="btn" style="margin-top:12px" data-a="kseg" data-k="have">Add groceries</button></div>`;
  const cats = AISLES.filter(([k]) => S.pantry.some(x => secOf(x) === k));
  return `<div class="row sb" style="margin:4px 0 8px"><b id="pmcnt">${pmCount(pmItems().length)}</b><button class="btn sm" data-a="kseg" data-k="have">＋ Add groceries</button></div>
<input class="search" placeholder="Search my pantry" value="${esc(pmQ)}" data-in="pmq" type="search">
<div class="chips"><button class="chip ${pmCat === "all" ? "on" : ""}" data-a="pmcat" data-k="all">All</button>${cats.map(([k, nm]) => `<button class="chip ${pmCat === k ? "on" : ""}" data-a="pmcat" data-k="${k}">${esc(nm.replace(/^[^\p{L}]+/u, "").trim())}</button>`).join("")}</div>
<div class="filters"><select class="inp" data-ch="pmsort" aria-label="Sort my pantry"><option value="alpha" ${pmSort === "alpha" ? "selected" : ""}>Name (A–Z)</option><option value="cat" ${pmSort === "cat" ? "selected" : ""}>Category</option></select></div>
<div id="pmlist">${pmList()}</div>`;
}
V.pantry = () => {
  const { ready, near, full } = pantryLists(), n = S.pantry.length;
  return `<h1 class="h1">My Pantry</h1>
<div class="kstats"><div class="stat"><b>${n}</b><span>ingredients at home</span></div><div class="stat"><b>${full}</b><span>ready to cook</span></div><div class="stat"><b>${near.length}</b><span>missing 1 to 3 things</span></div></div>
<div class="seg seg3"><button class="${kSeg === "mine" ? "on" : ""}" data-a="kseg" data-k="mine">My Pantry (${n})</button><button class="${kSeg === "have" ? "on" : ""}" data-a="kseg" data-k="have">Add groceries</button><button class="${kSeg === "make" ? "on" : ""}" data-a="kseg" data-k="make">What can I make?</button></div>
${kSeg === "mine" ? vMine() : kSeg === "have" ? `<div class="mut small" style="margin:0 0 6px">Tap to add; tap again to remove. <b>✓</b> marks what is already in your pantry (${n}).</div>` + vHave() : vMake(ready, near)}`;
};
A.pmcat = el => { pmCat = el.dataset.k; render(true); };
A.pmReset = () => { pmQ = ""; pmCat = "all"; render(true); };
A.pmDel = el => { const k = el.dataset.k; S.pantry = S.pantry.filter(x => x !== k); S.soon = (S.soon || []).filter(x => x !== k); save(); toast(`Removed ${k} from your pantry`); render(true); };
A.pmEdit = el => { pmEditing = true; A.lInvEd(el); };
const _pmInvSave = A.lInvSave;
A.lInvSave = () => { _pmInvSave(); if (pmEditing) { pmEditing = false; closeSheet(); } };
document.addEventListener("input", e => { if (e.target.dataset && e.target.dataset.in === "pmq") { pmQ = e.target.value; pmFill(); } });
document.addEventListener("change", e => { if (e.target.dataset && e.target.dataset.ch === "pmsort") { pmSort = e.target.value; pmFill(); } });
