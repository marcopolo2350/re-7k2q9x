# Rose's EATS recipe accuracy audit (v5.22.0, 2026-12-04)

Register: `recipe-audit-register.csv` (one row per recipe, all 5,088).
Corrections data: `auditfix.js`. Audit code: `recipeaudit.js` (same as `tools/recipe_audit.js`).

## Root causes found
1. **Cookbook reader**: changing servings scaled the ingredient list but not the directions
   (e.g. Basbousa at 8 servings: list said 1 cup semolina, directions still said 1 cup sugar = the 16-serving amount).
2. **Shared recipe text**: directions were never scaled to the chosen servings.
3. **Metric amounts shown as kitchen fractions**: 1.2 kg displayed as "1 ¼ kg", 0.1 l as "⅛ l" (about 2,500 lines).
4. **Wikibooks import** dropped `{{convert}}` templates: "Preheat the oven to .", "3/4 cup () water", missing pan sizes (51 recipes).
5. **Kochwiki import** dropped `{{B|a|b}}` fraction templates: "½ tsp salt" became "tsp salt, quantity missing in source",
   "1 ½ hours" became "1 hour" (197 recipes).
6. Original source errors (TheMealDB / Wikibooks): steps using ingredients missing from the list, typos such as "11/2 tsp",
   swapped fan/conventional oven temperatures.

Not a cause: the stored ingredient and direction data for Basbousa itself is consistent at its original 16 servings;
saved unit conversions keyed per measurement were already correct.

## Method (one consolidated job)
- Deterministic audit of all 5,088 recipes: quantity conflicts between list and directions (unit-aware, partial/divided aware),
  unit mismatches, missing and unused ingredients, duplicates, °F/°C conversion errors, missing oven temperatures,
  time inconsistencies, ratio checks, zero quantities, thin directions, meat/poultry doneness cues.
- Contextual review of every flagged recipe (874) by parallel reviewers, each checking the original source
  (TheMealDB API, Wikibooks and Kochwiki by exact revision) before any correction; plus restoration passes for the
  two import bugs (16 Wikibooks + 174 Kochwiki recipes from cached sources); final validation of every edit.
- Rules: no invented quantities, temperatures or times; list and directions treated as equally suspect;
  unresolvable cases get a visible note in the recipe instead of a guess; no recipes deleted.

## Food safety
Recipes with poultry, ground meat or pork whose directions give no doneness cue now show a USDA safe internal
temperature line (poultry 165°F/74°C, ground meat 160°F/71°C, whole pork cuts 145°F/63°C + 3 min rest).

## Permanent checks (selftest "full")
Basbousa list/directions agree at ½×, 1×, 2×, 3×; reader and shared text scale directions; metric shown exactly;
corrections applied; staples changes never alter importance/substitutions/corrections; every recipe the audit marks
as self-contradictory has been reviewed; all 5,088 recipes present.
