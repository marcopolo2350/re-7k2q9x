/* v5.26.0: meals and taste. Breakfast, Lunch, Dinner, Snacks and Desserts, and Sweet or Savory, for every recipe in the library.
   The recipe sources do not say which meal a dish belongs to, so this is worked out on the phone from the dish itself: its course
   and type (the same classification the Recipes tab already uses), its name and its total time. A dish can fit more than one meal
   (a hearty soup suits lunch and dinner). Nothing is saved or changed in the recipes. Used by the Recipes tab and Favorites. */
"use strict";
const MEALX = (function () {
  const MEALS = [["breakfast", "Breakfast", "الفطور"], ["lunch", "Lunch", "الغداء"], ["dinner", "Dinner", "العشاء"], ["snack", "Snacks", "وجبات خفيفة"], ["dessert", "Desserts", "الحلويات"]];
  const TASTES = [["sweet", "Sweet", "حلو"], ["savory", "Savory", "مالح"]];
  const SWEET_TYPES = ["cookies", "cakes", "cupcakes", "pies", "brownies", "cheesecakes", "pastries", "puddings", "frozen", "nobake", "candy", "fruitdess", "tradsweets", "friedsweets", "chocolate"];
  const SWEET_BF = ["pancakes", "waffles", "frenchtoast", "bpastry"], BF_TYPES = ["eggs", "pancakes", "waffles", "bsand", "oats", "bpastry", "frenchtoast"];
  const LUNCH = ["salads", "soups", "sandwiches", "burgers", "tacos", "pizza", "pasta", "rice", "dumplings", "streetfood", "nocook", "stirfry", "stirfried", "bsand"];
  const DINNER = ["mains", "stews", "casseroles", "curries", "chili", "skewers", "braised", "slowcooker", "pressure", "pasta", "rice", "stirfry", "stirfried", "pizza", "tacos", "soups", "roasted", "grilled", "burgers", "sides"];
  const SNACK_SWEET = ["cookies", "brownies", "candy", "nobake", "pastries", "frozen", "friedsweets", "chocolate", "tradsweets"];
  const cache = new Map();
  function of(r) {
    const c = cache.get(r.id); if (c && c.n === r.n) return c;
    const T = new Set(tagsOf(r)), has = a => a.some(k => T.has(k));
    const drink = T.has("drinks"), dessert = T.has("desserts");
    const sweet = !drink && (dessert || (T.has("breakfast") && has(SWEET_BF)));
    const out = { n: r.n, m: new Set(), t: "" };
    if (drink) { cache.set(r.id, out); return out; }
    out.t = sweet ? "sweet" : "savory";
    if (T.has("breakfast") || has(BF_TYPES)) out.m.add("breakfast");
    if (dessert) out.m.add("dessert");
    if (T.has("snacks") || T.has("appetizers") || (dessert && has(SNACK_SWEET) && (r.t || 0) <= 40)) out.m.add("snack");
    if (!dessert && !sweet) {
      const bfOnly = out.m.has("breakfast") && !T.has("mains") && !has(LUNCH);
      if (!bfOnly && (has(LUNCH) || ((T.has("mains") || T.has("sides")) && (r.t || 99) <= 40))) out.m.add("lunch");
      if (!bfOnly && !(T.has("salads") && !T.has("mains")) && (has(DINNER) || (T.has("mains")) )) out.m.add("dinner");
      if (!bfOnly && !out.m.size && !T.has("sauces") && (r.t || 0) >= 25) out.m.add("dinner");
    }
    /* what is left: dips are snacks, real sauces and condiments belong to no meal, and breads and mislabeled side dishes go with lunch and dinner */
    if (!out.m.size) {
      const nm = r.n.toLowerCase();
      if (/\b(dip|hummus|guacamole|muhammara|tzatziki|baba ghan|spread|queso|salsa)\b/.test(nm)) out.m.add("snack");
      else if (!/\b(sauce|dressing|marinade|chutney|relish|jam|syrup|gravy|vinaigrette|aioli|glaze|rub|paste|seasoning|mayo|mayonnaise|ketchup|pickle|pickled|brine|stock|broth|vinegar|coulis|compote|curd|spice mix|masala powder)\b/.test(nm) || T.has("mains")) { out.m.add("lunch"); out.m.add("dinner"); }
    }
    cache.set(r.id, out); return out;
  }
  const ok = (r, meal, taste) => { if (!meal && !taste) return true; const o = of(r); return (!meal || o.m.has(meal)) && (!taste || o.t === taste); };
  return { MEALS, TASTES, of, ok };
})();
