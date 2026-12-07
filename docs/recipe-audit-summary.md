# Rose's EATS recipe accuracy audit (v5.22.0 → v5.23.0)

Register: `recipe-audit-register.csv` has one row per recipe for all 5,088, with review round, review basis, findings, evidence, corrections, cook note, food-safety lines, photo check and status.
Corrections data: `auditfix.js`. Food-safety screening: `auditnote.js`. Audit code: `recipeaudit.js` (same as `tools/recipe_audit.js`).

## Reconciled counts (v5.23.0)

| | Recipes |
|---|---|
| In the library (none deleted) | 5,088 |
| Automated consistency audit | 5,088 |
| Automated audit flagged at least one finding | 874 |
| Automated audit flagged nothing | 4,214 |
| Contextual review in v5.22 (flagged recipes plus the two import-bug repairs) | 1,061 |
| Contextual review in v5.23 (every recipe not reviewed in v5.22) | 4,027 |
| **Contextually reviewed in total** | **5,088** |
| Status: reviewed, no error found | 4,265 |
| Status: corrected | 547 |
| Status: corrected, with a remaining issue shown to the cook | 32 |
| Status: unresolved, with a warning shown to the cook | 244 |

Recipe sources: 2,493 Wikibooks, 896 Kochwiki (German, translated), 780 TheMealDB, and 919 written for the app (141 originals and 778 chef recipes).

Review basis: 1,288 recipes were checked against their original source. 919 app-written recipes have no external source and were reviewed against their own text and standard cooking practice. The other 2,881 had a contextual review only; their original source was not opened because nothing looked wrong.

Corrections to earlier reports:
- v5.22 described the 4,027 unreviewed recipes as "874 the audit didn't flag". That was wrong: 874 is the number of flagged recipes. The 4,027 were the recipes not yet contextually reviewed, and they have all been reviewed now.
- v5.22 said 897 app-written recipes. The correct number is 919.

## v5.23 work
- **The 80 recipes that still had warnings:** re-reviewed against cached sources, then searched for the published originals the TheMealDB and Kochwiki recipes were copied from. 4 are now fully corrected, each with the source page recorded. The other 76 keep their warnings because the original genuinely lacks the information; 2 of them also gained a partial correction from the source. Ten proposed rewrites of those warnings were rejected for adding guidance the source doesn't give.
- **The other 4,027 recipes:** reviewed in 81 parallel batches, baking, pastry, dessert, meat, seafood and app-written recipes first. Every proposed correction, warning and photo change was then checked by a second, adversarial reviewer before it was applied. Results:
  - 258 recipes corrected (5 invalid edits were dropped by the validator).
  - 179 new warnings shown to the cook.
  - 45 proposals rejected by the verifier.
  - 64 photos hidden because they clearly show a different dish. The image files are kept.
- **Warning wording:** every warning that quoted a number not found in its recipe was re-checked. 22 were rewritten to remove figures the source does not state.

## Food safety (USDA FSIS safe minimum temperatures; FDA guidance on raw seafood, eggs and leftovers)
A line is added only when the recipe's own directions give no doneness cue, and never where it would contradict the dish's method:
- Poultry: 165°F.
- Ground meat and sausages: 160°F. Organ meats: 160°F.
- Whole cuts of beef, lamb, veal, goat and pork: 145°F plus a 3-minute rest. Skipped for long braises and for cured or dried meats.
- Fish: 145°F, or until opaque. Shellfish: until the shells open.
- Raw dishes (ceviche, carpaccio, poke, kitfo, gravlax): advice on sourcing and on higher-risk groups.
- Uncooked-egg dishes (mousse, mayonnaise, tiramisu): use pasteurized eggs.
- Leftovers: refrigerate within 2 hours, eat within 3–4 days, reheat to 165°F. Only added to savoury dishes that mention storing or reheating.

Totals: 1,041 lines across 939 recipes.

## Measurement synchronization
- Choosing a unit for an ingredient converts that same ingredient wherever it appears: the list, the directions, swaps, the reader, Cook mode and shared text. Each line converts from its own amount, so partial quantities are kept.
- Choices persist through re-renders and serving changes.
- Weight conversions use the ingredient named first after the amount, so "2 cups semolina with 2 cups cornmeal" converts semolina at semolina's weight.

## Permanent checks
`selftest.js` "recipe accuracy", "layout" and "remove recipe" groups, plus `tools/layout.mjs` and `tools/overlap.js`.

## v5.24.0: 218 new desserts
- The register now has 5,306 rows: the 5,088 above, unchanged, plus 218 desserts (ids 220001–220230).
- **Sourcing:** each dessert is based on one named published recipe, credited on the recipe. Amounts, temperatures, times, pan sizes and yields are as published. Directions are written in new words. The recipes are not kitchen-tested.
- **Second check:** a second reviewer reopened every source page.
  - 170 confirmed, 50 corrected and 12 rejected.
  - Of the rejected, 10 were near-duplicates of existing recipes, and 2 had a source that omits a needed sub-recipe or amount.
  - The reviewer's page reader returns a processed version of each page, so word-for-word copying was checked only approximately.
- **Cook notes:** 42 desserts show the cook a note where the source itself is inconsistent, for example two different bake times or a typo.
- **Consistency audit:** it flagged 8 desserts. All were checked by hand and are not errors: the step uses part of a larger amount, or the second listing of an ingredient. They are marked as reviewed in `discover.js`.
- **Photos:** 118 desserts have an openly licensed Wikimedia Commons photo. Each was viewed and matched to its recipe, and none is reused. 100 desserts have no photo.
