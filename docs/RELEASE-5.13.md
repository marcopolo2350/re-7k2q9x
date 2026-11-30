# Release v5.13 (5,088 recipes, 2026-11-30)

## Summary

| | Before (v5.12.4) | Now |
|---|---|---|
| Recipes | 4,151 | **5,088** |
| Egyptian recipes | 184 | 225 (target 250: 25 short) |
| Recipes showing a photo | 2,750 | 3,373 |
| …of which the existing 4,151 recipes | 2,750 | 2,750 (photo coverage unchanged; see replacements) |
| …of which new recipes | – | 623 |
| Recipes showing a TheMealDB photo (rights unverified) | 756 | 437 |

Every existing recipe id, personal record and photo is unchanged. New recipes use new ids: 210001+ for KochWiki and 7201+ for researched Egyptian recipes.

## 1. 896 recipes translated from KochWiki

**Source.** KochWiki (https://www.kochwiki.org) is a German recipe wiki. Its text is licensed CC BY-SA 3.0.

**Translation and editing.** Each recipe was translated into English and adapted:
- **Faithful to the source:** quantities, temperatures, times and steps are kept as in the German page.
- **Units and conversions:**
  - German units are translated (EL → tbsp, TL → tsp, Bund → bunch).
  - Metric amounts get US equivalents computed by a script, never typed by hand.
  - Celsius temperatures get Fahrenheit computed the same way.
- **Credit:** each recipe credits the German page and the exact revision it came from, as the licence requires. The app shows "Recipe translated from German and adapted from <page>, KochWiki, CC BY-SA 3.0". `library2.js` carries the same notice.

**Selection.**
- **Harvested:** 9,210 KochWiki recipe pages.
- **Photo-first:** 2,425 complete recipes have a real photo. 2,011 of those photos have an accepted licence:
  - the file page states the uploader's own work;
  - the licence is CC BY-SA or public domain.
- **Visual review:** every one of those photos was viewed next to the recipe title, and 755 were rejected (wrong dish, poor or unappetizing shot, non-food, or a photo shared by several recipes).
- **Duplicates:** recipes already in the library were removed, comparing names across languages.
- **Recipes without a photo:** 500 more complete recipes without a usable photo were translated to reach the target. They were filtered for complete quantities, a stated oven temperature where the oven is used, and no dependence on another recipe.

**Held back after translation (756 of the 1,652 translated).** A recipe was not published if:
- an oven temperature or essential time is missing;
- it depends on another recipe that is not included (a dough, sauce or filling);
- an ingredient used in the steps is not listed;
- a main ingredient's amount is missing or contradictory;
- the steps are cut off;
- it has a food-safety problem:
  - jars sealed by turning them upside down instead of processing;
  - preserves stored without processing;
  - meat or fish cooked too briefly;
  - low-temperature roasting without a core temperature.

Raw egg and alcohol in otherwise complete recipes were allowed. The app's kitchen guidance shows its usual safety notes for them.

**Photos.** 623 of the 896 recipes show the uploader's own photo, with the creator and licence credited on the recipe. Two different KochWiki files turned out to contain the same photo (red pepper and tomato cream soup); it is shown only on the red pepper soup.

## 2. 41 researched Egyptian recipes

- **How they were made:**
  - Egyptian dishes not yet in the library were researched in published sources: Egyptian chefs and food writers, cookbooks quoted online, culinary sites and Arabic and English Wikipedia.
  - Ingredient lists, quantities, temperatures and methods were taken as facts and cross-checked where more than one source exists.
  - The instructions were written in new words.
- **In the app:** each recipe lists its sources and says "Researched recipe written for this app (AI-assisted, not kitchen-tested)".
- **Earlier Egyptian recipes:** ids 7001–7036 and 7101–7183 were written from general knowledge without a named source. They are now labelled that way too.
- **Single-source quantities:** some recipes (for example Moghat, Farasheeh, Karmadeed, Ads Abu Gebba) take their quantities from one source only; each recipe's notes say so in the research files.
- **What was excluded:**
  - dishes already in the library under another name;
  - minor variations of existing dishes;
  - dishes with no reliable published quantities;
  - unsafe preparations: fermented fish, brain, head meat, gizzards without a safe time, and a fermented Nubian drink.
- **Shortfall:** the Egyptian collection is 225, 25 short of 250. The remaining candidates lack reliable published quantities, so they were not padded with invented ratios or minor variants.

## 3. Photo replacements

319 recipes that showed a TheMealDB photo now show an openly licensed photo of the same dish instead:
- 308 Wikimedia Commons photos;
- 11 that replace photos hidden in the 2026-11-27 audit.

Each was viewed against the recipe, and the content and reuse checks pass. These are **replacements**: they do not raise coverage. TheMealDB's photo rights could not be verified (see v5.12.4). The remaining 437 TheMealDB photos stay until an open replacement is found.

## 4. Checks

- `tools/content_check.py --images`: 0 problems. It covers every displayed photo's file, licence, checksum and credit, and checks reuse across recipes.
- `selftest-nav.js`: the coverage floor rises from 2,750 to 3,373.
- Verification results are in the commit message. Nothing was tested on a physical iPhone.
