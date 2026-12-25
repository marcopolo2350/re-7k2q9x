# Rose's EATS: outstanding defects

Defects that are known, reproduced and not yet fixed. Each stays here until a targeted fix ships with regression tests.

## KI-1: Cookbook page turn is swallowed at the edge of the page window (tablet portrait)

- **Status:** fixed in v5.30.0 (`bookwindow.js`), recorded 2026-12-24. Not confirmed with a finger on a physical iPad. The original record follows.
- **Cause:** the window was rebuilt around the current page while the next turn was still being started, so the new page engine never received that turn.
- **Fix:** a turn that is being started now delays the rebuild (`BW.turning`). Nothing else in the page-turn code changed.
- **Evidence:** the `finish` suite passes 55 of 55, both failing checks included, at 768x1024, 820x1180 and 1024x1366, and at 390x844 (headless Edge).
- **Original record:** open. First recorded 2026-12-15. Present in v5.27.0, v5.28.2 and v5.28.3; not caused by the v5.28 changes. Earliest affected version not yet identified.
- **Where:** the animated page-turn Cookbook (main book), `bookwindow.js`.
- **What happens:** the book keeps only a window of about 50 pages loaded. On a portrait tablet-sized screen, the page turn that crosses the edge of that window rebuilds the window but does not move the page. The reader stays on the same page; the next turn works normally. Turns in the middle of a window are fine.
- **Failing checks:** `finish` suite, two of 55:
  - "turning past the end of the window keeps going, page by page, showing the right recipe" (pages 22 > 22 > 23 > 24 > 25)
  - "turning back past the start of the window works the same way" (pages 783 > 783 > 782 > 781 > 780)
- **Reproduces at** (headless Edge, with and without touch emulation): 768x1024, 820x1180, 1024x1366. All portrait, one page shown at a time.
- **Does not reproduce at:** 390x844 (phone portrait, 55/55), 1180x820 (tablet landscape, two-page spread, 55/55), 1280x800 (desktop).
- **Steps:** open the Cookbook at one of the sizes above; go to three pages before the end of the loaded window (`pf.turnToPage(__bookwin.b - 3)`, page 22 on first open); turn forward once. Expected page 23, actual page 22 while `__bookwin.builds` goes up by one. Backward: go to recipe 400, then `pf.turnToPage(__bookwin.a + 4)` and turn back once.
- **Run the checks:** `index.html?testenv=1&selftest=finish` at 820x1180.
- **Impact:** about one turn in 25 needs a second swipe on a portrait iPad-sized screen. No data is affected and the right recipe is always shown.
- **Not verified:** reproduced with programmatic turns in headless Edge only; not confirmed with a finger swipe on a physical iPad.
- **Rule for the fix:** change only the window-edge handling in `bookwindow.js`; the two checks above must pass at 768x1024, 820x1180 and 1024x1366, and the whole `finish`, `nav` and `reader` suites must still pass at 390x844 and 1280x800.

## KI-2: Pages scroll sideways by 18 px on a 320-px-wide phone with enlarged text (English)

- **Status:** fixed in v5.30.0 (`design.css`), recorded 2026-12-24. Not seen on a physical phone. The original record follows.
- **Cause:** the one-column recipe list (`.dt-list`) let a card grow to the width of its longest word. A second, smaller case (4 px) was found with a meal on today's plan: the meal's text on Home had the same fault. The old test only used an empty plan, so it could not see it.
- **Fix:** both may now shrink to the page and wrap.
- **Evidence:** `p320zoom` passes 207 of 207 checks in English and in Arabic. The layout test now also covers a plan with meals, its More panel and cooking with three timers running.
- **Original record:** open. First recorded 2026-12-20 during the v5.29.0 release audit. Present in v5.28.3 with the identical measurement, so not caused by v5.29.0. Earliest affected version not yet identified.
- **What happens:** on the `p320zoom` screen in `tools/layout.mjs` (a 320-px-wide phone with enlarged text, 246 CSS px of page width), the page is 264 px wide, so it scrolls sideways by 18 px.
- **Failing checks:** "no sideways page scrolling", 14 of the screens visited by the `p320zoom` English run. The first failure is on `recipes-list`. Every screen after it also fails: cook, cook-step2, book, book-recipe, search-results, search-filters, occasions, holiday, contents, whats-new, update-history, update-history-older and book-continue. The same run's other checks pass, the Arabic `p320zoom` run passes, and the other 23 screen sizes pass in both languages.
- **Run the checks:** serve the app, `node tools/layout.mjs <baseUrl> <outdir>`, then `node tools/cdp.mjs <outdir>/layout-p320zoom.json`.
- **Not yet known:** which element is wider than the page. Because the failure continues after leaving the Recipes list, something drawn there may stay wider than the page. Not confirmed.
- **Not verified:** headless Edge only; not seen on a physical phone.
- **Rule for the fix:** find the element first. Change only that, then all 24 layout sizes must pass in English and Arabic, and the nine suites must still pass at 390x844 and 1280x900.

## KI-3: 510 recipes are held without a dish type

- **Status:** open, a known limitation of the Stage 2 dish-type table, not a code defect. Recorded 2026-12-20, v5.29.0.
- **Where:** `tools/classify/dishes.js`, rows with `rev` (510 of 5,306). The reasons are recorded per row.
- **What the app does:** a held recipe is never listed under a dish type, and no dish type is guessed for it. When a dish type or a breakfast or stews switch is chosen, the held recipes that match every other choice are counted in a line ("N more recipes match your other choices but are not sorted by dish type yet") and can be shown with "Show them". They stay in search, in the cookbook and in the Plan picker, and can be planned.
- **Impact:** browsing by dish type alone misses these recipes until "Show them" is tapped.
- **Rule for resolving:** classify held rows through `tools/classify/dish-corrections.json` with a recorded reason, then rebuild with `build_dish.py`. Change no recipe text. `test_dish.py`, `plan_check.py` and `tab_check.py` must pass afterwards.

