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
- `test_classify.py`: permanent regression tests.

## Meaning
- Include a protein: it is a main (`m`).
- Exclude a protein: it is present in any role (`m`, `n`, `f`) or named by the title or steps of a flagged recipe (`fg`).
- Vegetarian: no animal protein in any role and no review flag. Vegan: vegetarian with no eggs, dairy or honey.

## Rebuild
1. `python tools/serve.py 8792`
2. `node tools/cdp.mjs tools/classify/export-steps.json > tools/classify/.input/cdp.out`, then save the `recipes` value as `tools/classify/.input/recipes.json` (the export is not kept in git).
3. `python tools/classify/build.py --stats`
4. `python tools/classify/test_classify.py`

Dish types are deliberately not part of this stage.
