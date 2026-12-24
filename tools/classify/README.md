# Protein classification (Stage 1)

A table of what animal protein each recipe contains, read from its ingredient lines. It is a separate file keyed by recipe id.
Nothing here edits recipes, photos, translations or saved data. Since Stage 3c (branch `stage3c-recipes-tab`, not released) the Recipes tab reads the tables; see the last section.

## Files
- `rules.py`: what counts as each protein, the look-alikes that do not, and what is flavour only (stock, fish sauce, gelatin).
- `roles.py`: main or minor, from amounts, the dish title and "optional" notes.
- `build.py`: builds `classes.js` and `review-list.md`.
- `diet.py`: gluten, dairy, eggs and nuts, read from the lines, their notes, the steps and the title (2026-12-24, last section).
- `corrections.json`: reviewed answers that override the rules. Each entry says who decided (`by`, `status`) and on what `evidence`. An AI review is marked `ai-reviewed`, never as a person's check.
- `classes.js`: the generated table. Do not edit by hand.
- `review-list.md`: recipes whose ingredient list is unclear. None is labelled vegetarian or vegan until reviewed.
- `manifest.json`: fingerprints of the table, the rule files and the input recipes. Generated.
- `export.py`: recreates the recipe export the build reads.
- `test_classify.py`, `test_diet.py`: permanent regression tests.

## Meaning
- Include a protein: it is a main (`m`).
- Exclude a protein: it is present in any role (`m`, `n`, `f`) or named by the title or steps of a flagged recipe (`fg`).
- Vegetarian: no animal protein in any role and no review flag. Vegan: vegetarian with no eggs, dairy or honey, and no packaged product whose contents are unknown (`vq`).

## Packaged products (decided 2026-12-16)
A product is classified by what it is known to contain, never by its name alone.
- Known contents are read directly: marshmallows and Jell-O are gelatin (not vegetarian), Nutella and Ovaltine contain milk, shrimp crackers contain shrimp.
- A product that may hide gelatin, lard, suet or shrimp paste (marshmallow creme, refried beans, curry paste, jarred mincemeat) holds the recipe for review: never vegetarian or vegan until checked.
- A product that often contains milk or egg (chocolate, cookies, ready-made pastry, margarine, wonton wrappers, Quorn, butterscotch chips...) leaves the recipe vegetarian but withholds vegan (`vq`).
- Parmesan, Parmigiano, Grana Padano, pecorino, Gruyère and Gorgonzola are traditionally set with animal rennet. Unless the line says "vegetarian", the recipe is held for review (vegetarian withheld). None has been verified either way.
- Branded products (Nutella, Ovaltine) are not assumed from general knowledge: vegan is withheld until the label is checked.
- Evidence order: ingredients, then a verified product, then what the recipe says about itself. A title that says "vegan" never overrides an ingredient and never clears an unverified product. "Vegan chocolate" or "gelatin-free marshmallows" on a line names a different product, so that one product is not questioned; every other line is still read.
- Bread, dried pasta, noodles, sugar and plain sauces are read as listed.

## Amounts
An amount that is not given proves nothing. If another protein is the main by title or by amount, the unmeasured one is minor. If it is the only meat or fish in the dish it stays the main.

## Checking the committed table (no recipe export needed)
`python tools/classify/test_classify.py` on a clean checkout runs everything except two checks, which are reported as skipped:
- Parts A, B and most of C test the rules and the committed `classes.js` directly.
- Part D compares `classes.js` and the rule files with the fingerprints in `manifest.json`: the table is the one `build.py` wrote, it was built by the rule files in this checkout, it covers all 5,306 recipe ids, and its totals match.
- Skipped without the export: the full rebuild comparison and the check that the export is the recorded input.

`manifest.json` holds hashes only (one 12-character fingerprint per recipe), never recipe text.

