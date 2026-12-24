/* Rose's EATS filter engine (Stage 3b; own-recipe reading added in Stage 3c; gluten, dairy, eggs and nuts with "may contain" added later). The Recipes tab uses it through rfilters.js.
   It answers one question: given a list of recipes and a set of choices, which recipes match?
   It reads the two classification tables (classes.js = proteins and diet, dishes.js = dish type) and never changes a recipe.

   Choices (every field optional):
     roles   [..]  dish roles, any of them (primary or a listed second role)        main side appetizer soup salad dessert bread snack drink condiment component
     bk      true  breakfast attribute            stew  true  stew-or-curry attribute
     protein [..]  any of them as a MAIN protein. "seafood" = fish or shellfish. "beef:steak" = a sub-type of a main protein
     diet    [..]  "vegetarian" and/or "vegan" (the table's labels; held and withheld recipes never match)
     exclude [..]  each one removes recipes that have it in ANY role (main, minor, flavour only, or named in title/steps);
                   a protein name, "seafood", "eggs", "dairy", "gluten", "nuts", "honey".
                   Eggs, dairy, gluten and nuts have three answers (diet.py): contains = removed; may contain = not listed, returned
                   as unchecked; not named = listed. "Not named" is never an allergy check.
     time    n     n minutes or less
     cu [..] cuisine, any of them.  method [..] / occ [..] tags, any of them.  chips [..] tags, all of them.
     fav true, nu true, pantry "ready"|"near"     (same meaning as the app's existing filters; answered by the host)

   Different fields narrow (AND). Values inside one field widen (OR), except chips (all) and exclude (each subtracts).

   Result of apply(list, choices): { list, held, unchecked, ignored }
     list      matching recipes, each id once, in the order given
     held      recipes whose dish type is still held for review and that match every OTHER choice. Never listed under a role
               or attribute; the interface can offer them as "not sorted by dish type yet". Empty unless roles/bk/stew is chosen.
     unchecked recipes that may contain eggs, dairy, gluten or nuts when that is left out, and
               the user's own recipes for which a protein, diet or exclude choice cannot be settled from their ingredients,
               when they match everything else (or their dish type is held as well). Own recipes are not in the tables; the host reads their ingredient lines
               with the same rules (own.js). Settled: listed or left out like any other recipe. Not settled: never listed,
               returned here so the interface can show them apart as "not yet checked". Nothing is assumed. Not settled means:
                 any of the three  no ingredient lines, or the rules cannot run in this browser
                 protein           the title or steps name it but no ingredient line has it
                 diet              the recipe would be held for review (any reason) and no animal product was read
                 exclude           an ingredient could not be identified (a line with no name, a stock with no source)
     ignored   choice values the engine does not know (for example a value saved by an older version). They are skipped. */
