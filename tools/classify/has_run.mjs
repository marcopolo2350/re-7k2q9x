/* Runs contains.js (the "does it contain ..." module of the app) under Node: node has_run.mjs in.json out.json
   in.json: { recipes: [...], own: [...], ask: [things], parse: [queries], filter: [queries] }
   out.json: { contains: {thing: {id: "yes"|"no"|"unknown"}}, parse: [...], filter: [{list, yes, unknown, note}], tonight: {choice: [ids]} } */
import fs from "node:fs"; import path from "node:path"; import vm from "node:vm"; import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url)), app = path.dirname(path.dirname(here));
const inp = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const box = {}; box.window = box; box.globalThis = box; const ctx = vm.createContext(box);
const load = f => vm.runInContext(fs.readFileSync(f, "utf8"), ctx, { filename: f });
for (const f of ["classes.js", "dishes.js", "filters.js", "ownrules.js", "own.js"]) load(path.join(here, f));
box.RECIPES = [...inp.recipes, ...inp.own.map(r => ({ ...r, mine: true }))];
vm.runInContext(`var RF = (() => { const rows = new Map(), ownRow = r => { if (!rows.has(r.id)) rows.set(r.id, ROWN.classify(r)); return rows.get(r.id); };
  const E = RFILTER.create({ protein: RCLASS.r, codes: RCLASS.a, dish: RDISH.r }, { ownRow }); return { eng: () => E, ownRow }; })();`, ctx);
load(path.join(app, "contains.js"));
box.INP = JSON.stringify(inp);
const out = vm.runInContext(`(() => { const inp = JSON.parse(INP), o = { contains: {}, tonight: {}, choices: HAS.TONIGHT_DIETS };
  for (const x of inp.ask || []) { o.contains[x] = {}; for (const r of RECIPES) o.contains[x][r.id] = HAS.contains(r, x); }
  o.parse = (inp.parse || []).map(q => { const c = HAS.parse(q); return c && { out: c.out.map(t => t.key), diet: c.diet, rest: c.rest }; });
  o.filter = (inp.filter || []).map(q => { const c = HAS.parse(q), f = HAS.filter(RECIPES, c); return { list: f.list.map(r => r.id), yes: f.yes, unknown: f.unknown, note: HAS.note({ c, yes: f.yes, unknown: f.unknown }) }; });
  for (const d of HAS.TONIGHT_DIETS) o.tonight[d] = RECIPES.filter(r => HAS.tonight(r, d)).map(r => r.id);
  return JSON.stringify(o); })()`, ctx);
fs.writeFileSync(process.argv[3], out);