## Rebuild (exact inputs)
The only input is the recipe list the app itself builds, read from this checkout in a fresh headless browser profile (so no saved data and no personal recipes). Needs Python 3, Node and Microsoft Edge.
1. `python tools/classify/export.py` writes `tools/classify/.input/recipes.json` (git-ignored) and prints its fingerprint.
2. `python tools/classify/test_classify.py` now runs every check, including that the export matches `manifest.json` and that a fresh rebuild equals `classes.js`.
3. Only after changing a rule or `corrections.json`: `python tools/classify/build.py --stats` rewrites `classes.js`, `review-list.md` and `manifest.json`; commit the three together.

`validation-2026-12-16.json` records the closeout sample: the seed, the recipe ids, what the independent reviewers judged and how each disagreement was settled.

## Corrections of 2026-12-18 (branch `stage1-corrections`, cut from the closed Stage 1 branch)
Six recorded defects, each fixed by one narrow rule and a permanent test (`F_Corrections`). 33 rows changed; the Stage 3a report lists every id.
- Niter kibbeh is dairy. "Black honey" (asal eswed) is molasses, not honey. Shaki, ponmo, kpomo and cow skin are offal.
- Monterey Jack, fromage frais, tzatziki and the spelling "mozarella" are dairy.
- Chocolate-coated marshmallow treats are held for review instead of asserted to contain gelatin.
- A flavouring the steps name but no ingredient line has (dashi, fish sauce, oyster sauce, Worcestershire, gelatin, lard, a meat stock or fat) holds the recipe for review. It is never asserted: the product goes in `fg` (so "exclude" filters stay safe) and the recipe is not labelled vegetarian or vegan until someone checks. Nouns only: "dripping wet" and "(not lard)" do not count. All 17 recipes this holds were read one by one.
- Not changed: an unspecified "stock cube" offered in the steps (Vegan Lasagna, 52775) is left as it was.

`validation-2026-12-18.json` records the blind sample taken after the corrections were frozen (f4a84f8): 150 recipes, scored once. Main proteins matched on 138 of 141 classified recipes with none wrong (3 differ only on main versus minor); no vegetarian, vegan or seafood label was contradicted. Both reviewers were the same AI model and agreed on every field, so this is one AI reading, not human verification. What it found and was left unfixed is in `OPEN-FINDINGS-2026-12-18.md`.

Dish types are deliberately not part of this stage.

## Stage 2: dish types (2026-12-16)

`dish.py` (rules) and `build_dish.py` write `dishes.js`, `dish-manifest.json` and `dish-review-list.md` from the same export plus `classes.js`.
Each recipe gets one primary role, any legitimate second roles, the attributes breakfast and stew/curry, and a review status.
`component` is a preparation (stock, dough, filling), not a finished-dish role. The app loads `dishes.js` since Stage 3c.

- Clean checkout: run `export.py` first, then both test files; with the export present no test is skipped. The export now waits for the app's course tags (before 2026-12-17 it could be written without them, which made the dish rebuild differ; the protein table never read tags). `dish-manifest.json` records `input_sha256` and a test compares it.
- Rebuild: `python tools/classify/build_dish.py --stats` (needs `.input/recipes.json`, see above).
- Tests: `python tools/classify/test_dish.py`. Table tests run on a clean checkout; the rebuild test needs the export.
- Statuses: rule-classified (no `st`), `ai-reviewed` (two AI reviewers agreed and were confident; not checked by a person), `human-verified`. Held recipes carry `rev`: keep them findable by search, do not list them under a role.
- Corrections: `dish-corrections.json`, keyed by recipe id, each with `status`, `by` and `evidence`. Never record an AI review as human-verified.
- Principle (2026-12-17): a main protein does not make a dish a main; identity and serving purpose decide. The rules alone still never call a main-protein dish a side.
- Validation: `dish-validation.json`. `exam` is exam 2 (scored once, 2026-12-17). Never tune rules on it; a further rule change needs a new exam. `tuning` holds everything else, including the used-up first exam.
- Scope deviation on record (2026-12-17): the AI review was approved for the 536 recipes held at the time. It was run on 1,159, because a rule change in the same pass widened the hold first. The owner was told afterwards, not asked beforehand. The 689 results are kept as they are, marked ai-reviewed. Do not widen the AI-reviewed population again without approval: recipes that become held later stay held.
- Exam history: exam 1 (2026-12-16) 133 right, 10 wrong of 150, consumed, now tuning data. Exam 2: 123 right, 3 second, 9 wrong of 135 classified, consumed, kept as a record only. Exam 3: 124 right, 4 second, 7 wrong of 135 classified (91.9% / 5.2%), 15 held: the 90% bar is met, the 5% bar is missed by one recipe. All judging is by AI reviewers; nothing is human-verified.
- Exam 4 (final cycle, 2026-12-17): rules frozen in 0336513, then the exam drawn, then reviewers started. 127 right, 5 second, 5 wrong of 137 classified (92.7% / 3.6%), 13 held. Both primary-role bars met. Second roles: 12 given, 12 accepted; 15 of 41 that both reviewers gave are in the table. Exams 1 to 4 are all used up. AI reviewers only; nothing is human-verified.
- Known limits: second-role coverage is low by design (roles are given only on evidence in the name or steps); stew/curry is found mostly from the name; breakfast no longer uses the app's old tag.
- Open Stage 1 defects are listed in `STAGE1-OPEN-DEFECTS.md`; the protein files are unchanged.