(function (root) {
  "use strict";
  var ROLES = ["main", "side", "appetizer", "soup", "salad", "dessert", "bread", "snack", "drink", "condiment", "component"];
  var ROLE_NAMES = { main: "Main", side: "Side", appetizer: "Appetizer", soup: "Soup", salad: "Salad", dessert: "Dessert", bread: "Bread", snack: "Snack", drink: "Drink", condiment: "Sauces & dips", component: "Basics" };
  var PROTEINS = ["chicken", "turkey", "duck & other poultry", "beef", "pork", "lamb & goat", "game & other meat", "fish", "shellfish", "unspecified meat", "other animal product"];
  var SEAFOOD = ["fish", "shellfish"];
  var DIETS = ["vegetarian", "vegan"];
  var MARKS = { honey: "h" };
  /* digits of a recipe's class code (classes.js "a", own rows "a"): 0 not named, 1 may contain, 2 contains */
  var LEVELS = { gluten: 27, dairy: 9, eggs: 3, nuts: 1 };
  function levels(ch) { var o = {}, v = ch ? (ch === "~" ? 92 : ch.charCodeAt(0)) - 40 : -1; for (var k in LEVELS) o[k] = v < 0 || v > 80 ? 1 : Math.floor(v / LEVELS[k]) % 3; return o; }
  /* The user's own recipes: the "Type" they chose when adding the recipe decides the role. No second question is asked. */
  var OWN_ROLES = { soup: ["soup"], comfort: ["main"], light: ["main"], lunch: ["main"], quick: ["main"], prep: ["main"], breakfast: ["main"], treats: ["dessert", "snack"] };

  function arr(v) { return v == null || v === "" || v === false ? [] : Array.isArray(v) ? v.slice() : [v]; }
  function has(a, x) { return a.indexOf(x) !== -1; }

  function create(tables, host) {
    var P = (tables && tables.protein) || {}, D = (tables && tables.dish) || {};
    host = host || {};
    /* tables.codes: one character per recipe of the protein table, in ascending id order */
    var CODE = {}; if (tables && tables.codes) { var ids = Object.keys(P).map(Number).sort(function (a, b) { return a - b; }); if (ids.length === tables.codes.length) ids.forEach(function (id, i) { CODE[id] = tables.codes.charAt(i); }); }
    var hasTag = host.hasTag || function (r, k) { return has(r.tags || [], k); };
    var isFav = host.isFav || function () { return false; };
    var pantry = host.pantry || function () { return { tier: "", buy: 0 }; };
    /* host.ownRow(recipe) -> a row shaped like a classes.js row, read from the recipe's own ingredient lines, or null */
    /* may(recipe, meat or fish): the words of the recipe leave it open (an unnamed stock, "or chicken broth", an unnamed meat). contains.js answers. */
    var may = host.may || function () { return false; };
    var ownRow = host.ownRow || function () { return null; };

    /* What is known about one recipe. kind: "table" (both tables have it), "own" (added by the user), "none". */
    var FC = {};   /* the tables never change while the app runs, so a library recipe's facts are worked out once */
    function facts(r) {
      var p = P[r.id], d = D[r.id];
      if (!r.mine && p && d) {
        if (FC[r.id]) return FC[r.id];
        var any = [].concat(p.m || [], p.n || [], p.f || [], p.fg || []);
        var held = !!d.rev;
        return FC[r.id] = { kind: "table", held: held, roles: held ? [] : [d.p].concat(d.a || []), primary: held ? "" : d.p, bk: !held && !!d.bk, stew: !held && !!d.stew,
          main: p.m || [], any: any, sub: p.s || {}, e: !!p.e, d: !!p.d, h: !!p.h, lv: levels(CODE[r.id]),
          veg: !!p.veg && !p.flag, vegan: !!p.vegan && !p.flag && !p.vq };
      }
      if (r.mine) {
        var roles = OWN_ROLES[r.c] || ["main"], o = ownRow(r) || null, flesh = o ? [].concat(o.m || [], o.n || [], o.f || []) : [];
        /* checked: the ingredient lines were read. unk: one of them could not be identified (no name on the line, or a stock
           with no source). named: proteins the title or steps name that no ingredient line has. */
        return { kind: "own", held: false, roles: roles, primary: roles[0], bk: r.c === "breakfast", stew: false, checked: !!o, unk: !!(o && o.u), named: o ? o.fg || [] : [],
          main: o ? o.m || [] : [], any: o ? flesh.concat(o.fg || []) : [], sub: o ? o.s || {} : {}, e: !!(o && o.e), d: !!(o && o.d), h: !!(o && o.h), lv: levels(o && o.a),
          animal: flesh.length > 0, veg: !!(o && o.veg && !o.flag), vegan: !!(o && o.vegan && !o.flag && !(o.vq && o.vq.length)) };
      }
      return { kind: "none", held: true, roles: [], primary: "", bk: false, stew: false, main: [], any: [], sub: {}, lv: levels(""), veg: false, vegan: false };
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
        exclude: keep("exclude", function (v) { return isProt(v) || !!MARKS[v] || !!LEVELS[v]; }),
        time: +sel.time > 0 ? +sel.time : 0,
        cu: arr(sel.cu), method: arr(sel.method), occ: arr(sel.occ), chips: arr(sel.chips),
        fav: !!sel.fav, nu: !!sel.nu, pantry: sel.pantry === "ready" || sel.pantry === "near" ? sel.pantry : "",
        ignored: ignored
      };
    }

    function mainHas(f, token) {
      if (token === "seafood") return SEAFOOD.some(function (x) { return has(f.main, x); });
      var i = token.indexOf(":");
      if (i < 0) return has(f.main, token);
      var g = token.slice(0, i); return has(f.main, g) && has(f.sub[g] || [], token.slice(i + 1));
    }
    function anyHas(f, token) {
      if (LEVELS[token]) return f.lv[token] === 2;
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
      if (s.time && except !== "time" && !(host && host.timeOk ? host.timeOk(r, s.time) : r.t && r.t <= s.time)) return false;
      if (s.fav && except !== "fav" && !isFav(r.id)) return false;
      if (s.nu && !r.isNew) return false;
      if (s.pantry && except !== "pantry") { var p = pantry(r); if (s.pantry === "ready" && p.tier !== "ready" && p.tier !== "subs") return false; if (s.pantry === "near" && p.buy > 2) return false; }
      return true;
    }

    /* An own recipe whose title or steps name this protein although no ingredient line has it: it may well be the main. */
    function namedHas(f, token) {
      var g = String(token).split(":")[0];
      return g === "seafood" ? SEAFOOD.some(function (x) { return has(f.named, x); }) : has(f.named, g);
    }
    /* An own recipe and one diet: 1 it is, -1 it is not (an animal product was read), 0 cannot be settled. */
    function ownDiet(f, v) {
      if (!f.checked) return 0;
      if (v === "vegan") return f.vegan ? 1 : (f.animal || f.e || f.d || f.h) ? -1 : 0;
      return f.veg ? 1 : f.animal ? -1 : 0;
    }
    /* "match" | "held" | "unchecked" | "" */
    function verdict(r, s, except) {
      if (!passesExisting(r, s, except)) return "";
      var f = facts(r), unchecked = false, own = f.kind === "own";
      if (s.protein.length && except !== "protein" && !s.protein.some(function (t) { return mainHas(f, t); })) {
        if (own && (!f.checked || s.protein.some(function (t) { return namedHas(f, t); }))) unchecked = true; else return "";
      }
      var diet = except === "diet" ? [] : s.diet, excl = except === "exclude" ? [] : s.exclude;
      if (diet.length || excl.length) {
        if (own) {
          if (diet.length) { var best = Math.max.apply(null, diet.map(function (v) { return ownDiet(f, v); })); if (best < 0) return ""; if (!best) unchecked = true; }
          if (excl.length) { if (excl.some(function (t) { return anyHas(f, t); })) return ""; if (!f.checked || f.unk) unchecked = true; }
        }
        else if (f.kind !== "table") unchecked = true;
        else {
          if (diet.length && !diet.some(function (v) { return v === "vegan" ? f.vegan : f.veg; })) return "";
          if (excl.some(function (t) { return anyHas(f, t); })) return "";
        }
        if (excl.some(function (t) { return f.lv[t] === 1 || (!LEVELS[t] && !MARKS[t] && may(r, t)); })) unchecked = true;      /* may contain it */
      }
      var roles = except === "roles" ? [] : s.roles, bk = s.bk && except !== "bk", stew = s.stew && except !== "stew";
      if (roles.length || bk || stew) {
        if (f.held) return f.kind !== "table" ? "" : unchecked ? "unchecked" : "held";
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

    return { apply: apply, matches: function (r, sel) { return verdict(r, tidy(sel)) === "match"; }, facts: facts, roleLabels: roleLabels, tidy: tidy,
      /* for counting what one more choice would give: is this a MAIN protein of the recipe ("chicken", "seafood", "beef:steak") */
      mainHas: function (r, token) { return mainHas(facts(r), String(token)); },
      /* gluten, dairy, eggs or nuts in one recipe: 0 not named, 1 may contain or not known, 2 contains */
      level: function (r, token) { var v = facts(r).lv[token]; return v == null ? 1 : v; } };
  }

  var api = { version: 3, create: create, ROLES: ROLES, ROLE_NAMES: ROLE_NAMES, PROTEINS: PROTEINS, DIETS: DIETS, EXCLUDE_MARKS: Object.keys(LEVELS).concat(Object.keys(MARKS)), OWN_ROLES: OWN_ROLES };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.RFILTER = api;
})(typeof window !== "undefined" ? window : this);
