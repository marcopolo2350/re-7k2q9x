# v5.30.1: source warnings that were missing (2026-12-25)

Previous production release and rollback point: v5.30.0, commit `8722199`.

## What was corrected

Eleven recipes lacked a caution from their source page, or part of one.

| Recipe | In v5.30.0 | Now |
|---|---|---|
| 200540 Citrus Energy Drink | First sentence only; could be cooked and scaled | Full caffeine warning; paused like the other nine |
| 201561 OpenCola | Paused, but without the points on gum arabic and phosphoric acid | Full warning |
| 200564 Cola I, 201663 Pepper Soda | First sentence only | Full caffeine warning |
| 200293 Brown Rice with Other Starches and Vegetables, 201101 Instant Pot Beans | No warning about undercooked kidney beans | Shown |
| 200367 Carbonara Pasta | No raw egg caution | Shown |
| 201013 Holiday Soda, 202416 Violet Lemonade | No caution on toxic pine species, or on flowers from treated lawns | Shown |
| 201028 Homemade Peanut Butter | No allergy or aflatoxin note | Shown |
| 210271 Coconut Orange Ice Cream | The author's advice to eat it the same day was missing | Shown, translated from German |

**Cause:** the first check looked for warning sections and marked warnings, and missed cautions in introductions and notes. All imported Wikibooks and KochWiki pages and all publisher pages that could be read were searched again with a wider word list.

**Record corrected:** 127 original pages behind TheMealDB recipes were not read, not 102.

## What was not changed

No library recipe, photo or saved data. The warnings live in `safety.js`; 200540 was added to `SAFE_HOLD` in `app.js`.

## What is not verified

- No person qualified in food safety has reviewed any recipe or warning (KI-6).
- The Arabic of the new warnings was written by AI and not reviewed (KI-10).
- A hazard described without any of the searched words can still have been missed.
- Not tested in Safari's engine or on a physical device by us.

## Going back to v5.30.0

Publish commit `8722199` again. Saved data is the same in both.
