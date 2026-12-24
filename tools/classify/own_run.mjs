/* Run own.js (the in-app reader for user-typed recipes) under Node: node own_run.mjs in.json out.json
   in.json: [{id,n,s,i,st}], out.json: {id: row or null} */
import fs from "node:fs"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
require("./ownrules.js"); const ROWN = require("./own.js");
const [, , inp, out] = process.argv;
const R = JSON.parse(fs.readFileSync(inp, "utf8")); const o = {};
ROWN.compileAll();
if (!ROWN.ready()) { console.error("patterns do not compile in this JavaScript engine: " + ROWN.error); process.exit(2); }
for (const r of R) o[r.id] = ROWN.classify(r);
fs.writeFileSync(out, JSON.stringify(o));
