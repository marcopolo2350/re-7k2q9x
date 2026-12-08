/* Rose's EATS recipe consistency audit. Runs inside the app page (needs RECIPES, QRX, numOf, UB, stepIngs).
   window.RECIPE_AUDIT(recipes) -> [{id,n,src,flags:[{t,sev,d}]}]
   sev: "conflict" = contradicts itself; "review" = likely problem, needs a human/culinary look; "info" = worth knowing. */
(function () {
  const UNIT = { cup: "cup", cups: "cup", tablespoon: "tbsp", tablespoons: "tbsp", tbsp: "tbsp", tbsps: "tbsp", teaspoon: "tsp", teaspoons: "tsp", tsp: "tsp", tsps: "tsp",
    ounce: "oz", ounces: "oz", oz: "oz", pound: "lb", pounds: "lb", lb: "lb", lbs: "lb", gram: "g", grams: "g", g: "g", kg: "kg", kilogram: "kg", kilograms: "kg",
    ml: "ml", milliliter: "ml", milliliters: "ml", millilitre: "ml", millilitres: "ml", liter: "l", liters: "l", litre: "l", litres: "l", l: "l",
    clove: "clove", cloves: "clove", can: "can", cans: "can", stick: "stick", sticks: "stick", egg: "egg", eggs: "egg" };
  // base: volume in tsp, mass in g
  const BASE = { tsp: ["v", 1], tbsp: ["v", 3], cup: ["v", 48], ml: ["v", 1 / 4.929], l: ["v", 1000 / 4.929], oz: ["w", 28.35], lb: ["w", 453.6], g: ["w", 1], kg: ["w", 1000] };
  const norm = s => String(s || "").toLowerCase().replace(/\(.*?\)/g, " ").replace(/[^a-zà-ÿ ]/g, " ").replace(/\s+/g, " ").trim();
  const sing = w => w.replace(/(ies)$/, "y").replace(/(oes|ches|shes)$/, m => m.slice(0, -2)).replace(/([^s])s$/, "$1");
  const head = it => { const w = norm(it).split(" ").filter(x => x.length > 2 && !/^(fresh|dried|ground|large|small|medium|chopped|minced|sliced|diced|whole|plain|white|unsalted|salted|extra|virgin|fine|finely|softened|melted|cold|warm|hot|optional|about|cup|cups)$/.test(x)); return sing(w[w.length - 1] || ""); };
  const qty = (q, u) => { u = UNIT[u] || u; if (q == null) return null; if (u === "stick") return ["v", q * 24]; const b = BASE[u]; return b ? [b[0], q * b[1]] : [u || "count", q]; };
  const CORE = ["butter", "sugar", "flour", "egg", "eggs", "milk", "cream", "garlic", "onion", "lemon", "lime", "honey", "vinegar", "yogurt", "cheese", "parmesan", "rice", "potato", "tomato", "carrot", "chicken", "beef", "pork", "lamb", "shrimp", "salmon", "mushroom", "spinach", "ginger", "cinnamon", "cumin", "paprika", "oregano", "basil", "parsley", "cilantro", "thyme", "rosemary", "nutmeg", "vanilla", "chocolate", "cocoa", "yeast", "almond", "walnut", "pecan", "raisin", "coconut", "mustard", "mayonnaise", "ketchup", "wine", "beer", "broth", "stock", "cornstarch", "breadcrumb", "pasta", "noodle", "bacon", "sausage", "ham", "celery", "cabbage", "zucchini", "eggplant", "pepper flakes", "soy sauce", "sesame"];
  const GEN = /^(fresh|dried|ground|large|small|medium|chopped|minced|sliced|diced|whole|plain|white|unsalted|salted|extra|virgin|fine|finely|softened|melted|cold|warm|hot|optional|cups?|all|purpose|granulated|lukewarm|boiling|tap|kosher|table|sea|vegetable|cooking|neutral|olive|very|kind|with|into|your|about|pieces?|good|quality|ratio|the|and|for|or)$/;
  const SYN = { cheese: "cheddar|mozzarella|gruy|parmesan|parmigiano|pecorino|feta|ricotta|emmental|gouda|quark|paneer|halloumi|mascarpone|brie|camembert|asiago|provolone|manchego|jack|swiss|kashkaval|labneh|curd|cotija|queso", cream: "cr[eè]me|half-and-half|half and half|whipping|heavy", sugar: "honey|syrup|jaggery|sweetener|piloncillo|panela", flour: "maida|atta|semolina|meal|starch|masa|besan", broth: "stock|bouillon|water|dashi", stock: "broth|bouillon|water|dashi", onion: "shallot|scallion|leek", chicken: "poultry|hen|thigh|breast|drumstick|wing", beef: "steak|chuck|brisket|sirloin|mince|veal", pork: "bacon|ham|sausage|loin|shoulder|belly|chop", wine: "sherry|vermouth|marsala|port|sake|mirin|shaoxing", noodle: "pasta|spaghetti|vermicelli|ramen|udon|soba", pasta: "noodle|spaghetti|penne|macaroni|fettuccine|linguine|lasagn|orzo|rigatoni|fusilli|tagliatelle", mushroom: "porcini|shiitake|chanterelle|champignon", egg: "yolk", eggs: "yolk", tomato: "passata|ketchup|salsa|marinara", chocolate: "cocoa|cacao", cocoa: "chocolate|cacao", breadcrumb: "panko|crumb", rice: "arborio|basmati|jasmine", lemon: "citrus" };
  const ACT = /\b(add|adding|stir in|stirring in|mix in|sprinkle|pour in|combine|whisk in|beat in|fold in|toss with|season with|coat with|brush with|melt|dissolve|knead in|and the|with the|then the)\s+(?:\S+\s+){0,3}$/;
  const SAFE = /internal temperature|\b1[46]5\s*°|\b160\s*°|cooked through|no longer pink|juices run clear|until (?:done|cooked|opaque|firm|the chicken|the meat|the pork)|fully cooked|cook through|opaque/;
  const COLL = /\b(all|remaining|other|dry|wet|rest of the|everything|spices|seasonings|the ingredients|the mixture|marinade|dressing|sauce ingredients|filling ingredients)\b/;
  function audit(r) {
    const F = [], add = (t, sev, d) => F.push({ t, sev, d });
    const steps = (r.st || []).map(String), all = steps.join(" "), low = all.toLowerCase();
    const ings = (r.i || []).map((g, j) => ({ g, j, h: head(g.item), n: norm(g.item) }));
    // completeness
    const words = all.split(/\s+/).filter(Boolean).length;
    if (!steps.length) add("no-directions", "conflict", "No directions at all");
    else if (words < 15) add("thin-directions", "review", `Only ${words} words of directions`);
    if (!ings.length) add("no-ingredients", "conflict", "No ingredients");
    // ingredient totals by head noun
    const tot = {};
    ings.forEach(x => { const v = qty(x.g.q, x.g.u); if (!x.h) return; (tot[x.h] = tot[x.h] || []).push({ v, x }); });
    // quantities written in the directions
    const used = {};
    steps.forEach((s, k) => {
      const re = new RegExp(QRX.source, "gi"); let m;
      while ((m = re.exec(s))) {
        const a = numOf(m[1]); const hi = m[3] ? numOf(m[3]) : a; const u = UNIT[m[5].toLowerCase().replace(/^(?:extra[- ]large|large|medium|small|jumbo|beaten|whole|more|additional|extra|heaping|heaped|level|rounded|scant|big)\s+/, "")];
        const after = norm(s.slice(m.index + m[0].length).split(/[,;.:]|\band\b|\bthen\b|\bplus\b/)[0]).split(" ").slice(0, 5).map(sing);
        if (/^(of)$/.test(after[0])) after.shift();
        let hit = null;
        if (u === "egg") hit = "egg"; else if (u === "clove") hit = "garlic";
        else for (const w of after) if (tot[w]) { hit = w; break; }
        if (!hit || !tot[hit]) continue;
        const sv = qty(hi, u); const list = tot[hit].filter(e => e.v && sv && e.v[0] === sv[0]);
        const bef = s.slice(Math.max(0, m.index - 30), m.index).toLowerCase();
        const part = /remaining|another|additional|more|extra|reserved|rest of|half of|of the/.test(bef);
        if (!list.length) { if (tot[hit].some(e => e.v && sv && e.v[0] !== sv[0] && !(e.v[0] === "count" || sv[0] === "count"))) add("unit-mismatch", "review", `Step ${k + 1}: "${m[0]} ${hit}" but the list gives ${tot[hit].map(e => (e.x.g.q ?? "") + " " + (e.x.g.u || "") + " " + e.x.g.item).join(" + ")}`); continue; }
        const T = list.reduce((a, e) => a + e.v[1], 0);
        (used[hit] = used[hit] || { T, u: sv[0], sum: 0, parts: [] }); used[hit].sum += sv[1]; used[hit].parts.push(`step ${k + 1}: ${m[0]}`);
        const lowv = qty(a, u)[1]; const spec = list.every(e => e.x.n.split(" ").some(w => w.length > 2 && sing(w) !== hit && !after.includes(sing(w)) && !GEN.test(w)));
        if (lowv > T * 1.08 + 1e-9 && !part && spec) add("qty-ambiguous", "review", `Step ${k + 1} says "${m[0]} ${hit}"; the list has ${list.map(e => (e.x.g.q ?? "") + " " + (e.x.g.u || "") + " " + e.x.g.item).join(" + ")} (may be a different ingredient)`);
        else if (lowv > T * 1.08 + 1e-9 && !part) add("qty-conflict", "conflict", `Step ${k + 1} says "${m[0]} ${hit}" but the ingredient list has ${list.map(e => (e.x.g.q ?? "") + " " + (e.x.g.u || "") + " " + e.x.g.item).join(" + ")}`);
      }
    });
    for (const [h, u] of Object.entries(used)) if (u.parts.length > 1 && u.sum > u.T * 1.15 && !F.some(f => f.t === "qty-conflict" && f.d.includes(" " + h))) add("over-allocated", "review", `Directions use more ${h} in total (${u.parts.join(", ")}) than the list provides`);
    // listed but never mentioned
    const cov = new Set(); steps.forEach((s, k) => stepIngs(r, k).forEach(j => cov.add(j)));
    ings.forEach(x => { if (cov.has(x.j)) return; if (/salt|pepper|water|oil|garnish|to serve|serving|optional|ice|cooking spray/.test(x.n)) return; if (x.n.split(" ").filter(w => w.length > 3 && !GEN.test(w)).some(w => new RegExp("\\b" + sing(w).slice(0, Math.max(4, sing(w).length - 1))).test(low))) return; add("unused-ingredient", (x.j < 3 && !COLL.test(low)) ? "review" : "info", `"${x.g.item}" is listed but never mentioned in the directions`); });
    // mentioned but not listed (core ingredients only)
    const listed = ings.map(x => x.n).join(" | ");
    CORE.forEach(c => { const re = new RegExp("\\b" + c + "(e?s)?\\b"); if (!re.test(low)) return; if (re.test(listed)) return;
      if (c === "egg" && /egg wash|eggs?\b/.test(listed)) return; if (c === "stock" && /broth|bouillon|stock/.test(listed)) return; if (c === "broth" && /stock|bouillon/.test(listed)) return;
      if (SYN[c] && new RegExp(SYN[c]).test(listed)) return;
      const mm = low.match(new RegExp("(.{0,40})\\b" + c + "(e?s)?\\b(.{0,15})")); const ctx = mm[0];
      if (!ACT.test(mm[1]) && !/\d\s*(g|kg|ml|cups?|tbsp|tsp|tablespoons?|teaspoons?|oz)?\s*(of\s+)?$/.test(mm[1])) return;
      if (/peanut butter|cocoa butter|butter ?knife|buttermilk|eggplant|egg ?wash|onion powder|garlic powder|cream of tartar|ice cream|creamy|cheesecloth|consistency|if desired|optional|or more|if you like|to taste/.test(ctx)) return;
      if (/(egg|butter|lemon|lime|chicken|beef|cheese|chocolate|cream)[- ]?(like|y)\b|knife|pan|board|dish|mold|sheet|cutter|stick|grater|press|squeezer|zester|substitut|or use|instead|if (you|using)|serve with|accompan|alongside/.test(ctx)) return;
      add("missing-ingredient", "review", `Directions mention ${c} ("…${ctx.trim()}…") but it isn't in the ingredient list`); });
    // duplicates
    const seen = {}; ings.forEach(x => { if (!x.n) return; if (seen[x.n] != null && !/divided|remaining|reserved|half|rest of|for the|separately|syrup|sauce|topping|filling|glaze|dressing|marinade|dough|crust|batter|frosting|icing|crumble/.test(low + " " + x.n)) add("duplicate-ingredient", "review", `"${x.g.item}" appears twice`); seen[x.n] = x.j; });
    // temperatures
    const pairs = [...all.matchAll(/(\d{2,3})\s*°?\s*F\b[^0-9]{0,12}(\d{2,3})\s*°?\s*C\b/g)].concat([...all.matchAll(/(\d{2,3})\s*°?\s*C\b[^0-9]{0,12}(\d{2,3})\s*°?\s*F\b/g)].map(m => [m[0], m[2], m[1]]));
    pairs.forEach(m => { const f = +m[1], c = +m[2]; if (Math.abs((f - 32) * 5 / 9 - c) > 15) add("temp-conversion", "conflict", `"${m[0]}" — ${f}°F is about ${Math.round((f - 32) * 5 / 9)}°C`); });
    const ovenF = [...all.matchAll(/(\d{3})\s*°\s*F|(\d{3}) degrees f/gi)].map(m => +(m[1] || m[2]));
    if (/\b(bake|baking|roast|oven)\b/i.test(all) && !/\d\s*°|degrees|gas mark|broil|grill|toaster|preheated oven|hot oven|moderate oven|\bslow oven/i.test(all) && !/microwave|no-bake|bake sale|stovetop|dutch oven over|oven mitt/i.test(all)) add("no-oven-temp", "review", "Bakes or roasts but no oven temperature is given");
    if (new Set(ovenF.filter(x => x >= 250)).size >= 3) add("many-temps", "info", `Several oven temperatures: ${[...new Set(ovenF)].join(", ")}°F`);
    if (ovenF.some(x => x > 550)) add("odd-temp", "review", `Unusual oven temperature: ${ovenF.filter(x => x > 550).join(", ")}°F`);
    // times
    let mins = 0; for (const m of all.matchAll(/(\d+(?:\.\d+)?)(?:\s*(?:-|–|to)\s*(\d+(?:\.\d+)?))?\s*(minutes?|mins?|hours?|hrs?)\b/gi)) { const v = +(m[2] || m[1]); mins += /^h/i.test(m[3]) ? v * 60 : v; }
    const passive = /overnight|marinate|chill|refrigerat|rest|rise|proof|soak|cool|freeze|set\b/i.test(all);
    if (r.t && mins > r.t * 2 + 20 && !passive) add("time-understated", "review", `Listed total ${r.t} min, but the steps add up to about ${Math.round(mins)} min`);
    if (r.t && mins > 0 && r.t > mins * 6 + 60 && !passive) add("time-overstated", "info", `Listed total ${r.t} min, but the steps mention only about ${Math.round(mins)} min`);
    // ratios per serving
    const s = r.s || 4; let vol = 0, salt = 0; ings.forEach(x => { const v = qty(x.g.q, x.g.u); if (!v) return; if (v[0] === "v") vol += v[1]; if (/^(salt|kosher salt|sea salt|table salt)$/.test(x.n) && v[0] === "v") salt += v[1]; if (x.g.q != null && x.g.q <= 0) add("zero-qty", "conflict", `"${x.g.item}" has quantity ${x.g.q}`); });
    if (vol / 48 / s > 5) add("ratio", "review", `About ${(vol / 48 / s).toFixed(1)} cups of ingredients per serving (serves ${s})`);
    if (salt / s > 3) add("salt-ratio", "review", `About ${(salt / s).toFixed(1)} tsp salt per serving`);
    // food safety
    const meat = ings.find(x => /chicken|turkey|duck|pork|ground beef|minced beef|minced meat|ground meat|mince\b|burger|sausage|ground lamb/.test(x.n));
    if (meat && steps.length && !SAFE.test(low)) add("doneness", "info", `Contains ${meat.g.item} but no doneness cue (internal temperature or "cooked through")`);
    return F;
  }
  window.RECIPE_AUDIT = (recipes) => (recipes || RECIPES).map(r => {
    const src = r.mine ? "own" : r.id < 1000 ? "app-original" : r.id < 10000 ? "app-chef" : r.id < 60000 ? "TheMealDB" : r.id < 210000 ? "Wikibooks Cookbook" : "Kochwiki (German, translated)";
    let flags; try { flags = audit(r); } catch (e) { flags = [{ t: "audit-error", sev: "review", d: String(e) }]; }
    return { id: r.id, n: r.n, src, s: r.s, flags };
  });
  window.RECIPE_AUDIT_ONE = audit;
})();
