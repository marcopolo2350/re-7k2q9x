/* Two windows changing the same saved data. Runs the app's own statemerge.js against a shared in-memory store:
   node tools/test_merge.mjs   Expected results are written by hand. */
import { createRequire } from "node:module";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const src = fs.readFileSync(new URL("../statemerge.js", import.meta.url), "utf8"), f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "sm-")), "s.cjs"); fs.writeFileSync(f, src);
const { SMERGE, makeStore } = createRequire(import.meta.url)(f);
let pass = 0, fail = 0; const T = (n, ok, info) => { ok ? pass++ : fail++; if (!ok) console.log("FAIL " + n + (info !== undefined ? " :: " + JSON.stringify(info).slice(0, 400) : "")); };
const J = x => JSON.stringify(x), copy = x => JSON.parse(J(x));
class Disk { constructor() { this.v = null; this.full = false; } getItem() { return this.v; } setItem(k, s) { if (this.full) throw new Error("QuotaExceededError"); this.v = String(s); } }
const START = () => ({ v: 1, fav: [1, 2, 3], cooked: [1], pantry: ["rice", "eggs", "milk"], onhand: ["@salt"], bm: [5], recent: [9, 8], hidden: [], soon: [], aisleOrder: ["a", "b"], notes: { 1: "less salt" }, rating: { 1: 8 }, basket: { 1: 4 }, checked: { w: { rice: 1 } }, extras: [{ uid: "x1", name: "foil", done: false }], plan: { "2026-12-25": [{ uid: "p1", id: 1, s: 4, m: "D" }] }, mine: [{ id: 1001, n: "Rose soup", ing: ["1 onion"], st: ["Cook."] }], ver: { 900001: { id: 900001, base: 7, name: "Ours", ing: ["a"], st: ["b"] } }, cols: [{ id: "c1", name: "Quick", ids: [1] }], books: [{ id: 77, title: "Family", chapters: [{ name: "Mains", ids: [1] }] }], left: [{ uid: "l1", id: 1, date: "2026-12-20" }], log: [{ id: 1, date: "2026-12-20" }], timers: [], hist: { 1: [{ r: 4, t: "good" }] }, buyCount: { rice: 3 }, prefs: { a: 1 }, thr: 65, week: "2026-12-21" });
/* a window: same order of work as save() and syncOutside() in app.js */
class Win { constructor(d) { this.st = makeStore("K", d); const r = this.st.read(); this.S = r.data; this.damaged = r.damaged; }
  save() { const o = this.st.outside(this.S, "m"); if (o && o.changed) SMERGE.adopt(this.S, o.merged); return this.st.write(this.S); }
  sync() { const o = this.st.outside(this.S, "t"); if (!o) return; if (o.changed) SMERGE.adopt(this.S, o.merged); if (o.needsWrite) this.st.write(this.S); } }