## Stage 3b: the filter engine (2026-12-18, branch `stage3b-filter-engine`)

This branch joins the corrected protein table (`stage1-corrections`) and the accepted dish-type table (`stage2-dish-type`); both source branches are unchanged.
`dishes.js` was rebuilt on the corrected protein table: 0 rows changed, only the protein fingerprint in `dish-manifest.json` moved. `STAGE1-OPEN-DEFECTS.md` is the Stage 2 record; its six defects were corrected in Stage 3a. What is open now is in `OPEN-FINDINGS-2026-12-18.md`.

- `filters.js` is the engine. The app loads it since Stage 3c. Its header lists the choices and what comes back (`list`, `held`, `unchecked`, `ignored`).
- `filter_reference.py` is a second implementation, written a different way (sets of ids from the tables), and the list of cases both are run on.
- `filter_run.mjs` runs the engine under Node. `test_filters.py` compares engine and reference by recipe id on every case and checks the fixed rules. Needs Node and the export.
- `filter_parity.py` runs the engine inside the real app in a headless browser (isolated test storage) and compares it with the reference by id, with the app's current `applyFilters` for the filters the app already has, and checks every recipe is still found by title. It writes `filter-parity.json`; `test_filters.py` fails if the tables or engine change after that run.
- Clean checkout order: `export.py`, `filter_parity.py`, then `test_classify.py`, `test_dish.py`, `test_filters.py`, then both builds. Nothing may be skipped and `git status` must stay empty.
- Rules: include = main protein; exclude = any role; within a group choices widen, across groups they narrow; a held recipe never matches a role or attribute and is handed back separately; expected results are always computed from the tables, never written into a test.
- (Protein and diet for own recipes changed in Stage 3c, see below.) The user's own recipes are not in the tables. Role = the Type chosen when the recipe was added (Soup: soup; Treats & snacks: dessert and snack; Breakfast: main, with the breakfast attribute; every other type: main). Protein include uses the app's existing main-ingredient guess. Under a diet or exclude choice they are returned as `unchecked`, never as matching.

## Stage 3c: the Recipes tab (2026-12-18, branch `stage3c-recipes-tab`, not merged, not released)
The Recipes tab now reads `classes.js` and `dishes.js` through `filters.js`. The app loads five files from this folder (see `index.html`): `classes.js`, `dishes.js`, `filters.js`, `ownrules.js`, `own.js`. The screen code is `rfilters.js` in the app folder, with small hooks in `v525.js`.

