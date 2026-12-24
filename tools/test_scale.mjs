/* Scaling test: node tools/test_scale.mjs [--list] [--dump file]
   1. hand-written expected texts (nothing here is computed by the app)
   2. a sweep over every ingredient line, direction and swap of the library at 1/2, 1.5, 2 and 3 servings, judged by a
      checker written separately from scale.js: it reads the numbers of the original and of the scaled text with its own
      reader, decides with its own rules what each number is, and compares each pair
   3. invariants: original servings unchanged, times/temperatures/sizes never change, recipe data never written to
   Loads the app's own scripts (applib.mjs). --list prints every reviewed exception too. */
import fs from "node:fs"; import path from "node:path"; import { loadApp, ROOT } from "./applib.mjs";
const T0 = Date.now(), LIST = process.argv.includes("--list"), DUMP = process.argv.includes("--dump") ? process.argv[process.argv.indexOf("--dump") + 1] : "";
let pass = 0; const fails = [];
const ok = (name, c, info) => { if (c) pass++; else { fails.push(name); console.log("FAIL " + name + (info ? "\n     " + info : "")); } };
const EN = loadApp(), AR = loadApp({ lang: "ar" });
ok("the app's scripts load", !EN.errors.length && !AR.errors.length, EN.errors.concat(AR.errors).join("; "));
const R = EN.ev("RECIPES"), before = JSON.stringify(R), byId = new Map(R.map(r => [r.id, r]));
ok("library has 5,306 recipes", R.length === 5306, String(R.length));
const ingText = EN.ev("ingText"), stepHtml = EN.ev("scaleText"), arIng = AR.ev("(g,f)=>LANG.trAlways(ingText(g,f))"), arStep = AR.ev("scaleText");
const plain = h => String(h).replace(/<[^>]*>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
const step = (t, f, m, r) => plain(stepHtml(t, f, m, r)); /* r: the recipe the direction belongs to, as on the recipe page */

/* ================= 1. hand-written cases ================= */
{
  const b = byId.get(220001).i.find(g => /butter/i.test(g.item)); /* 8 tablespoons (113 g): 1 tbsp of butter is about 14 g */
  for (const [f, tb, lo, hi] of [[.5, 4, 56, 57], [1.5, 12, 169, 170], [2, 16, 226, 226], [3, 24, 339, 339]]) {
    const t = ingText(b, f), a = arIng(b, f), sp = +(/([\d.]+) tablespoons?\b/.exec(t) || [])[1], g = +(/\((\d+) g\)/.exec(t) || [])[1];
    ok(`220001 butter x${f}: spoons`, sp === tb, t); ok(`220001 butter x${f}: grams`, g >= lo && g <= hi, t); ok(`220001 butter x${f}: about 14 g a spoon`, Math.abs(g / sp - 14.1) < .3, t);
    ok(`220001 butter x${f} in Arabic: spoons`, new RegExp(`^${tb} (?:ملاعق كبيرة|ملعقة كبيرة) `).test(a), a); ok(`220001 butter x${f} in Arabic: grams`, a.includes(`(${g} جرام)`), a);
  }
}
const I = (q, u, item, note) => ({ q, u, item, note });
/* [amount, unit, item, note, factor, expected] */
const ING = [
  /* the same quantity written twice */
  [250, "g", "onion", "1/2 lb", 2, "500 g onion, 1 lb"], [250, "g", "onion", "1/2 lb", .5, "125 g onion, ¼ lb"],
  [1, "cup", "milk", "240 ml", 1.5, "1 ½ cups milk, 360 ml"], [2, "cup", "flour", "275 g / 9.7 oz", 2, "4 cups flour, 550 g / 19.4 oz"],
  [30, "ml", "olive oil", "2 tbsp", 3, "90 ml olive oil, 6 tbsp"], [.5, "tsp", "cream of tartar", "2.5 mL", 2, "1 tsp cream of tartar, 5 mL"],
  [1, "lb", "beef mince", "454 g", 2, "2 lb beef mince, 908 g"], [500, "g", "sugar", "about 1 lb 1¾ oz", 2, "1000 g sugar, about 2 lb 3 ½ oz"],
  [null, "8 tablespoons (113 g)", "butter", "", .5, "4 tablespoons (57 g) butter"], [null, "1 cup (240 ml)", "water", "", 2, "2 cups (480 ml) water"],
  /* ranges */
  [null, "1-2 tsp", "chili powder", "", 2, "2–4 tsp chili powder"], [null, "1-2 tsp", "chili powder", "", .5, "½–1 tsp chili powder"],
  [null, "2-3", "carrots", "", 2, "4–6 carrots"], [null, "2-3", "carrots", "", 3, "6–9 carrots"], [null, "1 to 2 tablespoons", "water", "", 3, "3–6 tablespoons water"],
  [null, "600-700 g", "potatoes", "", .5, "300–350 g potatoes"], [null, "3-4 cloves", "garlic", "", 2, "6–8 cloves garlic"],
  /* or */
  [30, "ml", "lemon juice", "or 2 tbsp", 2, "60 ml lemon juice, or 4 tbsp"], [null, "30 ml or 2 tbsp", "oil", "", 2, "60 ml or 4 tbsp oil"],
  [1, "tbsp", "fresh thyme", "or 1 tsp dried", 2, "2 tbsp fresh thyme, or 2 tsp dried"], [2, "", "shallots", "or 1 onion", 2, "4 shallots, or 2 onions"],
  /* a number inside the item or the unit */
  [null, "", "2 large eggs", "", 2, "4 large eggs"], [null, "1 ½ cups", "sugar", "", 2, "3 cups sugar"], [null, "½ cup", "cream", "", .5, "¼ cup cream"],
  /* package sizes stay, the count changes */
  [1, "can (400 g)", "chickpeas", "", 2, "2 cans (400 g) chickpeas"], [2, "(14 oz) cans", "tomatoes", "", 2, "4 (14 oz) cans tomatoes"],
  [1, "package (8 oz)", "cream cheese", "", 3, "3 packages (8 oz) cream cheese"], [1, "can", "sweetened condensed milk", "390 g", 2, "2 cans sweetened condensed milk, 390 g"],
  [2, "can", "black beans", "15 oz each", .5, "1 can black beans, 15 oz each"], [null, "", "1 (15-ounce) can pumpkin", "", 2, "2 (15-ounce) cans pumpkin"],
  /* piece sizes stay */
  [2, "", "chicken breasts", "6 oz each", 2, "4 chicken breasts, 6 oz each"], [4, "", "salmon fillets", "about 150 g each", .5, "2 salmon fillets, about 150 g each"],
  [1, "lb", "beef", "cut into 1-inch cubes", 2, "2 lb beef, cut into 1-inch cubes"], [1, "", "ginger", "2 cm piece", 2, "2 ginger, 2 cm piece"],
  [100, "g", "chocolate", "70% cocoa", 3, "300 g chocolate, 70% cocoa"], [1, "", "vanilla pod", "soaked 10 minutes", 2, "2 vanilla pod, soaked 10 minutes"],
  /* fractions */
  [1 / 3, "cup", "sugar", "", .5, "⅙ cup sugar"], [.25, "cup", "sugar", "", 1.5, "⅜ cup sugar"], [.75, "cup", "sugar", "", .5, "⅜ cup sugar"], [.125, "tsp", "salt", "", .5, "1/16 tsp salt"],
  [.25, "cup", "sugar", "", .5, "2 tbsp sugar"], [.125, "cup", "sugar", "", .5, "1 tbsp sugar"], [1, "tbsp", "oil", "", .5, "½ tbsp oil"], [1 / 3, "cup", "oil", "", 2, "⅔ cup oil"],
  [2 / 3, "cup", "oil", "", .5, "⅓ cup oil"], [2 / 3, "cup", "oil", "", 1.5, "1 cup oil"], [.25, "tsp", "salt", "", .5, "⅛ tsp salt"], [.75, "tsp", "salt", "", .5, "⅜ tsp salt"], [1.25, "cup", "flour", "", .5, "⅝ cup flour"],
  [1.75, "cup", "flour", "", .5, "⅞ cup flour"], [1 / 3, "cup", "rice", "", 1.5, "½ cup rice"], [1.5, "tsp", "salt", "", 1.5, "2 ¼ tsp salt"], [3, "", "eggs", "", .5, "1 ½ eggs"], [1, "", "onion", "", .5, "½ onion"],
  [25, "g", "yeast", "", .5, "13 g yeast"], [1.5, "kg", "clams", "", .5, "0.75 kg clams"], [1, "kg", "lamb", "", 1.5, "1.5 kg lamb"],
  /* nothing to change */
  [null, "", "salt", "to taste", 2, "salt, to taste"], [null, "a pinch", "saffron", "", 3, "a pinch saffron"], [null, "", "parsley", "for garnish, optional", 2, "parsley, for garnish, optional"],
];
/* counted singular/plural of plain items is as published ("2 vanilla pod"): only units and packages change form */
for (const [q, u, item, note, f, want] of ING) { const t = ingText(I(q, u, item, note), f); ok(`"${ingText(I(q, u, item, note), 1)}" x${f}`, t === want, `got  ${t}\n     want ${want}`); }
const STEP = [
  ["Add 2 cups of stock and simmer 10 minutes.", 2, "Add 4 cups of stock and simmer 10 minutes."], ["Stir in 1/3 cup sugar.", .5, "Stir in ⅙ cup sugar."], ["Add 1 1/2 cups broth.", 2, "Add 3 cups broth."],
  ["Scoop 2 tbsp of dough for each cookie.", 2, "Scoop 2 tbsp of dough for each cookie."], ["Butter six 6 ounce ramekins.", 2, "Butter six 6 ounce ramekins."], ["Heat the oven to 350°F (175°C) and bake 25 to 30 minutes.", 3, "Heat the oven to 350°F (175°C) and bake 25 to 30 minutes."],
  ["Roll out to 1/2 inch thick and cut into 3-inch rounds.", 2, "Roll out to 1/2 inch thick and cut into 3-inch rounds."], ["Grease a 9x13 inch pan.", 2, "Grease a 9x13 inch pan."], ["Pour into a 2-quart baking dish.", 2, "Pour into a 2-quart baking dish."],
  ["Melt 2 tablespoons (28 g) butter.", 2, "Melt 4 tablespoons (56 g) butter."], ["Add 1-2 tbsp water.", 2, "Add 2–4 tbsp water."], ["Whisk in the 3 eggs.", 2, "Whisk in the 6 eggs."], ["Add the butter 1 tablespoon at a time.", 2, "Add the butter 1 tablespoon at a time."],
  ["Drop 1/4-cup portions onto the sheet.", 3, "Drop 1/4-cup portions onto the sheet."], ["Divide the dough into 8 balls.", 2, "Divide the dough into 8 balls (original recipe)."], ["Add two tablespoons of oil.", 2, "Add four tablespoons of oil."], ["Season to taste and add a pinch of salt.", 2, "Season to taste and add a pinch of salt."],
  ["Heat a 12-inch skillet over medium heat for 2 minutes.", 2, "Heat a 12-inch skillet over medium heat for 2 minutes."], ["Put 1 tsp of filling in the center of each wrapper.", 2, "Put 1 tsp of filling in the center of each wrapper."], ["Bring 3 quarts of water to a boil.", 2, "Bring 6 quarts of water to a boil."],
];
for (const [t, f, want] of STEP) { const g = step(t, f); ok(`step "${t}" x${f}`, g === want, "got  " + g); }
for (const [t, f, want] of [["1 cup milk + 1 tbsp vinegar", 2, "2 cups milk + 2 tbsp vinegar"], ["1/4 cup oil", .5, "2 tbsp oil"], ["1 can (14 oz) tomatoes", 2, "2 cans (14 oz) tomatoes"]]) { const g = step(t, f, "swap"); ok(`swap "${t}" x${f}`, g === want, "got  " + g); }
/* library lines in both languages: [recipe, ingredient number, factor, English, Arabic] */
const LIB = JSON.parse(fs.readFileSync(path.join(ROOT, "tools", "scale_cases.json"), "utf8"));
for (const [id, k, f, en, ar] of LIB.ing) { const g = byId.get(id).i[k], t = ingText(g, f), a = arIng(AR.ev(`R_(${id})`).i[k], f); ok(`${id} ingredient ${k + 1} x${f}`, t === en, `got  ${t}\n     want ${en}`); ok(`${id} ingredient ${k + 1} x${f}, Arabic`, a === ar, `got  ${a}\n     want ${ar}`); }
for (const [id, k, f, en, ar] of LIB.step) { const s = byId.get(id).st[k - 1], t = step(s, f, "step", byId.get(id)), a = plain(arStep(s, f, "step", AR.ev(`R_(${id})`))); ok(`${id} step ${k} x${f}`, t.includes(en), `got  ${t}\n     want ${en}`); ok(`${id} step ${k} x${f}, Arabic`, a.includes(ar), `got  ${a}\n     want ${ar}`); }
const hand = pass + fails.length;
console.log(`1. hand-written: ${pass} passed, ${fails.length} failed (${ING.length + STEP.length + 3} written lines, ${LIB.ing.length + LIB.step.length} library lines in two languages)`);

/* the grocery list: written by hand from the recipes' own lines, one recipe at the given number of times its servings */
{
  const list = EN.ev(`((id, f, item) => { const b = S.basket, m = S.gmode; S.basket = { [id]: R_(id).s * f }; S.gmode = "selected"; const e = grocery().find(x => x.key === item); S.basket = b; S.gmode = m; return e ? amtText(e) : "(not on the list)"; })`);
  const two = EN.ev(`((a, b, item) => { const k = S.basket, m = S.gmode; S.basket = { [a[0]]: R_(a[0]).s * a[1], [b[0]]: R_(b[0]).s * b[1] }; S.gmode = "selected"; const e = grocery().find(x => x.key === item); S.basket = k; S.gmode = m; return e ? amtText(e) : "(not on the list)"; })`);
  const shop = EN.ev("(g, f) => { const a = shopFor({ s: 4 }, g, f); return a ? a.map(x => qtyText(x.q, x.u)).join(\" + \") : null; }");
  for (const [g, f, want] of [
    [I(null, "8 tablespoons (113 g)", "butter", ""), 2, "16 tbsp"], [I(null, "1-2 tsp", "curry paste", ""), 2, "4 tsp"], [I(null, "", "juice of 1 lemon", ""), 2, "2"],
    [I(1, "can (400 g)", "chickpeas", ""), 3, "3 cans (400 g)"], [I(null, "", "salt", "to taste"), 2, null], [I(null, "", "vinegar", "1-½ cups"), 2, "3 cups"], [I(null, "", "lemon juice", "from 1 lemon"), 2, "2 lemons"]
  ]) { const t = shop(g, f); ok(`grocery amount of "${ingText(g, 1)}" x${f}`, t === want, `got  ${t}\n     want ${want}`); }
  for (const [id, f, item, want] of [[200833, 2, "bean sprouts", "2 packs"], [210536, 2, "North Sea brown shrimp", "2 cups"], [52787, 2, "white chocolate chips", "2 ⅔ cups"], [210536, 2, "dill", "to taste"], [210638, 2, "beurre manié", "see recipe"], [3558, 2, "semisweet chocolate", "12 oz"]]) { const t = list(id, f, item); ok(`grocery list ${id} x${f} ${item}`, t === want, `got  ${t}\n     want ${want}`); }
  /* review S1, S8: the number of the recipe page, with the name of the food beside it (recipe, line from 1, times, name, amount) */
  const at = EN.ev(`((id, k, f) => { const b = S.basket, m = S.gmode; S.basket = { [id]: R_(id).s * f }; S.gmode = "selected"; const e = grocery().find(x => x.key === R_(id).i[k - 1].item); S.basket = b; S.gmode = m; return e ? e.name + ": " + amtText(e) : "(not on the list)"; })`);
  for (const [id, k, f, want] of [
    [200210, 1, 2, "ground beef: 7 lb"], [200210, 1, 3, "ground beef: 10 ½ lb"], [200437, 12, 2, "rigatoni pasta: 3 lb"], [200152, 5, 2, "white flour: 5 cups"], [201300, 7, 2, "shrimp stock: 5 cups"], [201677, 1, 2, "ground beef: 3 lb"],
    [201216, 2, 2, "cameroonian smoked fish: 3 cups"], [201216, 5, 2, "bite-size smoked turkey pieces: 3 cups"], [200724, 8, 2, "black and/or white pepper: 1 tbsp"], [200790, 3, 2, "cayenne pepper: 1 tbsp"], [201618, 8, 2, "cooked small pasta (see notes): 3 cups"],
    [201734, 9, 2, "ground or whole cumin (jeera): 1 tbsp"], [201745, 7, 2, "empty sour cream cups filled with dill: 3"], [201791, 1, 2, "red pepper flakes: 1 tbsp"], [200871, 1, 2, "halibut fillets (about 6 oz each): 8"], [200109, 10, 2, "piece of ginger: 10 cm"], [201729, 10, 2, "cheddar cheese soup: 2 cans"]
  ]) { const t = at(id, k, f); ok(`grocery list ${id} ingredient ${k} x${f}`, t === want, `got  ${t}\n     want ${want}`); }
  const total = EN.ev(`(o => amtText(Object.assign({ key: "x", v: 0, w: 0, g: 0, m: 0, o: {} }, o)))`);
  for (const [o, want] of [[{ m: 250 }, "about 1 cup"], [{ g: 400 }, "14 oz"], [{ g: 5 }, "5 g"], [{ w: 16, g: 453.6 }, "2 lb"], [{ v: 48 }, "1 cup"], [{ v: 6 }, "2 tbsp"], [{ v: 4 }, "4 tsp"], [{ o: { can: 2 } }, "2 cans"], [{ o: { box: 2 } }, "2 boxes"], [{ o: { "can (400 g)": 3 } }, "3 cans (400 g)"]]) { const t = total(o); ok("grocery total " + JSON.stringify(o), t === want, `got  ${t}\n     want ${want}`); }
  /* every line that starts with an amount: read the recipe page and the list with this file's own reader and compare.
     Sensible units: never a cup or more in spoons, never two pounds or more in ounces, at most 7% rounded */
  const line = EN.ev(`((r, g, f) => { const a = shopFor(r, g, f); if (!a) return null; const e = { key: "zz", v: 0, w: 0, g: 0, m: 0, o: {} }; for (const { q, u } of a) { if (UB[u]) e[UB[u][0]] += q * UB[u][1]; else e.o[u] = (e.o[u] || 0) + q; } return amtText(e); })`);
  const SZ = { tsp: ["v", 1], teaspoon: ["v", 1], tbsp: ["v", 3], tablespoon: ["v", 3], cup: ["v", 48], ml: ["v", 1 / 4.929], l: ["v", 1000 / 4.929], oz: ["w", 1], ounce: ["w", 1], lb: ["w", 16], pound: ["w", 16], g: ["w", 1 / 28.35], gram: ["w", 1 / 28.35], kg: ["w", 1000 / 28.35] };
  const FR = { "½": .5, "⅓": 1 / 3, "⅔": 2 / 3, "¼": .25, "¾": .75, "⅛": .125, "⅜": .375, "⅝": .625, "⅞": .875, "⅙": 1 / 6, "⅚": 5 / 6 };
  const read = s => { const m = /^(?:about )?(\d+(?:\.\d+)?(?:\/\d+)?)?(?: ?([½⅓⅔¼¾⅛⅜⅝⅞⅙⅚]))?(?: (\d)\/(\d))?(?: ?([a-z]+?)s?\b)?(.*)$/i.exec(s); if (!m || m[1] == null && !m[2]) return null; const n = m[1] && m[1].includes("/") ? m[1].split("/")[0] / m[1].split("/")[1] : +(m[1] || 0), x = n + (FR[m[2]] || 0) + (m[3] ? m[3] / m[4] : 0), u = SZ[(m[5] || "").toLowerCase()]; return { k: u ? u[0] : "n", x: x * (u ? u[1] : 1), u: m[5] || "", rest: m[6] }; };
  let n = 0; const off = [], odd = [];
  for (const r of R) r.i.forEach((g, k) => { for (const f of [.5, 1, 2, 3]) {
    const a = line(r, g, f), T = ingText(g, f), p = read(T); if (!a) continue;
    for (const s of a.split(" + ")) { const q = read(s); if (q && (/^tb?sp$/.test(q.u) && q.x >= 48 || q.u === "oz" && q.x >= 32)) odd.push(`${r.id}.i${k + 1} x${f}: ${s}`); }
    if (!p || a.includes(" + ") || /^\S+(?: \S+)?(?: \S+)?\s*(?:-|–|\bto|\bplus|\band|\+)\s*[\d½⅓⅔¼¾⅛⅜⅝⅞⅙]|per |original recipe|\+ [\d½]|^\d+ \d\/\d-inch/i.test(T)) continue;
    if (/^0\.13 l /.test(T)) p.x *= .125 / .13; const q = read(a); if (!q || q.k !== p.k) continue; n++; if (Math.abs(q.x / p.x - 1) > .072) off.push(`${r.id}.i${k + 1} x${f}: page "${T}", list "${a}"`);
  } });
  console.log(`   grocery list against recipe page: ${n} amounts compared`);
  ok("grocery list has the amounts of the recipe page", n > 100000 && !off.length, off.length + ": " + off.slice(0, 70).join("\n     ")); ok("grocery amounts are in sensible units", !odd.length, odd.slice(0, 15).join("\n     "));
  /* review S7: the box "what do I need" shows the swap of the ingredient row, in both languages */
  let nw = 0; const diff = [];
  for (const [E, L] of [[EN, "en"], [AR, "ar"]]) { const need = E.ev(`((r, k, f) => whatNeed({ sub: [{ k: r.i[k].item, sb: r.cf.sub[k] }], buy: [], rec: [], opt: [] }, f))`), row = E.ev("(x, f) => scaleText(x, f, 'swap')");
    for (const r of E.ev("RECIPES").filter(r => r.id < 400 || /^(?:200|210|220|52|53)\d\d0$/.test(r.id))) for (const k of Object.keys((r.cf || {}).sub || {})) for (const f of [1, 2]) { nw++; const box = plain((/: <span>(.*?)<\/span>/s.exec(need(r, k, f)) || [])[1]), want = plain(row(r.cf.sub[k].x, f)); if (!(L === "ar" ? E.ev("LANG.trAlways")(box) : box).endsWith(want)) diff.push(`${L} ${r.id}.${k} x${f}: ${want} <> ${box}`); } }
  ok(`"what you need" shows the same swap as the row (${nw} swaps)`, nw > 1000 && !diff.length, diff.length + ": " + diff.slice(0, 40).join("\n     "));
  const box = EN.ev("(id => { const r = R_(id), k = Object.keys(r.cf.sub)[0]; return whatNeed({ sub: [{ k: r.i[k].item, sb: r.cf.sub[k] }], buy: [], rec: [], opt: [] }, 2); })");
  ok("recipe 2 x2: swap for the cream", /4 cups half-and-half/.test(box(2)), box(2));
  /* the nine paused recipes have no usable quantities: they stay at their own servings */
  ok("nine recipes are paused", R.filter(r => r.hold).length === 9);
  /* 220001: 1/2 cup light brown sugar for 16; with a second recipe the amounts add up */
  ok("grocery list 220001 x2 light brown sugar", list(220001, 2, "light brown sugar") === "1 cup", list(220001, 2, "light brown sugar"));
  ok("grocery list adds two recipes (garlic 200833 x2 = 6, 53202 x2 = 2)", /\b6 cloves\b/.test(two([200833, 2], [53202, 2], "garlic")) && /\b2\b/.test(two([200833, 2], [53202, 2], "garlic")), two([200833, 2], [53202, 2], "garlic"));
}

/* ================= 2. the independent checker ================= */
const GLY = { "½": .5, "⅓": 1 / 3, "⅔": 2 / 3, "¼": .25, "¾": .75, "⅛": .125, "⅜": .375, "⅝": .625, "⅞": .875, "⅙": 1 / 6, "⅚": 5 / 6, "⅕": .2, "⅖": .4, "⅗": .6, "⅘": .8 }, GC = Object.keys(GLY).join("");
const NUM = `(?:\\d+\\s+\\d+[/⁄]\\d+|\\d+-?\\s*[${GC}]|\\d+-[1-7][/⁄][2-8]|\\d+[/⁄]\\d+|\\d{1,3}(?:,\\d{3})+|\\d*\\.\\d+|\\d+|[${GC}])`;
const val = s => { s = s.replace(/,/g, "").replace("⁄", "/").replace("-", " ").trim(); const g = s.slice(-1); if (GLY[g]) return (parseFloat(s) || 0) + GLY[g]; const p = s.split(/\s+/); return p.reduce((a, x) => a + (x.includes("/") ? x.split("/")[0] / x.split("/")[1] : +x), 0); };
const DIM = {}; const D = (dim, o) => { for (const k in o) o[k][1].split(" ").forEach(w => { DIM[w.replace(/_/g, " ")] = [dim, o[k][0], k]; }); };
D("vol", { ml: [1, "ml mls milliliter milliliters millilitre millilitres cc"], cl: [10, "cl centiliters centiliter"], dl: [100, "dl deciliter deciliters"], l: [1000, "l liter liters litre litres"], tsp: [4.93, "tsp tsps teaspoon teaspoons"], tbsp: [14.79, "tbsp tbsps tbs tbl tablespoon tablespoons tblsp tblsps"], cup: [236.6, "cup cups"], pint: [473, "pint pints pt"], quart: [946, "quart quarts qt qts"], gallon: [3785, "gallon gallons gal"], floz: [29.6, "fl_oz fluid_ounce fluid_ounces fl._oz"] });
D("wt", { g: [1, "g gr gm gms gram grams"], kg: [1000, "kg kgs kilo kilos kilogram kilograms"], mg: [.001, "mg"], oz: [28.35, "oz ozs ounce ounces"], lb: [453.6, "lb lbs pound pounds"] });
D("fix", { len: [1, "inch inches in. cm mm centimeter centimeters centimetre centimetres millimeter millimeters inch-thick foot feet"], time: [1, "minute minutes min mins hour hours hr hrs second seconds sec secs day days week weeks month months"], deg: [1, "° ºc ºf degrees degree °f °c"], pct: [1, "% percent"], times: [1, "times calories"] });
const KEYS = Object.keys(DIM).sort((a, b) => b.length - a.length).map(k => k.replace(/[.\\]/g, "\\$&").replace(/ /g, "\\s*")).join("|");
const LEX = new RegExp(`(${NUM})(?:\\s*(?:-|–|—|\\bto\\b)\\s*(?:about\\s+)?(${NUM}))?(\\s*-?\\s*)(?:(?:heaping|heaped|level|rounded|scant|generous|large|small|medium|more|extra|additional|packed)\\s+)?(?:(${KEYS})(?![A-Za-zÀ-ɏ]))?`, "gi");
function lex(T) {
  const out = []; let m; LEX.lastIndex = 0;
  while ((m = LEX.exec(T))) {
    if (/[A-Za-z]/.test(T[m.index - 1] || "") && !/\bx$/i.test(T.slice(0, m.index))) continue;
    const u = m[4] ? DIM[m[4].toLowerCase().replace(/\s+/g, " ")] || DIM[m[4].toLowerCase().replace(/\s*oz/, " oz")] : null;
    out.push({ s: m.index, e: m.index + m[0].length, ns: m[1], a: val(m[1]), b: m[2] ? val(m[2]) : null, dim: u ? u[0] : "", k: u ? u[1] : 1, u: u ? u[2] : "", raw: m[0].trim(), hy: !!u && /-/.test(m[3]) });
  }
  /* "2 lb 3 ½ oz" is one weight */
  for (let i = 0; i + 1 < out.length; i++) if ((out[i].u === "lb" && out[i + 1].u === "oz" && out[i + 1].a < 16 || out[i].u === "kg" && out[i + 1].u === "g") && out[i].b == null && /^\.?\s*(?:and\s+)?$/.test(T.slice(out[i].e, out[i + 1].s))) { out[i].a += out[i + 1].a * out[i + 1].k / out[i].k; out[i].e = out[i + 1].e; out[i].raw += " " + out[i + 1].raw; out.splice(i + 1, 1); }
  return out;
}
const PACK = "(?:cans?|tins?|jars?|packages?|pkgs?\\.?|packs?|packets?|bags?|box(?:es)?|cartons?|bottles?|containers?|tubs?|envelopes?|sachets?|blocks?|tubes?|punnets?|pouch(?:es)?|bars?|balls?|bricks?|loaf|loaves|sheets?|wheels?|slabs?|racks?|bunch(?:es)?)";
/* what the checker itself thinks each number of an ingredient line is: "yes" scales, "no" stays, "?" it cannot tell */
function judgeIng(T, L) {
  const h = L[0], lead = h && /^(?:about|approx\.?|approximately|~|scant|heaped|heaping|rounded|generous|\s)*$/i.test(T.slice(0, h.s));
  const hw = h ? T.slice(h.e, h.e + 40) : "", packed = h && !h.dim && new RegExp(`^\\s*(?:\\([^)]*\\)\\s*|[\\w./-]+\\s+){0,3}?${PACK}\\b`, "i").test(hw);
  return L.map((t, i) => {
    const A = T.slice(t.e), B = T.slice(0, t.s), meas = t.dim === "vol" || t.dim === "wt";
    /* "2 cm piece of ginger": here the length is the amount, also when it is written twice ("2 inches (5 cm)") */
    if (t.u === "len" && /\b(?:ginger|cinnamon|turmeric|galangal|cassia|ginseng)\b/i.test(T) && !/\bcut\b/i.test(B) && (i === 0 && lead && !/^\s*[x×]/.test(A) || i === 1 && L[0].u === "len" && /^\s*[(\/]\s*$|^\)?\s*\(\s*$/.test(T.slice(L[0].e, t.s)))) return ["yes", "length of ginger or cinnamon"];
    if (t.dim === "fix" || /^\s*°|^\s*[x×]\s*\d|^\s*%/.test(A) || /\d\s*[x×]\s*$/.test(B) || /(?:gas mark|size|no\.|number|#)\s*$/i.test(B)) return ["no", "size/time/temp"];
    if (/^[^,;]{0,45}\bper (?:person|serving|portion)\b/i.test(A) || i === 0 && /\bper (?:person|serving|portion)\b/i.test(T) && !/\d[^,;)]*\bper (?:person|serving)/i.test(A)) return ["no", "for each person"];
    if (i === 0 && lead && !(t.hy && /^\s*[a-z]/i.test(A)) && (t.dim || !/^\s*-/.test(A))) return ["yes", "amount"];
    if (!meas) return ["?", "bare number"];
    if (/^\)?\s*(?:each|apiece|per)\b|^\s*-/i.test(A) || t.hy) return ["no", "each/size"];
    if (new RegExp(`^\\)?\\s*${PACK}\\b`, "i").test(A) || packed && new RegExp(`${PACK}\\s*(?:\\(|,)?\\s*(?:about\\s*)?$`, "i").test(B)) return ["no", "package size"];
    if (h && lead && (h.dim === "vol" || h.dim === "wt") && i > 0) {
      const g0 = (h.b ?? h.a) * h.k, g = (t.b ?? t.a) * t.k, r = g / g0;
      if (h.dim === t.dim ? r > .8 && r < 1.25 : r > (h.dim === "vol" ? .1 : .5) && r < (h.dim === "vol" ? 1.7 : 8)) return ["yes", /\bor\s+(?:about\s+)?$/i.test(B) ? "or" : "same quantity again"];
    }
    return ["?", packed ? "beside a package" : h && lead && !h.dim ? "beside a count" : "other measure"];
  });
}
function judgeStep(T, L) {
  return L.map(t => {
    const A = T.slice(t.e, t.e + 90).split(/[.;]\s/)[0], B = T.slice(Math.max(0, t.s - 90), t.s).split(/[.;]\s/).pop();
    if (t.dim === "fix" || !t.dim) return [t.dim ? "no" : "?", t.dim ? "size/time/temp" : "bare number"];
    if (/\bcalories\b/i.test(T.slice(Math.max(0, t.s - 120), t.e)) && /\b(?:fat|cholesterol|sodium|carbohydrate|sugars|fiber|protein)\b/.test(A)) return ["no", "nutrition figures"];
    if (/^\s*for \d/.test(A)) return ["no", "amount the source gives for 4 servings"];
    if (t.hy) return ["no", "container or portion"];
    if (/\b(?:each|every|per|at a time|apiece)\b/i.test(A + " " + B)) return ["?", "each/per"];
    if (/^\)?\s*(?:(?!in\b|into\b|to\b|a\b|the\b|on\b|with\b|and\b|of\b|from\b)[a-z-]+\s+){0,2}(?:ramekins?|dish(?:es)?|pans?|tins?|moulds?|molds?|bowls?|jars?|pots?|skillet|saucepan|portions?|balls?|scoops?|mounds?|capacity)\b/i.test(A)) return ["no", "container or portion"];
    if (/\b(?:scoop|roll|shape|form|drop|spoon|place|put|portion|spread)\b/i.test(B) || /\b(?:ball|patty|patties|circle|round|wrapper|tortilla|center|centre|middle)\b/i.test(A + B)) return ["?", "possible portion"];
    return ["yes", "total amount"];
  });
}
const MARKED = /^(?:[^()]{0,60}?\(original recipe\)|[^()]*, original recipe\))/;
/* one pair of numbers: did it scale by f (within 5%, or to the nearest shown digit), stay, or neither? */
function compare(o, n, f) {
  const base = (t, x) => t.dim && t.dim !== "fix" ? x * t.k : x, near = (x, y, t) => Math.abs(x - y) <= Math.max(.0515 * y, t.dim === "wt" || t.dim === "vol" ? /[a-z]/.test(t.u) && /^(g|ml)$/.test(t.u) ? .51 * (y >= 10 ? 1 : .11) : 0 : 0);
  if (o.dim !== n.dim && !(o.dim === "" && n.dim === "")) return "odd";
  const a = near(base(n, n.a), base(o, o.a) * f, n) && (o.b == null ? n.b == null : n.b != null && near(base(n, n.b), base(o, o.b) * f, n));
  if (a) return "scaled"; return Math.abs(o.a - n.a) < 1e-9 && o.b === n.b && o.u === n.u ? "kept" : "odd";
}
/* the scaling that shipped before (v5.29.0), to count what was wrong then */
const oQ = x => { if (x >= 20) return String(Math.round(x)); let w = Math.floor(x + 1e-9), fr = x - w; const F = [[0, ""], [.125, "⅛"], [.25, "¼"], [1 / 3, "⅓"], [.5, "½"], [2 / 3, "⅔"], [.75, "¾"], [1, ""]]; let b = F[0], d = 9; for (const z of F) { const e = Math.abs(fr - z[0]); if (e < d) { d = e; b = z; } } if (b[0] === 1) w++; return (w ? String(w) : "") + (b[1] ? (w ? " " : "") + b[1] : "") || "⅛"; };
const oQU = (x, u) => !/^(g|grams?|kg|kilograms?|ml|millilit(?:er|re)s?|l|lit(?:er|re)s?|cl|dl)$/i.test(String(u || "").trim()) ? oQ(x) : String(/^(kg|kilograms?|l|lit(?:er|re)s?)$/i.test(u) ? Math.round(x * 100) / 100 : x < 10 ? Math.round(x * 10) / 10 : Math.round(x));
const oPL = { clove: "cloves", can: "cans", slice: "slices", cup: "cups", stalk: "stalks", head: "heads", fillet: "fillets", pint: "pints", jar: "jars", bag: "bags", packet: "packets", leaf: "leaves", pack: "packs" };
const oldIng = (g, f) => { const q = g.q != null ? g.q * f : null; let s = ""; if (q != null) s += oQU(q, g.u) + " "; if (g.u) s += (q != null && q > 1.01 && oPL[g.u] ? oPL[g.u] : g.u) + " "; s += g.item; if (g.note) s += ", " + g.note; return s; };
const FS = [.5, 1.5, 2, 3], count = {}, bad = [], reviewed = {}; let seenRev = new Set();
let rec = null; const add = (c, k, id) => { if (rec) rec.push([c, k]); const o = count[c] = count[c] || {}; (o[k] = o[k] || new Set()).add(id); };
const REV = new Map(LIB.reviewed.map(x => [x[0], x[1]]));
function sweep(kind, id, T, scaledText, old, judge, f, q) {
  const L = lex(T); if (!L.length) return;
  /* the stored number, where the published text rounds it (1/6 shown as "⅛") */
  if (q != null && L[0].s === 0 && L[0].b == null && (!/\//.test(L[0].ns) || L[0].ns === "⅛") && Math.abs(L[0].a - q) < .13) L[0].a = q;
  const N = lex(scaledText), J = judge(T, L);
  if (N.length !== L.length) { const k = id; if (REV.has(k)) { seenRev.add(k); reviewed[k] = [kind, "", "", T, scaledText]; add(kind + ": amount written as a word", "scaled (read by hand)", id); return; } bad.push([kind, id, f, "numbers changed", T, scaledText]); add(kind + ": number list", "wrong", id); return; }
  const O = old ? lex(old) : null;
  L.forEach((o, i) => {
    const [w, c] = J[i], r = compare(o, N[i], f), mark = MARKED.test(scaledText.slice(N[i].e)), cls = kind + ": " + c;
    const res = r === "odd" ? "wrong" : w === "yes" && r !== "scaled" || w === "no" && r !== "kept" ? "disagree" : r === "kept" && mark ? "marked" : r;
    add(cls, "all", id); 
    if (O && O.length === L.length) { const q = compare(o, O[i], f); if (q === "odd" || q !== r) add(cls, "wrong before", id); } else if (O) add(cls, "wrong before", id);
    if (res === "wrong" || res === "disagree") { const k = id + "#" + i; if (REV.has(k)) { seenRev.add(k); reviewed[k] = [kind, c, r, T, scaledText]; add(cls, "reviewed: " + r, id); } else { bad.push([kind, k, f, `${c}: ${o.raw} -> ${N[i].raw} (${r})`, T, scaledText]); add(cls, "wrong", id); } }
    else add(cls, res, id);
  });
}
/* a length of ginger or cinnamon is an amount; every other length, time, temperature and percentage is fixed */
/* "3 day-old bread rolls" are three rolls, not three days */
const fixed = T => lex(T).filter((t, i) => t.dim === "fix" && !(i === 0 && t.s === 0 && /^[\d\s½⅓⅔¼¾]+ day-old\b/.test(T)) && !(t.u === "len" && i < 2 && /\b(?:ginger|cinnamon|turmeric|galangal|cassia|ginseng)\b/i.test(T) && lex(T)[0].u === "len" && lex(T)[0].s === 0)).map(t => t.raw.replace(/\s+/g, "")).join("|");
/* many recipes share a line ("1 tsp salt"): each different line is worked out once and counted for every recipe that has it */
const doneI = new Map();
/* four lines are corrected on purpose: 0.25 ml was shown as 0.3 ml */
const TINY = new Set(["201561.i6", "201561.i7", "201561.i8", "201739.i17"]);
let nI = 0, nS = 0, nX = 0; const same1 = [], fixBad = [], arBad = [], arW = new Set(); let arN = 0;
const digits = s => (s.replace(/[⁦⁩]/g, "").match(new RegExp(`\\d+(?:[.,/]\\d+)*|[${GC}]`, "g")) || []).map(x => x.replace(/,/g, ""));
const bag = s => digits(s).sort().join(" "), row = s => digits(s).join(" ");
/* the amounts written as words; when one of them changes, the Arabic text has a digit where the English has a word */
const words = s => (s.match(/\b(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|half|an?|another)\b/gi) || []).join(" ");
const EE = EN.ev("esc"), arR = AR.ev("RECIPES"), arC = AR.ev("LANG.content");
R.forEach((r, ri) => {
  r.i.forEach((g, k) => {
    const T = oldIng(g, 1), id = r.id + ".i" + (k + 1); nI++; if (ingText(g, 1) !== T && !(TINY.has(id) && g.q === .25 && ingText(g, 1) === T.replace("0.3", "0.25"))) same1.push(id);
    const key = (g.q ?? "") + "|" + T, dn = doneI.get(key); if (dn) { dn.forEach(x => add(x[0], x[1], id)); return; }
    rec = []; const nb = bad.length + Object.keys(reviewed).length + seenRev.size;
    const ar1 = arIng(arR[ri].i[k], 1), par = bag(T) === bag(ar1), inOrder = row(T) === row(ar1);
    for (const f of FS) { const n = ingText(g, f); sweep("ingredient", id, T, n, oldIng(g, f), judgeIng, f, g.q); if (fixed(T) !== fixed(n) && !REV.has(id + "#0")) fixBad.push([id, f, T, n]);
      if (par && n !== T) { arN++; const a = arIng(arR[ri].i[k], f); if (inOrder ? row(a) !== row(n) : bag(a) !== bag(n)) (/\b(?:one|two|three|four|five|six|half)\b/i.test(T) ? arW.add(id) : arBad.push([id, f, n, a])); } }
    if (bad.length + Object.keys(reviewed).length + seenRev.size === nb) doneI.set(key, rec); rec = null;
  });
  r.st.forEach((s, k) => {
    const id = r.id + ".s" + (k + 1), T = String(s); nS++; if (stepHtml(s, 1) !== EE(s)) same1.push(id); const ar1 = arC(T.trim()), par = ar1 && bag(T) === bag(ar1), inOrder = ar1 && row(T) === row(ar1);
    if (!/[\d½⅓⅔¼¾⅛]|\b(?:one|two|three|four|six|half|an?)\b/i.test(T)) return;
    for (const f of FS) { const n = step(s, f, "step", r); sweep("step", id, T, n, null, judgeStep, f); if (fixed(T) !== fixed(n)) fixBad.push([id, f, T, n]);
      if (par && n !== T) { arN++; const a = plain(arStep(s, f, "step", arR[ri])); if (inOrder ? row(a) !== row(n) : bag(a) !== bag(n)) (words(T) !== words(n) || /\b(?:one|two|three|four|five|six|eight|half|an?)\s+(?:\w+\s+)?(?:cups?|tablespoons?|teaspoons?|egg|litre|liter|pound|stick|can|clove|quart|pint|tbsp|tsp|ounce)/i.test(T) ? arW.add(id) : arBad.push([id, f, n, a])); } }
  });
  if (r.cf && r.cf.sub) for (const [k, x] of Object.entries(r.cf.sub)) { nX++; const T = String(x.x), id = r.id + ".x" + k; if (stepHtml(T, 1, "swap") !== EE(T)) same1.push(id); if (/\d/.test(T)) for (const f of FS) { const n = step(T, f, "swap"); sweep("swap", id, T, n, null, judgeIng, f); if (fixed(T) !== fixed(n)) fixBad.push([id, f, T, n]); } }
});
console.log(`2. sweep: ${nI} ingredient lines, ${nS} directions, ${nX} swaps of ${R.length} recipes at x${FS.join(", x")}. Counts are lines (one line can be in several classes):`);
for (const c of Object.keys(count).sort()) console.log("   " + c.padEnd(40) + Object.entries(count[c]).map(([k, s]) => `${k} ${s.size}`).join(", "));
const uniq = [...new Map(bad.map(x => [x[1] + x[3].replace(/.*: /, ""), x])).values()];
if (DUMP) fs.writeFileSync(DUMP, bad.map(x => x.join("\t")).join("\n"));
bad.slice(0, 400).forEach(x => console.log("   MISMATCH " + x.slice(0, 4).join(" | ") + "\n      " + x[4].slice(0, 300) + "\n      " + x[5].slice(0, 300)));
ok("sweep: no unexplained mismatch", !bad.length, bad.length + " number(s) on " + new Set(bad.map(x => x[1].split("#")[0])).size + " line(s)");
const stale = [...REV.keys()].filter(k => !seenRev.has(k)); ok("sweep: every reviewed exception is still needed", !stale.length, stale.slice(0, 20).join(", "));
if (LIST) for (const k in reviewed) console.log(`   REVIEWED ${k} ${REV.get(k)}: ${reviewed[k].slice(1).join(" | ")}`);
ok(`Arabic has the same scaled numbers as English (${arN} scaled lines compared)`, !arBad.length, arBad.slice(0, 15).map(x => x.join(" | ")).join("\n     "));
console.log(`   Arabic lines whose English writes an amount as a word, digits not compared: ${arW.size}`);
/* ================= 3. invariants ================= */
ok(`original servings: ${nI} ingredient lines, ${nS} directions, ${nX} swaps exactly as published`, !same1.length, same1.slice(0, 10).join(", "));
ok("times, temperatures, lengths and percentages never change", !fixBad.length, fixBad.slice(0, 10).map(x => x.join(" | ")).join("\n     "));
ok("recipe data is not written to", JSON.stringify(R) === before);
console.log(`\n${fails.length ? "FAILED" : "PASSED"}: ${pass} checks passed, ${fails.length} failed, ${Math.round((Date.now() - T0) / 1000)} s`);
process.exit(fails.length ? 1 : 0);