const pair = () => { const d = new Disk(); d.v = J(START()); return [d, new Win(d), new Win(d)]; };
const stored = d => { const o = JSON.parse(d.v); delete o._rev; return o; };
/* run two edits in both orders, with and without the windows having noticed each other; test the stored result and both screens */
function both(name, ea, eb, ok) {
  for (const flip of [0, 1]) for (const mode of ["blind", "late"]) {
    const [d, A, B] = pair(); const X = flip ? B : A, Y = flip ? A : B;
    ea(X.S); X.save(); eb(Y.S);
    if (mode === "late") Y.sync();
    Y.save(); X.sync(); Y.sync();
    const s = stored(d); let r = false; try { r = ok(s) } catch (e) { r = false }
    T(`${name} [order ${flip}, ${mode}]`, r, s); T(`${name}: both screens match storage [${flip},${mode}]`, SMERGE.eq({ ...X.S, week: 0 }, { ...s, week: 0 }) && SMERGE.eq({ ...Y.S, week: 0 }, { ...s, week: 0 }));
  }
}
const srt = a => J(a.slice().sort());
both("favorites added in both", s => s.fav.push(10), s => s.fav.push(20), s => srt(s.fav) === srt([1, 2, 3, 10, 20]));
both("favorite added in one, another removed in the other", s => s.fav.push(10), s => { s.fav = s.fav.filter(x => x !== 2); }, s => srt(s.fav) === srt([1, 3, 10]));
both("favorite in one, note in the other", s => s.fav.push(10), s => { s.notes[4] = "hi"; }, s => s.fav.includes(10) && s.notes[4] === "hi" && s.notes[1] === "less salt");
both("same note written in both", s => { s.notes[1] = "less salt, more lemon"; }, s => { s.notes[1] = "double the garlic"; }, s => s.notes[1].includes("more lemon") && s.notes[1].includes("double the garlic"));
both("different notes", s => { s.notes[2] = "A"; }, s => { s.notes[3] = "B"; }, s => s.notes[2] === "A" && s.notes[3] === "B");
both("note removed in one, changed in the other: the text stays", s => { delete s.notes[1]; }, s => { s.notes[1] = "less salt!"; }, s => s.notes[1] === "less salt!");
both("ratings of different recipes", s => { s.rating[2] = 10; }, s => { s.rating[3] = 6; }, s => s.rating[1] === 8 && s.rating[2] === 10 && s.rating[3] === 6);
both("planner: meals added on the same day", s => s.plan["2026-12-25"].push({ uid: "p2", id: 2, s: 2, m: "L" }), s => s.plan["2026-12-25"].push({ uid: "p3", id: 3, s: 2, m: "B" }), s => srt(s.plan["2026-12-25"].map(e => e.uid)) === srt(["p1", "p2", "p3"]));
both("planner: servings changed in one, day added in the other", s => { s.plan["2026-12-25"][0].s = 8; }, s => { s.plan["2026-12-26"] = [{ uid: "p4", id: 4, s: 4, m: "D" }]; }, s => s.plan["2026-12-25"][0].s === 8 && s.plan["2026-12-26"][0].uid === "p4");
both("planner: one meal moved to two different days stays one meal", s => { s.plan = { "2026-12-26": s.plan["2026-12-25"] }; }, s => { s.plan = { "2026-12-27": s.plan["2026-12-25"] }; }, s => Object.values(s.plan).flat().length === 1);
both("planner: removed in one, untouched in the other", s => { delete s.plan["2026-12-25"]; }, s => { s.fav.push(10); }, s => !s.plan["2026-12-25"] && s.fav.includes(10));
both("pantry: added and removed", s => s.pantry.push("leeks"), s => { s.pantry = s.pantry.filter(x => x !== "milk"); s.pantry.push("tofu"); }, s => srt(s.pantry) === srt(["rice", "eggs", "leeks", "tofu"]));
both("leftovers", s => s.left.push({ uid: "l2", date: "2026-12-24" }), s => { s.left = []; }, s => J(s.left.map(x => x.uid)) === J(["l2"]));
both("grocery list: ticks, extras and recipes", s => { s.checked.w.eggs = 1; s.extras.push({ uid: "x2", name: "tape", done: false }); }, s => { s.checked.w.milk = 1; s.extras[0].done = true; s.basket[9] = 2; }, s => s.checked.w.eggs && s.checked.w.milk && s.checked.w.rice && s.extras.length === 2 && s.extras.find(x => x.uid === "x1").done === true && s.basket[9] === 2 && s.basket[1] === 4);
both("collections: recipes added, and renamed in the other", s => s.cols[0].ids.push(5), s => { s.cols[0].name = "Fast"; s.cols[0].ids.push(6); }, s => s.cols.length === 1 && s.cols[0].name === "Fast" && srt(s.cols[0].ids) === srt([1, 5, 6]));
both("personal cookbook: chapter and recipe", s => s.books[0].chapters[0].ids.push(5), s => s.books[0].chapters.push({ name: "Sweets", ids: [8] }), s => s.books.length === 1 && s.books[0].chapters.length === 2 && srt(s.books[0].chapters[0].ids) === srt([1, 5]) && s.books[0].chapters[1].name === "Sweets");
both("own recipes added in both windows with the same number", s => { s.mine.push({ id: 1002, n: "Pie", ing: ["1 apple"], st: ["Bake."] }); s.fav.push(1002); s.notes[1002] = "pie note"; }, s => { s.mine.push({ id: 1002, n: "Stew", ing: ["1 leek"], st: ["Boil."] }); s.fav.push(1002); s.notes[1002] = "stew note"; }, s => { const p = s.mine.find(x => x.n === "Pie"), w = s.mine.find(x => x.n === "Stew"); return s.mine.length === 3 && p.id !== w.id && s.fav.includes(p.id) && s.fav.includes(w.id) && s.notes[p.id] === "pie note" && s.notes[w.id] === "stew note"; });
both("the same own recipe edited in both: both kept", s => { s.mine[0].st = ["Cook slowly."]; }, s => { s.mine[0].ing = ["2 onions"]; }, s => s.mine.length === 2 && s.mine.some(m => m.st[0] === "Cook slowly.") && s.mine.some(m => m.ing[0] === "2 onions") && new Set(s.mine.map(m => m.id)).size === 2);
both("own recipe deleted in one, edited in the other: the edit stays", s => { s.mine = []; }, s => { s.mine[0].n = "Rose's soup"; }, s => s.mine.length === 1 && s.mine[0].n === "Rose's soup");
both("own recipe deleted, untouched in the other", s => { s.mine = []; }, s => { s.fav.push(4); }, s => s.mine.length === 0);
both("own version edited in both: both kept", s => { s.ver[900001].st = ["x"]; }, s => { s.ver[900001].ing = ["y"]; }, s => Object.keys(s.ver).length === 2 && Object.values(s.ver).some(v => v.st[0] === "x") && Object.values(s.ver).some(v => v.ing[0] === "y") && Object.entries(s.ver).every(([k, v]) => +k === v.id));
both("cooking history entries", s => s.hist[1].push({ r: 5, t: "great" }), s => s.hist[1].push({ r: 2, t: "burnt" }), s => s.hist[1].length === 3);
both("cooking log", s => s.log.push({ id: 2, date: "2026-12-24" }), s => s.log.push({ id: 3, date: "2026-12-24" }), s => s.log.length === 3);
both("timers", s => s.timers.push({ uid: "t1", end: 1 }), s => s.timers.push({ uid: "t2", end: 2 }), s => s.timers.length === 2);
both("settings: different ones", s => { s.thr = 80; }, s => { s.prefs.b = 2; }, s => s.thr === 80 && s.prefs.a === 1 && s.prefs.b === 2);
both("list order changed in one only", s => { s.aisleOrder = ["b", "a"]; }, s => { s.fav.push(9); }, s => J(s.aisleOrder) === J(["b", "a"]));
/* newest-first lists stay newest-first */
{ const [d, A, B] = pair(); A.S.bm = [6, ...A.S.bm]; A.save(); B.S.bm = [7, ...B.S.bm]; B.save(); T("bookmarks added in both stay at the front", J(stored(d).bm.slice().sort()) === "[5,6,7]" && stored(d).bm[2] === 5, stored(d).bm); }
/* the week on screen is not pulled around by the other window */
{ const [d, A, B] = pair(); A.S.week = "2026-12-28"; A.save(); B.sync(); T("another window's week does not move this one", B.S.week === "2026-12-21"); }
/* several saves missed in a row, then one save */
{ const [d, A, B] = pair(); for (let i = 100; i < 110; i++) { A.S.fav.push(i); A.save(); } B.S.fav = B.S.fav.filter(x => x !== 1); B.S.rating[5] = 9; B.save(); A.sync(); const s = stored(d); T("ten missed saves are all kept", s.fav.length === 12 && !s.fav.includes(1) && s.rating[5] === 9 && SMERGE.eq(A.S, s), s.fav); }
/* simultaneous writes: B overwrites A's save without having seen it (separate browser processes); A notices afterwards */
{ const [d, A, B] = pair(); const before = d.v; A.S.fav.push(10); A.save(); const afterA = d.v; d.v = before; B.S.fav.push(20); B.save(); A.sync(); B.sync(); const s = stored(d); T("a blind overwrite is repaired from the last common version", srt(s.fav) === srt([1, 2, 3, 10, 20]) && SMERGE.eq(B.S, s) && afterA !== d.v, s.fav); }
/* a window still running the previous app version writes its whole old record, with the revision it started from */
{ const [d, A, B] = pair(); A.S.fav.push(9); A.save(); B.sync(); const old = JSON.parse(d.v); A.S.fav.push(10); A.S.notes[8] = "new"; A.save(); old.rating[6] = 7; d.v = J(old); A.sync(); let s = stored(d); T("an older app version cannot erase newer changes", s.fav.includes(10) && s.notes[8] === "new" && s.rating[6] === 7, s); old.rating[7] = 5; d.v = J(old); A.sync(); s = stored(d); T("...also the second time", s.fav.includes(10) && s.rating[7] === 5 && s.rating[6] === 7); }
{ const [d, A] = pair(); const old = START(); A.S.fav.push(10); A.save(); old.pantry.push("figs"); d.v = J(old); A.sync(); const s = stored(d); T("an older version that never saw a revision", s.fav.includes(10) && s.pantry.includes("figs"), s.fav); }
{ const [d, A, B] = pair(); const old = START(); old.mine[0].n = "Old window soup"; A.S.mine[0].n = "New window soup"; A.save(); for (let i = 0; i < 4; i++) { old.thr = 60 + i; d.v = J(old); A.sync(); } T("repeated saves from an older window do not pile up copies", stored(d).mine.length === 2, stored(d).mine.map(m => m.n)); }
/* restore in one window replaces the data in both */
{ const [d, A, B] = pair(); B.S.fav.push(50); B.save(); A.sync(); const r = { ...START(), fav: [77], notes: {}, mine: [] }; A.st.replace(r); A.S = copy(r); B.sync(); T("a restore reaches the other window", J(B.S.fav) === "[77]" && B.S.mine.length === 0 && J(stored(d).fav) === "[77]", B.S.fav); B.S.fav.push(78); B.save(); T("...and it can go on from there", J(stored(d).fav) === "[77,78]"); }
/* unreadable data is never overwritten */
for (const bad of ['{"v":1,"fav":[1,2', "[1,2]", "null", "\u0000\u0000"]) { const d = new Disk(); d.v = bad; const A = new Win(d); A.S = START(); T("unreadable data is reported: " + J(bad), A.damaged === true); T("...and not written over", A.save() === false && d.v === bad); A.st.replace(START()); T("...until a choice is made", JSON.parse(d.v).fav.length === 3 && A.save() === true); }
{ const d = new Disk(); const A = new Win(d); T("a new phone has nothing damaged", !A.damaged && A.S === null); }
/* storage full: the change stays on screen, the stored data stays whole, and the next save works */
{ const [d, A] = pair(); const v = d.v; d.full = true; A.S.fav.push(10); T("storage full is reported", A.save() === false && d.v === v); d.full = false; T("...and saved later", A.save() === true && stored(d).fav.includes(10)); }
/* an app version without revisions (v5.29.0) is still open while this one starts: what either side removes stays removed */
{ const [d, A] = pair(); const old = START(); const gone1 = old.fav[0]; A.S.fav.push(10); A.save(); old.fav = old.fav.filter(x => x !== gone1); old.mine[0].n = "Renamed soup"; d.v = J(old); A.sync(); let s = stored(d);
  T("an old window's removal and rename are taken over", !s.fav.includes(gone1) && s.fav.includes(10) && s.mine.filter(m => /soup/i.test(m.n)).length === 1 && s.mine[0].n === "Renamed soup", [s.fav, s.mine.map(m => m.n)]);
  old.pantry.push("figs"); d.v = J(old); A.sync(); s = stored(d); T("...and again on its next save", !s.fav.includes(gone1) && s.fav.includes(10) && s.pantry.includes("figs") && s.mine.length === START().mine.length, [s.fav, s.mine.length]); }
