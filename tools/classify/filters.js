/* Rose's EATS filter engine, Stage 3b. Stand-alone: the app does not load this file yet.
   It answers one question: given a list of recipes and a set of choices, which recipes match?
   It reads the two classification tables (classes.js = proteins and diet, dishes.js = dish type) and never changes a recipe.

   Choices (every field optional):
     roles   [..]  dish roles, any of them (primary or a listed second role)        main side appetizer soup salad dessert bread snack drink condiment component
     bk      true  breakfast attribute            stew  true  stew-or-curry attribute
     protein [..]  any of them as a MAIN protein. "seafood" = fish or shellfish. "beef:steak" = a sub-type of a main protein
     diet    [..]  "vegetarian" and/or "vegan" (the table's labels; held and withheld recipes never match)
     exclude [..]  each one removes recipes that have it in ANY role (main, minor, flavour only, or named in title/steps);
                   a protein name, "seafood", "eggs", "dairy", "honey"
     time    n     n minutes or less
     cu [..] cuisine, any of them.  method [..] / occ [..] tags, any of them.  chips [..] tags, all of them.
     fav true, nu true, pantry "ready"|"near"     (same meaning as the app's existing filters; answered by the host)

   Different fields narrow (AND). Values inside one field widen (OR), except chips (all) and exclude (each subtracts).

   Result of apply(list, choices): { list, held, unchecked, ignored }
     list      matching recipes, each id once, in the order given
     held      recipes whose dish type is still held for review and that match every OTHER choice. Never listed under a role
               or attribute; the interface can offer them as "not sorted by dish type yet". Empty unless roles/bk/stew is chosen.
     unchecked the user's own recipes (not in the tables) that match everything that can be known about them, when a diet
               or exclude choice is active. Their ingredients were never classified, so nothing is claimed about them.
     ignored   choice values the engine does not know (for example a value saved by an older version). They are skipped. */