- **Dish type** (eleven chips) and **protein / diet** (nine proteins, Vegetarian, Vegan) are chip rows above the results. **Leave out**, **Stews and curries only** and **Breakfast dishes only** are in the Filters panel, with a plain-words note about what the labels are based on.
- The older "Dish type" and "Main ingredient" lists are gone from this tab only. The search sheet keeps them. The Plan tab is untouched.
- **Held recipes** never appear under a dish type. A line under the count says how many match the other choices; "Show them" lists them without a dish type.
- **Own recipes**: dish type from the Type the user chose. Protein and diet are read from their own ingredient lines by `own.js`, which applies the Stage 1 rules in the app:
  - `gen_own.py` copies the patterns out of `rules.py`, `roles.py` and `build.py` into `ownrules.js` (generated; `python tools/classify/gen_own.py`). Regenerate it whenever a rule file changes; `test_own.py` fails if it is stale.
  - `own.js` follows the Python line by line. `test_own.py` runs it on all 5,306 library recipes and requires the same row as the Python, field for field.
  - A recipe with no ingredient lines, or one the rules would hold for review, is never listed as matching a protein, diet or leave-out choice. It is returned as "unchecked" and shown apart as "Not yet checked".
  - If a browser cannot run the patterns (they need Unicode classes and look-behind, Safari 16.4 or later), `own.js` returns nothing and every own recipe is "Not yet checked". Nothing is assumed.
- `filters.js` changed for this (version 2): own recipes use the row from `own.js` instead of the app's older main-ingredient guess, and a `mainHas` helper was added for chip counts. `filter_reference.py` was changed the same way, independently; `test_filters.py` and `filter_parity.py` compare them as before.
- **Search fix** (`search.js`, `discover.js`): a recipe is always found by its own full title, first. Words such as "no", "without" and "free" still mean "leave that out"; when one was read, recipes whose title contains the typed words come first and everything the search returned before follows in the same order.
- `tab_check.py [screenshot-folder]` drives the real tab in a headless browser and writes `tab-check.json`. `test_own.py` fails if the app files changed after that run.

Order on a clean checkout: `export.py`, `filter_parity.py`, `tab_check.py`, `plan_check.py`, then `test_classify.py`, `test_dish.py`, `test_filters.py`, `test_own.py`, then `build.py` and `build_dish.py` (no file may change).

## Stage 3d: the Plan tab's recipe picker (2026-12-19, branch `stage3d-plan-tab`, not merged, not released)
- `pfilters.js` (app folder) adds the same three choices to "Add to the planner": a dish-type row, a protein / diet row and a leave-out row, under the picker's own search, "Suits <meal>" / "All recipes" and time chips.
- The picker's own controls are unchanged and come first; the new choices narrow their list and keep its order. With no new choice the list is exactly what it was.
- Held and own recipes follow the same rules as the Recipes tab, with the same lines and "Show them". A held recipe can still be picked.
- The choices live only in the open picker and start empty each time it opens. Nothing is saved.
- Refinement (2026-12-20, approved): an "Only" row with "Breakfast dishes only" and "Stews and curries only", the Recipes tab's two switches, with the same rules and the same count (recipes left with the switch on). They sit alongside "Suits breakfast", which is a different reading (meals.js) and is unchanged.
- `rfilters.js`, `app.js` and the Recipes tab are not changed. `pfilters.js` uses `RF`'s engine and lists, and wraps the picker's own `pdItems`, `pdListHTML` and `dPlan`.
- `plan_check.py [screenshot-folder]` drives the picker in a headless browser and writes `plan-check.json`. `test_own.py` (part D) fails if the files changed after that run.

## Does it contain ...? Gluten, dairy, eggs, nuts and the search (2026-12-24, branch `up-diet`)
One module answers "does this recipe contain X": `contains.js` in the app folder (`HAS.contains(recipe, thing)` gives yes, no or unknown).
The search, "Leave out" (Recipes and Plan), "What can I cook right now?" and own recipes all use it or the same table. Only "no" may be shown to someone who asked to leave a thing out; "unknown" is left out too and counted on the screen.
**This is not an allergy check.** It reads what the recipe says. Brands, traces and shared equipment are not known. Never write "safe", "allergy-friendly" or "verified by a person" about it.