/* unchanged data is not written again */
{ const [d, A] = pair(); A.S.thr = 1; A.save(); const v = d.v; A.save(); T("no change, no write", d.v === v); }
/* the previous version can read what this one writes */
{ const [d, A] = pair(); A.S.fav.push(4); A.save(); const o = JSON.parse(d.v); T("same record plus one text field", J(Object.keys(o)) === J([...Object.keys(START()), "_rev"]) && typeof o._rev === "string"); }
/* open editors keep working on live data */
{ const [d, A, B] = pair(); const book = A.S.books[0], col = A.S.cols[0]; B.S.books[0].title = "Ours"; B.S.cols[0].ids.push(9); B.save(); A.sync(); T("objects on screen stay the same objects", A.S.books[0] === book && book.title === "Ours" && A.S.cols[0] === col && col.ids.includes(9)); }
/* random work in three windows: nothing added is lost, nothing removed comes back */
{ let seed = 7; const rnd = n => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; }; let bad = 0;
  for (let run = 0; run < 300; run++) { const d = new Disk(); d.v = J(START()); const W = [new Win(d), new Win(d), new Win(d)], add = new Set(), rem = new Set(); let k = 1000 * (run + 1);
    for (let i = 0; i < 30; i++) { const w = W[rnd(3)]; const a = rnd(4); if (a === 0) { k++; w.S.fav.push(k); add.add(k); w.save(); } else if (a === 1 && w.S.fav.length) { const x = w.S.fav[rnd(w.S.fav.length)]; w.S.fav = w.S.fav.filter(y => y !== x); rem.add(x); w.save(); } else if (a === 2) { k++; w.S.notes[k] = "n" + k; w.save(); add.add("n" + k); } else w.sync(); }
    W.forEach(w => w.sync()); const s = stored(d); const okA = [...add].every(x => typeof x === "string" ? s.notes[x.slice(1)] === x : rem.has(x) || s.fav.includes(x)), okR = [...rem].every(x => !s.fav.includes(x)); if (!okA || !okR || !W.every(w => SMERGE.eq(w.S, s))) bad++; }
  T("300 random sessions in three windows", bad === 0, bad); }
console.log(`merge: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
