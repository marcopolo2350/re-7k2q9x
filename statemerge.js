/* Rose's EATS: merging saved data when the app is open in two windows. Loaded before app.js. No page access: pure functions,
   also run directly by tools/test_merge.mjs.

   merge3(base, mine, theirs, prefer): base is what both windows last had in common. A change made in only one window is
   kept as it is. When both changed the same thing:
     lists (favorites, pantry, planned meals, collections...)  both sets of additions stay, a removal is respected
     an edit against a removal                                 the edit stays, so nothing written is lost
     notes                                                     both texts are kept
     own recipes and own versions                              both copies are kept, the second one under a new number
     single settings, a rating, one planned meal's servings    the newest wins ("mine" is the window saving now) */
"use strict";
const SMERGE = (() => {
  const isO = x => !!x && typeof x === "object" && !Array.isArray(x);
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const clone = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x));
  function eq(a, b) {
    if (a === b) return true;
    if (a === undefined || b === undefined || a === null || b === null || typeof a !== "object" || typeof b !== "object") return false;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    if (Array.isArray(a)) { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (!eq(a[i], b[i])) return false; return true; }
    const A = Object.keys(a).filter(k => a[k] !== undefined), B = Object.keys(b).filter(k => b[k] !== undefined);
    if (A.length !== B.length) return false;
    for (const k of A) if (!has(b, k) || !eq(a[k], b[k])) return false;
    return true;
  }
  const VIEW = new Set(["week"]);                 /* which week this window is looking at */
  const WHOLE = new Set(["cookSess", "resume", "hh"]); /* only meaningful as one piece */
  const MULTI = new Set(["log"]);
  const COPY_TAG = " (from another window)";

  const ident = x => isO(x) ? (x.uid != null ? "u" + x.uid : x.id != null ? "i" + x.id : null) : x !== null && typeof x !== "object" ? typeof x + ":" + x : null;
  const indexed = a => { const m = new Map(); for (const x of a) { const k = ident(x); if (k === null || (m.has(k) && isO(x))) return null; if (!m.has(k)) m.set(k, x); } return m; };

  /* place what only the other window added next to the item it followed there, so newest-first lists stay newest-first */
  function weave(order, theirs, added) {
    const out = order.slice();
    theirs.forEach((k, i) => {
      if (!added.has(k)) return;
      let j = i - 1; while (j >= 0 && !out.includes(theirs[j])) j--;
      out.splice(j >= 0 ? out.indexOf(theirs[j]) + 1 : 0, 0, k);
    });
    return out;
  }
  function multiset(b, m, t) {
    const cnt = a => { const c = new Map(); a.forEach(x => { const k = JSON.stringify(x); c.set(k, (c.get(k) || 0) + 1); }); return c; };
    const B = cnt(b), M = cnt(m), T = cnt(t), left = new Map(), out = [];
    for (const k of new Set([...M.keys(), ...T.keys()])) { const x = B.get(k) || 0, y = M.get(k) || 0, z = T.get(k) || 0; left.set(k, x ? Math.max(0, y + z - x) : Math.max(y, z)); }
    for (const x of m.concat(t)) { const k = JSON.stringify(x), n = left.get(k); if (n > 0) { out.push(x); left.set(k, n - 1); } }
    return out;
  }
  function list(b, m, t, path, prefer) {
    const last = path[path.length - 1];
    if (MULTI.has(path[0]) || path[0] === "hist") return multiset(b, m, t);
    if (last === "chapters") {
      if (b.length === m.length && b.length === t.length) return b.map((x, i) => merge(x, m[i], t[i], path.concat(i), prefer));
      const nm = a => { const o = new Map(); for (const c of a) { if (!c || o.has(c.name)) return null; o.set(c.name, c); } return o; };
      const B = nm(b), M = nm(m), T = nm(t); if (!B || !M || !T) return multiset(b, m, t);
      return keyedList(B, M, T, [...M.keys()], [...T.keys()], path, prefer);
    }
    const B = indexed(b), M = indexed(m), T = indexed(t);
    if (!B || !M || !T) return multiset(b, m, t);
    return keyedList(B, M, T, [...M.keys()], [...T.keys()], path, prefer);
  }
  function keyedList(B, M, T, mo, to, path, prefer) {
    const res = new Map(), added = new Set();
    for (const k of new Set([...mo, ...to])) {
      const v = merge(B.get(k), M.get(k), T.get(k), path.concat("*"), prefer);
      if (v === undefined) continue;
      res.set(k, v); if (!M.has(k)) added.add(k);
    }
    return weave(mo.filter(k => res.has(k)), to, added).map(k => res.get(k));
  }
  function text(m, t) { const a = String(m), b = String(t); if (a.includes(b)) return a; if (b.includes(a)) return b; return a + "\n\n(Also written in another window)\n" + b; }

  function merge(b, m, t, path, prefer) {
    if (eq(m, t)) return m;
    if (eq(m, b)) return t;
    if (eq(t, b)) return m;
    if (m === undefined) return t;              /* removed here, changed there: keep the change */
    if (t === undefined) return m;
    const pick = prefer === "t" ? t : m;
    if (path.length === 1 && WHOLE.has(path[0])) return pick;
    if (path[0] === "notes" && path.length === 2 && typeof m === "string" && typeof t === "string") return text(m, t);
    if (path[0] === "buyCount" && path.length === 2) return Math.max(+m || 0, +t || 0);
    if (Array.isArray(m) && Array.isArray(t)) return list(Array.isArray(b) ? b : [], m, t, path, prefer);
    if (isO(m) && isO(t)) {
      const B = isO(b) ? b : {}, out = {};
      for (const k of [...Object.keys(m), ...Object.keys(t).filter(k => !has(m, k))]) { const v = merge(B[k], m[k], t[k], path.concat(k), prefer); if (v !== undefined) out[k] = v; }
      return out;
    }
    return pick;
  }

  /* ---- own recipes and versions are referred to by number from many places ---- */
  function renumber(s, map) {
    if (!Object.keys(map).length) return s;
    const r = x => (map[x] != null ? map[x] : x);
    for (const k of ["fav", "cooked", "bm", "hidden", "recent"]) if (Array.isArray(s[k])) s[k] = s[k].map(r);
    for (const k of ["basket", "tk", "rating", "notes", "photos", "hist", "rej", "offline", "uconv"]) if (isO(s[k])) s[k] = Object.fromEntries(Object.entries(s[k]).map(([a, v]) => [map[a] != null ? String(map[a]) : a, v]));
    if (isO(s.plan)) Object.values(s.plan).forEach(E => Array.isArray(E) && E.forEach(e => { if (e) e.id = r(e.id); }));
    for (const k of ["left", "log"]) if (Array.isArray(s[k])) s[k].forEach(x => { if (x && typeof x.id === "number") x.id = r(x.id); });
    if (Array.isArray(s.cols)) s.cols.forEach(c => { if (c && Array.isArray(c.ids)) c.ids = c.ids.map(r); });
    if (Array.isArray(s.books)) s.books.forEach(b => (b.chapters || []).forEach(c => { if (Array.isArray(c.ids)) c.ids = c.ids.map(r); }));
    for (const k of ["resume", "cookSess"]) if (s[k] && s[k].id != null) s[k].id = r(s[k].id);
    if (isO(s.ver)) Object.values(s.ver).forEach(v => { if (v) v.base = r(v.base); });
    return s;
  }
  const strip = (r, nm) => { const x = clone(r); delete x.id; delete x.upd; delete x.at; if (nm) x[nm] = String(x[nm] || "").split(COPY_TAG).join(""); return x; };
  function ownRecords(b, m, t) {
    /* the same new number given to two different new recipes: this window's one moves, with everything that points at it */
    const max = Math.max(1000, ...[b, m, t].flatMap(s => (Array.isArray(s.mine) ? s.mine : []).map(x => +x.id || 0)));
    let next = max + 1; const map = {};
    const by = s => new Map((Array.isArray(s.mine) ? s.mine : []).map(x => [x.id, x]));
    let B = by(b), M = by(m), T = by(t);
    for (const [id, x] of M) if (!B.has(id) && T.has(id) && !eq(x, T.get(id))) { map[id] = next; x.id = next++; }
    const vids = [b, m, t].flatMap(s => Object.keys(isO(s.ver) ? s.ver : {}).map(Number)); let vnext = Math.max(0, ...vids) + 1; const vmap = {};
    const bv = b.ver || {}, mv = m.ver || {}, tv = t.ver || {};
    for (const id of Object.keys(mv)) if (!has(bv, id) && has(tv, id) && !eq(mv[id], tv[id])) vmap[id] = vnext++;
    if (Object.keys(vmap).length) { const nv = {}; for (const [id, v] of Object.entries(mv)) { const n = vmap[id] || +id; nv[n] = Object.assign({}, v, { id: n }); } m.ver = nv; }
    renumber(m, Object.assign({}, map, vmap));
    /* the same recipe edited in both windows: keep both */
    M = by(m); const extra = [];
    for (const [id, x] of M) {
      const y = T.get(id), z = B.get(id); if (!y || !z || eq(x, y) || eq(x, z) || eq(y, z)) continue;
      const sy = strip(y, "n");
      if (![...M.values(), ...extra].some(q => eq(strip(q, "n"), sy))) extra.push(Object.assign(clone(y), { id: next++, n: String(y.n).slice(0, 80 - COPY_TAG.length) + COPY_TAG }));
      T.set(id, clone(x)); /* the numbered record itself follows this window */
    }
    t = Object.assign({}, t); if (Array.isArray(t.mine)) t.mine = [...T.values()];
    if (extra.length) m.mine = m.mine.concat(extra);
    const MV = m.ver || {}, tv2 = Object.assign({}, t.ver || {}); let ch = false;
    for (const id of Object.keys(MV)) {
      const x = MV[id], y = tv2[id], z = bv[id]; if (!y || !z || eq(x, y) || eq(x, z) || eq(y, z)) continue;
      const sy = strip(y, "name");
      if (!Object.values(MV).some(q => eq(strip(q, "name"), sy))) { const n = Math.max(vnext, ...Object.keys(MV).map(k => +k + 1)); vnext = n + 1; MV[n] = Object.assign(clone(y), { id: n, name: String(y.name || "Our version").slice(0, 60 - COPY_TAG.length) + COPY_TAG }); }
      tv2[id] = clone(x); ch = true;
    }
    if (ch) { t.ver = tv2; m.ver = MV; }
    return [m, t];
  }

  function merge3(base, mine, theirs, prefer) {
    const b = clone(base) || {}; let m = clone(mine) || {}, t = clone(theirs) || {};
    for (const s of [b, m, t]) delete s._rev;
    [m, t] = ownRecords(b, m, t);
    const out = Object.assign({}, merge(b, m, t, [], prefer) || {});
    for (const k of VIEW) if (m[k] !== undefined) out[k] = m[k];
    /* one planned meal moved to different days in the two windows must not become two meals */
    if (isO(out.plan)) {
      const days = p => { const o = {}; if (isO(p)) for (const [d, E] of Object.entries(p)) (Array.isArray(E) ? E : []).forEach(e => { if (e && e.uid) (o[e.uid] = o[e.uid] || []).push(d); }); return o; };
      const D = days(out.plan), P = days(prefer === "t" ? t.plan : m.plan);
      for (const [u, L] of Object.entries(D)) if (L.length > 1) { const keep = (P[u] || [])[0] && L.includes(P[u][0]) ? P[u][0] : L[0]; for (const d of L) if (d !== keep) { out.plan[d] = out.plan[d].filter(e => e.uid !== u); if (!out.plan[d].length) delete out.plan[d]; } }
    }
    return out;
  }

  /* put the merged values into the objects the screen is already using, so an open editor keeps working on live data */
  function adopt(target, src) {
    if (Array.isArray(target) && Array.isArray(src)) {
      const old = new Map(); target.forEach(x => { const k = ident(x); if (isO(x) && k !== null && !old.has(k)) old.set(k, x); });
      const next = src.map((x, i) => { const k = ident(x), o = isO(x) ? (k !== null ? old.get(k) : isO(target[i]) ? target[i] : null) : null; return o ? adopt(o, x) : x; });
      target.length = 0; for (const x of next) target.push(x); return target;
    }
    if (isO(target) && isO(src)) {
      for (const k of Object.keys(target)) if (!has(src, k)) delete target[k];
      for (const k of Object.keys(src)) { const a = target[k], b = src[k]; target[k] = (Array.isArray(a) && Array.isArray(b)) || (isO(a) && isO(b)) ? adopt(a, b) : b; }
      return target;
    }
    return src;
  }
  return { merge3, adopt, eq, clone, renumber, COPY_TAG };
})();

