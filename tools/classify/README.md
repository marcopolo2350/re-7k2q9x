# Protein classification (Stage 1)

A table of what animal protein each recipe contains, read from its ingredient lines. It is a separate file keyed by recipe id.
Nothing here edits recipes, photos, translations or saved data, and the app does not load the table yet.

## Files
- `rules.py`: what counts as each protein, the look-alikes that do not, and what is flavour only (stock, fish sauce, gelatin).
- `roles.py`: main or minor, from amounts, the dish title and "optional" notes.
- `build.py`: builds `classes.js` and `review-list.md`.
- `corrections.json`: hand-reviewed answers that override the rules. Empty until someone reviews.
- `classes.js`: the generated table. Do not edit by hand.
- `review-list.md`: recipes whose ingredient list is unclear. None is labelled vegetarian or vegan until reviewed.
- `manifest.json`: fingerprints of the table, the rule files and the input recipes. Generated.
- `export.py`: recreates the recipe export the build reads.
- `test_classify.py`: permanent regression tests.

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
