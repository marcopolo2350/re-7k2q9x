/* Stage 3b: runs filters.js (the engine itself, unchanged) outside the app on a list of cases and writes the recipe ids it returns.
   node filter_run.mjs <input.json> <output.json>     input: { recipes: [...facts], cases: [...], fav: [ids] }
   Used by test_filters.py to compare the engine with filter_reference.py by recipe id. */
import fs from "node:fs"; import path from "node:path"; import vm from "node:vm"; import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const window = {}; window.window = window; window.globalThis = window; const ctx = vm.createContext(window);
for (const f of ["classes.js", "dishes.js", "filters.js", "ownrules.js", "own.js"]) vm.runInContext(fs.readFileSync(path.join(here, f), "utf8"), ctx, { filename: f });
const inp = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
/* contains.js answers whether the words of a recipe leave a meat or a fish open; the library's lines and steps come from the export */
const text = new Map(JSON.parse(fs.readFileSync(path.join(here, ".input", "recipes.json"), "utf8")).map(r => [r.id, r])), full = r => r.mine ? r : Object.assign({}, r, text.get(r.id));
window.RECIPES = [...text.values()]; window.ENG = () => eng;
vm.runInContext("var RF = { eng: () => ENG(), ownRow: r => OWNROW(r) };", ctx);
vm.runInContext(fs.readFileSync(path.join(here, "..", "..", "contains.js"), "utf8"), ctx, { filename: "contains.js" });
const HAS = vm.runInContext("HAS", ctx);
const fav = new Set(inp.fav || []), own = new Map();   /* each own recipe is read once, as in the app */
const ownRow = r => { if (!own.has(r.id)) own.set(r.id, window.ROWN.classify(r)); return own.get(r.id); }; window.OWNROW = ownRow;
const eng = window.RFILTER.create({ protein: window.RCLASS.r, dish: window.RDISH.r, codes: window.RCLASS.a }, { isFav: id => fav.has(id), ownRow, may: (r, t) => HAS.may(full(r), t) });   /* own recipes: read by own.js, the file the app uses */
const ids = L => L.map(r => r.id);
const out = inp.cases.map(c => { const r = eng.apply(inp.recipes, c.sel, { except: c.x, primaryFirst: !!c.pf }); return { l: ids(r.list), h: ids(r.held), u: ids(r.unchecked), g: r.ignored }; });
fs.writeFileSync(process.argv[3], JSON.stringify(out));
console.log("ran " + out.length + " cases on " + inp.recipes.length + " recipes");