/* ---- reading and writing the saved record -------------------------------------------------------------------------
   Every save carries a short revision id and the ids it came from. Before writing, the window looks at what is stored:
   if another window saved in the meantime, the two are merged from their last common revision. A window still running an
   older app version writes the revision it started from, so its changes are merged the same way. */
function makeStore(KEY, ls) {
  const WIN = Math.random().toString(36).slice(2, 6); let n = 0;
  const snaps = []; let lastRaw = null, lastBody = null, chain = [];
  const parse = raw => { let o = null; try { o = JSON.parse(raw); } catch (e) {} return o && typeof o === "object" && !Array.isArray(o) ? o : null; };
  const revOf = o => (o && typeof o._rev === "string" ? o._rev.split(" ").slice(0, 16) : []);
  const bodyOf = o => { const c = Object.assign({}, o); delete c._rev; return JSON.stringify(c); };
  function remember(id, body) { if (!id) return; snaps.unshift({ id, body }); let sum = 0; for (let i = 0; i < snaps.length; i++) { sum += snaps[i].body.length; if (i >= 16 || (i >= 3 && sum > 1.2e7)) { snaps.length = i; break; } } }
  /* data saved by a version without revisions: both windows must give it the same first id */
  const first = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return "f" + (h >>> 0).toString(36) + s.length.toString(36); };
  let plain = null; /* the last text seen from a version without revisions: what its window started from */
  function note(raw, o) { lastRaw = raw; lastBody = o ? bodyOf(o) : null; chain = revOf(o); if (o && !chain.length) plain = lastBody; if (!chain.length) chain = [first(lastBody || "")]; remember(chain[0], lastBody || "{}"); }
  const st = {
    blocked: false, merges: 0, failed: false,
    /* → {raw, data, damaged}. data is null when there is nothing stored or it cannot be read */
    read() { const raw = ls.getItem(KEY); const o = raw ? parse(raw) : null; const damaged = !!raw && !o; if (!damaged) note(raw, o); st.blocked = damaged; const data = o ? Object.assign({}, o) : null; if (data) delete data._rev; return { raw, data, damaged }; },
    /* what another window has stored since we last looked, merged with this window's state; null when nothing changed */
    outside(state, prefer) {
      if (st.blocked) return null;
      const raw = ls.getItem(KEY); if (raw === lastRaw || !raw) return null;
      const o = parse(raw); if (!o) return null;
      const ids = revOf(o), known = snaps.find(s => ids.includes(s.id));
      const mineBody = bodyOf(state), direct = ids.includes(chain[0]);
      const base = known ? parse(known.body) : !ids.length && plain ? parse(plain) : null;
      const merged = SMERGE.merge3(base, state, o, prefer); st.merges++;
      const same = SMERGE.eq(merged, parse(bodyOf(o))), old = chain.slice();
      note(raw, o); chain = [...new Set([...chain, ...old])].slice(0, 16);
      return { merged, needsWrite: !same && !direct, changed: !SMERGE.eq(merged, parse(mineBody)) };
    },
    /* throws nothing: returns true when the data is stored (or already was) */
    write(state) {
      if (st.blocked) return false;
      const body = bodyOf(state); if (body === lastBody && ls.getItem(KEY) === lastRaw) return true;
      const id = WIN + (++n).toString(36), ch = [id, ...chain].slice(0, 16);
      const raw = body === "{}" ? `{"_rev":"${ch.join(" ")}"}` : body.slice(0, -1) + `,"_rev":"${ch.join(" ")}"}`;
      try { ls.setItem(KEY, raw); } catch (e) { st.failed = true; return false; }
      st.failed = false; lastRaw = raw; lastBody = body; chain = ch; remember(id, body); return true;
    },
    /* replace everything (restore, or the choice after unreadable data): no merge with what was there */
    replace(state) { const b = st.blocked; st.blocked = false; lastBody = null; if (st.write(state)) return true; st.blocked = b; return false; },
    get lastRaw() { return lastRaw; }
  };
  return st;
}
if (typeof module !== "undefined") module.exports = { SMERGE, makeStore };