(function (root) {
  "use strict";
  var ROLES = ["main", "side", "appetizer", "soup", "salad", "dessert", "bread", "snack", "drink", "condiment", "component"];
  var ROLE_NAMES = { main: "Main", side: "Side", appetizer: "Appetizer", soup: "Soup", salad: "Salad", dessert: "Dessert", bread: "Bread", snack: "Snack", drink: "Drink", condiment: "Sauces & dips", component: "Basics" };
  var PROTEINS = ["chicken", "turkey", "duck & other poultry", "beef", "pork", "lamb & goat", "game & other meat", "fish", "shellfish", "unspecified meat", "other animal product"];
  var SEAFOOD = ["fish", "shellfish"];
  var DIETS = ["vegetarian", "vegan"];
  var MARKS = { eggs: "e", dairy: "d", honey: "h" };
  /* The user's own recipes: the "Type" they chose when adding the recipe decides the role. No second question is asked. */
  var OWN_ROLES = { soup: ["soup"], comfort: ["main"], light: ["main"], lunch: ["main"], quick: ["main"], prep: ["main"], breakfast: ["main"], treats: ["dessert", "snack"] };
  /* ...and the app's existing main-ingredient guess is all that is known about their protein. */
  var OWN_MAIN = { chicken: "chicken", steak: "beef", beef: "beef", pork: "pork", lamb: "lamb & goat", seafood: "seafood" };

  function arr(v) { return v == null || v === "" || v === false ? [] : Array.isArray(v) ? v.slice() : [v]; }
  function has(a, x) { return a.indexOf(x) !== -1; }

  function create(tables, host) {
    var P = (tables && tables.protein) || {}, D = (tables && tables.dish) || {};
    host = host || {};
    var hasTag = host.hasTag || function (r, k) { return has(r.tags || [], k); };
    var isFav = host.isFav || function () { return false; };
    var pantry = host.pantry || function () { return { tier: "", buy: 0 }; };

    /* What is known about one recipe. kind: "table" (both tables have it), "own" (added by the user), "none". */
    function facts(r) {
      var p = P[r.id], d = D[r.id];
      if (!r.mine && p && d) {
        var any = [].concat(p.m || [], p.n || [], p.f || [], p.fg || []);
        var held = !!d.rev;
        return { kind: "table", held: held, roles: held ? [] : [d.p].concat(d.a || []), primary: held ? "" : d.p, bk: !held && !!d.bk, stew: !held && !!d.stew,
          main: p.m || [], any: any, sub: p.s || {}, e: !!p.e, d: !!p.d, h: !!p.h,
          veg: !!p.veg && !p.flag, vegan: !!p.vegan && !p.flag && !p.vq };
      }
      if (r.mine) {
        var roles = OWN_ROLES[r.c] || ["main"], main = [];
        (r.mn || []).forEach(function (m) { if (OWN_MAIN[m] && !has(main, OWN_MAIN[m])) main.push(OWN_MAIN[m]); });
        return { kind: "own", held: false, roles: roles, primary: roles[0], bk: r.c === "breakfast", stew: false, main: main, any: main, sub: {}, veg: false, vegan: false };
      }
      return { kind: "none", held: true, roles: [], primary: "", bk: false, stew: false, main: [], any: [], sub: {}, veg: false, vegan: false };
    }

    function tidy(sel) {
      sel = sel || {}; var ignored = [];
      function keep(field, ok) { return arr(sel[field]).filter(function (v) { if (ok(v)) return true; ignored.push(field + ":" + v); return false; }); }
      var isProt = function (v) { return has(PROTEINS, v) || v === "seafood"; };
      return {
        roles: keep("roles", function (v) { return has(ROLES, v); }),
        bk: !!sel.bk, stew: !!sel.stew,
        protein: keep("protein", function (v) { v = String(v); var i = v.indexOf(":"); return i < 0 ? isProt(v) : has(PROTEINS, v.slice(0, i)) && v.length > i + 1; }),
        diet: keep("diet", function (v) { return has(DIETS, v); }),
        exclude: keep("exclude", function (v) { return isProt(v) || !!MARKS[v]; }),
        time: +sel.time > 0 ? +sel.time : 0,
        cu: arr(sel.cu), method: arr(sel.method), occ: arr(sel.occ), chips: arr(sel.chips),
        fav: !!sel.fav, nu: !!sel.nu, pantry: sel.pantry === "ready" || sel.pantry === "near" ? sel.pantry : "",
        ignored: ignored
      };
    }

    function mainHas(f, token) {
      if (token === "seafood") return f.kind === "own" ? has(f.main, "seafood") : SEAFOOD.some(function (x) { return has(f.main, x); });
      var i = token.indexOf(":");
      if (i < 0) return has(f.main, token);
      var g = token.slice(0, i); return has(f.main, g) && has(f.sub[g] || [], token.slice(i + 1));
    }
    function anyHas(f, token) {
      if (MARKS[token]) return !!f[MARKS[token]];
      if (token === "seafood") return SEAFOOD.some(function (x) { return has(f.any, x); });
      return has(f.any, token);
    }

    /* The filters the app already has. `except` leaves one out (the app uses that to count what a choice would give). */
    function passesExisting(r, s, except) {
      var i;
      if (except !== "chips") for (i = 0; i < s.chips.length; i++) if (!hasTag(r, s.chips[i])) return false;
      if (s.cu.length && except !== "cu" && !has(s.cu, r.cu || "")) return false;
      if (s.method.length && except !== "method" && !s.method.some(function (k) { return hasTag(r, k); })) return false;
      if (s.occ.length && except !== "occ" && !s.occ.some(function (k) { return hasTag(r, k); })) return false;
      if (s.time && except !== "time" && !(r.t && r.t <= s.time)) return false;
      if (s.fav && except !== "fav" && !isFav(r.id)) return false;
      if (s.nu && !r.isNew) return false;
      if (s.pantry && except !== "pantry") { var p = pantry(r); if (s.pantry === "ready" && p.tier === "almost") return false; if (s.pantry === "near" && p.buy > 2) return false; }
      return true;
    }

    /* "match" | "held" | "unchecked" | "" */
    function verdict(r, s, except) {
      if (!passesExisting(r, s, except)) return "";
      var f = facts(r), unchecked = false;
      if (s.protein.length && except !== "protein" && !s.protein.some(function (t) { return mainHas(f, t); })) return "";
      var diet = except === "diet" ? [] : s.diet, excl = except === "exclude" ? [] : s.exclude;
      if (diet.length || excl.length) {
        if (f.kind !== "table") unchecked = true;
        else {
          if (diet.length && !diet.some(function (v) { return v === "vegan" ? f.vegan : f.veg; })) return "";
          if (excl.some(function (t) { return anyHas(f, t); })) return "";
        }
      }
      var roles = except === "roles" ? [] : s.roles, bk = s.bk && except !== "bk", stew = s.stew && except !== "stew";
      if (roles.length || bk || stew) {
        if (f.held) return f.kind === "table" && !unchecked ? "held" : "";
        if (roles.length && !roles.some(function (x) { return has(f.roles, x); })) return "";
        if (bk && !f.bk) return "";
        if (stew && !f.stew) return "";
      }
      return unchecked ? "unchecked" : "match";
    }

    function apply(list, sel, opts) {
      var s = tidy(sel), except = opts && opts.except, seen = {}, out = { list: [], held: [], unchecked: [], ignored: s.ignored };
      for (var i = 0; i < list.length; i++) {
        var r = list[i]; if (!r || seen[r.id]) continue; seen[r.id] = 1;
        var v = verdict(r, s, except);
        if (v === "match") out.list.push(r); else if (v === "held") out.held.push(r); else if (v === "unchecked") out.unchecked.push(r);
      }
      if (opts && opts.primaryFirst && s.roles.length) {
        var first = [], second = [];
        out.list.forEach(function (r) { (has(s.roles, facts(r).primary) ? first : second).push(r); });
        out.list = first.concat(second);
      }
      return out;
    }

    /* What a recipe card may say about dish type. A held recipe says nothing. */
    function roleLabels(r) { return facts(r).roles.map(function (x) { return ROLE_NAMES[x]; }); }

    return { apply: apply, matches: function (r, sel) { return verdict(r, tidy(sel)) === "match"; }, facts: facts, roleLabels: roleLabels, tidy: tidy };
  }

  var api = { version: 1, create: create, ROLES: ROLES, ROLE_NAMES: ROLE_NAMES, PROTEINS: PROTEINS, DIETS: DIETS, EXCLUDE_MARKS: Object.keys(MARKS), OWN_ROLES: OWN_ROLES, OWN_MAIN: OWN_MAIN };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.RFILTER = api;
})(typeof window !== "undefined" ? window : this);
