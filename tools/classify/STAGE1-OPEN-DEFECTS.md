# Open defects in the Stage 1 protein table

Found by the blind check of 2026-12-16. **Not fixed.** Stage 1 is closed; these wait for a separately approved Stage 1 correction.
The protein files (rules.py, roles.py, build.py, classes.js, manifest.json) are unchanged since commit aefd418.

| # | Defect | Effect | Recipes known |
|---|---|---|---|
| 1 | "Niter kibbeh" (spiced clarified butter) is not read as dairy | Wrongly labelled vegan | Fit-fit (200801), Kik Alicha (201186), Yataklete Kilkil (202456); Zilzil Tibs (202486) lacks the dairy mark |
| 2 | "Black honey" (asal eswed, sugarcane molasses) is read as honey | Wrongly denied vegan | Mefattaa (7222) |
| 3 | Offal words are not recognised: tripe ("shaki"), cow skin ("ponmo") | Missing "game & other meat" | Ofada Stew (201546) |
| 4 | An animal product offered only in the steps is not cross-checked when it is flavour-only (dashi, fish sauce, gelatin, lard, dripping) | A vegan label can survive an optional fish stock | Japanese gohan rice (53033). A trial check flagged 17 recipes; several were false alarms ("dripping" as a verb), so this needs care |
| 5 | Monterey Jack, fromage frais, tzatziki and misspelt "mozarella" are not read as dairy | Dairy mark missing on meat dishes; no vegetarian or vegan label affected | 52765, 52839, 53334, 210347 |
| 6 | Chocolate-coated marshmallow treats are asserted to contain gelatin | Should be held for review, not asserted | Raspberry Dream (210323) |