**Where it is.** `diet.py` holds the rules; `build.py` writes one character per recipe into `classes.js` (`RCLASS.a`, in the order of the ids): code minus 40, in base 3, digits gluten, dairy, eggs, nuts; 0 not named, 1 may contain, 2 contains; `~` stands for the backslash. `gen_own.py` copies the patterns to `ownrules.js` for own recipes. Anything else ("no onion", "without salt") is read by `contains.js` from the words of the lines, notes and steps.

**What counts.**
- Lines, notes ("or", "such as", "with") and steps are all read. A step that uses it: contains. A serving suggestion, an optional step or only the title: may contain. A line nobody can read: may contain, for everything.
- A word that says it is absent ("gluten-free", "no butter", "instead of butter") does not count. "The flour" in a step of a rice-flour recipe is the rice flour.
- When a line offers a choice, the protein table counts the first thing named; the search holds the recipe back for the other one.

| | contains | may contain (left out, counted) | not counted |
|---|---|---|---|
| Gluten | wheat, barley, rye, spelt, semolina, couscous, bulgur, seitan, bread, breadcrumbs, filo and puff pastry, cookies, pasta and wheat noodles, soy sauce, teriyaki, hoisin, kecap manis, liquid seasoning, malt vinegar, beer, roux, cream-of soups | oats, granola, breakfast cereal, stock cubes and bouillon, gravy, sausages, curry paste, Worcestershire, oyster sauce, tamari (unless the line says gluten-free), miso, gochujang, barbecue sauce, seasoning mixes, asafoetida, noodles, vermicelli, soba and tortillas of no stated kind, cornbread, injera, surimi, bottled dressings, Shaoxing wine | rice, corn, buckwheat, plain stock or broth, custard powder, vanilla pudding |
| Dairy | milk, butter, ghee, cream, yogurt, every named cheese, custard, caramel sauce, lemon curd, ranch, caesar, pesto, milk and white chocolate | dark or unnamed chocolate, margarine, bought pastry, cookies, naan, buns, sausages, stock cubes, soup mixes, whipped topping, caramel candies, Nutella, cake mixes, croutons | plain bread, breadcrumbs, dried pasta, filo, cocoa, coconut, nut and soy "milk", peanut butter, cocoa butter, cream of tartar, butter beans |
| Eggs | eggs, mayonnaise, aioli, hollandaise, meringue, ladyfingers, marshmallow creme, egg noodles, brioche, custard, crepes | bought puff and pie pastry, wonton wrappers, fresh or filled pasta, tagliatelle, fettuccine, ramen, cakes, cookies and mixes, buns, ice cream, marzipan, nougat, surimi, Quorn, bottled dressings | custard powder, dried pasta, rice and glass noodles, plain marshmallows, eggplant |
| Nuts | tree nuts and peanuts, pine nuts, chestnuts, candlenuts, peanut oil, almond extract, marzipan, praline, gianduja, nougat, amaretti, pesto, satay, dukkah, Nutella | granola, amaretto, muesli, baklava or biscotti served beside, curry paste | coconut, nutmeg, water chestnut, tiger nut, sesame, butternut |

Nuts is one choice for tree nuts and peanuts, because someone who leaves nuts out rarely wants one kind back, and mixed products name neither. In the search, "peanut free" or "no walnuts" can be asked for alone.
Cross-contact is not considered, except that oats count as "may contain" gluten.

**Checks.** `test_diet.py` (rules, table, `contains.js` under Node through `has_run.mjs`), `test_own.py` (own.js equals the Python on all recipes, codes included), `filter_reference.py` / `test_filters.py` / `filter_parity.py`, `tab_check.py`, `plan_check.py`.
A separate word-list program with its own lists was run over all 5,306 recipes and every disagreement was read. Then random recipes labelled free were read in full, lines and steps, 110 for each class: gluten, dairy and eggs passed in the second round with no error (the first round found 2, 2 and 1, fixed), nuts and vegetarian in the first. All of this reading was done by an AI (Claude). No person has checked it.
`HAS.TONIGHT_DIETS` lists the diet choices offered in "What can I cook right now?". Take one out and its button is gone.