## KI-4: 689 dish types were reviewed by AI, not by a person

- **Status:** open, a known limitation. Recorded 2026-12-20, v5.29.0.
- **Where:** `tools/classify/dishes.js`, rows with `"st":"ai-reviewed"` (689). No row is `human-verified` (0).
- **Evidence so far:** the rules were validated against exam samples graded once each. The last exam had primary roles 92.7% correct and 3.6% wrong (acceptance: at least 90% correct, at most 5% wrong). Rule-classified rows alone were 91.5% correct and 4.2% wrong. The AI-reviewed corrections were checked by AI reviewers only.
- **What the app says:** the filter notes state that dish type and protein come from an automatic reading of each recipe and that nobody has checked every one.
- **Rule for resolving:** a person checks a sample or all rows. Confirmed rows can be marked `human-verified` in `dish-corrections.json`; any change goes through the corrections file and the dish tests.

## KI-5: the Arabic text of the v5.29.0 What's New has had no independent language review

- **Status:** open. Recorded 2026-12-20.
- **Where:** 15 interface lines added in v5.29.0 to `ar/ui.<hash>.js` (`ar/ui.3905127308.js` at v5.29.0): the title, and the heading and text of the seven items. Written by Claude, the same author as the English.
- **Checked:** every line has an Arabic translation, and none contains Latin letters. One defect was found and fixed before release: a line quoted the English recipe name "No-Bake Cheesecake" (commit 57bbe1b). The "Arabic Settings has no English text" check in the `v525` suite passes at 390x844 and 1280x900.
- **Not checked:** accuracy, fluency and terminology, by a reviewer other than the author.
- **Rule for resolving:** a reviewer reads the 15 lines against the English. Any correction changes only those dictionary entries. Rebuild the file name and `i18n-files.js` / `sw.js` with `tools/release.py build`, and the `v525` suite must pass.

## KI-6: ten recipes wait for a qualified food-safety review

- **Status:** open. Recorded 2026-12-24, v5.30.0; 200540 added 2026-12-25, v5.30.1. No qualified reviewer has been found yet.
- **Where:** 200465, 200467, 200537, 200540, 200993, 201001, 201025, 201418, 201561, 201895 (`SAFE_HOLD` in `app.js`, `hold:1` in `safety.js`).
- **What the app does:** shows the source's warning and the ingredients, hides the steps, and turns off cooking mode, serving changes and suggestions. Nothing was deleted.
- **Also to review early:** 210015, 53324 and 53506 show a warning but keep their steps.
- **Not done:** the comparison with the sources was made by an AI. 127 TheMealDB source pages were not read (102 was reported in v5.30.0; 25 blank or wrong pages had been counted as read). Keyword searches can miss a hazard: the first one missed cautions of eleven recipes, added in v5.30.1.
- **Rule for resolving:** only a person qualified in food safety can release a recipe. Steps are in `docs/SAFETY-CORRECTIONS.md`.

## KI-7: "does it contain" answers are read by rules, not by a person

- **Status:** open, a known limitation. Recorded 2026-12-24, v5.30.0.
- **Where:** `contains.js`, `tools/classify/diet.py`, `RCLASS.a` in `classes.js`.
- **Evidence so far:** two AI readers who could not see the app's answers judged 270 random recipes. Recipes the app calls free that they said contain it: gluten 0 of 181, dairy 0 of 183, eggs 0 of 195, nuts 0 of 215, vegetarian 0 of 169. No person has checked them. A second AI review then found food names, everyday Arabic words and short typed lines that were missed; those are corrected and tested (`test_diet.py`), and seven recipes are no longer called vegetarian.
- **Left as it is:** a food without a list of names goes by its own word only. An unknown word is said on screen ("We do not know ... as a food").
- **What the app says:** results go by the ingredient lists and steps only, it is not an allergy check, and shop-bought broth (which can contain gluten) is not counted.
- **Rule for resolving:** a person checks a sample. A wrong recipe is corrected in `corrections.json` with its evidence, then the tables are rebuilt.

## KI-8: most times and servings are estimates or differ from the source

- **Status:** open, waits for the owner's decision. Recorded 2026-12-24, v5.30.0.
- **Where:** `docs/time-servings-review.csv`. The source reads differently for 780 times and 775 servings.
- **What the app does:** keeps its own value, says where it comes from and shows the source's value beside it. Nothing was replaced.

## KI-9: scaling keeps some numbers for the original recipe

- **Status:** open, a known limitation. Recorded 2026-12-24, v5.30.0.
- **Where:** `scale.js`; the reviewed exceptions are in `tools/scale_cases.json` (read by an AI, not a person).
- **What happens:** when the text does not say if a number belongs to the whole recipe or to one piece, it stays and is marked "(original recipe)". A count of a listed ingredient ("6 yolks") changes with the servings when it is certain what it counts; otherwise it is marked. Still as written: "a" and "an" ("add an onion"), containers without a number ("the bag", "one package") and ladles or spoons without a size.

## KI-10: the Arabic text of v5.30.0 has had no independent language review

- **Status:** open. Recorded 2026-12-24. Same situation as KI-5, for the new lines in `auditnote.js`, `contains.js`, `care.js`, `i18n-app.js` and the What's New.
